'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  Star,
  CheckCircle2,
  User as UserIcon,
  Store as StoreIcon,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Trash2,
  Flag,
  Loader2,
  AlertTriangle,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { adminModerateReviewAction } from '@/actions/reviews'

type SortKey = 'recent' | 'oldest' | 'highest' | 'lowest' | 'flagged'
type StatusKey = 'all' | 'pending' | 'approved' | 'hidden' | 'rejected' | 'flagged'

interface Profile {
  email?: string | null
  first_name?: string | null
  last_name?: string | null
}

interface Props {
  reviews: any[]
  profilesMap: Record<string, Profile>
  page: number
  totalPages: number
  total: number
  sort: SortKey
  status: StatusKey
  statusCounts: Record<StatusKey, number>
}

const ASPECT_LABELS: Record<string, string> = {
  taste: 'Goût',
  quality: 'Qualité',
  speed: 'Rapidité',
}

const statusLabels: Record<string, string> = {
  pending: 'En attente',
  approved: 'Approuvé',
  rejected: 'Rejeté',
  hidden: 'Masqué',
  flagged: 'Signalé',
  suspended: 'Suspendu',
}

const statusColors: Record<string, string> = {
  pending: 'bg-warning-50 text-warning-700',
  approved: 'bg-success-50 text-success-700',
  rejected: 'bg-danger-50 text-danger-700',
  hidden: 'bg-cream-200 text-ink-600',
  flagged: 'bg-honey-50 text-honey-700',
  suspended: 'bg-danger-50 text-danger-700',
}

function buildUrl(opts: { page?: number; sort?: SortKey; status?: StatusKey }) {
  const sp = new URLSearchParams()
  if (opts.page && opts.page > 1) sp.set('page', String(opts.page))
  if (opts.sort && opts.sort !== 'recent') sp.set('sort', opts.sort)
  if (opts.status && opts.status !== 'all') sp.set('status', opts.status)
  const q = sp.toString()
  return q ? `/admin/avis?${q}` : '/admin/avis'
}

