-- =============================================================================
-- LocalLens — Phase 6: Seller Catalog, PostGIS Geo, pgvector RAG, Outbox & Storage
-- =============================================================================
-- Migration: 20261230000002_phase6_catalog_geo_rag_outbox.sql
-- Status:    PREPARED ONLY — DO NOT EXECUTE WITHOUT REVIEW & APPROVAL
-- Requires:  20261226000001_phase3_initial_schema.sql applied first.
--
-- What this migration adds (strictly additive — drops NO existing data):
--   1. Extensions: postgis + vector (pgvector) in dedicated `extensions` schema.
--   2. PostGIS geography(Point, 4326) column + GIST spatial index on public.shops
--      (auto-synced from latitude/longitude + backfilled for existing rows).
--   3. public.products — seller inventory/catalog with full-text search index.
--   4. public.product_embeddings — 768-dim pgvector store + HNSW cosine index
--      for Phase 7 RAG retrieval (service_role writes only).
--   5. public.outbox_events — transactional outbox table + triggers feeding
--      Phase 8 Kafka / Redpanda relay workers (zero lost events, NO PII!).
--   6. Privacy-safe RPCs:
--        - public.find_nearby_shops(...)
--        - public.search_products_hybrid(...)
--        - public.claim_outbox_events(...)  (service_role only)
--   7. Supabase Storage buckets (`product-images`, `enquiry-scans`) + RLS.
--
-- Security highlights:
--   - RLS enabled on every new table.
--   - Explicit REVOKE ALL (including TRUNCATE) on every new table.
--   - All SECURITY DEFINER functions lock `SET search_path = ''`.
--   - Authorization reads ONLY public.profiles.role via existing helpers.
--   - Customer phone/email are NEVER copied into outbox_events payloads.
--   - product_embeddings and outbox_events have ZERO direct client access.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Extensions (schema-isolated for security & compatibility)
-- -----------------------------------------------------------------------------
CREATE SCHEMA IF NOT EXISTS extensions;

CREATE EXTENSION IF NOT EXISTS postgis WITH SCHEMA extensions;
CREATE EXTENSION IF NOT EXISTS vector WITH SCHEMA extensions;

-- Allow authenticated & anon roles to use extension operators in RPCs
-- (does not grant table access or DDL).
GRANT USAGE ON SCHEMA extensions TO anon, authenticated, service_role;

-- -----------------------------------------------------------------------------
-- 2. PostGIS Geo Column & Spatial Index on public.shops
-- -----------------------------------------------------------------------------
ALTER TABLE public.shops
  ADD COLUMN IF NOT EXISTS location extensions.geography(Point, 4326);

-- Keep location automatically in sync with latitude/longitude writes
CREATE OR REPLACE FUNCTION public.sync_shop_location()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF NEW.latitude IS NOT NULL AND NEW.longitude IS NOT NULL THEN
    NEW.location := extensions.ST_SetSRID(
      extensions.ST_MakePoint(NEW.longitude, NEW.latitude),
      4326
    )::extensions.geography;
  ELSE
    NEW.location := NULL;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_shops_sync_location ON public.shops;
CREATE TRIGGER trg_shops_sync_location
  BEFORE INSERT OR UPDATE OF latitude, longitude ON public.shops
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_shop_location();

-- Backfill any existing shops that already have coordinates
UPDATE public.shops
SET location = extensions.ST_SetSRID(
  extensions.ST_MakePoint(longitude, latitude),
  4326
)::extensions.geography
WHERE latitude IS NOT NULL
  AND longitude IS NOT NULL
  AND location IS NULL;

CREATE INDEX IF NOT EXISTS idx_shops_geo_location
  ON public.shops
  USING gist (location)
  WHERE location IS NOT NULL;

