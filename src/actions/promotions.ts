'use server'

import { refresh, revalidatePath, revalidateTag } from 'next/cache'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import type { PromotionCalculation } from '@/lib/promotions'

export type PromotionState =
  | { error: string }
  | { success: true; id?: string }
  | null

// ============================================================
// HELPERS
// ============================================================

async function requireSeller() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'Non authentifié' } as const

  const { data: seller } = await supabase
    .from('seller_profiles')
    .select('id, status, business_name')
    .eq('user_id', user.id)
    .maybeSingle()

  if (!seller || seller.status !== 'approved') {
    return { error: 'Compte vendeur non actif' } as const
  }

  const { data: store } = await supabase
    .from('stores')
    .select('id, name')
    .eq('seller_id', seller.id)
    .is('deleted_at', null)
    .maybeSingle()

  if (!store) return { error: 'Aucune boutique associée' } as const

  return { supabase, user, seller, store } as const
}

async function requireAdmin() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'Non authentifié' } as const

  const admin = createAdminClient()
  const { data: profile } = await admin
    .from('user_profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  if (
    !profile ||
    (profile.role !== 'admin' && profile.role !== 'super_admin')
  ) {
    return { error: 'Action réservée aux administrateurs' } as const
  }

  return { supabase, admin, user } as const
}

// ============================================================
// SCHEMAS — étendus pour auto promos (code null + scope products)
// ============================================================

const promoBaseSchema = z.object({
  name: z.string().min(2, 'Nom trop court').max(120),
  description: z.string().max(500).optional().or(z.literal('')),
  // null / vide = auto promo ; string = code promo
  code: z
    .string()
    .nullish()
    .transform((v) => (v && v.trim() ? v.toUpperCase().trim() : null))
    .refine(
      (v) =>
        v === null ||
        (v.length >= 3 && v.length <= 30 && /^[A-Z0-9_-]+$/.test(v)),
      'Code invalide (3-30 car., lettres/chiffres/tirets)'
    ),
  scope: z.enum(['all', 'products']).default('all'),
  scope_ids: z.array(z.string().uuid()).default([]),
  type: z.enum(['percentage', 'fixed_amount', 'free_delivery']),
  value: z.number().min(0, 'Valeur invalide'),
  min_order_amount: z.number().min(0).nullable().optional(),
  max_discount_amount: z.number().min(0).nullable().optional(),
  starts_at: z.string().min(1, 'Date de début requise'),
  ends_at: z.string().min(1, 'Date de fin requise'),
  max_uses: z.number().int().min(1).nullable().optional(),
  max_uses_per_user: z.number().int().min(1).max(100).default(1),
  is_active: z.boolean().default(true),
})

const promoCreateSchema = promoBaseSchema
  .refine((d) => new Date(d.ends_at) > new Date(d.starts_at), {
    message: 'La date de fin doit être après la date de début',
    path: ['ends_at'],
  })
  .refine(
    (d) => {
      if (d.type === 'percentage') return d.value > 0 && d.value <= 100
      if (d.type === 'fixed_amount') return d.value > 0
      return true
    },
    { message: 'Valeur invalide pour ce type', path: ['value'] }
  )
  .refine(
    (d) => {
      if (d.code === null && d.scope === 'products') {
        return d.scope_ids.length > 0
      }
      return true
    },
    {
      message: 'Sélectionnez au moins un produit pour une promo ciblée',
      path: ['scope_ids'],
    }
  )
  .refine(
    (d) => {
      if (d.code !== null && d.scope === 'products') return false
      return true
    },
    {
      message:
        'Les codes promo doivent cibler toute la commande (scope "all") — utilisez une promo auto pour cibler des produits',
      path: ['scope'],
    }
  )

// ============================================================
// VENDEUR — CRUD
// ⚠️ Utilise createAdminClient() pour les mutations (bypass RLS)
//    La sécurité est assurée par requireSeller() + filtre seller_id
// ============================================================

export async function createPromotionAction(
  input: unknown
): Promise<PromotionState> {
  refresh()
  const parsed = promoCreateSchema.safeParse(input)
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message }
  }

  const ctx = await requireSeller()
  if ('error' in ctx) return { error: ctx.error }
  const { user, seller, store } = ctx

  const d = parsed.data
  const admin = createAdminClient()

  const { data, error } = await admin
    .from('promotions')
    .insert({
      seller_id: seller.id,
      store_id: store.id,
      code: d.code,
      name: d.name.trim(),
      description: d.description?.trim() || null,
      type: d.type,
      value: d.value,
      min_order_amount: d.min_order_amount ?? null,
      max_discount_amount: d.max_discount_amount ?? null,
      scope: d.scope,
      scope_ids: d.scope_ids,
      starts_at: d.starts_at,
      ends_at: d.ends_at,
      max_uses: d.max_uses ?? null,
      max_uses_per_user: d.max_uses_per_user,
      is_active: d.is_active,
      created_by: user.id,
    })
    .select('id')
    .maybeSingle()

  if (error) {
    if (error.code === '23505') {
      return { error: 'Ce code promo est déjà utilisé' }
    }
    // 🔍 Diagnostic : log complet + message exposé à l'UI
    const e: any = error
    console.error('[promotions] insert failed:', {
      code: e.code,
      message: e.message,
      details: e.details,
      hint: e.hint,
    })
    return {
      error: `Erreur création: ${e.code ?? '?'} — ${e.message ?? 'inconnue'}`,
    }
  }

  revalidatePath('/vendeur/promotions')
  revalidateTag('promos')
  return { success: true, id: data?.id }
}

