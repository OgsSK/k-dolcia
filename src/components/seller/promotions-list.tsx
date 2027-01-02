'use client'

import { useState, useTransition } from 'react'
import {
  Plus,
  Edit3,
  Trash2,
  Loader2,
  Tag,
  Power,
  Calendar,
  Percent,
  Wallet,
  Truck,
  Zap,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Alert } from '@/components/ui/alert'
import { cn } from '@/lib/utils'
import {
  PromotionForm,
  type PromotionProductOption,
} from './promotion-form'
import {
  togglePromotionAction,
  deletePromotionAction,
} from '@/actions/promotions'

export interface PromotionItem {
  id: string
  name: string
  description: string | null
  code: string | null
  scope?: 'all' | 'products'
  scope_ids?: string[]
  type: string
  value: number
  min_order_amount: number | null
  max_discount_amount: number | null
  starts_at: string
  ends_at: string
  max_uses: number | null
  max_uses_per_user: number
  current_uses: number
  is_active: boolean
}

interface Props {
  promotions: PromotionItem[]
  /** Liste des produits du vendeur (pour le sélecteur "promo ciblée"). */
  products?: PromotionProductOption[]
}

function typeIcon(type: string) {
  if (type === 'percentage') return Percent
  if (type === 'fixed_amount') return Wallet
  return Truck
}

