'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  Flag,
  CheckCircle2,
  XCircle,
  Eye,
  Trash2,
  Loader2,
  ShieldOff,
  ChevronLeft,
  ChevronRight,
  User as UserIcon,
  Store as StoreIcon,
  AlertTriangle,
  ExternalLink,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import {
  adminMarkStoreReportReviewedAction,
  adminResolveStoreReportAction,
  adminDeleteStoreReportAction,
} from '@/actions/store-reports'
import {
  STORE_REPORT_CATEGORY_LABELS,
  type StoreReportCategory,
} from '@/lib/store-reports'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'

type SortKey = 'recent' | 'oldest'
type StatusKey = 'all' | 'pending' | 'reviewed' | 'resolved' | 'dismissed'

interface Props {
  reports: any[]
  page: number
  totalPages: number
  total: number
  sort: SortKey
  status: StatusKey
  statusCounts: Record<string, number>
}

const statusLabels: Record<string, string> = {
  pending: 'En attente',
  reviewed: 'Vu',
  resolved: 'Résolu',
  dismissed: 'Rejeté',
}

const statusColors: Record<string, string> = {
  pending: 'bg-warning-50 text-warning-700',
  reviewed: 'bg-info-50 text-info-700',
  resolved: 'bg-success-50 text-success-700',
  dismissed: 'bg-cream-200 text-ink-600',
}

function buildUrl(opts: { page?: number; sort?: SortKey; status?: StatusKey }) {
  const sp = new URLSearchParams()
  if (opts.page && opts.page > 1) sp.set('page', String(opts.page))
  if (opts.sort && opts.sort !== 'recent') sp.set('sort', opts.sort)
  if (opts.status && opts.status !== 'pending') sp.set('status', opts.status)
  const q = sp.toString()
  return q ? `/admin/signalements?${q}` : '/admin/signalements'
}

