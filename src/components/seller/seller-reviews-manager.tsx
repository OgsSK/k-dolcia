'use client'

import Link from 'next/link'
import {
  Star,
  CheckCircle2,
  User as UserIcon,
  ChevronLeft,
  ChevronRight,
  MessageSquare,
  MessageSquareReply,
  MessageSquareMore,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { ReviewReplyForm } from './review-reply-form'

type SortKey = 'recent' | 'oldest' | 'highest' | 'lowest'
type FilterKey = 'all' | 'to_reply' | 'replied'

interface Props {
  reviews: any[]
  storeLookup: Record<string, { name: string; slug: string }>
  productLookup: Record<string, { name: string; slug: string }>
  page: number
  totalPages: number
  total: number
  sort: SortKey
  filter: FilterKey
}

const ASPECT_LABELS: Record<string, string> = {
  taste: 'Goût',
  quality: 'Qualité',
  speed: 'Rapidité',
}

function buildUrl(opts: { page?: number; sort?: SortKey; filter?: FilterKey }) {
  const sp = new URLSearchParams()
  if (opts.page && opts.page > 1) sp.set('page', String(opts.page))
  if (opts.sort && opts.sort !== 'recent') sp.set('sort', opts.sort)
  if (opts.filter && opts.filter !== 'all') sp.set('filter', opts.filter)
  const q = sp.toString()
  return q ? `/vendeur/avis?${q}` : '/vendeur/avis'
}

export function SellerReviewsManager({
  reviews,
  storeLookup,
  productLookup,
  page,
  totalPages,
  total,
  sort,
  filter,
}: Props) {
  if (total === 0) {
    return (
      <div className="rounded-xl border border-dashed border-cream-300 bg-cream-100 p-8 text-center">
        <p className="text-sm text-ink-500">
          {filter === 'all'
            ? 'Aucun avis pour le moment.'
            : filter === 'to_reply'
            ? 'Tous les avis ont déjà une réponse.'
            : 'Aucun avis avec réponse.'}
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Filtres + tri */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-1.5 flex-wrap">
          {(
            [
              ['all', 'Tous', MessageSquare],
              ['to_reply', 'À répondre', MessageSquareMore],
              ['replied', 'Répondus', MessageSquareReply],
            ] as const
          ).map(([key, label, Icon]) => (
            <Link
              key={key}
              href={buildUrl({ filter: key, sort, page: 1 })}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium border transition-colors',
                filter === key
                  ? 'bg-ink-900 text-white border-ink-900'
                  : 'bg-white text-ink-600 border-cream-300 hover:border-ink-400'
              )}
            >
              <Icon className="h-3 w-3" />
              {label}
            </Link>
          ))}
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {(
            [
              ['recent', 'Plus récents'],
              ['oldest', 'Plus anciens'],
              ['highest', 'Mieux notés'],
              ['lowest', 'Moins bien notés'],
            ] as const
          ).map(([key, label]) => (
            <Link
              key={key}
              href={buildUrl({ sort: key, filter, page: 1 })}
              className={cn(
                'rounded-full px-3 py-1 text-xs font-medium border transition-colors',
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

      {/* Liste */}
      <ul className="space-y-3">
        {reviews.map((r: any) => {
          const aspectEntries = r.aspects
            ? (Object.entries(r.aspects).filter(
                ([, v]) => typeof v === 'number'
              ) as [string, number][])
            : []
          const displayName = r.is_anonymous
            ? 'Client anonyme'
            : r.author_name || "Client K'Dolcia"
          const displayInitial = r.is_anonymous
            ? 'C'
            : r.author_name?.[0]?.toUpperCase() ?? 'C'
          const storeCtx = storeLookup[r.store_id]
          const productCtx = r.product_id ? productLookup[r.product_id] : null

          return (
            <li
              key={r.id}
              className="rounded-2xl border border-cream-300 bg-white overflow-hidden"
            >
              <div className="p-5">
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
                      {r.is_verified && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-success-50 text-success-700 px-2 py-0.5 text-[11px] font-medium">
                          <CheckCircle2 className="h-3 w-3" />
                          Achat vérifié
                        </span>
                      )}
                      {!r.seller_reply && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-warning-50 text-warning-700 px-2 py-0.5 text-[11px] font-medium">
                          À répondre
                        </span>
                      )}
                      <span className="text-xs text-ink-400 ml-auto shrink-0">
                        {new Date(r.created_at).toLocaleDateString('fr-FR', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })}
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

                    {storeCtx && (
                      <p className="mt-1.5 text-xs text-ink-500">
                        boutique{' '}
                        <Link
                          href={`/boutiques/${storeCtx.slug}`}
                          className="font-medium text-berry-700 hover:underline"
                        >
                          {storeCtx.name}
                        </Link>
                      </p>
                    )}

                    {productCtx && (
                      <p className="mt-0.5 text-xs text-ink-500">
                        produit{' '}
                        <Link
                          href={`/produits/${productCtx.slug}`}
                          className="font-medium text-berry-700 hover:underline"
                        >
                          {productCtx.name}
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

                <div className="mt-4 sm:ml-14">
                  <ReviewReplyForm
                    reviewId={r.id}
                    initialReply={r.seller_reply}
                    initialRepliedAt={r.seller_replied_at}
                  />
                </div>
              </div>
            </li>
          )
        })}
      </ul>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between gap-3 pt-2">
          <Link
            href={buildUrl({
              page: Math.max(1, page - 1),
              sort,
              filter,
            })}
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
            href={buildUrl({
              page: Math.min(totalPages, page + 1),
              sort,
              filter,
            })}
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
  )
}