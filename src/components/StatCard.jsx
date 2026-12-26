import { cn } from '../utils/formatters';

export default function StatCard({
  label,
  value,
  sublabel,
  trend,
  trendTone = 'positive',
  icon: Icon,
  accent = 'brand',
  className = '',
}) {
  const accentStyles = {
    brand: 'bg-brand-50 text-brand-600',
    slate: 'bg-slate-100 text-slate-700',
    emerald: 'bg-emerald-50 text-emerald-600',
    amber: 'bg-amber-50 text-amber-600',
  };

  const trendStyles = {
    positive: 'bg-emerald-50 text-emerald-700',
    negative: 'bg-rose-50 text-rose-700',
    neutral: 'bg-slate-100 text-slate-600',
  };

  return (
    <div className={cn('card p-5 transition-shadow duration-150 hover:shadow-soft', className)}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-500">{label}</p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            {value}
          </p>
        </div>
        {Icon && (
          <div
            className={cn(
              'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl',
              accentStyles[accent] || accentStyles.brand
            )}
          >
            <Icon className="h-5 w-5" strokeWidth={2} />
          </div>
        )}
      </div>
      {(trend || sublabel) && (
        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
          {trend && (
            <span
              className={cn(
                'inline-flex items-center rounded-full px-2 py-0.5 font-semibold',
                trendStyles[trendTone] || trendStyles.neutral
              )}
            >
              {trend}
            </span>
          )}
          {sublabel && <span className="text-slate-500">{sublabel}</span>}
        </div>
      )}
    </div>
  );
}
