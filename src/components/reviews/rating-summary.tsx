import { Star } from 'lucide-react'

interface RatingSummaryProps {
  average: number
  total: number
  distribution?: { [key: number]: number } // {5: 10, 4: 3, ...}
}

export function RatingSummary({ average, total, distribution }: RatingSummaryProps) {
  return (
    <div className="flex items-start gap-6">
      <div className="text-center">
        <p className="font-serif text-4xl font-bold text-ink-900 tabular-nums">
          {average.toFixed(1)}
        </p>
        <div className="flex justify-center mt-1">
          <div className="inline-flex">
            {[1, 2, 3, 4, 5].map((n) => (
              <Star
                key={n}
                className={`h-4 w-4 ${
                  n <= Math.round(average)
                    ? 'fill-honey-400 text-honey-400'
                    : 'text-ink-300'
                }`}
              />
            ))}
          </div>
        </div>
        <p className="text-xs text-ink-500 mt-1 tabular-nums">
          {total} avis
        </p>
      </div>

      {distribution && total > 0 && (
        <div className="flex-1 space-y-1">
          {[5, 4, 3, 2, 1].map((n) => {
            const count = distribution[n] ?? 0
            const pct = total > 0 ? (count / total) * 100 : 0
            return (
              <div key={n} className="flex items-center gap-2 text-xs">
                <span className="w-3 text-ink-500 tabular-nums">{n}</span>
                <Star className="h-3 w-3 fill-honey-400 text-honey-400" />
                <div className="flex-1 h-1.5 bg-cream-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-honey-400"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <span className="w-6 text-right text-ink-400 tabular-nums">
                  {count}
                </span>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}