'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { XCircle, Loader2, AlertCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Alert } from '@/components/ui/alert'
import { cancelOrderAction } from '@/actions/orders-client'

interface Props {
  orderId: string
}

export function CancelOrderButton({ orderId }: Props) {
  const router = useRouter()
  const [confirming, setConfirming] = useState(false)
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  function handleConfirm() {
    setError(null)
    startTransition(async () => {
      const res = await cancelOrderAction(orderId)
      if (res && 'error' in res) {
        setError(res.error)
      } else {
        router.refresh()
      }
    })
  }

  if (error) {
    return (
      <Alert variant="danger">
        {error}
      </Alert>
    )
  }

  if (!confirming) {
    return (
      <Button
        type="button"
        variant="outline"
        onClick={() => setConfirming(true)}
        className="text-danger-700 border-danger-200 hover:bg-danger-50 hover:border-danger-300"
      >
        <XCircle className="h-4 w-4" />
        Annuler ma commande
      </Button>
    )
  }

  return (
    <div className="rounded-lg border border-danger-200 bg-danger-50 p-4 space-y-3">
      <div className="flex items-start gap-3">
        <AlertCircle className="h-5 w-5 text-danger-600 shrink-0 mt-0.5" />
        <div className="text-sm">
          <p className="font-semibold text-danger-900">
            Confirmer l&apos;annulation ?
          </p>
          <p className="text-danger-700 mt-0.5">
            Cette action est définitive. La boutique sera notifiée. Vous
            pourrez repasser commande à tout moment.
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="danger"
          onClick={handleConfirm}
          disabled={isPending}
          size="sm"
        >
          {isPending ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Annulation...
            </>
          ) : (
            'Oui, annuler'
          )}
        </Button>
        <Button
          type="button"
          variant="ghost"
          onClick={() => setConfirming(false)}
          disabled={isPending}
          size="sm"
        >
          Non, garder
        </Button>
      </div>
    </div>
  )
}