import 'server-only'
import webpush from 'web-push'
import { createAdminClient } from '@/lib/supabase/admin'
import { categoryForType, isUrgentType } from '@/lib/push-categories'

interface VapidKeys {
  publicKey: string
  privateKey: string
}

let cached: VapidKeys | null = null

// Clés VAPID générées une seule fois et gardées en base (table privée, service role uniquement)
export async function getVapidKeys(): Promise<VapidKeys> {
  if (cached) return cached
  const admin = createAdminClient()
  const { data } = await admin.from('app_secrets').select('value').eq('key', 'vapid').maybeSingle()
  if (data?.value) {
    cached = data.value as unknown as VapidKeys
    return cached
  }
  const keys = webpush.generateVAPIDKeys()
  await admin.from('app_secrets').upsert({ key: 'vapid', value: keys as any }, { onConflict: 'key', ignoreDuplicates: true })
  const { data: stored } = await admin.from('app_secrets').select('value').eq('key', 'vapid').single()
  cached = stored!.value as unknown as VapidKeys
  return cached
}

export interface PushPayload {
  title: string
  body: string
  url?: string
  tag?: string
  type?: string
  urgent?: boolean
}

export async function sendPushToUser(userId: string, payload: PushPayload) {
  const admin = createAdminClient()
  const category = payload.type ? categoryForType(payload.type) : null
  const [{ data: subs }, { data: prefs }] = await Promise.all([
    admin.from('push_subscriptions').select('id, endpoint, p256dh, auth').eq('user_id', userId),
    category
      ? admin.from('notification_preferences').select(category).eq('user_id', userId).maybeSingle()
      : Promise.resolve({ data: null }),
  ])
  if (!subs?.length) return 0
  // Catégorie coupée par l'utilisateur
  if (category && prefs && (prefs as any)[category] === false) return 0
  if (payload.type && isUrgentType(payload.type)) payload = { ...payload, urgent: true }

  const keys = await getVapidKeys()
  const options = {
    vapidDetails: {
      subject: `mailto:${process.env.RESEND_FROM_EMAIL?.match(/[^<\s]+@[^>\s]+/)?.[0] ?? 'contact@actoos.com'}`,
      publicKey: keys.publicKey,
      privateKey: keys.privateKey,
    },
    TTL: 60 * 60 * 24,
    urgency: 'high' as const,
  }
  const body = JSON.stringify(payload)

  let sent = 0
  await Promise.all(
    subs.map(async (s) => {
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, body, options)
        sent++
        await admin.from('push_subscriptions').update({ last_used_at: new Date().toISOString() }).eq('id', s.id)
      } catch (err: any) {
        // Abonnement expiré, révoqué ou invalide → supprimé (l'email reprend le relais)
        if ([400, 401, 403, 404, 410].includes(err?.statusCode)) {
          await admin.from('push_subscriptions').delete().eq('id', s.id)
        } else {
          console.error('[push] send failed:', err?.statusCode, err?.body ?? err?.message)
        }
      }
    })
  )
  return sent
}

export async function userHasPush(userId: string) {
  const admin = createAdminClient()
  const { count } = await admin
    .from('push_subscriptions')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
  return (count ?? 0) > 0
}
