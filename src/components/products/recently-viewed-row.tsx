'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { History } from 'lucide-react'
import { readRecent, type RecentProduct } from '@/lib/recently-viewed'

export function RecentlyViewedRow() {
  const [items, setItems] = useState<RecentProduct[]>([])

  useEffect(() => {
    setItems(readRecent())
  }, [])

  if (items.length === 0) return null

  return (
    <section
      className="mx-auto max-w-7xl px-4 pt-10 lg:px-8"
      data-testid="home-recently-viewed"
    >
      <div className="flex items-end justify-between gap-4">
        <div>
          <h2 className="flex items-center gap-2 text-2xl font-semibold text-ink-900">
            <History className="h-5 w-5 text-berry-600" />
            Vus récemment
          </h2>
          <p className="mt-1 text-sm text-ink-500">
            Reprenez là où vous vous étiez arrêté
          </p>
        </div>
      </div>
      <ul className="mt-5 flex gap-3 overflow-x-auto pb-2 -mx-4 px-4 sm:mx-0 sm:px-0">
        {items.map((p) => (
          <li key={p.slug} className="w-36 shrink-0 sm:w-40">
            <Link
              href={`/produits/${p.slug}`}
              data-testid={`home-recent-item-${p.slug}`}
              className="group block overflow-hidden rounded-xl border border-cream-300 bg-white transition-transform active:scale-[0.98]"
            >
              <div className="aspect-square overflow-hidden bg-cream-100">
                {p.thumb && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={p.thumb}
                    alt={p.name}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                )}
              </div>
              <div className="p-2.5">
                <p className="line-clamp-1 text-sm font-medium text-ink-900">
                  {p.name}
                </p>
                <p className="mt-0.5 text-sm font-bold tabular-nums text-ink-900">
                  {p.price.toLocaleString('fr-FR')} F
                </p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
