'use server'

import { refresh, revalidatePath } from 'next/cache'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'

export type AdminCategoryState =
  | { error: string }
  | { success: true }
  | null

async function requireAdmin() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'Non authentifié' } as const

  const { data: profile } = await supabase
    .from('user_profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  if (
    !profile ||
    (profile.role !== 'admin' && profile.role !== 'super_admin')
  ) {
    return { error: 'Non autorisé' } as const
  }

  return { supabase } as const
}

const categorySchema = z.object({
  name: z.string().min(2, 'Nom trop court').max(80),
  slug: z
    .string()
    .min(2, 'Slug trop court')
    .max(80)
    .regex(/^[a-z0-9-]+$/, 'Lettres minuscules, chiffres et tirets uniquement'),
  display_order: z.coerce.number().int().min(0).max(999),
  is_active: z.boolean().optional(),
})

export async function createCategoryAction(
  input: unknown
): Promise<AdminCategoryState> {
  refresh()
  const parsed = categorySchema.safeParse(input)
  if (!parsed.success) return { error: parsed.error.issues[0].message }

  const ctx = await requireAdmin()
  if ('error' in ctx) return { error: ctx.error }
  const { supabase } = ctx

  const { error } = await supabase.from('product_categories').insert({
    name: parsed.data.name,
    slug: parsed.data.slug,
    display_order: parsed.data.display_order,
    is_active: parsed.data.is_active ?? true,
  })

  if (error) {
    if (error.code === '23505') return { error: 'Ce slug existe déjà' }
    return { error: 'Erreur lors de la création' }
  }

  revalidatePath('/admin/categories')
  revalidatePath('/categories')
  revalidatePath('/', 'layout')
  return { success: true }
}

export async function updateCategoryAction(
  id: string,
  input: unknown
): Promise<AdminCategoryState> {
  refresh()
  const parsed = categorySchema.safeParse(input)
  if (!parsed.success) return { error: parsed.error.issues[0].message }

  const ctx = await requireAdmin()
  if ('error' in ctx) return { error: ctx.error }
  const { supabase } = ctx

  const { error } = await supabase
    .from('product_categories')
    .update({
      name: parsed.data.name,
      slug: parsed.data.slug,
      display_order: parsed.data.display_order,
      is_active: parsed.data.is_active ?? true,
    })
    .eq('id', id)

  if (error) {
    if (error.code === '23505') return { error: 'Ce slug existe déjà' }
    return { error: 'Erreur' }
  }

  revalidatePath('/admin/categories')
  revalidatePath('/categories')
  revalidatePath('/', 'layout')
  return { success: true }
}

export async function toggleCategoryAction(
  id: string,
  is_active: boolean
): Promise<AdminCategoryState> {
  refresh()
  const ctx = await requireAdmin()
  if ('error' in ctx) return { error: ctx.error }
  const { supabase } = ctx

  const { error } = await supabase
    .from('product_categories')
    .update({ is_active })
    .eq('id', id)

  if (error) return { error: 'Erreur' }

  revalidatePath('/admin/categories')
  revalidatePath('/categories')
  revalidatePath('/', 'layout')
  return { success: true }
}

export async function deleteCategoryAction(
  id: string
): Promise<AdminCategoryState> {
  refresh()
  const ctx = await requireAdmin()
  if ('error' in ctx) return { error: ctx.error }
  const { supabase } = ctx

  // Vérifier si des produits sont encore liés
  const { count } = await supabase
    .from('products')
    .select('id', { count: 'exact', head: true })
    .eq('category_id', id)

  if ((count ?? 0) > 0) {
    return {
      error: `Cette catégorie contient ${count} produit(s). Désactivez-la plutôt que de la supprimer.`,
    }
  }

  const { error } = await supabase
    .from('product_categories')
    .delete()
    .eq('id', id)

  if (error) return { error: 'Erreur' }

  revalidatePath('/admin/categories')
  revalidatePath('/', 'layout')
  return { success: true }
}