import { useState, useEffect, useCallback } from 'react';
import {
  Package,
  Plus,
  Pencil,
  Trash2,
  Search,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Eye,
  EyeOff,
  X,
} from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import StatCard from '../../components/StatCard';
import StatusBadge from '../../components/StatusBadge';
import UploadBox from '../../components/UploadBox';
import EmptyState from '../../components/EmptyState';
import LoadingState from '../../components/LoadingState';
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

const STOCK_LABEL = {
  in_stock: { label: 'In Stock', status: 'active' },
  low_stock: { label: 'Low Stock', status: 'review' },
  out_of_stock: { label: 'Out of Stock', status: 'unavailable' },
};

export default function SellerCatalogPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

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
        setLoadError(msg || 'Could not load your product catalog.');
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

  const closeEditor = () => {
    if (saving) return;
    setEditorOpen(false);
    setEditingId(null);
    setSelectedFile(null);
    setPreviewUrl('');
  };

  const handleSave = async (event) => {
    event.preventDefault();
    if (!shop?.id || !user?.id) return;

    if (form.name.trim().length < 2) {
      showToast({
        title: 'Product name required',
        description: 'Enter at least 2 characters for the product name.',
        tone: 'error',
      });
      return;
    }

    try {
      setSaving(true);
      let finalImageUrl = form.imageUrl;

      // Upload new product photo to Supabase Storage (`product-images`)
      if (selectedFile) {
        const uploaded = await storageService.uploadImage({
          bucket: STORAGE_BUCKETS.PRODUCT_IMAGES,
          userId: user.id,
          file: selectedFile,
        });
        finalImageUrl = uploaded.publicUrl || '';
      }

      const tags = form.tagsText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);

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
        showToast({
          title: 'Product updated',
          description: 'Updated item queued for RAG search indexing.',
          tone: 'success',
        });
      } else {
        await catalogService.createProduct(payload);
        showToast({
          title: 'Product added',
          description: 'Saved to your catalog and queued for AI search indexing.',
          tone: 'success',
        });
      }

      closeEditor();
      loadCatalog();
    } catch (err) {
      showToast({
        title: 'Save failed',
        description: err?.message || 'Could not save product.',
        tone: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (product) => {
    try {
      await catalogService.updateProduct(product.id, { isActive: !product.isActive });
      setProducts((prev) =>
        prev.map((p) => (p.id === product.id ? { ...p, isActive: !p.isActive } : p))
      );
      showToast({
        title: product.isActive ? 'Product hidden' : 'Product visible',
        description: product.isActive
          ? 'Hidden from customer search.'
          : 'Now searchable by nearby customers.',
        tone: 'info',
      });
    } catch (err) {
      showToast({
        title: 'Update failed',
        description: err?.message || 'Could not update product visibility.',
        tone: 'error',
      });
    }
  };

  const handleDelete = async (product) => {
    if (!window.confirm(`Delete "${product.name}" from your catalog?`)) return;
    try {
      setDeletingId(product.id);
      await catalogService.deleteProduct(product.id);
      setProducts((prev) => prev.filter((p) => p.id !== product.id));
      showToast({
        title: 'Product deleted',
        description: 'Removed from catalog and search index queue.',
        tone: 'info',
      });
    } catch (err) {
      showToast({
        title: 'Delete failed',
        description: err?.message || 'Could not delete product.',
        tone: 'error',
      });
    } finally {
      setDeletingId(null);
    }
  };

  const filteredProducts = products.filter((p) => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return true;
    return `${p.name} ${p.brand} ${p.category} ${p.sku} ${(p.tags || []).join(' ')}`
      .toLowerCase()
      .includes(q);
  });

  const inStockCount = products.filter((p) => p.isActive && p.stockStatus !== 'out_of_stock').length;

  return (
    <DashboardLayout
      role="seller"
      title="Product Catalog"
      subtitle={
        shop
          ? `${shop.name} · Powers instant RAG smart search`
          : 'Manage products indexed for AI local discovery'
      }
      actions={
        shop && !migrationMissing ? (
          <div className="flex w-full flex-wrap items-center justify-between gap-3">
            <div className="relative w-full max-w-sm">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search name, brand, SKU, tag..."
                className="input-field py-2.5 pl-10"
              />
            </div>
            <button type="button" onClick={openCreate} className="btn-primary px-5 py-2.5">
              <Plus className="h-4 w-4" />
              Add Product
            </button>
          </div>
        ) : null
      }
    >
      {loading ? (
        <LoadingState label="Loading your catalog..." />
      ) : migrationMissing ? (
        <div className="card border-amber-200 bg-amber-50/70 p-6">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
            <div>
              <h2 className="text-base font-bold text-amber-900">
                Phase 6 database migration required
              </h2>
              <p className="mt-1 text-sm text-amber-800">
                Apply <code>supabase/migrations/20261230000002_phase6_catalog_geo_rag_outbox.sql</code>{' '}
                in your Supabase SQL Editor to enable the seller catalog, Storage buckets, PostGIS
                distance queries, and RAG outbox events.
              </p>
            </div>
          </div>
        </div>
      ) : loadError ? (
        <div className="card border-rose-200 bg-rose-50/70 p-6 text-sm text-rose-700">
          {loadError}
        </div>
      ) : !shop ? (
        <EmptyState
          icon={Package}
          title="Set up your shop first"
          description="Create your shop details on the Seller Dashboard before adding catalog products."
        />
      ) : (
        <>
          {/* Stats */}
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <StatCard
              label="Total Products"
              value={products.length}
              sublabel="In your shop catalog"
              icon={Package}
              accent="brand"
            />
            <StatCard
              label="Live & In Stock"
              value={inStockCount}
              trend="Searchable by customers"
              trendTone="positive"
              icon={CheckCircle2}
              accent="emerald"
            />
            <StatCard
              label="RAG Search Sync"
              value="Auto"
              sublabel="Queued via outbox events"
              icon={Sparkles}
              accent="slate"
            />
          </section>

          {/* Product Grid */}
          <section className="mt-6">
            {filteredProducts.length === 0 ? (
              <EmptyState
                icon={Package}
                title={searchTerm ? 'No matching products' : 'Your catalog is empty'}
                description={
                  searchTerm
                    ? 'Try a different keyword or clear your search filter.'
                    : 'Add your first product with photos and tags so nearby shoppers find your shop automatically.'
                }
                action={
                  !searchTerm ? (
                    <button type="button" onClick={openCreate} className="btn-primary px-5 py-2.5">
                      <Plus className="h-4 w-4" />
                      Add First Product
                    </button>
                  ) : null
                }
              />
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {filteredProducts.map((product) => {
                  const badge = STOCK_LABEL[product.stockStatus] || STOCK_LABEL.in_stock;
                  return (
                    <article key={product.id} className="card flex flex-col overflow-hidden">
                      <div className="relative flex aspect-[16/10] items-center justify-center bg-[#F4F5F7]">
                        {product.imageUrl ? (
                          <img
                            src={product.imageUrl}
                            alt={product.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <Package className="h-10 w-10 text-slate-300" />
                        )}
                        <div className="absolute left-3 top-3 flex items-center gap-1.5">
                          <StatusBadge status={badge.status} label={badge.label} />
                          {!product.isActive && (
                            <StatusBadge status="sample" label="Hidden" />
                          )}
                        </div>
                      </div>

                      <div className="flex flex-1 flex-col p-4">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                              {product.brand || product.category}
                            </p>
                            <h3 className="truncate text-base font-bold text-slate-900">
                              {product.name}
                            </h3>
                          </div>
                          {product.price != null && (
                            <span className="shrink-0 text-sm font-bold text-slate-900">
                              {formatCurrency(product.price, product.currency || 'INR')}
                            </span>
                          )}
                        </div>

                        {product.description && (
                          <p className="mt-1.5 line-clamp-2 text-xs text-slate-500">
                            {product.description}
                          </p>
                        )}

                        {product.tags?.length > 0 && (
                          <div className="mt-3 flex flex-wrap gap-1.5">
                            {product.tags.slice(0, 4).map((tag) => (
                              <span
                                key={tag}
                                className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600"
                              >
                                #{tag}
                              </span>
                            ))}
                          </div>
                        )}

                        <div className="mt-auto flex items-center justify-between gap-2 border-t border-slate-100 pt-3 mt-4">
                          <span className="text-[11px] text-slate-400">
                            {product.sku ? `SKU: ${product.sku}` : product.category}
                          </span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleToggleActive(product)}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                              title={product.isActive ? 'Hide product' : 'Show product'}
                              aria-label={product.isActive ? 'Hide product' : 'Show product'}
                            >
                              {product.isActive ? (
                                <Eye className="h-4 w-4" />
                              ) : (
                                <EyeOff className="h-4 w-4" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => openEdit(product)}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-brand-50 hover:text-brand-600"
                              title="Edit product"
                              aria-label="Edit product"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              disabled={deletingId === product.id}
                              onClick={() => handleDelete(product)}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                              title="Delete product"
                              aria-label="Delete product"
                            >
                              {deletingId === product.id ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                <Trash2 className="h-4 w-4" />
                              )}
                            </button>
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </>
      )}

      {/* Create / Edit Modal */}
      {editorOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  {editingId ? 'Edit Product' : 'Add Catalog Product'}
                </h2>
                <p className="text-xs text-slate-500">
                  Photos upload securely to Supabase Storage and index automatically for AI search.
                </p>
              </div>
              <button
                type="button"
                onClick={closeEditor}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
                aria-label="Close modal"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-5 space-y-4">
              <UploadBox
                compact
                previewUrl={previewUrl}
                fileName={selectedFile?.name || (form.imageUrl ? 'Saved product photo' : '')}
                onFileSelect={(file, url) => {
                  setSelectedFile(file);
                  setPreviewUrl(url);
                }}
                onClear={() => {
                  setSelectedFile(null);
                  setPreviewUrl('');
                  setForm((prev) => ({ ...prev, imageUrl: '' }));
                }}
                title="Upload product photo"
                description="JPG, PNG, or WebP (compressed automatically, max 5 MB)"
              />

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="label-text" htmlFor="prod-name">
                    Product Name *
                  </label>
                  <input
                    id="prod-name"
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                    placeholder="e.g. Sony WH-1000XM5 Headphones"
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="label-text" htmlFor="prod-brand">
                    Brand
                  </label>
                  <input
                    id="prod-brand"
                    type="text"
                    value={form.brand}
                    onChange={(e) => setForm((p) => ({ ...p, brand: e.target.value }))}
                    placeholder="e.g. Sony"
                    className="input-field"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="label-text" htmlFor="prod-category">
                    Category
                  </label>
                  <select
                    id="prod-category"
                    value={form.category}
                    onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                    className="input-field"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label-text" htmlFor="prod-price">
                    Price (INR)
                  </label>
                  <input
                    id="prod-price"
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.price}
                    onChange={(e) => setForm((p) => ({ ...p, price: e.target.value }))}
                    placeholder="e.g. 2499"
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="label-text" htmlFor="prod-sku">
                    SKU
                  </label>
                  <input
                    id="prod-sku"
                    type="text"
                    value={form.sku}
                    onChange={(e) => setForm((p) => ({ ...p, sku: e.target.value }))}
                    placeholder="Optional"
                    className="input-field"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="label-text" htmlFor="prod-status">
                    Stock Status
                  </label>
                  <select
                    id="prod-status"
                    value={form.stockStatus}
                    onChange={(e) => setForm((p) => ({ ...p, stockStatus: e.target.value }))}
                    className="input-field"
                  >
                    <option value="in_stock">In Stock</option>
                    <option value="low_stock">Low Stock</option>
                    <option value="out_of_stock">Out of Stock</option>
                  </select>
                </div>
                <div>
                  <label className="label-text" htmlFor="prod-qty">
                    Available Quantity
                  </label>
                  <input
                    id="prod-qty"
                    type="number"
                    min="0"
                    value={form.stockQuantity}
                    onChange={(e) => setForm((p) => ({ ...p, stockQuantity: e.target.value }))}
                    placeholder="Optional"
                    className="input-field"
                  />
                </div>
              </div>

              <div>
                <label className="label-text" htmlFor="prod-tags">
                  Search Tags (comma-separated)
                </label>
                <input
                  id="prod-tags"
                  type="text"
                  value={form.tagsText}
                  onChange={(e) => setForm((p) => ({ ...p, tagsText: e.target.value }))}
                  placeholder="wireless, noise cancelling, matte black, warranty"
                  className="input-field"
                />
              </div>

              <div>
                <label className="label-text" htmlFor="prod-desc">
                  Description & Specs
                </label>
                <textarea
                  id="prod-desc"
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                  placeholder="Color, size, warranty, bulk pricing, pickup notes..."
                  className="input-field"
                />
              </div>

              <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => setForm((p) => ({ ...p, isActive: e.target.checked }))}
                  className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                />
                Visible to nearby customers & RAG search
              </label>

              <div className="flex justify-end gap-2.5 border-t border-slate-100 pt-4">
                <button type="button" onClick={closeEditor} className="btn-secondary px-4 py-2.5">
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="btn-primary px-6 py-2.5">
                  {saving ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Saving...
                    </>
                  ) : editingId ? (
                    'Save Changes'
                  ) : (
                    'Add Product'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