-- -----------------------------------------------------------------------------
-- 3. Table: public.products (Seller Inventory / Catalog)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.products (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id         uuid NOT NULL REFERENCES public.shops(id) ON DELETE CASCADE,
  name            text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 2 AND 200),
  brand           text CHECK (brand IS NULL OR char_length(brand) <= 120),
  category        text NOT NULL DEFAULT 'General' CHECK (char_length(category) <= 100),
  description     text CHECK (description IS NULL OR char_length(description) <= 3000),
  sku             text CHECK (sku IS NULL OR char_length(sku) <= 80),
  tags            text[] NOT NULL DEFAULT '{}'::text[]
                    CHECK (pg_catalog.array_length(tags, 1) IS NULL OR pg_catalog.array_length(tags, 1) <= 25),
  price           numeric(12,2) CHECK (price IS NULL OR price >= 0),
  currency        char(3) NOT NULL DEFAULT 'INR',
  stock_status    text NOT NULL DEFAULT 'in_stock'
                    CHECK (stock_status IN ('in_stock', 'low_stock', 'out_of_stock')),
  stock_quantity  integer CHECK (stock_quantity IS NULL OR stock_quantity >= 0),
  image_url       text CHECK (
                    image_url IS NULL
                    OR (char_length(image_url) <= 2048 AND image_url ~ '^https?://')
                  ),
  attributes      jsonb NOT NULL DEFAULT '{}'::jsonb
                    CHECK (pg_catalog.jsonb_typeof(attributes) = 'object'),
  is_active       boolean NOT NULL DEFAULT true,
  search_vector   tsvector GENERATED ALWAYS AS (
                    pg_catalog.to_tsvector(
                      'english',
                      coalesce(name, '') || ' ' ||
                      coalesce(brand, '') || ' ' ||
                      coalesce(category, '') || ' ' ||
                      coalesce(description, '') || ' ' ||
                      coalesce(sku, '')
                    )
                  ) STORED,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_products_shop_active
  ON public.products (shop_id, is_active, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_products_category_active
  ON public.products (lower(category))
  WHERE is_active = true;

CREATE INDEX IF NOT EXISTS idx_products_price_active
  ON public.products (price)
  WHERE is_active = true AND price IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_products_tags_gin
  ON public.products
  USING gin (tags);

CREATE INDEX IF NOT EXISTS idx_products_search_gin
  ON public.products
  USING gin (search_vector);

DROP TRIGGER IF EXISTS trg_products_updated_at ON public.products;
CREATE TRIGGER trg_products_updated_at
  BEFORE UPDATE ON public.products
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- Prevent sellers from moving a product to another seller's shop
CREATE OR REPLACE FUNCTION public.protect_product_writes()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF COALESCE(auth.role(), '') IN ('service_role', '') AND auth.uid() IS NULL THEN
    RETURN NEW;
  END IF;

  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required to modify products';
  END IF;

  IF public.is_admin() THEN
    RETURN NEW;
  END IF;

  IF NOT public.is_active_user() THEN
    RAISE EXCEPTION 'Active account required to modify products';
  END IF;

  IF TG_OP = 'UPDATE' AND NEW.shop_id IS DISTINCT FROM OLD.shop_id THEN
    RAISE EXCEPTION 'Cannot transfer a product to a different shop';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.shops AS s
    WHERE s.id = NEW.shop_id
      AND s.owner_id = auth.uid()
  ) THEN
    RAISE EXCEPTION 'You can only manage products for your own shop';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_products_protect_writes ON public.products;
CREATE TRIGGER trg_products_protect_writes
  BEFORE INSERT OR UPDATE ON public.products
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_product_writes();

