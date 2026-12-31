'use server'

import { refresh, revalidatePath } from 'next/cache'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { createNotification } from '@/lib/notifications'

export type ReviewState = { error: string } | { success: true } | null

const EDIT_WINDOW_DAYS = 7

const aspectsSchema = z.object({
  taste: z.coerce.number().int().min(1).max(5).optional(),
  quality: z.coerce.number().int().min(1).max(5).optional(),
  speed: z.coerce.number().int().min(1).max(5).optional(),
})

const createReviewSchema = z.object({
  order_id: z.string().uuid(),
  store_id: z.string().uuid(),
  product_id: z.string().uuid().nullable().optional(),
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().max(1000).optional().or(z.literal('')),
  aspects: aspectsSchema.optional(),
  is_anonymous: z.boolean().optional(),
})

const updateReviewSchema = z.object({
  reviewId: z.string().uuid(),
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().max(1000).optional().or(z.literal('')),
  aspects: aspectsSchema.optional(),
  is_anonymous: z.boolean().optional(),
})

// ============================================================
// HELPERS
// ============================================================

/**
 * Construit un nom public au format "Prénom + initiale" :
 *  - 1) user_profiles.first_name + last_name
 *  - 2) metadata Auth (Google OAuth, etc.) : full_name / given_name / name
 *  - 3) fallback sur l'email
 * Retourne null si anonyme ou impossible à déterminer.
 */
async function buildAuthorName(
  user: { id: string; email?: string | null; user_metadata?: any },
  isAnonymous: boolean
): Promise<string | null> {
  if (isAnonymous) return null

  // 1) user_profiles (source prioritaire)
  let first = ''
  let last = ''
  try {
    const admin = createAdminClient()
    const { data: profile } = await admin
      .from('user_profiles')
      .select('first_name, last_name')
      .eq('id', user.id)
      .maybeSingle()

    first = ((profile as any)?.first_name ?? '').trim()
    last = ((profile as any)?.last_name ?? '').trim()
  } catch {
    // silencieux
  }

  if (first || last) {
    if (first && last) {
      return `${first} ${last.charAt(0).toUpperCase()}.`
    }
    return first || `${last.charAt(0).toUpperCase()}.`
  }

  // 2) Fallback metadata Auth (Google OAuth, etc.)
  const meta = user.user_metadata ?? {}
  const metaFirst = (meta.first_name ?? meta.given_name ?? '').trim()
  const metaLast = (meta.last_name ?? meta.family_name ?? '').trim()
  const metaFull = (meta.full_name ?? meta.name ?? '').trim()

  if (metaFirst || metaLast) {
    if (metaFirst && metaLast) {
      return `${metaFirst} ${metaLast.charAt(0).toUpperCase()}.`
    }
    return metaFirst || `${metaLast.charAt(0).toUpperCase()}.`
  }

  if (metaFull) {
    const parts = metaFull.split(/\s+/).filter(Boolean)
    if (parts.length >= 2) {
      return `${parts[0]} ${parts[parts.length - 1].charAt(0).toUpperCase()}.`
    }
    return parts[0]
  }

  // 3) Fallback email
  const email = user.email ?? ''
  const local = email.split('@')[0]?.trim()
  if (local) {
    const segs = local.split(/[._-]+/).filter(Boolean)
    if (segs.length >= 2) {
      const f = segs[0].charAt(0).toUpperCase() + segs[0].slice(1).toLowerCase()
      const l = segs[1].charAt(0).toUpperCase()
      return `${f} ${l}.`
    }
    return local.charAt(0).toUpperCase() + local.slice(1).toLowerCase()
  }

  return null
}

// ============================================================
// 1. CLIENT — Créer un avis
// ============================================================

