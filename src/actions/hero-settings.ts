// src/actions/hero-settings.ts

'use server'

import { refresh, revalidatePath, revalidateTag } from 'next/cache'
import { z } from 'zod'
import { requireAdmin } from '@/lib/commission/admin-guard'

export type HeroSettingsState =
  | { error: string }
  | { success: true }
  | null

const schema = z.object({
  eyebrow: z.string().trim().max(80).optional().or(z.literal('')),
  title: z.string().trim().min(2).max(120),
  subtitle: z.string().trim().max(300).optional().or(z.literal('')),
  image_url: z.string().url().optional().or(z.literal('')),
  image_alt: z.string().trim().max(120).optional().or(z.literal('')),
  cta_primary_label: z.string().trim().max(60).optional().or(z.literal('')),
  cta_primary_href: z.string().trim().max(200).optional().or(z.literal('')),
  cta_secondary_label: z.string().trim().max(60).optional().or(z.literal('')),
  cta_secondary_href: z.string().trim().max(200).optional().or(z.literal('')),
  is_active: z.boolean().optional(),
})

export async function updateHeroSettingsAction(
  input: unknown
): Promise<HeroSettingsState> {
  refresh()
  const guard = await requireAdmin()
  if ('error' in guard) return { error: guard.error }

  const parsed = schema.safeParse(input)
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message }
  }

  const { admin, user } = guard
  const d = parsed.data

  const { error } = await admin
    .from('hero_settings')
    .upsert(
      {
        id: 1,
        eyebrow: d.eyebrow?.trim() || 'La marketplace du sucré au Mali',
        title: d.title,
        subtitle: d.subtitle?.trim() || null,
        image_url: d.image_url || null,
        image_alt: d.image_alt?.trim() || null,
        cta_primary_label: d.cta_primary_label?.trim() || null,
        cta_primary_href: d.cta_primary_href?.trim() || null,
        cta_secondary_label: d.cta_secondary_label?.trim() || null,
        cta_secondary_href: d.cta_secondary_href?.trim() || null,
        is_active: d.is_active ?? true,
        updated_at: new Date().toISOString(),
        updated_by: user.id,
      },
      { onConflict: 'id' }
    )

  if (error) {
    console.error('[hero-settings] update failed:', error)
    return { error: 'Erreur lors de l’enregistrement' }
  }

  revalidateTag('hero')
  revalidatePath('/')
  revalidatePath('/admin/apparence')
  return { success: true }
}