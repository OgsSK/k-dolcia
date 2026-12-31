'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Plus, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Alert } from '@/components/ui/alert'
import { createPayoutAction } from '@/actions/payouts'

interface Seller {
  id: string
  business_name: string
  balance_due: number
}

interface PayoutFormProps {
  sellers: Seller[]
}

const METHODS = [
  { value: 'orange_money', label: 'Orange Money' },
  { value: 'moov_money', label: 'Moov Money' },
  { value: 'wave', label: 'Wave' },
  { value: 'bank_transfer', label: 'Virement bancaire' },
  { value: 'cash', label: 'Espèces' },
  { value: 'other', label: 'Autre' },
]

export function PayoutForm({ sellers }: PayoutFormProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [selectedSeller, setSelectedSeller] = useState<string>('')

  const seller = sellers.find((s) => s.id === selectedSeller)

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    setSuccess(false)
    const form = e.currentTarget
    const fd = new FormData(form)

    startTransition(async () => {
      const res = await createPayoutAction({
        seller_id: fd.get('seller_id'),
        amount: Number(fd.get('amount')),
        method: fd.get('method'),
        reference: fd.get('reference') || undefined,
        period_start: fd.get('period_start') || undefined,
        period_end: fd.get('period_end') || undefined,
        notes: fd.get('notes') || undefined,
      })
      if (res && 'error' in res) {
        setError(res.error)
      } else {
        setSuccess(true)
        setSelectedSeller('')
        form.reset()
        router.refresh()
        setTimeout(() => setSuccess(false), 2500)
      }
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && <Alert variant="danger">{error}</Alert>}
      {success && <Alert variant="success">Versement créé</Alert>}

      <div className="space-y-1.5">
        <Label htmlFor="seller_id">Vendeur *</Label>
        <select
          id="seller_id"
          name="seller_id"
          value={selectedSeller}
          onChange={(e) => setSelectedSeller(e.target.value)}
          required
          className="flex h-11 w-full rounded-md border border-ink-200 bg-white px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-berry-500"
        >
          <option value="">-- Sélectionner --</option>
          {sellers.map((s) => (
            <option key={s.id} value={s.id}>
              {s.business_name} — Solde : {s.balance_due.toLocaleString('fr-FR')} F
            </option>
          ))}
        </select>
        {seller && (
          <p className="text-xs text-ink-500">
            Solde disponible :{' '}
            <strong className="text-ink-900">
              {seller.balance_due.toLocaleString('fr-FR')} F
            </strong>
          </p>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="amount">Montant (FCFA) *</Label>
          <Input
            id="amount"
            name="amount"
            type="number"
            min={1}
            placeholder="50000"
            required
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="method">Méthode *</Label>
          <select
            id="method"
            name="method"
            required
            className="flex h-11 w-full rounded-md border border-ink-200 bg-white px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-berry-500"
          >
            {METHODS.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="period_start">Période début</Label>
          <Input id="period_start" name="period_start" type="date" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="period_end">Période fin</Label>
          <Input id="period_end" name="period_end" type="date" />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="reference">Référence transaction</Label>
        <Input
          id="reference"
          name="reference"
          placeholder="ID transaction Mobile Money, virement..."
          maxLength={200}
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="notes">Notes internes</Label>
        <Textarea
          id="notes"
          name="notes"
          rows={2}
          maxLength={500}
          placeholder="Notes visibles uniquement par l'admin..."
        />
      </div>

      <Button type="submit" disabled={isPending || !selectedSeller}>
        {isPending ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" /> Création...
          </>
        ) : (
          <>
            <Plus className="h-4 w-4" /> Créer le versement
          </>
        )}
      </Button>
    </form>
  )
}