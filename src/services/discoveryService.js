/**
 * LocalLens Phase 4 Supabase Data Services
 * --------------------------------------------------------------------------
 * Connects shops, enquiries, enquiry_responses, and admin moderation directly
 * to Supabase PostgreSQL under Row Level Security (RLS).
 *
 * Gemini AI product vision remains unconfigured until Phase 5 (server-side API).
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

function minutesSince(isoString) {
  if (!isoString) return 0;
  const diffMs = Date.now() - new Date(isoString).getTime();
  return Math.max(0, Math.floor(diffMs / 60000));
}

function mapShopRowToSeller(row) {
  return {
    id: row.id,
    ownerId: row.owner_id,
    name: row.shop_name,
    type: row.seller_type || 'retailer',
    category: row.category || 'General Store',
    description: row.description || '',
    address: row.address || row.city || 'Address not added yet',
    city: row.city || '',
    latitude: row.latitude,
    longitude: row.longitude,
    phone: row.phone || '',
    email: row.email || '',
    openHours: row.open_hours || 'Hours not set',
    minOrder: row.min_order_qty || null,
    verified: Boolean(row.verified),
    status: row.status || 'review',
    availability: row.status === 'active' ? 'in_stock' : 'out_of_stock',
    rating: Number(row.rating || 0),
    reviewCount: Number(row.review_count || 0),
    distanceKm: null, // Geospatial distance calculation arrives in Phase 5
    createdAt: row.created_at,
  };
}

function mapEnquiryRow(row) {
  const response = Array.isArray(row.enquiry_responses)
    ? row.enquiry_responses[0] || null
    : row.enquiry_responses || null;

  return {
    id: row.id,
    shortId: `ENQ-${String(row.id).slice(0, 6).toUpperCase()}`,
    customerId: row.customer_id,
    shopId: row.shop_id,
    shopName: row.shops?.shop_name || '',
    shopType: row.shops?.seller_type || '',
    shopCity: row.shops?.city || '',
    productName: row.product_name,
    description: row.description || '',
    category: row.category || 'General',
    sku: row.sku || '—',
    productImage: row.image_url || '',
    quantity: row.quantity ?? 1,
    message: row.customer_message || '',
    locationText: row.location_text || 'Location shared after confirmation',
    customerName: 'Customer', // Private name/phone/email unlocked ONLY via RPC after YES
    distanceLabel: row.location_text || 'Nearby',
    status: row.status || 'pending',
    minutesAgo: minutesSince(row.created_at),
    createdAt: row.created_at,
    availability: response ? Boolean(response.availability) : null,
    quotedPrice: response?.quoted_price != null ? Number(response.quoted_price) : null,
    currency: response?.currency || 'INR',
    availableQuantity: response?.available_quantity ?? null,
    sellerNote: response?.seller_note || '',
    respondedAt: response?.updated_at || null,
  };
}

async function resizeImageToJpegPayload(imageSource, maxDim = 1024, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
      const width = Math.max(1, Math.round((img.width || 1) * scale));
      const height = Math.max(1, Math.round((img.height || 1) * scale));
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);
      const dataUrl = canvas.toDataURL('image/jpeg', quality);
      const commaIndex = dataUrl.indexOf(',');
      if (commaIndex === -1) {
        reject(new Error('Could not encode image.'));
        return;
      }
      resolve({
        mimeType: 'image/jpeg',
        imageBase64: dataUrl.slice(commaIndex + 1),
      });
    };
    img.onerror = () => reject(new Error('Could not read the selected image.'));
    img.src = imageSource;
  });
}

export const productService = {
  /**
   * Sends a compressed JPEG copy to the secure server-side Gemini Vision endpoint
   * (`POST /api/identify-product`). Never exposes any Gemini API key in the browser.
   */
  async identifyProductFromImage(imageUrl) {
    if (!imageUrl) {
      throw new Error('Please upload or capture a product image first.');
    }

    const { mimeType, imageBase64 } = await resizeImageToJpegPayload(imageUrl);

    let accessToken = '';
    if (isSupabaseConfigured && supabase) {
      const { data } = await supabase.auth.getSession();
      accessToken = data?.session?.access_token || '';
    }

    const response = await fetch(`${import.meta.env.VITE_API_BASE_URL || ''}/api/identify-product`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      },
      body: JSON.stringify({ mimeType, imageBase64 }),
    });

    const contentType = response.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      const err = new Error(
        'The /api/identify-product serverless endpoint is not active in plain Vite dev mode. Use `vercel dev` or deploy to Vercel with GEMINI_API_KEY configured.'
      );
      err.code = 'API_UNAVAILABLE_LOCAL';
      throw err;
    }

    const payload = await response.json();
    if (!response.ok) {
      const err = new Error(payload?.error || 'Could not identify the product image.');
      err.code = payload?.code || 'IDENTIFY_FAILED';
      throw err;
    }

    return {
      id: `ai-${Date.now()}`,
      name: payload.product.name,
      brand: payload.product.brand,
      category: payload.product.category,
      description: payload.product.description,
      suggestedKeywords: payload.product.suggestedKeywords || [],
      matchScore: payload.product.matchScore ?? 75,
      sku: '',
      image: imageUrl,
      source: 'gemini',
    };
  },
};

