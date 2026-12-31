'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { CheckCircle2, XCircle, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Alert } from '@/components/ui/alert'
import { approveSellerAction, rejectSellerAction } from '@/actions/admin'

interface SellerApprovalActionsProps {
  sellerId: string
}

export function SellerApprovalActions({
  sellerId,
}: SellerApprovalActionsProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [mode, setMode] = useState<'idle' | 'reject'>('idle')
  const [reason, setReason] = useState('')
  const [feedback, setFeedback] = useState<{
    type: 'error' | 'success'
    msg: string
  } | null>(null)

  function handleApprove() {
    setFeedback(null)
    startTransition(async () => {
      const res = await approveSellerAction(sellerId)
      if (res?.error) {
        setFeedback({ type: 'error', msg: res.error })
      } else if (res?.success) {
        setFeedback({ type: 'success', msg: res.success })
        router.refresh()
      }
    })
  }

  function handleReject() {
    if (!reason.trim()) {
      setFeedback({ type: 'error', msg: 'Indiquez un motif de refus' })
      return
    }
    setFeedback(null)
    startTransition(async () => {
      const res = await rejectSellerAction(sellerId, reason)
      if (res?.error) {
        setFeedback({ type: 'error', msg: res.error })
      } else if (res?.success) {
        setFeedback({ type: 'success', msg: res.success })
        setMode('idle')
        setReason('')
        router.refresh()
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
        <div className="flex gap-2 flex-wrap">
          <Button onClick={handleApprove} disabled={isPending} size="sm">
            {isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <CheckCircle2 className="h-4 w-4" />
            )}
            Approuver
          </Button>
          <Button
            variant="outline"
            onClick={() => setMode('reject')}
            disabled={isPending}
            size="sm"
            className="text-danger-600 border-danger-200 hover:bg-danger-50"
          >
            <XCircle className="h-4 w-4" />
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
          <div className="flex gap-2 flex-wrap">
            <Button
              variant="danger"
              onClick={handleReject}
              disabled={isPending || !reason.trim()}
              size="sm"
            >
              {isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <XCircle className="h-4 w-4" />
              )}
              Confirmer le refus
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                setMode('idle')
                setReason('')
                setFeedback(null)
              }}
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