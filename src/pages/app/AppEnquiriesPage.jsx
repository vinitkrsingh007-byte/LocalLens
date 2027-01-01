import { useState, useEffect, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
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
  AlertCircle,
} from 'lucide-react';
import AppShell from '../../layouts/AppShell';
import { EnquiryListSkeleton } from '../../components/app/AppSkeletons';
import { EMPTY_ILLUSTRATIONS } from '../../lib/appMedia';
import { enquiryService } from '../../services/discoveryService';
import { useRealtimeTable } from '../../hooks/useRealtimeTable';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { loadOfflineEnquiries, saveOfflineEnquiries } from '../../utils/offlineCache';
import { cn, formatCurrency } from '../../utils/formatters';
import { POP_YES, SHAKE_NO, WAIT_PULSE } from '../../lib/motion';

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'pending', label: 'Pending' },
  { id: 'confirmed', label: 'YES' },
  { id: 'unavailable', label: 'NO' },
];

function StatusTimeline({ status }) {
  const steps = [
    { key: 'sent', label: 'Sent', done: true },
    {
      key: 'awaiting',
      label: 'Reviewing',
      done: status === 'confirmed' || status === 'unavailable',
      active: status === 'pending',
    },
    {
      key: 'result',
      label:
        status === 'confirmed'
          ? 'In stock (YES)'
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
    <div className="mt-3 flex items-center gap-1.5 rounded-xl bg-ivory px-3 py-2.5">
      {steps.map((step, i) => (
        <div key={step.key} className="flex min-w-0 flex-1 items-center gap-1.5">
          <span
            className={cn(
              'grid size-5 shrink-0 place-items-center rounded-full text-[10px] font-bold',
              step.tone === 'emerald' && step.done
                ? 'bg-emerald-600 text-white'
                : step.tone === 'rose' && step.done
                  ? 'bg-rose-600 text-white'
                  : step.done
                    ? 'bg-brand-600 text-limeaccent-300'
                    : step.active
                      ? 'bg-amber-200 text-amber-900 ring-2 ring-amber-400/50'
                      : 'bg-gray-200 text-muted'
            )}
          >
            {step.done ? (step.tone === 'rose' ? '✕' : '✓') : i + 1}
          </span>
          <span
            className={cn(
              'truncate text-[11px] font-semibold',
              step.tone === 'emerald' && step.done
                ? 'text-emerald-700'
                : step.tone === 'rose' && step.done
                  ? 'text-rose-700'
                  : step.active
                    ? 'text-amber-800'
                    : step.done
                      ? 'text-charcoal'
                      : 'text-muted'
            )}
          >
            {step.label}
          </span>
          {i < steps.length - 1 && (
            <span
              className={cn(
                'h-0.5 flex-1 rounded-full',
                step.done ? 'bg-brand-600/40' : 'bg-gray-200'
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
  const [loading, setLoading] = useState(() => loadOfflineEnquiries().length === 0);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [cancellingId, setCancellingId] = useState(null);

  const loadEnquiries = useCallback(
    async ({ silent = false } = {}) => {
      setErrorMsg('');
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
        if (!silent) setLoading((prev) => prev || enquiries.length === 0);
        else setRefreshing(true);

        const rows = await enquiryService.listCustomerEnquiries(user.id);
        setEnquiries(rows);
        saveOfflineEnquiries(rows);
      } catch (err) {
        const cached = loadOfflineEnquiries();
        if (cached.length > 0) {
          setEnquiries(cached);
        } else {
          setErrorMsg(err?.message || 'Could not load your enquiries.');
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [user?.id, isOnline]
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
      title="Enquiries"
      subtitle={isOnline ? 'Live YES / NO replies from shops' : 'Offline · Saved enquiries'}
      headerRight={
        isOnline && (
          <button
            type="button"
            onClick={() => loadEnquiries({ silent: true })}
            disabled={refreshing}
            aria-label="Refresh enquiries"
            className="grid size-11 place-items-center rounded-full bg-white/10 active:bg-white/20"
          >
            <RefreshCw size={18} className={cn(refreshing && 'animate-spin')} />
          </button>
        )
      }
    >
      <div className="px-4 py-4">
        {!isOnline && (
          <div className="mb-3 flex items-center gap-2 rounded-xl bg-amber-50 px-3 py-2.5 text-xs font-medium text-amber-900">
            <WifiOff size={16} className="shrink-0 text-amber-700" />
            <span>You’re offline — showing saved enquiries.</span>
          </div>
        )}

        {/* KPI Summary Strip */}
        <div className="grid grid-cols-3 gap-2.5">
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-3 text-center">
            <p className="font-display text-xl font-extrabold text-amber-900">{counts.pending}</p>
            <p className="text-[11px] font-semibold text-amber-800">Pending</p>
          </div>
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-3 text-center">
            <p className="font-display text-xl font-extrabold text-emerald-800">{counts.confirmed}</p>
            <p className="text-[11px] font-semibold text-emerald-700">YES</p>
          </div>
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-3 text-center">
            <p className="font-display text-xl font-extrabold text-rose-800">{counts.unavailable}</p>
            <p className="text-[11px] font-semibold text-rose-700">NO</p>
          </div>
        </div>

        {/* Filter Pills */}
        <div className="no-scrollbar mt-4 flex gap-2 overflow-x-auto pb-1">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={cn(
                'h-11 shrink-0 rounded-full px-4 text-sm font-semibold transition-colors',
                filter === f.id
                  ? 'bg-brand-600 text-white'
                  : 'border border-gray-200 bg-ivory text-charcoal active:bg-brand-50'
              )}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* Enquiry List */}
        <div className="mt-4 space-y-3">
          {loading ? (
            <EnquiryListSkeleton count={3} />
          ) : errorMsg ? (
            <div className="rounded-2xl bg-rose-50 p-6 text-center">
              <AlertCircle size={32} className="mx-auto text-rose-600" />
              <p className="mt-2 font-semibold text-charcoal">Could not load enquiries</p>
              <p className="mt-1 text-sm text-muted">{errorMsg}</p>
              <button
                type="button"
                onClick={() => loadEnquiries()}
                className="mt-3 h-11 rounded-lg bg-brand-600 px-4 text-sm font-semibold text-white"
              >
                Try again
              </button>
            </div>
          ) : filtered.length === 0 ? (
            <div className="rounded-2xl bg-ivory p-6 text-center">
              <img
                src={EMPTY_ILLUSTRATIONS.enquiries}
                alt="No enquiries yet"
                loading="lazy"
                className="mx-auto size-28 rounded-2xl object-contain"
              />
              <h2 className="mt-2 font-display text-base font-bold text-charcoal">
                No enquiries here yet
              </h2>
              <p className="mt-1 text-sm text-muted">
                Scan a product or tap any nearby shop to check live stock.
              </p>
              <Link
                to="/customer/scan"
                className="mt-4 inline-flex h-11 items-center gap-2 rounded-xl bg-brand-600 px-5 text-sm font-semibold text-white active:bg-brand-700"
              >
                <Camera size={18} />
                Scan a product
              </Link>
            </div>
          ) : (
            filtered.map((enq) => {
              const contact = contactsById[enq.id] || null;
              return (
                <article
                  key={enq.id}
                  className="rounded-2xl border border-gray-200 bg-white p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-[11px] font-semibold text-brand-600">
                        {enq.shortId} · {enq.shopName || 'Local Shop'}
                      </p>
                      <h3 className="mt-0.5 truncate font-display text-base font-bold text-charcoal">
                        {enq.productName}
                      </h3>
                      <p className="text-xs text-muted">
                        Qty: {enq.quantity || 1}
                        {enq.category ? ` · ${enq.category}` : ''}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      {enq.status === 'confirmed' ? (
                        <motion.span
                          animate={POP_YES}
                          className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200"
                        >
                          <CheckCircle2 size={12} />
                          YES
                        </motion.span>
                      ) : enq.status === 'unavailable' ? (
                        <motion.span
                          animate={SHAKE_NO}
                          className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700 ring-1 ring-inset ring-rose-200"
                        >
                          <XCircle size={12} />
                          NO
                        </motion.span>
                      ) : (
                        <motion.span
                          animate={WAIT_PULSE}
                          className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800 ring-1 ring-inset ring-amber-200"
                        >
                          <Clock size={12} />
                          Pending
                        </motion.span>
                      )}
                      {enq.quotedPrice != null && (
                        <p className="mt-1 font-display text-sm font-extrabold text-brand-600">
                          {formatCurrency(enq.quotedPrice, enq.currency || 'INR')}
                        </p>
                      )}
                    </div>
                  </div>

                  {enq.sellerNote && (
                    <p className="mt-2.5 rounded-xl bg-ivory px-3 py-2 text-xs text-charcoal">
                      Seller note: “{enq.sellerNote}”
                    </p>
                  )}

                  <StatusTimeline status={enq.status} />

                  <div className="mt-3 flex items-center gap-2">
                    {enq.status === 'confirmed' && (
                      contact?.seller_phone || contact?.phone ? (
                        <a
                          href={`tel:${contact.seller_phone || contact.phone}`}
                          className="flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 text-xs font-semibold text-white active:bg-emerald-700"
                        >
                          <Phone size={15} />
                          Call shop
                        </a>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleRevealContact(enq.id)}
                          className="flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 text-xs font-semibold text-white active:bg-emerald-700"
                        >
                          <Phone size={15} />
                          Show phone
                        </button>
                      )
                    )}

                    {enq.shopId && (
                      <Link
                        to={`/shop/${enq.shopId}`}
                        className="flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border border-gray-200 bg-white text-xs font-semibold text-charcoal active:bg-ivory"
                      >
                        <Store size={15} className="text-brand-600" />
                        View shop
                      </Link>
                    )}

                    {enq.status === 'pending' && (
                      <button
                        type="button"
                        disabled={cancellingId === enq.id}
                        onClick={() => handleCancel(enq.id)}
                        aria-label="Cancel enquiry"
                        className="grid size-11 shrink-0 place-items-center rounded-xl border border-rose-200 bg-rose-50 text-rose-600 active:bg-rose-100 disabled:opacity-50"
                      >
                        <Trash2 size={16} />
                      </button>
                    )}
                  </div>
                </article>
              );
            })
          )}
        </div>
      </div>
    </AppShell>
  );
}
