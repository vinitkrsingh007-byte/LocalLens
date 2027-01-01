import { motion, AnimatePresence } from 'motion/react';
import { Loader2, Check, Send } from 'lucide-react';
import { PRESS_TAP, TRANSITION_FAST, SPRING_POP } from '../../lib/motion';

/**
 * Reusable action button with smooth idle -> spinner -> tick transition.
 */
export default function SendActionButton({
  state = 'idle', // 'idle' | 'loading' | 'success'
  idleLabel = 'Send',
  loadingLabel = 'Sending...',
  successLabel = 'Sent',
  disabled = false,
  type = 'submit',
  onClick,
  className = '',
  icon: IdleIcon = Send,
}) {
  return (
    <motion.button
      type={type}
      disabled={disabled || state === 'loading'}
      whileTap={disabled || state === 'loading' ? undefined : PRESS_TAP}
      onClick={onClick}
      className={`flex h-12 w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-brand-600 px-4 text-sm font-semibold text-white transition-colors active:bg-brand-700 disabled:opacity-55 ${className}`}
    >
      <AnimatePresence mode="wait" initial={false}>
        {state === 'loading' ? (
          <motion.span
            key="loading"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={TRANSITION_FAST}
            className="inline-flex items-center gap-2"
          >
            <Loader2 size={18} className="animate-spin" />
            {loadingLabel}
          </motion.span>
        ) : state === 'success' ? (
          <motion.span
            key="success"
            initial={{ opacity: 0, scale: 0.7 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            transition={SPRING_POP}
            className="inline-flex items-center gap-2 text-limeaccent-300"
          >
            <Check size={18} strokeWidth={3} />
            {successLabel}
          </motion.span>
        ) : (
          <motion.span
            key="idle"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={TRANSITION_FAST}
            className="inline-flex items-center gap-2"
          >
            <IdleIcon size={16} />
            {idleLabel}
          </motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  );
}
