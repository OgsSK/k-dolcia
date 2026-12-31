export interface ProductOptionGroup {
  id: string
  product_id: string
  name: string
  selection_type: 'single' | 'multiple'
  is_required: boolean
  display_order: number
  options: ProductOption[]
}

export interface ProductOption {
  id: string
  group_id: string
  name: string
  price_delta: number
  is_default: boolean
  display_order: number
  is_active: boolean
}

export interface SelectedOption {
  group_id: string
  group_name: string
  option_id: string
  option_name: string
  price_delta: number
}

/** Calcule le prix final d'un produit avec ses options sélectionnées */
export function calculatePriceWithOptions(
  basePrice: number,
  selectedOptions: SelectedOption[]
): number {
  const delta = selectedOptions.reduce(
    (sum, o) => sum + (o.price_delta ?? 0),
    0
  )
  return basePrice + delta
}

/** Vérifie qu'une sélection respecte les contraintes (obligatoire, single, etc.) */
export function validateSelection(
  groups: ProductOptionGroup[],
  selected: SelectedOption[]
): { valid: boolean; error?: string } {
  const selectedByGroup = new Map<string, SelectedOption[]>()
  for (const s of selected) {
    const arr = selectedByGroup.get(s.group_id) ?? []
    arr.push(s)
    selectedByGroup.set(s.group_id, arr)
  }

  for (const g of groups) {
    const chosen = selectedByGroup.get(g.id) ?? []

    if (g.is_required && chosen.length === 0) {
      return {
        valid: false,
        error: `Veuillez sélectionner une option pour "${g.name}"`,
      }
    }
    if (g.selection_type === 'single' && chosen.length > 1) {
      return {
        valid: false,
        error: `Une seule option possible pour "${g.name}"`,
      }
    }
    // Vérifier que chaque option choisie appartient bien au groupe
    for (const c of chosen) {
      const exists = g.options.some((o) => o.id === c.option_id)
      if (!exists) {
        return {
          valid: false,
          error: `Option invalide pour "${g.name}"`,
        }
      }
    }
  }

  return { valid: true }
}