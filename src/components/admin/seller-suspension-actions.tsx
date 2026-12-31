'use client'

import { useState, useTransition } from 'react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Alert } from '@/components/ui/alert'
import {
  suspendSellerAction,
  reactivateSellerAction,
} from '@/actions/admin'

interface Props {
  sellerId: string
  status: 'approved' | 'suspended'
}

export function SellerSuspensionActions({ sellerId, status }: Props) {
  const [mode, setMode] = useState<'idle' | 'suspend'>('idle')
  const [reason, setReason] = useState('')
  const [feedback, setFeedback] = useState<{
    type: 'error' | 'success'
    msg: string
  } | null>(null)
  const [isPending, startTransition] = useTransition()

  function handleSuspend() {
    if (!reason.trim()) {
      setFeedback({ type: 'error', msg: 'Indiquez un motif de suspension' })
      return
    }
    startTransition(async () => {
      const res = await suspendSellerAction(sellerId, reason)
      if (res?.error) setFeedback({ type: 'error', msg: res.error })
      else if (res?.success) {
        setFeedback({ type: 'success', msg: res.success })
        setMode('idle')
        setReason('')
      }
    })
  }

  function handleReactivate() {
    startTransition(async () => {
      const res = await reactivateSellerAction(sellerId)
      if (res?.error) setFeedback({ type: 'error', msg: res.error })
      else if (res?.success) {
        setFeedback({ type: 'success', msg: res.success })
      }
    })
  }

  return (
    <div className="space-y-3">
      {feedback && (
        <Alert variant={feedback.type === 'error' ? 'danger' : 'success'}>
          {feedback.msg}
        </Alert>
      )}

      {status === 'approved' &&
        (mode === 'idle' ? (
          <Button
            variant="outline"
            onClick={() => setMode('suspend')}
            disabled={isPending}
            size="sm"
          >
            Suspendre la boutique
          </Button>
        ) : (
          <div className="space-y-2">
            <Textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Motif de la suspension (visible par le vendeur)..."
              rows={3}
            />
            <div className="flex gap-2">
              <Button
                variant="danger"
                onClick={handleSuspend}
                disabled={isPending}
                size="sm"
              >
                {isPending ? 'En cours...' : 'Confirmer la suspension'}
              </Button>
              <Button
                variant="ghost"
                onClick={() => {
                  setMode('idle')
                  setReason('')
                }}
                disabled={isPending}
                size="sm"
              >
                Annuler
              </Button>
            </div>
          </div>
        ))}

      {status === 'suspended' && (
        <Button onClick={handleReactivate} disabled={isPending} size="sm">
          {isPending ? 'En cours...' : 'Réactiver la boutique'}
        </Button>
      )}
    </div>
  )
}