export const shopsService = {
  async listActiveShops() {
    const client = requireSupabase();
    const { data, error } = await client
      .from('shops')
      .select(
        'id, owner_id, shop_name, seller_type, category, description, address, city, latitude, longitude, phone, email, open_hours, min_order_qty, verified, status, rating, review_count, created_at'
      )
      .eq('status', 'active')
      .order('verified', { ascending: false })
      .order('created_at', { ascending: false });

    if (error) throw error;
    return (data || []).map(mapShopRowToSeller);
  },

  async getMyShop(ownerId) {
    const client = requireSupabase();
    const { data, error } = await client
      .from('shops')
      .select(
        'id, owner_id, shop_name, seller_type, category, description, address, city, latitude, longitude, phone, email, open_hours, min_order_qty, verified, status, rating, review_count, created_at, updated_at'
      )
      .eq('owner_id', ownerId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) throw error;
    return data ? mapShopRowToSeller(data) : null;
  },

  async createMyShop({
    ownerId,
    shopName,
    sellerType = 'retailer',
    city = '',
    category = '',
    address = '',
    phone = '',
    email = '',
    openHours = '',
  }) {
    const client = requireSupabase();
    const { data, error } = await client
      .from('shops')
      .insert({
        owner_id: ownerId,
        shop_name: shopName.trim(),
        seller_type: sellerType === 'wholesaler' ? 'wholesaler' : 'retailer',
        city: city.trim(),
        category: category.trim() || null,
        address: address.trim() || null,
        phone: phone.trim() || null,
        email: email.trim() || null,
        open_hours: openHours.trim() || null,
      })
      .select()
      .single();

    if (error) throw error;
    return mapShopRowToSeller(data);
  },

  async updateMyShop(shopId, updates) {
    const client = requireSupabase();
    const payload = {
      ...(updates.shopName !== undefined ? { shop_name: updates.shopName.trim() } : {}),
      ...(updates.category !== undefined ? { category: updates.category.trim() || null } : {}),
      ...(updates.description !== undefined
        ? { description: updates.description.trim() || null }
        : {}),
      ...(updates.address !== undefined ? { address: updates.address.trim() || null } : {}),
      ...(updates.city !== undefined ? { city: updates.city.trim() } : {}),
      ...(updates.openHours !== undefined ? { open_hours: updates.openHours.trim() || null } : {}),
      ...(updates.phone !== undefined ? { phone: updates.phone.trim() || null } : {}),
      ...(updates.latitude !== undefined
        ? {
            latitude:
              updates.latitude !== '' && updates.latitude !== null && Number.isFinite(Number(updates.latitude))
                ? Number(updates.latitude)
                : null,
          }
        : {}),
      ...(updates.longitude !== undefined
        ? {
            longitude:
              updates.longitude !== '' && updates.longitude !== null && Number.isFinite(Number(updates.longitude))
                ? Number(updates.longitude)
                : null,
          }
        : {}),
      ...(updates.minOrderQty !== undefined
        ? { min_order_qty: updates.minOrderQty ? Number(updates.minOrderQty) : null }
        : {}),
    };

    const { data, error } = await client
      .from('shops')
      .update(payload)
      .eq('id', shopId)
      .select()
      .single();

    if (error) throw error;
    return mapShopRowToSeller(data);
  },

  async pauseMyShop(shopId) {
    const client = requireSupabase();
    const { data, error } = await client
      .from('shops')
      .update({ status: 'suspended' })
      .eq('id', shopId)
      .select()
      .single();

    if (error) throw error;
    return mapShopRowToSeller(data);
  },
};

