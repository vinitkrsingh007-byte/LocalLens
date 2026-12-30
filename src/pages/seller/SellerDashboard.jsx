import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Inbox,
  CheckCircle2,
  Clock,
  MapPin,
  Phone,
  Mail,
  Store,
  ArrowRight,
  Star,
  Edit3,
  Check,
  X,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import StatCard from '../../components/StatCard';
import EnquiryCard from '../../components/EnquiryCard';
import StatusBadge from '../../components/StatusBadge';
import EmptyState from '../../components/EmptyState';
import LoadingState from '../../components/LoadingState';
import { shopsService, enquiryService } from '../../services/discoveryService';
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
  const [respondingId, setRespondingId] = useState(null);
  const [contactsByEnquiry, setContactsByEnquiry] = useState({});
  const [revealingId, setRevealingId] = useState(null);

  const [editingShop, setEditingShop] = useState(false);
  const [savingShop, setSavingShop] = useState(false);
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
  const [pinningGps, setPinningGps] = useState(false);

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
        const myEnquiries = await enquiryService.listSellerEnquiries(myShop.id);
        setEnquiries(myEnquiries);
      } else {
        setEnquiries([]);
      }
    } catch (err) {
      setLoadError(err?.message || 'Unable to load your shop dashboard.');
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const pendingEnquiries = enquiries.filter((e) => e.status === 'pending');
  const historyEnquiries = enquiries.filter((e) => e.status !== 'pending');
  const confirmedCount = enquiries.filter((e) => e.status === 'confirmed').length;

  const handleRespond = async (enquiryId, decision, note, quotedPrice) => {
    if (!shop?.id || !user?.id) return;
    const availability = decision === 'confirmed';
    try {
      setRespondingId(enquiryId);
      await enquiryService.respondToEnquiry({
        enquiryId,
        shopId: shop.id,
        respondedBy: user.id,
        availability,
        quotedPrice,
        sellerNote: note,
      });
      await fetchData();
      showToast({
        title: availability ? 'Replied YES — Available' : 'Replied NO — Out of Stock',
        description: availability
          ? 'Customer contact is now unlocked for this enquiry.'
          : 'Enquiry moved to history.',
        tone: availability ? 'success' : 'info',
      });
    } catch (err) {
      showToast({
        title: 'Reply failed',
        description: err?.message || 'Could not save your response.',
        tone: 'error',
      });
    } finally {
      setRespondingId(null);
    }
  };

  const handleRevealContact = async (enquiryId) => {
    try {
      setRevealingId(enquiryId);
      const contact = await enquiryService.getConfirmedContact(enquiryId);
      if (!contact) {
        showToast({
          title: 'Contact unavailable',
          description: 'Customer contact is only available for active confirmed (YES) enquiries.',
          tone: 'info',
        });
        return;
      }
      setContactsByEnquiry((prev) => ({ ...prev, [enquiryId]: contact }));
    } catch (err) {
      showToast({
        title: 'Could not load contact',
        description: err?.message || 'Unable to retrieve confirmed contact.',
        tone: 'error',
      });
    } finally {
      setRevealingId(null);
    }
  };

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

  const handleUseCurrentShopLocation = () => {
    if (!navigator.geolocation) {
      showToast({
        title: 'GPS unavailable',
        description: 'Your browser does not support location access.',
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
          title: 'Map pin captured',
          description: 'Click Save to make your store visible on the LocalLens map.',
          tone: 'success',
        });
      },
      () => {
        setPinningGps(false);
        showToast({
          title: 'Location permission denied',
          description: 'Allow location access or type latitude/longitude manually.',
          tone: 'info',
        });
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleSaveShop = async () => {
    if (!draft.shopName.trim()) {
      showToast({
        title: 'Shop name required',
        description: 'Enter your business name before saving.',
        tone: 'error',
      });
      return;
    }
    try {
      setSavingShop(true);
      const updated = await shopsService.updateMyShop(shop.id, draft);
      setShop(updated);
      setEditingShop(false);
      showToast({
        title: 'Shop details updated',
        description: 'Saved to your Supabase shop profile.',
        tone: 'success',
      });
    } catch (err) {
      showToast({
        title: 'Save failed',
        description: err?.message || 'Could not update shop information.',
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
        description: 'Enter your shop name and city.',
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
        title: 'Shop submitted for review',
        description: 'An admin will verify and activate your storefront.',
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
    <DashboardLayout
      role="seller"
      title="Seller Dashboard"
      subtitle="Manage your shop and reply YES or NO to customer enquiries"
      actions={
        <div className="ml-auto">
          <button
            type="button"
            onClick={fetchData}
            disabled={loading}
            className="btn-secondary py-2 text-xs"
          >
            <RefreshCw className={cn('h-3.5 w-3.5', loading && 'animate-spin')} />
            Refresh
          </button>
        </div>
      }
    >
      {loadError && (
        <div className="mb-6 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {loadError}
        </div>
      )}

      {loading ? (
        <LoadingState
          title="Loading your seller dashboard..."
          description="Fetching your shop profile and assigned enquiries."
        />
      ) : !shop ? (
        <div className="card mx-auto max-w-lg p-6 sm:p-8">
          <h2 className="text-lg font-bold text-slate-900">Complete your shop profile</h2>
          <p className="mt-1 text-sm text-slate-500">
            Register your shop details below. An admin will review and activate it for nearby
            customers.
          </p>
          <form onSubmit={handleCreateShop} className="mt-5 space-y-4">
            <div>
              <label className="label-text">Shop name</label>
              <input
                type="text"
                value={newShopForm.shopName}
                onChange={(e) => setNewShopForm((p) => ({ ...p, shopName: e.target.value }))}
                placeholder="e.g., Verma Electronics"
                className="input-field"
              />
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="label-text">Business type</label>
                <select
                  value={newShopForm.sellerType}
                  onChange={(e) => setNewShopForm((p) => ({ ...p, sellerType: e.target.value }))}
                  className="input-field"
                >
                  <option value="retailer">Retailer</option>
                  <option value="wholesaler">Wholesaler</option>
                </select>
              </div>
              <div>
                <label className="label-text">Phone</label>
                <input
                  type="tel"
                  value={newShopForm.phone}
                  onChange={(e) => setNewShopForm((p) => ({ ...p, phone: e.target.value }))}
                  placeholder="+91 98765 43210"
                  className="input-field"
                />
              </div>
            </div>
            <div>
              <label className="label-text">Neighborhood / city</label>
              <input
                type="text"
                value={newShopForm.city}
                onChange={(e) => setNewShopForm((p) => ({ ...p, city: e.target.value }))}
                placeholder="e.g., Indiranagar, Bengaluru"
                className="input-field"
              />
            </div>
            <button type="submit" disabled={creatingShop} className="btn-primary w-full py-2.5">
              {creatingShop ? 'Submitting...' : 'Submit Shop for Review'}
            </button>
          </form>
        </div>
      ) : (
        <>
          {/* Pending review or paused banner */}
          {shop.status === 'review' && (
            <div className="mb-6 flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
              <div>
                <p className="font-semibold">Your shop is awaiting admin approval</p>
                <p className="text-xs text-amber-800">
                  You can complete your shop information now. Customers will see your storefront and
                  send enquiries once an admin marks it Active.
                </p>
              </div>
            </div>
          )}

          {shop.status === 'suspended' && (
            <div className="mb-6 flex items-start gap-2.5 rounded-2xl border border-slate-300 bg-slate-100 px-4 py-3 text-sm text-slate-800">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-slate-600" />
              <div>
                <p className="font-semibold">Your shop is currently paused</p>
                <p className="text-xs text-slate-600">
                  Contact a LocalLens administrator to reactivate your listing.
                </p>
              </div>
            </div>
          )}

          {/* Overview Stats */}
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="New Enquiries"
              value={pendingEnquiries.length}
              trend={pendingEnquiries.length > 0 ? 'Needs reply' : 'All caught up'}
              trendTone={pendingEnquiries.length > 0 ? 'negative' : 'positive'}
              icon={Inbox}
              accent="brand"
            />
            <StatCard
              label="Confirmed (YES)"
              value={confirmedCount}
              sublabel="Ready for pickup"
              icon={CheckCircle2}
              accent="emerald"
            />
            <StatCard
              label="Total Enquiries"
              value={enquiries.length}
              sublabel="Assigned to your shop"
              icon={Clock}
              accent="slate"
            />
            <StatCard
              label="Shop Rating"
              value={shop.rating > 0 ? shop.rating.toFixed(1) : 'New'}
              sublabel={
                shop.reviewCount > 0 ? `${shop.reviewCount} local reviews` : 'No reviews yet'
              }
              icon={Star}
              accent="amber"
            />
          </section>

          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* New Enquiries + History */}
            <div className="space-y-6 lg:col-span-8">
              <section>
                <div className="mb-3 flex items-center justify-between gap-2">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">New Enquiries</h2>
                    <p className="text-xs text-slate-500">
                      Customer contact details unlock automatically only after you reply YES
                    </p>
                  </div>
                  <Link
                    to="/seller/enquiries"
                    className="inline-flex items-center gap-1 text-sm font-semibold text-brand-600 hover:text-brand-700"
                  >
                    Full inbox
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>

                {pendingEnquiries.length === 0 ? (
                  <EmptyState
                    icon={CheckCircle2}
                    title="No pending enquiries"
                    description={
                      shop.status === 'active'
                        ? 'New customer requests for your shop will appear right here.'
                        : 'Once your shop is approved and active, customer enquiries will arrive here.'
                    }
                  />
                ) : (
                  <div className="space-y-4">
                    {pendingEnquiries.map((enquiry) => (
                      <EnquiryCard
                        key={enquiry.id}
                        enquiry={enquiry}
                        responding={respondingId === enquiry.id}
                        onRespond={handleRespond}
                      />
                    ))}
                  </div>
                )}
              </section>

              {/* Enquiry History */}
              {historyEnquiries.length > 0 && (
                <section id="enquiry-history">
                  <div className="mb-3">
                    <h2 className="text-lg font-bold text-slate-900">Enquiry History</h2>
                    <p className="text-xs text-slate-500">
                      Previous YES / NO responses sent to customers
                    </p>
                  </div>
                  <div className="space-y-3">
                    {historyEnquiries.map((enquiry) => (
                      <EnquiryCard
                        key={enquiry.id}
                        enquiry={enquiry}
                        contactInfo={contactsByEnquiry[enquiry.id] || null}
                        revealingContact={revealingId === enquiry.id}
                        onRevealContact={
                          enquiry.status === 'confirmed' ? handleRevealContact : undefined
                        }
                      />
                    ))}
                  </div>
                </section>
              )}
            </div>

            {/* Shop Information Card */}
            <aside className="space-y-4 lg:col-span-4">
              <div className="card p-5 sm:p-6">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                      <Store className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-slate-900">Shop Information</h3>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        <StatusBadge status={shop.type} showDot={false} />
                        <StatusBadge status={shop.status} />
                      </div>
                    </div>
                  </div>
                  {!editingShop && (
                    <button
                      type="button"
                      onClick={openEditShop}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-slate-900"
                      aria-label="Edit shop info"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                  )}
                </div>

                <div className="mt-5 space-y-3.5 border-t border-slate-100 pt-4 text-sm">
                  {editingShop ? (
                    <div className="space-y-3 rounded-xl bg-slate-50 p-3">
                      <div>
                        <label className="mb-1 block text-xs font-medium text-slate-600">
                          Shop Name
                        </label>
                        <input
                          type="text"
                          value={draft.shopName}
                          onChange={(e) => setDraft((p) => ({ ...p, shopName: e.target.value }))}
                          className="input-field py-2 text-xs"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium text-slate-600">
                          Category
                        </label>
                        <input
                          type="text"
                          value={draft.category}
                          onChange={(e) => setDraft((p) => ({ ...p, category: e.target.value }))}
                          placeholder="e.g., Electronics & Audio"
                          className="input-field py-2 text-xs"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium text-slate-600">
                          Street Address
                        </label>
                        <input
                          type="text"
                          value={draft.address}
                          onChange={(e) => setDraft((p) => ({ ...p, address: e.target.value }))}
                          placeholder="Full shop address"
                          className="input-field py-2 text-xs"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium text-slate-600">
                          City / Area
                        </label>
                        <input
                          type="text"
                          value={draft.city}
                          onChange={(e) => setDraft((p) => ({ ...p, city: e.target.value }))}
                          className="input-field py-2 text-xs"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium text-slate-600">
                          Opening Hours
                        </label>
                        <input
                          type="text"
                          value={draft.openHours}
                          onChange={(e) => setDraft((p) => ({ ...p, openHours: e.target.value }))}
                          placeholder="e.g., Mon–Sun 10 AM – 9 PM"
                          className="input-field py-2 text-xs"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium text-slate-600">
                          Contact Phone
                        </label>
                        <input
                          type="text"
                          value={draft.phone}
                          onChange={(e) => setDraft((p) => ({ ...p, phone: e.target.value }))}
                          className="input-field py-2 text-xs"
                        />
                      </div>
                      <div className="rounded-lg border border-slate-200 bg-white p-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-medium text-slate-700">Map Pin Location</span>
                          <button
                            type="button"
                            disabled={pinningGps}
                            onClick={handleUseCurrentShopLocation}
                            className="inline-flex items-center gap-1 rounded-md bg-brand-50 px-2 py-1 text-[11px] font-semibold text-brand-700 hover:bg-brand-100 disabled:opacity-60"
                          >
                            <MapPin className="h-3 w-3" />
                            {pinningGps ? 'Locating...' : 'Use Current GPS'}
                          </button>
                        </div>
                        <div className="mt-2 grid grid-cols-2 gap-2">
                          <input
                            type="number"
                            step="any"
                            placeholder="Latitude"
                            value={draft.latitude}
                            onChange={(e) => setDraft((p) => ({ ...p, latitude: e.target.value }))}
                            className="input-field py-1.5 text-[11px]"
                          />
                          <input
                            type="number"
                            step="any"
                            placeholder="Longitude"
                            value={draft.longitude}
                            onChange={(e) => setDraft((p) => ({ ...p, longitude: e.target.value }))}
                            className="input-field py-1.5 text-[11px]"
                          />
                        </div>
                      </div>
                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          disabled={savingShop}
                          onClick={handleSaveShop}
                          className="btn-primary flex-1 py-1.5 text-xs"
                        >
                          <Check className="h-3.5 w-3.5" />
                          {savingShop ? 'Saving...' : 'Save'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingShop(false)}
                          className="btn-secondary py-1.5 text-xs"
                        >
                          <X className="h-3.5 w-3.5" />
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div>
                        <p className="text-xs font-medium text-slate-400">Business Name</p>
                        <p className="mt-0.5 font-semibold text-slate-900">{shop.name}</p>
                        <p className="text-xs text-slate-500">{shop.category}</p>
                      </div>
                      <div className="flex items-start gap-2.5 text-xs text-slate-600">
                        <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-500" />
                        <div>
                          <span>{shop.address || shop.city}</span>
                          {shop.latitude != null && shop.longitude != null ? (
                            <p className="mt-0.5 text-[11px] font-medium text-emerald-700">
                              Pinned on live map ({Number(shop.latitude).toFixed(4)}, {Number(shop.longitude).toFixed(4)})
                            </p>
                          ) : (
                            <p className="mt-0.5 text-[11px] text-amber-700">
                              No map pin yet — edit shop info to appear on the map
                            </p>
                          )}
                        </div>
                      </div>
                      {shop.email && (
                        <div className="flex items-start gap-2.5 text-xs text-slate-600">
                          <Mail className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                          <span className="truncate">{shop.email}</span>
                        </div>
                      )}
                      <div className="flex items-start gap-2.5 text-xs text-slate-600">
                        <Clock className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                        <span>{shop.openHours}</span>
                      </div>
                      {shop.phone && (
                        <div className="flex items-start gap-2.5 text-xs text-slate-600">
                          <Phone className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                          <span>{shop.phone}</span>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>

              <div className="card p-5">
                <h4 className="text-sm font-bold text-slate-900">Quick Response Tips</h4>
                <ul className="mt-3 space-y-2 text-xs leading-relaxed text-slate-600">
                  <li className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                    <span>Add a price quote or hold window note when replying YES.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" />
                    <span>Customer phone and email stay hidden until you confirm availability.</span>
                  </li>
                </ul>
              </div>
            </aside>
          </div>
        </>
      )}
    </DashboardLayout>
  );
}
