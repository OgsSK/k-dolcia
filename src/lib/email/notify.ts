import { createAdminClient } from '@/lib/supabase/admin'
import { createNotification } from '@/lib/notifications'
import { sendEmail } from './send'

interface NotifyParams {
  userId: string
  type: string
  title: string
  body: string
  data?: Record<string, any>
  email?: {
    subject?: string
    html: string
  }
}

/**
 * Crée une notification in-app ET envoie un email si fourni.
 * Utilise l'admin client pour bypasser la RLS (appelé depuis Server Actions).
 */
export async function notifyAndEmail(params: NotifyParams): Promise<void> {
  // 1. Notification in-app
  try {
    await createNotification({
      userId: params.userId,
      type: params.type,
      title: params.title,
      body: params.body,
      data: params.data,
    })
  } catch (err) {
    console.error('[notifyAndEmail] in-app failed:', err)
  }

  // 2. Email (optionnel)
  if (!params.email) return

  try {
    const admin = createAdminClient()
    const { data: profile } = await admin
      .from('user_profiles')
      .select('email, first_name')
      .eq('id', params.userId)
      .single()

    if (!profile?.email) return

    await sendEmail({
      to: profile.email,
      subject: params.email.subject ?? params.title,
      html: params.email.html,
    })
  } catch (err) {
    console.error('[notifyAndEmail] email failed:', err)
  }
}