import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { useToast } from '../hooks/useToast';
import { cn } from '../utils/formatters';

export default function ToastViewport() {
  const { toasts, removeToast } = useToast();

  if (toasts.length === 0) return null;

  const toneMap = {
    success: { icon: CheckCircle2, style: 'border-emerald-200 bg-white text-slate-900', iconColor: 'text-emerald-600' },
    error: { icon: AlertCircle, style: 'border-rose-200 bg-white text-slate-900', iconColor: 'text-rose-600' },
    info: { icon: Info, style: 'border-brand-200 bg-white text-slate-900', iconColor: 'text-brand-600' },
    default: { icon: Info, style: 'border-slate-200 bg-white text-slate-900', iconColor: 'text-brand-600' },
  };

  return (
    <div
      className="pointer-events-none fixed bottom-5 right-5 z-50 flex w-full max-w-sm flex-col gap-2.5 px-4 sm:px-0"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const cfg = toneMap[toast.tone] || toneMap.default;
        const Icon = cfg.icon;
        return (
          <div
            key={toast.id}
            className={cn(
              'pointer-events-auto flex items-start gap-3 rounded-2xl border p-4 shadow-card-hover transition-all',
              cfg.style
            )}
          >
            <Icon className={cn('mt-0.5 h-5 w-5 shrink-0', cfg.iconColor)} />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-slate-900">{toast.title}</p>
              {toast.description && (
                <p className="mt-0.5 text-xs text-slate-500">{toast.description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => removeToast(toast.id)}
              className="rounded-lg p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
              aria-label="Dismiss notification"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
