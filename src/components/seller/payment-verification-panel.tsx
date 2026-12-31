// src/components/seller/payment-verification-panel.tsx

'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import {
  CheckCircle2,
  XCircle,
  Loader2,
  Phone,
  Hash,
  Image as ImageIcon,
  AlertCircle,
  ExternalLink,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Alert } from '@/components/ui/alert'
import {
  validateOrderPaymentAction,
  markPaymentNotReceivedAction,
} from '@/actions/orders-payment'
import { getProviderLabel } from '@/lib/payment/providers'

interface Props {
  orderId: string
  orderNumber: string
  amount: number
  reference: string | null
  senderPhone: string | null
  senderName: string | null
  proofUrl: string | null
  mobileMoneyNumber: string | null
  // ✅ nouveaux
  provider: string | null
  providerLabel: string | null
}

export function PaymentVerificationPanel({
  orderId,
  orderNumber,
  amount,
  reference,
  senderPhone,
  senderName,
  proofUrl,
  mobileMoneyNumber,
  provider,
  providerLabel,
}: Props) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [mode, setMode] = useState<'idle' | 'not_received'>('idle')
  const [reason, setReason] = useState('')
  const [feedback, setFeedback] = useState<
    { type: 'error' | 'success'; msg: string } | null
  >(null)

  const providerName = getProviderLabel(provider, providerLabel)

  function handleValidate() {
    setFeedback(null)
    startTransition(async () => {
      const res = await validateOrderPaymentAction(orderId)
      if (res && 'error' in res) {
        setFeedback({ type: 'error', msg: res.error })
      } else {
        router.refresh()
      }
    })
  }

  function handleNotReceived() {
    if (!reason.trim()) {
      setFeedback({ type: 'error', msg: 'Indiquez un motif' })
      return
    }
    setFeedback(null)
    startTransition(async () => {
      const res = await markPaymentNotReceivedAction(orderId, reason)
      if (res && 'error' in res) {
        setFeedback({ type: 'error', msg: res.error })
      } else {
        router.refresh()
      }
    })
  }

  if (!reference) {
    return (
      <div className="rounded-xl border border-warning-200 bg-warning-50 p-4">
        <div className="flex items-start gap-3">
          <AlertCircle className="h-5 w-5 text-warning-700 shrink-0 mt-0.5" />
          <div className="text-sm">
            <p className="font-semibold text-ink-900">
              En attente de la référence de paiement
            </p>
            <p className="text-ink-600 mt-0.5">
              Le client n&apos;a pas encore soumis sa référence {providerName}.
              Vous serez notifié dès que ce sera fait.
            </p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="rounded-xl border border-warning-200 bg-warning-50 p-4 space-y-4">
      <div className="flex items-start gap-3">
        <AlertCircle className="h-5 w-5 text-warning-700 shrink-0 mt-0.5" />
        <div>
          <p className="font-semibold text-ink-900">
            ⏳ Paiement à vérifier
          </p>
          <p className="text-sm text-ink-600 mt-1">
            Vérifiez votre SMS {providerName}. Les 3 éléments ci-dessous
            doivent correspondre exactement.
          </p>
        </div>
      </div>

      {feedback && (
        <Alert variant={feedback.type === 'error' ? 'danger' : 'success'}>
          {feedback.msg}
        </Alert>
      )}

      {/* 3 preuves */}
      <div className="space-y-2 bg-white rounded-lg border border-cream-300 p-3">
        <div className="flex items-start gap-3 text-sm">
          <Hash className="h-4 w-4 text-berry-600 shrink-0 mt-0.5" />
          <div className="flex-1 min-w-0">
            <p className="text-xs text-ink-500 uppercase tracking-wider">
              Montant attendu
            </p>
            <p className="font-mono font-semibold text-ink-900 tabular-nums">
              {amount.toLocaleString('fr-FR')} FCFA
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3 text-sm pt-2 border-t border-cream-200">
          <Phone className="h-4 w-4 text-berry-600 shrink-0 mt-0.5" />
          <div className="flex-1 min-w-0">
            <p className="text-xs text-ink-500 uppercase tracking-wider">
              Numéro expéditeur attendu
            </p>
            <p className="font-mono font-semibold text-ink-900 tabular-nums">
              {senderPhone ?? '—'}
            </p>
            {senderName && (
              <p className="text-xs text-ink-500 mt-0.5">
                Nom déclaré : {senderName}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-start gap-3 text-sm pt-2 border-t border-cream-200">
          <Hash className="h-4 w-4 text-berry-600 shrink-0 mt-0.5" />
          <div className="flex-1 min-w-0">
            <p className="text-xs text-ink-500 uppercase tracking-wider">
              Référence SMS {providerName}
            </p>
            <p className="font-mono font-semibold text-ink-900 break-all">
              {reference}
            </p>
          </div>
        </div>

        {mobileMoneyNumber && (
          <div className="text-xs text-ink-500 pt-2 border-t border-cream-200">
            💡 Comparez cette référence avec celle du SMS {providerName} reçu
            sur votre numéro marchand{' '}
            <strong className="text-ink-900">{mobileMoneyNumber}</strong>. Le
            motif du transfert doit être{' '}
            <span className="font-mono">{orderNumber}</span>.
          </div>
        )}
      </div>

      {proofUrl && (
        <div className="space-y-2">
          <p className="text-sm font-medium text-ink-900 flex items-center gap-1.5">
            <ImageIcon className="h-4 w-4 text-berry-600" />
            Capture du SMS client
          </p>
          <div className="relative inline-block">
            <img
              src={proofUrl}
              alt="Preuve de paiement"
              className="max-h-64 rounded-lg border border-cream-300"
            />
            <a
              href={proofUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="absolute top-2 right-2 rounded-full bg-white/90 p-1.5 shadow-sm hover:bg-white"
              aria-label="Voir en grand"
            >
              <ExternalLink className="h-4 w-4 text-ink-700" />
            </a>
          </div>
        </div>
      )}

      {mode === 'idle' ? (
        <div className="flex flex-wrap gap-2">
          <Button onClick={handleValidate} disabled={isPending} size="sm">
            {isPending ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <CheckCircle2 className="h-3.5 w-3.5" />
            )}
            Confirmer la réception
          </Button>
          <Button
            variant="outline"
            onClick={() => setMode('not_received')}
            disabled={isPending}
            size="sm"
            className="text-danger-700 border-danger-200 hover:bg-danger-50"
          >
            <XCircle className="h-3.5 w-3.5" />
            Paiement non reçu
          </Button>
        </div>
      ) : (
        <div className="space-y-2">
          <Textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Motif : ex 'Aucun SMS reçu à ce numéro', 'Montant incorrect', 'Référence inconnue'..."
            rows={3}
          />
          <div className="flex gap-2">
            <Button
              variant="danger"
              size="sm"
              onClick={handleNotReceived}
              disabled={isPending || !reason.trim()}
            >
              {isPending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                'Confirmer : paiement non reçu'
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