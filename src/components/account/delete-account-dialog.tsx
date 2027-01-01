'use client'

import { useActionState, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Trash2, AlertTriangle, Loader2, XCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Alert } from '@/components/ui/alert'
import {
  deleteAccountAction,
  getMyDeletionBlockersAction,
  type AccountState,
  type MyDeletionBlockers,
} from '@/actions/account'

type BlockersData = Exclude<MyDeletionBlockers, { error: string }>

export function DeleteAccountDialog() {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [state, formAction, pending] = useActionState<AccountState, FormData>(
    deleteAccountAction,
    null
  )

  const [blockers, setBlockers] = useState<BlockersData | null>(null)
  const [loadingBlockers, setLoadingBlockers] = useState(false)

  // Redirection après succès
  useEffect(() => {
    if (state && 'success' in state) {
      const timer = setTimeout(() => {
        router.push('/?account_deleted=1')
        router.refresh()
      }, 2500)
      return () => clearTimeout(timer)
    }
  }, [state, router])

  // Charge les bloqueurs à l'ouverture
  useEffect(() => {
    if (!open || blockers || loadingBlockers) return
    setLoadingBlockers(true)
    getMyDeletionBlockersAction().then((res) => {
      if ('error' in res) {
        setBlockers({
          can_delete: false,
          blockers: [res.error],
          auto_cancel_count: 0,
          is_seller: false,
        })
      } else {
        setBlockers(res)
      }
      setLoadingBlockers(false)
    })
  }, [open, blockers, loadingBlockers])

  function close() {
    setOpen(false)
    setBlockers(null)
  }

  // État initial : bouton
  if (!open) {
    return (
      <Button variant="danger" onClick={() => setOpen(true)}>
        <Trash2 className="h-4 w-4" />
        Supprimer mon compte
      </Button>
    )
  }

  // Succès
  if (state && 'success' in state) {
    return <Alert variant="success">✅ {state.success}</Alert>
  }

  // Chargement des bloqueurs
  if (loadingBlockers || !blockers) {
    return (
      <div className="rounded-lg border border-cream-300 bg-white p-6 flex items-center gap-2 text-sm text-ink-500">
        <Loader2 className="h-4 w-4 animate-spin" />
        Vérification des conditions de suppression…
      </div>
    )
  }

  // Bloqué
  if (!blockers.can_delete) {
    return (
      <div className="rounded-lg border border-danger-200 bg-danger-50 p-4 space-y-4">
        <div className="flex items-start gap-3">
          <XCircle className="h-5 w-5 text-danger-600 shrink-0 mt-0.5" />
          <div className="text-sm">
            <p className="font-semibold text-danger-900">
              Suppression impossible pour le moment
            </p>
            <p className="text-danger-700 mt-1 leading-relaxed">
              Réglez les points suivants avant de pouvoir supprimer votre
              compte :
            </p>
          </div>
        </div>

        <ul className="list-disc pl-5 text-sm text-danger-700 space-y-1">
          {blockers.blockers.map((b, i) => (
            <li key={i}>{b}</li>
          ))}
        </ul>

        <div className="flex gap-2">
          <Button type="button" variant="ghost" onClick={close}>
            Fermer
          </Button>
        </div>
      </div>
    )
  }

  // Prêt à supprimer
  return (
    <div className="rounded-lg border border-danger-200 bg-danger-50 p-4 space-y-4">
      <div className="flex items-start gap-3">
        <AlertTriangle className="h-5 w-5 text-danger-600 shrink-0 mt-0.5" />
        <div className="text-sm">
          <p className="font-semibold text-danger-900">
            Cette action est irréversible
          </p>
          <p className="text-danger-700 mt-1 leading-relaxed">
            Votre profil sera anonymisé et vous ne pourrez plus vous connecter.
            Vos commandes passées sont conservées pour des raisons comptables
            (obligation légale).
          </p>
          {blockers.auto_cancel_count > 0 && (
            <p className="text-amber-700 mt-2 leading-relaxed">
              {blockers.auto_cancel_count} commande(s) en attente non payée(s)
              seront annulées automatiquement.
            </p>
          )}
        </div>
      </div>

      {state && 'error' in state && (
        <Alert variant="danger">{state.error}</Alert>
      )}

      <form action={formAction} className="space-y-3">
        <div className="space-y-1.5">
          <Label htmlFor="reason">Raison (optionnel)</Label>
          <Textarea
            id="reason"
            name="reason"
            placeholder="Aidez-nous à nous améliorer..."
            rows={2}
            maxLength={500}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="confirmation" className="text-sm">
            Tapez <strong className="font-mono">SUPPRIMER</strong> pour
            confirmer
          </Label>
          <Input
            id="confirmation"
            name="confirmation"
            placeholder="SUPPRIMER"
            autoComplete="off"
            required
          />
        </div>

        <div className="flex gap-2">
          <Button type="submit" variant="danger" disabled={pending}>
            {pending ? 'Suppression...' : 'Confirmer la suppression'}
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={close}
            disabled={pending}
          >
            Annuler
          </Button>
        </div>
      </form>
    </div>
  )
}