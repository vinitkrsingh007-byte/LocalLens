import { useState } from 'react';
import {
  Check,
  X,
  Clock,
  User,
  Package,
  MessageSquare,
  Phone,
  Mail,
  Loader2,
  ImageOff,
} from 'lucide-react';
import StatusBadge from './StatusBadge';
import { formatRelativeTime, formatCurrency, cn } from '../utils/formatters';

export default function EnquiryCard({
  enquiry,
  onRespond,
  onRevealContact,
  contactInfo = null,
  revealingContact = false,
  responding = false,
  showImage = true,
  className = '',
}) {
  const [note, setNote] = useState(enquiry.sellerNote || '');
  const [quotedPrice, setQuotedPrice] = useState(
    enquiry.quotedPrice != null ? String(enquiry.quotedPrice) : ''
  );
  const [showNoteInput, setShowNoteInput] = useState(false);

  if (!enquiry) return null;

  const isPending = enquiry.status === 'pending';
  const isConfirmed = enquiry.status === 'confirmed';

  const handleAction = (decision) => {
    if (onRespond) {
      onRespond(enquiry.id, decision, note.trim(), quotedPrice);
    }
    setShowNoteInput(false);
  };

  return (
    <div className={cn('card p-5 transition-shadow duration-150 hover:shadow-soft', className)}>
      <div className="flex flex-col gap-4 sm:flex-row">
        {showImage && (
          <div className="flex h-24 w-full shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#F4F5F7] sm:h-24 sm:w-24">
            {enquiry.productImage ? (
              <img
                src={enquiry.productImage}
                alt={enquiry.productName}
                className="h-full w-full object-contain p-2"
              />
            ) : (
              <ImageOff className="h-6 w-6 text-slate-300" />
            )}
          </div>
        )}

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-slate-400">
                  {enquiry.shortId || enquiry.id}
                </span>
                <StatusBadge status={enquiry.status} />
                {enquiry.quotedPrice != null && (
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-800">
                    Quote: {formatCurrency(enquiry.quotedPrice, enquiry.currency || 'INR')}
                  </span>
                )}
              </div>
              <h3 className="mt-1.5 text-base font-bold text-slate-900">
                {enquiry.productName}
              </h3>
              <p className="text-xs text-slate-500">
                {enquiry.category}
                {enquiry.sku && enquiry.sku !== '—' ? ` · SKU ${enquiry.sku}` : ''}
                {enquiry.shopName ? ` · ${enquiry.shopName}` : ''}
              </p>
            </div>
            <span className="inline-flex items-center gap-1 text-xs text-slate-400">
              <Clock className="h-3.5 w-3.5" />
              {formatRelativeTime(enquiry.minutesAgo)}
            </span>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <User className="h-3.5 w-3.5 text-slate-400" />
              <strong className="font-semibold text-slate-800">
                {contactInfo?.full_name || enquiry.customerName || 'Customer'}
              </strong>
              <span className="text-slate-400">({enquiry.distanceLabel})</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Package className="h-3.5 w-3.5 text-slate-400" />
              Qty: <strong className="font-semibold text-slate-800">{enquiry.quantity}</strong>
            </span>
          </div>

          {enquiry.message && (
            <p className="mt-3 rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs leading-relaxed text-slate-600">
              “{enquiry.message}”
            </p>
          )}

          {!isPending && enquiry.sellerNote && (
            <p className="mt-2.5 flex items-start gap-2 text-xs text-slate-500">
              <MessageSquare className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-500" />
              <span>
                <span className="font-semibold text-slate-700">Reply note:</span>{' '}
                {enquiry.sellerNote}
              </span>
            </p>
          )}

          {/* Post-YES customer contact (only unlocked by SECURITY DEFINER RPC) */}
          {isConfirmed && onRevealContact && (
            <div className="mt-3.5 border-t border-slate-100 pt-3">
              {contactInfo ? (
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-emerald-200/80 bg-emerald-50/70 px-3.5 py-2.5 text-xs text-emerald-900">
                  <span className="font-semibold">{contactInfo.full_name || 'Customer'}</span>
                  {contactInfo.phone && (
                    <span className="inline-flex items-center gap-1">
                      <Phone className="h-3.5 w-3.5 text-emerald-600" />
                      {contactInfo.phone}
                    </span>
                  )}
                  {contactInfo.email && (
                    <span className="inline-flex items-center gap-1">
                      <Mail className="h-3.5 w-3.5 text-emerald-600" />
                      {contactInfo.email}
                    </span>
                  )}
                </div>
              ) : (
                <button
                  type="button"
                  disabled={revealingContact}
                  onClick={() => onRevealContact(enquiry.id)}
                  className="btn-soft px-3.5 py-1.5 text-xs"
                >
                  {revealingContact ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Phone className="h-3.5 w-3.5" />
                  )}
                  View Customer Contact
                </button>
              )}
            </div>
          )}

          {isPending && onRespond && (
            <div className="mt-4 space-y-3 border-t border-slate-100 pt-3.5">
              {showNoteInput && (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={quotedPrice}
                    onChange={(e) => setQuotedPrice(e.target.value)}
                    placeholder="Price quote (₹)"
                    className="input-field py-2 text-xs"
                  />
                  <input
                    type="text"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Optional note (e.g., Pickup until 8 PM)"
                    className="input-field py-2 text-xs sm:col-span-2"
                  />
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  disabled={responding}
                  onClick={() => handleAction('confirmed')}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-emerald-700 disabled:opacity-60"
                >
                  {responding ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Check className="h-4 w-4" />
                  )}
                  YES, Available
                </button>
                <button
                  type="button"
                  disabled={responding}
                  onClick={() => handleAction('unavailable')}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-sm font-semibold text-rose-700 transition-colors hover:bg-rose-100 disabled:opacity-60"
                >
                  <X className="h-4 w-4" />
                  NO, Out of Stock
                </button>
                <button
                  type="button"
                  onClick={() => setShowNoteInput((prev) => !prev)}
                  className="ml-auto text-xs font-medium text-slate-500 underline-offset-4 hover:text-slate-900 hover:underline"
                >
                  {showNoteInput ? 'Hide quote/note' : '+ Add price quote / note'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
