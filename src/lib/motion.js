import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';

/**
 * Shared animation tokens & safe haptic helpers for LocalLens App.
 * All transitions stay within 150–300 ms or soft springs using transform/opacity.
 */
export const PRESS_TAP = { scale: 0.96 };

export const SPRING_SOFT = {
  type: 'spring',
  stiffness: 380,
  damping: 32,
  mass: 0.8,
};

export const SPRING_POP = {
  type: 'spring',
  stiffness: 460,
  damping: 20,
};

export const TRANSITION_FAST = {
  duration: 0.18,
  ease: [0.22, 1, 0.36, 1],
};

export const TRANSITION_BASE = {
  duration: 0.25,
  ease: [0.22, 1, 0.36, 1],
};

export const STAGGER_CONTAINER = {
  hidden: {},
  show: {
    transition: {
      staggerChildren: 0.035,
      delayChildren: 0.04,
    },
  },
};

export const STAGGER_ITEM = {
  hidden: { opacity: 0, y: 10, scale: 0.95 },
  show: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: TRANSITION_FAST,
  },
};

export const SHAKE_NO = {
  x: [0, -6, 6, -4, 4, 0],
  transition: { duration: 0.28, ease: 'easeInOut' },
};

export const POP_YES = {
  scale: [0.92, 1.08, 1],
  transition: { duration: 0.26, ease: [0.22, 1, 0.36, 1] },
};

export const WAIT_PULSE = {
  opacity: [0.65, 1, 0.65],
  transition: { duration: 1.6, repeat: Infinity, ease: 'easeInOut' },
};

export async function triggerHaptic(kind = 'light') {
  try {
    if (kind === 'success') {
      await Haptics.notification({ type: NotificationType.Success });
    } else if (kind === 'warning') {
      await Haptics.notification({ type: NotificationType.Warning });
    } else if (kind === 'medium') {
      await Haptics.impact({ style: ImpactStyle.Medium });
    } else {
      await Haptics.impact({ style: ImpactStyle.Light });
    }
  } catch {
    // Web / unsupported devices fail silently
  }
}
