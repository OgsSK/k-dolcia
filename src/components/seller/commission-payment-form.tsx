'use client'

import { useActionState, useState } from 'react'
import { Loader2, Send } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Alert } from '@/components/ui/alert'
import {
  submitCommissionPaymentFormAction,
  type CommissionPaymentState,
} from '@/actions/commission-payments'

const METHODS = [
  { value: 'orange_money', label: 'Orange Money' },
  { value: 'moov_money', label: 'Moov Money' },
  { value: 'wave', label: 'Wave' },
  { value: 'bank_transfer', label: 'Virement bancaire' },
  { value: 'cash', label: 'Espèces' },
  { value: 'other', label: 'Autre' },
]

interface Props {
  suggestedAmount: number
}

export function CommissionPaymentForm({ suggestedAmount }: Props) {
  const [state, formAction, pending] = useActionState<
    CommissionPaymentState,
    FormData
  >(submitCommissionPaymentFormAction, null)

  const [amount, setAmount] = useState(
    String(suggestedAmount > 0 ? suggestedAmount : '')
  )

  return (
    <form action={formAction} className="space-y-3">
      {state && 'error' in state && (
        <Alert variant="danger">{state.error}</Alert>
      )}
      {state && 'success' in state && (
        <Alert variant="success">
          ✅ Paiement déclaré. En attente de validation par notre équipe.
        </Alert>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="amount" className="text-sm">
            Montant réglé (FCFA) *
          </Label>
          <Input
            id="amount"
            name="amount"
            type="number"
            min={1}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
          />
          {suggestedAmount > 0 && (
            <p className="text-xs text-ink-400">
              Solde actuel : {suggestedAmount.toLocaleString('fr-FR')} F
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="method" className="text-sm">
            Méthode *
          </Label>
          <select
            id="method"
            name="method"
            required
            className="h-10 w-full rounded-md border border-cream-300 bg-white px-3 text-sm text-ink-900 focus:outline-none focus:ring-2 focus:ring-berry-500"
          >
            <option value="">— Choisir —</option>
            {METHODS.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="reference" className="text-sm">
          Référence de transaction *
        </Label>
        <Input
          id="reference"
          name="reference"
          placeholder="Ex : OM-2026-123456"
          required
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="notes" className="text-sm">
          Notes (optionnel)
        </Label>
        <Textarea
          id="notes"
          name="notes"
          rows={2}
          maxLength={500}
          placeholder="Précisions éventuelles..."
        />
      </div>

      <Button type="submit" disabled={pending}>
        {pending ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Envoi...
          </>
        ) : (
          <>
            <Send className="h-4 w-4" />
            Déclarer mon règlement
          </>
        )}
      </Button>
    </form>
  )
}