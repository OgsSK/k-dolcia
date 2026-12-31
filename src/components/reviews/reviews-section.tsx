'use client'

import Link from 'next/link'
import {
  Star,
  CheckCircle2,
  Pencil,
  User as UserIcon,
  Store as StoreIcon,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
} from 'lucide-react'
import { cn } from '@/lib/utils'

const EDIT_WINDOW_DAYS = 7

export interface ReviewItem {
  id: string
  order_id?: string | null
  client_id?: string | null
  product_id?: string | null
  rating: number
  comment: string | null
  aspects: { taste?: number; quality?: number; speed?: number } | null
  seller_reply: string | null
  seller_replied_at: string | null
  created_at: string
  is_verified: boolean
  is_anonymous: boolean
  author_name: string | null
}

export type ReviewsSortKey = 'recent' | 'highest' | 'lowest'

type ContextInfo = { name: string; slug: string }

interface Props {
  reviews: ReviewItem[]
  average: number
  total: number
  ratingCounts: Record<number, number>
  page: number
  totalPages: number
  sort: ReviewsSortKey
  ratingFilter: number | null
  basePath: string
  paramPrefix?: string
  currentUserId?: string | null
  productLookup?: Record<string, ContextInfo>
  storeContext?: ContextInfo
  title?: string
  subtitle?: string
  headerExtra?: React.ReactNode
}

const ASPECT_LABELS: Record<string, string> = {
  taste: 'Goût',
  quality: 'Qualité',
  speed: 'Rapidité',
}

function buildUrl(
  basePath: string,
  prefix: string,
  opts: { page?: number; sort?: ReviewsSortKey; rating?: number | null }
) {
  const sp = new URLSearchParams()
  if (opts.page && opts.page > 1) sp.set(`${prefix}Page`, String(opts.page))
  if (opts.sort && opts.sort !== 'recent') sp.set(`${prefix}Sort`, opts.sort)
  if (opts.rating) sp.set(`${prefix}Rating`, String(opts.rating))
  const q = sp.toString()
  return q ? `${basePath}?${q}` : basePath
}

