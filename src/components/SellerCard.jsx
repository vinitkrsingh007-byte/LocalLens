import { Link } from 'react-router-dom';
import { MapPin, Star, Clock, Phone, CheckCircle2, Send, Store } from 'lucide-react';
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

  // Never show unverified seller stock as confirmed without a real status
  const availabilityStatus = seller.availability || 'pending';

  return (
    <article
      onClick={onSelect ? () => onSelect(seller) : undefined}
      className={cn(
        'card-hover p-5 transition-all',
        onSelect && 'cursor-pointer',
        selected && 'border-brand-600 ring-2 ring-limeaccent-300/70',
        className
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-1 items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-600 ring-1 ring-inset ring-brand-200/70">
            <Store className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <StatusBadge status={seller.type} showDot={false} />
              <StatusBadge status={availabilityStatus} />
              {seller.verified && (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand-700">
                  <CheckCircle2 className="h-3.5 w-3.5 text-brand-600" />
                  Verified
                </span>
              )}
            </div>

            <Link
              to={`/shop/${seller.id}`}
              onClick={(e) => e.stopPropagation()}
              className="mt-2 block truncate font-display text-base font-bold text-charcoal hover:text-brand-600"
            >
              {seller.name}
            </Link>
            <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-brand-600" />
              <span className="truncate">
                {seller.address || seller.city || 'Address pending'}
              </span>
            </p>
          </div>
        </div>

        <div className="text-right">
          {hasDistance ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-brand-600 px-2.5 py-1 text-xs font-bold text-limeaccent-300">
              {formatDistance(seller.distanceKm)}
            </span>
          ) : seller.city ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2.5 py-1 text-xs font-bold text-brand-700">
              {seller.city}
            </span>
          ) : null}
          {seller.estimatedPrice != null && (
            <p className="mt-1.5 font-display text-sm font-extrabold text-charcoal">
              {formatCurrency(seller.estimatedPrice)}
              {seller.type === 'wholesaler' && (
                <span className="ml-1 text-[10px] font-medium text-muted">/unit</span>
              )}
            </p>
          )}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-[#252B29]/10 pt-3.5 text-xs text-muted">
        {seller.category && (
          <span className="font-medium text-charcoal/80">{seller.category}</span>
        )}
        {rating > 0 ? (
          <span className="inline-flex items-center gap-1 font-semibold text-charcoal">
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
            {rating.toFixed(1)}
            <span className="font-normal text-muted">({seller.reviewCount || 0})</span>
          </span>
        ) : (
          <span className="text-xs text-muted">New listing</span>
        )}
        <span className="inline-flex items-center gap-1">
          <Clock className="h-3.5 w-3.5 text-muted" />
          {seller.openHours || 'Hours not set'}
        </span>
        {seller.minOrder && (
          <span className="rounded-full bg-ivory px-2.5 py-0.5 text-[11px] font-semibold text-charcoal">
            MOQ: {seller.minOrder}
          </span>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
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
                ? 'inline-flex items-center justify-center gap-1.5 rounded-full bg-limeaccent-100 px-4 py-2 text-xs font-bold text-brand-800 ring-1 ring-inset ring-limeaccent-300'
                : 'btn-primary px-4 py-2 text-xs'
            )}
          >
            {enquirySent ? (
              <>
                <CheckCircle2 className="h-3.5 w-3.5" />
                Enquiry Sent
              </>
            ) : (
              <>
                <Send className="h-3.5 w-3.5" />
                {submitting ? 'Sending...' : 'Request Quote'}
              </>
            )}
          </button>
        )}
        <Link
          to={`/shop/${seller.id}`}
          onClick={(e) => e.stopPropagation()}
          className="btn-secondary px-4 py-2 text-xs"
        >
          View Shop
        </Link>
        {onCall && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onCall(seller);
            }}
            className="btn-soft px-3.5 py-2 text-xs"
            aria-label="Contact shop"
          >
            <Phone className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </article>
  );
}