export async function createReviewAction(
  input: unknown
): Promise<ReviewState> {
  refresh()
  const parsed = createReviewSchema.safeParse(input)
  if (!parsed.success) return { error: parsed.error.issues[0].message }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'Non authentifié' }

  const d = parsed.data

  // Vérifier que la commande appartient au client et est terminée
  const { data: order } = await supabase
    .from('orders')
    .select('id, client_id, store_id, status')
    .eq('id', d.order_id)
    .maybeSingle()

  if (!order || order.client_id !== user.id) {
    return { error: 'Commande introuvable' }
  }
  if (order.status !== 'delivered' && order.status !== 'completed') {
    return {
      error: 'Vous pouvez laisser un avis après réception de la commande',
    }
  }
  if (order.store_id !== d.store_id) {
    return { error: 'Boutique invalide' }
  }

  // Auto-rattachement au produit si la commande n'en contient qu'un
  let productId: string | null = d.product_id ?? null
  if (!productId) {
    const admin = createAdminClient()
    const { data: items } = await admin
      .from('order_items')
      .select('product_id')
      .eq('order_id', d.order_id)

    const distinct = Array.from(
      new Set(
        (items ?? [])
          .map((i: { product_id: string | null }) => i.product_id)
          .filter((v): v is string => Boolean(v))
      )
    )
    if (distinct.length === 1) productId = distinct[0]
  }

  // Vérifier qu'il n'y a pas déjà un avis pour cette commande / produit
  let existingQuery = supabase
    .from('reviews')
    .select('id')
    .eq('order_id', d.order_id)
    .eq('client_id', user.id)

  if (productId) {
    existingQuery = existingQuery.eq('product_id', productId)
  } else {
    existingQuery = existingQuery.is('product_id', null)
  }

  const { data: existing } = await existingQuery.maybeSingle()
  if (existing) {
    return { error: 'Vous avez déjà laissé un avis pour cette commande' }
  }

  const isAnonymous = d.is_anonymous ?? false
  const authorName = await buildAuthorName(user, isAnonymous)

  const { error } = await supabase.from('reviews').insert({
    order_id: d.order_id,
    client_id: user.id,
    store_id: d.store_id,
    product_id: productId,
    rating: d.rating,
    comment: d.comment || null,
    aspects: d.aspects ?? null,
    is_verified: true,
    moderation_status: 'approved',
    is_anonymous: isAnonymous,
    author_name: authorName,
  })

  if (error) {
    console.error('[reviews] insert failed:', error)
    return { error: "Erreur lors de l'enregistrement" }
  }

  // Récupérer slugs pour revalider les bonnes pages
  const { data: store } = await supabase
    .from('stores')
    .select('seller_id, name, slug')
    .eq('id', d.store_id)
    .maybeSingle()

  let productSlug: string | null = null
  if (productId) {
    const { data: product } = await supabase
      .from('products')
      .select('slug')
      .eq('id', productId)
      .maybeSingle()
    productSlug = product?.slug ?? null
  }

  // Notifier le vendeur
  if (store?.seller_id) {
    const { data: seller } = await supabase
      .from('seller_profiles')
      .select('user_id')
      .eq('id', store.seller_id)
      .single()

    if (seller?.user_id) {
      await createNotification({
        userId: seller.user_id,
        type: 'review_created',
        title: 'Nouvel avis client',
        body: `${d.rating}/5 — ${
          d.comment ? d.comment.slice(0, 80) : 'Sans commentaire'
        }`,
        data: { href: `/vendeur/boutique?tab=avis`, store_id: d.store_id },
      })
    }
  }

  revalidatePath(`/compte/commandes/${d.order_id}`)
  revalidatePath('/compte/commandes')
  revalidatePath('/compte/avis')
  revalidatePath('/admin/avis')
  if (store?.slug) revalidatePath(`/boutiques/${store.slug}`)
  if (productSlug) revalidatePath(`/produits/${productSlug}`)

  return { success: true }
}

// ============================================================
// 2. CLIENT — Modifier un avis (fenêtre de 7 jours)
// ============================================================

