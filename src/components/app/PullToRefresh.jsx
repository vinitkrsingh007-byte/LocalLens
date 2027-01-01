import { useRef, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { triggerHaptic } from '../../lib/motion';

const THRESHOLD = 62;

/**
 * Touch pull-to-refresh wrapper using transform only (smooth 60fps on Android).
 */
export default function PullToRefresh({ onRefresh, disabled = false, children }) {
  const startYRef = useRef(0);
  const pullingRef = useRef(false);
  const [pullDist, setPullDist] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  const handleTouchStart = (e) => {
    if (disabled || refreshing) return;
    if (window.scrollY <= 4) {
      startYRef.current = e.touches[0].clientY;
      pullingRef.current = true;
    }
  };

  const handleTouchMove = (e) => {
    if (!pullingRef.current || disabled || refreshing) return;
    const delta = e.touches[0].clientY - startYRef.current;
    if (delta > 0 && window.scrollY <= 4) {
      setPullDist(Math.min(84, delta * 0.52));
    } else {
      pullingRef.current = false;
      setPullDist(0);
    }
  };

  const handleTouchEnd = async () => {
    if (!pullingRef.current) return;
    pullingRef.current = false;
    if (pullDist >= THRESHOLD && onRefresh) {
      setRefreshing(true);
      setPullDist(THRESHOLD);
      triggerHaptic('light');
      try {
        await onRefresh();
      } finally {
        setRefreshing(false);
        setPullDist(0);
      }
    } else {
      setPullDist(0);
    }
  };

  return (
    <div
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      className="relative"
    >
      {(pullDist > 6 || refreshing) && (
        <div
          className="pointer-events-none flex items-center justify-center overflow-hidden bg-brand-600 text-limeaccent-300 transition-all"
          style={{ height: `${pullDist}px` }}
          aria-live="polite"
        >
          <RefreshCw
            size={18}
            className={refreshing ? 'animate-spin' : ''}
            style={{
              transform: refreshing ? undefined : `rotate(${pullDist * 3.5}deg)`,
            }}
          />
        </div>
      )}
      {children}
    </div>
  );
}
