// src/app/(public)/promos/promos-filters.tsx

'use client'

import { useState } from 'react'
import { useRouter, usePathname, useSearchParams } from 'next/navigation'
import { Filter, X, ChevronDown, ChevronUp } from 'lucide-react'
import { Button } from '@/components/ui/button'

type Option = { slug: string; name: string }

type Props = {
  categories: Option[]
  stores: Option[]
  sort: string
  hasFilters: boolean
}

const SORT_OPTIONS = [
  { value: 'discount', label: 'Meilleures remises' },
  { value: 'recent', label: 'Plus récents' },
  { value: 'price_asc', label: 'Prix croissant' },
  { value: 'price_desc', label: 'Prix décroissant' },
]

export function PromosFilters({ categories, stores, sort, hasFilters }: Props) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [open, setOpen] = useState(false)

  // Compte les filtres actifs (pour le badge mobile)
  const activeCount = [
    searchParams.get('category'),
    searchParams.get('store'),
    searchParams.get('sort') && searchParams.get('sort') !== 'discount'
      ? '1'
      : null,
  ].filter(Boolean).length

  const update = (key: string, value: string | undefined) => {
    const sp = new URLSearchParams(searchParams.toString())
    if (!value) sp.delete(key)
    else sp.set(key, value)
    sp.delete('page') // reset page on filter change
    const qs = sp.toString()
    router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false })
  }

  const reset = () => router.push(pathname, { scroll: false })

  const selectClass =
    'w-full sm:w-auto h-11 sm:h-9 rounded-lg border border-cream-300 bg-white px-3 text-sm text-ink-700 focus:border-berry-400 focus:outline-none'

  return (
    <div className="mb-4 sm:mb-6">
      {/* ===== Mobile : bouton toggle ===== */}
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="sm:hidden w-full h-11 px-4 rounded-lg border border-cream-300 bg-white flex items-center justify-between text-sm font-medium text-ink-700 active:bg-cream-50 transition-colors"
        aria-expanded={open}
        aria-controls="promos-filters-panel"
      >
        <span className="inline-flex items-center gap-2">
          <Filter className="h-4 w-4" />
          Filtres & tri
          {activeCount > 0 && (
            <span className="inline-flex items-center justify-center h-5 min-w-5 px-1.5 rounded-full bg-berry-600 text-white text-xs font-semibold">
              {activeCount}
            </span>
          )}
        </span>
        {open ? (
          <ChevronUp className="h-4 w-4 text-ink-500" />
        ) : (
          <ChevronDown className="h-4 w-4 text-ink-500" />
        )}
      </button>

      {/* ===== Panel (mobile: collapsible, desktop: always visible) ===== */}
      <div
        id="promos-filters-panel"
        className={`${
          open ? 'flex' : 'hidden'
        } sm:flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2 sm:gap-3 mt-2 sm:mt-0`}
      >
        {/* Label desktop uniquement */}
        <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-medium text-ink-500 uppercase tracking-wider">
          <Filter className="h-3.5 w-3.5" />
          Filtres
        </span>

        <select
          value={searchParams.get('category') ?? ''}
          onChange={(e) => update('category', e.target.value || undefined)}
          className={selectClass}
          aria-label="Filtrer par catégorie"
        >
          <option value="">Toutes les catégories</option>
          {categories.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.name}
            </option>
          ))}
        </select>

        <select
          value={searchParams.get('store') ?? ''}
          onChange={(e) => update('store', e.target.value || undefined)}
          className={selectClass}
          aria-label="Filtrer par boutique"
        >
          <option value="">Toutes les boutiques</option>
          {stores.map((s) => (
            <option key={s.slug} value={s.slug}>
              {s.name}
            </option>
          ))}
        </select>

        <select
          value={sort}
          onChange={(e) => {
            const v = e.target.value
            update('sort', v === 'discount' ? undefined : v)
          }}
          className={selectClass}
          aria-label="Trier par"
        >
          {SORT_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>

        {hasFilters && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={reset}
            className="text-ink-600 w-full sm:w-auto h-11 sm:h-9"
          >
            <X className="h-3.5 w-3.5" />
            Réinitialiser
          </Button>
        )}
      </div>
    </div>
  )
}