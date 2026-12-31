'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { XCircle, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Alert } from '@/components/ui/alert'
import { adminCancelOrderAction } from '@/actions/admin-orders'

export function AdminOrderActions({ orderId }: { orderId: string }) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [mode, setMode] = useState<'idle' | 'cancel'>('idle')
  const [reason, setReason] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  function handleCancel() {
    if (!reason.trim()) {
      setError('Motif requis')
      return
    }
    setError(null)
    startTransition(async () => {
      const res = await adminCancelOrderAction(orderId, reason)
      if (res && 'error' in res) setError(res.error)
      else {
        setSuccess('Commande annulée')
        setMode('idle')
        router.refresh()
      }
    })
  }

  return (
    <div className="space-y-3">
      {error && <Alert variant="danger">{error}</Alert>}
      {success && <Alert variant="success">{success}</Alert>}

      {mode === 'idle' ? (
        <Button
          variant="outline"
          size="sm"
          onClick={() => setMode('cancel')}
          className="text-danger-600 border-danger-200 hover:bg-danger-50"
        >
          <XCircle className="h-4 w-4" />
          Annuler la commande
        </Button>
      ) : (
        <div className="space-y-2 p-4 rounded-lg border border-danger-200 bg-danger-50">
          <Textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Motif de l'annulation (visible par le client)..."
            rows={3}
          />
          <div className="flex gap-2">
            <Button
              variant="danger"
              size="sm"
              onClick={handleCancel}
              disabled={isPending || !reason.trim()}
            >
              {isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                'Confirmer l\u2019annulation'
              )}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setMode('idle')
                setReason('')
                setError(null)
              }}
              disabled={isPending}
            >
              Annuler
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}