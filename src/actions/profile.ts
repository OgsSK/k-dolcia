// src/actions/profile.ts

'use server'

import { refresh, revalidatePath } from 'next/cache'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'

export type ProfileState = { error: string } | { success: true } | null

const profileSchema = z.object({
  first_name: z.string().min(2, 'Prénom trop court').max(50),
  last_name: z.string().min(2, 'Nom trop court').max(50),
  phone: z
    .string()
    .regex(/^\+?[0-9\s]{8,20}$/, 'Téléphone invalide')
    .transform((v) => v.replace(/\s/g, '')),
})

export async function updateProfileAction(
  input: unknown
): Promise<ProfileState> {
  refresh()
  const parsed = profileSchema.safeParse(input)
  if (!parsed.success) return { error: parsed.error.issues[0].message }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'Non authentifié' }

  // Vérifier que le téléphone n'est pas déjà utilisé par un autre
  const { data: existingPhone } = await supabase
    .from('user_profiles')
    .select('id')
    .eq('phone', parsed.data.phone)
    .neq('id', user.id)
    .maybeSingle()

  if (existingPhone) {
    return { error: 'Ce numéro de téléphone est déjà utilisé' }
  }

  const { error } = await supabase
    .from('user_profiles')
    .update({
      first_name: parsed.data.first_name,
      last_name: parsed.data.last_name,
      phone: parsed.data.phone,
    })
    .eq('id', user.id)

  if (error) return { error: 'Erreur lors de la mise à jour' }

  revalidatePath('/compte')
  revalidatePath('/compte/profil')
  revalidatePath('/', 'layout')
  return { success: true }
}

// ============================================================
// MOT DE PASSE
// ============================================================

// ⚠️ current_password est optionnel dans le schéma :
//    - requis pour un compte qui a déjà un mot de passe (email/password)
//    - absent pour un compte Google-only qui définit un 1er mot de passe
const passwordSchema = z
  .object({
    current_password: z.string().optional().nullable(),
    new_password: z
      .string()
      .min(8, 'Nouveau mot de passe de 8 caractères minimum'),
    confirm_password: z.string(),
  })
  .refine((d) => d.new_password === d.confirm_password, {
    message: 'Les mots de passe ne correspondent pas',
    path: ['confirm_password'],
  })
  .refine(
    (d) =>
      !d.current_password || d.current_password !== d.new_password,
    {
      message: 'Le nouveau mot de passe doit être différent',
      path: ['new_password'],
    }
  )

export async function updatePasswordAction(
  input: unknown
): Promise<ProfileState> {
  refresh()
  const parsed = passwordSchema.safeParse(input)
  if (!parsed.success) return { error: parsed.error.issues[0].message }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user || !user.email) return { error: 'Non authentifié' }

  // ✅ Détecte si l'utilisateur a déjà un mot de passe utilisable :
  //    - identité "email" (compte email/password classique)
  //    - ou flag "password_set" posé lors d'une définition précédente
  const hasPassword = Boolean(
    user.identities?.some((i) => i.provider === 'email') ||
      (user.user_metadata as { password_set?: boolean } | undefined)
        ?.password_set === true
  )

  if (hasPassword) {
    if (!parsed.data.current_password) {
      return { error: 'Mot de passe actuel requis' }
    }

    // Vérifie le mot de passe actuel via une tentative de login
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: user.email,
      password: parsed.data.current_password,
    })

    if (signInError) {
      return { error: 'Mot de passe actuel incorrect' }
    }
  }

  // ✅ Met à jour le mot de passe + pose le flag password_set
  const { error } = await supabase.auth.updateUser({
    password: parsed.data.new_password,
    data: {
      ...(user.user_metadata ?? {}),
      password_set: true,
    },
  })

  if (error) {
    console.error('[profile] update password failed:', error)
    return { error: 'Erreur lors du changement de mot de passe' }
  }

  revalidatePath('/compte/securite')
  return { success: true }
}