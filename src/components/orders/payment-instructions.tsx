// src/components/orders/payment-instructions.tsx

'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Smartphone, Copy, Check, Loader2, Info, AlertTriangle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Alert } from '@/components/ui/alert'
import { PaymentProofUploader } from './payment-proof-uploader'
import { submitPaymentReferenceAction } from '@/actions/orders-payment'
import { PAYMENT_COPY } from '@/lib/payment/copy'
import { getProviderLabel, getReferenceFieldLabel } from '@/lib/payment/providers'

interface Props {
  orderId: string
  orderNumber: string
  amount: number
  recipientNumber: string | null
  instructions: string | null
  existingReference: string | null
  existingSenderPhone: string | null
  existingSenderName: string | null
  existingProofUrl: string | null
  clientPhone: string | null
  provider: string | null
  providerLabel: string | null
}

export function PaymentInstructions({
  orderId,
  orderNumber,
  amount,
  recipientNumber,
  instructions,
  existingReference,
  existingSenderPhone,
  existingSenderName,
  existingProofUrl,
  clientPhone,
  provider,
  providerLabel,
}: Props) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [reference, setReference] = useState(existingReference ?? '')
  const [senderPhone, setSenderPhone] = useState(
    existingSenderPhone ?? clientPhone ?? ''
  )
  const [senderName, setSenderName] = useState(existingSenderName ?? '')
  const [proofUrl, setProofUrl] = useState<string | null>(
    existingProofUrl ?? null
  )
  const [copied, setCopied] = useState(false)
  const [copiedOrder, setCopiedOrder] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // ✅ Le succès est désormais dérivé de la prop serveur `existingReference`
  //    (pas d'état local). Après `router.refresh()`, le parent Server Component
  //    re-render et propage la nouvelle valeur → l'Alert succès apparaît
  //    automatiquement, et disparaît si l'admin refuse/annule plus tard.
  const alreadySubmitted = Boolean(existingReference)
  const providerName = getProviderLabel(provider, providerLabel)
  const refFieldLabel = getReferenceFieldLabel(provider, providerLabel)

  const referenceLooksLikeOrderNumber =
    reference.trim().length > 0 &&
    reference.trim().toLowerCase() === orderNumber.trim().toLowerCase()

  function copyNumber() {
    if (!recipientNumber) return
    navigator.clipboard.writeText(recipientNumber).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    })
  }

  function copyOrderNumber() {
    navigator.clipboard.writeText(orderNumber).then(() => {
      setCopiedOrder(true)
      setTimeout(() => setCopiedOrder(false), 1500)
    })
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)

    if (referenceLooksLikeOrderNumber) {
      setError(
        `La référence doit être celle du SMS ${providerName}. Le n° de commande KD-... est uniquement le motif du transfert, il ne prouve pas votre paiement.`
      )
      return
    }

    startTransition(async () => {
      const res = await submitPaymentReferenceAction(orderId, {
        reference,
        senderPhone,
        senderName,
        proofUrl: proofUrl ?? '',
      })
      if (res && 'error' in res) {
        setError(res.error)
      } else {
        // ✅ Force le parent Server Component à re-fetch → la prop
        //    `existingReference` est mise à jour → `alreadySubmitted`
        //    passe à true → l'Alert succès s'affiche immédiatement.
        router.refresh()
      }
    })
  }

  return (
    <div className="rounded-xl border border-berry-200 bg-berry-50/50 p-4 space-y-4">
      {/* Header */}
      <div className="flex items-start gap-3">
        <div className="h-10 w-10 rounded-lg bg-berry-100 text-berry-700 flex items-center justify-center shrink-0">
          <Smartphone className="h-5 w-5" />
        </div>
        <div>
          <p className="font-serif text-lg font-semibold text-ink-900">
            {PAYMENT_COPY.instructions.title}
          </p>
          <p className="text-sm text-ink-600 mt-1">
            {PAYMENT_COPY.instructions.intro}
          </p>
        </div>
      </div>

      {/* Récap montant + numéro marchand + motif */}
      <div className="rounded-lg bg-white border border-cream-300 p-3 space-y-2 text-sm">
        <div className="flex justify-between gap-3">
          <span className="text-ink-500">
            {PAYMENT_COPY.instructions.amount}
          </span>
          <strong className="text-ink-900 tabular-nums">
            {amount.toLocaleString('fr-FR')} FCFA
          </strong>
        </div>

        {recipientNumber && (
          <div className="flex justify-between gap-3 items-center">
            <span className="text-ink-500">
              {PAYMENT_COPY.instructions.recipient}
              <span className="block text-[11px] text-ink-400 mt-0.5">
                via {providerName}
              </span>
            </span>
            <button
              type="button"
              onClick={copyNumber}
              className="inline-flex items-center gap-1.5 font-medium text-ink-900 hover:text-berry-600 tabular-nums"
            >
              {recipientNumber}
              {copied ? (
                <Check className="h-3.5 w-3.5 text-success-600" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
        )}

        <div className="flex justify-between gap-3 items-center pt-2 border-t border-cream-200">
          <div className="min-w-0">
            <span className="text-ink-500 text-xs">Motif du transfert</span>
            <p className="text-[11px] text-ink-400">
              À saisir dans l&apos;appli {providerName} si le champ « motif »
              existe
            </p>
          </div>
          <button
            type="button"
            onClick={copyOrderNumber}
            className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-ink-900 hover:text-berry-600 shrink-0"
          >
            {orderNumber}
            {copiedOrder ? (
              <Check className="h-3.5 w-3.5 text-success-600" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
          </button>
        </div>

        {instructions && (
          <p className="text-xs text-ink-600 pt-2 border-t border-cream-200 whitespace-pre-line">
            {instructions}
          </p>
        )}
      </div>

      {!alreadySubmitted && (
        <div className="rounded-lg bg-honey-50 border border-honey-200 p-3 text-xs text-ink-700">
          <p className="font-semibold text-ink-900 mb-1.5 flex items-center gap-1.5">
            <Info className="h-3.5 w-3.5 text-honey-700" />
            Pour être validé, votre paiement doit correspondre sur 3 éléments
          </p>
          <ul className="space-y-1 list-disc pl-4">
            <li>
              Le <strong>numéro expéditeur</strong> (votre téléphone)
            </li>
            <li>
              Le <strong>montant exact</strong> (
              {amount.toLocaleString('fr-FR')} FCFA)
            </li>
            <li>
              La <strong>référence {providerName}</strong> reçue après le
              transfert
            </li>
          </ul>
        </div>
      )}

      {alreadySubmitted ? (
        <Alert variant="success">
          {PAYMENT_COPY.instructions.submitted}
        </Alert>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-3">
          {error && <Alert variant="danger">{error}</Alert>}

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="payment-ref" className="text-sm">
                {refFieldLabel} *
              </Label>
              <Input
                id="payment-ref"
                value={reference}
                onChange={(e) => setReference(e.target.value)}
                placeholder="Ex : MP-XXXXXX.XXXX.XXXXXX"
                required
                autoComplete="off"
                className={
                  referenceLooksLikeOrderNumber
                    ? 'border-danger-400 focus:ring-danger-500/20'
                    : undefined
                }
              />
              <p className="text-xs text-ink-500">
                Copiez-collez la <strong>référence de transaction</strong>{' '}
                reçue dans le SMS de confirmation après votre transfert. Ce
                n&apos;est pas le numéro de commande.
              </p>
              {referenceLooksLikeOrderNumber && (
                <p className="text-xs text-danger-600 flex items-start gap-1.5">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                  <span>
                    Vous avez saisi le numéro de commande{' '}
                    <span className="font-mono">{orderNumber}</span>. Il faut
                    coller la référence {providerName} (ex :
                    MP-XXXXXX.XXXX.XXXXXX).
                  </span>
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="sender-phone" className="text-sm">
                Numéro expéditeur *
              </Label>
              <Input
                id="sender-phone"
                type="tel"
                value={senderPhone}
                onChange={(e) => setSenderPhone(e.target.value)}
                placeholder="+223 XX XX XX XX"
                required
                autoComplete="tel"
              />
              <p className="text-xs text-ink-400">
                Le numéro depuis lequel vous avez envoyé l&apos;argent
              </p>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="sender-name" className="text-sm">
                Nom sur le compte {providerName} (optionnel)
              </Label>
              <Input
                id="sender-name"
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
                placeholder="Ex : Prénom Nom"
                autoComplete="name"
              />
              <p className="text-xs text-ink-400">
                Le nom enregistré sur votre compte — aide la boutique à
                reconnaître votre SMS
              </p>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-sm">
              Capture d&apos;écran de votre SMS de confirmation (recommandé)
            </Label>
            <PaymentProofUploader
              orderId={orderId}
              value={proofUrl}
              onChange={setProofUrl}
            />
            <p className="text-xs text-ink-400">
              Aide à résoudre rapidement tout litige — la boutique et notre
              équipe peuvent vérifier
            </p>
          </div>

          <Button
            type="submit"
            disabled={
              isPending ||
              !reference.trim() ||
              !senderPhone.trim() ||
              referenceLooksLikeOrderNumber
            }
          >
            {isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Envoi...
              </>
            ) : (
              'Envoyer pour validation'
            )}
          </Button>
        </form>
      )}
    </div>
  )
}