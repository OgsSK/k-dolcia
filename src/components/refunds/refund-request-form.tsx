'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { RotateCcw, Loader2, AlertCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Alert } from '@/components/ui/alert'
import { RefundAttachmentsUploader } from './refund-attachments-uploader'
import { requestRefundAction } from '@/actions/refunds'
import { REFUND_CATEGORY_LABELS } from '@/lib/refunds'

interface Props {
  orderId: string
  orderTotal: number
}

const CATEGORIES = Object.entries(REFUND_CATEGORY_LABELS).map(
  ([value, label]) => ({ value, label })
)

export function RefundRequestForm({ orderId, orderTotal }: Props) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [open, setOpen] = useState(false)
  const [category, setCategory] = useState('')
  const [reason, setReason] = useState('')
  const [amount, setAmount] = useState<string>(String(orderTotal))
  const [attachments, setAttachments] = useState<string[]>([])
  const [error, setError] = useState<string | null>(null)

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)

    const numAmount = Number(amount)
    if (isNaN(numAmount) || numAmount < 0 || numAmount > orderTotal) {
      setError(`Montant invalide (max ${orderTotal.toLocaleString('fr-FR')} F)`)
      return
    }
    if (!category) {
      setError('Choisissez un motif')
      return
    }
    if (reason.trim().length < 10) {
      setError('Décrivez le problème (10 caractères minimum)')
      return
    }

    startTransition(async () => {
      const res = await requestRefundAction({
        orderId,
        amount: numAmount,
        category,
        reason: reason.trim(),
        attachments,
      })
      if (res && 'error' in res) {
        setError(res.error)
      } else {
        router.refresh()
      }
    })
  }

  if (!open) {
    return (
      <Button
        variant="outline"
        onClick={() => setOpen(true)}
        className="text-berry-700 border-berry-200 hover:bg-berry-50"
      >
        <RotateCcw className="h-4 w-4" />
        Demander un remboursement
      </Button>
    )
  }

  return (
    <div className="rounded-xl border border-berry-200 bg-berry-50/50 p-4 space-y-4 w-full max-w-2xl">
      <div className="flex items-start gap-3">
        <div className="h-9 w-9 rounded-lg bg-berry-100 text-berry-700 flex items-center justify-center shrink-0">
          <RotateCcw className="h-4 w-4" />
        </div>
        <div>
          <p className="font-serif text-lg font-semibold text-ink-900">
            Demande de remboursement
          </p>
          <p className="text-sm text-ink-600 mt-0.5">
            Décrivez votre problème. La boutique examinera votre demande.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        {error && <Alert variant="danger">{error}</Alert>}

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="refund-category" className="text-sm">
              Motif *
            </Label>
            <select
              id="refund-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              required
              className="h-10 w-full rounded-md border border-cream-300 bg-white px-3 text-sm text-ink-900 focus:outline-none focus:ring-2 focus:ring-berry-500"
            >
              <option value="">— Choisir —</option>
              {CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="refund-amount" className="text-sm">
              Montant demandé *
            </Label>
            <Input
              id="refund-amount"
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              min={0}
              max={orderTotal}
              step={100}
              required
            />
            <p className="text-xs text-ink-400">
              Total commande : {orderTotal.toLocaleString('fr-FR')} F CFA
            </p>
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="refund-reason" className="text-sm">
            Description * ({reason.length}/2000)
          </Label>
          <Textarea
            id="refund-reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={4}
            maxLength={2000}
            required
            placeholder="Expliquez ce qui s'est passé : produit non conforme, retard, erreur de commande..."
          />
        </div>

        <div className="space-y-1.5">
          <Label className="text-sm">
            Photos justificatives (recommandé)
          </Label>
          <RefundAttachmentsUploader
            refundId={orderId}
            value={attachments}
            onChange={setAttachments}
          />
        </div>

        <div className="flex gap-2 flex-wrap pt-1">
          <Button type="submit" size="sm" disabled={isPending}>
            {isPending ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Envoi...
              </>
            ) : (
              'Envoyer ma demande'
            )}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setOpen(false)}
            disabled={isPending}
          >
            Annuler
          </Button>
        </div>

        <p className="text-xs text-ink-500 flex items-start gap-1.5 pt-1">
          <AlertCircle className="h-3 w-3 shrink-0 mt-0.5" />
          La boutique peut vous demander des informations complémentaires avant
          de décider. Vous serez notifié par email et in-app.
        </p>
      </form>
    </div>
  )
}