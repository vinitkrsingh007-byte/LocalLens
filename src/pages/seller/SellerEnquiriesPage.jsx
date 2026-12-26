import { useState, useMemo } from 'react';
import { Search, Inbox, CheckCircle2 } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import EnquiryCard from '../../components/EnquiryCard';
import EmptyState from '../../components/EmptyState';
import { useLocalLens } from '../../hooks/useLocalLensState';
import { useToast } from '../../hooks/useToast';
import { cn } from '../../utils/formatters';

export default function SellerEnquiriesPage() {
  const { enquiries, respondToEnquiry } = useLocalLens();
  const { showToast } = useToast();

  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'pending' | 'confirmed' | 'unavailable'
  const [searchTerm, setSearchTerm] = useState('');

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
        !`${e.id} ${e.productName} ${e.customerName} ${e.sku}`
          .toLowerCase()
          .includes(searchTerm.trim().toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [enquiries, statusFilter, searchTerm]);

  const handleRespond = (enquiryId, status, note) => {
    respondToEnquiry(enquiryId, status, note);
    showToast({
      title: status === 'confirmed' ? 'Availability confirmed (YES)' : 'Marked unavailable (NO)',
      description: `Customer enquiry ${enquiryId} updated in UI preview.`,
      tone: status === 'confirmed' ? 'success' : 'info',
    });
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
      subtitle="Review product photos, customer notes, and confirm stock availability"
    >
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
              placeholder="Search product, SKU, or buyer..."
              className="input-field py-2 pl-9 text-xs"
            />
          </div>
        </div>
      </div>

      {/* Enquiry Cards */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={statusFilter === 'pending' ? CheckCircle2 : Inbox}
          title={
            statusFilter === 'pending' ? 'No pending enquiries' : 'No matching enquiries found'
          }
          description="Try switching status tabs or clearing your search query."
          actionLabel="Show All Enquiries"
          onAction={() => {
            setStatusFilter('all');
            setSearchTerm('');
          }}
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((enquiry) => (
            <EnquiryCard
              key={enquiry.id}
              enquiry={enquiry}
              showImage
              onRespond={handleRespond}
            />
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}
