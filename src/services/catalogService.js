/**
 * LocalLens Phase 6 Catalog, PostGIS Nearby & Hybrid RAG Search Services
 * --------------------------------------------------------------------------
 * Connects to `public.products`, `find_nearby_shops`, and
 * `search_products_hybrid` RPCs introduced in the Phase 6 migration.
 *
 * Strictly read/write under Supabase RLS — no service_role keys in browser.
 */
import { supabase, isSupabaseConfigured, supabaseConfigError } from './supabaseClient';

function requireSupabase() {
  if (!isSupabaseConfigured || !supabase) {
    const err = new Error(supabaseConfigError || 'Supabase is not configured.');
    err.code = 'SUPABASE_NOT_CONFIGURED';
    throw err;
  }
  return supabase;
}

function mapProductRow(row) {
  return {
    id: row.id ?? row.product_id,
    shopId: row.shop_id,
    shopName: row.shop_name ?? row.shops?.shop_name ?? '',
    sellerType: row.seller_type ?? row.shops?.seller_type ?? 'retailer',
    shopCity: row.shop_city ?? row.shops?.city ?? '',
    shopVerified: Boolean(row.shop_verified ?? row.shops?.verified),
    name: row.name ?? row.product_name,
    brand: row.brand || '',
    category: row.category || 'General',
    description: row.description || '',
    sku: row.sku || '',
    tags: Array.isArray(row.tags) ? row.tags : [],
    price: row.price != null ? Number(row.price) : null,
    currency: row.currency || 'INR',
    stockStatus: row.stock_status || 'in_stock',
    stockQuantity: row.stock_quantity != null ? Number(row.stock_quantity) : null,
    imageUrl: row.image_url || '',
    attributes: row.attributes && typeof row.attributes === 'object' ? row.attributes : {},
    isActive: row.is_active !== false,
    distanceKm: row.distance_km != null ? Number(row.distance_km) : null,
    vectorScore: row.vector_score != null ? Number(row.vector_score) : null,
    keywordScore: row.keyword_score != null ? Number(row.keyword_score) : null,
    combinedScore: row.combined_score != null ? Number(row.combined_score) : null,
    createdAt: row.created_at || null,
    updatedAt: row.updated_at || null,
  };
}

function sanitizeTags(tags) {
  if (!Array.isArray(tags)) return [];
  return Array.from(
    new Set(
      tags
        .map((t) => String(t).trim().toLowerCase())
        .filter(Boolean)
        .slice(0, 25)
    )
  );
}

function sanitizeImageUrl(url) {
  if (!url) return null;
  const trimmed = String(url).trim();
  return /^https?:\/\//i.test(trimmed) ? trimmed : null;
}

