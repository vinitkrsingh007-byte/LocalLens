import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Inbox,
  CheckCircle2,
  Clock,
  MapPin,
  Phone,
  Store,
  ArrowRight,
  Edit3,
  Check,
  X,
  AlertCircle,
  RefreshCw,
  Package,
  Loader2,
} from 'lucide-react';
import AppShell from '../../layouts/AppShell';
import { shopsService, enquiryService } from '../../services/discoveryService';
import { useRealtimeTable } from '../../hooks/useRealtimeTable';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { cn } from '../../utils/formatters';

export default function SellerDashboard() {
  const { user, profile } = useAuth();
  const { showToast } = useToast();

  const [shop, setShop] = useState(null);
  const [enquiries, setEnquiries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [editingShop, setEditingShop] = useState(false);
  const [savingShop, setSavingShop] = useState(false);
  const [pinningGps, setPinningGps] = useState(false);
  const [draft, setDraft] = useState({
    shopName: '',
    category: '',
    address: '',
    city: '',
    openHours: '',
    phone: '',
    latitude: '',
    longitude: '',
  });

  const [newShopForm, setNewShopForm] = useState({
    shopName: '',
    sellerType: 'retailer',
    city: '',
    phone: profile?.phone || '',
  });
  const [creatingShop, setCreatingShop] = useState(false);

  const fetchData = useCallback(async () => {
    if (!user?.id) return;
    try {
      setLoading(true);
      setLoadError('');
      const myShop = await shopsService.getMyShop(user.id);
      setShop(myShop);
      if (myShop?.id) {
        const list = await enquiryService.listSellerEnquiries(myShop.id);
        setEnquiries(list);
      } else {
        setEnquiries([]);
      }
    } catch (err) {
      setLoadError(err?.message || 'Unable to load shop dashboard.');
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useRealtimeTable({
    table: 'enquiries',
    filter: shop?.id ? `shop_id=eq.${shop.id}` : undefined,
    enabled: Boolean(shop?.id),
    onChange: () => fetchData(),
  });

  const pendingCount = enquiries.filter((e) => e.status === 'pending').length;
  const confirmedCount = enquiries.filter((e) => e.status === 'confirmed').length;

  const openEditShop = () => {
    setDraft({
      shopName: shop.name || '',
      category: shop.category === 'General Store' ? '' : shop.category || '',
      address: shop.address === 'Address not added yet' ? '' : shop.address || '',
      city: shop.city || '',
      openHours: shop.openHours === 'Hours not set' ? '' : shop.openHours || '',
      phone: shop.phone || '',
      latitude: shop.latitude != null ? String(shop.latitude) : '',
      longitude: shop.longitude != null ? String(shop.longitude) : '',
    });
    setEditingShop(true);
  };

  const handleUseCurrentGps = () => {
    if (!navigator.geolocation) {
      showToast({
        title: 'GPS unavailable',
        description: 'Browser does not support location.',
        tone: 'info',
      });
      return;
    }
    setPinningGps(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setDraft((p) => ({
          ...p,
          latitude: pos.coords.latitude.toFixed(6),
          longitude: pos.coords.longitude.toFixed(6),
        }));
        setPinningGps(false);
        showToast({
          title: 'GPS pin captured',
          description: 'Tap Save to appear on the LocalLens dark map.',
          tone: 'success',
        });
      },
      () => {
        setPinningGps(false);
        showToast({
          title: 'Location denied',
          description: 'Allow GPS or enter coordinates manually.',
          tone: 'info',
        });
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleSaveShop = async () => {
    if (!draft.shopName.trim()) {
      showToast({ title: 'Shop name required', description: 'Enter business name.', tone: 'error' });
      return;
    }
    try {
      setSavingShop(true);
      const updated = await shopsService.updateMyShop(shop.id, draft);
      setShop(updated);
      setEditingShop(false);
      showToast({
        title: 'Shop updated',
        description: 'Store details & map pin saved.',
        tone: 'success',
      });
    } catch (err) {
      showToast({
        title: 'Save failed',
        description: err?.message || 'Could not update shop.',
        tone: 'error',
      });
    } finally {
      setSavingShop(false);
    }
  };

  const handleCreateShop = async (e) => {
    e.preventDefault();
    if (!newShopForm.shopName.trim() || !newShopForm.city.trim()) {
      showToast({
        title: 'Required fields',
        description: 'Enter shop name and city.',
        tone: 'error',
      });
      return;
    }
    try {
      setCreatingShop(true);
      const created = await shopsService.createMyShop({
        ownerId: user.id,
        shopName: newShopForm.shopName,
        sellerType: newShopForm.sellerType,
        city: newShopForm.city,
        phone: newShopForm.phone,
        email: profile?.email || user.email || '',
      });
      setShop(created);
      showToast({
        title: 'Shop submitted',
        description: 'Waiting for admin approval.',
        tone: 'success',
      });
    } catch (err) {
      showToast({
        title: 'Could not create shop',
        description: err?.message || 'Please try again.',
        tone: 'error',
      });
    } finally {
      setCreatingShop(false);
    }
  };

  return (
    <AppShell
      role="seller"
      title={shop?.name || 'Seller Home'}
      subtitle="Shop profile, GPS pin & live stats"
      headerRight={
        <button
          type="button"
          onClick={fetchData}
          className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/[0.06] text-slate-300"
          aria-label="Refresh dashboard"
        >
          <RefreshCw className={cn('h-4 w-4', loading && 'animate-spin')} />
        </button>
      }
    >
      {loadError && (
        <div className="mb-4 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-xs text-rose-200">
          {loadError}
        </div>
      )}

      {loading ? (
        <div className="py-14 text-center text-xs text-slate-400">Loading shop...</div>
      ) : !shop ? (
        <form
          onSubmit={handleCreateShop}
          className="space-y-4 rounded-3xl border border-white/[0.08] bg-[#15151E] p-5"
        >
          <div>
            <h2 className="font-display text-lg font-extrabold text-white">Register your shop</h2>
            <p className="mt-1 text-xs text-slate-400">
              An admin reviews and activates your storefront for nearby shoppers.
            </p>
          </div>
          <input
            type="text"
            value={newShopForm.shopName}
            onChange={(e) => setNewShopForm((p) => ({ ...p, shopName: e.target.value }))}
            placeholder="Shop name *"
            className="w-full rounded-xl border border-white/10 bg-[#0B0B10] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-violet-400 focus:outline-none"
          />
          <select
            value={newShopForm.sellerType}
            onChange={(e) => setNewShopForm((p) => ({ ...p, sellerType: e.target.value }))}
            className="w-full rounded-xl border border-white/10 bg-[#0B0B10] px-3.5 py-2.5 text-sm text-white focus:border-violet-400 focus:outline-none"
          >
            <option value="retailer">Retailer</option>
            <option value="wholesaler">Wholesaler</option>
          </select>
          <input
            type="text"
            value={newShopForm.city}
            onChange={(e) => setNewShopForm((p) => ({ ...p, city: e.target.value }))}
            placeholder="City / area *"
            className="w-full rounded-xl border border-white/10 bg-[#0B0B10] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-violet-400 focus:outline-none"
          />
          <input
            type="tel"
            value={newShopForm.phone}
            onChange={(e) => setNewShopForm((p) => ({ ...p, phone: e.target.value }))}
            placeholder="Contact phone"
            className="w-full rounded-xl border border-white/10 bg-[#0B0B10] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-violet-400 focus:outline-none"
          />
          <button
            type="submit"
            disabled={creatingShop}
            className="w-full rounded-2xl bg-violet-500 py-3 text-sm font-bold text-white disabled:opacity-60"
          >
            {creatingShop ? 'Submitting...' : 'Submit Shop for Review'}
          </button>
        </form>
      ) : (
        <div className="space-y-4">
          {/* Status banner */}
          {shop.status === 'review' && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-200">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
              <span>Your shop is awaiting admin approval. Add your GPS pin below so you’re ready!</span>
            </div>
          )}

          {/* Compact Stats */}
          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-2xl border border-white/[0.08] bg-[#15151E] p-3.5">
              <Inbox className="h-4 w-4 text-amber-400" />
              <p className="mt-2 font-display text-2xl font-extrabold text-white">{pendingCount}</p>
              <p className="text-[10px] font-semibold text-slate-400">Awaiting</p>
            </div>
            <div className="rounded-2xl border border-white/[0.08] bg-[#15151E] p-3.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              <p className="mt-2 font-display text-2xl font-extrabold text-white">{confirmedCount}</p>
              <p className="text-[10px] font-semibold text-slate-400">Confirmed</p>
            </div>
            <div className="rounded-2xl border border-white/[0.08] bg-[#15151E] p-3.5">
              <Clock className="h-4 w-4 text-violet-400" />
              <p className="mt-2 font-display text-2xl font-extrabold text-white">
                {enquiries.length}
              </p>
              <p className="text-[10px] font-semibold text-slate-400">Total</p>
            </div>
          </div>

          {/* Quick Links */}
          <div className="grid grid-cols-2 gap-2.5">
            <Link
              to="/seller/enquiries"
              className="flex items-center justify-between rounded-2xl bg-violet-500 px-4 py-3.5 text-xs font-bold text-white shadow-[0_6px_22px_rgba(139,92,246,0.35)]"
            >
              <span>Answer YES/NO</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/seller/catalog"
              className="flex items-center justify-between rounded-2xl border border-white/10 bg-[#15151E] px-4 py-3.5 text-xs font-bold text-slate-100"
            >
              <span className="inline-flex items-center gap-1.5">
                <Package className="h-4 w-4 text-violet-400" />
                Catalog
              </span>
              <ArrowRight className="h-4 w-4 text-slate-500" />
            </Link>
          </div>

          {/* Shop Profile + GPS Pin Card */}
          <section className="rounded-3xl border border-white/[0.08] bg-[#15151E] p-5">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-violet-500/15 text-violet-300">
                  <Store className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-display text-base font-extrabold text-white">{shop.name}</h2>
                  <p className="text-[11px] uppercase tracking-wider text-slate-400">
                    {shop.type} · {shop.status}
                  </p>
                </div>
              </div>
              {!editingShop && (
                <button
                  type="button"
                  onClick={openEditShop}
                  className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/[0.06] text-slate-300 hover:bg-violet-500/20 hover:text-violet-200"
                  aria-label="Edit shop"
                >
                  <Edit3 className="h-4 w-4" />
                </button>
              )}
            </div>

            {editingShop ? (
              <div className="mt-4 space-y-2.5 border-t border-white/[0.08] pt-4">
                <input
                  type="text"
                  value={draft.shopName}
                  onChange={(e) => setDraft((p) => ({ ...p, shopName: e.target.value }))}
                  placeholder="Shop name"
                  className="w-full rounded-xl border border-white/10 bg-[#0B0B10] px-3 py-2 text-xs text-white focus:border-violet-400 focus:outline-none"
                />
                <input
                  type="text"
                  value={draft.category}
                  onChange={(e) => setDraft((p) => ({ ...p, category: e.target.value }))}
                  placeholder="Category"
                  className="w-full rounded-xl border border-white/10 bg-[#0B0B10] px-3 py-2 text-xs text-white focus:border-violet-400 focus:outline-none"
                />
                <input
                  type="text"
                  value={draft.address}
                  onChange={(e) => setDraft((p) => ({ ...p, address: e.target.value }))}
                  placeholder="Street address"
                  className="w-full rounded-xl border border-white/10 bg-[#0B0B10] px-3 py-2 text-xs text-white focus:border-violet-400 focus:outline-none"
                />
                <input
                  type="text"
                  value={draft.city}
                  onChange={(e) => setDraft((p) => ({ ...p, city: e.target.value }))}
                  placeholder="City"
                  className="w-full rounded-xl border border-white/10 bg-[#0B0B10] px-3 py-2 text-xs text-white focus:border-violet-400 focus:outline-none"
                />
                <input
                  type="text"
                  value={draft.openHours}
                  onChange={(e) => setDraft((p) => ({ ...p, openHours: e.target.value }))}
                  placeholder="Open hours"
                  className="w-full rounded-xl border border-white/10 bg-[#0B0B10] px-3 py-2 text-xs text-white focus:border-violet-400 focus:outline-none"
                />
                <input
                  type="text"
                  value={draft.phone}
                  onChange={(e) => setDraft((p) => ({ ...p, phone: e.target.value }))}
                  placeholder="Phone"
                  className="w-full rounded-xl border border-white/10 bg-[#0B0B10] px-3 py-2 text-xs text-white focus:border-violet-400 focus:outline-none"
                />

                <div className="rounded-2xl border border-violet-400/25 bg-violet-500/10 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-violet-200">Map Pin (GPS)</span>
                    <button
                      type="button"
                      disabled={pinningGps}
                      onClick={handleUseCurrentGps}
                      className="inline-flex items-center gap-1 rounded-full bg-violet-500 px-3 py-1 text-[10px] font-bold text-white disabled:opacity-60"
                    >
                      {pinningGps ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <MapPin className="h-3 w-3" />
                      )}
                      {pinningGps ? 'Locating...' : 'Use Current GPS'}
                    </button>
                  </div>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      step="any"
                      value={draft.latitude}
                      onChange={(e) => setDraft((p) => ({ ...p, latitude: e.target.value }))}
                      placeholder="Latitude"
                      className="rounded-lg border border-white/10 bg-[#0B0B10] px-2.5 py-1.5 text-[11px] text-white"
                    />
                    <input
                      type="number"
                      step="any"
                      value={draft.longitude}
                      onChange={(e) => setDraft((p) => ({ ...p, longitude: e.target.value }))}
                      placeholder="Longitude"
                      className="rounded-lg border border-white/10 bg-[#0B0B10] px-2.5 py-1.5 text-[11px] text-white"
                    />
                  </div>
                </div>

                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    disabled={savingShop}
                    onClick={handleSaveShop}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-500 py-2.5 text-xs font-extrabold text-slate-950"
                  >
                    <Check className="h-3.5 w-3.5" />
                    {savingShop ? 'Saving...' : 'Save'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingShop(false)}
                    className="flex items-center justify-center gap-1 rounded-xl border border-white/10 px-4 py-2.5 text-xs font-semibold text-slate-300"
                  >
                    <X className="h-3.5 w-3.5" />
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-4 space-y-2.5 border-t border-white/[0.08] pt-4 text-xs text-slate-300">
                <p className="flex items-start gap-2">
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-violet-400" />
                  <span>
                    {shop.address || shop.city}
                    {shop.latitude != null && shop.longitude != null ? (
                      <span className="mt-0.5 block text-[11px] font-semibold text-emerald-400">
                        Pinned on map ({Number(shop.latitude).toFixed(4)},{' '}
                        {Number(shop.longitude).toFixed(4)})
                      </span>
                    ) : (
                      <span className="mt-0.5 block text-[11px] text-amber-300">
                        No GPS pin yet — tap edit to appear on map
                      </span>
                    )}
                  </span>
                </p>
                <p className="flex items-center gap-2">
                  <Clock className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                  <span>{shop.openHours}</span>
                </p>
                {shop.phone && (
                  <p className="flex items-center gap-2">
                    <Phone className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                    <span>{shop.phone}</span>
                  </p>
                )}
              </div>
            )}
          </section>
        </div>
      )}
    </AppShell>
  );
}
