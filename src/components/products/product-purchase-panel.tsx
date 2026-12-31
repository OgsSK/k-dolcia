// src/components/products/product-purchase-panel.tsx

'use client'

import { useEffect, useMemo, useState } from 'react'
import {
  ProductOptionsSelector,
  type ProductOptionGroup,
} from './product-options-selector'
import { AddToCartButton } from './add-to-cart-button'
import { Card, CardContent } from '@/components/ui/card'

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
  /** Appelé quand la sélection change : renvoie les URLs des variantes choisies qui ont une image */
  onOptionImagesChange?: (urls: string[]) => void
}

function initialSelection(groups: ProductOptionGroup[]): Record<string, string[]> {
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
  onOptionImagesChange,
}: Props) {
  const [selected, setSelected] = useState<Record<string, string[]>>(() =>
    initialSelection(groups)
  )

  // ✅ Dès que la sélection change, on remonte les images des variantes choisies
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

  const unitPrice = basePrice + optionsPrice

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
            <div className="border-t border-cream-200 pt-3 text-sm flex items-center justify-between">
              <span className="text-ink-500">Prix avec options</span>
              <span className="font-bold text-ink-900 tabular-nums">
                {unitPrice.toLocaleString('fr-FR')} FCFA
              </span>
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