export const catalogService = {
  async listShopProducts(shopId) {
    const client = requireSupabase();
    const { data, error } = await client
      .from('products')
      .select(
        'id, shop_id, name, brand, category, description, sku, tags, price, currency, stock_status, stock_quantity, image_url, attributes, is_active, created_at, updated_at'
      )
      .eq('shop_id', shopId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return (data || []).map(mapProductRow);
  },

  /**
   * Public catalog feed across active shops for the app Home & Categories tabs.
   * Gracefully returns [] if the Phase 6 `products` table isn't migrated yet.
   */
  async listPublicCatalog({ category = null, limit = 40 } = {}) {
    const client = requireSupabase();
    let query = client
      .from('products')
      .select(
        'id, shop_id, name, brand, category, description, sku, tags, price, currency, stock_status, stock_quantity, image_url, attributes, is_active, created_at, updated_at, shops!inner(shop_name, seller_type, city, verified, status)'
      )
      .eq('is_active', true)
      .eq('shops.status', 'active')
      .order('created_at', { ascending: false })
      .limit(limit);

    if (category && category !== 'All') {
      query = query.ilike('category', category);
    }

    const { data, error } = await query;
    if (error) throw error;
    return (data || []).map(mapProductRow);
  },

  async createProduct({
    shopId,
    name,
    brand = '',
    category = 'General',
    description = '',
    sku = '',
    tags = [],
    price = null,
    stockStatus = 'in_stock',
    stockQuantity = null,
    imageUrl = '',
    attributes = {},
    isActive = true,
  }) {
    const client = requireSupabase();
    const { data, error } = await client
      .from('products')
      .insert({
        shop_id: shopId,
        name: name.trim(),
        brand: brand.trim() || null,
        category: category.trim() || 'General',
        description: description.trim() || null,
        sku: sku.trim() || null,
        tags: sanitizeTags(tags),
        price: price !== '' && price !== null && !Number.isNaN(Number(price)) ? Number(price) : null,
        currency: 'INR',
        stock_status: stockStatus,
        stock_quantity:
          stockQuantity !== '' && stockQuantity !== null && !Number.isNaN(Number(stockQuantity))
            ? Number(stockQuantity)
            : null,
        image_url: sanitizeImageUrl(imageUrl),
        attributes: attributes && typeof attributes === 'object' ? attributes : {},
        is_active: Boolean(isActive),
      })
      .select()
      .single();

    if (error) throw error;
    return mapProductRow(data);
  },

  async updateProduct(productId, updates) {
    const client = requireSupabase();
    const payload = {
      ...(updates.name !== undefined ? { name: updates.name.trim() } : {}),
      ...(updates.brand !== undefined ? { brand: updates.brand.trim() || null } : {}),
      ...(updates.category !== undefined ? { category: updates.category.trim() || 'General' } : {}),
      ...(updates.description !== undefined
        ? { description: updates.description.trim() || null }
        : {}),
      ...(updates.sku !== undefined ? { sku: updates.sku.trim() || null } : {}),
      ...(updates.tags !== undefined ? { tags: sanitizeTags(updates.tags) } : {}),
      ...(updates.price !== undefined
        ? {
            price:
              updates.price !== '' && updates.price !== null && !Number.isNaN(Number(updates.price))
                ? Number(updates.price)
                : null,
          }
        : {}),
      ...(updates.stockStatus !== undefined ? { stock_status: updates.stockStatus } : {}),
      ...(updates.stockQuantity !== undefined
        ? {
            stock_quantity:
              updates.stockQuantity !== '' &&
              updates.stockQuantity !== null &&
              !Number.isNaN(Number(updates.stockQuantity))
                ? Number(updates.stockQuantity)
                : null,
          }
        : {}),
      ...(updates.imageUrl !== undefined ? { image_url: sanitizeImageUrl(updates.imageUrl) } : {}),
      ...(updates.attributes !== undefined ? { attributes: updates.attributes || {} } : {}),
      ...(updates.isActive !== undefined ? { is_active: Boolean(updates.isActive) } : {}),
    };

    const { data, error } = await client
      .from('products')
      .update(payload)
      .eq('id', productId)
      .select()
      .single();

    if (error) throw error;
    return mapProductRow(data);
  },

  async deleteProduct(productId) {
    const client = requireSupabase();
    const { error } = await client.from('products').delete().eq('id', productId);
    if (error) throw error;
  },

  /**
   * PostGIS radius search for active shops (returns distance_km sorted ASC).
   */
  async findNearbyShops({ lat, lng, radiusKm = 10, sellerType = null, limit = 30 }) {
    const client = requireSupabase();
    const { data, error } = await client.rpc('find_nearby_shops', {
      p_lat: Number(lat),
      p_lng: Number(lng),
      p_radius_km: Number(radiusKm),
      p_seller_type: sellerType || null,
      p_limit: Number(limit),
    });

    if (error) throw error;
    return (data || []).map((row) => ({
      id: row.id,
      name: row.shop_name,
      type: row.seller_type || 'retailer',
      category: row.category || 'General Store',
      description: row.description || '',
      address: row.address || row.city || 'Address not added yet',
      city: row.city || '',
      latitude: row.latitude,
      longitude: row.longitude,
      openHours: row.open_hours || 'Hours not set',
      minOrder: row.min_order_qty || null,
      verified: Boolean(row.verified),
      availability: 'in_stock',
      rating: Number(row.rating || 0),
      reviewCount: Number(row.review_count || 0),
      distanceKm: row.distance_km != null ? Number(row.distance_km) : null,
    }));
  },

  /**
   * Hybrid catalog search (keyword + optional 768-dim RAG embedding + PostGIS geo).
   * In Phase 7, the RAG service generates `queryEmbedding` server-side.
   */
  async searchProductsHybrid({
    queryText = '',
    queryEmbedding = null,
    lat = null,
    lng = null,
    radiusKm = 15,
    category = null,
    maxPrice = null,
    limit = 20,
  } = {}) {
    const client = requireSupabase();
    const { data, error } = await client.rpc('search_products_hybrid', {
      p_query_text: queryText?.trim() || null,
      p_query_embedding: Array.isArray(queryEmbedding) ? queryEmbedding : null,
      p_lat: lat != null ? Number(lat) : null,
      p_lng: lng != null ? Number(lng) : null,
      p_radius_km: Number(radiusKm),
      p_category: category || null,
      p_max_price: maxPrice != null && maxPrice !== '' ? Number(maxPrice) : null,
      p_limit: Number(limit),
    });

    if (error) throw error;
    return (data || []).map(mapProductRow);
  },

  /**
   * Calls the Node.js RAG worker API (`VITE_WORKER_API_URL/rag/search`) for full
   * vector embedding + grounded AI answer, falling back cleanly to Supabase
   * hybrid full-text/geo search when the worker API is not configured.
   */
  async smartRagSearch({
    queryText = '',
    lat = null,
    lng = null,
    radiusKm = 15,
    category = null,
    maxPrice = null,
    limit = 8,
  } = {}) {
    const workerBaseUrl = (import.meta.env.VITE_WORKER_API_URL || '').trim().replace(/\/$/, '');
    if (workerBaseUrl) {
      try {
        const res = await fetch(`${workerBaseUrl}/rag/search`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            queryText,
            lat,
            lng,
            radiusKm,
            category,
            maxPrice,
            limit,
            includeAnswer: true,
          }),
        });
        if (res.ok) {
          const data = await res.json();
          return {
            mode: data.mode || 'hybrid_vector_keyword',
            answer: data.answer || null,
            matches: (data.matches || []).map(mapProductRow),
            cacheHit: Boolean(data.cacheHit),
          };
        }
      } catch {
        // Fall through cleanly to direct Supabase hybrid RPC
      }
    }

    const matches = await this.searchProductsHybrid({
      queryText,
      lat,
      lng,
      radiusKm,
      category,
      maxPrice,
      limit,
    });
    return {
      mode: 'keyword',
      answer: null,
      matches,
      cacheHit: false,
    };
  },
};
