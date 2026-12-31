import { useEffect, useRef, useState } from 'react';
import { cn } from '../utils/formatters';

/**
 * Lightweight IntersectionObserver scroll-reveal wrapper (zero extra packages).
 */
export default function ScrollReveal({ children, delayMs = 0, className = '' }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={delayMs ? { transitionDelay: `${delayMs}ms` } : undefined}
      className={cn('ll-reveal', visible && 'll-reveal-visible', className)}
    >
      {children}
    </div>
  );
}
