-- =============================================================================
-- LocalLens — Phase 3: Initial Supabase PostgreSQL Schema & RLS Policies
-- =============================================================================
-- Migration: 20261226000001_phase3_initial_schema.sql
-- Status:    PREPARED ONLY — DO NOT EXECUTE WITHOUT REVIEW & APPROVAL
--
-- Tables:
--   1. public.profiles           (linked 1:1 to auth.users)
--   2. public.shops              (retailer & wholesaler shop profiles)
--   3. public.enquiries          (customer product enquiries assigned to a shop)
--   4. public.enquiry_responses  (seller YES/NO availability & price quotations)
--
-- Security highlights:
--   - UUID primary keys everywhere (profiles.id = auth.users.id).
--   - RLS enabled on every table.
--   - Authorization reads ONLY public.profiles.role via SECURITY DEFINER helpers
--     with locked search_path = '' (NEVER trusts auth.jwt()->'user_metadata').
--   - Column-level privileges + explicit REVOKE ALL (including TRUNCATE) on
--     every table for PUBLIC, anon, and authenticated.
--   - BEFORE INSERT/UPDATE triggers fail closed on anon role and prevent
--     privilege escalation, status tampering, and post-submission edits.
--   - Active-account checks (is_active_user()) block deactivated accounts across
--     all policies and SECURITY DEFINER contact lookup.
--   - Suspended shops cannot answer enquiries or access customer contacts.
--   - URL protocol & text-length CHECK constraints reduce XSS/payload abuse.
--   - Signup trigger downgrades any 'admin' metadata attempt to 'customer'.
--   - Customer contact details (phone/email) live ONLY on public.profiles and
--     are NOT exposed on public.enquiries. Sellers can fetch contact details
--     ONLY via public.get_confirmed_enquiry_contact(enquiry_id) AFTER submitting
--     a YES (availability = true) response for their own active, assigned shop.
-- =============================================================================

-- Ensure UUID generation helper is available
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- -----------------------------------------------------------------------------
-- 1. Shared Utility Trigger: updated_at
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at = pg_catalog.now();
  RETURN NEW;
END;
$$;

-- -----------------------------------------------------------------------------
-- 2. Table: public.profiles
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  id          uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role        text NOT NULL DEFAULT 'customer'
                CHECK (role IN ('customer', 'seller', 'admin')),
  full_name   text NOT NULL DEFAULT '' CHECK (char_length(full_name) <= 120),
  email       text CHECK (email IS NULL OR char_length(email) <= 254),
  phone       text CHECK (phone IS NULL OR char_length(phone) <= 30),
  avatar_url  text CHECK (
                avatar_url IS NULL
                OR (char_length(avatar_url) <= 2048 AND avatar_url ~ '^https?://')
              ),
  is_active   boolean NOT NULL DEFAULT true,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_profiles_role
  ON public.profiles (role);

CREATE INDEX IF NOT EXISTS idx_profiles_is_active
  ON public.profiles (is_active);

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- Prevent any non-admin user from changing role, id, email, or is_active directly
CREATE OR REPLACE FUNCTION public.protect_profile_privileged_fields()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_caller_role text;
BEGIN
  -- Allow trusted backend/SQL Editor contexts (never anon/authenticated JWTs)
  IF COALESCE(auth.role(), '') IN ('service_role', '') AND auth.uid() IS NULL THEN
    RETURN NEW;
  END IF;

  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required to modify profile';
  END IF;

  SELECT p.role INTO v_caller_role
  FROM public.profiles AS p
  WHERE p.id = auth.uid();

  IF v_caller_role IS DISTINCT FROM 'admin' THEN
    IF NEW.id IS DISTINCT FROM OLD.id THEN
      RAISE EXCEPTION 'Cannot change profile id';
    END IF;
    IF NEW.role IS DISTINCT FROM OLD.role THEN
      RAISE EXCEPTION 'Only administrators can change account roles';
    END IF;
    IF NEW.is_active IS DISTINCT FROM OLD.is_active THEN
      RAISE EXCEPTION 'Only administrators can change account active status';
    END IF;
    IF NEW.email IS DISTINCT FROM OLD.email THEN
      RAISE EXCEPTION 'Email is managed through authentication settings';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_protect_fields ON public.profiles;
