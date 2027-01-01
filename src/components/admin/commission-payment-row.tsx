// src/components/admin/commission-payment-row.tsx
'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import {
  CheckCircle2,
  XCircle,
  Loader2,
  Clock,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Alert } from '@/components/ui/alert'
import {
  confirmCommissionPaymentAction,
  rejectCommissionPaymentAction,
  type CommissionPaymentState,
} from '@/actions/commission-payments'

const METHOD_LABELS: Record<string, string> = {
  orange_money: 'Orange Money',
  moov_money: 'Moov Money',
  wave: 'Wave',
  bank_transfer: 'Virement bancaire',
  cash: 'Espèces',
  other: 'Autre',
}

const STATUS_LABELS: Record<string, string> = {
  pending: 'En attente',
  confirmed: 'Confirmé',
  rejected: 'Rejeté',
}

const STATUS_VARIANTS: Record<
  string,
  'default' | 'success' | 'warning' | 'danger' | 'info'
> = {
  pending: 'warning',
  confirmed: 'success',
  rejected: 'danger',
}

interface Props {
  payment: {
    id: string
    amount: number
    method: string
    reference: string
    payer_name?: string | null
    payer_phone?: string | null
    proof_url?: string | null
    notes: string | null
    status: string
    rejection_reason: string | null
    confirmed_at: string | null
    created_at: string
    seller_name: string | null
  }
}

export function CommissionPaymentRow({ payment }: Props) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [mode, setMode] = useState<'idle' | 'reject'>('idle')
  const [reason, setReason] = useState('')
  const [error, setError] = useState<string | null>(null)

  const canAct = payment.status === 'pending'

  function handleConfirm() {
    setError(null)
    startTransition(async () => {
      const res = await confirmCommissionPaymentAction(payment.id)
      if (res && 'error' in res) {
        setError(res.error)
      } else {
        // ✅ Force le parent à re-render → la ligne bascule en « Confirmé ».
        router.refresh()
      }
    })
  }

  function handleReject() {
    if (!reason.trim()) {
      setError('Motif requis')
      return
    }
    setError(null)
    startTransition(async () => {
      const res = await rejectCommissionPaymentAction(
        payment.id,
        reason.trim()
      )
      if (res && 'error' in res) {
        setError(res.error)
      } else {
        setMode('idle')
        setReason('')
        router.refresh()
      }
    })
  }

  return (
    <div
      className="rounded-lg border border-cream-300 bg-white p-4 space-y-3"
      data-testid={`commission-payment-row-${payment.id}`}
    >
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-medium text-ink-900 tabular-nums">
              {payment.amount.toLocaleString('fr-FR')} FCFA
            </span>
            <Badge
              variant={STATUS_VARIANTS[payment.status] ?? 'default'}
              className="text-[10px]"
            >
              {STATUS_LABELS[payment.status] ?? payment.status}
            </Badge>
            {payment.status === 'pending' && (
              <Clock className="h-3.5 w-3.5 text-warning-600" />
            )}
          </div>
          <p className="text-sm text-ink-700 mt-1">
            <strong>{payment.seller_name ?? 'Vendeur'}</strong> ·{' '}
            {METHOD_LABELS[payment.method] ?? payment.method} ·{' '}
            <span className="font-mono text-xs">{payment.reference}</span>
          </p>
          {(payment.payer_name || payment.payer_phone) && (
            <p
              className="text-xs text-ink-600 mt-0.5"
              data-testid="commission-payer-info"
            >
              Envoyé par {payment.payer_name ?? '—'}
              {payment.payer_phone && ` · ${payment.payer_phone}`}
            </p>
          )}
          {payment.proof_url ? (
            <a
              href={payment.proof_url}
              target="_blank"
              rel="noreferrer"
              className="mt-2 inline-flex items-center gap-2 text-xs font-medium text-berry-700 hover:underline"
              data-testid="commission-proof-link"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={payment.proof_url}
                alt="Capture du paiement"
                className="h-14 w-14 rounded-md border border-cream-300 object-cover"
              />
              Voir la capture
            </a>
          ) : (
            <p className="mt-1 text-xs text-ink-400">
              Pas de capture jointe
            </p>
          )}
          <p className="text-xs text-ink-400 mt-0.5">
            Déclaré le{' '}
            {new Date(payment.created_at).toLocaleString('fr-FR', {
              day: '2-digit',
              month: 'short',
              hour: '2-digit',
              minute: '2-digit',
            })}
          </p>
          {payment.notes && (
            <p className="text-xs text-ink-500 mt-1 italic">
              « {payment.notes} »
            </p>
          )}
          {payment.status === 'rejected' && payment.rejection_reason && (
            <p className="text-xs text-danger-600 mt-1">
              Motif du rejet : {payment.rejection_reason}
            </p>
          )}
          {payment.status === 'confirmed' && payment.confirmed_at && (
            <p className="text-xs text-success-600 mt-1">
              Confirmé le{' '}
              {new Date(payment.confirmed_at).toLocaleDateString(
                'fr-FR'
              )}
            </p>
          )}
        </div>
      </div>

      {error && <Alert variant="danger">{error}</Alert>}

      {canAct && mode === 'idle' && (
        <div className="flex flex-wrap gap-2 pt-1">
          <Button
            size="sm"
            onClick={handleConfirm}
            data-testid="commission-confirm-button"
            disabled={isPending}
            className="bg-berry-600 hover:bg-berry-700"
          >
            {isPending ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <CheckCircle2 className="h-3.5 w-3.5" />
            )}
            Confirmer
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setMode('reject')}
            data-testid="commission-reject-button"
            disabled={isPending}
            className="text-danger-700 border-danger-200 hover:bg-danger-50"
          >
            <XCircle className="h-3.5 w-3.5" />
            Rejeter
          </Button>
        </div>
      )}

      {canAct && mode === 'reject' && (
        <div className="space-y-2 pt-1">
          <Textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={2}
            placeholder="Motif du rejet (visible par le vendeur)..."
          />
          <div className="flex gap-2">
            <Button
              variant="danger"
              size="sm"
              onClick={handleReject}
              data-testid="commission-reject-confirm-button"
              disabled={isPending || !reason.trim()}
            >
              {isPending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                'Confirmer le rejet'
              )}
            </Button>
            <Button
              variant="ghost"
              size="sm"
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
    </div>
  )
}