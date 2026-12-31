'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { ArrowRight, Search, X } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'

export interface AccountOrderRow {
  id: string
  order_number: string
  status: string
  total: number
  created_at: string
  store_name: string | null
}

const PAGE_SIZE = 8

const ACTIVE_STATUSES = [
  'pending_confirmation',
  'accepted',
  'awaiting_payment',
  'preparing',
  'ready_for_pickup',
  'awaiting_delivery',
  'in_delivery',
  'refund_in_progress',
]
const DONE_STATUSES = ['delivered', 'completed']
const CANCELLED_STATUSES = ['cancelled', 'refused', 'refunded']

const orderStatusLabels: Record<string, string> = {
  pending_confirmation: 'En attente',
  accepted: 'Acceptée',
  awaiting_payment: 'Paiement attendu',
  preparing: 'En préparation',
  ready_for_pickup: 'Prête',
  awaiting_delivery: 'Attente livraison',
  in_delivery: 'En livraison',
  delivered: 'Livrée',
  completed: 'Terminée',
  refused: 'Refusée',
  cancelled: 'Annulée',
  refund_in_progress: 'Remb. en cours',
  refunded: 'Remboursée',
}

const statusVariants: Record<
  string,
  'default' | 'success' | 'warning' | 'danger' | 'info'
> = {
  pending_confirmation: 'warning',
  accepted: 'info',
  awaiting_payment: 'warning',
  preparing: 'info',
  ready_for_pickup: 'info',
  awaiting_delivery: 'info',
  in_delivery: 'info',
  delivered: 'success',
  completed: 'success',
  refused: 'danger',
  cancelled: 'danger',
  refund_in_progress: 'warning',
  refunded: 'default',
}

type TabKey = 'all' | 'active' | 'done' | 'cancelled'

function statusesForTab(tab: TabKey): string[] | null {
  if (tab === 'active') return ACTIVE_STATUSES
  if (tab === 'done') return DONE_STATUSES
  if (tab === 'cancelled') return CANCELLED_STATUSES
  return null
}

function Highlight({ text, query }: { text: string; query: string }) {
  const q = query.trim()
  if (!q) return <>{text}</>
  const idx = text.toLowerCase().indexOf(q.toLowerCase())
  if (idx === -1) return <>{text}</>
  return (
    <>
      {text.slice(0, idx)}
      <mark className="bg-honey-200 text-ink-900 rounded px-0.5">
        {text.slice(idx, idx + q.length)}
      </mark>
      {text.slice(idx + q.length)}
    </>
  )
}

interface Props {
  orders: AccountOrderRow[]
  initialTab?: TabKey
  initialQuery?: string
  initialPage?: number
}