-- -----------------------------------------------------------------------------
-- 4. Table: public.product_embeddings (RAG Vector Store — 768-dim)
-- -----------------------------------------------------------------------------
-- Written ONLY by backend RAG indexing workers using service_role.
-- Read by clients ONLY through public.search_products_hybrid(...).
CREATE TABLE IF NOT EXISTS public.product_embeddings (
  product_id       uuid PRIMARY KEY REFERENCES public.products(id) ON DELETE CASCADE,
  shop_id          uuid NOT NULL REFERENCES public.shops(id) ON DELETE CASCADE,
  embedding_model  text NOT NULL DEFAULT 'gemini-embedding-001'
                     CHECK (char_length(embedding_model) <= 100),
  content_text     text NOT NULL CHECK (char_length(content_text) <= 8000),
  content_hash     text NOT NULL CHECK (char_length(content_hash) BETWEEN 32 AND 128),
  embedding        extensions.vector(768) NOT NULL,
  updated_at       timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_product_embeddings_shop
  ON public.product_embeddings (shop_id);

-- HNSW index for fast approximate nearest-neighbor cosine similarity search
CREATE INDEX IF NOT EXISTS idx_product_embeddings_hnsw
  ON public.product_embeddings
  USING hnsw (embedding extensions.vector_cosine_ops);

DROP TRIGGER IF EXISTS trg_product_embeddings_updated_at ON public.product_embeddings;
CREATE TRIGGER trg_product_embeddings_updated_at
  BEFORE UPDATE ON public.product_embeddings
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 5. Table: public.outbox_events (Transactional Outbox for Kafka / Redpanda)
-- -----------------------------------------------------------------------------
-- Guarantees zero lost events: business writes and event rows commit inside
-- the exact same PostgreSQL transaction. Phase 8 Node.js relay workers claim
-- batches via claim_outbox_events(...) and publish them to Kafka topics.
-- IMPORTANT: NEVER store customer phone, email, passwords, or tokens here.
CREATE TABLE IF NOT EXISTS public.outbox_events (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  topic           text NOT NULL CHECK (topic ~ '^locallens\.[a-z0-9_.-]+$'),
  event_type      text NOT NULL CHECK (char_length(event_type) BETWEEN 2 AND 100),
  aggregate_type  text NOT NULL CHECK (aggregate_type IN ('shop', 'product', 'enquiry', 'response')),
  aggregate_id    uuid NOT NULL,
  partition_key   text NOT NULL CHECK (char_length(partition_key) BETWEEN 1 AND 128),
  payload         jsonb NOT NULL DEFAULT '{}'::jsonb
                    CHECK (pg_catalog.jsonb_typeof(payload) = 'object'),
  status          text NOT NULL DEFAULT 'pending'
                    CHECK (status IN ('pending', 'processing', 'published', 'failed')),
  attempts        integer NOT NULL DEFAULT 0 CHECK (attempts >= 0),
  last_error      text CHECK (last_error IS NULL OR char_length(last_error) <= 1000),
  available_at    timestamptz NOT NULL DEFAULT now(),
  published_at    timestamptz,
  created_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_outbox_pending
  ON public.outbox_events (available_at, created_at)
  WHERE status IN ('pending', 'failed');

CREATE INDEX IF NOT EXISTS idx_outbox_aggregate
  ON public.outbox_events (aggregate_type, aggregate_id, created_at DESC);

-- Helper: enqueue outbox events safely (SECURITY DEFINER, no direct client RPC)
CREATE OR REPLACE FUNCTION public.enqueue_outbox_event(
  p_topic          text,
  p_event_type     text,
  p_aggregate_type text,
  p_aggregate_id   uuid,
  p_partition_key  text,
  p_payload        jsonb
)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = ''
AS $$
  INSERT INTO public.outbox_events (
    topic,
    event_type,
    aggregate_type,
    aggregate_id,
    partition_key,
    payload
  )
  VALUES (
    p_topic,
    p_event_type,
    p_aggregate_type,
    p_aggregate_id,
    p_partition_key,
    COALESCE(p_payload, '{}'::jsonb)
  );
$$;

-- Trigger: enquiry lifecycle events (NO customer email/phone!)
CREATE OR REPLACE FUNCTION public.emit_enquiry_outbox_event()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    PERFORM public.enqueue_outbox_event(
      'locallens.enquiries',
      'enquiry.created',
      'enquiry',
      NEW.id,
      NEW.shop_id::text,
      pg_catalog.jsonb_build_object(
        'enquiry_id', NEW.id,
        'shop_id', NEW.shop_id,
        'customer_id', NEW.customer_id,
        'product_name', NEW.product_name,
        'category', NEW.category,
        'quantity', NEW.quantity,
        'status', NEW.status,
        'created_at', NEW.created_at
      )
    );
  ELSIF TG_OP = 'UPDATE' AND NEW.status IS DISTINCT FROM OLD.status THEN
    PERFORM public.enqueue_outbox_event(
      'locallens.enquiries',
      'enquiry.status_changed',
      'enquiry',
      NEW.id,
      NEW.shop_id::text,
      pg_catalog.jsonb_build_object(
        'enquiry_id', NEW.id,
        'shop_id', NEW.shop_id,
        'customer_id', NEW.customer_id,
        'old_status', OLD.status,
        'new_status', NEW.status,
        'updated_at', NEW.updated_at
      )
    );
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enquiries_outbox ON public.enquiries;
CREATE TRIGGER trg_enquiries_outbox
  AFTER INSERT OR UPDATE OF status ON public.enquiries
  FOR EACH ROW
  EXECUTE FUNCTION public.emit_enquiry_outbox_event();

-- Trigger: seller YES/NO response events
CREATE OR REPLACE FUNCTION public.emit_response_outbox_event()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  PERFORM public.enqueue_outbox_event(
    'locallens.enquiries',
    'seller.responded',
    'response',
    NEW.id,
    NEW.shop_id::text,
    pg_catalog.jsonb_build_object(
      'response_id', NEW.id,
      'enquiry_id', NEW.enquiry_id,
      'shop_id', NEW.shop_id,
      'availability', NEW.availability,
      'quoted_price', NEW.quoted_price,
      'currency', NEW.currency,
      'available_quantity', NEW.available_quantity,
      'updated_at', NEW.updated_at
    )
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enquiry_responses_outbox ON public.enquiry_responses;
CREATE TRIGGER trg_enquiry_responses_outbox
  AFTER INSERT OR UPDATE ON public.enquiry_responses
  FOR EACH ROW
  EXECUTE FUNCTION public.emit_response_outbox_event();

-- Trigger: product catalog events (feeds Phase 7 RAG embedding indexer)
CREATE OR REPLACE FUNCTION public.emit_product_outbox_event()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    PERFORM public.enqueue_outbox_event(
      'locallens.catalog',
      'product.deleted',
      'product',
      OLD.id,
      OLD.shop_id::text,
      pg_catalog.jsonb_build_object(
        'product_id', OLD.id,
        'shop_id', OLD.shop_id
      )
    );
    RETURN OLD;
  END IF;

  PERFORM public.enqueue_outbox_event(
    'locallens.catalog',
    'product.upserted',
    'product',
    NEW.id,
    NEW.shop_id::text,
    pg_catalog.jsonb_build_object(
      'product_id', NEW.id,
      'shop_id', NEW.shop_id,
      'category', NEW.category,
      'is_active', NEW.is_active,
      'stock_status', NEW.stock_status,
      'updated_at', NEW.updated_at
    )
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_products_outbox ON public.products;
CREATE TRIGGER trg_products_outbox
  AFTER INSERT OR UPDATE OR DELETE ON public.products
  FOR EACH ROW
  EXECUTE FUNCTION public.emit_product_outbox_event();

-- Trigger: shop status / location changes (feeds cache invalidation & matching)
CREATE OR REPLACE FUNCTION public.emit_shop_outbox_event()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  PERFORM public.enqueue_outbox_event(
    'locallens.shops',
    CASE WHEN TG_OP = 'INSERT' THEN 'shop.created' ELSE 'shop.updated' END,
    'shop',
    NEW.id,
    NEW.id::text,
    pg_catalog.jsonb_build_object(
      'shop_id', NEW.id,
      'seller_type', NEW.seller_type,
      'city', NEW.city,
      'status', NEW.status,
      'verified', NEW.verified,
      'updated_at', NEW.updated_at
    )
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_shops_outbox ON public.shops;
CREATE TRIGGER trg_shops_outbox
  AFTER INSERT OR UPDATE OF status, verified, city, latitude, longitude, seller_type ON public.shops
  FOR EACH ROW
  EXECUTE FUNCTION public.emit_shop_outbox_event();

-- -----------------------------------------------------------------------------
-- 6. RPCs: PostGIS Nearby Search, Hybrid RAG Search & Outbox Claim
-- -----------------------------------------------------------------------------

-- 6a. Nearby active shops using PostGIS ST_DWithin + distance in km
CREATE OR REPLACE FUNCTION public.find_nearby_shops(
  p_lat          double precision,
  p_lng          double precision,
  p_radius_km    double precision DEFAULT 10,
  p_seller_type  text DEFAULT NULL,
  p_limit        integer DEFAULT 30
)
RETURNS TABLE (
  id            uuid,
  shop_name     text,
  seller_type   text,
  category      text,
  description   text,
  address       text,
  city          text,
  latitude      double precision,
  longitude     double precision,
  open_hours    text,
  min_order_qty integer,
  verified      boolean,
  rating        numeric,
  review_count  integer,
  distance_km   double precision
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT
    s.id,
    s.shop_name,
    s.seller_type,
    s.category,
    s.description,
    s.address,
    s.city,
    s.latitude,
    s.longitude,
    s.open_hours,
    s.min_order_qty,
    s.verified,
    s.rating,
    s.review_count,
    ROUND(
      (extensions.ST_Distance(
        s.location,
        extensions.ST_SetSRID(extensions.ST_MakePoint(p_lng, p_lat), 4326)::extensions.geography
      ) / 1000.0)::numeric,
      2
    )::double precision AS distance_km
  FROM public.shops AS s
  WHERE s.status = 'active'
    AND s.location IS NOT NULL
    AND (p_seller_type IS NULL OR s.seller_type = p_seller_type)
    AND extensions.ST_DWithin(
      s.location,
      extensions.ST_SetSRID(extensions.ST_MakePoint(p_lng, p_lat), 4326)::extensions.geography,
      GREATEST(0.1, LEAST(COALESCE(p_radius_km, 10), 100)) * 1000.0
    )
  ORDER BY distance_km ASC, s.verified DESC, s.rating DESC
  LIMIT GREATEST(1, LEAST(COALESCE(p_limit, 30), 100));
$$;

-- 6b. Hybrid RAG Search: vector cosine similarity + full-text + PostGIS geo
CREATE OR REPLACE FUNCTION public.search_products_hybrid(
  p_query_text       text DEFAULT NULL,
  p_query_embedding  extensions.vector(768) DEFAULT NULL,
  p_lat              double precision DEFAULT NULL,
  p_lng              double precision DEFAULT NULL,
  p_radius_km        double precision DEFAULT 15,
  p_category         text DEFAULT NULL,
  p_max_price        numeric DEFAULT NULL,
  p_limit            integer DEFAULT 20
)
RETURNS TABLE (
  product_id       uuid,
  shop_id          uuid,
  shop_name        text,
  seller_type      text,
  shop_city        text,
  shop_verified    boolean,
  product_name     text,
  brand            text,
  category         text,
  description      text,
  price            numeric,
  currency         char(3),
  stock_status     text,
  image_url        text,
  distance_km      double precision,
  vector_score     double precision,
  keyword_score    double precision,
  combined_score   double precision
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  WITH origin AS (
    SELECT CASE
      WHEN p_lat IS NOT NULL AND p_lng IS NOT NULL
        THEN extensions.ST_SetSRID(extensions.ST_MakePoint(p_lng, p_lat), 4326)::extensions.geography
      ELSE NULL
    END AS pt
  ),
  tsq AS (
    SELECT CASE
      WHEN p_query_text IS NOT NULL AND pg_catalog.btrim(p_query_text) <> ''
        THEN pg_catalog.websearch_to_tsquery('english', p_query_text)
      ELSE NULL
    END AS q
  ),
  scored AS (
    SELECT
      p.id AS product_id,
      s.id AS shop_id,
      s.shop_name,
      s.seller_type,
      s.city AS shop_city,
      s.verified AS shop_verified,
      p.name AS product_name,
      p.brand,
      p.category,
      p.description,
      p.price,
      p.currency,
      p.stock_status,
      p.image_url,
      CASE
        WHEN o.pt IS NOT NULL AND s.location IS NOT NULL
          THEN ROUND((extensions.ST_Distance(s.location, o.pt) / 1000.0)::numeric, 2)::double precision
        ELSE NULL
      END AS distance_km,
      CASE
        WHEN p_query_embedding IS NOT NULL AND pe.embedding IS NOT NULL
          THEN GREATEST(0.0, (1.0 - (pe.embedding OPERATOR(extensions.<=>) p_query_embedding)))::double precision
        ELSE 0.0::double precision
      END AS vector_score,
      CASE
        WHEN t.q IS NOT NULL
          THEN pg_catalog.ts_rank_cd(p.search_vector, t.q)::double precision
        ELSE 0.0::double precision
      END AS keyword_score
    FROM public.products AS p
    JOIN public.shops AS s
      ON s.id = p.shop_id
    LEFT JOIN public.product_embeddings AS pe
      ON pe.product_id = p.id
    CROSS JOIN origin AS o
    CROSS JOIN tsq AS t
    WHERE p.is_active = true
      AND s.status = 'active'
      AND (p_category IS NULL OR lower(p.category) = lower(p_category))
      AND (p_max_price IS NULL OR (p.price IS NOT NULL AND p.price <= p_max_price))
      AND (
        o.pt IS NULL
        OR (
          s.location IS NOT NULL
          AND extensions.ST_DWithin(
            s.location,
            o.pt,
            GREATEST(0.1, LEAST(COALESCE(p_radius_km, 15), 100)) * 1000.0
          )
        )
      )
      AND (
        (p_query_embedding IS NOT NULL AND pe.embedding IS NOT NULL)
        OR (t.q IS NOT NULL AND p.search_vector @@ t.q)
        OR (p_query_embedding IS NULL AND t.q IS NULL)
      )
  )
  SELECT
    sc.product_id,
    sc.shop_id,
    sc.shop_name,
    sc.seller_type,
    sc.shop_city,
    sc.shop_verified,
    sc.product_name,
    sc.brand,
    sc.category,
    sc.description,
    sc.price,
    sc.currency,
    sc.stock_status,
    sc.image_url,
    sc.distance_km,
    sc.vector_score,
    sc.keyword_score,
    (
      CASE
        WHEN p_query_embedding IS NOT NULL AND p_query_text IS NOT NULL
          THEN (sc.vector_score * 0.70) + (LEAST(sc.keyword_score, 1.0) * 0.30)
        WHEN p_query_embedding IS NOT NULL
          THEN sc.vector_score
        WHEN p_query_text IS NOT NULL
          THEN LEAST(sc.keyword_score, 1.0)
        ELSE 0.5
      END
      + CASE WHEN sc.shop_verified THEN 0.05 ELSE 0.0 END
    )::double precision AS combined_score
  FROM scored AS sc
  ORDER BY combined_score DESC, sc.distance_km ASC NULLS LAST
  LIMIT GREATEST(1, LEAST(COALESCE(p_limit, 20), 50));
$$;

-- 6c. Atomic batch claim for Phase 8 Kafka relay workers (service_role ONLY)
CREATE OR REPLACE FUNCTION public.claim_outbox_events(p_batch_size integer DEFAULT 50)
RETURNS SETOF public.outbox_events
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  RETURN QUERY
  WITH claimed AS (
    SELECT oe.id
    FROM public.outbox_events AS oe
    WHERE oe.status IN ('pending', 'failed')
      AND oe.attempts < 10
      AND oe.available_at <= pg_catalog.now()
    ORDER BY oe.created_at ASC
    LIMIT GREATEST(1, LEAST(COALESCE(p_batch_size, 50), 200))
    FOR UPDATE SKIP LOCKED
  )
  UPDATE public.outbox_events AS oe
  SET status = 'processing',
      attempts = oe.attempts + 1
  FROM claimed
  WHERE oe.id = claimed.id
  RETURNING oe.*;
END;
$$;

-- -----------------------------------------------------------------------------
-- 7. Function Privileges
-- -----------------------------------------------------------------------------
REVOKE ALL ON FUNCTION public.find_nearby_shops(double precision, double precision, double precision, text, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.find_nearby_shops(double precision, double precision, double precision, text, integer) TO anon, authenticated, service_role;

REVOKE ALL ON FUNCTION public.search_products_hybrid(text, extensions.vector, double precision, double precision, double precision, text, numeric, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.search_products_hybrid(text, extensions.vector, double precision, double precision, double precision, text, numeric, integer) TO anon, authenticated, service_role;

-- Outbox relay & trigger functions: strictly blocked from client RPC calls
REVOKE ALL ON FUNCTION public.claim_outbox_events(integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_outbox_events(integer) TO service_role;

REVOKE ALL ON FUNCTION public.sync_shop_location() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.protect_product_writes() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.enqueue_outbox_event(text, text, text, uuid, text, jsonb) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.emit_enquiry_outbox_event() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.emit_response_outbox_event() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.emit_product_outbox_event() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.emit_shop_outbox_event() FROM PUBLIC, anon, authenticated;

-- -----------------------------------------------------------------------------
-- 8. Row Level Security (RLS) & Table Privileges
-- -----------------------------------------------------------------------------
ALTER TABLE public.products           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_embeddings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.outbox_events      ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE
  public.products,
  public.product_embeddings,
  public.outbox_events
FROM PUBLIC, anon, authenticated;

-- products: public read (active items in active shops), authenticated owner writes
GRANT SELECT ON public.products TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.products TO authenticated;

-- product_embeddings & outbox_events: service_role ONLY (zero direct client grants)
GRANT ALL ON public.product_embeddings TO service_role;
GRANT ALL ON public.outbox_events TO service_role;

-- --- products policies ---
DROP POLICY IF EXISTS "products_select_active_public" ON public.products;
CREATE POLICY "products_select_active_public"
  ON public.products
  FOR SELECT
  TO anon, authenticated
  USING (
    is_active = true
    AND EXISTS (
      SELECT 1
      FROM public.shops AS s
      WHERE s.id = products.shop_id
        AND s.status = 'active'
    )
  );

DROP POLICY IF EXISTS "products_select_owner_or_admin" ON public.products;
CREATE POLICY "products_select_owner_or_admin"
  ON public.products
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.shops AS s
      WHERE s.id = products.shop_id
        AND s.owner_id = auth.uid()
    )
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "products_insert_owner_or_admin" ON public.products;
CREATE POLICY "products_insert_owner_or_admin"
  ON public.products
  FOR INSERT
  TO authenticated
  WITH CHECK (
    (
      public.is_active_user()
      AND EXISTS (
        SELECT 1
        FROM public.shops AS s
        WHERE s.id = products.shop_id
          AND s.owner_id = auth.uid()
      )
    )
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "products_update_owner_or_admin" ON public.products;
CREATE POLICY "products_update_owner_or_admin"
  ON public.products
  FOR UPDATE
  TO authenticated
  USING (
    (
      public.is_active_user()
      AND EXISTS (
        SELECT 1
        FROM public.shops AS s
        WHERE s.id = products.shop_id
          AND s.owner_id = auth.uid()
      )
    )
    OR public.is_admin()
  )
  WITH CHECK (
    (
      public.is_active_user()
      AND EXISTS (
        SELECT 1
        FROM public.shops AS s
        WHERE s.id = products.shop_id
          AND s.owner_id = auth.uid()
      )
    )
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "products_delete_owner_or_admin" ON public.products;
CREATE POLICY "products_delete_owner_or_admin"
  ON public.products
  FOR DELETE
  TO authenticated
  USING (
    (
      public.is_active_user()
      AND EXISTS (
        SELECT 1
        FROM public.shops AS s
        WHERE s.id = products.shop_id
          AND s.owner_id = auth.uid()
      )
    )
    OR public.is_admin()
  );

-- -----------------------------------------------------------------------------
-- 9. Supabase Storage Buckets & RLS Policies (guarded for vanilla Postgres)
-- -----------------------------------------------------------------------------
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.tables
    WHERE table_schema = 'storage'
      AND table_name = 'buckets'
  ) THEN
    -- Public catalog product images (max 5 MB, images only)
    INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    VALUES (
      'product-images',
      'product-images',
      true,
      5242880,
      ARRAY['image/jpeg', 'image/png', 'image/webp']
    )
    ON CONFLICT (id) DO UPDATE SET
      public = EXCLUDED.public,
      file_size_limit = EXCLUDED.file_size_limit,
      allowed_mime_types = EXCLUDED.allowed_mime_types;

    -- Private customer scan uploads (max 5 MB, images only)
    INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    VALUES (
      'enquiry-scans',
      'enquiry-scans',
      false,
      5242880,
      ARRAY['image/jpeg', 'image/png', 'image/webp']
    )
    ON CONFLICT (id) DO UPDATE SET
      public = EXCLUDED.public,
      file_size_limit = EXCLUDED.file_size_limit,
      allowed_mime_types = EXCLUDED.allowed_mime_types;
  END IF;
END;
$$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.tables
    WHERE table_schema = 'storage'
      AND table_name = 'objects'
  ) THEN
    -- product-images: public read, owners manage only <auth.uid()>/...
    DROP POLICY IF EXISTS "product_images_public_read" ON storage.objects;
    CREATE POLICY "product_images_public_read"
      ON storage.objects
      FOR SELECT
      TO anon, authenticated
      USING (bucket_id = 'product-images');

    DROP POLICY IF EXISTS "product_images_owner_insert" ON storage.objects;
    CREATE POLICY "product_images_owner_insert"
      ON storage.objects
      FOR INSERT
      TO authenticated
      WITH CHECK (
        bucket_id = 'product-images'
        AND public.is_active_user()
        AND (storage.foldername(name))[1] = auth.uid()::text
      );

    DROP POLICY IF EXISTS "product_images_owner_update" ON storage.objects;
    CREATE POLICY "product_images_owner_update"
      ON storage.objects
      FOR UPDATE
      TO authenticated
      USING (
        bucket_id = 'product-images'
        AND public.is_active_user()
        AND (storage.foldername(name))[1] = auth.uid()::text
      );

    DROP POLICY IF EXISTS "product_images_owner_delete" ON storage.objects;
    CREATE POLICY "product_images_owner_delete"
      ON storage.objects
      FOR DELETE
      TO authenticated
      USING (
        bucket_id = 'product-images'
        AND (
          (storage.foldername(name))[1] = auth.uid()::text
          OR public.is_admin()
        )
      );

    -- enquiry-scans: strictly private per uploader (folder = <auth.uid()>/...)
    -- or admin. Cross-user sharing is handled via short-lived signed URLs.
    DROP POLICY IF EXISTS "enquiry_scans_owner_read" ON storage.objects;
    CREATE POLICY "enquiry_scans_owner_read"
      ON storage.objects
      FOR SELECT
      TO authenticated
      USING (
        bucket_id = 'enquiry-scans'
        AND (
          (storage.foldername(name))[1] = auth.uid()::text
          OR public.is_admin()
        )
      );

    DROP POLICY IF EXISTS "enquiry_scans_owner_insert" ON storage.objects;
    CREATE POLICY "enquiry_scans_owner_insert"
      ON storage.objects
      FOR INSERT
      TO authenticated
      WITH CHECK (
        bucket_id = 'enquiry-scans'
        AND public.is_active_user()
        AND (storage.foldername(name))[1] = auth.uid()::text
      );

    DROP POLICY IF EXISTS "enquiry_scans_owner_delete" ON storage.objects;
    CREATE POLICY "enquiry_scans_owner_delete"
      ON storage.objects
      FOR DELETE
      TO authenticated
      USING (
        bucket_id = 'enquiry-scans'
        AND (
          (storage.foldername(name))[1] = auth.uid()::text
          OR public.is_admin()
        )
      );
  END IF;
END;
$$;

-- =============================================================================
-- End of Phase 6 migration.
-- Apply ONLY to LocalLens-Test first, verify PostGIS + pgvector + Storage +
-- outbox triggers, then approve for production.
-- =============================================================================
