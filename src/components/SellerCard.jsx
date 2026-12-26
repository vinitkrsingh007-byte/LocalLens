import { MapPin, Star, Clock, Phone, CheckCircle2, Send } from 'lucide-react';
import StatusBadge from './StatusBadge';
import { formatCurrency, formatDistance, cn } from '../utils/formatters';

export default function SellerCard({
  seller,
  selected = false,
  enquirySent = false,
  submitting = false,
  onSelect,
  onEnquire,
  onCall,
  className = '',
}) {
  if (!seller) return null;

  const hasDistance = typeof seller.distanceKm === 'number' && !Number.isNaN(seller.distanceKm);
  const rating = typeof seller.rating === 'number' ? seller.rating : 0;

  return (
    <div
      onClick={onSelect ? () => onSelect(seller) : undefined}
      className={cn(
        'card-hover p-5 transition-all',
        onSelect && 'cursor-pointer',
        selected && 'border-brand-400 ring-2 ring-brand-500/20',
        className
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={seller.type} showDot={false} />
            <StatusBadge status={seller.availability || 'active'} />
            {seller.verified && (
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                Verified
              </span>
            )}
          </div>

          <h3 className="mt-2.5 text-base font-bold text-slate-900">{seller.name}</h3>
          <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-brand-500" />
            <span className="truncate">{seller.address || seller.city || 'Location pending'}</span>
          </p>
        </div>

        <div className="text-right">
          {hasDistance ? (
            <span className="inline-flex items-center gap-1 rounded-lg bg-brand-50 px-2.5 py-1 text-xs font-bold text-brand-700">
              {formatDistance(seller.distanceKm)}
            </span>
          ) : seller.city ? (
            <span className="inline-flex items-center gap-1 rounded-lg bg-brand-50 px-2.5 py-1 text-xs font-bold text-brand-700">
              {seller.city}
            </span>
          ) : null}
          {seller.estimatedPrice && (
            <p className="mt-1.5 text-sm font-bold text-slate-900">
              {formatCurrency(seller.estimatedPrice)}
              {seller.type === 'wholesaler' && (
                <span className="ml-1 text-[10px] font-medium text-slate-400">/unit</span>
              )}
            </p>
          )}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-slate-100 pt-3.5 text-xs text-slate-500">
        {rating > 0 ? (
          <span className="inline-flex items-center gap-1 font-medium text-slate-700">
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
            {rating.toFixed(1)}
            <span className="font-normal text-slate-400">({seller.reviewCount || 0})</span>
          </span>
        ) : (
          <span className="text-xs text-slate-400">New shop</span>
        )}
        <span className="inline-flex items-center gap-1">
          <Clock className="h-3.5 w-3.5 text-slate-400" />
          {seller.openHours || 'Hours not set'}
        </span>
        {seller.minOrder && (
          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
            MOQ: {seller.minOrder} units
          </span>
        )}
      </div>

      {(onEnquire || onCall) && (
        <div className="mt-4 flex flex-wrap items-center gap-2.5">
          {onEnquire && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onEnquire(seller);
              }}
              disabled={enquirySent || submitting || seller.availability === 'out_of_stock'}
              className={cn(
                'flex-1 sm:flex-none',
                enquirySent
                  ? 'inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200'
                  : 'btn-primary px-4 py-2'
              )}
            >
              {enquirySent ? (
                <>
                  <CheckCircle2 className="h-4 w-4" />
                  Enquiry Sent
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  {submitting
                    ? 'Sending...'
                    : seller.availability === 'out_of_stock'
                      ? 'Out of Stock'
                      : 'Ask Availability'}
                </>
              )}
            </button>
          )}
          {onCall && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onCall(seller);
              }}
              className="btn-secondary px-4 py-2"
            >
              <Phone className="h-4 w-4" />
              Contact
            </button>
          )}
        </div>
      )}
    </div>
  );
}
