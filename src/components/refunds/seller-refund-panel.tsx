'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import {
  CheckCircle2,
  XCircle,
  Info,
  Loader2,
  PackageCheck,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Alert } from '@/components/ui/alert'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { RefundThread } from './refund-thread'
import { RefundMessageForm } from './refund-message-form'
import {
  requestRefundInfoAction,
  decideRefundAction,
  markRefundCompletedAction,
} from '@/actions/refunds'
import {
  REFUND_CATEGORY_LABELS,
  REFUND_STATUS_LABELS,
  REFUND_STATUS_VARIANTS,
} from '@/lib/refunds'

type Mode = 'idle' | 'request_info' | 'approve' | 'reject' | 'complete'

interface Props {
  refund: {
    id: string
    status: string
    requested_amount: number
    approved_amount: number | null
    category: string
    reason: string
    refusal_reason: string | null
    refund_reference: string | null
    decision_reason: string | null
    created_at: string
    decision_at: string | null
    completed_at: string | null
  }
  orderId: string
  orderTotal: number
  messages: any[]
}

export function SellerRefundPanel({
  refund,
  orderId,
  orderTotal,
  messages,
}: Props) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [mode, setMode] = useState<Mode>('idle')
  const [infoMessage, setInfoMessage] = useState('')
  const [approveFull, setApproveFull] = useState(true)
  const [approveAmount, setApproveAmount] = useState(
    String(refund.requested_amount)
  )
  const [rejectReason, setRejectReason] = useState('')
  const [completeRef, setCompleteRef] = useState('')
  const [error, setError] = useState<string | null>(null)

  const canDecide = ['pending', 'info_provided'].includes(refund.status)
  const canComplete = refund.status === 'approved'
  const canRequestInfo = refund.status === 'pending'

  function reset() {
    setMode('idle')
    setError(null)
    setInfoMessage('')
    setRejectReason('')
    setCompleteRef('')
  }

  function handleRequestInfo() {
    if (infoMessage.trim().length < 5) {
      setError('Message requis (5 caractères minimum)')
      return
    }
    setError(null)
    startTransition(async () => {
      const res = await requestRefundInfoAction({
        refundId: refund.id,
        message: infoMessage.trim(),
      })
      if (res && 'error' in res) setError(res.error)
      else {
        reset()
        router.refresh()
      }
    })
  }

  function handleApprove() {
    const amt = approveFull ? orderTotal : Number(approveAmount)
    if (isNaN(amt) || amt <= 0 || amt > orderTotal) {
      setError(`Montant invalide (max ${orderTotal.toLocaleString('fr-FR')} F)`)
      return
    }
    setError(null)
    startTransition(async () => {
      const res = await decideRefundAction({
        refundId: refund.id,
        action: 'approve',
        approvedAmount: amt,
      })
      if (res && 'error' in res) setError(res.error)
      else {
        reset()
        router.refresh()
      }
    })
  }

  function handleReject() {
    if (rejectReason.trim().length < 5) {
      setError('Motif requis (5 caractères minimum)')
      return
    }
    setError(null)
    startTransition(async () => {
      const res = await decideRefundAction({
        refundId: refund.id,
        action: 'reject',
        reason: rejectReason.trim(),
      })
      if (res && 'error' in res) setError(res.error)
      else {
        reset()
        router.refresh()
      }
    })
  }

  function handleComplete() {
    if (completeRef.trim().length < 3) {
      setError('Référence de transaction requise')
      return
    }
    setError(null)
    startTransition(async () => {
      const res = await markRefundCompletedAction({
        refundId: refund.id,
        refundReference: completeRef.trim(),
      })
      if (res && 'error' in res) setError(res.error)
      else {
        reset()
        router.refresh()
      }
    })
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <CardTitle className="text-base flex items-center gap-2">
            <PackageCheck className="h-4 w-4 text-berry-600" />
            Demande de remboursement
          </CardTitle>
          <Badge
            variant={REFUND_STATUS_VARIANTS[refund.status] ?? 'default'}
          >
            {REFUND_STATUS_LABELS[refund.status] ?? refund.status}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Récap */}
        <div className="rounded-lg border border-cream-300 bg-cream-50 p-3 space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-ink-500">Montant demandé</span>
            <span className="font-medium tabular-nums">
              {refund.requested_amount.toLocaleString('fr-FR')} FCFA
            </span>
          </div>
          {refund.approved_amount != null && (
            <div className="flex justify-between">
              <span className="text-ink-500">Montant approuvé</span>
              <span className="font-medium text-berry-700 tabular-nums">
                {refund.approved_amount.toLocaleString('fr-FR')} FCFA
              </span>
            </div>
          )}
          <div className="flex justify-between">
            <span className="text-ink-500">Motif</span>
            <span className="font-medium">
              {REFUND_CATEGORY_LABELS[refund.category] ?? refund.category}
            </span>
          </div>
        </div>

        {/* Raison */}
        <div className="text-sm">
          <p className="text-xs text-ink-500 uppercase tracking-wider mb-1">
            Description du client
          </p>
          <p className="text-ink-700 whitespace-pre-line bg-cream-50 rounded p-3">
            {refund.reason}
          </p>
        </div>

        {refund.status === 'rejected' && refund.refusal_reason && (
          <Alert variant="danger">
            <strong>Motif de votre refus :</strong> {refund.refusal_reason}
          </Alert>
        )}

        {refund.status === 'completed' && refund.refund_reference && (
          <Alert variant="success">
            ✅ Remboursement effectué — Référence :{' '}
            <strong>{refund.refund_reference}</strong>
          </Alert>
        )}

        {refund.status === 'escalated' && (
          <Alert variant="warning">
            <strong>Litige escaladé au support.</strong> Un administrateur va
            examiner les deux versions et trancher.
          </Alert>
        )}

        {/* Thread */}
        <div className="border-t border-cream-200 pt-3">
          <p className="text-xs text-ink-500 uppercase tracking-wider mb-2">
            Échanges
          </p>
          <RefundThread messages={messages} viewerRole="seller" />
        </div>

        {/* Erreur */}
        {error && <Alert variant="danger">{error}</Alert>}

        {/* Actions décision */}
        {mode === 'idle' && (canDecide || canComplete || canRequestInfo) && (
          <div className="border-t border-cream-200 pt-3 flex flex-wrap gap-2">
            {canRequestInfo && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setMode('request_info')}
              >
                <Info className="h-3.5 w-3.5" />
                Demander plus d&apos;infos
              </Button>
            )}
            {canDecide && (
              <>
                <Button
                  size="sm"
                  onClick={() => setMode('approve')}
                  className="bg-berry-600 hover:bg-berry-700"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Approuver
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setMode('reject')}
                  className="text-danger-700 border-danger-200 hover:bg-danger-50"
                >
                  <XCircle className="h-3.5 w-3.5" />
                  Refuser
                </Button>
              </>
            )}
            {canComplete && (
              <Button
                size="sm"
                onClick={() => setMode('complete')}
                className="bg-berry-600 hover:bg-berry-700"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Marquer effectué
              </Button>
            )}
          </div>
        )}

        {/* Mode request_info */}
        {mode === 'request_info' && (
          <div className="border-t border-cream-200 pt-3 space-y-2">
            <Label className="text-sm">
              Message au client (précisez ce que vous attendez)
            </Label>
            <Textarea
              value={infoMessage}
              onChange={(e) => setInfoMessage(e.target.value)}
              rows={3}
              placeholder="Ex : Pouvez-vous envoyer une photo du produit reçu ?"
            />
            <div className="flex gap-2">
              <Button
                size="sm"
                onClick={handleRequestInfo}
                disabled={isPending}
              >
                {isPending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  'Envoyer la demande'
                )}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={reset}
                disabled={isPending}
              >
                Annuler
              </Button>
            </div>
          </div>
        )}

        {/* Mode approve */}
        {mode === 'approve' && (
          <div className="border-t border-cream-200 pt-3 space-y-3">
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="radio"
                  name="approve-type"
                  checked={approveFull}
                  onChange={() => setApproveFull(true)}
                  className="h-4 w-4 text-berry-600"
                />
                Remboursement total (
                {orderTotal.toLocaleString('fr-FR')} FCFA)
              </label>
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="radio"
                  name="approve-type"
                  checked={!approveFull}
                  onChange={() => setApproveFull(false)}
                  className="h-4 w-4 text-berry-600"
                />
                Remboursement partiel
              </label>
            </div>
            {!approveFull && (
              <div className="space-y-1">
                <Label className="text-xs">
                  Montant à rembourser (FCFA)
                </Label>
                <Input
                  type="number"
                  value={approveAmount}
                  onChange={(e) => setApproveAmount(e.target.value)}
                  max={orderTotal}
                  min={1}
                />
              </div>
            )}
            <div className="flex gap-2">
              <Button size="sm" onClick={handleApprove} disabled={isPending}>
                {isPending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  'Approuver'
                )}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={reset}
                disabled={isPending}
              >
                Annuler
              </Button>
            </div>
          </div>
        )}

        {/* Mode reject */}
        {mode === 'reject' && (
          <div className="border-t border-cream-200 pt-3 space-y-2">
            <Label className="text-sm">
              Motif du refus (visible par le client)
            </Label>
            <Textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              rows={3}
              placeholder="Expliquez pourquoi vous refusez"
            />
            <div className="flex gap-2">
              <Button
                variant="danger"
                size="sm"
                onClick={handleReject}
                disabled={isPending}
              >
                {isPending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  'Confirmer le refus'
                )}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={reset}
                disabled={isPending}
              >
                Annuler
              </Button>
            </div>
          </div>
        )}

        {/* Mode complete */}
        {mode === 'complete' && (
          <div className="border-t border-cream-200 pt-3 space-y-2">
            <Label className="text-sm">
              Référence de votre transaction mobile money *
            </Label>
            <Input
              value={completeRef}
              onChange={(e) => setCompleteRef(e.target.value)}
              placeholder="Ex : OM-2026-789012"
            />
            <p className="text-xs text-ink-400">
              Après avoir envoyé l&apos;argent au client, collez ici la
              référence de votre transaction
            </p>
            <div className="flex gap-2">
              <Button size="sm" onClick={handleComplete} disabled={isPending}>
                {isPending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  'Confirmer effectué'
                )}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={reset}
                disabled={isPending}
              >
                Annuler
              </Button>
            </div>
          </div>
        )}

        {/* Message libre */}
        {!['completed', 'rejected'].includes(refund.status) && (
          <div className="border-t border-cream-200 pt-3">
            <p className="text-xs text-ink-500 uppercase tracking-wider mb-2">
              Envoyer un message
            </p>
            <RefundMessageForm
              refundId={refund.id}
              placeholder="Un commentaire, une question au client..."
            />
          </div>
        )}
      </CardContent>
    </Card>
  )
}