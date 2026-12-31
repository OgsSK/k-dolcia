interface DataPoint {
  date: string // YYYY-MM-DD
  value: number
}

interface SalesChartProps {
  data: DataPoint[]
  height?: number
}

export function SalesChart({ data, height = 140 }: SalesChartProps) {
  const max = Math.max(...data.map((d) => d.value), 1)
  const hasSales = data.some((d) => d.value > 0)

  return (
    <div className="w-full">
      {!hasSales ? (
        <div
          className="flex items-center justify-center text-sm text-ink-400 bg-cream-100 rounded-lg"
          style={{ height }}
        >
          Aucune vente sur les 30 derniers jours
        </div>
      ) : (
        <>
          <div className="flex items-end gap-0.5" style={{ height }}>
            {data.map((d) => {
              const pct = (d.value / max) * 100
              const dateLabel = new Date(d.date).toLocaleDateString('fr-FR', {
                day: 'numeric',
                month: 'short',
              })
              return (
                <div
                  key={d.date}
                  className="flex-1 flex flex-col justify-end group relative h-full"
                >
                  <div
                    className="w-full rounded-t bg-berry-500 hover:bg-berry-600 transition-colors cursor-pointer"
                    style={{
                      height: `${pct}%`,
                      minHeight: d.value > 0 ? '3px' : '0',
                    }}
                  />
                  <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 hidden group-hover:block bg-ink-900 text-white text-xs rounded-md px-2 py-1 whitespace-nowrap z-10 shadow-lg">
                    {dateLabel} · {d.value.toLocaleString('fr-FR')} F
                  </div>
                </div>
              )
            })}
          </div>
          <div className="flex justify-between text-xs text-ink-400 mt-2">
            <span>
              {new Date(data[0]?.date).toLocaleDateString('fr-FR', {
                day: 'numeric',
                month: 'short',
              })}
            </span>
            <span>Aujourd&apos;hui</span>
          </div>
        </>
      )}
    </div>
  )
}