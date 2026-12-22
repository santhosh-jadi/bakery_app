export function ProductCardSkeleton() {
  return (
    <div className="card overflow-hidden animate-pulse">
      <div className="aspect-[4/3] w-full bg-cream-deep" />
      <div className="p-4 space-y-3">
        <div className="h-4 w-20 rounded-full bg-cream-deep" />
        <div className="h-5 w-3/4 rounded bg-cream-deep" />
        <div className="h-3.5 w-full rounded bg-cream-deep" />
        <div className="flex items-center justify-between pt-2">
          <div className="h-6 w-16 rounded bg-cream-deep" />
          <div className="h-8 w-16 rounded-xl bg-cream-deep" />
        </div>
      </div>
    </div>
  );
}

export default function LoadingSkeleton({ count = 4 }) {
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {Array.from({ length: count }).map((_, i) => (
        <ProductCardSkeleton key={i} />
      ))}
    </div>
  );
}
