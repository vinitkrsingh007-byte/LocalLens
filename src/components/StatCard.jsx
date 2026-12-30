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
    brand: 'bg-brand-50 text-brand-600 ring-1 ring-inset ring-brand-200/60',
    slate: 'bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-200/70',
    emerald: 'bg-emerald-50 text-emerald-600 ring-1 ring-inset ring-emerald-200/60',
    amber: 'bg-amber-50 text-amber-600 ring-1 ring-inset ring-amber-200/60',
  };

  const trendStyles = {
    positive: 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200/60',
    negative: 'bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200/60',
    neutral: 'bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-200/60',
  };

  return (
    <div
      className={cn(
        'card group p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300/80 hover:shadow-card-hover',
        className
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
          <p className="mt-2 font-display text-3xl font-extrabold tracking-tight text-slate-900">
            {value}
          </p>
        </div>
        {Icon && (
          <div
            className={cn(
              'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105',
              accentStyles[accent] || accentStyles.brand
            )}
          >
            <Icon className="h-5 w-5" strokeWidth={2} />
          </div>
        )}
      </div>
      {(trend || sublabel) && (
        <div className="mt-3.5 flex flex-wrap items-center gap-2 text-xs">
          {trend && (
            <span
              className={cn(
                'inline-flex items-center rounded-full px-2.5 py-0.5 font-semibold',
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
