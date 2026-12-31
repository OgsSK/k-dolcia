'use client'

import { useTransition } from 'react'
import { useRouter } from 'next/navigation'
import {
  Loader2,
  Power,
  PowerOff,
  Trash2,
  Send,
  Star,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  suspendDriverAction,
  reactivateDriverAction,
  deleteDriverAction,
  resendDriverInvitationAction,
} from '@/actions/drivers'
import { setPrimaryDriverAction } from '@/actions/driver-assign'

interface Props {
  driver: {
    id: string
    is_active: boolean
    is_suspended: boolean
    is_primary: boolean
  }
}

export function DriverRowActions({ driver }: Props) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

  function run(
    action: (input: { driverId: string }) => Promise<any>,
    confirmMessage?: string
  ) {
    if (confirmMessage && !window.confirm(confirmMessage)) return
    startTransition(async () => {
      const res = await action({ driverId: driver.id })
      if (res && 'error' in res) {
        alert(res.error)
        return
      }
      router.refresh()
    })
  }

  function togglePrimary() {
    startTransition(async () => {
      const res = await setPrimaryDriverAction({
        driverId: driver.id,
        makePrimary: !driver.is_primary,
      })
      if (res && 'error' in res) {
        alert(res.error)
        return
      }
      router.refresh()
    })
  }

  // Invitation en attente (pas encore activée)
  if (!driver.is_active) {
    return (
      <div className="flex gap-1.5 flex-wrap">
        <Button
          size="sm"
          variant="outline"
          disabled={isPending}
          onClick={() => run(resendDriverInvitationAction)}
        >
          {isPending ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Send className="h-3.5 w-3.5" />
          )}
          Renvoyer
        </Button>
        <Button
          size="sm"
          variant="ghost"
          disabled={isPending}
          onClick={() =>
            run(deleteDriverAction, 'Supprimer cette invitation ?')
          }
        >
          <Trash2 className="h-3.5 w-3.5" />
          Supprimer
        </Button>
      </div>
    )
  }

  const canBePrimary = driver.is_active && !driver.is_suspended

  return (
    <div className="flex gap-1.5 flex-wrap">
      {canBePrimary && (
        <Button
          size="sm"
          variant={driver.is_primary ? 'default' : 'outline'}
          disabled={isPending}
          onClick={togglePrimary}
          title={
            driver.is_primary
              ? 'Retirer le statut de livreur phare'
              : 'Définir comme livreur phare (assigné en priorité)'
          }
        >
          <Star
            className={
              driver.is_primary
                ? 'h-3.5 w-3.5 fill-yellow-400 text-yellow-400'
                : 'h-3.5 w-3.5'
            }
          />
          {driver.is_primary ? 'Phare' : 'Définir phare'}
        </Button>
      )}

      {driver.is_suspended ? (
        <Button
          size="sm"
          variant="outline"
          disabled={isPending}
          onClick={() => run(reactivateDriverAction)}
        >
          <Power className="h-3.5 w-3.5 text-success-600" />
          Réactiver
        </Button>
      ) : (
        <Button
          size="sm"
          variant="outline"
          disabled={isPending}
          onClick={() =>
            run(
              suspendDriverAction,
              'Suspendre ce livreur ? Il ne pourra plus recevoir de commandes.'
            )
          }
        >
          <PowerOff className="h-3.5 w-3.5 text-warning-600" />
          Suspendre
        </Button>
      )}
      <Button
        size="sm"
        variant="ghost"
        disabled={isPending}
        onClick={() =>
          run(
            deleteDriverAction,
            'Supprimer définitivement ce livreur ?'
          )
        }
      >
        <Trash2 className="h-3.5 w-3.5" />
        Supprimer
      </Button>
    </div>
  )
}