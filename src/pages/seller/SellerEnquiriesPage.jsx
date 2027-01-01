import { useState, useMemo, useEffect, useCallback } from 'react';
import { motion } from 'motion/react';
import {
  Check,
  X,
  RefreshCw,
  Clock,
  Phone,
  Mail,
  ImageOff,
  Loader2,
  Inbox,
  WifiOff,
  AlertCircle,
} from 'lucide-react';
import AppShell from '../../layouts/AppShell';
import { EnquiryListSkeleton } from '../../components/app/AppSkeletons';
import { shopsService, enquiryService } from '../../services/discoveryService';
import { useRealtimeTable } from '../../hooks/useRealtimeTable';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { cn, formatRelativeTime, formatCurrency } from '../../utils/formatters';
import { POP_YES, PRESS_TAP, SHAKE_NO, triggerHaptic } from '../../lib/motion';

function SellerStatusPill({ status }) {
  if (status === 'confirmed') {
    return (
      <motion.span
        animate={POP_YES}
        className="inline-block rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200"
      >
        Confirmed
      </motion.span>
    );
  }
  if (status === 'unavailable') {
    return (
      <motion.span
        animate={SHAKE_NO}
        className="inline-block rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-semibold text-rose-700 ring-1 ring-inset ring-rose-200"
      >
        Unavailable
      </motion.span>
    );
  }
  return (
    <span className="inline-block rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 ring-1 ring-inset ring-amber-200">
      Pending
    </span>
  );
}

