import { useState, useMemo, useEffect, useCallback } from 'react';
import { Search, Inbox, CheckCircle2, RefreshCw } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import EnquiryCard from '../../components/EnquiryCard';
import EmptyState from '../../components/EmptyState';
import LoadingState from '../../components/LoadingState';
import { shopsService, enquiryService } from '../../services/discoveryService';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { cn } from '../../utils/formatters';

export default function SellerEnquiriesPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [shop, setShop] = useState(null);
  const [enquiries, setEnquiries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [respondingId, setRespondingId] = useState(null);
  const [contactsByEnquiry, setContactsByEnquiry] = useState({});
  const [revealingId, setRevealingId] = useState(null);

  const [statusFilter, setStatusFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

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
      setLoadError(err?.message || 'Unable to load enquiries.');
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const counts = useMemo(
    () => ({
      all: enquiries.length,
      pending: enquiries.filter((e) => e.status === 'pending').length,
      confirmed: enquiries.filter((e) => e.status === 'confirmed').length,
      unavailable: enquiries.filter((e) => e.status === 'unavailable').length,
    }),
    [enquiries]
  );

  const filtered = useMemo(() => {
    return enquiries.filter((e) => {
      if (statusFilter !== 'all' && e.status !== statusFilter) return false;
      if (
        searchTerm.trim() &&
        !`${e.shortId} ${e.productName} ${e.sku} ${e.category}`
          .toLowerCase()
          .includes(searchTerm.trim().toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [enquiries, statusFilter, searchTerm]);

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
        title: availability ? 'Availability confirmed (YES)' : 'Marked unavailable (NO)',
        description: availability
          ? 'You can now view the customer contact details.'
          : 'Enquiry marked unavailable.',
        tone: availability ? 'success' : 'info',
      });
    } catch (err) {
      showToast({
        title: 'Reply failed',
        description: err?.message || 'Could not save response.',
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
          description: 'Customer contact unlocks only after confirming YES on an active shop.',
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

  const tabs = [
    { id: 'all', label: 'All', count: counts.all },
    { id: 'pending', label: 'Pending', count: counts.pending },
    { id: 'confirmed', label: 'Confirmed (YES)', count: counts.confirmed },
    { id: 'unavailable', label: 'Unavailable (NO)', count: counts.unavailable },
  ];

  return (
    <DashboardLayout
      role="seller"
      title="Seller Enquiries"
      subtitle="Review assigned enquiries, send quotes, and confirm availability"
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

      {/* Filters */}
      <div className="card mb-6 p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            {tabs.map((tab) => {
              const active = statusFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={cn(
                    'inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors',
                    active
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80'
                  )}
                >
                  <span>{tab.label}</span>
                  <span
                    className={cn(
                      'rounded-full px-1.5 py-0.5 text-[10px]',
                      active ? 'bg-white/20 text-white' : 'bg-white text-slate-600'
                    )}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full lg:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search product, SKU, or ID..."
              className="input-field py-2 pl-9 text-xs"
            />
          </div>
        </div>
      </div>

      {/* Enquiry Cards */}
      {loading ? (
        <LoadingState
          title="Loading enquiries..."
          description="Fetching enquiries assigned to your shop from Supabase."
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={statusFilter === 'pending' ? CheckCircle2 : Inbox}
          title={
            enquiries.length === 0
              ? 'No enquiries received yet'
              : statusFilter === 'pending'
                ? 'No pending enquiries'
                : 'No matching enquiries found'
          }
          description={
            enquiries.length === 0
              ? 'Customer enquiries assigned to your active shop will appear here.'
              : 'Try switching status tabs or clearing your search query.'
          }
          actionLabel={enquiries.length === 0 ? 'Refresh' : 'Show All Enquiries'}
          onAction={() => {
            if (enquiries.length === 0) {
              fetchData();
            } else {
              setStatusFilter('all');
              setSearchTerm('');
            }
          }}
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((enquiry) => (
            <EnquiryCard
              key={enquiry.id}
              enquiry={enquiry}
              showImage
              responding={respondingId === enquiry.id}
              contactInfo={contactsByEnquiry[enquiry.id] || null}
              revealingContact={revealingId === enquiry.id}
              onRespond={handleRespond}
              onRevealContact={
                enquiry.status === 'confirmed' ? handleRevealContact : undefined
              }
            />
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}
