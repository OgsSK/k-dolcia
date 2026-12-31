import { NextResponse, connection, type NextRequest } from 'next/server'
import { z } from 'zod'
import { getCurrentUser } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { getVapidKeys, sendPushToUser } from '@/lib/push'

const subSchema = z.object({
  endpoint: z.string().url().max(1000),
  keys: z.object({ p256dh: z.string().min(10).max(200), auth: z.string().min(5).max(100) }),
})

export async function GET() {
  await connection()
  const { publicKey } = await getVapidKeys()
  return NextResponse.json({ publicKey })
}

export async function POST(request: NextRequest) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Non authentifié' }, { status: 401 })
  const parsed = subSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Abonnement invalide' }, { status: 400 })

  const admin = createAdminClient()
  // Un appareil déjà lié à un autre compte n'est jamais détourné
  const { data: existing } = await admin
    .from('push_subscriptions')
    .select('user_id')
    .eq('endpoint', parsed.data.endpoint)
    .maybeSingle()
  if (existing && existing.user_id !== user.id) {
    await admin.from('push_subscriptions').delete().eq('endpoint', parsed.data.endpoint)
  }
  const { error } = await admin.from('push_subscriptions').upsert(
    {
      user_id: user.id,
      endpoint: parsed.data.endpoint,
      p256dh: parsed.data.keys.p256dh,
      auth: parsed.data.keys.auth,
      user_agent: request.headers.get('user-agent')?.slice(0, 300) ?? null,
    },
    { onConflict: 'endpoint' }
  )
  if (error) return NextResponse.json({ error: 'Enregistrement impossible' }, { status: 500 })

  if (request.nextUrl.searchParams.get('test') === '1') {
    await sendPushToUser(user.id, {
      title: 'Notifications activées ✅',
      body: "Vous serez prévenu ici de vos commandes et rappels K'Dolcia.",
      url: '/compte/notifications',
      tag: 'push-welcome',
    })
  }
  return NextResponse.json({ ok: true })
}

export async function DELETE(request: NextRequest) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Non authentifié' }, { status: 401 })
  const endpoint = (await request.json().catch(() => null))?.endpoint
  if (typeof endpoint !== 'string') return NextResponse.json({ error: 'endpoint requis' }, { status: 400 })
  const admin = createAdminClient()
  await admin.from('push_subscriptions').delete().eq('endpoint', endpoint).eq('user_id', user.id)
  return NextResponse.json({ ok: true })
}
