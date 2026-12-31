'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import {
  RotateCcw,
  AlertCircle,
  Loader2,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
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
import { escalateRefundAction } from '@/actions/refunds'
import {
  REFUND_CATEGORY_LABELS,
  REFUND_STATUS_LABELS,
  REFUND_STATUS_VARIANTS,
} from '@/lib/refunds'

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
    escalation_reason: string | null
  }
  orderId: string
  messages: any[]
}

export function ClientRefundPanel({
  refund,
  orderId,
  messages,
}: Props) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [mode, setMode] = useState<'idle' | 'escalate'>('idle')
  const [escalationReason, setEscalationReason] = useState('')
  const [error, setError] = useState<string | null>(null)

  const canEscalate = refund.status === 'rejected'
  const canMessage = !['completed', 'escalated'].includes(refund.status)

  function handleEscalate() {
    if (escalationReason.trim().length < 10) {
      setError('Expliquez votre contestation (10 caractères minimum)')
      return
    }
    setError(null)
    startTransition(async () => {
      const res = await escalateRefundAction({
        refundId: refund.id,
        reason: escalationReason.trim(),
      })
      if (res && 'error' in res) setError(res.error)
      else {
        setMode('idle')
        setEscalationReason('')
        router.refresh()
      }
    })
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <CardTitle className="text-base flex items-center gap-2">
            <RotateCcw className="h-4 w-4 text-berry-600" />
            Votre demande de remboursement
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

        {/* Alertes contextuelles */}
        {refund.status === 'info_requested' && (
          <Alert variant="warning">
            <strong>La boutique demande des informations.</strong> Consultez
            les échanges ci-dessous et répondez pour faire avancer votre
            demande.
          </Alert>
        )}

        {refund.status === 'rejected' && refund.refusal_reason && (
          <Alert variant="danger">
            <strong>Motif du refus :</strong> {refund.refusal_reason}
          </Alert>
        )}

        {refund.status === 'escalated' && (
          <Alert variant="warning">
            <strong>Litige escaladé au support.</strong> Notre équipe va
            examiner les deux versions et trancher. Vous serez notifié dès
            que possible.
          </Alert>
        )}

        {refund.status === 'completed' && refund.refund_reference && (
          <Alert variant="success">
            ✅ <strong>Remboursement effectué</strong> — Référence :{' '}
            <span className="font-mono">{refund.refund_reference}</span>
            <p className="mt-1 text-xs">
              Le virement apparaîtra sur votre compte sous 1 à 5 jours ouvrés.
              Si vous ne l&apos;avez pas reçu, contactez le support.
            </p>
          </Alert>
        )}

        {/* Thread */}
        <div className="border-t border-cream-200 pt-3">
          <p className="text-xs text-ink-500 uppercase tracking-wider mb-2">
            Échanges
          </p>
          <RefundThread messages={messages} viewerRole="client" />
        </div>

        {/* Message */}
        {canMessage && refund.status !== 'pending' && (
          <div className="border-t border-cream-200 pt-3">
            <p className="text-xs text-ink-500 uppercase tracking-wider mb-2">
              {refund.status === 'info_requested'
                ? 'Répondre à la boutique'
                : 'Envoyer un message'}
            </p>
            <RefundMessageForm
              refundId={refund.id}
              placeholder={
                refund.status === 'info_requested'
                  ? 'Répondez à la demande de la boutique...'
                  : "Un complément d'information..."
              }
            />
          </div>
        )}

        {/* Actions */}
        {error && <Alert variant="danger">{error}</Alert>}

        {canEscalate && mode === 'idle' && (
          <div className="border-t border-cream-200 pt-3">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setMode('escalate')}
              className="text-danger-700 border-danger-200 hover:bg-danger-50"
            >
              <AlertCircle className="h-3.5 w-3.5" />
              Contester cette décision
            </Button>
          </div>
        )}

        {mode === 'escalate' && (
          <div className="border-t border-cream-200 pt-3 space-y-2">
            <Label className="text-sm">
              Expliquez pourquoi vous contestez le refus
            </Label>
            <Textarea
              value={escalationReason}
              onChange={(e) => setEscalationReason(e.target.value)}
              rows={3}
              placeholder="Ex : le produit était réellement endommagé, j'ai les photos..."
            />
            <p className="text-xs text-ink-500">
              Un administrateur examinera votre demande et tranchera.
            </p>
            <div className="flex gap-2">
              <Button
                variant="danger"
                size="sm"
                onClick={handleEscalate}
                disabled={isPending}
              >
                {isPending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  'Envoyer la contestation'
                )}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setMode('idle')
                  setEscalationReason('')
                }}
                disabled={isPending}
              >
                Annuler
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}