export async function updatePromotionAction(
  promotionId: string,
  input: unknown
): Promise<PromotionState> {
  refresh()
  const parsed = promoCreateSchema.safeParse(input)
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message }
  }

  const ctx = await requireSeller()
  if ('error' in ctx) return { error: ctx.error }
  const { seller } = ctx

  const d = parsed.data
  const admin = createAdminClient()

  const { error } = await admin
    .from('promotions')
    .update({
      code: d.code,
      name: d.name.trim(),
      description: d.description?.trim() || null,
      type: d.type,
      value: d.value,
      min_order_amount: d.min_order_amount ?? null,
      max_discount_amount: d.max_discount_amount ?? null,
      scope: d.scope,
      scope_ids: d.scope_ids,
      starts_at: d.starts_at,
      ends_at: d.ends_at,
      max_uses: d.max_uses ?? null,
      max_uses_per_user: d.max_uses_per_user,
      is_active: d.is_active,
      updated_at: new Date().toISOString(),
    })
    .eq('id', promotionId)
    .eq('seller_id', seller.id) // 🔒 sécurité : le vendeur ne peut modifier que ses propres promos

  if (error) {
    if (error.code === '23505') {
      return { error: 'Ce code promo est déjà utilisé' }
    }
    const e: any = error
    console.error('[promotions] update failed:', {
      code: e.code,
      message: e.message,
      details: e.details,
      hint: e.hint,
    })
    return {
      error: `Erreur mise à jour: ${e.code ?? '?'} — ${e.message ?? 'inconnue'}`,
    }
  }

  revalidatePath('/vendeur/promotions')
  revalidateTag('promos')
  return { success: true, id: promotionId }
}

export async function togglePromotionAction(
  promotionId: string,
  active: boolean
): Promise<PromotionState> {
  refresh()
  const ctx = await requireSeller()
  if ('error' in ctx) return { error: ctx.error }
  const { seller } = ctx

  const admin = createAdminClient()
  const { error } = await admin
    .from('promotions')
    .update({
      is_active: active,
      updated_at: new Date().toISOString(),
    })
    .eq('id', promotionId)
    .eq('seller_id', seller.id)

  if (error) {
    console.error('[promotions] toggle failed:', error)
    return { error: 'Erreur' }
  }
  revalidatePath('/vendeur/promotions')
  revalidateTag('promos')
  return { success: true }
}

export async function deletePromotionAction(
  promotionId: string
): Promise<PromotionState> {
  refresh()
  const ctx = await requireSeller()
  if ('error' in ctx) return { error: ctx.error }
  const { seller } = ctx

  const admin = createAdminClient()
  const { error } = await admin
    .from('promotions')
    .delete()
    .eq('id', promotionId)
    .eq('seller_id', seller.id)

  if (error) {
    console.error('[promotions] delete failed:', error)
    return { error: 'Erreur lors de la suppression' }
  }
  revalidatePath('/vendeur/promotions')
  revalidateTag('promos')
  return { success: true }
}

// ============================================================
// ADMIN — Créer une promo globale ou par boutique
// ============================================================

export async function adminCreatePromotionAction(
  storeId: string | null,
  input: unknown
): Promise<PromotionState> {
  refresh()
  const parsed = promoCreateSchema.safeParse(input)
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message }
  }

  const ctx = await requireAdmin()
  if ('error' in ctx) return { error: ctx.error }
  const { admin, user } = ctx

  const d = parsed.data

  // ⚠️ V1 : une auto promo doit cibler une boutique (pas globale)
  if (d.code === null && storeId === null) {
    return {
      error:
        'Une promo automatique doit cibler une boutique spécifique (pas globale). Les codes promo peuvent rester globaux.',
    }
  }

  let sellerId: string | null = null
  if (storeId) {
    const { data: store } = await admin
      .from('stores')
      .select('seller_id')
      .eq('id', storeId)
      .maybeSingle()
    sellerId = store?.seller_id ?? null
  }

  const { data, error } = await admin
    .from('promotions')
    .insert({
      seller_id: sellerId,
      store_id: storeId,
      code: d.code,
      name: d.name.trim(),
      description: d.description?.trim() || null,
      type: d.type,
      value: d.value,
      min_order_amount: d.min_order_amount ?? null,
      max_discount_amount: d.max_discount_amount ?? null,
      scope: d.scope,
      scope_ids: d.scope_ids,
      starts_at: d.starts_at,
      ends_at: d.ends_at,
      max_uses: d.max_uses ?? null,
      max_uses_per_user: d.max_uses_per_user,
      is_active: d.is_active,
      created_by: user.id,
    })
    .select('id')
    .maybeSingle()

  if (error) {
    if (error.code === '23505') {
      return { error: 'Ce code promo est déjà utilisé' }
    }
    const e: any = error
    console.error('[admin-promotions] insert failed:', {
      code: e.code,
      message: e.message,
      details: e.details,
      hint: e.hint,
    })
    return {
      error: `Erreur création: ${e.code ?? '?'} — ${e.message ?? 'inconnue'}`,
    }
  }

  revalidatePath('/admin/promotions')
  revalidateTag('promos')
  return { success: true, id: data?.id }
}