CREATE TRIGGER trg_profiles_protect_fields
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_profile_privileged_fields();

-- Role lookup helpers (read ONLY public.profiles — NEVER user_metadata)
CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT p.role
  FROM public.profiles AS p
  WHERE p.id = auth.uid()
    AND p.is_active = true
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT COALESCE(public.current_user_role() = 'admin', false);
$$;

CREATE OR REPLACE FUNCTION public.is_active_user()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles AS p
    WHERE p.id = auth.uid()
      AND p.is_active = true
  );
$$;

CREATE OR REPLACE FUNCTION public.is_seller()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT COALESCE(public.current_user_role() = 'seller', false);
$$;

-- -----------------------------------------------------------------------------
-- 3. Table: public.shops
-- -----------------------------------------------------------------------------
-- Matches UI fields in SignupPage.jsx, SellerDashboard.jsx, and AdminDashboard.jsx
CREATE TABLE IF NOT EXISTS public.shops (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id       uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  shop_name      text NOT NULL CHECK (char_length(btrim(shop_name)) BETWEEN 2 AND 150),
  seller_type    text NOT NULL DEFAULT 'retailer'
                   CHECK (seller_type IN ('retailer', 'wholesaler')),
  category       text CHECK (category IS NULL OR char_length(category) <= 100),
  description    text CHECK (description IS NULL OR char_length(description) <= 1000),
  address        text CHECK (address IS NULL OR char_length(address) <= 300),
  city           text NOT NULL DEFAULT '' CHECK (char_length(city) <= 120),
  latitude       double precision
                   CHECK (latitude IS NULL OR (latitude >= -90 AND latitude <= 90)),
  longitude      double precision
                   CHECK (longitude IS NULL OR (longitude >= -180 AND longitude <= 180)),
  phone          text CHECK (phone IS NULL OR char_length(phone) <= 30),
  email          text CHECK (email IS NULL OR char_length(email) <= 254),
  open_hours     text CHECK (open_hours IS NULL OR char_length(open_hours) <= 120),
  min_order_qty  integer CHECK (min_order_qty IS NULL OR min_order_qty >= 1),
  verified       boolean NOT NULL DEFAULT false,
  status         text NOT NULL DEFAULT 'review'
                   CHECK (status IN ('review', 'active', 'suspended')),
  rating         numeric(2,1) NOT NULL DEFAULT 0.0
                   CHECK (rating >= 0 AND rating <= 5),
  review_count   integer NOT NULL DEFAULT 0 CHECK (review_count >= 0),
  created_at     timestamptz NOT NULL DEFAULT now(),
  updated_at     timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_shops_owner_id
  ON public.shops (owner_id);

CREATE INDEX IF NOT EXISTS idx_shops_status_type
  ON public.shops (status, seller_type);

CREATE INDEX IF NOT EXISTS idx_shops_city
  ON public.shops (lower(city));

CREATE INDEX IF NOT EXISTS idx_shops_location
  ON public.shops (latitude, longitude)
  WHERE latitude IS NOT NULL AND longitude IS NOT NULL;

DROP TRIGGER IF EXISTS trg_shops_updated_at ON public.shops;
CREATE TRIGGER trg_shops_updated_at
  BEFORE UPDATE ON public.shops
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- Prevent sellers from self-verifying, self-activating, or transferring ownership
CREATE OR REPLACE FUNCTION public.protect_shop_privileged_fields()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  -- Allow trusted backend/SQL Editor contexts (never anon/authenticated JWTs)
  IF COALESCE(auth.role(), '') IN ('service_role', '') AND auth.uid() IS NULL THEN
    RETURN NEW;
  END IF;

  -- Allow internal signup trigger (handle_new_user) creating a seller's initial
  -- shop strictly in unverified 'review' status with zeroed rating fields.
  IF TG_OP = 'INSERT'
     AND pg_trigger_depth() > 1
     AND NEW.verified = false
     AND NEW.status = 'review'
     AND NEW.rating = 0.0
     AND NEW.review_count = 0 THEN
    RETURN NEW;
  END IF;

  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required to modify shop';
  END IF;

  IF public.is_admin() THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    NEW.owner_id := auth.uid();
    NEW.verified := false;
    NEW.status := 'review';
    NEW.rating := 0.0;
    NEW.review_count := 0;
  ELSIF TG_OP = 'UPDATE' THEN
    IF NEW.owner_id IS DISTINCT FROM OLD.owner_id THEN
      RAISE EXCEPTION 'Only administrators can transfer shop ownership';
    END IF;
    IF NEW.verified IS DISTINCT FROM OLD.verified THEN
      RAISE EXCEPTION 'Only administrators can verify shops';
    END IF;
    IF NEW.status IS DISTINCT FROM OLD.status THEN
      -- Sellers may pause their own active shop, but cannot self-approve to active
      IF NOT (OLD.status = 'active' AND NEW.status = 'suspended') THEN
        RAISE EXCEPTION 'Only administrators can approve or reactivate shops';
      END IF;
    END IF;
    IF NEW.rating IS DISTINCT FROM OLD.rating
       OR NEW.review_count IS DISTINCT FROM OLD.review_count THEN
      RAISE EXCEPTION 'Rating fields cannot be modified directly';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_shops_protect_fields ON public.shops;
CREATE TRIGGER trg_shops_protect_fields
  BEFORE INSERT OR UPDATE ON public.shops
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_shop_privileged_fields();

-- -----------------------------------------------------------------------------
-- 4. Table: public.enquiries
-- -----------------------------------------------------------------------------
-- Stores NO customer phone/email columns so contact info is never exposed to
-- sellers before confirmation.
CREATE TABLE IF NOT EXISTS public.enquiries (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id       uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  shop_id           uuid NOT NULL REFERENCES public.shops(id) ON DELETE CASCADE,
  product_name      text NOT NULL CHECK (char_length(btrim(product_name)) BETWEEN 2 AND 200),
  description       text CHECK (description IS NULL OR char_length(description) <= 2000),
  category          text CHECK (category IS NULL OR char_length(category) <= 100),
  sku               text CHECK (sku IS NULL OR char_length(sku) <= 80),
  image_url         text CHECK (
                      image_url IS NULL
                      OR (char_length(image_url) <= 2048 AND image_url ~ '^https?://')
                    ),
  quantity          integer NOT NULL DEFAULT 1 CHECK (quantity BETWEEN 1 AND 100000),
  customer_message  text CHECK (customer_message IS NULL OR char_length(customer_message) <= 1000),
  location_text     text CHECK (location_text IS NULL OR char_length(location_text) <= 200),
  latitude          double precision
                      CHECK (latitude IS NULL OR (latitude >= -90 AND latitude <= 90)),
  longitude         double precision
                      CHECK (longitude IS NULL OR (longitude >= -180 AND longitude <= 180)),
  status            text NOT NULL DEFAULT 'pending'
                      CHECK (status IN ('pending', 'confirmed', 'unavailable', 'cancelled')),
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now(),
  -- Supports composite FK on enquiry_responses so a response always matches the assigned shop
  CONSTRAINT uq_enquiries_id_shop UNIQUE (id, shop_id)
);

CREATE INDEX IF NOT EXISTS idx_enquiries_customer_created
  ON public.enquiries (customer_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_enquiries_shop_status_created
  ON public.enquiries (shop_id, status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_enquiries_status
  ON public.enquiries (status);

DROP TRIGGER IF EXISTS trg_enquiries_updated_at ON public.enquiries;
CREATE TRIGGER trg_enquiries_updated_at
  BEFORE UPDATE ON public.enquiries
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- Ensure customers cannot forge customer_id or modify immutable product fields after reply
CREATE OR REPLACE FUNCTION public.protect_enquiry_writes()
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
    RAISE EXCEPTION 'Authentication required to modify enquiry';
  END IF;

  IF public.is_admin() THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    NEW.customer_id := auth.uid();
    NEW.status := 'pending';
  ELSIF TG_OP = 'UPDATE' THEN
    -- Lock all product and request columns immutable after submission
    IF NEW.customer_id IS DISTINCT FROM OLD.customer_id
       OR NEW.shop_id IS DISTINCT FROM OLD.shop_id
       OR NEW.product_name IS DISTINCT FROM OLD.product_name
       OR NEW.description IS DISTINCT FROM OLD.description
       OR NEW.category IS DISTINCT FROM OLD.category
       OR NEW.sku IS DISTINCT FROM OLD.sku
       OR NEW.image_url IS DISTINCT FROM OLD.image_url
       OR NEW.quantity IS DISTINCT FROM OLD.quantity
       OR NEW.customer_message IS DISTINCT FROM OLD.customer_message
       OR NEW.location_text IS DISTINCT FROM OLD.location_text
       OR NEW.latitude IS DISTINCT FROM OLD.latitude
       OR NEW.longitude IS DISTINCT FROM OLD.longitude THEN
      RAISE EXCEPTION 'Enquiry details cannot be modified after submission';
    END IF;
    IF NEW.status IS DISTINCT FROM OLD.status THEN
      -- Allow internal status sync triggered ONLY by sync_enquiry_status_from_response()
      -- for active (non-cancelled) enquiries moving to confirmed/unavailable.
      IF pg_trigger_depth() > 1
         AND OLD.status <> 'cancelled'
         AND NEW.status IN ('confirmed', 'unavailable') THEN
        RETURN NEW;
      END IF;
      IF NOT (
        OLD.status = 'pending'
        AND NEW.status = 'cancelled'
        AND OLD.customer_id = auth.uid()
        AND public.is_active_user()
      ) THEN
        RAISE EXCEPTION 'Only the assigned seller response or an administrator can update enquiry status';
      END IF;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enquiries_protect_writes ON public.enquiries;
CREATE TRIGGER trg_enquiries_protect_writes
  BEFORE INSERT OR UPDATE ON public.enquiries
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_enquiry_writes();

-- -----------------------------------------------------------------------------
-- 5. Table: public.enquiry_responses
-- -----------------------------------------------------------------------------
-- One authoritative response per (enquiry_id, shop_id); seller may update it.
-- availability = true  -> YES (in stock / available)
-- availability = false -> NO  (out of stock / unavailable)
CREATE TABLE IF NOT EXISTS public.enquiry_responses (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  enquiry_id          uuid NOT NULL,
  shop_id             uuid NOT NULL,
  responded_by        uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  availability        boolean NOT NULL,
  quoted_price        numeric(12,2)
                        CHECK (quoted_price IS NULL OR quoted_price >= 0),
  currency            char(3) NOT NULL DEFAULT 'INR',
  available_quantity  integer
                        CHECK (available_quantity IS NULL OR available_quantity >= 0),
  seller_note         text CHECK (seller_note IS NULL OR char_length(seller_note) <= 1000),
  valid_until         timestamptz,
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT fk_enquiry_responses_enquiry_shop
    FOREIGN KEY (enquiry_id, shop_id)
    REFERENCES public.enquiries (id, shop_id)
    ON DELETE CASCADE,
  CONSTRAINT uq_enquiry_responses_enquiry_shop
    UNIQUE (enquiry_id, shop_id)
);

CREATE INDEX IF NOT EXISTS idx_enquiry_responses_shop_created
  ON public.enquiry_responses (shop_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_enquiry_responses_enquiry
  ON public.enquiry_responses (enquiry_id);

CREATE INDEX IF NOT EXISTS idx_enquiry_responses_availability
  ON public.enquiry_responses (availability);

DROP TRIGGER IF EXISTS trg_enquiry_responses_updated_at ON public.enquiry_responses;
CREATE TRIGGER trg_enquiry_responses_updated_at
  BEFORE UPDATE ON public.enquiry_responses
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- Keep enquiry_responses.responded_by locked to caller and sync enquiries.status
CREATE OR REPLACE FUNCTION public.protect_and_sync_enquiry_response()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_enquiry_status text;
BEGIN
  IF COALESCE(auth.role(), '') IN ('service_role', '') AND auth.uid() IS NULL THEN
    RETURN NEW;
  END IF;

  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required to respond to enquiries';
  END IF;

  IF public.is_admin() THEN
    RETURN NEW;
  END IF;

  NEW.responded_by := auth.uid();

  IF TG_OP = 'UPDATE' AND (
    NEW.enquiry_id IS DISTINCT FROM OLD.enquiry_id
    OR NEW.shop_id IS DISTINCT FROM OLD.shop_id
  ) THEN
    RAISE EXCEPTION 'Cannot reassign a response to a different enquiry or shop';
  END IF;

  SELECT e.status INTO v_enquiry_status
  FROM public.enquiries AS e
  WHERE e.id = NEW.enquiry_id
    AND e.shop_id = NEW.shop_id;

  IF v_enquiry_status = 'cancelled' THEN
    RAISE EXCEPTION 'Cannot submit or modify a response for a cancelled enquiry';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enquiry_responses_protect ON public.enquiry_responses;
CREATE TRIGGER trg_enquiry_responses_protect
  BEFORE INSERT OR UPDATE ON public.enquiry_responses
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_and_sync_enquiry_response();

CREATE OR REPLACE FUNCTION public.sync_enquiry_status_from_response()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  UPDATE public.enquiries
  SET status = CASE WHEN NEW.availability THEN 'confirmed' ELSE 'unavailable' END,
      updated_at = pg_catalog.now()
  WHERE id = NEW.enquiry_id
    AND shop_id = NEW.shop_id
    AND status <> 'cancelled';

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enquiry_responses_sync_status ON public.enquiry_responses;
CREATE TRIGGER trg_enquiry_responses_sync_status
  AFTER INSERT OR UPDATE OF availability ON public.enquiry_responses
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_enquiry_status_from_response();

-- -----------------------------------------------------------------------------
-- 6. Auth Trigger: Auto-create profile (and initial seller shop in 'review')
-- -----------------------------------------------------------------------------
-- Security note: Only 'customer' or 'seller' is accepted from signup metadata.
-- Any attempt to pass role='admin' in client metadata is coerced to 'customer'.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_requested_role text;
  v_safe_role      text;
  v_full_name      text;
  v_phone          text;
  v_shop_name      text;
  v_seller_type    text;
  v_city           text;
BEGIN
  v_requested_role := lower(btrim(COALESCE(NEW.raw_user_meta_data ->> 'role', 'customer')));
  v_safe_role := CASE
    WHEN v_requested_role = 'seller' THEN 'seller'
    ELSE 'customer'
  END;

  v_full_name := left(btrim(COALESCE(NEW.raw_user_meta_data ->> 'full_name', '')), 120);
  v_phone := NULLIF(left(btrim(COALESCE(NEW.raw_user_meta_data ->> 'phone', '')), 30), '');

  INSERT INTO public.profiles (id, role, full_name, email, phone)
  VALUES (NEW.id, v_safe_role, v_full_name, left(NEW.email, 254), v_phone)
  ON CONFLICT (id) DO NOTHING;

  -- If a seller signed up with shop details, queue the shop for admin review
  IF v_safe_role = 'seller' THEN
    v_shop_name := NULLIF(left(btrim(COALESCE(NEW.raw_user_meta_data ->> 'shop_name', '')), 150), '');
    v_seller_type := CASE
      WHEN lower(btrim(COALESCE(NEW.raw_user_meta_data ->> 'seller_type', 'retailer'))) = 'wholesaler'
        THEN 'wholesaler'
      ELSE 'retailer'
    END;
    v_city := left(btrim(COALESCE(NEW.raw_user_meta_data ->> 'city', '')), 120);

    IF v_shop_name IS NOT NULL AND char_length(v_shop_name) >= 2 THEN
      INSERT INTO public.shops (
        owner_id,
        shop_name,
        seller_type,
        city,
        phone,
        email,
        verified,
        status
      )
      VALUES (
        NEW.id,
        v_shop_name,
        v_seller_type,
        v_city,
        v_phone,
        left(NEW.email, 254),
        false,
        'review'
      );
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- -----------------------------------------------------------------------------
-- 7. Privacy-Safe RPC: Customer Contact ONLY After Seller Confirms YES
-- -----------------------------------------------------------------------------
-- Returns ZERO rows unless:
--   - Caller is admin OR owns the shop assigned to p_enquiry_id, AND
--   - A response exists with availability = true (YES).
CREATE OR REPLACE FUNCTION public.get_confirmed_enquiry_contact(p_enquiry_id uuid)
RETURNS TABLE (
  enquiry_id  uuid,
  full_name   text,
  phone       text,
  email       text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT
    e.id AS enquiry_id,
    p.full_name,
    p.phone,
    p.email
  FROM public.enquiries AS e
  JOIN public.shops AS s
    ON s.id = e.shop_id
  JOIN public.enquiry_responses AS r
    ON r.enquiry_id = e.id
   AND r.shop_id = e.shop_id
  JOIN public.profiles AS p
    ON p.id = e.customer_id
  WHERE e.id = p_enquiry_id
    AND r.availability = true
    AND e.status = 'confirmed'
    AND p.is_active = true
    AND (
      (s.owner_id = auth.uid() AND s.status = 'active' AND public.is_active_user())
      OR public.is_admin()
    )
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.get_confirmed_enquiry_contact(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_confirmed_enquiry_contact(uuid) TO authenticated;

-- Restrict helper/role functions to authenticated callers only (not anon/PUBLIC)
REVOKE ALL ON FUNCTION public.current_user_role() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.current_user_role() TO authenticated;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;

REVOKE ALL ON FUNCTION public.is_seller() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_seller() TO authenticated;

REVOKE ALL ON FUNCTION public.is_active_user() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_active_user() TO authenticated;

-- Restrict all trigger functions from direct RPC execution
REVOKE ALL ON FUNCTION public.set_updated_at() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.protect_profile_privileged_fields() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.protect_shop_privileged_fields() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.protect_enquiry_writes() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.protect_and_sync_enquiry_response() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.sync_enquiry_status_from_response() FROM PUBLIC, anon, authenticated;

-- -----------------------------------------------------------------------------
-- 8. Row Level Security (RLS) & Explicit Table Privileges
-- -----------------------------------------------------------------------------
ALTER TABLE public.profiles          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shops             ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.enquiries         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.enquiry_responses ENABLE ROW LEVEL SECURITY;

-- Least-privilege table grants (also removes TRUNCATE/REFERENCES/TRIGGER,
-- which are NOT covered by PostgreSQL RLS!)
REVOKE ALL ON TABLE
  public.profiles,
  public.shops,
  public.enquiries,
  public.enquiry_responses
FROM PUBLIC, anon, authenticated;

-- profiles: authenticated can read own row (via RLS) and update safe columns only
GRANT SELECT ON public.profiles TO authenticated;
GRANT UPDATE (full_name, phone, avatar_url) ON public.profiles TO authenticated;

-- shops: active directory readable by anon & authenticated; writes authenticated only
GRANT SELECT ON public.shops TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.shops TO authenticated;

-- enquiries & enquiry_responses: strictly authenticated only (zero anon access)
GRANT SELECT, INSERT, UPDATE, DELETE ON public.enquiries TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.enquiry_responses TO authenticated;

-- --- profiles policies ---
DROP POLICY IF EXISTS "profiles_select_own_or_admin" ON public.profiles;
CREATE POLICY "profiles_select_own_or_admin"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (
    id = auth.uid()
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "profiles_update_own_safe_fields" ON public.profiles;
CREATE POLICY "profiles_update_own_safe_fields"
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (id = auth.uid() AND is_active = true)
  WITH CHECK (id = auth.uid() AND is_active = true);

DROP POLICY IF EXISTS "profiles_update_admin" ON public.profiles;
CREATE POLICY "profiles_update_admin"
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- --- shops policies ---
-- Active shops are browsable publicly (matches landing & nearby discovery UI).
-- Sellers see/manage only their own shops. Admins see/manage all shops.
DROP POLICY IF EXISTS "shops_select_active_public" ON public.shops;
CREATE POLICY "shops_select_active_public"
  ON public.shops
  FOR SELECT
  TO anon, authenticated
  USING (status = 'active');

DROP POLICY IF EXISTS "shops_select_owner_or_admin" ON public.shops;
CREATE POLICY "shops_select_owner_or_admin"
  ON public.shops
  FOR SELECT
  TO authenticated
  USING (
    owner_id = auth.uid()
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "shops_insert_seller_or_admin" ON public.shops;
CREATE POLICY "shops_insert_seller_or_admin"
  ON public.shops
  FOR INSERT
  TO authenticated
  WITH CHECK (
    (owner_id = auth.uid() AND public.is_seller())
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "shops_update_owner_or_admin" ON public.shops;
CREATE POLICY "shops_update_owner_or_admin"
  ON public.shops
  FOR UPDATE
  TO authenticated
  USING (
    (owner_id = auth.uid() AND public.is_active_user())
    OR public.is_admin()
  )
  WITH CHECK (
    (owner_id = auth.uid() AND public.is_active_user())
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "shops_delete_owner_or_admin" ON public.shops;
CREATE POLICY "shops_delete_owner_or_admin"
  ON public.shops
  FOR DELETE
  TO authenticated
  USING (
    (owner_id = auth.uid() AND public.is_active_user())
    OR public.is_admin()
  );

-- --- enquiries policies ---
-- Customers see/create/cancel only their own enquiries to active shops.
-- Sellers see ONLY enquiries assigned to shops they own.
-- Admins have full read/manage visibility.
DROP POLICY IF EXISTS "enquiries_select_customer_seller_admin" ON public.enquiries;
CREATE POLICY "enquiries_select_customer_seller_admin"
  ON public.enquiries
  FOR SELECT
  TO authenticated
  USING (
    customer_id = auth.uid()
    OR EXISTS (
      SELECT 1
      FROM public.shops AS s
      WHERE s.id = enquiries.shop_id
        AND s.owner_id = auth.uid()
    )
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "enquiries_insert_customer_to_active_shop" ON public.enquiries;
CREATE POLICY "enquiries_insert_customer_to_active_shop"
  ON public.enquiries
  FOR INSERT
  TO authenticated
  WITH CHECK (
    customer_id = auth.uid()
    AND public.is_active_user()
    AND EXISTS (
      SELECT 1
      FROM public.shops AS s
      WHERE s.id = enquiries.shop_id
        AND s.status = 'active'
        AND s.owner_id <> auth.uid()
    )
  );

DROP POLICY IF EXISTS "enquiries_update_customer_cancel_or_admin" ON public.enquiries;
CREATE POLICY "enquiries_update_customer_cancel_or_admin"
  ON public.enquiries
  FOR UPDATE
  TO authenticated
  USING (
    (customer_id = auth.uid() AND status = 'pending' AND public.is_active_user())
    OR public.is_admin()
  )
  WITH CHECK (
    (customer_id = auth.uid() AND status = 'cancelled' AND public.is_active_user())
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "enquiries_delete_admin_only" ON public.enquiries;
CREATE POLICY "enquiries_delete_admin_only"
  ON public.enquiries
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- --- enquiry_responses policies ---
-- Customers see responses ONLY for their own enquiries.
-- Sellers see/insert/update responses ONLY for shops they own.
-- Admins have full access.
DROP POLICY IF EXISTS "enquiry_responses_select_participants_or_admin" ON public.enquiry_responses;
CREATE POLICY "enquiry_responses_select_participants_or_admin"
  ON public.enquiry_responses
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.enquiries AS e
      WHERE e.id = enquiry_responses.enquiry_id
        AND e.customer_id = auth.uid()
    )
    OR EXISTS (
      SELECT 1
      FROM public.shops AS s
      WHERE s.id = enquiry_responses.shop_id
        AND s.owner_id = auth.uid()
    )
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "enquiry_responses_insert_assigned_seller" ON public.enquiry_responses;
CREATE POLICY "enquiry_responses_insert_assigned_seller"
  ON public.enquiry_responses
  FOR INSERT
  TO authenticated
  WITH CHECK (
    responded_by = auth.uid()
    AND (
      (
        public.is_active_user()
        AND EXISTS (
          SELECT 1
          FROM public.shops AS s
          JOIN public.enquiries AS e
            ON e.shop_id = s.id
          WHERE s.id = enquiry_responses.shop_id
            AND s.owner_id = auth.uid()
            AND s.status = 'active'
            AND e.id = enquiry_responses.enquiry_id
            AND e.status <> 'cancelled'
        )
      )
      OR public.is_admin()
    )
  );

DROP POLICY IF EXISTS "enquiry_responses_update_assigned_seller" ON public.enquiry_responses;
CREATE POLICY "enquiry_responses_update_assigned_seller"
  ON public.enquiry_responses
  FOR UPDATE
  TO authenticated
  USING (
    (
      public.is_active_user()
      AND EXISTS (
        SELECT 1
        FROM public.shops AS s
        JOIN public.enquiries AS e
          ON e.shop_id = s.id
        WHERE s.id = enquiry_responses.shop_id
          AND s.owner_id = auth.uid()
          AND s.status = 'active'
          AND e.id = enquiry_responses.enquiry_id
          AND e.status <> 'cancelled'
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
        JOIN public.enquiries AS e
          ON e.shop_id = s.id
        WHERE s.id = enquiry_responses.shop_id
          AND s.owner_id = auth.uid()
          AND s.status = 'active'
          AND e.id = enquiry_responses.enquiry_id
          AND e.status <> 'cancelled'
      )
    )
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "enquiry_responses_delete_admin_only" ON public.enquiry_responses;
CREATE POLICY "enquiry_responses_delete_admin_only"
  ON public.enquiry_responses
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- =============================================================================
-- End of migration.
-- Note: To grant the first admin account AFTER signup, run manually in the
-- Supabase SQL Editor (service-level context):
--
--   UPDATE public.profiles
--   SET role = 'admin'
--   WHERE email = 'your-admin-email@example.com';
--
-- Also note for Phase 4 (Admin dashboard updates via RLS):
--   Admin updates to profiles.role should be performed via an RPC or with
--   explicit GRANT UPDATE (role, is_active) inside a SECURITY DEFINER admin RPC
--   because column-level REVOKE intentionally blocks direct client updates to
--   profiles.role even for normal JWT requests.
-- =============================================================================
