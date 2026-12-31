import type { Metadata } from 'next'
import { io } from 'next/cache'
import { createAdminClient } from '@/lib/supabase/admin'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { PushBroadcastForm } from '@/components/admin/push-broadcast-form'

export const metadata: Metadata = { title: 'Notifications push — Admin' }
export const instant = false

const AUDIENCE_LABEL: Record<string, string> = {
  clients: 'Clients',
  sellers: 'Vendeurs',
  drivers: 'Livreurs',
  all: 'Tout le monde',
}

export default async function AdminPushPage() {
  await io()
  const admin = createAdminClient()
  const [clients, sellers, drivers, subs, { data: history }] = await Promise.all([
    admin.from('user_profiles').select('id', { count: 'exact', head: true }).eq('role', 'client').is('deleted_at', null),
    admin.from('seller_profiles').select('id', { count: 'exact', head: true }).eq('status', 'approved'),
    admin.from('drivers').select('id', { count: 'exact', head: true }).eq('is_active', true).eq('is_suspended', false).not('user_id', 'is', null),
    admin.from('push_subscriptions').select('user_id', { count: 'exact', head: true }),
    admin.from('push_broadcasts').select('id, audience, title, body, recipients, created_at').order('created_at', { ascending: false }).limit(20),
  ])
  const counts = {
    clients: clients.count ?? 0,
    sellers: sellers.count ?? 0,
    drivers: drivers.count ?? 0,
    all: (clients.count ?? 0) + (sellers.count ?? 0) + (drivers.count ?? 0),
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink-900">Notifications push</h1>
        <p className="text-sm text-ink-500 mt-1">
          Envoyez une annonce ou une promo. {subs.count ?? 0} appareil{(subs.count ?? 0) > 1 ? 's' : ''} abonné
          {(subs.count ?? 0) > 1 ? 's' : ''} au push ; les autres la verront dans leurs notifications.
        </p>
      </div>
      <Card>
        <CardContent className="pt-6">
          <PushBroadcastForm counts={counts} />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Derniers envois</CardTitle>
          <CardDescription>Ceux qui ont coupé « Promos » ne reçoivent pas le push</CardDescription>
        </CardHeader>
        <CardContent>
          {!history?.length ? (
            <p className="py-4 text-center text-sm text-ink-400">Aucun envoi pour le moment</p>
          ) : (
            <ul className="divide-y divide-cream-200" data-testid="push-history">
              {history.map((h) => (
                <li key={h.id} className="py-2.5 text-sm">
                  <p className="font-medium text-ink-900">{h.title}</p>
                  <p className="text-xs text-ink-500">
                    {AUDIENCE_LABEL[h.audience] ?? h.audience} · {h.recipients} pers. ·{' '}
                    {new Date(h.created_at).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