export function AdminReviewsManager({
  reviews,
  profilesMap,
  page,
  totalPages,
  total,
  sort,
  status,
  statusCounts,
}: Props) {
  return (
    <div className="space-y-4">
      {/* Filtres statut + tri */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-1.5 flex-wrap">
          {(
            [
              ['all', 'Tous'],
              ['pending', 'En attente'],
              ['approved', 'Approuvés'],
              ['hidden', 'Masqués'],
              ['rejected', 'Rejetés'],
              ['flagged', 'Signalés'],
            ] as const
          ).map(([key, label]) => (
            <Link
              key={key}
              href={buildUrl({ status: key, sort, page: 1 })}
              className={cn(
                'rounded-full px-3 py-1 text-xs font-medium border transition-colors',
                status === key
                  ? 'bg-ink-900 text-white border-ink-900'
                  : 'bg-white text-ink-600 border-cream-300 hover:border-ink-400'
              )}
            >
              {label} ({statusCounts[key] ?? 0})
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
              ['flagged', 'Plus signalés'],
            ] as const
          ).map(([key, label]) => (
            <Link
              key={key}
              href={buildUrl({ sort: key, status, page: 1 })}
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
      {total === 0 ? (
        <div className="rounded-xl border border-dashed border-cream-300 bg-cream-100 p-8 text-center">
          <p className="text-sm text-ink-500">
            Aucun avis pour ce filtre.
          </p>
        </div>
      ) : (
        <ul className="space-y-3">
          {reviews.map((r: any) => {
            const profile = profilesMap[r.client_id] ?? {}
            const clientEmail = profile.email
            const aspectEntries = r.aspects
              ? (Object.entries(r.aspects).filter(
                  ([, v]) => typeof v === 'number'
                ) as [string, number][])
              : []

            const displayName = r.is_anonymous
              ? 'Client anonyme'
              : r.author_name ||
                [profile.first_name, profile.last_name]
                  .filter(Boolean)
                  .join(' ') ||
                "Client K'Dolcia"

            return (
              <li
                key={r.id}
                className="rounded-2xl border border-cream-300 bg-white overflow-hidden"
              >
                <div className="p-5">
                  {/* Header */}
                  <div className="flex items-start gap-3 mb-3">
                    <div
                      className={cn(
                        'h-9 w-9 shrink-0 rounded-full font-semibold text-xs flex items-center justify-center shadow-sm',
                        r.is_anonymous
                          ? 'bg-cream-200 text-ink-600'
                          : 'bg-gradient-to-br from-berry-100 to-berry-200 text-berry-700'
                      )}
                    >
                      {r.is_anonymous ? (
                        <UserIcon className="h-3.5 w-3.5" />
                      ) : (
                        (r.author_name?.[0] ?? 'C').toUpperCase()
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
                        {clientEmail && (
                          <span className="text-xs text-ink-400">
                            · {clientEmail}
                          </span>
                        )}
                        {r.is_verified && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-success-50 text-success-700 px-2 py-0.5 text-[11px] font-medium">
                            <CheckCircle2 className="h-3 w-3" />
                            Vérifié
                          </span>
                        )}
                        <span
                          className={cn(
                            'inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium',
                            statusColors[r.moderation_status] ??
                              'bg-cream-200 text-ink-600'
                          )}
                        >
                          {statusLabels[r.moderation_status] ??
                            r.moderation_status}
                        </span>
                        {(r.flagged_count ?? 0) > 0 && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-honey-50 text-honey-700 px-2 py-0.5 text-[11px] font-medium">
                            <Flag className="h-3 w-3" />
                            {r.flagged_count} signalement
                            {r.flagged_count > 1 ? 's' : ''}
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

                      <div className="mt-1.5 flex items-center gap-1.5 flex-wrap">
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
                        {r.stores?.name && (
                          <span className="text-xs text-ink-500 inline-flex items-center gap-1">
                            · <StoreIcon className="h-3 w-3" />
                            <Link
                              href={`/boutiques/${r.stores.slug}`}
                              className="text-berry-700 hover:underline font-medium"
                            >
                              {r.stores.name}
                            </Link>
                          </span>
                        )}
                        {r.products?.name && (
                          <span className="text-xs text-ink-500">
                            · sur{' '}
                            <Link
                              href={`/produits/${r.products.slug}`}
                              className="text-berry-700 hover:underline font-medium"
                            >
                              {r.products.name}
                            </Link>
                          </span>
                        )}
                      </div>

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

                  {/* Actions */}
                  <AdminReviewActions
                    reviewId={r.id}
                    currentStatus={r.moderation_status}
                  />
                </div>
              </li>
            )
          })}
        </ul>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between gap-3 pt-2">
          <Link
            href={buildUrl({
              page: Math.max(1, page - 1),
              sort,
              status,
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
              status,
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

// ============================================================
// Actions par avis
// ============================================================

function AdminReviewActions({
  reviewId,
  currentStatus,
}: {
  reviewId: string
  currentStatus: string
}) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)

  function run(action: 'approve' | 'hide' | 'delete') {
    setError(null)
    startTransition(async () => {
      const res = await adminModerateReviewAction(reviewId, action)
      if (res && 'error' in res) {
        setError(res.error)
        return
      }
      router.refresh()
      setConfirmDelete(false)
    })
  }

  return (
    <div className="mt-4 pt-4 border-t border-cream-200 space-y-2">
      {error && (
        <div className="flex items-center gap-2 text-xs text-danger-700 bg-danger-50 rounded-lg px-3 py-2">
          <AlertTriangle className="h-3.5 w-3.5" />
          {error}
        </div>
      )}

      <div className="flex items-center gap-2 flex-wrap">
        {currentStatus !== 'approved' && (
          <button
            type="button"
            onClick={() => run('approve')}
            disabled={isPending}
            className="inline-flex items-center gap-1.5 rounded-full border border-success-300 bg-success-50 text-success-700 px-3 py-1.5 text-xs font-medium hover:bg-success-100 disabled:opacity-40 transition-colors"
          >
            {isPending ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Eye className="h-3.5 w-3.5" />
            )}
            Approuver
          </button>
        )}

        {currentStatus !== 'hidden' && (
          <button
            type="button"
            onClick={() => run('hide')}
            disabled={isPending}
            className="inline-flex items-center gap-1.5 rounded-full border border-cream-300 bg-white text-ink-700 px-3 py-1.5 text-xs font-medium hover:border-ink-400 disabled:opacity-40 transition-colors"
          >
            {isPending ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <EyeOff className="h-3.5 w-3.5" />
            )}
            Masquer
          </button>
        )}

        {!confirmDelete ? (
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            disabled={isPending}
            className="inline-flex items-center gap-1.5 rounded-full border border-danger-200 bg-white text-danger-700 px-3 py-1.5 text-xs font-medium hover:bg-danger-50 disabled:opacity-40 transition-colors ml-auto"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Supprimer
          </button>
        ) : (
          <div className="flex items-center gap-2 ml-auto">
            <span className="text-xs text-ink-600">
              Supprimer définitivement ?
            </span>
            <button
              type="button"
              onClick={() => run('delete')}
              disabled={isPending}
              className="inline-flex items-center gap-1.5 rounded-full bg-danger-600 text-white px-3 py-1.5 text-xs font-medium hover:bg-danger-700 disabled:opacity-40 transition-colors"
            >
              {isPending ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Suppression...
                </>
              ) : (
                'Confirmer'
              )}
            </button>
            <button
              type="button"
              onClick={() => setConfirmDelete(false)}
              disabled={isPending}
              className="text-xs text-ink-600 hover:text-ink-900"
            >
              Annuler
            </button>
          </div>
        )}
      </div>
    </div>
  )
}