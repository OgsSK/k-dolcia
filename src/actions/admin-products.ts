'use server'

import { refresh, revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'

export type AdminProductState =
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

export async function adminHideProductAction(
  productId: string
): Promise<AdminProductState> {
  refresh()
  const ctx = await requireAdmin()
  if ('error' in ctx) return { error: ctx.error }
  const { supabase } = ctx

  const { error } = await supabase
    .from('products')
    .update({ is_active: false })
    .eq('id', productId)

  if (error) return { error: 'Erreur' }

  revalidatePath('/admin/produits')
  revalidatePath('/', 'layout')
  return { success: true }
}

export async function adminShowProductAction(
  productId: string
): Promise<AdminProductState> {
  refresh()
  const ctx = await requireAdmin()
  if ('error' in ctx) return { error: ctx.error }
  const { supabase } = ctx

  const { error } = await supabase
    .from('products')
    .update({ is_active: true })
    .eq('id', productId)

  if (error) return { error: 'Erreur' }

  revalidatePath('/admin/produits')
  revalidatePath('/', 'layout')
  return { success: true }
}