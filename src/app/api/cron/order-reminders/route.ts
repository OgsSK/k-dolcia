import { NextResponse, connection } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { createNotification } from '@/lib/notifications'

// Appelé toutes les 5 minutes par Supabase (pg_cron) : relance les commandes non acceptées
const STEPS = [
  { minutes: 10, title: '⏰ Commande en attente', admin: false },
  { minutes: 30, title: '⚠️ Commande toujours en attente', admin: true },
]

async function authorized(request: Request) {
  const auth = request.headers.get('authorization') ?? ''
  if (process.env.CRON_SECRET && auth === `Bearer ${process.env.CRON_SECRET}`) return true
  const admin = createAdminClient()
  const { data } = await admin.from('app_secrets').select('value').eq('key', 'cron_token').maybeSingle()
  return Boolean(data?.value) && auth === `Bearer ${data!.value}`
}

async function run(request: Request) {
  await connection()
  if (!(await authorized(request))) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const admin = createAdminClient()
  const now = Date.now()
  let sent = 0

  const { data: orders } = await admin
    .from('orders')
    .select('id, order_number, total, created_at, seller_reminder_count, stores ( name, seller_profiles ( user_id ) )')
    .eq('status', 'pending_confirmation')
    .lt('seller_reminder_count', STEPS.length)
    .lt('created_at', new Date(now - STEPS[0].minutes * 60000).toISOString())
    .limit(200)

  const admins = (await admin.from('user_profiles').select('id').in('role', ['admin', 'super_admin'])).data ?? []

  for (const o of orders ?? []) {
    const step = STEPS[o.seller_reminder_count]
    const waited = Math.floor((now - new Date(o.created_at!).getTime()) / 60000)
    if (!step || waited < step.minutes) continue

    // Verrou : un seul envoi même si deux appels se chevauchent
    const { data: locked } = await admin
      .from('orders')
      .update({ seller_reminder_count: o.seller_reminder_count + 1, seller_reminded_at: new Date().toISOString() })
      .eq('id', o.id)
      .eq('seller_reminder_count', o.seller_reminder_count)
      .select('id')
    if (!locked?.length) continue

    const store: any = o.stores
    const sellerUserId = store?.seller_profiles?.user_id
    const body = `Commande ${o.order_number} (${Number(o.total).toLocaleString('fr-FR')} FCFA) attend votre confirmation depuis ${waited} min.`
    if (sellerUserId) {
      await createNotification({
        userId: sellerUserId,
        type: 'order_pending_reminder',
        title: step.title,
        body,
        data: { href: `/vendeur/commandes/${o.id}`, order_id: o.id },
      })
      sent++
    }
    if (step.admin) {
      for (const a of admins) {
        await createNotification({
          userId: a.id,
          type: 'order_pending_admin_reminder',
          title: 'Commande non acceptée',
          body: `${store?.name ?? 'Boutique'} · ${o.order_number} attend depuis ${waited} min.`,
          data: { href: `/admin/commandes/${o.id}`, order_id: o.id },
        })
      }
    }
  }

  return NextResponse.json({ ok: true, sent, checked: orders?.length ?? 0 })
}

export const GET = run
export const POST = run
