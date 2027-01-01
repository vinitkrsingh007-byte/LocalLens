import { useState, useEffect, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  XCircle,
  Phone,
  Store,
  RefreshCw,
  WifiOff,
  Camera,
  Trash2,
  ClipboardList,
} from 'lucide-react';
import AppShell from '../../layouts/AppShell';
import { EnquiryListSkeleton } from '../../components/app/AppSkeletons';
import { enquiryService } from '../../services/discoveryService';
import { useRealtimeTable } from '../../hooks/useRealtimeTable';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { loadOfflineEnquiries, saveOfflineEnquiries } from '../../utils/offlineCache';
import { cn, formatCurrency } from '../../utils/formatters';

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'pending', label: 'Awaiting' },
  { id: 'confirmed', label: 'YES' },
  { id: 'unavailable', label: 'Unavailable' },
];

function StatusTimeline({ status }) {
  const steps = [
    { key: 'sent', label: 'Sent', done: true },
    {
      key: 'awaiting',
      label: 'Shop Review',
      done: status === 'confirmed' || status === 'unavailable',
      active: status === 'pending',
    },
    {
      key: 'result',
      label:
        status === 'confirmed'
          ? 'In Stock (YES)'
          : status === 'unavailable'
            ? 'Out (NO)'
            : 'Reply',
      done: status === 'confirmed' || status === 'unavailable',
      tone:
        status === 'confirmed'
          ? 'emerald'
          : status === 'unavailable'
            ? 'rose'
            : 'slate',
    },
  ];

  return (
    <div className="mt-3 flex items-center gap-1.5 rounded-2xl bg-[#0B0B10]/70 px-3 py-2.5">
      {steps.map((step, i) => (
        <div key={step.key} className="flex flex-1 items-center gap-1.5">
          <span
            className={cn(
              'flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold',
              step.tone === 'emerald' && step.done
                ? 'bg-emerald-500 text-[#0B0B10]'
                : step.tone === 'rose' && step.done
                  ? 'bg-rose-500 text-white'
                  : step.done
                    ? 'bg-violet-500 text-white'
                    : step.active
                      ? 'bg-amber-500/30 text-amber-300 ring-2 ring-amber-400/50'
                      : 'bg-white/10 text-slate-500'
            )}
          >
            {step.done ? (step.tone === 'rose' ? '✕' : '✓') : i + 1}
          </span>
          <span
            className={cn(
              'truncate text-[10px] font-bold',
              step.tone === 'emerald' && step.done
                ? 'text-emerald-300'
                : step.tone === 'rose' && step.done
                  ? 'text-rose-300'
                  : step.active
                    ? 'text-amber-300'
                    : step.done
                      ? 'text-slate-200'
                      : 'text-slate-500'
            )}
          >
            {step.label}
          </span>
          {i < steps.length - 1 && (
            <span
              className={cn(
                'h-0.5 flex-1 rounded-full',
                step.done ? 'bg-violet-500/60' : 'bg-white/10'
              )}
            />
          )}
        </div>
      ))}
    </div>
  );
}