export function PromotionsList({ promotions, products }: Props) {
  const [isPending, startTransition] = useTransition()
  const [mode, setMode] = useState<'list' | 'add' | string>('list')
  const [error, setError] = useState<string | null>(null)

  function handleToggle(id: string, active: boolean) {
    setError(null)
    startTransition(async () => {
      const res = await togglePromotionAction(id, active)
      if (res && 'error' in res) setError(res.error)
    })
  }

  function handleDelete(id: string) {
    if (!confirm('Supprimer cette promotion ?')) return
    setError(null)
    startTransition(async () => {
      const res = await deletePromotionAction(id)
      if (res && 'error' in res) setError(res.error)
    })
  }

  return (
    <div className="space-y-4">
      {error && <Alert variant="danger">{error}</Alert>}

      {mode === 'list' && (
        <>
          {promotions.length === 0 ? (
            <div className="rounded-xl border border-dashed border-cream-300 bg-white p-8 text-center">
              <Tag className="h-8 w-8 text-ink-300 mx-auto mb-2" />
              <p className="text-sm text-ink-500">
                Aucune promotion créée pour le moment.
              </p>
              <p className="text-xs text-ink-400 mt-1">
                Créez un code promo ou une promo automatique pour offrir une
                réduction à vos clients.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {promotions.map((p) => {
                const now = new Date()
                const isExpired = new Date(p.ends_at) < now
                const isScheduled = new Date(p.starts_at) > now
                const Icon = typeIcon(p.type)
                const isAuto = p.code === null
                const isProductsScope =
                  isAuto && p.scope === 'products'

                return (
                  <div
                    key={p.id}
                    className={cn(
                      'rounded-lg border bg-white p-4',
                      p.is_active && !isExpired
                        ? 'border-cream-300'
                        : 'border-cream-200 opacity-70'
                    )}
                  >
                    <div className="flex items-start justify-between gap-3 flex-wrap">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap mb-1">
                          <span className="font-medium text-ink-900">
                            {p.name}
                          </span>

                          {/* Badge code promo OU badge auto */}
                          {isAuto ? (
                            <Badge
                              variant="honey"
                              className="text-[10px] gap-1"
                            >
                              <Zap className="h-2.5 w-2.5" />
                              Auto
                              {isProductsScope ? (
                                <span>
                                  · {p.scope_ids?.length ?? 0} produit
                                  {(p.scope_ids?.length ?? 0) > 1 ? 's' : ''}
                                </span>
                              ) : (
                                <span>· toute la boutique</span>
                              )}
                            </Badge>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded bg-berry-50 px-2 py-0.5 font-mono text-xs font-semibold text-berry-700">
                              {p.code}
                            </span>
                          )}

                          {p.is_active && !isExpired && !isScheduled && (
                            <Badge variant="success" className="text-[10px]">
                              Active
                            </Badge>
                          )}
                          {!p.is_active && (
                            <Badge variant="default" className="text-[10px]">
                              Désactivée
                            </Badge>
                          )}
                          {isExpired && (
                            <Badge variant="danger" className="text-[10px]">
                              Expirée
                            </Badge>
                          )}
                          {isScheduled && p.is_active && (
                            <Badge variant="info" className="text-[10px]">
                              Programmée
                            </Badge>
                          )}
                        </div>

                        <div className="flex items-center gap-3 text-sm text-ink-700 flex-wrap">
                          <span className="inline-flex items-center gap-1">
                            <Icon className="h-3.5 w-3.5 text-berry-600" />
                            {p.type === 'percentage' && (
                              <>
                                -{p.value}%
                                {p.max_discount_amount && (
                                  <span className="text-ink-500">
                                    {' '}
                                    (max{' '}
                                    {p.max_discount_amount.toLocaleString(
                                      'fr-FR'
                                    )}{' '}
                                    F)
                                  </span>
                                )}
                              </>
                            )}
                            {p.type === 'fixed_amount' &&
                              `-${p.value.toLocaleString('fr-FR')} F`}
                            {p.type === 'free_delivery' &&
                              'Livraison offerte'}
                          </span>

                          {/* Compteur d'utilisations : uniquement pour les codes promo */}
                          {!isAuto && (
                            <span className="text-ink-500 text-xs">
                              {p.current_uses} / {p.max_uses ?? '∞'}{' '}
                              utilisations
                            </span>
                          )}
                        </div>

                        <p className="text-xs text-ink-500 flex items-center gap-1 mt-1">
                          <Calendar className="h-3 w-3" />
                          Du{' '}
                          {new Date(p.starts_at).toLocaleDateString('fr-FR', {
                            day: '2-digit',
                            month: 'short',
                          })}{' '}
                          au{' '}
                          {new Date(p.ends_at).toLocaleDateString('fr-FR', {
                            day: '2-digit',
                            month: 'short',
                          })}
                        </p>

                        {p.description && (
                          <p className="text-xs text-ink-500 mt-1 italic">
                            « {p.description} »
                          </p>
                        )}
                      </div>

                      <div className="flex gap-1 shrink-0">
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => handleToggle(p.id, !p.is_active)}
                          disabled={isPending}
                          aria-label={
                            p.is_active ? 'Désactiver' : 'Activer'
                          }
                          title={p.is_active ? 'Désactiver' : 'Activer'}
                        >
                          <Power
                            className={cn(
                              'h-4 w-4',
                              p.is_active
                                ? 'text-success-600'
                                : 'text-ink-400'
                            )}
                          />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => setMode(p.id)}
                          disabled={isPending}
                          aria-label="Modifier"
                        >
                          <Edit3 className="h-4 w-4" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => handleDelete(p.id)}
                          disabled={isPending}
                          className="text-danger-600 hover:bg-danger-50"
                          aria-label="Supprimer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          <Button
            onClick={() => setMode('add')}
            variant="outline"
            disabled={isPending}
          >
            <Plus className="h-4 w-4" />
            Créer une promotion
          </Button>
        </>
      )}

      {mode === 'add' && (
        <div className="rounded-lg border border-berry-200 bg-berry-50 p-4">
          <h3 className="font-medium text-ink-900 mb-3">
            Nouvelle promotion
          </h3>
          <PromotionForm
            products={products}
            onDone={() => setMode('list')}
          />
        </div>
      )}

      {mode !== 'list' &&
        mode !== 'add' &&
        (() => {
          const p = promotions.find((x) => x.id === mode)
          return p ? (
            <div className="rounded-lg border border-berry-200 bg-berry-50 p-4">
              <h3 className="font-medium text-ink-900 mb-3">
                Modifier la promotion
              </h3>
              <PromotionForm
                promotion={p}
                products={products}
                onDone={() => setMode('list')}
              />
            </div>
          ) : null
        })()}
    </div>
  )
}