'use client'

import { useEffect, useState, useTransition } from 'react'
import { Loader2, Zap, Tag, Calendar, Package, Check } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Alert } from '@/components/ui/alert'
import { cn } from '@/lib/utils'
import {
  createPromotionAction,
  updatePromotionAction,
  type PromotionState,
} from '@/actions/promotions'
import type { PromotionItem } from './promotions-list'

export interface PromotionProductOption {
  id: string
  name: string
  base_price: number
  image_url?: string | null
}

interface Props {
  promotion?: PromotionItem
  products?: PromotionProductOption[]
  onDone: () => void
  /** Permet à l'admin de créer une promo via adminCreatePromotionAction(storeId, input) */
  createAction?: (input: unknown) => Promise<PromotionState>
}

type PromoMode = 'code' | 'auto'
type PromoType = 'percentage' | 'fixed_amount' | 'free_delivery'

function toLocalDatetimeValue(iso: string): string {
  const d = new Date(iso)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export function PromotionForm({
  promotion,
  products = [],
  onDone,
  createAction,
}: Props) {
  const isEdit = !!promotion
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  // Mode
  const [mode, setMode] = useState<PromoMode>(
    promotion && promotion.code === null ? 'auto' : 'code'
  )

  // Champs communs
  const [name, setName] = useState(promotion?.name ?? '')
  const [description, setDescription] = useState(promotion?.description ?? '')
  const [type, setType] = useState<PromoType>(
    (promotion?.type as PromoType) ?? 'percentage'
  )
  const [value, setValue] = useState<number>(promotion?.value ?? 10)
  const [maxDiscount, setMaxDiscount] = useState<string>(
    promotion?.max_discount_amount != null
      ? String(promotion.max_discount_amount)
      : ''
  )
  const [startsAt, setStartsAt] = useState(
    promotion
      ? toLocalDatetimeValue(promotion.starts_at)
      : toLocalDatetimeValue(new Date().toISOString())
  )
  const [endsAt, setEndsAt] = useState(
    promotion
      ? toLocalDatetimeValue(promotion.ends_at)
      : toLocalDatetimeValue(
          new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString()
        )
  )
  const [isActive, setIsActive] = useState(promotion?.is_active ?? true)

  // Champs code promo
  const [code, setCode] = useState(promotion?.code ?? '')
  const [minOrder, setMinOrder] = useState(
    promotion?.min_order_amount != null
      ? String(promotion.min_order_amount)
      : ''
  )
  const [maxUses, setMaxUses] = useState(
    promotion?.max_uses != null ? String(promotion.max_uses) : ''
  )
  const [maxUsesPerUser, setMaxUsesPerUser] = useState(
    String(promotion?.max_uses_per_user ?? 1)
  )

  // Champs auto promo
  const [scope, setScope] = useState<'all' | 'products'>(
    promotion?.scope === 'products' ? 'products' : 'all'
  )
  const [selectedProductIds, setSelectedProductIds] = useState<string[]>(
    promotion?.scope_ids ?? []
  )

  // Si on passe en mode auto alors que type === free_delivery → reset
  useEffect(() => {
    if (mode === 'auto' && type === 'free_delivery') {
      setType('percentage')
    }
  }, [mode, type])

  function toggleProduct(id: string) {
    setSelectedProductIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    )
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)

    if (!name.trim()) return setError('Le nom est obligatoire')
    if (mode === 'code' && !code.trim())
      return setError('Le code promo est obligatoire')
    if (type !== 'free_delivery' && value <= 0)
      return setError('La valeur doit être positive')
    if (
      mode === 'auto' &&
      scope === 'products' &&
      selectedProductIds.length === 0
    ) {
      return setError('Sélectionnez au moins un produit')
    }
    if (new Date(endsAt) <= new Date(startsAt)) {
      return setError('La date de fin doit être après la date de début')
    }

    const payload = {
      name: name.trim(),
      description: description.trim() || '',
      code: mode === 'code' ? code.trim() : null,
      scope: mode === 'auto' ? scope : 'all',
      scope_ids:
        mode === 'auto' && scope === 'products' ? selectedProductIds : [],
      type,
      value: type === 'free_delivery' ? 0 : Number(value),
      min_order_amount: mode === 'code' && minOrder ? Number(minOrder) : null,
      max_discount_amount: maxDiscount ? Number(maxDiscount) : null,
      starts_at: new Date(startsAt).toISOString(),
      ends_at: new Date(endsAt).toISOString(),
      max_uses: mode === 'code' && maxUses ? Number(maxUses) : null,
      max_uses_per_user: mode === 'code' ? Number(maxUsesPerUser) : 1,
      is_active: isActive,
    }

    startTransition(async () => {
      const res =
        isEdit && promotion
          ? await updatePromotionAction(promotion.id, payload)
          : createAction
            ? await createAction(payload)
            : await createPromotionAction(payload)
      if (res && 'error' in res) setError(res.error)
      else onDone()
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && <Alert variant="danger">{error}</Alert>}

      {/* Mode */}
      <div>
        <label className="block text-sm font-medium text-ink-700 mb-2">
          Type de promotion
        </label>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setMode('code')}
            disabled={isPending}
            className={cn(
              'flex items-start gap-2 rounded-lg border p-3 text-left transition',
              mode === 'code'
                ? 'border-berry-400 bg-berry-50'
                : 'border-cream-300 bg-white hover:bg-cream-50'
            )}
          >
            <Tag
              className={cn(
                'h-4 w-4 mt-0.5',
                mode === 'code' ? 'text-berry-600' : 'text-ink-400'
              )}
            />
            <div>
              <div className="font-medium text-sm text-ink-900">
                Code promo
              </div>
              <div className="text-xs text-ink-500">
                Le client saisit un code
              </div>
            </div>
          </button>
          <button
            type="button"
            onClick={() => setMode('auto')}
            disabled={isPending}
            className={cn(
              'flex items-start gap-2 rounded-lg border p-3 text-left transition',
              mode === 'auto'
                ? 'border-honey-400 bg-honey-50'
                : 'border-cream-300 bg-white hover:bg-cream-50'
            )}
          >
            <Zap
              className={cn(
                'h-4 w-4 mt-0.5',
                mode === 'auto' ? 'text-honey-600' : 'text-ink-400'
              )}
            />
            <div>
              <div className="font-medium text-sm text-ink-900">
                Promo automatique
              </div>
              <div className="text-xs text-ink-500">Appliquée sans code</div>
            </div>
          </button>
        </div>
      </div>

      {/* Code */}
      {mode === 'code' && (
        <div>
          <label className="block text-sm font-medium text-ink-700 mb-1">
            Code promo <span className="text-danger-600">*</span>
          </label>
          <input
            type="text"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="EX: SUMMER20"
            className="w-full rounded-lg border border-cream-300 px-3 py-2 text-sm font-mono uppercase"
            disabled={isPending}
            required
          />
          <p className="text-xs text-ink-500 mt-1">
            3-30 car., lettres/chiffres/tirets
          </p>
        </div>
      )}

      {/* Scope (auto) */}
      {mode === 'auto' && (
        <div>
          <label className="block text-sm font-medium text-ink-700 mb-2">
            Cible de la promo
          </label>
          <div className="space-y-2">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                checked={scope === 'all'}
                onChange={() => setScope('all')}
                disabled={isPending}
              />
              <span className="text-sm">Toute la boutique</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                checked={scope === 'products'}
                onChange={() => setScope('products')}
                disabled={isPending}
              />
              <span className="text-sm">Produits spécifiques</span>
            </label>
          </div>
        </div>
      )}

      {/* Multi-select produits */}
      {mode === 'auto' && scope === 'products' && (
        <div>
          <label className="block text-sm font-medium text-ink-700 mb-2">
            Produits ({selectedProductIds.length} sélectionné
            {selectedProductIds.length > 1 ? 's' : ''})
          </label>
          {products.length === 0 ? (
            <p className="text-xs text-ink-500 italic">
              Aucun produit dans votre boutique
            </p>
          ) : (
            <div className="max-h-60 overflow-y-auto rounded-lg border border-cream-300 bg-white">
              {products.map((prod) => {
                const checked = selectedProductIds.includes(prod.id)
                return (
                  <label
                    key={prod.id}
                    className={cn(
                      'flex items-center gap-2.5 px-3 py-2 cursor-pointer hover:bg-cream-50 border-b border-cream-200 last:border-b-0',
                      checked && 'bg-honey-50'
                    )}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleProduct(prod.id)}
                      disabled={isPending}
                    />

                    {/* ✅ Photo du produit (fallback icône si pas d'image) */}
                    {prod.image_url ? (
                      <img
                        src={prod.image_url}
                        alt={prod.name}
                        className="h-9 w-9 rounded-md object-cover shrink-0 bg-cream-100 border border-cream-200"
                      />
                    ) : (
                      <div className="h-9 w-9 rounded-md bg-cream-100 border border-cream-200 flex items-center justify-center shrink-0">
                        <Package className="h-4 w-4 text-ink-400" />
                      </div>
                    )}

                    <span className="flex-1 text-sm text-ink-800 truncate">
                      {prod.name}
                    </span>
                    <span className="text-xs text-ink-500 tabular-nums shrink-0">
                      {prod.base_price.toLocaleString('fr-FR')} F
                    </span>
                    {checked && (
                      <Check className="h-3.5 w-3.5 text-honey-600 shrink-0" />
                    )}
                  </label>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* Nom */}
      <div>
        <label className="block text-sm font-medium text-ink-700 mb-1">
          Nom <span className="text-danger-600">*</span>
        </label>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Ex: Soldes d'hiver"
          className="w-full rounded-lg border border-cream-300 px-3 py-2 text-sm"
          disabled={isPending}
          required
        />
      </div>

      {/* Description */}
      <div>
        <label className="block text-sm font-medium text-ink-700 mb-1">
          Description
        </label>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={2}
          placeholder="Description optionnelle"
          className="w-full rounded-lg border border-cream-300 px-3 py-2 text-sm"
          disabled={isPending}
        />
      </div>

      {/* Type + Valeur */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-sm font-medium text-ink-700 mb-1">
            Type de remise
          </label>
          <select
            value={type}
            onChange={(e) => setType(e.target.value as PromoType)}
            className="w-full rounded-lg border border-cream-300 px-3 py-2 text-sm"
            disabled={isPending}
          >
            <option value="percentage">Pourcentage</option>
            <option value="fixed_amount">Montant fixe (F)</option>
            {mode === 'code' && (
              <option value="free_delivery">Livraison offerte</option>
            )}
          </select>
        </div>
        {type !== 'free_delivery' && (
          <div>
            <label className="block text-sm font-medium text-ink-700 mb-1">
              Valeur <span className="text-danger-600">*</span>
            </label>
            <div className="relative">
              <input
                type="number"
                value={value}
                onChange={(e) => setValue(Number(e.target.value))}
                min={0}
                max={type === 'percentage' ? 100 : undefined}
                step={type === 'percentage' ? 1 : 50}
                className="w-full rounded-lg border border-cream-300 px-3 py-2 text-sm pr-8"
                disabled={isPending}
                required
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-ink-500">
                {type === 'percentage' ? '%' : 'F'}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Plafond */}
      <div>
        <label className="block text-sm font-medium text-ink-700 mb-1">
          Plafond de remise (F) — optionnel
        </label>
        <input
          type="number"
          value={maxDiscount}
          onChange={(e) => setMaxDiscount(e.target.value)}
          min={0}
          placeholder="Ex: 5000"
          className="w-full rounded-lg border border-cream-300 px-3 py-2 text-sm"
          disabled={isPending}
        />
      </div>

      {/* Champs code only */}
      {mode === 'code' && (
        <>
          <div>
            <label className="block text-sm font-medium text-ink-700 mb-1">
              Montant minimum (F) — optionnel
            </label>
            <input
              type="number"
              value={minOrder}
              onChange={(e) => setMinOrder(e.target.value)}
              min={0}
              placeholder="Ex: 10000"
              className="w-full rounded-lg border border-cream-300 px-3 py-2 text-sm"
              disabled={isPending}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-ink-700 mb-1">
                Utilisations max (total)
              </label>
              <input
                type="number"
                value={maxUses}
                onChange={(e) => setMaxUses(e.target.value)}
                min={1}
                placeholder="∞"
                className="w-full rounded-lg border border-cream-300 px-3 py-2 text-sm"
                disabled={isPending}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-ink-700 mb-1">
                Utilisations max / client
              </label>
              <input
                type="number"
                value={maxUsesPerUser}
                onChange={(e) => setMaxUsesPerUser(e.target.value)}
                min={1}
                max={100}
                className="w-full rounded-lg border border-cream-300 px-3 py-2 text-sm"
                disabled={isPending}
              />
            </div>
          </div>
        </>
      )}

      {/* Dates */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-sm font-medium text-ink-700 mb-1">
            <Calendar className="inline h-3.5 w-3.5 mr-1" />
            Début <span className="text-danger-600">*</span>
          </label>
          <input
            type="datetime-local"
            value={startsAt}
            onChange={(e) => setStartsAt(e.target.value)}
            className="w-full rounded-lg border border-cream-300 px-3 py-2 text-sm"
            disabled={isPending}
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-ink-700 mb-1">
            <Calendar className="inline h-3.5 w-3.5 mr-1" />
            Fin <span className="text-danger-600">*</span>
          </label>
          <input
            type="datetime-local"
            value={endsAt}
            onChange={(e) => setEndsAt(e.target.value)}
            className="w-full rounded-lg border border-cream-300 px-3 py-2 text-sm"
            disabled={isPending}
            required
          />
        </div>
      </div>

      {/* Active */}
      <label className="flex items-center gap-2 cursor-pointer">
        <input
          type="checkbox"
          checked={isActive}
          onChange={(e) => setIsActive(e.target.checked)}
          disabled={isPending}
        />
        <span className="text-sm">
          {mode === 'auto' ? 'Activer immédiatement' : 'Active'}
        </span>
      </label>

      {/* Actions */}
      <div className="flex gap-2 pt-2">
        <Button type="submit" disabled={isPending}>
          {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
          {isEdit ? 'Mettre à jour' : 'Créer la promotion'}
        </Button>
        <Button
          type="button"
          variant="ghost"
          onClick={onDone}
          disabled={isPending}
        >
          Annuler
        </Button>
      </div>
    </form>
  )
}