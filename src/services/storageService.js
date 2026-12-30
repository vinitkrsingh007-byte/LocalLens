/**
 * LocalLens Phase 6 Storage Service
 * --------------------------------------------------------------------------
 * Safe client-side image compression + upload helpers for Supabase Storage:
 *   - `product-images` (public catalog photos, max 5 MB)
 *   - `enquiry-scans`  (private customer scan photos, max 5 MB, signed URLs)
 *
 * All uploads are stored under `<userId>/<uuid>.jpg` to satisfy Storage RLS.
 */
import { supabase, isSupabaseConfigured, supabaseConfigError } from './supabaseClient';

export const STORAGE_BUCKETS = {
  PRODUCT_IMAGES: 'product-images',
  ENQUIRY_SCANS: 'enquiry-scans',
};

const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_BYTES = 5 * 1024 * 1024; // 5 MB (matches bucket limit in SQL migration)

function requireSupabase() {
  if (!isSupabaseConfigured || !supabase) {
    const err = new Error(supabaseConfigError || 'Supabase is not configured.');
    err.code = 'SUPABASE_NOT_CONFIGURED';
    throw err;
  }
  return supabase;
}

function generateObjectName() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${crypto.randomUUID()}.jpg`;
  }
  return `${Date.now()}-${Math.random().toString(16).slice(2)}.jpg`;
}

async function compressFileToJpegBlob(file, maxDim = 1280, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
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
        canvas.toBlob(
          (blob) => {
            if (!blob) {
              reject(new Error('Could not compress image.'));
              return;
            }
            resolve(blob);
          },
          'image/jpeg',
          quality
        );
      };
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.src = reader.result;
    };
    reader.onerror = () => reject(new Error('Could not read file.'));
    reader.readAsDataURL(file);
  });
}

function validateImageFile(file) {
  if (!file) throw new Error('Please choose an image file.');
  if (!ALLOWED_TYPES.has(file.type)) {
    throw new Error('Only JPG, PNG, and WebP images are allowed.');
  }
  if (file.size > MAX_BYTES * 3) {
    throw new Error('Image is too large. Please pick a file smaller than 15 MB.');
  }
}

export const storageService = {
  /**
   * Uploads a compressed JPEG image under `<userId>/<uuid>.jpg`.
   * Returns `{ bucket, path, publicUrl }` (`publicUrl` is null for private buckets).
   */
  async uploadImage({ bucket, userId, file }) {
    const client = requireSupabase();
    if (!userId) throw new Error('You must be signed in to upload images.');
    if (!Object.values(STORAGE_BUCKETS).includes(bucket)) {
      throw new Error('Unsupported storage bucket.');
    }
    validateImageFile(file);

    const compressedBlob = await compressFileToJpegBlob(file);
    if (compressedBlob.size > MAX_BYTES) {
      throw new Error('Compressed image exceeds the 5 MB limit.');
    }

    const path = `${userId}/${generateObjectName()}`;
    const { error } = await client.storage.from(bucket).upload(path, compressedBlob, {
      contentType: 'image/jpeg',
      cacheControl: '3600',
      upsert: false,
    });

    if (error) throw error;

    const publicUrl =
      bucket === STORAGE_BUCKETS.PRODUCT_IMAGES
        ? client.storage.from(bucket).getPublicUrl(path)?.data?.publicUrl || null
        : null;

    return { bucket, path, publicUrl };
  },

  /**
   * Generates a short-lived signed URL for private `enquiry-scans` objects.
   */
  async createSignedScanUrl(path, expiresInSeconds = 300) {
    const client = requireSupabase();
    const { data, error } = await client.storage
      .from(STORAGE_BUCKETS.ENQUIRY_SCANS)
      .createSignedUrl(path, expiresInSeconds);

    if (error) throw error;
    return data?.signedUrl || '';
  },

  async deleteImage(bucket, path) {
    const client = requireSupabase();
    const { error } = await client.storage.from(bucket).remove([path]);
    if (error) throw error;
  },
};