export function ReviewsSection({
  reviews,
  average,
  total,
  ratingCounts,
  page,
  totalPages,
  sort,
  ratingFilter,
  basePath,
  paramPrefix = 'avis',
  currentUserId,
  productLookup,
  storeContext,
  title = 'Avis clients',
  subtitle,
  headerExtra,
}: Props) {
  return (
    <div>
      <div className="flex items-center justify-between flex-wrap gap-3 mb-4">
        <h2 className="font-serif text-xl font-semibold text-ink-900">
          {title}
          {subtitle && (
            <span className="ml-2 text-sm font-normal text-ink-500">
              · {subtitle}
            </span>
          )}
        </h2>
        {headerExtra}
      </div>

      {total === 0 ? (
        <div className="rounded-xl border border-dashed border-cream-300 bg-cream-100 p-8 text-center">
          <p className="text-sm text-ink-500">Aucun avis pour le moment.</p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="rounded-2xl border border-cream-300 bg-white p-5 flex items-center gap-4 flex-wrap">
            <div className="flex items-center gap-0.5">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star
                  key={i}
                  className={cn(
                    'h-5 w-5',
                    i < Math.round(average)
                      ? 'fill-honey-400 text-honey-400'
                      : 'text-cream-300'
                  )}
                />
              ))}
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="font-serif text-2xl font-semibold text-ink-900 tabular-nums">
                {average.toFixed(1)}
              </span>
              <span className="text-sm text-ink-500">/ 5</span>
            </div>
            <span className="text-ink-300">·</span>
            <span className="text-sm text-ink-600">
              {total} avis client{total > 1 ? 's' : ''}
            </span>
          </div>

          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-1.5 flex-wrap">
              <Link
                href={buildUrl(basePath, paramPrefix, { sort, page: 1 })}
                scroll={false}
                className={cn(
                  'rounded-full px-3 py-1 text-xs font-medium border transition-colors',
                  ratingFilter === null
                    ? 'bg-ink-900 text-white border-ink-900'
                    : 'bg-white text-ink-600 border-cream-300 hover:border-ink-400'
                )}
              >
                Tous ({total})
              </Link>
              {[5, 4, 3, 2, 1].map((n) => {
                const count = ratingCounts[n] ?? 0
                if (count === 0) return null
                return (
                  <Link
                    key={n}
                    href={buildUrl(basePath, paramPrefix, {
                      sort,
                      rating: n,
                      page: 1,
                    })}
                    scroll={false}
                    className={cn(
                      'inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium border transition-colors',
                      ratingFilter === n
                        ? 'bg-ink-900 text-white border-ink-900'
                        : 'bg-white text-ink-600 border-cream-300 hover:border-ink-400'
                    )}
                  >
                    {n}
                    <Star className="h-3 w-3 fill-current" />
                    <span className="text-[10px] opacity-70">({count})</span>
                  </Link>
                )
              })}
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              <ArrowUpDown className="h-3.5 w-3.5 text-ink-400" />
              {(
                [
                  ['recent', 'Plus récents'],
                  ['highest', 'Mieux notés'],
                  ['lowest', 'Moins bien notés'],
                ] as const
              ).map(([key, label]) => (
                <Link
                  key={key}
                  href={buildUrl(basePath, paramPrefix, {
                    sort: key,
                    rating: ratingFilter,
                    page: 1,
                  })}
                  scroll={false}
                  className={cn(
                    'rounded-full px-3 py-1 text-xs font-medium transition-colors border',
                    sort === key
                      ? 'bg-berry-600 text-white border-berry-600'
                      : 'bg-white text-ink-600 border-cream-300 hover:border-ink-400'
                  )}
                >
                  {label}
                </Link>
              ))}
            </div>
          </div>

          {reviews.length === 0 ? (
            <div className="rounded-xl border border-dashed border-cream-300 bg-cream-100 p-8 text-center">
              <p className="text-sm text-ink-500">
                Aucun avis avec cette note.
              </p>
            </div>
          ) : (
            <ul className="space-y-3">
              {reviews.map((r) => {
                const aspectEntries = r.aspects
                  ? (Object.entries(r.aspects).filter(
                      ([, v]) => typeof v === 'number'
                    ) as [string, number][])
                  : []

                const isMine = currentUserId === r.client_id
                const displayName = r.is_anonymous
                  ? 'Client anonyme'
                  : r.author_name || "Client K'Dolcia"
                const displayInitial = r.is_anonymous
                  ? 'C'
                  : r.author_name?.[0]?.toUpperCase() ?? 'C'

                const ageDays =
                  (Date.now() - new Date(r.created_at).getTime()) / 86400000
                const canEdit = isMine && ageDays <= EDIT_WINDOW_DAYS

                const productCtx =
                  r.product_id && productLookup
                    ? productLookup[r.product_id]
                    : null

                return (
                  <li
                    key={r.id}
                    className="rounded-2xl border border-cream-300 bg-white overflow-hidden"
                  >
                    <div className="p-5 sm:p-6">
                      <div className="flex items-start gap-4">
                        <div
                          className={cn(
                            'h-10 w-10 shrink-0 rounded-full font-semibold text-sm flex items-center justify-center shadow-sm',
                            r.is_anonymous
                              ? 'bg-cream-200 text-ink-600'
                              : 'bg-gradient-to-br from-berry-100 to-berry-200 text-berry-700'
                          )}
                        >
                          {r.is_anonymous ? (
                            <UserIcon className="h-4 w-4" />
                          ) : (
                            displayInitial
                          )}
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center flex-wrap gap-2">
                            <span
                              className={cn(
                                'text-sm font-semibold',
                                r.is_anonymous
                                  ? 'text-ink-500 italic'
                                  : 'text-ink-900'
                              )}
                            >
                              {displayName}
                            </span>
                            {isMine && (
                              <span className="inline-flex items-center rounded-full bg-berry-50 text-berry-700 px-2 py-0.5 text-[11px] font-medium">
                                Vous
                              </span>
                            )}
                            {r.is_verified && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-success-50 text-success-700 px-2 py-0.5 text-[11px] font-medium">
                                <CheckCircle2 className="h-3 w-3" />
                                Achat vérifié
                              </span>
                            )}
                            {canEdit && r.order_id && (
                              <Link
                                href={`/compte/commandes/${r.order_id}`}
                                className="inline-flex items-center gap-1 rounded-full border border-cream-300 bg-white px-2 py-0.5 text-[11px] font-medium text-berry-700 hover:bg-berry-50 transition-colors"
                              >
                                <Pencil className="h-3 w-3" />
                                Modifier
                              </Link>
                            )}
                            <span className="text-xs text-ink-400 ml-auto shrink-0">
                              {new Date(r.created_at).toLocaleDateString(
                                'fr-FR',
                                {
                                  day: '2-digit',
                                  month: 'short',
                                  year: 'numeric',
                                }
                              )}
                            </span>
                          </div>

                          <div className="mt-1.5 flex items-center gap-1.5">
                            <div className="flex items-center gap-0.5">
                              {Array.from({ length: 5 }).map((_, i) => (
                                <Star
                                  key={i}
                                  className={cn(
                                    'h-4 w-4',
                                    i < r.rating
                                      ? 'fill-honey-400 text-honey-400'
                                      : 'text-cream-300'
                                  )}
                                />
                              ))}
                            </div>
                            <span className="text-xs font-medium text-ink-500 tabular-nums">
                              {r.rating}/5
                            </span>
                          </div>

                          {productCtx && (
                            <p className="mt-1.5 text-xs text-ink-500">
                              sur{' '}
                              <Link
                                href={`/produits/${productCtx.slug}`}
                                className="font-medium text-berry-700 hover:underline"
                              >
                                {productCtx.name}
                              </Link>
                            </p>
                          )}

                          {storeContext && (
                            <p className="mt-1.5 text-xs text-ink-500">
                              chez{' '}
                              <Link
                                href={`/boutiques/${storeContext.slug}`}
                                className="font-medium text-berry-700 hover:underline"
                              >
                                {storeContext.name}
                              </Link>
                            </p>
                          )}

                          {r.comment && (
                            <p className="mt-3 text-sm text-ink-700 leading-relaxed whitespace-pre-line">
                              {r.comment}
                            </p>
                          )}

                          {aspectEntries.length > 0 && (
                            <div className="mt-3 flex flex-wrap gap-1.5">
                              {aspectEntries.map(([key, val]) => (
                                <span
                                  key={key}
                                  className="inline-flex items-center gap-1 rounded-full bg-cream-100 border border-cream-300 px-2.5 py-0.5 text-[11px] font-medium text-ink-600"
                                >
                                  {ASPECT_LABELS[key] ?? key}
                                  <span className="tabular-nums text-ink-900">
                                    {val}/5
                                  </span>
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>

                      {r.seller_reply && (
                        <div className="mt-4 sm:ml-14 rounded-xl bg-cream-50 border border-cream-200 p-4">
                          <div className="flex items-center gap-2 mb-1.5">
                            <StoreIcon className="h-3.5 w-3.5 text-berry-600" />
                            <span className="text-xs font-semibold text-ink-900">
                              Réponse de la boutique
                            </span>
                            {r.seller_replied_at && (
                              <span className="text-[11px] text-ink-400">
                                ·{' '}
                                {new Date(
                                  r.seller_replied_at
                                ).toLocaleDateString('fr-FR', {
                                  day: '2-digit',
                                  month: 'short',
                                  year: 'numeric',
                                })}
                              </span>
                            )}
                          </div>
                          <p className="text-sm text-ink-600 leading-relaxed whitespace-pre-line">
                            {r.seller_reply}
                          </p>
                        </div>
                      )}
                    </div>
                  </li>
                )
              })}
            </ul>
          )}

          {totalPages > 1 && (
            <div className="flex items-center justify-between gap-3 pt-2">
              <Link
                href={buildUrl(basePath, paramPrefix, {
                  page: Math.max(1, page - 1),
                  sort,
                  rating: ratingFilter,
                })}
                scroll={false}
                aria-disabled={page <= 1}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full border border-cream-300 bg-white px-3.5 py-1.5 text-sm font-medium text-ink-700 hover:border-ink-400 transition-colors',
                  page <= 1 && 'pointer-events-none opacity-40'
                )}
              >
                <ChevronLeft className="h-4 w-4" />
                Précédent
              </Link>

              <span className="text-sm text-ink-500 tabular-nums">
                Page {page} sur {totalPages}
              </span>

              <Link
                href={buildUrl(basePath, paramPrefix, {
                  page: Math.min(totalPages, page + 1),
                  sort,
                  rating: ratingFilter,
                })}
                scroll={false}
                aria-disabled={page >= totalPages}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full border border-cream-300 bg-white px-3.5 py-1.5 text-sm font-medium text-ink-700 hover:border-ink-400 transition-colors',
                  page >= totalPages && 'pointer-events-none opacity-40'
                )}
              >
                Suivant
                <ChevronRight className="h-4 w-4" />
              </Link>
            </div>
          )}
        </div>
      )}
    </div>
  )
}