export function AdminStoreReportsManager({
  reports,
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
              ['pending', 'En attente'],
              ['reviewed', 'Vus'],
              ['resolved', 'Résolus'],
              ['dismissed', 'Rejetés'],
              ['all', 'Tous'],
            ] as const
          ).map(([key, label]) => (
            <Link
              key={key}
              href={buildUrl({ status: key, sort, page: 1 })}
              scroll={false}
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
            ] as const
          ).map(([key, label]) => (
            <Link
              key={key}
              href={buildUrl({ sort: key, status, page: 1 })}
              scroll={false}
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
            Aucun signalement pour ce filtre.
          </p>
        </div>
      ) : (
        <ul className="space-y-3">
          {reports.map((r: any) => {
            const store = r.stores
            const reporter = r.reporter
            const catLabel =
              STORE_REPORT_CATEGORY_LABELS[r.category as StoreReportCategory] ??
              r.category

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
                        'h-9 w-9 shrink-0 rounded-full flex items-center justify-center shadow-sm',
                        r.status === 'pending' &&
                          'bg-warning-100 text-warning-700',
                        r.status === 'reviewed' && 'bg-info-100 text-info-700',
                        r.status === 'resolved' &&
                          'bg-success-100 text-success-700',
                        r.status === 'dismissed' &&
                          'bg-cream-200 text-ink-600'
                      )}
                    >
                      <Flag className="h-4 w-4" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center flex-wrap gap-2">
                        <span className="text-sm font-semibold text-ink-900">
                          {catLabel}
                        </span>
                        <span
                          className={cn(
                            'inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium',
                            statusColors[r.status] ??
                              'bg-cream-200 text-ink-600'
                          )}
                        >
                          {statusLabels[r.status] ?? r.status}
                        </span>
                        <span className="text-xs text-ink-400 ml-auto shrink-0">
                          {new Date(r.created_at).toLocaleDateString('fr-FR', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </span>
                      </div>

                      {/* Boutique + reporter */}
                      <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-500">
                        {store && (
                          <span className="inline-flex items-center gap-1">
                            <StoreIcon className="h-3 w-3" />
                            <Link
                              href={`/boutiques/${store.slug}`}
                              target="_blank"
                              className="font-medium text-berry-700 hover:underline inline-flex items-center gap-0.5"
                            >
                              {store.name}
                              <ExternalLink className="h-2.5 w-2.5" />
                            </Link>
                            {!store.is_active && (
                              <span className="ml-1 inline-flex items-center rounded-full bg-danger-50 text-danger-700 px-1.5 py-0.5 text-[10px] font-medium">
                                Masquée
                              </span>
                            )}
                          </span>
                        )}
                        {reporter && (
                          <span className="inline-flex items-center gap-1">
                            <UserIcon className="h-3 w-3" />
                            {reporter.email}
                          </span>
                        )}
                      </div>

                      {/* Raison */}
                      {r.reason && (
                        <p className="mt-3 text-sm text-ink-700 leading-relaxed whitespace-pre-line">
                          {r.reason}
                        </p>
                      )}

                      {/* Note de résolution */}
                      {r.resolution_note && (
                        <div className="mt-3 rounded-lg bg-cream-50 border border-cream-200 p-3 text-xs text-ink-600">
                          <strong className="text-ink-900">
                            Note de décision :
                          </strong>{' '}
                          {r.resolution_note}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <ReportActions
                    reportId={r.id}
                    status={r.status}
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
            href={buildUrl({
              page: Math.min(totalPages, page + 1),
              sort,
              status,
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
  )
}

// ============================================================
// Actions par signalement
// ============================================================

function ReportActions({
  reportId,
  status,
}: {
  reportId: string
  status: string
}) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const [mode, setMode] = useState<'idle' | 'resolve' | 'dismiss' | 'delete'>(
    'idle'
  )
  const [note, setNote] = useState('')
  const [suspendStore, setSuspendStore] = useState(false)

  function run(fn: () => Promise<any>) {
    setError(null)
    startTransition(async () => {
      const res = await fn()
      if (res && 'error' in res) {
        setError(res.error)
        return
      }
      router.refresh()
      setMode('idle')
      setNote('')
      setSuspendStore(false)
    })
  }

  return (
    <div className="mt-4 pt-4 border-t border-cream-200 space-y-3">
      {error && (
        <div className="flex items-center gap-2 text-xs text-danger-700 bg-danger-50 rounded-lg px-3 py-2">
          <AlertTriangle className="h-3.5 w-3.5" />
          {error}
        </div>
      )}

      {/* Ligne d'actions principales */}
      {mode === 'idle' && (
        <div className="flex items-center gap-2 flex-wrap">
          {status === 'pending' && (
            <button
              type="button"
              onClick={() => run(() => adminMarkStoreReportReviewedAction(reportId))}
              disabled={isPending}
              className="inline-flex items-center gap-1.5 rounded-full border border-info-300 bg-info-50 text-info-700 px-3 py-1.5 text-xs font-medium hover:bg-info-100 disabled:opacity-40 transition-colors"
            >
              {isPending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Eye className="h-3.5 w-3.5" />
              )}
              Marquer comme vu
            </button>
          )}

          {(status === 'pending' || status === 'reviewed') && (
            <>
              <button
                type="button"
                onClick={() => setMode('resolve')}
                disabled={isPending}
                className="inline-flex items-center gap-1.5 rounded-full border border-success-300 bg-success-50 text-success-700 px-3 py-1.5 text-xs font-medium hover:bg-success-100 disabled:opacity-40 transition-colors"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Résoudre
              </button>
              <button
                type="button"
                onClick={() => setMode('dismiss')}
                disabled={isPending}
                className="inline-flex items-center gap-1.5 rounded-full border border-cream-300 bg-white text-ink-700 px-3 py-1.5 text-xs font-medium hover:border-ink-400 disabled:opacity-40 transition-colors"
              >
                <XCircle className="h-3.5 w-3.5" />
                Rejeter
              </button>
            </>
          )}

          {(status === 'resolved' || status === 'dismissed') && (
            <button
              type="button"
              onClick={() => setMode('delete')}
              disabled={isPending}
              className="inline-flex items-center gap-1.5 rounded-full border border-danger-200 bg-white text-danger-700 px-3 py-1.5 text-xs font-medium hover:bg-danger-50 disabled:opacity-40 transition-colors ml-auto"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Supprimer
            </button>
          )}
        </div>
      )}

      {/* Mode résoudre */}
      {mode === 'resolve' && (
        <div className="rounded-lg bg-cream-50 border border-cream-200 p-3 space-y-3">
          <div>
            <Label htmlFor={`note-${reportId}`} className="text-xs">
              Note de décision (optionnel)
            </Label>
            <Textarea
              id={`note-${reportId}`}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={2}
              maxLength={2000}
              placeholder="Expliquez votre décision..."
            />
          </div>

          <label className="flex items-start gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={suspendStore}
              onChange={(e) => setSuspendStore(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-cream-400 text-danger-600 focus:ring-danger-500"
            />
            <span className="text-xs">
              <span className="font-medium text-ink-900 flex items-center gap-1">
                <ShieldOff className="h-3.5 w-3.5 text-danger-600" />
                Suspendre la boutique
              </span>
              <span className="block text-ink-500 mt-0.5">
                La boutique sera masquée aux clients et le vendeur recevra une
                notification. Action irréversible depuis ici.
              </span>
            </span>
          </label>

          <div className="flex items-center gap-2 justify-end">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setMode('idle')
                setNote('')
                setSuspendStore(false)
              }}
              disabled={isPending}
            >
              Annuler
            </Button>
            <Button
              type="button"
              size="sm"
              variant={suspendStore ? 'danger' : 'primary'}
              onClick={() =>
                run(() =>
                  adminResolveStoreReportAction({
                    reportId,
                    decision: 'resolved',
                    suspend_store: suspendStore,
                    suspension_reason: suspendStore ? note : undefined,
                    note: note || undefined,
                  })
                )
              }
              disabled={isPending}
            >
              {isPending ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Traitement...
                </>
              ) : suspendStore ? (
                <>
                  <ShieldOff className="h-3.5 w-3.5" />
                  Résoudre + suspendre
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Résoudre
                </>
              )}
            </Button>
          </div>
        </div>
      )}

      {/* Mode rejeter */}
      {mode === 'dismiss' && (
        <div className="rounded-lg bg-cream-50 border border-cream-200 p-3 space-y-3">
          <div>
            <Label htmlFor={`note-dismiss-${reportId}`} className="text-xs">
              Raison du rejet (optionnel)
            </Label>
            <Textarea
              id={`note-dismiss-${reportId}`}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={2}
              maxLength={2000}
              placeholder="Pourquoi rejeter ce signalement ?"
            />
          </div>

          <div className="flex items-center gap-2 justify-end">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setMode('idle')
                setNote('')
              }}
              disabled={isPending}
            >
              Annuler
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() =>
                run(() =>
                  adminResolveStoreReportAction({
                    reportId,
                    decision: 'dismissed',
                    note: note || undefined,
                  })
                )
              }
              disabled={isPending}
            >
              {isPending ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Rejet...
                </>
              ) : (
                <>
                  <XCircle className="h-3.5 w-3.5" />
                  Confirmer le rejet
                </>
              )}
            </Button>
          </div>
        </div>
      )}

      {/* Mode suppression */}
      {mode === 'delete' && (
        <div className="flex items-center gap-2 justify-end">
          <span className="text-xs text-ink-600">
            Supprimer définitivement ce signalement ?
          </span>
          <Button
            type="button"
            variant="danger"
            size="sm"
            onClick={() => run(() => adminDeleteStoreReportAction(reportId))}
            disabled={isPending}
          >
            {isPending ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Suppression...
              </>
            ) : (
              'Confirmer'
            )}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setMode('idle')}
            disabled={isPending}
          >
            Annuler
          </Button>
        </div>
      )}
    </div>
  )
}