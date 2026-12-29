'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

export type AuthState = { error: string } | null

const signUpSchema = z.object({
  firstName: z.string().min(2, 'Prénom trop court').max(50),
  lastName: z.string().min(2, 'Nom trop court').max(50),
  phone: z
    .string()
    .regex(/^\+?[0-9\s]{8,20}$/, 'Numéro de téléphone invalide')
    .transform((v) => v.replace(/\s/g, '')),
  email: z.string().email('Email invalide'),
  password: z.string().min(8, 'Mot de passe de 8 caractères minimum'),
})

export async function signUpAction(
  _prev: AuthState,
  formData: FormData
): Promise<AuthState> {
  const parsed = signUpSchema.safeParse({
    firstName: formData.get('firstName'),
    lastName: formData.get('lastName'),
    phone: formData.get('phone'),
    email: formData.get('email'),
    password: formData.get('password'),
  })

  if (!parsed.success) {
    return { error: parsed.error.issues[0].message }
  }

  // Vérifier l'unicité du téléphone via admin (contourne RLS)
  const admin = createAdminClient()
  const { data: existingPhone } = await admin
    .from('user_profiles')
    .select('id')
    .eq('phone', parsed.data.phone)
    .maybeSingle()

  if (existingPhone) {
    return { error: 'Ce numéro de téléphone est déjà utilisé' }
  }

  const supabase = await createClient()
  const { error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: {
        first_name: parsed.data.firstName,
        last_name: parsed.data.lastName,
        phone: parsed.data.phone,
      },
    },
  })

  if (error) {
    if (error.message.toLowerCase().includes('already')) {
      return { error: 'Cet email est déjà utilisé' }
    }
    if (error.message.toLowerCase().includes('password')) {
      return { error: 'Mot de passe trop faible' }
    }
    return { error: "Erreur lors de l'inscription. Réessayez." }
  }

  revalidatePath('/', 'layout')
  redirect('/compte')
}

const signInSchema = z.object({
  email: z.string().email('Email invalide'),
  password: z.string().min(1, 'Mot de passe requis'),
})

export async function signInAction(
  _prev: AuthState,
  formData: FormData
): Promise<AuthState> {
  const parsed = signInSchema.safeParse({
    email: formData.get('email'),
    password: formData.get('password'),
  })

  if (!parsed.success) {
    return { error: parsed.error.issues[0].message }
  }

  const supabase = await createClient()
  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  })

  if (error) {
    return { error: 'Email ou mot de passe incorrect' }
  }

  revalidatePath('/', 'layout')
  redirect('/compte')
}

export async function signOutAction(): Promise<void> {
  const supabase = await createClient()
  await supabase.auth.signOut()
  revalidatePath('/', 'layout')
  redirect('/')
}