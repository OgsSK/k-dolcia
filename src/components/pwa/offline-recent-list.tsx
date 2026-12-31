'use client'

import { useEffect, useState } from 'react'
import { readRecent, type RecentProduct } from '@/lib/recently-viewed'

export function OfflineRecentList() {
  const [items, setItems] = useState<RecentProduct[]>([])

  useEffect(() => {
    setItems(readRecent())
  }, [])

  if (items.length === 0) return null

  return (
    <section className="mt-10 w-full text-left" data-testid="offline-recent-list">
      <h2 className="font-serif text-lg font-semibold text-ink-900">
        Vos douceurs vues récemment
      </h2>
      <p className="text-xs text-ink-500 mt-1">
        Disponibles même sans connexion
      </p>
      <ul className="mt-4 grid grid-cols-2 gap-3">
        {items.map((p) => (
          <li key={p.slug}>
            <a
              href={`/produits/${p.slug}`}
              className="block overflow-hidden rounded-xl border border-cream-300 bg-white active:scale-[0.98] transition-transform"
              data-testid={`offline-recent-item-${p.slug}`}
            >
              <div className="aspect-square bg-cream-100">
                {p.thumb && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={p.thumb}
                    alt={p.name}
                    className="h-full w-full object-cover"
                    loading="lazy"
                  />
                )}
              </div>
              <div className="p-2.5">
                <p className="text-sm font-medium text-ink-900 line-clamp-2">
                  {p.name}
                </p>
                {p.storeName && (
                  <p className="text-xs text-ink-500 truncate">{p.storeName}</p>
                )}
                <p className="mt-1 text-sm font-bold text-ink-900 tabular-nums">
                  {p.price.toLocaleString('fr-FR')} F
                </p>
              </div>
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
}
