import { createAdminClient } from '@/lib/supabase/admin'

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
}