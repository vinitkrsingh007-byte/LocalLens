import { useState } from 'react';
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
} from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import StatCard from '../../components/StatCard';
import EnquiryCard from '../../components/EnquiryCard';
import StatusBadge from '../../components/StatusBadge';
import EmptyState from '../../components/EmptyState';
import { SAMPLE_SELLER_PROFILE } from '../../data/mockData';
import { useLocalLens } from '../../hooks/useLocalLensState';
import { useToast } from '../../hooks/useToast';

export default function SellerDashboard() {
  const { enquiries, respondToEnquiry } = useLocalLens();
  const { showToast } = useToast();

  const [shop, setShop] = useState(SAMPLE_SELLER_PROFILE);
  const [editingShop, setEditingShop] = useState(false);
  const [draftHours, setDraftHours] = useState(shop.hours);
  const [draftPhone, setDraftPhone] = useState(shop.phone);

  const pendingEnquiries = enquiries.filter((e) => e.status === 'pending');
  const historyEnquiries = enquiries.filter((e) => e.status !== 'pending');
  const confirmedCount = enquiries.filter((e) => e.status === 'confirmed').length;

  const handleRespond = (enquiryId, status, note) => {
    respondToEnquiry(enquiryId, status, note);
    showToast({
      title: status === 'confirmed' ? 'Replied YES — Available' : 'Replied NO — Out of Stock',
      description: `Enquiry ${enquiryId} updated in UI preview.`,
      tone: status === 'confirmed' ? 'success' : 'info',
    });
  };

  const handleSaveShop = () => {
    if (!draftHours.trim() || !draftPhone.trim()) {
      showToast({
        title: 'Fields required',
        description: 'Enter both store hours and contact phone.',
        tone: 'error',
      });
      return;
    }
    setShop((prev) => ({ ...prev, hours: draftHours.trim(), phone: draftPhone.trim() }));
    setEditingShop(false);
    showToast({
      title: 'Shop details updated',
      description: 'Saved in preview session (persists to Supabase in Phase 2).',
      tone: 'success',
    });
  };

  return (
    <DashboardLayout
      role="seller"
      title="Seller Dashboard"
      subtitle="Manage enquiries and reply YES or NO in real time"
    >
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
          label="Avg. Response Time"
          value={shop.responseTime}
          trend="Fast responder"
          trendTone="positive"
          icon={Clock}
          accent="slate"
        />
        <StatCard
          label="Shop Rating"
          value={shop.rating.toFixed(1)}
          sublabel={`${shop.reviewCount} local reviews`}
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
                  Tap YES or NO to confirm local stock for waiting buyers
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
                title="All enquiries answered"
                description="You have responded to every incoming enquiry in this preview."
                actionLabel="View Enquiry History"
                onAction={() => {
                  const el = document.getElementById('enquiry-history');
                  if (el) el.scrollIntoView({ behavior: 'smooth' });
                }}
              />
            ) : (
              <div className="space-y-4">
                {pendingEnquiries.map((enquiry) => (
                  <EnquiryCard
                    key={enquiry.id}
                    enquiry={enquiry}
                    onRespond={handleRespond}
                  />
                ))}
              </div>
            )}
          </section>

          {/* Enquiry History */}
          <section id="enquiry-history">
            <div className="mb-3">
              <h2 className="text-lg font-bold text-slate-900">Enquiry History</h2>
              <p className="text-xs text-slate-500">
                Recent YES / NO responses sent to customers
              </p>
            </div>
            <div className="space-y-3">
              {historyEnquiries.map((enquiry) => (
                <EnquiryCard key={enquiry.id} enquiry={enquiry} />
              ))}
            </div>
          </section>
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
                  <div className="mt-1 flex items-center gap-1.5">
                    <StatusBadge status={shop.type} showDot={false} />
                    <StatusBadge status="verified" />
                  </div>
                </div>
              </div>
              {!editingShop && (
                <button
                  type="button"
                  onClick={() => {
                    setDraftHours(shop.hours);
                    setDraftPhone(shop.phone);
                    setEditingShop(true);
                  }}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-slate-900"
                  aria-label="Edit shop info"
                >
                  <Edit3 className="h-4 w-4" />
                </button>
              )}
            </div>

            <div className="mt-5 space-y-3.5 border-t border-slate-100 pt-4 text-sm">
              <div>
                <p className="text-xs font-medium text-slate-400">Business Name</p>
                <p className="mt-0.5 font-semibold text-slate-900">{shop.name}</p>
                <p className="text-xs text-slate-500">{shop.category}</p>
              </div>
              <div className="flex items-start gap-2.5 text-xs text-slate-600">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-500" />
                <span>{shop.address}</span>
              </div>
              <div className="flex items-start gap-2.5 text-xs text-slate-600">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                <span className="truncate">{shop.email}</span>
              </div>

              {editingShop ? (
                <div className="space-y-3 rounded-xl bg-slate-50 p-3">
                  <div>
                    <label htmlFor="edit-hours" className="mb-1 block text-xs font-medium text-slate-600">
                      Opening Hours
                    </label>
                    <input
                      id="edit-hours"
                      type="text"
                      value={draftHours}
                      onChange={(e) => setDraftHours(e.target.value)}
                      className="input-field py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label htmlFor="edit-phone" className="mb-1 block text-xs font-medium text-slate-600">
                      Contact Phone
                    </label>
                    <input
                      id="edit-phone"
                      type="text"
                      value={draftPhone}
                      onChange={(e) => setDraftPhone(e.target.value)}
                      className="input-field py-2 text-xs"
                    />
                  </div>
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={handleSaveShop}
                      className="btn-primary flex-1 py-1.5 text-xs"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Save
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
                  <div className="flex items-start gap-2.5 text-xs text-slate-600">
                    <Clock className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                    <span>{shop.hours}</span>
                  </div>
                  <div className="flex items-start gap-2.5 text-xs text-slate-600">
                    <Phone className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                    <span>{shop.phone}</span>
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="card p-5">
            <h4 className="text-sm font-bold text-slate-900">Quick Response Tips</h4>
            <ul className="mt-3 space-y-2 text-xs leading-relaxed text-slate-600">
              <li className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                <span>Add a short pickup price or hold window note when replying YES.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" />
                <span>Fast YES/NO replies improve your visibility in nearby results.</span>
              </li>
            </ul>
          </div>
        </aside>
      </div>
    </DashboardLayout>
  );
}
