import { ArrowRight } from 'lucide-react';
import { formatCurrency, cn } from '../utils/formatters';

export default function ProductCard({
  product,
  actionLabel = 'Find Nearby Sellers',
  onAction,
  compact = false,
  className = '',
}) {
  if (!product) return null;

  return (
    <div className={cn('card-hover flex h-full flex-col overflow-hidden', className)}>
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#F4F5F7]">
        <img
          src={product.image}
          alt={product.name}
          className="h-full w-full object-contain p-3 transition-transform duration-300 hover:scale-[1.03]"
        />
        {product.category && (
          <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-slate-700 shadow-sm ring-1 ring-slate-200/70">
            {product.category}
          </span>
        )}
        {product.matchScore && (
          <span className="absolute right-3 top-3 rounded-full bg-brand-600 px-2.5 py-1 text-[11px] font-semibold text-white shadow-sm">
            {product.matchScore}% match
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            {product.brand && (
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                {product.brand}
              </p>
            )}
            <h3 className="mt-0.5 truncate text-sm font-semibold text-slate-900">
              {product.name}
            </h3>
          </div>
          {product.priceRange && !compact && (
            <span className="shrink-0 text-sm font-bold text-slate-900">
              {formatCurrency(product.priceRange.min)}
            </span>
          )}
        </div>

        {!compact && product.description && (
          <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-500">
            {product.description}
          </p>
        )}

        <div className="mt-auto pt-4">
          <div className="flex items-center justify-between border-t border-slate-100 pt-3">
            <span className="text-xs text-slate-500">
              {product.nearbyCount
                ? `${product.nearbyCount} nearby shops`
                : product.priceRange
                  ? `From ${formatCurrency(product.priceRange.min)}`
                  : 'Local match'}
            </span>
            {onAction && (
              <button
                type="button"
                onClick={() => onAction(product)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 transition-colors hover:text-brand-700"
              >
                {actionLabel}
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
