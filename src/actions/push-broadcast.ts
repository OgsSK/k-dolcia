'use server'

import { after } from 'next/server'
import { refresh, revalidatePath } from 'next/cache'
import { z } from 'zod'
import { requireAdmin } from '@/lib/commission/admin-guard'
import { sendPushToUser } from '@/lib/push'

const schema = z.object({
  audience: z.enum(['clients', 'sellers', 'drivers', 'all']),
  title: z.string().trim().min(3, 'Titre trop court').max(60, 'Titre : 60 caractères max'),
  body: z.string().trim().min(5, 'Message trop court').max(160, 'Message : 160 caractères max'),
  url: z
    .string()
    .trim()
    .max(200)
    .regex(/^(\/[^\s]*)?$/, 'Le lien doit commencer par / (page du site)')
    .optional()
    .or(z.literal('')),
})

export type BroadcastState = { error: string } | { success: true; recipients: number } | null

async function audienceUserIds(admin: any, audience: string): Promise<string[]> {
  const ids = new Set<string>()
  if (audience === 'clients' || audience === 'all') {
    const { data } = await admin.from('user_profiles').select('id').eq('role', 'client').is('deleted_at', null)
    data?.forEach((r: any) => ids.add(r.id))
  }
  if (audience === 'sellers' || audience === 'all') {
    const { data } = await admin.from('seller_profiles').select('user_id').eq('status', 'approved')
    data?.forEach((r: any) => r.user_id && ids.add(r.user_id))
  }
  if (audience === 'drivers' || audience === 'all') {
    const { data } = await admin.from('drivers').select('user_id').eq('is_active', true).eq('is_suspended', false)
    data?.forEach((r: any) => r.user_id && ids.add(r.user_id))
  }
  return [...ids]
}

export async function sendPushBroadcastAction(input: {
  audience: string
  title: string
  body: string
  url?: string
}): Promise<BroadcastState> {
  refresh()
  const ctx = await requireAdmin()
  if ('error' in ctx) return { error: ctx.error }
  const parsed = schema.safeParse(input)
  if (!parsed.success) return { error: parsed.error.issues[0].message }
  const { audience, title, body } = parsed.data
  const url = parsed.data.url || '/'

  const { admin, user } = ctx
  const userIds = await audienceUserIds(admin, audience)
  if (!userIds.length) return { error: 'Aucun destinataire pour ce public' }

  // Notification interne pour tous, en une seule insertion
  for (let i = 0; i < userIds.length; i += 500) {
    await admin.from('notifications').insert(
      userIds.slice(i, i + 500).map((id) => ({
        user_id: id,
        type: 'promo_broadcast',
        title,
        body,
        data: { href: url },
        channel: 'in_app',
      }))
    )
  }

  await admin.from('push_broadcasts').insert({ audience, title, body, url, recipients: userIds.length, sent_by: user.id })

  // Push envoyés après la réponse, par paquets (respecte le choix « Promos » de chacun)
  after(async () => {
    for (let i = 0; i < userIds.length; i += 25) {
      await Promise.all(
        userIds.slice(i, i + 25).map((id) =>
          sendPushToUser(id, { title, body, url, tag: 'promo_broadcast', type: 'promo_broadcast' }).catch(() => 0)
        )
      )
    }
  })

  revalidatePath('/admin/push')
  return { success: true, recipients: userIds.length }
}
