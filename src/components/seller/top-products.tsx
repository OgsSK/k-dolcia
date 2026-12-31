import Link from 'next/link'

export interface TopProduct {
  product_id: string
  product_name: string
  product_image_url: string | null
  quantity_sold: number
  revenue: number
}

interface TopProductsProps {
  products: TopProduct[]
}

export function TopProducts({ products }: TopProductsProps) {
  if (products.length === 0) {
    return (
      <div className="py-8 text-center text-sm text-ink-400">
        Aucune vente enregistrée pour le moment
      </div>
    )
  }

  const maxRevenue = Math.max(...products.map((p) => p.revenue), 1)

  return (
    <div className="space-y-3">
      {products.map((p, idx) => {
        const pct = (p.revenue / maxRevenue) * 100
        return (
          <div key={p.product_id} className="flex items-center gap-3">
            <span className="w-6 text-center text-sm font-semibold text-ink-400 tabular-nums shrink-0">
              {idx + 1}
            </span>
            <div className="w-10 h-10 rounded-lg bg-cream-200 overflow-hidden shrink-0">
              {p.product_image_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={p.product_image_url}
                  alt={p.product_name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-sm">
                  🍰
                </div>
              )}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-ink-900 truncate">
                {p.product_name}
              </p>
              <div className="flex items-center gap-2 mt-1">
                <div className="h-1.5 flex-1 rounded-full bg-cream-200 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-berry-500"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <span className="text-xs text-ink-500 tabular-nums shrink-0">
                  {p.quantity_sold} vendu{p.quantity_sold > 1 ? 's' : ''}
                </span>
              </div>
            </div>
            <span className="text-sm font-semibold text-ink-900 tabular-nums shrink-0">
              {p.revenue.toLocaleString('fr-FR')} F
            </span>
          </div>
        )
      })}
    </div>
  )
}