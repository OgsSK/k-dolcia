import { Skeleton } from './skeleton'

export function PageLoading() {
  return (
    <div
      className="kd-late mx-auto w-full max-w-7xl px-4 py-8 lg:px-8"
      aria-busy="true"
      aria-live="polite"
      data-testid="page-loading"
    >
      <span className="sr-only">Chargement…</span>
      <Skeleton className="h-8 w-56" />
      <Skeleton className="mt-3 h-4 w-80 max-w-full" />
      <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div
            key={i}
            className="overflow-hidden rounded-xl border border-cream-300 bg-white"
          >
            <Skeleton className="aspect-square rounded-none" />
            <div className="space-y-2 p-3">
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-3 w-1/2" />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