export default function SellerEnquiriesPage() {
  const { user } = useAuth();
  const isOnline = useOnlineStatus();
  const { showToast } = useToast();

  const [shop, setShop] = useState(null);
  const [enquiries, setEnquiries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [respondingId, setRespondingId] = useState(null);
  const [contactsByEnquiry, setContactsByEnquiry] = useState({});
  const [revealingId, setRevealingId] = useState(null);
  const [quoteDrafts, setQuoteDrafts] = useState({});
  const [statusFilter, setStatusFilter] = useState('pending');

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

  useRealtimeTable({
    table: 'enquiries',
    filter: shop?.id ? `shop_id=eq.${shop.id}` : undefined,
    enabled: Boolean(shop?.id) && isOnline,
    onChange: (payload) => {
      fetchData();
      if (payload?.eventType === 'INSERT') {
        showToast({
          title: 'New customer enquiry!',
          description: payload?.new?.product_name || 'Tap YES or NO to reply.',
          tone: 'info',
        });
      }
    },
  });

  const counts = useMemo(
    () => ({
      pending: enquiries.filter((e) => e.status === 'pending').length,
      confirmed: enquiries.filter((e) => e.status === 'confirmed').length,
      unavailable: enquiries.filter((e) => e.status === 'unavailable').length,
      all: enquiries.length,
    }),
    [enquiries]
  );

  const filtered = useMemo(() => {
    return enquiries.filter((e) => (statusFilter === 'all' ? true : e.status === statusFilter));
  }, [enquiries, statusFilter]);

  const handleRespond = async (enquiry, availability) => {
    if (!isOnline) {
      showToast({
        title: "You're offline",
        description: 'Connect to the internet to send your YES / NO reply.',
        tone: 'info',
      });
      return;
    }
    if (!shop?.id || !user?.id) return;
    const quote = quoteDrafts[enquiry.id] ?? '';
    try {
      setRespondingId(enquiry.id);
      await enquiryService.respondToEnquiry({
        enquiryId: enquiry.id,
        shopId: shop.id,
        respondedBy: user.id,
        availability,
        quotedPrice: quote !== '' ? Number(quote) : null,
        sellerNote: '',
      });
      await fetchData();
      showToast({
        title: availability ? 'Confirmed (YES)' : 'Marked Unavailable (NO)',
        description: availability
          ? 'Customer contact is now unlocked.'
          : 'Enquiry moved to Unavailable.',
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
          description: 'Only active confirmed (YES) enquiries unlock customer contact.',
          tone: 'info',
        });
        return;
      }
      setContactsByEnquiry((prev) => ({ ...prev, [enquiryId]: contact }));
    } catch (err) {
      showToast({
        title: 'Error',
        description: err?.message || 'Could not fetch contact.',
        tone: 'error',
      });
    } finally {
      setRevealingId(null);
    }
  };

  return (
    <AppShell
      role="seller"
      title="Seller Enquiries"
      subtitle={shop?.name || 'Fast YES / NO stock replies'}
      headerRight={
        <button
          type="button"
          onClick={fetchData}
          className="grid size-11 place-items-center rounded-full bg-white/10 active:bg-white/20"
          aria-label="Refresh enquiries"
        >
          <RefreshCw size={18} className={cn(loading && 'animate-spin')} />
        </button>
      }
    >
      <div className="px-4 py-4">
        {/* Status Filter Pills */}
        <div className="no-scrollbar mb-4 flex gap-2 overflow-x-auto pb-1">
          {[
            { id: 'pending', label: `Pending (${counts.pending})` },
            { id: 'confirmed', label: `YES (${counts.confirmed})` },
            { id: 'unavailable', label: `NO (${counts.unavailable})` },
            { id: 'all', label: `All (${counts.all})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={cn(
                'h-11 shrink-0 rounded-full px-4 text-xs font-semibold transition-colors',
                statusFilter === tab.id
                  ? 'bg-brand-600 text-white'
                  : 'border border-gray-200 bg-ivory text-charcoal active:bg-brand-50'
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {!isOnline && (
          <div className="mb-3 flex items-center gap-2 rounded-xl bg-amber-50 px-3 py-2.5 text-xs font-medium text-amber-900">
            <WifiOff size={16} className="shrink-0 text-amber-700" />
            <span>You’re offline — connect to the internet to send YES / NO replies.</span>
          </div>
        )}

        {loadError && (
          <div className="mb-4 rounded-2xl bg-rose-50 p-4 text-center">
            <AlertCircle size={28} className="mx-auto text-rose-600" />
            <p className="mt-1.5 text-sm font-semibold text-charcoal">{loadError}</p>
            <button
              type="button"
              onClick={fetchData}
              className="mt-3 h-11 rounded-lg bg-brand-600 px-4 text-sm font-semibold text-white"
            >
              Try again
            </button>
          </div>
        )}

        {loading ? (
          <EnquiryListSkeleton count={3} />
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl bg-ivory p-8 text-center">
            <Inbox size={36} className="mx-auto text-muted" />
            <p className="mt-2 font-display text-base font-bold text-charcoal">No enquiries here</p>
            <p className="mt-1 text-sm text-muted">
              New customer requests for your shop will appear here with large YES / NO buttons.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {filtered.map((enq) => {
              const contact = contactsByEnquiry[enq.id] || null;
              const isPending = enq.status === 'pending';
              const isConfirmed = enq.status === 'confirmed';
              const isBusy = respondingId === enq.id;

              return (
                <article
                  key={enq.id}
                  className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm"
                >
                  {/* Product Photo */}
                  <div className="relative flex aspect-[16/10] w-full items-center justify-center bg-ivory">
                    {enq.productImage ? (
                      <img
                        src={enq.productImage}
                        alt={enq.productName}
                        className="h-full w-full object-contain p-4"
                      />
                    ) : (
                      <div className="flex flex-col items-center text-muted">
                        <ImageOff size={36} />
                        <span className="mt-1 text-xs">No product photo</span>
                      </div>
                    )}
                    <div className="absolute left-3 top-3">
                      <SellerStatusPill status={enq.status} />
                    </div>
                    <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-charcoal shadow-sm">
                      <Clock size={12} className="text-muted" />
                      {formatRelativeTime(enq.minutesAgo)}
                    </span>
                  </div>

                  {/* Details */}
                  <div className="p-4">
                    <h2 className="font-display text-lg font-extrabold text-charcoal">
                      {enq.productName}
                    </h2>
                    <p className="mt-0.5 text-xs text-muted">
                      {enq.category || 'General'} · Qty {enq.quantity}
                      {enq.quotedPrice != null
                        ? ` · Quote ${formatCurrency(enq.quotedPrice, enq.currency || 'INR')}`
                        : ''}
                    </p>

                    {enq.message && (
                      <p className="mt-2.5 rounded-xl bg-ivory px-3 py-2 text-xs text-charcoal">
                        “{enq.message}”
                      </p>
                    )}

                    {/* LARGE YES / NO Buttons */}
                    {isPending && (
                      <div className="mt-4 space-y-2.5">
                        <input
                          type="number"
                          min="0"
                          value={quoteDrafts[enq.id] ?? ''}
                          onChange={(e) =>
                            setQuoteDrafts((p) => ({ ...p, [enq.id]: e.target.value }))
                          }
                          placeholder="Optional price quote (₹)"
                          aria-label="Optional price quote"
                          className="h-12 w-full rounded-xl border border-gray-200 bg-ivory px-3.5 text-base text-charcoal outline-none placeholder:text-muted focus:border-brand-600 focus:bg-white"
                        />
                        <div className="grid grid-cols-2 gap-3">
                          <motion.button
                            type="button"
                            whileTap={PRESS_TAP}
                            disabled={isBusy}
                            onClick={() => {
                              triggerHaptic('success');
                              handleRespond(enq, true);
                            }}
                            className="flex h-14 items-center justify-center gap-2 rounded-xl bg-brand-600 text-base font-extrabold text-limeaccent-300 shadow-sm active:bg-brand-700 disabled:opacity-60"
                          >
                            {isBusy ? (
                              <Loader2 size={20} className="animate-spin" />
                            ) : (
                              <Check size={22} strokeWidth={3} />
                            )}
                            YES
                          </motion.button>
                          <motion.button
                            type="button"
                            whileTap={PRESS_TAP}
                            disabled={isBusy}
                            onClick={() => {
                              triggerHaptic('warning');
                              handleRespond(enq, false);
                            }}
                            className="flex h-14 items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-600 text-base font-extrabold text-white shadow-sm active:bg-rose-700 disabled:opacity-60"
                          >
                            {isBusy ? (
                              <Loader2 size={20} className="animate-spin" />
                            ) : (
                              <X size={22} strokeWidth={3} />
                            )}
                            NO
                          </motion.button>
                        </div>
                      </div>
                    )}

                    {/* Unlocked Contact after YES */}
                    {isConfirmed && (
                      <div className="mt-3.5 border-t border-gray-200 pt-3">
                        {contact ? (
                          <div className="space-y-1 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
                            <p className="font-bold text-charcoal">{contact.full_name || 'Customer'}</p>
                            {contact.phone && (
                              <a
                                href={`tel:${contact.phone}`}
                                className="flex items-center gap-1.5 font-semibold text-emerald-800 underline"
                              >
                                <Phone size={14} />
                                {contact.phone}
                              </a>
                            )}
                            {contact.email && (
                              <p className="flex items-center gap-1.5">
                                <Mail size={14} />
                                {contact.email}
                              </p>
                            )}
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={revealingId === enq.id}
                            onClick={() => handleRevealContact(enq.id)}
                            className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-brand-50 text-xs font-semibold text-brand-600 ring-1 ring-inset ring-brand-200 active:bg-brand-100"
                          >
                            <Phone size={15} />
                            {revealingId === enq.id ? 'Loading...' : 'View customer contact'}
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
