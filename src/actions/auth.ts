'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { cookies, headers } from 'next/headers'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { checkHuman } from '@/lib/security/human-check'

export type AuthState =
  | { error: string }
  | { success: 'check_email'; email: string }
  | { success: 'password_reset_sent'; email: string }
  | { success: 'confirmation_resent'; email: string }
  | null

async function getOrigin(): Promise<string> {
  const h = await headers()
  return (
    h.get('origin') ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    'http://localhost:3000'
  )
}

// ============================================================
// INSCRIPTION
// ============================================================

const signUpSchema = z
  .object({
    firstName: z.string().min(2, 'Prénom trop court').max(50),
    lastName: z.string().min(2, 'Nom trop court').max(50),
    phone: z
      .string()
      .regex(/^\+?[0-9\s]{8,20}$/, 'Numéro de téléphone invalide')
      .transform((v) => v.replace(/\s/g, '')),
    email: z.string().email('Email invalide'),
    password: z.string().min(8, 'Mot de passe de 8 caractères minimum'),
    confirmPassword: z.string().min(1, 'Confirmez votre mot de passe'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Les mots de passe ne correspondent pas',
    path: ['confirmPassword'],
  })

export async function signUpAction(
  _prev: AuthState,
  formData: FormData
): Promise<AuthState> {
  const blocked = await checkHuman(formData, 'signup', { perIp: 20, perEmail: 3, windowSeconds: 3600 })
  if (blocked) return { error: blocked }

  const parsed = signUpSchema.safeParse({
    firstName: formData.get('firstName'),
    lastName: formData.get('lastName'),
    phone: formData.get('phone'),
    email: formData.get('email'),
    password: formData.get('password'),
    confirmPassword: formData.get('confirmPassword'),
  })

  if (!parsed.success) {
    return { error: parsed.error.issues[0].message }
  }

  const admin = createAdminClient()
  const { data: existingPhone } = await admin
    .from('user_profiles')
    .select('id')
    .eq('phone', parsed.data.phone)
    .maybeSingle()

  if (existingPhone) {
    return { error: 'Ce numéro de téléphone est déjà utilisé' }
  }

  const origin = await getOrigin()
  const supabase = await createClient()
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      emailRedirectTo: `${origin}/auth/callback?next=/compte`,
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

  if (!data.session) {
    return { success: 'check_email', email: parsed.data.email }
  }

  revalidatePath('/', 'layout')
  redirect('/compte')
}

// ============================================================
// CONNEXION
// ============================================================

const signInSchema = z.object({
  email: z.string().email('Email invalide'),
  password: z.string().min(1, 'Mot de passe requis'),
})

export async function signInAction(
  _prev: AuthState,
  formData: FormData
): Promise<AuthState> {
  const blocked = await checkHuman(formData, 'login', { perIp: 60, perEmail: 10, windowSeconds: 900 })
  if (blocked) return { error: blocked }

  const parsed = signInSchema.safeParse({
    email: formData.get('email'),
    password: formData.get('password'),
  })

  if (!parsed.success) {
    return { error: parsed.error.issues[0].message }
  }

  const supabase = await createClient()
  const { data, error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  })

  if (error) {
    const msg = error.message.toLowerCase()
    if (msg.includes('confirm') || msg.includes('not confirmed')) {
      return {
        error:
          "Votre email n'est pas encore confirmé. Vérifiez votre boîte mail ou demandez un nouvel envoi.",
      }
    }
    return { error: 'Email ou mot de passe incorrect' }
  }

  // Vérifier si le compte a été supprimé
  if (data.user) {
    const admin = createAdminClient()
    const { data: profile } = await admin
      .from('user_profiles')
      .select('deleted_at')
      .eq('id', data.user.id)
      .maybeSingle()

    if (profile?.deleted_at) {
      await supabase.auth.signOut()
      return {
        error:
          'Ce compte a été supprimé. Contactez le support si vous pensez qu\'il s\'agit d\'une erreur.',
      }
    }
  }

  revalidatePath('/', 'layout')
  redirect('/compte')
}

// ============================================================
// DÉCONNEXION
// ============================================================

export async function signOutAction(): Promise<void> {
  const supabase = await createClient()
  await supabase.auth.signOut()
  // Signal lu côté navigateur pour effacer les données hors ligne
  const cookieStore = await cookies()
  cookieStore.set('kd_clear_offline', '1', { path: '/', maxAge: 300 })
  revalidatePath('/', 'layout')
  redirect('/')
}

// ============================================================
// MOT DE PASSE OUBLIÉ
// ============================================================

const emailSchema = z.object({
  email: z.string().email('Email invalide'),
})

export async function requestPasswordResetAction(
  _prev: AuthState,
  formData: FormData
): Promise<AuthState> {
  const blocked = await checkHuman(formData, 'forgot', { perIp: 15, perEmail: 3, windowSeconds: 3600 })
  if (blocked) return { error: blocked }

  const parsed = emailSchema.safeParse({
    email: formData.get('email'),
  })

  if (!parsed.success) {
    return { error: parsed.error.issues[0].message }
  }

  const origin = await getOrigin()
  const supabase = await createClient()

  await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${origin}/auth/callback?next=/reinitialiser-mot-de-passe`,
  })

  // On renvoie toujours un succès (sécurité : ne pas révéler si l'email existe)
  return { success: 'password_reset_sent', email: parsed.data.email }
}

// ============================================================
// DÉFINIR NOUVEAU MOT DE PASSE (après clic lien)
// ============================================================

const newPasswordSchema = z
  .object({
    password: z.string().min(8, 'Mot de passe de 8 caractères minimum'),
    confirmPassword: z.string().min(1, 'Confirmez votre mot de passe'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Les mots de passe ne correspondent pas',
    path: ['confirmPassword'],
  })

export async function setNewPasswordAction(
  _prev: AuthState,
  formData: FormData
): Promise<AuthState> {
  const parsed = newPasswordSchema.safeParse({
    password: formData.get('password'),
    confirmPassword: formData.get('confirmPassword'),
  })

  if (!parsed.success) {
    return { error: parsed.error.issues[0].message }
  }

  const supabase = await createClient()
  const { error } = await supabase.auth.updateUser({
    password: parsed.data.password,
  })

  if (error) {
    return {
      error:
        'Impossible de définir le nouveau mot de passe. Le lien a peut-être expiré.',
    }
  }

  revalidatePath('/', 'layout')
  redirect('/compte?password_updated=1')
}

// ============================================================
// RENVOYER EMAIL DE CONFIRMATION
// ============================================================

export async function resendConfirmationAction(
  _prev: AuthState,
  formData: FormData
): Promise<AuthState> {
  const blocked = await checkHuman(formData, 'resend', { perIp: 15, perEmail: 3, windowSeconds: 3600 })
  if (blocked) return { error: blocked }

  const parsed = emailSchema.safeParse({
    email: formData.get('email'),
  })

  if (!parsed.success) {
    return { error: parsed.error.issues[0].message }
  }

  const origin = await getOrigin()
  const supabase = await createClient()

  await supabase.auth.resend({
    type: 'signup',
    email: parsed.data.email,
    options: {
      emailRedirectTo: `${origin}/auth/callback?next=/compte`,
    },
  })

  return { success: 'confirmation_resent', email: parsed.data.email }
}