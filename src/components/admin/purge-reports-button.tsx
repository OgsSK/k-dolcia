'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Trash2, Loader2, AlertTriangle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { adminPurgeResolvedStoreReportsAction } from '@/actions/store-reports'

interface Props {
  totalResolved: number
}

export function PurgeReportsButton({ totalResolved }: Props) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [days, setDays] = useState(30)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<number | null>(null)
  const [isPending, startTransition] = useTransition()

  function handlePurge() {
    setError(null)
    startTransition(async () => {
      const res = await adminPurgeResolvedStoreReportsAction({
        olderThanDays: days,
      })
      if ('error' in res) {
        setError(res.error)
        return
      }
      setSuccess(res.deleted)
      router.refresh()
    })
  }

  if (success !== null) {
    return (
      <div className="text-xs text-ink-600 flex items-center gap-2">
        {success === 0
          ? 'Aucun signalement à purger.'
          : `${success} signalement${success > 1 ? 's' : ''} supprimé${success > 1 ? 's' : ''}.`}
      </div>
    )
  }

  if (!open) {
    return (
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => setOpen(true)}
        disabled={totalResolved === 0}
      >
        <Trash2 className="h-3.5 w-3.5" />
        Purger les anciens traités
      </Button>
    )
  }

  return (
    <div className="rounded-xl border border-danger-200 bg-danger-50/50 p-3 space-y-2">
      <div className="flex items-start gap-2 text-xs">
        <AlertTriangle className="h-3.5 w-3.5 text-danger-600 shrink-0 mt-0.5" />
        <div>
          <p className="font-medium text-danger-900">
            Supprimer les signalements traités
          </p>
          <p className="text-danger-700">
            Les signalements « résolu » ou « rejeté » de plus de{' '}
            <input
              type="number"
              min={1}
              max={365}
              value={days}
              onChange={(e) => setDays(Math.max(1, parseInt(e.target.value, 10) || 30))}
              className="w-14 inline-block rounded border border-danger-300 px-1 py-0.5 text-center"
            />{' '}
            jours seront définitivement supprimés.
          </p>
        </div>
      </div>

      {error && <p className="text-xs text-danger-700">{error}</p>}

      <div className="flex items-center gap-2 justify-end">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => setOpen(false)}
          disabled={isPending}
        >
          Annuler
        </Button>
        <Button
          type="button"
          variant="danger"
          size="sm"
          onClick={handlePurge}
          disabled={isPending}
        >
          {isPending ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Purge...
            </>
          ) : (
            <>
              <Trash2 className="h-3.5 w-3.5" />
              Confirmer la purge
            </>
          )}
        </Button>
      </div>
    </div>
  )
}