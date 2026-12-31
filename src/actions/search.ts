// src/actions/search.ts

'use server'

import { createPublicClient } from '@/lib/supabase/public'

export interface SuggestionProduct {
  id: string
  slug: string | null
  name: string
  base_price: number
  image_url: string | null
  store_name: string | null
}

export interface SuggestionStore {
  id: string
  slug: string
  name: string
  logo_url: string | null
  district: string | null
  city: string | null
}

export interface SuggestionsResult {
  products: SuggestionProduct[]
  stores: SuggestionStore[]
}

function sanitize(s: string): string {
  // Retire les caractères qui perturbent ILIKE et .or()
  return s.replace(/[%_\\,()"'*:]/g, '').trim().slice(0, 80)
}

function mapProduct(p: any): SuggestionProduct | null {
  if (!p) return null
  const imgs = p.product_images ?? []
  const primary =
    imgs.find((i: any) => i.is_primary)?.url ??
    [...imgs].sort((a: any, b: any) => a.display_order - b.display_order)[0]
      ?.url ??
    null
  return {
    id: p.id,
    slug: p.slug ?? null,
    name: p.name,
    base_price: Number(p.base_price),
    image_url: primary,
    store_name: p.stores?.name ?? null,
  }
}

export async function searchSuggestionsAction(
  query: string
): Promise<SuggestionsResult> {
  const q = sanitize(query)
  if (q.length < 2) return { products: [], stores: [] }

  const supabase = createPublicClient()
  const pattern = `%${q}%`

  const [byNameRes, byOptionRes, byGroupRes, storesRes] = await Promise.all([
    // 1) Produits par nom ou description (comportement existant)
    supabase
      .from('products')
      .select(
        `
        id, slug, name, base_price,
        product_images ( url, is_primary, display_order ),
        stores!inner ( name, slug )
      `
      )
      .eq('is_active', true)
      .eq('moderation_status', 'approved')
      .or(`name.ilike.${pattern},description.ilike.${pattern}`)
      .limit(5),

    // 2) Produits via nom d'option / variante (ex. "xxl", "chocolat")
    supabase
      .from('product_options')
      .select(
        `
        id, name,
        product_option_groups!inner (
          product_id,
          products!inner (
            id, slug, name, base_price,
            product_images ( url, is_primary, display_order ),
            stores ( name, slug )
          )
        )
      `
      )
      .ilike('name', pattern)
      .eq('product_option_groups.products.is_active', true)
      .eq('product_option_groups.products.moderation_status', 'approved')
      .limit(8),

    // 3) Produits via nom de groupe (ex. "taille", "parfum", "accompagnement")
    supabase
      .from('product_option_groups')
      .select(
        `
        id, name,
        products!inner (
          id, slug, name, base_price,
          product_images ( url, is_primary, display_order ),
          stores ( name, slug )
        )
      `
      )
      .ilike('name', pattern)
      .eq('products.is_active', true)
      .eq('products.moderation_status', 'approved')
      .limit(6),

    // 4) Boutiques : nom + quartier + ville
    supabase
      .from('stores')
      .select('id, slug, name, logo_url, district, city')
      .eq('is_active', true)
      .eq('moderation_status', 'approved')
      .or(
        `name.ilike.${pattern},district.ilike.${pattern},city.ilike.${pattern}`
      )
      .limit(4),
  ])

  // ============================================================
  // Fusion des produits (dédup par id)
  // ============================================================
  const productMap = new Map<string, SuggestionProduct>()

  function addProduct(p: any) {
    const m = mapProduct(p)
    if (m && !productMap.has(m.id)) productMap.set(m.id, m)
  }

  for (const p of byNameRes.data ?? []) addProduct(p)

  for (const opt of byOptionRes.data ?? []) {
    const group: any = (opt as any).product_option_groups
    addProduct(group?.products)
  }

  for (const grp of byGroupRes.data ?? []) {
    addProduct((grp as any).products)
  }

  const products = Array.from(productMap.values()).slice(0, 8)

  const stores: SuggestionStore[] = (storesRes.data ?? []).map((s: any) => ({
    id: s.id,
    slug: s.slug,
    name: s.name,
    logo_url: s.logo_url,
    district: s.district,
    city: s.city,
  }))

  return { products, stores }
}