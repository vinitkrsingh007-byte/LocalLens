import { Link } from 'react-router-dom';
import { MapPin } from 'lucide-react';
import { cn } from '../utils/formatters';

export default function BrandLogo({ to = '/', size = 'md', showTagline = false, className = '' }) {
  const sizes = {
    sm: { box: 'h-8 w-8 rounded-lg', icon: 'h-4 w-4', text: 'text-base' },
    md: { box: 'h-9 w-9 rounded-xl', icon: 'h-5 w-5', text: 'text-lg' },
    lg: { box: 'h-11 w-11 rounded-xl', icon: 'h-6 w-6', text: 'text-xl' },
  };
  const s = sizes[size] || sizes.md;

  const content = (
    <span className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <span
        className={cn(
          'relative inline-flex items-center justify-center bg-brand-600 text-white shadow-sm ring-4 ring-brand-50',
          s.box
        )}
      >
        <MapPin className={s.icon} strokeWidth={2.4} />
      </span>
      <span className="flex flex-col leading-none">
        <span className={cn('font-bold tracking-tight text-slate-900', s.text)}>
          Local<span className="text-brand-600">Lens</span>
        </span>
        {showTagline && (
          <span className="mt-1 text-[11px] font-medium text-slate-500">
            Local Product Discovery
          </span>
        )}
      </span>
    </span>
  );

  if (!to) return content;
  return (
    <Link to={to} className="inline-flex items-center focus:outline-none">
      {content}
    </Link>
  );
}
