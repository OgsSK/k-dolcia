// src/components/stores/stores-browser.tsx

'use client'

import { useEffect, useMemo, useState } from 'react'
import { Search, X, SlidersHorizontal, Navigation } from 'lucide-react'
import { StoreCard, type StoreCardData } from './store-card'
import { GeolocationButton } from '@/components/geo/geolocation-button'
import { haversineKm, formatDistance } from '@/lib/geo/haversine'
import { cn } from '@/lib/utils'

export interface StoresFilterState {
  pickup: boolean
  delivery: boolean
  cash: boolean
  mobile: boolean
  openNow: boolean
  prepMax: 0 | 30 | 60
  deliversToMe: boolean
}

interface Props {
  stores: StoreCardData[]
  initialQuery?: string
  initialFilters?: Partial<StoresFilterState>
  defaultPosition?: { latitude: number; longitude: number } | null
  hasUserAddress?: boolean
}

const DEFAULT_FILTERS: StoresFilterState = {
  pickup: false,
  delivery: false,
  cash: false,
  mobile: false,
  openNow: false,
  prepMax: 0,
  deliversToMe: false,
}

export function StoresBrowser({
  stores,
  initialQuery = '',
  initialFilters = {},
  defaultPosition = null,
  hasUserAddress = false,
}: Props) {
  const [query, setQuery] = useState(initialQuery)
  const [filters, setFilters] = useState<StoresFilterState>({
    ...DEFAULT_FILTERS,
    ...initialFilters,
  })
  const [userPos, setUserPos] = useState<{
    latitude: number
    longitude: number
  } | null>(defaultPosition)
  const [sortByDistance, setSortByDistance] = useState(
    Boolean(defaultPosition)
  )

  const counts = useMemo(() => {
    const base = stores
    const match = (fn: (s: StoreCardData) => boolean) =>
      base.filter(fn).length

    return {
      pickup: match((s) => !!s.accepts_pickup),
      delivery: match((s) => !!s.accepts_delivery),
      cash: match((s) => !!s.accepts_cash_on_delivery),
      mobile: match((s) => !!s.accepts_online_payment),
      openNow: match((s) => s.is_open_now === true),
      prep30: match(
        (s) =>
          s.min_preparation_minutes != null &&
          s.min_preparation_minutes > 0 &&
          s.min_preparation_minutes <= 30
      ),
      prep60: match(
        (s) =>
          s.min_preparation_minutes != null &&
          s.min_preparation_minutes > 0 &&
          s.min_preparation_minutes <= 60
      ),
      // ✅ nouveau compteur
      deliversToMe: match((s) => s.delivers_to_user === true),
    }
  }, [stores])

  const filtered = useMemo(() => {
    let list = stores

    if (filters.pickup) list = list.filter((s) => !!s.accepts_pickup)
    if (filters.delivery) list = list.filter((s) => !!s.accepts_delivery)
    if (filters.cash)
      list = list.filter((s) => !!s.accepts_cash_on_delivery)
    if (filters.mobile)
      list = list.filter((s) => !!s.accepts_online_payment)
    if (filters.openNow)
      list = list.filter((s) => s.is_open_now === true)
    if (filters.prepMax > 0) {
      list = list.filter(
        (s) =>
          s.min_preparation_minutes != null &&
          s.min_preparation_minutes > 0 &&
          s.min_preparation_minutes <= filters.prepMax
      )
    }
    // ✅ nouveau filtre
    if (filters.deliversToMe)
      list = list.filter((s) => s.delivers_to_user === true)

    const q = query.trim().toLowerCase()
    if (q) {
      list = list.filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          (s.city?.toLowerCase().includes(q) ?? false) ||
          (s.district?.toLowerCase().includes(q) ?? false)
      )
    }

    if (sortByDistance && userPos) {
      list = [...list].sort((a, b) => {
        const da =
          a.latitude != null && a.longitude != null
            ? haversineKm(
                userPos.latitude,
                userPos.longitude,
                a.latitude,
                a.longitude
              )
            : Infinity
        const db =
          b.latitude != null && b.longitude != null
            ? haversineKm(
                userPos.latitude,
                userPos.longitude,
                b.latitude,
                b.longitude
              )
            : Infinity
        return da - db
      })
    }

    return list
  }, [stores, query, filters, sortByDistance, userPos])

  useEffect(() => {
    const params = new URLSearchParams()
    if (query.trim()) params.set('q', query.trim())
    if (filters.pickup) params.set('pickup', '1')
    if (filters.delivery) params.set('delivery', '1')
    if (filters.cash) params.set('cash', '1')
    if (filters.mobile) params.set('mobile', '1')
    if (filters.openNow) params.set('open', '1')
    if (filters.prepMax > 0) params.set('prep', String(filters.prepMax))
    if (filters.deliversToMe) params.set('deliver', '1')
    const qs = params.toString()
    window.history.replaceState(
      null,
      '',
      qs ? `/boutiques?${qs}` : '/boutiques'
    )
  }, [query, filters])

  function toggle<K extends keyof StoresFilterState>(key: K) {
    setFilters((f) => ({ ...f, [key]: !f[key] }))
  }

  function setPrep(val: 0 | 30 | 60) {
    setFilters((f) => ({ ...f, prepMax: val }))
  }

  function clearQuery() {
    setQuery('')
  }

  function resetAll() {
    setQuery('')
    setFilters(DEFAULT_FILTERS)
  }

  const hasAnyFilter =
    query.trim().length > 0 ||
    filters.pickup ||
    filters.delivery ||
    filters.cash ||
    filters.mobile ||
    filters.openNow ||
    filters.prepMax > 0 ||
    filters.deliversToMe

  return (
    <div className="space-y-6">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Rechercher une boutique, un quartier, une ville…"
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          className={cn(
            'h-11 w-full rounded-full border border-cream-300 bg-white pl-10 pr-11',
            'text-base md:text-sm text-ink-900 placeholder:text-ink-400',
            'focus:border-berry-300 focus:outline-none focus:ring-2 focus:ring-berry-500/20',
            'truncate'
          )}
          aria-label="Rechercher une boutique"
        />
        {query && (
          <button
            type="button"
            onClick={clearQuery}
            className="absolute right-2 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-full text-ink-400 hover:bg-cream-100 hover:text-ink-700"
            aria-label="Effacer la recherche"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Bloc position */}
      <div className="flex items-center gap-2 flex-wrap">
        {!userPos ? (
          <GeolocationButton
            onResolved={(res) => {
              setUserPos({
                latitude: res.latitude,
                longitude: res.longitude,
              })
              setSortByDistance(true)
            }}
          />
        ) : (
          <button
            type="button"
            onClick={() => setSortByDistance((v) => !v)}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium border transition-colors',
              sortByDistance
                ? 'bg-berry-600 text-white border-berry-600'
                : 'bg-white text-ink-700 border-cream-300 hover:border-berry-300'
            )}
          >
            <Navigation className="h-3.5 w-3.5" />
            {sortByDistance ? 'Trié par proximité' : 'Trier par proximité'}
          </button>
        )}
      </div>

      {/* Chips filtres */}
      <div className="-mx-1 px-1 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {/* ✅ Chip « Livre chez moi » — visible seulement si le client a une adresse */}
        {hasUserAddress && (
          <FilterChip
            active={filters.deliversToMe}
            onClick={() => toggle('deliversToMe')}
            label="Livre chez moi"
            count={counts.deliversToMe}
          />
        )}
        <FilterChip
          active={filters.pickup}
          onClick={() => toggle('pickup')}
          label="Retrait"
          count={counts.pickup}
        />
        <FilterChip
          active={filters.delivery}
          onClick={() => toggle('delivery')}
          label="Livraison"
          count={counts.delivery}
        />
        <FilterChip
          active={filters.cash}
          onClick={() => toggle('cash')}
          label="Espèces"
          count={counts.cash}
        />
        <FilterChip
          active={filters.mobile}
          onClick={() => toggle('mobile')}
          label="Mobile money"
          count={counts.mobile}
        />
        <FilterChip
          active={filters.openNow}
          onClick={() => toggle('openNow')}
          label="Ouvert"
          count={counts.openNow}
        />
        <FilterChip
          active={filters.prepMax === 30}
          onClick={() => setPrep(filters.prepMax === 30 ? 0 : 30)}
          label="≤ 30 min"
          count={counts.prep30}
        />
        <FilterChip
          active={filters.prepMax === 60}
          onClick={() => setPrep(filters.prepMax === 60 ? 0 : 60)}
          label="≤ 60 min"
          count={counts.prep60}
        />
      </div>

      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-ink-500" aria-live="polite">
          {filtered.length === 0
            ? 'Aucune boutique'
            : `${filtered.length} boutique${filtered.length > 1 ? 's' : ''}${
                hasAnyFilter ? ' trouvée' : ''
              }${filtered.length > 1 && hasAnyFilter ? 's' : ''}`}
        </p>
        {hasAnyFilter && (
          <button
            type="button"
            onClick={resetAll}
            className="inline-flex items-center gap-1.5 text-sm text-berry-600 hover:underline font-medium"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Réinitialiser
          </button>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-cream-300 bg-white p-12 text-center space-y-3">
          <p className="text-ink-900 font-medium">
            {filters.deliversToMe && hasUserAddress
              ? 'Aucune boutique ne livre à votre quartier actuellement'
              : 'Aucune boutique ne correspond à vos critères'}
          </p>
          <p className="text-sm text-ink-500">
            {filters.deliversToMe && hasUserAddress
              ? 'Essayez de désactiver le filtre « Livre chez moi » ou parcourez les boutiques en retrait.'
              : 'Essayez de retirer un filtre ou de modifier votre recherche.'}
          </p>
          <button
            type="button"
            onClick={resetAll}
            className="text-sm text-berry-600 hover:underline font-medium"
          >
            Réinitialiser les filtres
          </button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((s) => {
            const dist =
              userPos && s.latitude != null && s.longitude != null
                ? haversineKm(
                    userPos.latitude,
                    userPos.longitude,
                    s.latitude,
                    s.longitude
                  )
                : null
            return (
              <div key={s.id} className="relative">
                <StoreCard store={s} />
                {dist != null && sortByDistance && (
                  <span className="absolute top-2 right-2 z-10 rounded-full bg-berry-600/90 text-white text-[10px] font-semibold px-2 py-0.5 shadow-sm">
                    {formatDistance(dist)}
                  </span>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

function FilterChip({
  active,
  onClick,
  label,
  count,
}: {
  active: boolean
  onClick: () => void
  label: string
  count: number
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'flex-shrink-0 rounded-full px-3.5 py-1.5 text-sm font-medium border transition-colors inline-flex items-center gap-1.5',
        active
          ? 'bg-berry-600 text-white border-berry-600'
          : 'bg-white text-ink-700 border-cream-300 hover:border-berry-300 hover:bg-cream-50'
      )}
      aria-pressed={active}
    >
      {label}
      <span
        className={cn(
          'text-xs tabular-nums',
          active ? 'text-white/80' : 'text-ink-400'
        )}
      >
        {count}
      </span>
    </button>
  )
}