export async function adminTogglePromotionAction(
  promotionId: string,
  active: boolean
): Promise<PromotionState> {
  refresh()
  const ctx = await requireAdmin()
  if ('error' in ctx) return { error: ctx.error }
  const { admin } = ctx

  const { error } = await admin
    .from('promotions')
    .update({
      is_active: active,
      updated_at: new Date().toISOString(),
    })
    .eq('id', promotionId)

  if (error) return { error: 'Erreur' }
  revalidatePath('/admin/promotions')
  revalidateTag('promos')
  return { success: true }
}

export async function adminDeletePromotionAction(
  promotionId: string
): Promise<PromotionState> {
  refresh()
  const ctx = await requireAdmin()
  if ('error' in ctx) return { error: ctx.error }
  const { admin } = ctx

  const { error } = await admin
    .from('promotions')
    .delete()
    .eq('id', promotionId)

  if (error) return { error: 'Erreur lors de la suppression' }
  revalidatePath('/admin/promotions')
  revalidateTag('promos')
  return { success: true }
}

// ============================================================
// CHECKOUT — Valider un code promo (inchangé)
// ============================================================

const validateSchema = z.object({
  code: z.string().min(1, 'Code requis').max(30),
  storeId: z.string().uuid(),
  subtotal: z.number().min(0),
  deliveryFee: z.number().min(0),
})

export async function validatePromoCodeAction(
  input: unknown
): Promise<PromotionCalculation> {
  const parsed = validateSchema.safeParse(input)
  if (!parsed.success) {
    return {
      valid: false,
      reason: parsed.error.issues[0].message,
      discount_amount: 0,
    }
  }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) {
    return {
      valid: false,
      reason: 'Non authentifié',
      discount_amount: 0,
    }
  }

  const admin = createAdminClient()
  const code = parsed.data.code.trim().toUpperCase()

  const { data: promo } = await admin
    .from('promotions')
    .select('*')
    .ilike('code', code)
    .eq('is_active', true)
    .maybeSingle()

  if (!promo) {
    return {
      valid: false,
      reason: 'Code promo invalide',
      discount_amount: 0,
    }
  }

  if (promo.store_id && promo.store_id !== parsed.data.storeId) {
    return {
      valid: false,
      reason: "Ce code n'est pas valable pour cette boutique",
      discount_amount: 0,
    }
  }

  const now = new Date()
  if (new Date(promo.starts_at) > now) {
    return {
      valid: false,
      reason: "Ce code n'est pas encore actif",
      discount_amount: 0,
    }
  }
  if (new Date(promo.ends_at) < now) {
    return {
      valid: false,
      reason: 'Ce code promo a expiré',
      discount_amount: 0,
    }
  }

  if (promo.max_uses != null && promo.current_uses >= promo.max_uses) {
    return {
      valid: false,
      reason: 'Ce code a atteint sa limite d’utilisation',
      discount_amount: 0,
    }
  }

  const { count: userUses } = await admin
    .from('promotion_uses')
    .select('id', { count: 'exact', head: true })
    .eq('promotion_id', promo.id)
    .eq('client_id', user.id)

  if ((userUses ?? 0) >= promo.max_uses_per_user) {
    return {
      valid: false,
      reason: 'Vous avez déjà utilisé ce code',
      discount_amount: 0,
    }
  }

  if (
    promo.min_order_amount != null &&
    parsed.data.subtotal < promo.min_order_amount
  ) {
    return {
      valid: false,
      reason: `Montant minimum ${promo.min_order_amount.toLocaleString('fr-FR')} F pour ce code`,
      discount_amount: 0,
    }
  }

  let discountAmount = 0
  let freeDelivery = false

  if (promo.type === 'percentage') {
    discountAmount = Math.floor((parsed.data.subtotal * promo.value) / 100)
    if (
      promo.max_discount_amount != null &&
      discountAmount > promo.max_discount_amount
    ) {
      discountAmount = Math.floor(promo.max_discount_amount)
    }
  } else if (promo.type === 'fixed_amount') {
    discountAmount = Math.min(Math.floor(promo.value), parsed.data.subtotal)
  } else if (promo.type === 'free_delivery') {
    freeDelivery = true
    discountAmount = parsed.data.deliveryFee
  }

  return {
    valid: true,
    promotion_id: promo.id,
    code: promo.code,
    name: promo.name,
    discount_amount: discountAmount,
    free_delivery: freeDelivery,
  }
}