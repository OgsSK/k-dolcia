// src/components/seller/store-danger-zone.tsx

'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import {
  AlertTriangle,
  Eye,
  EyeOff,
  Pause,
  Play,
  Trash2,
  Loader2,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Alert } from '@/components/ui/alert'
import {
  setStorePausedAction,
  setStoreHiddenAction,
  deleteStoreAction,
} from '@/actions/store-lifecycle'

interface Blockers {
  can_delete: boolean
  commission_due: number
  active_orders: number
  pending_orders_paid: number
  pending_orders_unpaid: number
  open_refunds: number
  pending_payouts: number
}

interface StoreDangerZoneProps {
  store: {
    id: string
    name: string
    slug: string
    is_active: boolean
    is_manually_closed: boolean
  }
  blockers: Blockers
}

function formatFcfa(n: number): string {
  return `${Number(n ?? 0).toLocaleString('fr-FR')} FCFA`
}

export function StoreDangerZone({ store, blockers }: StoreDangerZoneProps) {
  const router = useRouter()

  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const [pendingPause, startPause] = useTransition()
  const [pendingHide, startHide] = useTransition()
  const [pendingDelete, startDelete] = useTransition()

  const [deleteOpen, setDeleteOpen] = useState(false)
  const [confirmName, setConfirmName] = useState('')
  const [reason, setReason] = useState('')

  const isPaused = store.is_manually_closed
  const isHidden = !store.is_active

  function handlePause(next: boolean) {
    setError(null)
    setSuccess(null)
    startPause(async () => {
      const res = await setStorePausedAction(store.id, next)
      if (!res) return
      if ('error' in res) setError(res.error)
      else {
        setSuccess(res.success)
        router.refresh()
      }
    })
  }

  function handleHide(next: boolean) {
    setError(null)
    setSuccess(null)
    startHide(async () => {
      const res = await setStoreHiddenAction(store.id, next)
      if (!res) return
      if ('error' in res) setError(res.error)
      else {
        setSuccess(res.success)
        router.refresh()
      }
    })
  }

  function handleDelete() {
    setError(null)
    setSuccess(null)
    startDelete(async () => {
      const res = await deleteStoreAction(store.id, confirmName, reason)
      if (!res) return
      if ('error' in res) {
        setError(res.error)
        return
      }
      setSuccess(res.success)
      setDeleteOpen(false)

      // ✅ Si l'action a downgradé le vendeur (dernière boutique supprimée),
      //    elle renvoie redirectTo = '/'. Sinon on reste sur /vendeur.
      const redirectTo =
        'redirectTo' in res && typeof res.redirectTo === 'string'
          ? res.redirectTo
          : '/vendeur?store_deleted=1'

      setTimeout(() => {
        router.push(redirectTo)
        router.refresh()
      }, 1500)
    })
  }

  const deleteBlockers: string[] = []
  if (blockers.commission_due > 0) {
    deleteBlockers.push(
      `Commission impayée : ${formatFcfa(blockers.commission_due)}`
    )
  }
  if (blockers.active_orders > 0) {
    deleteBlockers.push(`${blockers.active_orders} commande(s) en cours`)
  }
  if (blockers.pending_orders_paid > 0) {
    deleteBlockers.push(
      `${blockers.pending_orders_paid} commande(s) en attente déjà payée(s)`
    )
  }
  if (blockers.open_refunds > 0) {
    deleteBlockers.push(`${blockers.open_refunds} remboursement(s) ouvert(s)`)
  }
  if (blockers.pending_payouts > 0) {
    deleteBlockers.push(`${blockers.pending_payouts} versement(s) en attente`)
  }

  return (
    <section className="rounded-xl border border-cream-300 bg-white p-6 space-y-6">
      <header>
        <h2 className="font-serif text-xl font-semibold text-ink-900">
          Zone dangereuse
        </h2>
        <p className="mt-1 text-sm text-ink-500">
          Actions sensibles sur votre boutique. Réfléchissez avant de continuer.
        </p>
      </header>

      {error && <Alert variant="danger">{error}</Alert>}
      {success && <Alert variant="success">{success}</Alert>}

      {/* Pause */}
      <div className="flex items-start justify-between gap-4 pb-4 border-b border-cream-200">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            {isPaused ? (
              <Play className="h-4 w-4 text-ink-500" />
            ) : (
              <Pause className="h-4 w-4 text-ink-500" />
            )}
            <h3 className="text-sm font-semibold text-ink-900">
              {isPaused
                ? 'Boutique en pause'
                : 'Mettre la boutique en pause'}
            </h3>
          </div>
          <p className="mt-1 text-xs text-ink-500 max-w-md leading-relaxed">
            {isPaused
              ? 'Votre boutique reste visible sur le marketplace mais ne prend plus de commandes. Les commissions déjà dues continuent à être suivies normalement.'
              : 'Votre boutique reste visible, mais les clients ne peuvent plus commander. Réactivable à tout moment. Les commissions déjà engagées ne sont pas affectées.'}
          </p>
        </div>
        <Button
          type="button"
          size="sm"
          variant={isPaused ? 'primary' : 'outline'}
          onClick={() => handlePause(!isPaused)}
          disabled={pendingPause || isHidden}
          title={
            isHidden
              ? 'Rendez d’abord la boutique visible pour pouvoir la gérer'
              : undefined
          }
        >
          {pendingPause ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : isPaused ? (
            'Réactiver'
          ) : (
            'Mettre en pause'
          )}
        </Button>
      </div>

      {/* Hide */}
      <div className="flex items-start justify-between gap-4 pb-4 border-b border-cream-200">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            {isHidden ? (
              <Eye className="h-4 w-4 text-ink-500" />
            ) : (
              <EyeOff className="h-4 w-4 text-ink-500" />
            )}
            <h3 className="text-sm font-semibold text-ink-900">
              {isHidden ? 'Boutique masquée' : 'Masquer du marketplace'}
            </h3>
          </div>
          <p className="mt-1 text-xs text-ink-500 max-w-md leading-relaxed">
            {isHidden
              ? 'Votre boutique n’apparaît plus sur le marketplace. Vous pouvez la rendre visible à tout moment.'
              : 'Votre boutique disparaît des listings, des recherches et des pages catégories. Les commandes déjà en cours ne sont pas affectées.'}
          </p>
        </div>
        <Button
          type="button"
          size="sm"
          variant={isHidden ? 'primary' : 'outline'}
          onClick={() => handleHide(!isHidden)}
          disabled={pendingHide}
        >
          {pendingHide ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : isHidden ? (
            'Rendre visible'
          ) : (
            'Masquer'
          )}
        </Button>
      </div>

      {/* Delete */}
      <div className="pt-2">
        {!deleteOpen ? (
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <Trash2 className="h-4 w-4 text-danger-600" />
                <h3 className="text-sm font-semibold text-danger-700">
                  Supprimer définitivement ma boutique
                </h3>
              </div>
              <p className="mt-1 text-xs text-ink-500 max-w-md leading-relaxed">
                Irréversible. Votre boutique n’apparaîtra plus. Vos commandes
                passées sont conservées pour l’historique comptable.
                {blockers.pending_orders_unpaid > 0 && (
                  <span className="block mt-1 text-amber-700">
                    {blockers.pending_orders_unpaid} commande(s) en attente non
                    payée(s) seront annulées automatiquement.
                  </span>
                )}
              </p>
            </div>
            <Button
              type="button"
              size="sm"
              variant="danger"
              onClick={() => setDeleteOpen(true)}
              disabled={!blockers.can_delete}
              title={
                !blockers.can_delete
                  ? 'Des bloqueurs empêchent la suppression'
                  : undefined
              }
            >
              <Trash2 className="h-3.5 w-3.5" />
              Supprimer
            </Button>
          </div>
        ) : (
          <div className="rounded-lg border border-danger-200 bg-danger-50 p-4 space-y-3">
            <div className="flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 text-danger-600 shrink-0 mt-0.5" />
              <div className="text-sm">
                <p className="font-semibold text-danger-900">
                  Suppression irréversible
                </p>
                <p className="text-danger-700 mt-1 leading-relaxed">
                  Tapez le nom exact de votre boutique (
                  <strong className="font-mono">{store.name}</strong>) pour
                  confirmer.
                </p>
              </div>
            </div>

            {!blockers.can_delete && (
              <div className="rounded-md bg-white border border-danger-200 p-3 text-xs space-y-1">
                <p className="font-semibold text-danger-700">
                  Suppression impossible pour le moment :
                </p>
                <ul className="list-disc pl-5 text-danger-700 space-y-0.5">
                  {deleteBlockers.map((b, i) => (
                    <li key={i}>{b}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="confirmStoreName" className="text-sm">
                Nom de la boutique
              </Label>
              <Input
                id="confirmStoreName"
                value={confirmName}
                onChange={(e) => setConfirmName(e.target.value)}
                placeholder={store.name}
                autoComplete="off"
                disabled={!blockers.can_delete}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="deleteReason" className="text-sm">
                Raison (optionnel)
              </Label>
              <Textarea
                id="deleteReason"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                rows={2}
                maxLength={500}
                placeholder="Pourquoi supprimez-vous votre boutique ?"
              />
            </div>

            <div className="flex gap-2">
              <Button
                type="button"
                variant="danger"
                disabled={
                  pendingDelete ||
                  !blockers.can_delete ||
                  confirmName.trim() !== store.name
                }
                onClick={handleDelete}
              >
                {pendingDelete ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  'Confirmer la suppression'
                )}
              </Button>
              <Button
                type="button"
                variant="ghost"
                onClick={() => {
                  setDeleteOpen(false)
                  setConfirmName('')
                  setReason('')
                }}
                disabled={pendingDelete}
              >
                Annuler
              </Button>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}