import { useState, useEffect, useCallback, useRef } from 'react';
import {
  Package,
  Plus,
  Pencil,
  Trash2,
  Search,
  AlertCircle,
  Loader2,
  Eye,
  EyeOff,
  X,
  ImagePlus,
} from 'lucide-react';
import AppShell from '../../layouts/AppShell';
import { shopsService } from '../../services/discoveryService';
import { catalogService } from '../../services/catalogService';
import { storageService, STORAGE_BUCKETS } from '../../services/storageService';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { formatCurrency } from '../../utils/formatters';

const CATEGORIES = [
  'Electronics',
  'Fashion & Footwear',
  'Home & Kitchen',
  'Groceries',
  'Hardware & Tools',
  'Sports & Fitness',
  'Beauty & Wellness',
  'Books & Stationery',
  'General',
];

const EMPTY_FORM = {
  name: '',
  brand: '',
  category: 'Electronics',
  sku: '',
  price: '',
  stockStatus: 'in_stock',
  stockQuantity: '',
  tagsText: '',
  description: '',
  imageUrl: '',
  isActive: true,
};

export default function SellerCatalogPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const fileRef = useRef(null);

  const [shop, setShop] = useState(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [migrationMissing, setMigrationMissing] = useState(false);
  const [loadError, setLoadError] = useState('');

  const [searchTerm, setSearchTerm] = useState('');
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const loadCatalog = useCallback(async () => {
    if (!user?.id) {
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      setLoadError('');
      setMigrationMissing(false);
      const myShop = await shopsService.getMyShop(user.id);
      setShop(myShop);
      if (!myShop) {
        setProducts([]);
        return;
      }
      const list = await catalogService.listShopProducts(myShop.id);
      setProducts(list);
    } catch (err) {
      const msg = String(err?.message || '');
      if (msg.includes('public.products') || msg.includes('does not exist') || err?.code === '42P01') {
        setMigrationMissing(true);
      } else {
        setLoadError(msg || 'Could not load catalog.');
      }
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    loadCatalog();
  }, [loadCatalog]);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setSelectedFile(null);
    setPreviewUrl('');
    setEditorOpen(true);
  };

  const openEdit = (product) => {
    setEditingId(product.id);
    setForm({
      name: product.name || '',
      brand: product.brand || '',
      category: product.category || 'General',
      sku: product.sku || '',
      price: product.price != null ? String(product.price) : '',
      stockStatus: product.stockStatus || 'in_stock',
      stockQuantity: product.stockQuantity != null ? String(product.stockQuantity) : '',
      tagsText: Array.isArray(product.tags) ? product.tags.join(', ') : '',
      description: product.description || '',
      imageUrl: product.imageUrl || '',
      isActive: product.isActive !== false,
    });
    setSelectedFile(null);
    setPreviewUrl(product.imageUrl || '');
    setEditorOpen(true);
  };

  const handleSave = async (event) => {
    event.preventDefault();
    if (!shop?.id || !user?.id) return;
    if (form.name.trim().length < 2) {
      showToast({ title: 'Name required', description: 'Enter at least 2 characters.', tone: 'error' });
      return;
    }
    try {
      setSaving(true);
      let finalImageUrl = form.imageUrl;
      if (selectedFile) {
        const uploaded = await storageService.uploadImage({
          bucket: STORAGE_BUCKETS.PRODUCT_IMAGES,
          userId: user.id,
          file: selectedFile,
        });
        finalImageUrl = uploaded.publicUrl || '';
      }

      const tags = form.tagsText.split(',').map((t) => t.trim()).filter(Boolean);
      const payload = {
        shopId: shop.id,
        name: form.name,
        brand: form.brand,
        category: form.category,
        sku: form.sku,
        price: form.price === '' ? null : Number(form.price),
        stockStatus: form.stockStatus,
        stockQuantity: form.stockQuantity === '' ? null : Number(form.stockQuantity),
        tags,
        description: form.description,
        imageUrl: finalImageUrl,
        isActive: form.isActive,
      };

      if (editingId) {
        await catalogService.updateProduct(editingId, payload);
        showToast({ title: 'Product updated', description: 'Queued for RAG sync.', tone: 'success' });
      } else {
        await catalogService.createProduct(payload);
        showToast({ title: 'Product added', description: 'Queued for AI search.', tone: 'success' });
      }
      setEditorOpen(false);
      loadCatalog();
    } catch (err) {
      showToast({ title: 'Save failed', description: err?.message || 'Try again.', tone: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (product) => {
    try {
      await catalogService.updateProduct(product.id, { isActive: !product.isActive });
      setProducts((prev) =>
        prev.map((p) => (p.id === product.id ? { ...p, isActive: !p.isActive } : p))
      );
    } catch (err) {
      showToast({ title: 'Failed', description: err?.message, tone: 'error' });
    }
  };

  const handleDelete = async (product) => {
    if (!window.confirm(`Delete "${product.name}"?`)) return;
    try {
      setDeletingId(product.id);
      await catalogService.deleteProduct(product.id);
      setProducts((prev) => prev.filter((p) => p.id !== product.id));
    } catch (err) {
      showToast({ title: 'Failed', description: err?.message, tone: 'error' });
    } finally {
      setDeletingId(null);
    }
  };

  const filtered = products.filter((p) => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return true;
    return `${p.name} ${p.brand} ${p.category} ${p.sku} ${(p.tags || []).join(' ')}`
      .toLowerCase()
      .includes(q);
  });

  return (
    <AppShell
      role="seller"
      title="Catalog"
      subtitle={shop?.name || 'Optional products for AI search'}
      headerRight={
        shop && !migrationMissing ? (
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1 rounded-full bg-violet-500 px-3 py-1.5 text-[11px] font-bold text-white"
          >
            <Plus className="h-3.5 w-3.5" />
            Add
          </button>
        ) : null
      }
    >
      {loading ? (
        <div className="py-12 text-center text-xs text-slate-400">Loading catalog...</div>
      ) : migrationMissing ? (
        <div className="flex items-start gap-2.5 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
          <div>
            <p className="font-bold">Phase 6 migration not applied yet</p>
            <p className="mt-1 text-amber-200/80">
              Run <code>20261230000002_phase6_catalog_geo_rag_outbox.sql</code> in Supabase SQL
              Editor to turn on product catalog, Storage photos, and RAG embeddings.
            </p>
          </div>
        </div>
      ) : loadError ? (
        <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-xs text-rose-200">
          {loadError}
        </div>
      ) : !shop ? (
        <div className="rounded-3xl border border-white/[0.08] bg-[#15151E] p-6 text-center text-xs text-slate-400">
          Set up your shop profile first before adding catalog items.
        </div>
      ) : (
        <>
          <div className="mb-4 flex items-center gap-2 rounded-2xl border border-white/10 bg-[#15151E] px-3 py-2">
            <Search className="h-4 w-4 shrink-0 text-violet-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search your products..."
              className="w-full bg-transparent text-xs text-white placeholder:text-slate-500 focus:outline-none"
            />
          </div>

          {filtered.length === 0 ? (
            <div className="rounded-3xl border border-white/[0.08] bg-[#15151E] p-8 text-center">
              <Package className="mx-auto h-9 w-9 text-slate-600" />
              <p className="mt-3 font-display text-sm font-bold text-white">
                No products yet
              </p>
              <button
                type="button"
                onClick={openCreate}
                className="mt-4 inline-flex items-center gap-1.5 rounded-2xl bg-violet-500 px-5 py-2.5 text-xs font-bold text-white"
              >
                <Plus className="h-4 w-4" />
                Add First Product
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {filtered.map((p) => (
                <article
                  key={p.id}
                  className="flex gap-3 rounded-2xl border border-white/[0.08] bg-[#15151E] p-3"
                >
                  <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-[#0B0B10]">
                    {p.imageUrl ? (
                      <img src={p.imageUrl} alt={p.name} className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-slate-600">
                        <Package className="h-6 w-6" />
                      </div>
                    )}
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex items-start justify-between gap-2">
                      <p className="truncate font-display text-sm font-bold text-white">{p.name}</p>
                      {p.price != null && (
                        <span className="shrink-0 text-xs font-extrabold text-violet-300">
                          {formatCurrency(p.price, p.currency || 'INR')}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-400">
                      {p.category} · {p.isActive ? p.stockStatus.replace('_', ' ') : 'hidden'}
                    </p>
                    <div className="mt-auto flex items-center gap-1.5 pt-2">
                      <button
                        type="button"
                        onClick={() => handleToggle(p)}
                        className="rounded-lg bg-white/[0.06] p-1.5 text-slate-300 hover:bg-white/10"
                        aria-label="Toggle visibility"
                      >
                        {p.isActive ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => openEdit(p)}
                        className="rounded-lg bg-violet-500/20 p-1.5 text-violet-300"
                        aria-label="Edit product"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={deletingId === p.id}
                        onClick={() => handleDelete(p)}
                        className="rounded-lg bg-rose-500/15 p-1.5 text-rose-300 disabled:opacity-50"
                        aria-label="Delete product"
                      >
                        {deletingId === p.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Trash2 className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </>
      )}

      {/* Dark Add/Edit Sheet */}
      {editorOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-2 backdrop-blur-sm sm:items-center">
          <div className="max-h-[90vh] w-full max-w-[430px] overflow-y-auto rounded-3xl border border-white/10 bg-[#15151E] p-5 text-white">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h2 className="font-display text-base font-extrabold">
                {editingId ? 'Edit Product' : 'Add Product'}
              </h2>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-4 space-y-3">
              <input
                ref={fileRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    setSelectedFile(file);
                    setPreviewUrl(URL.createObjectURL(file));
                  }
                }}
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="flex w-full items-center justify-center gap-2 overflow-hidden rounded-2xl border border-dashed border-violet-400/40 bg-[#0B0B10] py-4 text-xs font-semibold text-violet-200"
              >
                {previewUrl ? (
                  <img src={previewUrl} alt="Preview" className="h-24 w-24 rounded-xl object-cover" />
                ) : (
                  <>
                    <ImagePlus className="h-4 w-4 text-violet-400" />
                    Upload Product Photo
                  </>
                )}
              </button>

              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                placeholder="Product name *"
                className="w-full rounded-xl border border-white/10 bg-[#0B0B10] px-3 py-2.5 text-xs text-white placeholder:text-slate-500 focus:border-violet-400 focus:outline-none"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={form.brand}
                  onChange={(e) => setForm((p) => ({ ...p, brand: e.target.value }))}
                  placeholder="Brand"
                  className="rounded-xl border border-white/10 bg-[#0B0B10] px-3 py-2 text-xs text-white"
                />
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.price}
                  onChange={(e) => setForm((p) => ({ ...p, price: e.target.value }))}
                  placeholder="Price (₹)"
                  className="rounded-xl border border-white/10 bg-[#0B0B10] px-3 py-2 text-xs text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={form.category}
                  onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                  className="rounded-xl border border-white/10 bg-[#0B0B10] px-3 py-2 text-xs text-white"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <select
                  value={form.stockStatus}
                  onChange={(e) => setForm((p) => ({ ...p, stockStatus: e.target.value }))}
                  className="rounded-xl border border-white/10 bg-[#0B0B10] px-3 py-2 text-xs text-white"
                >
                  <option value="in_stock">In Stock</option>
                  <option value="low_stock">Low Stock</option>
                  <option value="out_of_stock">Out of Stock</option>
                </select>
              </div>
              <input
                type="text"
                value={form.tagsText}
                onChange={(e) => setForm((p) => ({ ...p, tagsText: e.target.value }))}
                placeholder="Tags (comma separated)"
                className="w-full rounded-xl border border-white/10 bg-[#0B0B10] px-3 py-2 text-xs text-white"
              />
              <textarea
                rows={2}
                value={form.description}
                onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                placeholder="Description / specs"
                className="w-full rounded-xl border border-white/10 bg-[#0B0B10] px-3 py-2 text-xs text-white"
              />
              <button
                type="submit"
                disabled={saving}
                className="w-full rounded-2xl bg-violet-500 py-3 text-xs font-bold text-white disabled:opacity-60"
              >
                {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Add Product'}
              </button>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
