'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Smartphone, Copy, Check, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Alert } from '@/components/ui/alert'
import { submitPaymentReferenceAction } from '@/actions/orders-payment'
import { PAYMENT_COPY } from '@/lib/payment/copy'

interface Props {
  orderId: string
  orderNumber: string
  amount: number
  recipientNumber: string | null
  instructions: string | null
  existingReference: string | null
}

export function PaymentInstructions({
  orderId,
  orderNumber,
  amount,
  recipientNumber,
  instructions,
  existingReference,
}: Props) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [ref, setRef] = useState(existingReference ?? '')
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const alreadySubmitted = Boolean(existingReference)

  function copyNumber() {
    if (!recipientNumber) return
    navigator.clipboard.writeText(recipientNumber).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    })
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    startTransition(async () => {
      const res = await submitPaymentReferenceAction(orderId, ref)
      if (res && 'error' in res) setError(res.error)
      else {
        setSuccess(true)
        router.refresh()
      }
    })
  }

  return (
    <div className="rounded-xl border border-berry-200 bg-berry-50/50 p-4 space-y-4">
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

      {/* Récap */}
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
        <div className="text-xs text-ink-500 pt-1 border-t border-cream-200">
          {PAYMENT_COPY.instructions.reference_hint.replace(
            '{orderNumber}',
            orderNumber
          )}
        </div>
        {instructions && (
          <p className="text-xs text-ink-600 pt-1 border-t border-cream-200 whitespace-pre-line">
            {instructions}
          </p>
        )}
      </div>

      {/* Formulaire référence */}
      {success || alreadySubmitted ? (
        <Alert variant="success">
          {PAYMENT_COPY.instructions.submitted}
        </Alert>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-2">
          {error && <Alert variant="danger">{error}</Alert>}
          <Label htmlFor="payment-ref" className="text-sm">
            {PAYMENT_COPY.instructions.paste_reference}
          </Label>
          <div className="flex gap-2">
            <Input
              id="payment-ref"
              value={ref}
              onChange={(e) => setRef(e.target.value)}
              placeholder="Ex : OM-2026-123456"
              required
            />
            <Button type="submit" disabled={isPending}>
              {isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                'Envoyer'
              )}
            </Button>
          </div>
        </form>
      )}
    </div>
  )
}