export default function AppEnquiriesPage() {
  const { user } = useAuth();
  const isOnline = useOnlineStatus();
  const { showToast } = useToast();

  const [enquiries, setEnquiries] = useState(() => loadOfflineEnquiries());
  const [contactsById, setContactsById] = useState({});
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [cancellingId, setCancellingId] = useState(null);

  const loadEnquiries = useCallback(
    async ({ silent = false } = {}) => {
      if (!user?.id) {
        setLoading(false);
        return;
      }
      if (!isOnline) {
        setEnquiries(loadOfflineEnquiries());
        setLoading(false);
        setRefreshing(false);
        return;
      }
      try {
        if (!silent) setLoading(true);
        else setRefreshing(true);

        const rows = await enquiryService.listCustomerEnquiries(user.id);
        setEnquiries(rows);
        saveOfflineEnquiries(rows);
      } catch (err) {
        showToast({
          title: 'Load failed',
          description: err?.message || 'Showing saved enquiries.',
          tone: 'info',
        });
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [user?.id, isOnline, showToast]
  );

  useEffect(() => {
    loadEnquiries();
  }, [loadEnquiries]);

  useRealtimeTable({
    table: 'enquiries',
    filter: user?.id ? `customer_id=eq.${user.id}` : undefined,
    enabled: Boolean(user?.id) && isOnline,
    onChange: () => loadEnquiries({ silent: true }),
  });

  const handleRevealContact = async (enquiryId) => {
    if (!isOnline) {
      showToast({
        title: "You're offline",
        description: 'Connect to the internet to load shop phone details.',
        tone: 'info',
      });
      return;
    }
    try {
      const contact = await enquiryService.getConfirmedContact(enquiryId);
      if (contact) {
        setContactsById((prev) => ({ ...prev, [enquiryId]: contact }));
      }
    } catch (err) {
      showToast({
        title: 'Contact unavailable',
        description: err?.message || 'Try opening the shop page.',
        tone: 'info',
      });
    }
  };

  const handleCancel = async (enquiryId) => {
    if (!isOnline) {
      showToast({
        title: "You're offline",
        description: 'Connect to cancel an enquiry.',
        tone: 'info',
      });
      return;
    }
    try {
      setCancellingId(enquiryId);
      await enquiryService.cancelEnquiry(enquiryId);
      setEnquiries((prev) => prev.map((e) => (e.id === enquiryId ? { ...e, status: 'cancelled' } : e)));
      showToast({ title: 'Enquiry cancelled', tone: 'info' });
    } catch (err) {
      showToast({ title: 'Cancel failed', description: err?.message, tone: 'error' });
    } finally {
      setCancellingId(null);
    }
  };

  const filtered = useMemo(() => {
    return enquiries.filter((e) => {
      if (e.status === 'cancelled') return false;
      if (filter === 'all') return true;
      return e.status === filter;
    });
  }, [enquiries, filter]);

  const counts = useMemo(
    () => ({
      pending: enquiries.filter((e) => e.status === 'pending').length,
      confirmed: enquiries.filter((e) => e.status === 'confirmed').length,
      unavailable: enquiries.filter((e) => e.status === 'unavailable').length,
    }),
    [enquiries]
  );

  return (
    <AppShell
      role="customer"
      title="My Enquiries"
      subtitle={isOnline ? 'Live seller YES / NO tracker' : 'Offline · Saved enquiries'}
      headerRight={
        isOnline && (
          <button
            type="button"
            onClick={() => loadEnquiries({ silent: true })}
            disabled={refreshing}
            aria-label="Refresh enquiries"
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/10 bg-[#15151E] text-slate-300"
          >
            <RefreshCw className={cn('h-3.5 w-3.5', refreshing && 'animate-spin')} />
          </button>
        )
      }
    >
      {!isOnline && (
        <div className="mb-3.5 flex items-center gap-2 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200">
          <WifiOff className="h-4 w-4 shrink-0 text-amber-400" />
          You’re offline — showing saved enquiries. New replies sync when back online.
        </div>
      )}

      {/* Quick KPI Strip (Flipkart/Blinkit tracker feel) */}
      <div className="grid grid-cols-3 gap-2.5">
        <div className="rounded-2xl border border-amber-500/20 bg-[#14141D] p-3 text-center">
          <p className="font-display text-lg font-extrabold text-amber-300">{counts.pending}</p>
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Awaiting</p>
        </div>
        <div className="rounded-2xl border border-emerald-500/20 bg-[#14141D] p-3 text-center">
          <p className="font-display text-lg font-extrabold text-emerald-300">{counts.confirmed}</p>
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">YES</p>
        </div>
        <div className="rounded-2xl border border-rose-500/20 bg-[#14141D] p-3 text-center">
          <p className="font-display text-lg font-extrabold text-rose-300">{counts.unavailable}</p>
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Out</p>
        </div>
      </div>

      {/* Filter Pills */}
      <div className="no-scrollbar mt-4 flex gap-1.5 overflow-x-auto pb-1">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilter(f.id)}
            className={cn(
              'shrink-0 rounded-full px-3.5 py-1.5 text-[11px] font-bold transition-colors',
              filter === f.id
                ? 'bg-violet-500 text-white'
                : 'border border-white/10 bg-[#14141D] text-slate-300'
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Enquiry Tracker Cards */}
      <div className="mt-4 space-y-3">
        {loading && enquiries.length === 0 ? (
          <EnquiryListSkeleton count={3} />
        ) : filtered.length === 0 ? (
          <div className="rounded-3xl border border-white/[0.08] bg-[#14141D] p-8 text-center">
            <ClipboardList className="mx-auto h-10 w-10 text-slate-600" />
            <h2 className="mt-3 font-display text-base font-extrabold text-white">
              No enquiries here yet
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Scan a product or tap any nearby shop to ask live stock availability.
            </p>
            <Link
              to="/customer/scan"
              className="mt-4 inline-flex items-center gap-1.5 rounded-2xl bg-violet-500 px-5 py-2.5 text-xs font-extrabold text-white"
            >
              <Camera className="h-3.5 w-3.5" />
              Scan a Product
            </Link>
          </div>
        ) : (
          filtered.map((enq) => {
            const contact = contactsById[enq.id] || null;
            return (
              <article
                key={enq.id}
                className="rounded-3xl border border-white/[0.08] bg-[#14141D] p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-violet-300">
                      {enq.shortId} · {enq.shopName || 'Local Shop'}
                    </p>
                    <h3 className="mt-0.5 truncate font-display text-sm font-extrabold text-white">
                      {enq.productName}
                    </h3>
                    <p className="text-[11px] text-slate-400">
                      Qty: {enq.quantity || 1}
                      {enq.category ? ` · ${enq.category}` : ''}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    {enq.status === 'confirmed' ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300">
                        <CheckCircle2 className="h-3 w-3" />
                        Confirmed
                      </span>
                    ) : enq.status === 'unavailable' ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/20 px-2.5 py-0.5 text-[10px] font-bold text-rose-300">
                        <XCircle className="h-3 w-3" />
                        Unavailable
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 px-2.5 py-0.5 text-[10px] font-bold text-amber-300">
                        <Clock className="h-3 w-3" />
                        Awaiting
                      </span>
                    )}
                    {enq.quotedPrice != null && (
                      <p className="mt-1 font-display text-sm font-extrabold text-emerald-300">
                        {formatCurrency(enq.quotedPrice, enq.currency || 'INR')}
                      </p>
                    )}
                  </div>
                </div>

                {enq.sellerNote && (
                  <p className="mt-2.5 rounded-xl border border-white/[0.06] bg-white/[0.03] px-3 py-2 text-[11px] text-slate-200">
                    Seller note: “{enq.sellerNote}”
                  </p>
                )}

                <StatusTimeline status={enq.status} />

                <div className="mt-3 flex items-center gap-2">
                  {enq.status === 'confirmed' && (
                    contact?.seller_phone ? (
                      <a
                        href={`tel:${contact.seller_phone}`}
                        className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-500 py-2 text-xs font-extrabold text-[#0B0B10]"
                      >
                        <Phone className="h-3.5 w-3.5" />
                        Call Shop
                      </a>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleRevealContact(enq.id)}
                        className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-500 py-2 text-xs font-extrabold text-[#0B0B10]"
                      >
                        <Phone className="h-3.5 w-3.5" />
                        Show Phone
                      </button>
                    )
                  )}

                  {enq.shopId && (
                    <Link
                      to={`/shop/${enq.shopId}`}
                      className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.05] py-2 text-xs font-bold text-slate-200"
                    >
                      <Store className="h-3.5 w-3.5 text-violet-300" />
                      View Shop
                    </Link>
                  )}

                  {enq.status === 'pending' && (
                    <button
                      type="button"
                      disabled={cancellingId === enq.id}
                      onClick={() => handleCancel(enq.id)}
                      aria-label="Cancel enquiry"
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-rose-500/25 bg-rose-500/10 text-rose-300 disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </article>
            );
          })
        )}
      </div>
    </AppShell>
  );
}
