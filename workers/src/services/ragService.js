import { config } from '../config.js';
import { getSupabaseAdmin } from '../lib/supabaseAdmin.js';
import {
  generateEmbedding,
  generateGroundedAnswer,
  sha256Hex,
  toPgVectorLiteral,
} from '../lib/embeddings.js';
import {
  bumpCacheVersion,
  cacheGetJson,
  cacheSetJson,
  getCacheVersion,
} from '../lib/redis.js';

/**
 * Builds deterministic text chunk representing a product + its shop context
 * for semantic RAG indexing. Never includes private owner phone/email.
 */
export function buildProductDocument(product, shop) {
  const tags = Array.isArray(product.tags) ? product.tags.join(', ') : '';
  const attrs =
    product.attributes && typeof product.attributes === 'object'
      ? Object.entries(product.attributes)
          .map(([k, v]) => `${k}: ${v}`)
          .join('; ')
      : '';

  return [
    `Product: ${product.name}`,
    product.brand ? `Brand: ${product.brand}` : '',
    `Category: ${product.category || 'General'}`,
    product.sku ? `SKU: ${product.sku}` : '',
    product.price != null ? `Price: ${product.currency || 'INR'} ${product.price}` : '',
    `Stock: ${product.stock_status || 'in_stock'}`,
    tags ? `Tags: ${tags}` : '',
    attrs ? `Specifications: ${attrs}` : '',
    product.description ? `Description: ${product.description}` : '',
    shop?.shop_name ? `Shop: ${shop.shop_name} (${shop.seller_type || 'retailer'})` : '',
    shop?.city ? `City: ${shop.city}` : '',
  ]
    .filter(Boolean)
    .join('\n')
    .slice(0, 8000);
}

/**
 * Embeds a single product into `public.product_embeddings` (idempotent via content_hash).
 * Skips the Gemini API call when product text has not changed.
 */
export async function indexProductEmbedding(productId) {
  const supabase = getSupabaseAdmin();

  const { data: product, error } = await supabase
    .from('products')
    .select(
      `
      id, shop_id, name, brand, category, sku, tags, price, currency,
      stock_status, description, attributes, is_active,
      shops ( shop_name, seller_type, city, status )
    `
    )
    .eq('id', productId)
    .maybeSingle();

  if (error) throw error;
  if (!product || !product.is_active) {
    await deleteProductEmbedding(productId);
    return { status: 'removed', productId };
  }

  const contentText = buildProductDocument(product, product.shops);
  const contentHash = sha256Hex(contentText);

  const { data: existing } = await supabase
    .from('product_embeddings')
    .select('content_hash, embedding_model')
    .eq('product_id', productId)
    .maybeSingle();

  if (
    existing &&
    existing.content_hash === contentHash &&
    existing.embedding_model === config.gemini.embeddingModel
  ) {
    return { status: 'unchanged', productId };
  }

  const vector = await generateEmbedding(contentText, { taskType: 'RETRIEVAL_DOCUMENT' });
  const { error: upsertErr } = await supabase.from('product_embeddings').upsert(
    {
      product_id: product.id,
      shop_id: product.shop_id,
      embedding_model: config.gemini.embeddingModel,
      content_text: contentText,
      content_hash: contentHash,
      embedding: toPgVectorLiteral(vector),
    },
    { onConflict: 'product_id' }
  );

  if (upsertErr) throw upsertErr;
  await bumpCacheVersion('catalog');
  return { status: 'indexed', productId };
}

export async function deleteProductEmbedding(productId) {
  const supabase = getSupabaseAdmin();
  const { error } = await supabase
    .from('product_embeddings')
    .delete()
    .eq('product_id', productId);

  if (error) throw error;
  await bumpCacheVersion('catalog');
  return { status: 'deleted', productId };
}

/**
 * End-to-end Hybrid RAG Search:
 *   1. Check versioned Redis cache
 *   2. Generate query embedding (Gemini `RETRIEVAL_QUERY`) if configured
 *   3. Call PostgreSQL `search_products_hybrid` (vector + full-text + PostGIS radius)
 *   4. Generate grounded natural-language summary from retrieved inventory ONLY
 *   5. Cache response briefly in Redis
 */
export async function hybridRagSearch({
  queryText = '',
  lat = null,
  lng = null,
  radiusKm = 15,
  category = null,
  maxPrice = null,
  limit = 15,
  includeAnswer = true,
}) {
  const normalizedQuery = String(queryText || '').trim();
  const cacheVersion = await getCacheVersion('catalog');
  const cacheKey = `ll:rag:v${cacheVersion}:${sha256Hex(
    JSON.stringify({
      q: normalizedQuery.toLowerCase(),
      lat: lat != null ? Number(lat).toFixed(2) : null,
      lng: lng != null ? Number(lng).toFixed(2) : null,
      r: radiusKm,
      c: category,
      p: maxPrice,
      l: limit,
      a: includeAnswer,
    })
  )}`;

  const cached = await cacheGetJson(cacheKey);
  if (cached) {
    return { ...cached, cacheHit: true };
  }

  let queryEmbedding = null;
  let searchMode = 'keyword';
  if (normalizedQuery && config.gemini.apiKey) {
    try {
      const vec = await generateEmbedding(normalizedQuery, { taskType: 'RETRIEVAL_QUERY' });
      queryEmbedding = toPgVectorLiteral(vec);
      searchMode = 'hybrid_vector_keyword';
    } catch (err) {
      console.warn('[rag:search] Embedding unavailable, falling back to keyword:', err?.message);
    }
  }

  const supabase = getSupabaseAdmin();
  const { data: matches, error } = await supabase.rpc('search_products_hybrid', {
    p_query_text: normalizedQuery || null,
    p_query_embedding: queryEmbedding,
    p_lat: lat != null ? Number(lat) : null,
    p_lng: lng != null ? Number(lng) : null,
    p_radius_km: Number(radiusKm),
    p_category: category || null,
    p_max_price: maxPrice != null && maxPrice !== '' ? Number(maxPrice) : null,
    p_limit: Math.min(Number(limit) || 15, 50),
  });

  if (error) throw error;
  const rows = matches || [];

  let answer = null;
  if (includeAnswer && normalizedQuery && rows.length > 0 && config.gemini.apiKey) {
    answer = await generateGroundedAnswer({ queryText: normalizedQuery, matches: rows });
  }

  const result = {
    query: normalizedQuery,
    mode: searchMode,
    total: rows.length,
    answer,
    matches: rows,
    cacheHit: false,
  };

  await cacheSetJson(cacheKey, result, config.redis.searchCacheTtlSec);
  return result;
}