export const enquiryService = {
  async createEnquiry({
    customerId,
    shopId,
    productName,
    description = '',
    category = '',
    sku = '',
    imageUrl = '',
    quantity = 1,
    customerMessage = '',
    locationText = '',
  }) {
    const client = requireSupabase();
    // Only store http(s) URLs to satisfy the database CHECK constraint
    const safeImageUrl =
      imageUrl && /^https?:\/\//i.test(imageUrl.trim()) ? imageUrl.trim() : null;

    const { data, error } = await client
      .from('enquiries')
      .insert({
        customer_id: customerId,
        shop_id: shopId,
        product_name: productName.trim(),
        description: description.trim() || null,
        category: category.trim() || null,
        sku: sku.trim() || null,
        image_url: safeImageUrl,
        quantity: Math.max(1, Number(quantity) || 1),
        customer_message: customerMessage.trim() || null,
        location_text: locationText.trim() || null,
      })
      .select(
        'id, customer_id, shop_id, product_name, description, category, sku, image_url, quantity, customer_message, location_text, status, created_at'
      )
      .single();

    if (error) throw error;
    return mapEnquiryRow(data);
  },

  async listCustomerEnquiries(customerId) {
    const client = requireSupabase();
    const { data, error } = await client
      .from('enquiries')
      .select(
        `
        id, customer_id, shop_id, product_name, description, category, sku, image_url,
        quantity, customer_message, location_text, status, created_at,
        shops ( shop_name, seller_type, city, address ),
        enquiry_responses ( availability, quoted_price, currency, available_quantity, seller_note, updated_at )
      `
      )
      .eq('customer_id', customerId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return (data || []).map(mapEnquiryRow);
  },

  async listSellerEnquiries(shopId) {
    const client = requireSupabase();
    const { data, error } = await client
      .from('enquiries')
      .select(
        `
        id, customer_id, shop_id, product_name, description, category, sku, image_url,
        quantity, customer_message, location_text, status, created_at,
        enquiry_responses ( availability, quoted_price, currency, available_quantity, seller_note, updated_at )
      `
      )
      .eq('shop_id', shopId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return (data || []).map(mapEnquiryRow);
  },

  async respondToEnquiry({
    enquiryId,
    shopId,
    respondedBy,
    availability,
    quotedPrice = null,
    sellerNote = '',
    availableQuantity = null,
  }) {
    const client = requireSupabase();
    const parsedPrice =
      quotedPrice !== '' && quotedPrice !== null && !Number.isNaN(Number(quotedPrice))
        ? Number(quotedPrice)
        : null;

    const { data, error } = await client
      .from('enquiry_responses')
      .upsert(
        {
          enquiry_id: enquiryId,
          shop_id: shopId,
          responded_by: respondedBy,
          availability: Boolean(availability),
          quoted_price: parsedPrice,
          currency: 'INR',
          available_quantity:
            availableQuantity !== null && availableQuantity !== ''
              ? Number(availableQuantity)
              : null,
          seller_note: sellerNote.trim() || null,
        },
        { onConflict: 'enquiry_id,shop_id' }
      )
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  /**
   * Calls privacy-safe SECURITY DEFINER RPC.
   * Returns ZERO rows unless seller owns active shop AND replied YES (confirmed).
   */
  async getConfirmedContact(enquiryId) {
    const client = requireSupabase();
    const { data, error } = await client.rpc('get_confirmed_enquiry_contact', {
      p_enquiry_id: enquiryId,
    });
    if (error) throw error;
    return Array.isArray(data) && data.length > 0 ? data[0] : null;
  },

  async cancelEnquiry(enquiryId) {
    const client = requireSupabase();
    const { data, error } = await client
      .from('enquiries')
      .update({ status: 'cancelled' })
      .eq('id', enquiryId)
      .select()
      .single();
    if (error) throw error;
    return mapEnquiryRow(data);
  },
};

export const adminService = {
  async getDashboardStats() {
    const client = requireSupabase();
    const [customersRes, sellersRes, shopsRes, enquiriesRes, confirmedRes] = await Promise.all([
      client
        .from('profiles')
        .select('id', { count: 'exact', head: true })
        .eq('role', 'customer'),
      client
        .from('profiles')
        .select('id', { count: 'exact', head: true })
        .eq('role', 'seller'),
      client.from('shops').select('id', { count: 'exact', head: true }),
      client.from('enquiries').select('id', { count: 'exact', head: true }),
      client
        .from('enquiry_responses')
        .select('id', { count: 'exact', head: true })
        .eq('availability', true),
    ]);

    const totalResponsesRes = await client
      .from('enquiry_responses')
      .select('id', { count: 'exact', head: true });

    const totalCustomers = customersRes.count || 0;
    const totalSellers = shopsRes.count ?? sellersRes.count ?? 0;
    const totalEnquiries = enquiriesRes.count || 0;
    const confirmedCount = confirmedRes.count || 0;
    const totalResponses = totalResponsesRes.count || 0;
    const confirmationRate =
      totalResponses > 0 ? `${Math.round((confirmedCount / totalResponses) * 100)}%` : '—';

    return {
      totalCustomers,
      totalSellers,
      totalEnquiries,
      confirmationRate,
    };
  },

  async listAllShops() {
    const client = requireSupabase();
    const { data, error } = await client
      .from('shops')
      .select(
        `
        id, owner_id, shop_name, seller_type, city, category, verified, status, created_at,
        profiles:owner_id ( full_name, email ),
        enquiries ( id )
      `
      )
      .order('created_at', { ascending: false });

    if (error) throw error;
    return (data || []).map((row) => ({
      id: row.id,
      shopName: row.shop_name,
      owner: row.profiles?.full_name || row.profiles?.email || 'Seller',
      ownerEmail: row.profiles?.email || '',
      type: row.seller_type || 'retailer',
      city: row.city || 'Location pending',
      category: row.category || '',
      enquiries: Array.isArray(row.enquiries) ? row.enquiries.length : 0,
      responseRate: row.status === 'active' ? 'Live' : '—',
      verified: Boolean(row.verified),
      status: row.status || 'review',
      createdAt: row.created_at,
    }));
  },

  async updateShopStatus(shopId, { status, verified }) {
    const client = requireSupabase();
    const payload = { status };
    if (verified !== undefined) payload.verified = Boolean(verified);

    const { data, error } = await client
      .from('shops')
      .update(payload)
      .eq('id', shopId)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async listRecentActivity(limit = 6) {
    const client = requireSupabase();
    const [shopsRes, enquiriesRes] = await Promise.all([
      client
        .from('shops')
        .select('id, shop_name, status, created_at')
        .order('created_at', { ascending: false })
        .limit(limit),
      client
        .from('enquiries')
        .select('id, product_name, status, created_at, shops ( shop_name )')
        .order('created_at', { ascending: false })
        .limit(limit),
    ]);

    const items = [];
    for (const s of shopsRes.data || []) {
      items.push({
        id: `shop-${s.id}`,
        title: s.status === 'review' ? 'Seller shop awaiting review' : `Shop status: ${s.status}`,
        detail: s.shop_name,
        minutesAgo: minutesSince(s.created_at),
        sortTs: new Date(s.created_at).getTime(),
        type: 'seller',
      });
    }
    for (const e of enquiriesRes.data || []) {
      items.push({
        id: `enq-${e.id}`,
        title:
          e.status === 'confirmed'
            ? 'Enquiry confirmed (YES)'
            : e.status === 'unavailable'
              ? 'Enquiry marked unavailable (NO)'
              : 'New customer enquiry',
        detail: `${e.product_name}${e.shops?.shop_name ? ` · ${e.shops.shop_name}` : ''}`,
        minutesAgo: minutesSince(e.created_at),
        sortTs: new Date(e.created_at).getTime(),
        type: e.status === 'confirmed' ? 'enquiry' : 'status',
      });
    }

    return items.sort((a, b) => b.sortTs - a.sortTs).slice(0, limit);
  },
};
