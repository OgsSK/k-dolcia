'use server'

// src/actions/hero-slides.ts

import { refresh, revalidatePath, updateTag } from 'next/cache'
import { z } from 'zod'
import { requireAdmin } from '@/lib/commission/admin-guard'

export type HeroActionResult =
  | { error: string }
  | { success: true; url?: string }
  | null

const MAX_IMAGE = 5 * 1024 * 1024 // 5 Mo
const MAX_VIDEO = 50 * 1024 * 1024 // 50 Mo

// ============================================================
// Upload média (image ou vidéo)
// ============================================================
export async function uploadHeroMediaAction(
  formData: FormData
): Promise<HeroActionResult> {
  refresh()
  const guard = await requireAdmin()
  if ('error' in guard) return { error: guard.error }
  const { admin } = guard

  const file = formData.get('file') as File | null
  const kind = formData.get('kind') as 'image' | 'video' | null

  if (!file || !kind) return { error: 'Fichier manquant' }

  if (kind === 'image') {
    if (!file.type.startsWith('image/')) {
      return { error: 'Image uniquement (jpg, png, webp, avif)' }
    }
    if (file.size > MAX_IMAGE) {
      return { error: 'Image trop lourde (5 Mo maximum)' }
    }
    const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg'
    const path = `slides/${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 8)}.${ext}`
    const buffer = Buffer.from(await file.arrayBuffer())

    const { error } = await admin.storage
      .from('site-assets')
      .upload(path, buffer, { contentType: file.type, upsert: false })

    if (error) {
      console.error('[hero-media] upload image failed:', error)
      return { error: "Échec de l'upload image" }
    }
    const { data: urlData } = admin.storage
      .from('site-assets')
      .getPublicUrl(path)
    return { success: true, url: urlData.publicUrl }
  }

  if (kind === 'video') {
    if (!['video/mp4', 'video/webm'].includes(file.type)) {
      return { error: 'Vidéo MP4 ou WebM uniquement' }
    }
    if (file.size > MAX_VIDEO) {
      return { error: 'Vidéo trop lourde (50 Mo maximum)' }
    }
    const ext = file.type === 'video/mp4' ? 'mp4' : 'webm'
    const path = `slides/${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 8)}.${ext}`
    const buffer = Buffer.from(await file.arrayBuffer())

    const { error } = await admin.storage
      .from('site-videos')
      .upload(path, buffer, { contentType: file.type, upsert: false })

    if (error) {
      console.error('[hero-media] upload video failed:', error)
      return { error: "Échec de l'upload vidéo" }
    }
    const { data: urlData } = admin.storage
      .from('site-videos')
      .getPublicUrl(path)
    return { success: true, url: urlData.publicUrl }
  }

  return { error: 'Type de média inconnu' }
}

// ============================================================
// Save slides + global settings
// ============================================================

// ✅ Poster optionnel : certaines vidéos (MOV iOS, WebM sans keyframe
//    au début) ne permettent pas l'extraction automatique d'une image
//    poster. On laisse passer et on avertit côté UI.
const slideSchema = z.object({
  id: z.string().uuid().optional(),
  media_type: z.enum(['image', 'video']),
  media_url: z.string().url('Média requis'),
  poster_url: z.string().url().optional().or(z.literal('')),
  media_alt: z.string().trim().max(120).optional().or(z.literal('')),
  eyebrow: z.string().trim().max(80).optional().or(z.literal('')),
  title: z.string().trim().min(2, 'Titre requis').max(120),
  subtitle: z.string().trim().max(300).optional().or(z.literal('')),
  cta_primary_label: z.string().trim().max(60).optional().or(z.literal('')),
  cta_primary_href: z.string().trim().max(200).optional().or(z.literal('')),
  cta_secondary_label: z.string().trim().max(60).optional().or(z.literal('')),
  cta_secondary_href: z.string().trim().max(200).optional().or(z.literal('')),
  duration_ms: z.number().int().min(1000).max(60000),
  is_active: z.boolean(),
})

const saveSchema = z.object({
  slides: z.array(slideSchema),
  autoplay_enabled: z.boolean(),
  transition_ms: z.number().int().min(100).max(2000),
})

export async function saveHeroSlidesAction(
  input: unknown
): Promise<HeroActionResult> {
  refresh()
  const guard = await requireAdmin()
  if ('error' in guard) return { error: guard.error }
  const { admin, user } = guard

  const parsed = saveSchema.safeParse(input)
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? 'Erreur de validation',
    }
  }

  const { slides, autoplay_enabled, transition_ms } = parsed.data

  // 1. Lister les IDs existants
  const { data: existingRows } = await admin
    .from('hero_slides')
    .select('id')
  const existingIds = new Set((existingRows ?? []).map((r) => r.id))
  const incomingIds = new Set(
    slides.map((s) => s.id).filter(Boolean) as string[]
  )

  // 2. Supprimer les slides retirés
  const toDelete = [...existingIds].filter((id) => !incomingIds.has(id))
  if (toDelete.length > 0) {
    await admin.from('hero_slides').delete().in('id', toDelete)
  }

  // 3. Upsert les slides (avec ordre)
  for (let i = 0; i < slides.length; i++) {
    const s = slides[i]
    const row = {
      media_type: s.media_type,
      media_url: s.media_url,
      poster_url: s.poster_url || null,
      media_alt: s.media_alt || null,
      eyebrow: s.eyebrow || null,
      title: s.title,
      subtitle: s.subtitle || null,
      cta_primary_label: s.cta_primary_label || null,
      cta_primary_href: s.cta_primary_href || null,
      cta_secondary_label: s.cta_secondary_label || null,
      cta_secondary_href: s.cta_secondary_href || null,
      duration_ms: s.duration_ms,
      display_order: i,
      is_active: s.is_active,
      updated_at: new Date().toISOString(),
    }

    if (s.id) {
      const { error } = await admin
        .from('hero_slides')
        .update(row)
        .eq('id', s.id)
      if (error) {
        console.error('[hero-slides] update failed:', error)
        return { error: 'Erreur lors de la mise à jour' }
      }
    } else {
      const { error } = await admin.from('hero_slides').insert(row)
      if (error) {
        console.error('[hero-slides] insert failed:', error)
        return { error: 'Erreur lors de la création' }
      }
    }
  }

  // 4. Update global settings
  await admin
    .from('hero_settings')
    .update({
      autoplay_enabled,
      transition_ms,
      updated_at: new Date().toISOString(),
      updated_by: user.id,
    })
    .eq('id', 1)

  updateTag('hero')
  revalidatePath('/')
  revalidatePath('/admin/apparence')
  return { success: true }
}