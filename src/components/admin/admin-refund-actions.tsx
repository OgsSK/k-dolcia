'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Check, X, CheckCircle2, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Alert } from '@/components/ui/alert'
import {
  approveRefundAction,
  refuseRefundAction,
  processRefundAction,
} from '@/actions/refunds'

interface Props {
  refundId: string
  status: string
  amount: number
}

export function AdminRefundActions({ refundId, status, amount }: Props) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [mode, setMode] = useState<'idle' | 'refuse' | 'process'>('idle')
  const [reason, setReason] = useState('')
  const [reference, setReference] = useState('')
  const [error, setError] = useState<string | null>(null)

  function handleApprove() {
    setError(null)
    startTransition(async () => {
      const res = await approveRefundAction(refundId)
      if (res && 'error' in res) setError(res.error)
      else router.refresh()
    })
  }

  function handleRefuse() {
    if (!reason.trim()) {
      setError('Motif requis')
      return
    }
    setError(null)
    startTransition(async () => {
      const res = await refuseRefundAction(refundId, reason)
      if (res && 'error' in res) setError(res.error)
      else {
        setMode('idle')
        setReason('')
        router.refresh()
      }
    })
  }

  function handleProcess() {
    if (!reference.trim()) {
      setError('Référence requise')
      return
    }
    setError(null)
    startTransition(async () => {
      const res = await processRefundAction(refundId, reference)
      if (res && 'error' in res) setError(res.error)
      else {
        setMode('idle')
        setReference('')
        router.refresh()
      }
    })
  }

  return (
    <div className="space-y-3">
      {error && <Alert variant="danger">{error}</Alert>}

      {/* Pending → approve / refuse */}
      {status === 'pending' && mode === 'idle' && (
        <div className="flex gap-2 flex-wrap">
          <Button
            size="sm"
            onClick={handleApprove}
            disabled={isPending}
          >
            {isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Check className="h-4 w-4" />
            )}
            Approuver
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => setMode('refuse')}
            disabled={isPending}
            className="text-danger-600 border-danger-200 hover:bg-danger-50"
          >
            <X className="h-4 w-4" />
            Refuser
          </Button>
        </div>
      )}

      {mode === 'refuse' && (
        <div className="space-y-2 p-3 rounded-lg border border-danger-200 bg-danger-50">
          <Textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Motif du refus (visible par le client)..."
            rows={3}
            maxLength={500}
          />
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="danger"
              onClick={handleRefuse}
              disabled={isPending || !reason.trim()}
            >
              {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Confirmer'}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setMode('idle')
                setReason('')
              }}
              disabled={isPending}
            >
              Annuler
            </Button>
          </div>
        </div>
      )}

      {/* Approved → process */}
      {status === 'approved' && mode === 'idle' && (
        <Button size="sm" onClick={() => setMode('process')}>
          <CheckCircle2 className="h-4 w-4" />
          Marquer comme remboursé
        </Button>
      )}

      {mode === 'process' && (
        <div className="space-y-2 p-3 rounded-lg border border-success-200 bg-success-50">
          <p className="text-xs text-ink-600">
            Montant à rembourser :{' '}
            <strong className="tabular-nums">
              {amount.toLocaleString('fr-FR')} F
            </strong>
          </p>
          <Input
            value={reference}
            onChange={(e) => setReference(e.target.value)}
            placeholder="Référence de transaction (OM-123, virement, cash...)"
            maxLength={200}
          />
          <div className="flex gap-2">
            <Button
              size="sm"
              onClick={handleProcess}
              disabled={isPending || !reference.trim()}
            >
              {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Confirmer le remboursement'}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setMode('idle')
                setReference('')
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