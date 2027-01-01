import { useRef, useState } from 'react';
import { Store, ImageOff } from 'lucide-react';

/**
 * Reusable swipeable photo gallery for Shop Detail & Product Detail screens.
 * Strictly displays ONLY seller-uploaded images; shows a clear placeholder otherwise.
 */
export default function SwipePhotoGallery({
  images = [],
  alt = 'Photo',
  placeholderLabel = 'No photos uploaded by seller yet',
  placeholderIcon = 'shop',
  className = '',
  aspectClass = 'aspect-[16/10]',
}) {
  const scrollRef = useRef(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const validImages = images.filter(
    (src) => typeof src === 'string' && /^(https?:\/\/|data:image\/|blob:)/i.test(src.trim())
  );

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el || !el.clientWidth) return;
    setActiveIndex(Math.round(el.scrollLeft / el.clientWidth));
  };

  if (validImages.length === 0) {
    const Icon = placeholderIcon === 'product' ? ImageOff : Store;
    return (
      <div
        className={`flex flex-col items-center justify-center bg-ivory text-center ${aspectClass} ${className}`}
      >
        <span className="grid size-14 place-items-center rounded-2xl bg-white text-brand-600 shadow-sm">
          <Icon size={26} strokeWidth={1.6} />
        </span>
        <p className="mt-2.5 max-w-[220px] text-xs font-medium text-muted">{placeholderLabel}</p>
      </div>
    );
  }

  return (
    <div className={`relative w-full overflow-hidden bg-ivory ${className}`}>
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="no-scrollbar flex w-full snap-x snap-mandatory overflow-x-auto"
      >
        {validImages.map((src, idx) => (
          <div key={`${src}-${idx}`} className={`w-full shrink-0 snap-center ${aspectClass}`}>
            <img
              src={src}
              alt={`${alt} ${idx + 1}`}
              loading="lazy"
              className="h-full w-full object-cover"
            />
          </div>
        ))}
      </div>

      {validImages.length > 1 && (
        <>
          <span className="absolute right-3 top-3 rounded-full bg-charcoal/70 px-2.5 py-0.5 text-[11px] font-semibold text-white">
            {activeIndex + 1} / {validImages.length}
          </span>
          <div className="absolute inset-x-0 bottom-3 flex justify-center gap-1.5">
            {validImages.map((_, i) => (
              <span
                key={i}
                className={`h-1.5 rounded-full transition-all ${
                  i === activeIndex ? 'w-4 bg-white' : 'w-1.5 bg-white/60'
                }`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
