// src/components/products/nouveautes-filtered.tsx
'use client'

import { useMemo, useState, useRef, useEffect } from 'react'
import { X, ArrowUpDown, Check } from 'lucide-react'
import { cn } from '@/lib/utils'
import { ProductCard, type ProductCardData } from './product-card'

export type FilteredProduct = ProductCardData & {
  category_id: string | null
  category_slug: string | null
  created_at: string
}

interface Category {
  id: string
  name: string
  slug: string
}

interface Props {
  products: FilteredProduct[]
  categories: Category[]
}

type SortKey = 'recent' | 'price-asc' | 'price-desc' | 'rating'

const SORT_LABELS: Record<SortKey, string> = {
  recent: 'Plus récents',
  'price-asc': 'Prix croissant',
  'price-desc': 'Prix décroissant',
  rating: 'Mieux notés',
}

export function NouveautesFiltered({ products, categories }: Props) {
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)
  const [sort, setSort] = useState<SortKey>('recent')
  const [sortOpen, setSortOpen] = useState(false)
  const sortMenuRef = useRef<HTMLDivElement>(null)

  // Fermer le dropdown au clic en dehors
  useEffect(() => {
    if (!sortOpen) return
    function handleClick(e: MouseEvent) {
      if (
        sortMenuRef.current &&
        !sortMenuRef.current.contains(e.target as Node)
      ) {
        setSortOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [sortOpen])

  const filtered = useMemo(() => {
    let list = products
    if (selectedCategory) {
      list = list.filter((p) => p.category_slug === selectedCategory)
    }
    const sorted = [...list]
    sorted.sort((a, b) => {
      switch (sort) {
        case 'price-asc':
          return a.base_price - b.base_price
        case 'price-desc':
          return b.base_price - a.base_price
        case 'rating':
          return (
            b.average_rating - a.average_rating ||
            b.total_reviews - a.total_reviews
          )
        case 'recent':
        default:
          return (
            new Date(b.created_at).getTime() -
            new Date(a.created_at).getTime()
          )
      }
    })
    return sorted
  }, [products, selectedCategory, sort])

  return (
    <div className="space-y-4">
      {/* ===== Barre filtres + tri (mobile-first : 1 seule ligne) ===== */}
      <div className="flex items-center gap-2 sm:gap-3">
        {/* Chips catégorie — scroll horizontal sur mobile, wrap sur desktop */}
        <div
          className={cn(
            'flex-1 min-w-0 flex gap-2 overflow-x-auto',
            'sm:flex-wrap sm:overflow-visible',
            // Edge-to-edge scroll sur mobile (annule le px-4 du parent)
            '-mx-4 px-4 sm:mx-0 sm:px-0',
            // Scrollbar cachée (Chrome/Safari/Firefox)
            '[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden'
          )}
        >
          <button
            type="button"
            onClick={() => setSelectedCategory(null)}
            aria-pressed={selectedCategory === null}
            className={cn(
              'shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors',
              selectedCategory === null
                ? 'border-berry-600 bg-berry-600 text-white'
                : 'border-cream-300 bg-white text-ink-700 hover:border-berry-300'
            )}
          >
            Tous
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.slug)}
              aria-pressed={selectedCategory === cat.slug}
              className={cn(
                'shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors',
                selectedCategory === cat.slug
                  ? 'border-berry-600 bg-berry-600 text-white'
                  : 'border-cream-300 bg-white text-ink-700 hover:border-berry-300'
              )}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {/* Bouton tri — icône seule sur mobile, libellé sur desktop */}
        <div className="relative shrink-0" ref={sortMenuRef}>
          <button
            type="button"
            onClick={() => setSortOpen((v) => !v)}
            aria-label="Trier"
            aria-haspopup="menu"
            aria-expanded={sortOpen}
            className="inline-flex items-center gap-1.5 rounded-full border border-cream-300 bg-white px-3 py-1.5 text-xs font-medium text-ink-700 hover:border-berry-300 transition-colors"
          >
            <ArrowUpDown className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{SORT_LABELS[sort]}</span>
          </button>

          {sortOpen && (
            <div
              role="menu"
              className="absolute right-0 top-full mt-1 z-30 min-w-[180px] rounded-lg border border-cream-300 bg-white shadow-lg overflow-hidden"
            >
              {(Object.keys(SORT_LABELS) as SortKey[]).map((k) => (
                <button
                  key={k}
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setSort(k)
                    setSortOpen(false)
                  }}
                  className={cn(
                    'w-full flex items-center justify-between gap-2 px-3 py-2 text-left text-sm transition-colors',
                    k === sort
                      ? 'bg-berry-50 text-berry-700 font-medium'
                      : 'text-ink-700 hover:bg-cream-50'
                  )}
                >
                  {SORT_LABELS[k]}
                  {k === sort && <Check className="h-3.5 w-3.5" />}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ===== Grille ===== */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-cream-300 bg-cream-50 p-8 text-center">
          <p className="text-sm text-ink-600">
            Aucun produit dans cette catégorie pour le moment.
          </p>
          <button
            type="button"
            onClick={() => setSelectedCategory(null)}
            className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-berry-600 hover:underline"
          >
            <X className="h-3.5 w-3.5" />
            Voir tous les produits
          </button>
        </div>
      ) : (
        <div className="grid gap-4 grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {filtered.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  )
}