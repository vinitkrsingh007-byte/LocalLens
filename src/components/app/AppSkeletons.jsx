export function BannerSkeleton() {
  return <div className="app-shimmer h-36 w-full rounded-2xl border border-gray-200" />;
}

export function ShopCarouselSkeleton() {
  return (
    <div className="flex gap-3 overflow-hidden">
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          className="app-shimmer h-36 w-52 shrink-0 rounded-2xl border border-gray-200"
        />
      ))}
    </div>
  );
}

export function ProductGridSkeleton({ count = 4 }) {
  return (
    <div className="grid grid-cols-2 gap-3" aria-busy="true" aria-label="Loading products">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="overflow-hidden rounded-2xl border border-gray-200 bg-white"
        >
          <div className="app-shimmer aspect-square w-full" />
          <div className="space-y-2 p-3">
            <div className="app-shimmer h-3 w-3/4 rounded-full" />
            <div className="app-shimmer h-2.5 w-1/2 rounded-full" />
            <div className="app-shimmer h-9 w-full rounded-xl" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function EnquiryListSkeleton({ count = 3 }) {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Loading enquiries">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="space-y-3 rounded-2xl border border-gray-200 bg-white p-4"
        >
          <div className="flex justify-between gap-2">
            <div className="app-shimmer h-4 w-2/3 rounded-full" />
            <div className="app-shimmer h-5 w-20 rounded-full" />
          </div>
          <div className="app-shimmer h-3 w-1/2 rounded-full" />
          <div className="app-shimmer h-10 w-full rounded-xl" />
        </div>
      ))}
    </div>
  );
}
