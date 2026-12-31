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

  const drivers = await remindDriverPickups(now)
  const carts = await remindAbandonedCarts(now)

  return NextResponse.json({ ok: true, sent, checked: orders?.length ?? 0, drivers, carts })
}

const PICKUP_MINUTES = [15, 35]

// Commande prête non récupérée : relance le livreur (ou le vendeur si aucun livreur)
async function remindDriverPickups(now: number) {
  const admin = createAdminClient()
  let sent = 0
  const { data: orders } = await admin
    .from('orders')
    .select('id, order_number, ready_at, driver_id, driver_reminder_count, drivers ( user_id ), stores ( seller_profiles ( user_id ) )')
    .in('status', ['ready_for_pickup', 'awaiting_delivery'])
    .lt('driver_reminder_count', PICKUP_MINUTES.length)
    .not('ready_at', 'is', null)
    .lt('ready_at', new Date(now - PICKUP_MINUTES[0] * 60000).toISOString())
    .limit(200)

  for (const o of orders ?? []) {
    const waited = Math.floor((now - new Date(o.ready_at!).getTime()) / 60000)
    if (waited < PICKUP_MINUTES[o.driver_reminder_count]) continue
    const { data: locked } = await admin
      .from('orders')
      .update({ driver_reminder_count: o.driver_reminder_count + 1 })
      .eq('id', o.id)
      .eq('driver_reminder_count', o.driver_reminder_count)
      .select('id')
    if (!locked?.length) continue

    const driverUserId = (o as any).drivers?.user_id
    const sellerUserId = (o as any).stores?.seller_profiles?.user_id
    if (driverUserId) {
      await createNotification({
        userId: driverUserId,
        type: 'driver_pickup_reminder',
        title: '🛵 Commande prête à récupérer',
        body: `${o.order_number} est prête depuis ${waited} min. Passez la récupérer.`,
        data: { href: `/livreur/commandes/${o.id}`, order_id: o.id },
      })
      sent++
    }
    if (sellerUserId && (!driverUserId || o.driver_reminder_count > 0)) {
      await createNotification({
        userId: sellerUserId,
        type: 'order_pickup_reminder',
        title: driverUserId ? 'Livreur en retard' : 'Assignez un livreur',
        body: driverUserId
          ? `${o.order_number} attend son livreur depuis ${waited} min.`
          : `${o.order_number} est prête depuis ${waited} min et n'a pas de livreur.`,
        data: { href: `/vendeur/commandes/${o.id}`, order_id: o.id },
      })
      sent++
    }
  }
  return sent
}

const CART_HOURS = 2

// Panier oublié depuis 2 h : un seul rappel par panier tant qu'il n'est pas modifié
async function remindAbandonedCarts(now: number) {
  const admin = createAdminClient()
  const cutoff = new Date(now - CART_HOURS * 3600000)
  const { data: carts } = await admin
    .from('carts')
    .select('id, user_id, updated_at, reminder_sent_at, stores ( name ), cart_items ( quantity, created_at )')
    .not('user_id', 'is', null)
    .lt('updated_at', cutoff.toISOString())
    .limit(300)

  let sent = 0
  for (const c of carts ?? []) {
    const items: any[] = (c as any).cart_items ?? []
    if (!items.length) continue
    const lastActivity = Math.max(
      new Date(c.updated_at!).getTime(),
      ...items.map((i) => new Date(i.created_at).getTime())
    )
    if (lastActivity > cutoff.getTime() || lastActivity < now - 3 * 86400000) continue
    if (c.reminder_sent_at && new Date(c.reminder_sent_at).getTime() >= lastActivity) continue

    const { data: locked } = await admin
      .from('carts')
      .update({ reminder_sent_at: new Date().toISOString() })
      .eq('id', c.id)
      .or(`reminder_sent_at.is.null,reminder_sent_at.lt.${new Date(lastActivity).toISOString()}`)
      .select('id')
    if (!locked?.length) continue

    const count = items.reduce((n, i) => n + Number(i.quantity ?? 1), 0)
    const store = (c as any).stores?.name
    await createNotification({
      userId: c.user_id!,
      type: 'cart_reminder',
      title: 'Vos douceurs vous attendent 🍰',
      body: `${count} article${count > 1 ? 's' : ''}${store ? ` de ${store}` : ''} dans votre panier. Finalisez avant qu'ils ne partent !`,
      data: { href: '/panier' },
    })
    sent++
  }
  return sent
}

export const GET = run
export const POST = run