export async function updateReviewAction(
  input: unknown
): Promise<ReviewState> {
  refresh()
  const parsed = updateReviewSchema.safeParse(input)
  if (!parsed.success) return { error: parsed.error.issues[0].message }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'Non authentifié' }

  const { data: review } = await supabase
    .from('reviews')
    .select('id, client_id, created_at, order_id, store_id, product_id')
    .eq('id', parsed.data.reviewId)
    .maybeSingle()

  if (!review) return { error: 'Avis introuvable' }
  if (review.client_id !== user.id) return { error: 'Non autorisé' }

  const ageDays =
    (Date.now() - new Date(review.created_at).getTime()) /
    (1000 * 60 * 60 * 24)

  if (ageDays > EDIT_WINDOW_DAYS) {
    return {
      error: `Vous ne pouvez plus modifier cet avis (délai de ${EDIT_WINDOW_DAYS} jours dépassé).`,
    }
  }

  const isAnonymous = parsed.data.is_anonymous ?? false
  const authorName = await buildAuthorName(user, isAnonymous)

  const { error } = await supabase
    .from('reviews')
    .update({
      rating: parsed.data.rating,
      comment: parsed.data.comment || null,
      aspects: parsed.data.aspects ?? null,
      is_anonymous: isAnonymous,
      author_name: authorName,
    })
    .eq('id', parsed.data.reviewId)

  if (error) {
    console.error('[reviews] update failed:', error)
    return { error: "Erreur lors de l'enregistrement" }
  }

  const { data: store } = await supabase
    .from('stores')
    .select('slug')
    .eq('id', review.store_id)
    .maybeSingle()

  let productSlug: string | null = null
  if (review.product_id) {
    const { data: product } = await supabase
      .from('products')
      .select('slug')
      .eq('id', review.product_id)
      .maybeSingle()
    productSlug = product?.slug ?? null
  }

  revalidatePath(`/compte/commandes/${review.order_id}`)
  revalidatePath('/compte/avis')
  revalidatePath('/admin/avis')
  if (store?.slug) revalidatePath(`/boutiques/${store.slug}`)
  if (productSlug) revalidatePath(`/produits/${productSlug}`)

  return { success: true }
}

// ============================================================
// 3. CLIENT — Supprimer son avis (fenêtre de 7 jours)
// ============================================================

export async function deleteReviewAction(
  reviewId: string
): Promise<ReviewState> {
  const parsedId = z.string().uuid().safeParse(reviewId)
  if (!parsedId.success) return { error: 'Avis invalide' }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'Non authentifié' }

  const { data: review } = await supabase
    .from('reviews')
    .select('id, client_id, created_at, order_id, store_id, product_id')
    .eq('id', reviewId)
    .maybeSingle()

  if (!review) return { error: 'Avis introuvable' }
  if (review.client_id !== user.id) return { error: 'Non autorisé' }

  const ageDays =
    (Date.now() - new Date(review.created_at).getTime()) /
    (1000 * 60 * 60 * 24)

  if (ageDays > EDIT_WINDOW_DAYS) {
    return {
      error: `Vous ne pouvez plus supprimer cet avis (délai de ${EDIT_WINDOW_DAYS} jours dépassé).`,
    }
  }

  const { error } = await supabase
    .from('reviews')
    .delete()
    .eq('id', reviewId)

  if (error) {
    console.error('[reviews] delete failed:', error)
    return { error: 'Erreur lors de la suppression' }
  }

  // Revalidation des pages concernées
  const { data: store } = await supabase
    .from('stores')
    .select('slug')
    .eq('id', review.store_id)
    .maybeSingle()

  let productSlug: string | null = null
  if (review.product_id) {
    const { data: product } = await supabase
      .from('products')
      .select('slug')
      .eq('id', review.product_id)
      .maybeSingle()
    productSlug = product?.slug ?? null
  }

  revalidatePath(`/compte/commandes/${review.order_id}`)
  revalidatePath('/compte/commandes')
  revalidatePath('/compte/avis')
  revalidatePath('/admin/avis')
  if (store?.slug) revalidatePath(`/boutiques/${store.slug}`)
  if (productSlug) revalidatePath(`/produits/${productSlug}`)

  return { success: true }
}

// ============================================================
// 4. VENDEUR — Répondre à un avis
// ============================================================

// ============================================================
// 4. VENDEUR — Répondre ou modifier sa réponse à un avis
// ============================================================

