import { Search } from 'lucide-react';
import { cn } from '../utils/formatters';

export default function EmptyState({
  icon: Icon = Search,
  title = 'Nothing found',
  description = 'Try adjusting your filters or search criteria.',
  actionLabel,
  onAction,
  secondaryLabel,
  onSecondaryAction,
  className = '',
}) {
  return (
    <div
      className={cn(
        'card flex flex-col items-center justify-center px-6 py-14 text-center',
        className
      )}
    >
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
        <Icon className="h-7 w-7" strokeWidth={1.8} />
      </div>
      <h3 className="mt-4 text-base font-semibold text-slate-900">{title}</h3>
      {description && <p className="mt-1.5 max-w-sm text-sm text-slate-500">{description}</p>}
      {(actionLabel || secondaryLabel) && (
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          {actionLabel && onAction && (
            <button type="button" onClick={onAction} className="btn-primary">
              {actionLabel}
            </button>
          )}
          {secondaryLabel && onSecondaryAction && (
            <button type="button" onClick={onSecondaryAction} className="btn-secondary">
              {secondaryLabel}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
