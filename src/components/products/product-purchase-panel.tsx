// src/components/products/product-purchase-panel.tsx

'use client'

import { useEffect, useMemo, useState } from 'react'
import { Zap } from 'lucide-react'
import {
  ProductOptionsSelector,
  type ProductOptionGroup,
} from './product-options-selector'
import { AddToCartButton } from './add-to-cart-button'
import { Card, CardContent } from '@/components/ui/card'
import { applyPromoToPrice, type PromoRule } from '@/lib/promotions/apply'

interface Props {
  productId: string
  productSlug: string
  basePrice: number
  availability: string
  groups: ProductOptionGroup[]
  isOwner?: boolean
  storeIsOpen?: boolean
  storeIsActive?: boolean
  storeSlug?: string
  promo?: PromoRule | null
  onOptionImagesChange?: (urls: string[]) => void
}

function initialSelection(
  groups: ProductOptionGroup[]
): Record<string, string[]> {
  const sel: Record<string, string[]> = {}
  for (const g of groups) {
    const active = g.options.filter((o) => o.is_active)
    if (g.selection_type === 'single') {
      const def = active.find((o) => o.is_default)
      sel[g.id] = def ? [def.id] : []
    } else {
      sel[g.id] = active.filter((o) => o.is_default).map((o) => o.id)
    }
  }
  return sel
}

export function ProductPurchasePanel({
  productId,
  productSlug,
  basePrice,
  availability,
  groups,
  isOwner = false,
  storeIsOpen = true,
  storeIsActive = true,
  storeSlug,
  promo,
  onOptionImagesChange,
}: Props) {
  const [selected, setSelected] = useState<Record<string, string[]>>(() =>
    initialSelection(groups)
  )

  useEffect(() => {
    if (!onOptionImagesChange) return
    const urls: string[] = []
    for (const g of groups) {
      const chosen = selected[g.id] ?? []
      for (const optId of chosen) {
        const opt = g.options.find((o) => o.id === optId)
        if (opt?.image_url) urls.push(opt.image_url)
      }
    }
    onOptionImagesChange(urls)
  }, [selected, groups, onOptionImagesChange])

  function handleToggle(groupId: string, optionId: string) {
    const group = groups.find((g) => g.id === groupId)
    if (!group) return
    setSelected((prev) => {
      const current = prev[groupId] ?? []
      if (group.selection_type === 'single') {
        return { ...prev, [groupId]: [optionId] }
      }
      const exists = current.includes(optionId)
      return {
        ...prev,
        [groupId]: exists
          ? current.filter((id) => id !== optionId)
          : [...current, optionId],
      }
    })
  }

  const { optionsPrice, selectedOptionsForCart, isValid, missingGroup } =
    useMemo(() => {
      let price = 0
      const flat: { group_id: string; option_id: string }[] = []
      let valid = true
      let missing: string | null = null

      for (const g of groups) {
        const chosen = selected[g.id] ?? []
        const activeOpts = g.options.filter((o) => o.is_active)
        if (g.is_required && chosen.length === 0) {
          valid = false
          missing = g.name
        }
        for (const optId of chosen) {
          const opt = activeOpts.find((o) => o.id === optId)
          if (opt) {
            price += opt.price_delta
            flat.push({ group_id: g.id, option_id: opt.id })
          }
        }
      }
      return {
        optionsPrice: price,
        selectedOptionsForCart: flat,
        isValid: valid,
        missingGroup: missing,
      }
    }, [groups, selected])

  // Prix catalogue = base + options (celui qui est stocké au panier)
  const catalogueUnitPrice = basePrice + optionsPrice

  // Promo appliquée sur le prix catalogue avec options
  const { final: finalUnitPrice, discount: promoDiscount } = applyPromoToPrice(
    catalogueUnitPrice,
    promo
  )

  return (
    <div className="space-y-4">
      {groups.length > 0 && (
        <Card>
          <CardContent className="p-4 space-y-4">
            <ProductOptionsSelector
              groups={groups}
              selected={selected}
              onToggle={handleToggle}
            />
            <div className="border-t border-cream-200 pt-3 text-sm flex items-center justify-between gap-3">
              <span className="text-ink-500">Prix avec options</span>
              <div className="flex items-center gap-2 flex-wrap justify-end">
                {promoDiscount > 0 && (
                  <>
                    <span className="text-ink-400 line-through tabular-nums">
                      {catalogueUnitPrice.toLocaleString('fr-FR')} FCFA
                    </span>
                    <span className="inline-flex items-center gap-0.5 rounded-full bg-honey-100 text-honey-800 px-2 py-0.5 text-[11px] font-semibold">
                      <Zap className="h-3 w-3" />
                      {promo?.discount_label ??
                        promo?.label ??
                        `-${promoDiscount.toLocaleString('fr-FR')} F`}
                    </span>
                  </>
                )}
                <span className="font-bold text-ink-900 tabular-nums">
                  {finalUnitPrice.toLocaleString('fr-FR')} FCFA
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <AddToCartButton
        productId={productId}
        availability={availability}
        productSlug={productSlug}
        isOwner={isOwner}
        storeIsOpen={storeIsOpen}
        storeIsActive={storeIsActive}
        storeSlug={storeSlug}
        selectedOptions={selectedOptionsForCart}
        optionsValid={isValid}
        optionsHint={
          !isValid && missingGroup
            ? `Veuillez choisir une option pour « ${missingGroup} »`
            : undefined
        }
      />
    </div>
  )
}