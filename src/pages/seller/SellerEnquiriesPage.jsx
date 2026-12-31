import { useState, useMemo, useEffect, useCallback } from 'react';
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
} from 'lucide-react';
import AppShell from '../../layouts/AppShell';
import { shopsService, enquiryService } from '../../services/discoveryService';
import { useRealtimeTable } from '../../hooks/useRealtimeTable';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { cn, formatRelativeTime, formatCurrency } from '../../utils/formatters';

function SellerStatusPill({ status }) {
  if (status === 'confirmed') {
    return (
      <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300 ring-1 ring-inset ring-emerald-400/30">
        Confirmed
      </span>
    );
  }
  if (status === 'unavailable') {
    return (
      <span className="rounded-full bg-rose-500/15 px-2.5 py-0.5 text-[10px] font-bold text-rose-300 ring-1 ring-inset ring-rose-400/30">
        Unavailable
      </span>
    );
  }
  return (
    <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-bold text-amber-300 ring-1 ring-inset ring-amber-400/30">
      Awaiting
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

  // Live updates: pop new enquiries onto the seller screen instantly
  useRealtimeTable({
    table: 'enquiries',
    filter: shop?.id ? `shop_id=eq.${shop.id}` : undefined,
    enabled: Boolean(shop?.id),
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
      title="Enquiries"
      subtitle={shop?.name || 'Fast YES / NO stock replies'}
      headerRight={
        <button
          type="button"
          onClick={fetchData}
          className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/[0.06] text-slate-300"
          aria-label="Refresh enquiries"
        >
          <RefreshCw className={cn('h-4 w-4', loading && 'animate-spin')} />
        </button>
      }
    >
      {/* Status Tabs */}
      <div className="mb-4 flex gap-1.5 overflow-x-auto pb-1">
        {[
          { id: 'pending', label: `Awaiting (${counts.pending})` },
          { id: 'confirmed', label: `Confirmed (${counts.confirmed})` },
          { id: 'unavailable', label: `Unavailable (${counts.unavailable})` },
          { id: 'all', label: `All (${counts.all})` },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setStatusFilter(tab.id)}
            className={cn(
              'shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors',
              statusFilter === tab.id
                ? 'bg-violet-500 text-white shadow-[0_0_16px_rgba(139,92,246,0.4)]'
                : 'border border-white/10 bg-[#15151E] text-slate-400'
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {!isOnline && (
        <div className="mb-4 flex items-center gap-2 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-200">
          <WifiOff className="h-4 w-4 shrink-0 text-amber-400" />
          <span>You’re offline — connect to the internet to send YES / NO replies.</span>
        </div>
      )}

      {loadError && (
        <div className="mb-4 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-xs text-rose-200">
          {loadError}
        </div>
      )}

      {loading ? (
        <div className="py-12 text-center text-xs text-slate-400">Loading enquiries...</div>
      ) : filtered.length === 0 ? (
        <div className="rounded-3xl border border-white/[0.08] bg-[#15151E] p-8 text-center">
          <Inbox className="mx-auto h-10 w-10 text-slate-600" />
          <p className="mt-3 font-display text-base font-bold text-white">No enquiries here</p>
          <p className="mt-1 text-xs text-slate-400">
            New customer photo requests for your shop will appear here with big YES / NO buttons.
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
                className="overflow-hidden rounded-3xl border border-white/[0.08] bg-[#15151E]"
              >
                {/* Large Product Photo */}
                <div className="relative flex aspect-[16/10] w-full items-center justify-center bg-[#0F0F16]">
                  {enq.productImage ? (
                    <img
                      src={enq.productImage}
                      alt={enq.productName}
                      className="h-full w-full object-contain p-4"
                    />
                  ) : (
                    <div className="flex flex-col items-center text-slate-600">
                      <ImageOff className="h-10 w-10" />
                      <span className="mt-1 text-[11px]">No product photo</span>
                    </div>
                  )}
                  <div className="absolute left-3 top-3">
                    <SellerStatusPill status={enq.status} />
                  </div>
                  <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-[#0B0B10]/80 px-2.5 py-1 text-[10px] font-semibold text-slate-300 backdrop-blur-md">
                    <Clock className="h-3 w-3" />
                    {formatRelativeTime(enq.minutesAgo)}
                  </span>
                </div>

                {/* Details */}
                <div className="p-4">
                  <h2 className="font-display text-lg font-extrabold text-white">
                    {enq.productName}
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-400">
                    {enq.category || 'General'} · Qty {enq.quantity}
                    {enq.quotedPrice != null
                      ? ` · Quote ${formatCurrency(enq.quotedPrice, enq.currency || 'INR')}`
                      : ''}
                  </p>

                  {enq.message && (
                    <p className="mt-2.5 rounded-xl bg-white/[0.05] px-3 py-2 text-xs text-slate-300">
                      “{enq.message}”
                    </p>
                  )}

                  {/* HUGE side-by-side YES / NO Buttons */}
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
                        className="w-full rounded-xl border border-white/10 bg-[#0B0B10] px-3.5 py-2.5 text-xs text-white placeholder:text-slate-500 focus:border-violet-400 focus:outline-none"
                      />
                      <div className="grid grid-cols-2 gap-3">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleRespond(enq, true)}
                          className="flex h-[58px] items-center justify-center gap-2 rounded-2xl bg-emerald-500 text-base font-extrabold text-slate-950 shadow-[0_6px_22px_rgba(16,185,129,0.35)] transition-transform active:scale-95 disabled:opacity-60"
                        >
                          {isBusy ? (
                            <Loader2 className="h-5 w-5 animate-spin" />
                          ) : (
                            <Check className="h-6 w-6" strokeWidth={3} />
                          )}
                          YES
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleRespond(enq, false)}
                          className="flex h-[58px] items-center justify-center gap-2 rounded-2xl bg-rose-500/90 text-base font-extrabold text-white shadow-[0_6px_22px_rgba(244,63,94,0.3)] transition-transform active:scale-95 disabled:opacity-60"
                        >
                          {isBusy ? (
                            <Loader2 className="h-5 w-5 animate-spin" />
                          ) : (
                            <X className="h-6 w-6" strokeWidth={3} />
                          )}
                          NO
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Unlocked Contact after YES */}
                  {isConfirmed && (
                    <div className="mt-3.5 border-t border-white/[0.08] pt-3">
                      {contact ? (
                        <div className="space-y-1 rounded-2xl border border-emerald-400/30 bg-emerald-500/10 p-3 text-xs text-emerald-200">
                          <p className="font-bold text-white">{contact.full_name || 'Customer'}</p>
                          {contact.phone && (
                            <p className="flex items-center gap-1.5">
                              <Phone className="h-3.5 w-3.5 text-emerald-400" />
                              {contact.phone}
                            </p>
                          )}
                          {contact.email && (
                            <p className="flex items-center gap-1.5">
                              <Mail className="h-3.5 w-3.5 text-emerald-400" />
                              {contact.email}
                            </p>
                          )}
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={revealingId === enq.id}
                          onClick={() => handleRevealContact(enq.id)}
                          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-violet-500/20 py-2.5 text-xs font-bold text-violet-200 ring-1 ring-inset ring-violet-400/30"
                        >
                          <Phone className="h-3.5 w-3.5" />
                          {revealingId === enq.id ? 'Loading...' : 'View Customer Contact'}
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
    </AppShell>
  );
}
