import { Loader2, CheckCircle2 } from 'lucide-react';
import { cn } from '../utils/formatters';

export default function LoadingState({
  title = 'Loading...',
  description = 'Please wait a moment while we prepare your view.',
  steps = [],
  activeStep = 0,
  className = '',
}) {
  return (
    <div
      className={cn(
        'card flex flex-col items-center justify-center px-6 py-12 text-center',
        className
      )}
      role="status"
      aria-live="polite"
    >
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-600 ring-8 ring-brand-50/50">
        <Loader2 className="h-7 w-7 animate-spin" strokeWidth={2.2} />
      </div>
      <h3 className="mt-5 text-base font-semibold text-slate-900">{title}</h3>
      {description && <p className="mt-1.5 max-w-md text-sm text-slate-500">{description}</p>}

      {steps.length > 0 && (
        <div className="mt-6 w-full max-w-sm space-y-2.5 text-left">
          {steps.map((step, index) => {
            const done = index < activeStep;
            const current = index === activeStep;
            return (
              <div
                key={step}
                className={cn(
                  'flex items-center gap-3 rounded-xl border px-3.5 py-2.5 text-sm transition-colors',
                  done
                    ? 'border-emerald-200/80 bg-emerald-50/60 text-emerald-800'
                    : current
                      ? 'border-brand-200 bg-brand-50/70 text-brand-800 font-medium'
                      : 'border-slate-200/70 bg-slate-50/50 text-slate-400'
                )}
              >
                {done ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                ) : current ? (
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin text-brand-600" />
                ) : (
                  <span className="h-4 w-4 shrink-0 rounded-full border-2 border-slate-300" />
                )}
                <span>{step}</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