export async function replyReviewAction(
  reviewId: string,
  reply: string
): Promise<ReviewState> {
  refresh()
  if (!reply.trim()) return { error: 'Réponse vide' }
  if (reply.length > 1000) return { error: 'Réponse trop longue' }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'Non authentifié' }

  const { data: review } = await supabase
    .from('reviews')
    .select('id, store_id, stores ( slug )')
    .eq('id', reviewId)
    .maybeSingle()

  if (!review) return { error: 'Avis introuvable' }

  const { error } = await supabase
    .from('reviews')
    .update({
      seller_reply: reply.trim(),
      seller_replied_at: new Date().toISOString(),
    })
    .eq('id', reviewId)

  if (error) return { error: 'Erreur lors de la réponse' }

  const storeSlug = (review as any).stores?.slug as string | undefined
  if (storeSlug) revalidatePath(`/boutiques/${storeSlug}`)
  revalidatePath('/vendeur')
  revalidatePath('/vendeur/avis')
  return { success: true }
}

// ============================================================
// 4b. VENDEUR — Supprimer sa réponse à un avis
// ============================================================

export async function deleteReplyAction(
  reviewId: string
): Promise<ReviewState> {
  refresh()
  const parsedId = z.string().uuid().safeParse(reviewId)
  if (!parsedId.success) return { error: 'Avis invalide' }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'Non authentifié' }

  const { data: review } = await supabase
    .from('reviews')
    .select('id, store_id, stores ( slug )')
    .eq('id', reviewId)
    .maybeSingle()

  if (!review) return { error: 'Avis introuvable' }

  const { error } = await supabase
    .from('reviews')
    .update({ seller_reply: null, seller_replied_at: null })
    .eq('id', reviewId)

  if (error) return { error: 'Erreur lors de la suppression' }

  const storeSlug = (review as any).stores?.slug as string | undefined
  if (storeSlug) revalidatePath(`/boutiques/${storeSlug}`)
  revalidatePath('/vendeur')
  revalidatePath('/vendeur/avis')
  return { success: true }
}
// ============================================================
// 5. CLIENT — Signaler un avis
// ============================================================

export async function reportReviewAction(
  reviewId: string,
  reason: string
): Promise<ReviewState> {
  if (!reason.trim()) return { error: 'Motif requis' }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'Non authentifié' }

  const { error } = await supabase.from('review_reports').insert({
    review_id: reviewId,
    reported_by: user.id,
    reason: reason.trim(),
    status: 'pending',
  })

  if (error) return { error: 'Erreur lors du signalement' }

  await supabase
    .rpc('increment', {
      p_table: 'reviews',
      p_id: reviewId,
      p_col: 'flagged_count',
    })
    .then(
      () => {},
      () => {}
    )

  return { success: true }
}

// ============================================================
// 6. ADMIN — Modérer un avis
// ============================================================

export async function adminModerateReviewAction(
  reviewId: string,
  action: 'approve' | 'hide' | 'delete'
): Promise<ReviewState> {
  refresh()
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'Non authentifié' }

  const { data: profile } = await supabase
    .from('user_profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  if (
    !profile ||
    (profile.role !== 'admin' && profile.role !== 'super_admin')
  ) {
    return { error: 'Non autorisé' }
  }

  // Récupérer slugs avant modification (pour revalidate)
  const { data: review } = await supabase
    .from('reviews')
    .select('id, stores ( slug ), products ( slug )')
    .eq('id', reviewId)
    .maybeSingle()

  if (!review) return { error: 'Avis introuvable' }

  if (action === 'delete') {
    const { error } = await supabase
      .from('reviews')
      .delete()
      .eq('id', reviewId)
    if (error) return { error: 'Erreur' }
  } else {
    const status = action === 'approve' ? 'approved' : 'hidden'
    const { error } = await supabase
      .from('reviews')
      .update({ moderation_status: status })
      .eq('id', reviewId)
    if (error) return { error: 'Erreur' }
  }

  revalidatePath('/admin/avis')
  const storeSlug = (review as any).stores?.slug as string | undefined
  const productSlug = (review as any).products?.slug as string | undefined
  if (storeSlug) revalidatePath(`/boutiques/${storeSlug}`)
  if (productSlug) revalidatePath(`/produits/${productSlug}`)

  return { success: true }
}