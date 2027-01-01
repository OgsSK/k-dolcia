// src/components/seller/commission-payment-form.tsx
'use client'

import { useActionState, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Check, Copy, Loader2, Send, Smartphone } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Alert } from '@/components/ui/alert'
import {
  submitCommissionPaymentFormAction,
  type CommissionPaymentState,
} from '@/actions/commission-payments'
import { COMMISSION_PAYMENT } from '@/lib/commission/config'
import { CommissionProofUploader } from './commission-proof-uploader'

const METHODS = [
  { value: 'orange_money', label: 'Orange Money' },
  { value: 'moov_money', label: 'Moov Money' },
  { value: 'wave', label: 'Wave' },
  { value: 'bank_transfer', label: 'Virement bancaire' },
  { value: 'cash', label: 'Espèces' },
  { value: 'other', label: 'Autre' },
]

function PaymentSteps({ amount }: { amount: number }) {
  const [copied, setCopied] = useState(false)
  const copy = () => {
    navigator.clipboard?.writeText(COMMISSION_PAYMENT.number.replace(/\s/g, ''))
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }
  return (
    <div
      className="rounded-xl border border-honey-200 bg-honey-50 p-4"
      data-testid="commission-payment-instructions"
    >
      <p className="flex items-center gap-2 text-sm font-semibold text-ink-900">
        <Smartphone className="h-4 w-4 text-berry-600" />
        Payer par {COMMISSION_PAYMENT.provider}
      </p>
      <ol className="mt-3 space-y-2 text-sm text-ink-700 list-decimal pl-5">
        <li>
          Envoyez{' '}
          <strong className="tabular-nums">
            {amount.toLocaleString('fr-FR')} FCFA
          </strong>{' '}
          au numéro ci-dessous ({COMMISSION_PAYMENT.holder}).
        </li>
        <li>Notez la référence de transaction reçue par SMS.</li>
        <li>Remplissez le formulaire : nous validons sous 24 à 48 h.</li>
      </ol>
      <button
        type="button"
        onClick={copy}
        data-testid="commission-copy-number-button"
        className="mt-3 inline-flex items-center gap-2 rounded-lg border border-cream-300 bg-white px-3 py-2 text-base font-bold tabular-nums text-ink-900 transition-transform active:scale-95"
      >
        {COMMISSION_PAYMENT.number}
        {copied ? (
          <Check className="h-4 w-4 text-success-600" />
        ) : (
          <Copy className="h-4 w-4 text-ink-400" />
        )}
      </button>
    </div>
  )
}

export interface ExistingPendingPayment {
  reference: string
  amount: number
  created_at: string
}

export function CommissionPaymentForm({
  suggestedAmount,
  existingPending = null,
}: {
  suggestedAmount: number
  existingPending?: ExistingPendingPayment | null
}) {
  const router = useRouter()
  const [state, formAction, pending] = useActionState<
    CommissionPaymentState,
    FormData
  >(submitCommissionPaymentFormAction, null)
  const [amount, setAmount] = useState(
    String(suggestedAmount > 0 ? suggestedAmount : '')
  )
  const [fields, setFields] = useState({
    payer_phone: '',
    payer_name: '',
    reference: '',
    notes: '',
  })
  const bind = (name: keyof typeof fields) => ({
    value: fields[name],
    onChange: (
      e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
    ) => setFields((f) => ({ ...f, [name]: e.target.value })),
  })

  // ✅ Après un submit réussi, force le parent Server Component à re-fetch.
  //    Le parent recalcule `existingPending` depuis la table commission_payments
  //    → on bascule sur l'Alert succès (état dérivé du serveur, pas local).
  useEffect(() => {
    if (state && 'success' in state) {
      router.refresh()
    }
  }, [state, router])

  // ✅ État « en attente » dérivé du serveur : tant qu'un paiement est
  //    pending pour ce vendeur, on affiche l'Alert succès au lieu du
  //    formulaire. Si l'admin rejette/valide → `existingPending` change
  //    (via realtime + refresh) → formulaire réapparaît ou non selon le solde.
  if (existingPending) {
    return (
      <Alert variant="success" data-testid="commission-payment-success">
        <p className="font-medium">Paiement en attente de validation</p>
        <p className="text-sm mt-1">
          Vous avez déclaré un paiement de{' '}
          <strong>{existingPending.amount.toLocaleString('fr-FR')} FCFA</strong>{' '}
          (réf.{' '}
          <span className="font-mono">{existingPending.reference}</span>). Notre
          équipe le vérifie — vous serez notifié dès sa validation.
        </p>
      </Alert>
    )
  }

  return (
    <div className="space-y-4">
      <PaymentSteps amount={Number(amount) || suggestedAmount} />

      <form
        action={formAction}
        className="space-y-3"
        data-testid="commission-payment-form"
      >
        {state && 'error' in state && (
          <Alert variant="danger" data-testid="commission-payment-error">
            {state.error}
          </Alert>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="amount">Montant envoyé (FCFA) *</Label>
            <Input
              id="amount"
              name="amount"
              type="number"
              inputMode="numeric"
              min={1}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
              data-testid="commission-amount-input"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="method">Moyen de paiement *</Label>
            <select
              id="method"
              name="method"
              defaultValue="orange_money"
              required
              data-testid="commission-method-select"
              className="h-10 w-full rounded-md border border-cream-300 bg-white px-3 text-sm text-ink-900 focus:outline-none focus:ring-2 focus:ring-berry-500"
            >
              {METHODS.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="payer_phone">
              Numéro qui a envoyé l&apos;argent *
            </Label>
            <Input
              id="payer_phone"
              name="payer_phone"
              {...bind('payer_phone')}
              type="tel"
              inputMode="tel"
              placeholder="+223 70 00 00 00"
              required
              data-testid="commission-payer-phone-input"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="payer_name">
              Nom du titulaire du compte *
            </Label>
            <Input
              id="payer_name"
              name="payer_name"
              {...bind('payer_name')}
              placeholder="Ex : Aminata Traoré"
              required
              data-testid="commission-payer-name-input"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="reference">
            Référence de la transaction (SMS) *
          </Label>
          <Input
            id="reference"
            name="reference"
            {...bind('reference')}
            placeholder="Ex : PP241231.1234.A12345"
            required
            data-testid="commission-reference-input"
          />
        </div>

        <CommissionProofUploader />

        <div className="space-y-1.5">
          <Label htmlFor="notes">Message (optionnel)</Label>
          <Textarea
            id="notes"
            name="notes"
            {...bind('notes')}
            rows={2}
            maxLength={500}
            placeholder="Précisions éventuelles…"
            data-testid="commission-notes-input"
          />
        </div>

        <Button
          type="submit"
          disabled={pending}
          data-testid="commission-payment-submit-button"
        >
          {pending ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Envoi…
            </>
          ) : (
            <>
              <Send className="h-4 w-4" />
              Déclarer mon paiement
            </>
          )}
        </Button>
      </form>
    </div>
  )
}