'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2, Save } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Alert } from '@/components/ui/alert'
import {
  createPromotionAction,
  updatePromotionAction,
} from '@/actions/promotions'
import { PROMOTION_TYPE_LABELS } from '@/lib/promotions'

interface PromotionInitial {
  id: string
  name: string
  description: string | null
  code: string | null
  type: string
  value: number
  min_order_amount: number | null
  max_discount_amount: number | null
  starts_at: string
  ends_at: string
  max_uses: number | null
  max_uses_per_user: number
  is_active: boolean
}

type FormResult =
  | { error: string }
  | { success: true; id?: string }
  | null

interface Props {
  promotion?: PromotionInitial
  onDone?: () => void
  /** Optionnel : action custom (utilisée par l'admin pour passer store_id) */
  createAction?: (input: any) => Promise<FormResult>
}

function toLocalInput(iso: string | null | undefined): string {
  if (!iso) return ''
  const d = new Date(iso)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(
    d.getDate()
  )}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export function PromotionForm({
  promotion,
  onDone,
  createAction,
}: Props) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  const isEdit = Boolean(promotion)

  const [form, setForm] = useState({
    name: promotion?.name ?? '',
    description: promotion?.description ?? '',
    code: promotion?.code ?? '',
    type: promotion?.type ?? 'percentage',
    value: promotion?.value ?? 10,
    min_order_amount: promotion?.min_order_amount?.toString() ?? '',
    max_discount_amount: promotion?.max_discount_amount?.toString() ?? '',
    starts_at:
      toLocalInput(promotion?.starts_at) ||
      toLocalInput(new Date().toISOString()),
    ends_at:
      toLocalInput(promotion?.ends_at) ||
      toLocalInput(
        new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
      ),
    max_uses: promotion?.max_uses?.toString() ?? '',
    max_uses_per_user: promotion?.max_uses_per_user?.toString() ?? '1',
    is_active: promotion?.is_active ?? true,
  })

  function update<K extends keyof typeof form>(
    key: K,
    value: (typeof form)[K]
  ) {
    setForm((f) => ({ ...f, [key]: value }))
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)

    const input = {
      name: form.name,
      description: form.description,
      code: form.code,
      type: form.type as 'percentage' | 'fixed_amount' | 'free_delivery',
      value: Number(form.value),
      min_order_amount: form.min_order_amount
        ? Number(form.min_order_amount)
        : null,
      max_discount_amount: form.max_discount_amount
        ? Number(form.max_discount_amount)
        : null,
      starts_at: new Date(form.starts_at).toISOString(),
      ends_at: new Date(form.ends_at).toISOString(),
      max_uses: form.max_uses ? Number(form.max_uses) : null,
      max_uses_per_user: Number(form.max_uses_per_user) || 1,
      is_active: form.is_active,
    }

    startTransition(async () => {
      // ✅ Appel custom si fourni (cas admin), sinon action vendeur standard
      const res = isEdit
        ? await updatePromotionAction(promotion!.id, input)
        : createAction
        ? await createAction(input)
        : await createPromotionAction(input)

      if (res && 'error' in res) {
        setError(res.error)
      } else {
        router.refresh()
        onDone?.()
      }
    })
  }

  const isPercentage = form.type === 'percentage'
  const isFreeDelivery = form.type === 'free_delivery'
  const isFixed = form.type === 'fixed_amount'

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && <Alert variant="danger">{error}</Alert>}

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="name">Nom de la promotion *</Label>
          <Input
            id="name"
            value={form.name}
            onChange={(e) => update('name', e.target.value)}
            placeholder="Ex : Promo de lancement"
            required
            maxLength={120}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="code">Code promo *</Label>
          <Input
            id="code"
            value={form.code}
            onChange={(e) =>
              update(
                'code',
                e.target.value
                  .toUpperCase()
                  .replace(/[^A-Z0-9_-]/g, '')
              )
            }
            placeholder="Ex : LANCEMENT10"
            required
            minLength={3}
            maxLength={30}
            style={{ fontFamily: 'monospace' }}
          />
          <p className="text-xs text-ink-400">
            Lettres, chiffres, tirets. Sera affiché en majuscules.
          </p>
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="description">Description (optionnel)</Label>
        <Textarea
          id="description"
          value={form.description}
          onChange={(e) => update('description', e.target.value)}
          rows={2}
          maxLength={500}
          placeholder="Visible par les clients sur la page produit"
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="type">Type de promotion *</Label>
          <select
            id="type"
            value={form.type}
            onChange={(e) => update('type', e.target.value)}
            className="h-10 w-full rounded-md border border-cream-300 bg-white px-3 text-sm text-ink-900 focus:outline-none focus:ring-2 focus:ring-berry-500"
          >
            {Object.entries(PROMOTION_TYPE_LABELS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </div>

        {!isFreeDelivery && (
          <div className="space-y-1.5">
            <Label htmlFor="value">
              {isPercentage ? 'Pourcentage (%)' : 'Montant (FCFA)'} *
            </Label>
            <Input
              id="value"
              type="number"
              min={1}
              max={isPercentage ? 100 : undefined}
              step={isPercentage ? 1 : 100}
              value={form.value}
              onChange={(e) => update('value', Number(e.target.value))}
              required
            />
          </div>
        )}
      </div>

      {isPercentage && (
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="max_discount_amount">
              Réduction maximale (FCFA) — plafond
            </Label>
            <Input
              id="max_discount_amount"
              type="number"
              min={0}
              value={form.max_discount_amount}
              onChange={(e) =>
                update('max_discount_amount', e.target.value)
              }
              placeholder="Ex : 5000 (optionnel)"
            />
            <p className="text-xs text-ink-400">
              Optionnel : plafonne la remise. Ex : -10% max 5 000 F.
            </p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="min_order_amount">
              Montant minimum de commande (FCFA)
            </Label>
            <Input
              id="min_order_amount"
              type="number"
              min={0}
              value={form.min_order_amount}
              onChange={(e) => update('min_order_amount', e.target.value)}
              placeholder="Ex : 10 000 (optionnel)"
            />
          </div>
        </div>
      )}

      {isFixed && (
        <div className="space-y-1.5">
          <Label htmlFor="min_order_amount_fixed">
            Montant minimum de commande (FCFA)
          </Label>
          <Input
            id="min_order_amount_fixed"
            type="number"
            min={0}
            value={form.min_order_amount}
            onChange={(e) => update('min_order_amount', e.target.value)}
            placeholder="Ex : 10 000 (optionnel)"
          />
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="starts_at">Début *</Label>
          <Input
            id="starts_at"
            type="datetime-local"
            value={form.starts_at}
            onChange={(e) => update('starts_at', e.target.value)}
            required
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="ends_at">Fin *</Label>
          <Input
            id="ends_at"
            type="datetime-local"
            value={form.ends_at}
            onChange={(e) => update('ends_at', e.target.value)}
            required
          />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="max_uses">Nombre max d&apos;utilisations</Label>
          <Input
            id="max_uses"
            type="number"
            min={1}
            value={form.max_uses}
            onChange={(e) => update('max_uses', e.target.value)}
            placeholder="Illimité"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="max_uses_per_user">Max par utilisateur *</Label>
          <Input
            id="max_uses_per_user"
            type="number"
            min={1}
            max={100}
            value={form.max_uses_per_user}
            onChange={(e) => update('max_uses_per_user', e.target.value)}
            required
          />
        </div>
      </div>

      <label className="flex items-center gap-2 cursor-pointer">
        <input
          type="checkbox"
          checked={form.is_active}
          onChange={(e) => update('is_active', e.target.checked)}
          className="h-4 w-4 rounded border-ink-300 text-berry-600"
        />
        <span className="text-sm text-ink-900">
          Promotion active (visible par les clients)
        </span>
      </label>

      <div className="flex gap-2 pt-2">
        <Button type="submit" disabled={isPending}>
          {isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          {isEdit ? 'Enregistrer' : 'Créer la promotion'}
        </Button>
        {onDone && (
          <Button
            type="button"
            variant="ghost"
            onClick={onDone}
            disabled={isPending}
          >
            Annuler
          </Button>
        )}
      </div>
    </form>
  )
}