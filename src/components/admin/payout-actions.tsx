'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Check, Trash2, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Alert } from '@/components/ui/alert'
import { markPayoutPaidAction, deletePayoutAction } from '@/actions/payouts'

interface PayoutActionsProps {
  payoutId: string
  status: string
}

export function PayoutActions({ payoutId, status }: PayoutActionsProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  function handleMarkPaid() {
    setError(null)
    startTransition(async () => {
      const res = await markPayoutPaidAction(payoutId)
      if (res && 'error' in res) setError(res.error)
      else router.refresh()
    })
  }

  function handleDelete() {
    setError(null)
    startTransition(async () => {
      const res = await deletePayoutAction(payoutId)
      if (res && 'error' in res) setError(res.error)
      else router.refresh()
    })
  }

  return (
    <div className="flex items-center gap-1 shrink-0">
      {error && (
        <div className="text-xs text-danger-600 mr-2 hidden sm:block">
          {error}
        </div>
      )}

      {status === 'pending' && (
        <>
          <Button
            type="button"
            size="sm"
            variant="primary"
            onClick={handleMarkPaid}
            disabled={isPending}
          >
            {isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Check className="h-4 w-4" />
            )}
            Marquer versé
          </Button>
          <Button
            type="button"
            size="icon"
            variant="ghost"
            onClick={handleDelete}
            disabled={isPending}
            className="text-danger-600 hover:bg-danger-50"
            aria-label="Supprimer"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </>
      )}
    </div>
  )
}