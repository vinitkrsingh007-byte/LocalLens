import { cn } from '../utils/formatters';

const STATUS_MAP = {
  in_stock: {
    label: 'In Stock',
    dot: 'bg-emerald-500',
    classes: 'bg-emerald-50 text-emerald-700 ring-emerald-200/80',
  },
  low_stock: {
    label: 'Low Stock',
    dot: 'bg-amber-500',
    classes: 'bg-amber-50 text-amber-700 ring-amber-200/80',
  },
  out_of_stock: {
    label: 'Out of Stock',
    dot: 'bg-rose-500',
    classes: 'bg-rose-50 text-rose-700 ring-rose-200/80',
  },
  pending: {
    label: 'Awaiting Reply',
    dot: 'bg-amber-500',
    classes: 'bg-amber-50 text-amber-700 ring-amber-200/80',
  },
  confirmed: {
    label: 'Available (YES)',
    dot: 'bg-emerald-500',
    classes: 'bg-emerald-50 text-emerald-700 ring-emerald-200/80',
  },
  unavailable: {
    label: 'Unavailable (NO)',
    dot: 'bg-rose-500',
    classes: 'bg-rose-50 text-rose-700 ring-rose-200/80',
  },
  retailer: {
    label: 'Retailer',
    dot: 'bg-brand-500',
    classes: 'bg-brand-50 text-brand-700 ring-brand-200/80',
  },
  wholesaler: {
    label: 'Wholesaler',
    dot: 'bg-slate-700',
    classes: 'bg-slate-100 text-slate-800 ring-slate-200/90',
  },
  verified: {
    label: 'Verified',
    dot: 'bg-emerald-500',
    classes: 'bg-emerald-50 text-emerald-700 ring-emerald-200/80',
  },
  active: {
    label: 'Active',
    dot: 'bg-emerald-500',
    classes: 'bg-emerald-50 text-emerald-700 ring-emerald-200/80',
  },
  review: {
    label: 'Pending Review',
    dot: 'bg-amber-500',
    classes: 'bg-amber-50 text-amber-700 ring-amber-200/80',
  },
  suspended: {
    label: 'Paused',
    dot: 'bg-slate-400',
    classes: 'bg-slate-100 text-slate-600 ring-slate-200/90',
  },
  sample: {
    label: 'Sample Data',
    dot: 'bg-brand-500',
    classes: 'bg-brand-50 text-brand-700 ring-brand-200/70',
  },
};

export default function StatusBadge({ status = 'pending', label, showDot = true, className = '' }) {
  const cfg = STATUS_MAP[status] || {
    label: status,
    dot: 'bg-slate-400',
    classes: 'bg-slate-100 text-slate-700 ring-slate-200',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset whitespace-nowrap',
        cfg.classes,
        className
      )}
    >
      {showDot && <span className={cn('h-1.5 w-1.5 rounded-full', cfg.dot)} />}
      {label || cfg.label}
    </span>
  );
}
