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
import { ProductGridSkeleton } from '../../components/app/AppSkeletons';
import { shopsService } from '../../services/discoveryService';
import { catalogService } from '../../services/catalogService';
import { storageService, STORAGE_BUCKETS } from '../../services/storageService';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { formatCurrency } from '../../utils/formatters';

const CATEGORIES = [
  'Electronics',
  'Footwear',
  'Kitchen',
  'Home decor',
  'Audio',
  'Grocery',
  'Lifestyle',
  'Tools & hardware',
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
            className="inline-flex h-10 items-center gap-1 rounded-full bg-limeaccent-300 px-3.5 text-xs font-bold text-brand-600 active:bg-limeaccent-400"
          >
            <Plus size={16} />
            Add
          </button>
        ) : null
      }
    >
      <div className="px-4 py-4">
        {loading ? (
          <ProductGridSkeleton count={4} />
        ) : migrationMissing ? (
          <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
            <AlertCircle size={18} className="mt-0.5 shrink-0 text-amber-700" />
            <div>
              <p className="font-bold">Phase 6 migration not applied yet</p>
              <p className="mt-1">
                Run <code>20261230000002_phase6_catalog_geo_rag_outbox.sql</code> in Supabase SQL
                Editor to turn on product catalog, Storage photos, and RAG embeddings.
              </p>
            </div>
          </div>
        ) : loadError ? (
          <div className="rounded-2xl bg-rose-50 p-5 text-center">
            <AlertCircle size={28} className="mx-auto text-rose-600" />
            <p className="mt-2 text-sm font-semibold text-charcoal">{loadError}</p>
            <button
              type="button"
              onClick={loadCatalog}
              className="mt-3 h-11 rounded-lg bg-brand-600 px-4 text-sm font-semibold text-white"
            >
              Try again
            </button>
          </div>
        ) : !shop ? (
          <div className="rounded-2xl bg-ivory p-6 text-center text-sm text-muted">
            Set up your shop profile first before adding catalog items.
          </div>
        ) : (
          <>
            <div className="mb-4 flex h-12 items-center gap-2 rounded-xl border border-gray-200 bg-ivory px-3 focus-within:border-brand-600 focus-within:bg-white">
              <Search size={18} className="shrink-0 text-muted" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search your products..."
                aria-label="Search your products"
                className="w-full bg-transparent text-base text-charcoal outline-none placeholder:text-muted"
              />
            </div>

            {filtered.length === 0 ? (
              <div className="rounded-2xl bg-ivory p-8 text-center">
                <Package size={36} className="mx-auto text-muted" />
                <p className="mt-2 font-display text-base font-bold text-charcoal">No products yet</p>
                <button
                  type="button"
                  onClick={openCreate}
                  className="mt-4 inline-flex h-11 items-center gap-1.5 rounded-xl bg-brand-600 px-5 text-sm font-semibold text-white active:bg-brand-700"
                >
                  <Plus size={18} />
                  Add first product
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {filtered.map((p) => (
                  <article
                    key={p.id}
                    className="flex gap-3 rounded-2xl border border-gray-200 bg-white p-3"
                  >
                    <div className="size-20 shrink-0 overflow-hidden rounded-xl bg-ivory">
                      {p.imageUrl ? (
                        <img src={p.imageUrl} alt={p.name} className="h-full w-full object-cover" />
                      ) : (
                        <div className="grid h-full w-full place-items-center text-muted/60">
                          <Package size={24} />
                        </div>
                      )}
                    </div>
                    <div className="flex min-w-0 flex-1 flex-col">
                      <div className="flex items-start justify-between gap-2">
                        <p className="truncate font-display text-sm font-bold text-charcoal">{p.name}</p>
                        {p.price != null && (
                          <span className="shrink-0 text-xs font-extrabold text-brand-600">
                            {formatCurrency(p.price, p.currency || 'INR')}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-muted">
                        {p.category} · {p.isActive ? p.stockStatus.replace('_', ' ') : 'hidden'}
                      </p>
                      <div className="mt-auto flex items-center gap-2 pt-2">
                        <button
                          type="button"
                          onClick={() => handleToggle(p)}
                          className="grid size-10 place-items-center rounded-lg bg-ivory text-charcoal active:bg-gray-200"
                          aria-label="Toggle visibility"
                        >
                          {p.isActive ? <Eye size={16} /> : <EyeOff size={16} />}
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(p)}
                          className="grid size-10 place-items-center rounded-lg bg-brand-50 text-brand-600 active:bg-brand-100"
                          aria-label="Edit product"
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          type="button"
                          disabled={deletingId === p.id}
                          onClick={() => handleDelete(p)}
                          className="grid size-10 place-items-center rounded-lg bg-rose-50 text-rose-600 active:bg-rose-100 disabled:opacity-50"
                          aria-label="Delete product"
                        >
                          {deletingId === p.id ? (
                            <Loader2 size={16} className="animate-spin" />
                          ) : (
                            <Trash2 size={16} />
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
      </div>

      {/* Add/Edit Bottom Sheet */}
      {editorOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-charcoal/50 backdrop-blur-[2px]">
          <div className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-white p-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))] text-charcoal shadow-elevated">
            <div className="flex items-center justify-between border-b border-gray-200 pb-3">
              <h2 className="font-display text-lg font-extrabold">
                {editingId ? 'Edit product' : 'Add product'}
              </h2>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                aria-label="Close"
                className="grid size-11 place-items-center rounded-full text-muted hover:bg-ivory"
              >
                <X size={20} />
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
                className="flex w-full items-center justify-center gap-2 overflow-hidden rounded-2xl border-2 border-dashed border-brand-200 bg-ivory py-4 text-xs font-semibold text-brand-600"
              >
                {previewUrl ? (
                  <img src={previewUrl} alt="Preview" className="size-24 rounded-xl object-cover" />
                ) : (
                  <>
                    <ImagePlus size={18} />
                    Upload product photo
                  </>
                )}
              </button>

              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                placeholder="Product name *"
                className="h-12 w-full rounded-xl border border-gray-200 bg-ivory px-3.5 text-base outline-none focus:border-brand-600 focus:bg-white"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={form.brand}
                  onChange={(e) => setForm((p) => ({ ...p, brand: e.target.value }))}
                  placeholder="Brand"
                  className="h-12 rounded-xl border border-gray-200 bg-ivory px-3 text-sm outline-none focus:border-brand-600 focus:bg-white"
                />
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.price}
                  onChange={(e) => setForm((p) => ({ ...p, price: e.target.value }))}
                  placeholder="Price (₹)"
                  className="h-12 rounded-xl border border-gray-200 bg-ivory px-3 text-sm outline-none focus:border-brand-600 focus:bg-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={form.category}
                  onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                  className="h-12 rounded-xl border border-gray-200 bg-ivory px-3 text-sm outline-none focus:border-brand-600 focus:bg-white"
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
                  className="h-12 rounded-xl border border-gray-200 bg-ivory px-3 text-sm outline-none focus:border-brand-600 focus:bg-white"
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
                className="h-12 w-full rounded-xl border border-gray-200 bg-ivory px-3.5 text-sm outline-none focus:border-brand-600 focus:bg-white"
              />
              <textarea
                rows={2}
                value={form.description}
                onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                placeholder="Description / specs"
                className="w-full rounded-xl border border-gray-200 bg-ivory px-3.5 py-2.5 text-sm outline-none focus:border-brand-600 focus:bg-white"
              />
              <button
                type="submit"
                disabled={saving}
                className="h-12 w-full rounded-xl bg-brand-600 text-sm font-semibold text-white active:bg-brand-700 disabled:opacity-60"
              >
                {saving ? 'Saving...' : editingId ? 'Save changes' : 'Add product'}
              </button>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