export function OrdersList({
  orders,
  initialTab = 'all',
  initialQuery = '',
  initialPage = 1,
}: Props) {
  const [tab, setTab] = useState<TabKey>(initialTab)
  const [query, setQuery] = useState(initialQuery)
  const [page, setPage] = useState(initialPage)

  // Compteurs live (indépendants du filtre courant)
  const counts = useMemo(() => {
    const active = orders.filter((o) =>
      ACTIVE_STATUSES.includes(o.status)
    ).length
    const done = orders.filter((o) => DONE_STATUSES.includes(o.status)).length
    const cancelled = orders.filter((o) =>
      CANCELLED_STATUSES.includes(o.status)
    ).length
    return { all: orders.length, active, done, cancelled }
  }, [orders])

  // Filtrage instantané en mémoire
  const filtered = useMemo(() => {
    let list = orders
    const statuses = statusesForTab(tab)
    if (statuses) list = list.filter((o) => statuses.includes(o.status))

    const q = query.trim().toLowerCase()
    if (q) {
      list = list.filter(
        (o) =>
          o.order_number.toLowerCase().includes(q) ||
          (o.store_name?.toLowerCase().includes(q) ?? false)
      )
    }
    return list
  }, [orders, tab, query])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const visible = filtered.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  )

  // URL sync silencieuse (tab + page + q)
  useEffect(() => {
    const params = new URLSearchParams()
    if (tab !== 'all') params.set('tab', tab)
    if (safePage > 1) params.set('page', String(safePage))
    if (query.trim()) params.set('q', query.trim())
    const qs = params.toString()
    const url = qs ? `/compte/commandes?${qs}` : '/compte/commandes'
    window.history.replaceState(null, '', url)
  }, [tab, query, safePage])

  function handleTabChange(next: TabKey) {
    setTab(next)
    setPage(1)
  }

  function handleQueryChange(next: string) {
    setQuery(next)
    setPage(1)
  }

  function handleClear() {
    setQuery('')
    setPage(1)
  }

  // Escape pour effacer la recherche (confort desktop)
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape' && document.activeElement?.tagName === 'INPUT') {
        handleClear()
        ;(document.activeElement as HTMLInputElement)?.blur()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const hasQuery = query.trim().length > 0

  return (
    <div className="space-y-4">
      {/* Barre de recherche — mobile first */}
      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
        <input
          type="text"
          value={query}
          onChange={(e) => handleQueryChange(e.target.value)}
          placeholder="Rechercher un n° de commande ou une boutique…"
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
          aria-label="Rechercher une commande"
        />
        {query && (
          <button
            type="button"
            onClick={handleClear}
            className="absolute right-2 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-full text-ink-400 hover:bg-cream-100 hover:text-ink-700 transition-colors"
            aria-label="Effacer la recherche"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Onglets — scroll horizontal sur mobile */}
      <div className="-mx-1 px-1 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {(
          [
            { key: 'all' as TabKey, label: 'Toutes', count: counts.all },
            { key: 'active' as TabKey, label: 'En cours', count: counts.active },
            { key: 'done' as TabKey, label: 'Terminées', count: counts.done },
            {
              key: 'cancelled' as TabKey,
              label: 'Annulées / Remboursées',
              count: counts.cancelled,
            },
          ]
        ).map((t) => {
          const active = tab === t.key
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => handleTabChange(t.key)}
              className={cn(
                'flex-shrink-0 rounded-full px-3.5 py-1.5 text-sm font-medium border transition-colors inline-flex items-center gap-1.5',
                active
                  ? 'bg-berry-600 text-white border-berry-600'
                  : 'bg-white text-ink-700 border-cream-300 hover:border-berry-300 hover:bg-cream-50'
              )}
            >
              {t.label}
              <span
                className={cn(
                  'text-xs tabular-nums',
                  active ? 'text-white/80' : 'text-ink-400'
                )}
              >
                {t.count}
              </span>
            </button>
          )
        })}
      </div>

      {/* Compteur de résultats */}
      <p className="text-xs text-ink-500" aria-live="polite">
        {filtered.length === 0
          ? 'Aucun résultat'
          : `${filtered.length} commande${filtered.length > 1 ? 's' : ''}${
              hasQuery ? ' trouvée' : ''
            }${filtered.length > 1 && hasQuery ? 's' : ''}`}
      </p>

      {/* Liste */}
      {visible.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center space-y-2">
            <p className="text-sm font-medium text-ink-900">
              {hasQuery
                ? `Aucune commande pour « ${query.trim()} »`
                : 'Aucune commande dans cette catégorie'}
            </p>
            <p className="text-xs text-ink-500">
              {hasQuery
                ? 'Vérifiez le numéro ou effacez la recherche.'
                : 'Passez une commande pour la retrouver ici.'}
            </p>
            {hasQuery && (
              <button
                type="button"
                onClick={handleClear}
                className="mt-2 text-xs font-medium text-berry-600 hover:underline"
              >
                Effacer la recherche
              </button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {visible.map((o) => (
            <Link
              key={o.id}
              href={`/compte/commandes/${o.id}`}
              className="flex items-center gap-3 rounded-xl border border-cream-300 bg-white p-4 hover:border-berry-300 hover:shadow-sm transition-all"
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-medium text-ink-900 text-sm">
                    <Highlight text={o.order_number} query={query} />
                  </span>
                  <Badge
                    variant={statusVariants[o.status] ?? 'default'}
                    className="text-[10px]"
                  >
                    {orderStatusLabels[o.status] ?? o.status}
                  </Badge>
                </div>
                <p className="text-xs text-ink-500 mt-0.5 truncate">
                  {o.store_name ? (
                    <Highlight text={o.store_name} query={query} />
                  ) : (
                    'Boutique'
                  )}{' '}
                  ·{' '}
                  {new Date(o.created_at).toLocaleString('fr-FR', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </p>
              </div>
              <span className="font-bold text-ink-900 text-sm tabular-nums shrink-0">
                {o.total.toLocaleString('fr-FR')} F
              </span>
              <ArrowRight className="h-4 w-4 text-ink-400 shrink-0" />
            </Link>
          ))}
        </div>
      )}

      {/* Pagination visuelle */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-2">
          <button
            type="button"
            onClick={() => setPage(Math.max(1, safePage - 1))}
            disabled={safePage <= 1}
            className="inline-flex items-center gap-1.5 rounded-lg border border-cream-300 bg-white px-3 py-2 text-sm font-medium text-ink-700 hover:border-berry-300 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            ← Précédent
          </button>

          <span className="text-xs text-ink-500 tabular-nums">
            Page {safePage} / {totalPages}
          </span>

          <button
            type="button"
            onClick={() => setPage(Math.min(totalPages, safePage + 1))}
            disabled={safePage >= totalPages}
            className="inline-flex items-center gap-1.5 rounded-lg border border-cream-300 bg-white px-3 py-2 text-sm font-medium text-ink-700 hover:border-berry-300 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Suivant →
          </button>
        </div>
      )}
    </div>
  )
}