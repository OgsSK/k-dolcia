import { after } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { sendPushToUser } from '@/lib/push'

interface CreateNotificationParams {
  userId: string
  type: string
  title: string
  body: string
  data?: Record<string, any>
}

/**
 * Crée une notification in-app pour un utilisateur (via admin client
 * pour bypasser la RLS qui n'autorise que l'auto-insertion).
 */
export async function createNotification({
  userId,
  type,
  title,
  body,
  data,
}: CreateNotificationParams): Promise<void> {
  try {
    const admin = createAdminClient()
    await admin.from('notifications').insert({
      user_id: userId,
      type,
      title,
      body,
      data: data ?? null,
      channel: 'in_app',
    })
  } catch (err) {
    console.error('[notifications] failed to create:', err)
  }

  // Push sur le téléphone / ordinateur, envoyé après la réponse pour ne pas ralentir l'action
  const push = () =>
    sendPushToUser(userId, {
      title,
      body,
      url: typeof data?.href === 'string' ? data.href : '/compte/notifications',
      tag: type,
      type,
    }).catch((e) => console.error('[notifications] push failed:', e))
  try {
    after(push)
  } catch {
    await push()
  }
}