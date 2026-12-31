'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import {
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Loader2,
  AlertTriangle,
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
import { adminResolveRefundAction } from '@/actions/refunds'
import {
  REFUND_CATEGORY_LABELS,
  REFUND_STATUS_LABELS,
  REFUND_STATUS_VARIANTS,
} from '@/lib/refunds'

type Mode = 'idle' | 'force_refund' | 'confirm_reject'

interface Props {
  refund: {
    id: string
    status: string
    requested_amount: number
    approved_amount: number | null
    category: string
    reason: string
    refusal_reason: string | null
    escalation_reason: string | null
    created_at: string
    decision_at: string | null
    decision_reason: string | null
  }
  orderId: string
  orderNumber: string
  orderTotal: number
  storeName: string | null
  clientName: string | null
  messages: any[]
}

export function AdminRefundPanel({
  refund,
  orderId,
  orderNumber,
  orderTotal,
  storeName,
  clientName,
  messages,
}: Props) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [mode, setMode] = useState<Mode>('idle')
  const [amount, setAmount] = useState(String(refund.requested_amount))
  const [note, setNote] = useState('')
  const [error, setError] = useState<string | null>(null)

  const canResolve = refund.status === 'escalated'

  function reset() {
    setMode('idle')
    setNote('')
    setError(null)
  }

  function handleForceRefund() {
    const amt = Number(amount)
    if (isNaN(amt) || amt <= 0 || amt > orderTotal) {
      setError(`Montant invalide (max ${orderTotal.toLocaleString('fr-FR')} F)`)
      return
    }
    if (note.trim().length < 5) {
      setError('Note requise (5 caractères minimum)')
      return
    }
    setError(null)
    startTransition(async () => {
      const res = await adminResolveRefundAction({
        refundId: refund.id,
        decision: 'force_refund',
        amount: amt,
        note: note.trim(),
      })
      if (res && 'error' in res) setError(res.error)
      else {
        reset()
        router.refresh()
      }
    })
  }

  function handleConfirmReject() {
    if (note.trim().length < 5) {
      setError('Note requise (5 caractères minimum)')
      return
    }
    setError(null)
    startTransition(async () => {
      const res = await adminResolveRefundAction({
        refundId: refund.id,
        decision: 'confirm_reject',
        note: note.trim(),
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
            <ShieldCheck className="h-4 w-4 text-berry-600" />
            Litige de remboursement
          </CardTitle>
          <Badge
            variant={REFUND_STATUS_VARIANTS[refund.status] ?? 'default'}
          >
            {REFUND_STATUS_LABELS[refund.status] ?? refund.status}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Récap commande */}
        <div className="rounded-lg border border-cream-300 bg-cream-50 p-3 space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-ink-500">Commande</span>
            <span className="font-mono font-medium">{orderNumber}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-ink-500">Client</span>
            <span className="font-medium">{clientName ?? '—'}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-ink-500">Boutique</span>
            <span className="font-medium">{storeName ?? '—'}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-ink-500">Total commande</span>
            <span className="font-medium tabular-nums">
              {orderTotal.toLocaleString('fr-FR')} FCFA
            </span>
          </div>
        </div>

        {/* Demande */}
        <div className="text-sm">
          <p className="text-xs text-ink-500 uppercase tracking-wider mb-1">
            Demande du client
          </p>
          <div className="rounded-lg bg-white border border-cream-300 p-3 space-y-1.5">
            <div className="flex justify-between">
              <span className="text-ink-500">Montant demandé</span>
              <span className="font-medium tabular-nums">
                {refund.requested_amount.toLocaleString('fr-FR')} FCFA
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-ink-500">Motif</span>
              <span className="font-medium">
                {REFUND_CATEGORY_LABELS[refund.category] ??
                  refund.category}
              </span>
            </div>
            <p className="text-ink-700 whitespace-pre-line pt-2 border-t border-cream-200">
              {refund.reason}
            </p>
          </div>
        </div>

        {/* Refus boutique */}
        {refund.refusal_reason && (
          <div className="text-sm">
            <p className="text-xs text-ink-500 uppercase tracking-wider mb-1">
              Refus de la boutique
            </p>
            <Alert variant="danger">
              {refund.refusal_reason}
            </Alert>
          </div>
        )}

        {/* Contestation client */}
        {refund.escalation_reason && (
          <div className="text-sm">
            <p className="text-xs text-ink-500 uppercase tracking-wider mb-1">
              Contestation du client
            </p>
            <Alert variant="warning">
              <div className="flex items-start gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                <p className="whitespace-pre-line">
                  {refund.escalation_reason}
                </p>
              </div>
            </Alert>
          </div>
        )}

        {/* Thread */}
        <div className="border-t border-cream-200 pt-3">
          <p className="text-xs text-ink-500 uppercase tracking-wider mb-2">
            Échanges complets
          </p>
          <RefundThread messages={messages} viewerRole="admin" />
        </div>

        {/* Erreur */}
        {error && <Alert variant="danger">{error}</Alert>}

        {/* Actions résolution */}
        {canResolve && mode === 'idle' && (
          <div className="border-t border-cream-200 pt-3 flex flex-wrap gap-2">
            <Button
              size="sm"
              onClick={() => setMode('force_refund')}
              className="bg-berry-600 hover:bg-berry-700"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Forcer le remboursement
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setMode('confirm_reject')}
              className="text-danger-700 border-danger-200 hover:bg-danger-50"
            >
              <XCircle className="h-3.5 w-3.5" />
              Confirmer le refus
            </Button>
          </div>
        )}

        {mode === 'force_refund' && (
          <div className="border-t border-cream-200 pt-3 space-y-3">
            <div className="space-y-1">
              <Label className="text-sm">
                Montant à rembourser (FCFA) *
              </Label>
              <Input
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                min={1}
                max={orderTotal}
              />
              <p className="text-xs text-ink-400">
                Max : {orderTotal.toLocaleString('fr-FR')} F
              </p>
            </div>
            <div className="space-y-1">
              <Label className="text-sm">
                Note explicative (visible dans le dossier) *
              </Label>
              <Textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={3}
                placeholder="Ex : Preuves suffisantes, boutique n'a pas respecté ses engagements..."
              />
            </div>
            <div className="flex gap-2">
              <Button
                size="sm"
                onClick={handleForceRefund}
                disabled={isPending}
              >
                {isPending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  'Confirmer le remboursement forcé'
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

        {mode === 'confirm_reject' && (
          <div className="border-t border-cream-200 pt-3 space-y-3">
            <div className="space-y-1">
              <Label className="text-sm">
                Note explicative (visible dans le dossier) *
              </Label>
              <Textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={3}
                placeholder="Ex : La boutique a fourni des preuves que le produit a été livré conforme..."
              />
            </div>
            <div className="flex gap-2">
              <Button
                variant="danger"
                size="sm"
                onClick={handleConfirmReject}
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
      </CardContent>
    </Card>
  )
}