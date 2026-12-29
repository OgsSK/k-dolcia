'use client'

import { useState, useTransition } from 'react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Alert } from '@/components/ui/alert'
import { approveSellerAction, rejectSellerAction } from '@/actions/admin'

interface Props {
  sellerId: string
}

export function SellerApprovalActions({ sellerId }: Props) {
  const [mode, setMode] = useState<'idle' | 'reject'>('idle')
  const [reason, setReason] = useState('')
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; msg: string } | null>(null)
  const [isPending, startTransition] = useTransition()

  function handleApprove() {
    startTransition(async () => {
      const res = await approveSellerAction(sellerId)
      if (res?.error) setFeedback({ type: 'error', msg: res.error })
      else if (res?.success) setFeedback({ type: 'success', msg: res.success })
    })
  }

  function handleReject() {
    if (!reason.trim()) {
      setFeedback({ type: 'error', msg: 'Indiquez un motif de refus' })
      return
    }
    startTransition(async () => {
      const res = await rejectSellerAction(sellerId, reason)
      if (res?.error) setFeedback({ type: 'error', msg: res.error })
      else if (res?.success) {
        setFeedback({ type: 'success', msg: res.success })
        setMode('idle')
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

      {mode === 'idle' ? (
        <div className="flex gap-2">
          <Button onClick={handleApprove} disabled={isPending} size="sm">
            {isPending ? 'En cours...' : 'Approuver'}
          </Button>
          <Button
            variant="outline"
            onClick={() => setMode('reject')}
            disabled={isPending}
            size="sm"
          >
            Refuser
          </Button>
        </div>
      ) : (
        <div className="space-y-2">
          <Textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Motif du refus (visible par le vendeur)..."
            rows={3}
          />
          <div className="flex gap-2">
            <Button
              variant="danger"
              onClick={handleReject}
              disabled={isPending}
              size="sm"
            >
              Confirmer le refus
            </Button>
            <Button
              variant="ghost"
              onClick={() => { setMode('idle'); setReason('') }}
              disabled={isPending}
              size="sm"
            >
              Annuler
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}