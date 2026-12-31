import { PwaSetupCard } from '@/components/pwa/pwa-setup-card'
// src/app/livreur/page.tsx

import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import {
  Truck,
  ArrowLeft,
  UserCog,
  LogOut,
} from 'lucide-react'
import { getCurrentDriver } from '@/lib/drivers/current'
import { createAdminClient } from '@/lib/supabase/admin'
import { signOutAction } from '@/actions/auth'
import { Button } from '@/components/ui/button'
import { DriverRealtime } from '@/components/drivers/driver-realtime'
import {
  DriverDashboardTabs,
  type DriverOrderItem,
} from '@/components/drivers/driver-dashboard-tabs'

export const metadata: Metadata = { title: 'Espace livreur' }
export const instant = false

export default async function DriverDashboardPage() {
  const ctx = await getCurrentDriver()
  if (!ctx) redirect('/')

  const admin = createAdminClient()
  const { data: orders } = await admin
    .from('orders')
    .select(
      `
      id, order_number, status, delivery_mode, total,
      payment_method, payment_status,
      created_at, delivered_at, driver_accepted_at,
      delivery_address, client_id,
      stores ( name, phone, district, city )
    `
    )
    .eq('driver_id', ctx.id)
    .order('created_at', { ascending: false })
    .limit(200)

  const rawOrders = orders ?? []

  // Récupérer les noms des clients en une seule requête
  const clientIds = Array.from(
    new Set(rawOrders.map((o: any) => o.client_id).filter(Boolean))
  )

  const clientMap: Record<string, { name: string; phone: string | null }> = {}

  if (clientIds.length > 0) {
    const { data: profiles } = await admin
      .from('user_profiles')
      .select('id, first_name, last_name, phone')
      .in('id', clientIds)

    for (const p of profiles ?? []) {
      const full = [p.first_name, p.last_name].filter(Boolean).join(' ')
      clientMap[p.id] = {
        name: full || 'Client',
        phone: p.phone ?? null,
      }
    }
  }

  const items: DriverOrderItem[] = rawOrders.map((o: any) => {
    const client = clientMap[o.client_id]
    return {
      id: o.id,
      order_number: o.order_number,
      status: o.status,
      delivery_mode: o.delivery_mode,
      total: Number(o.total ?? 0),
      payment_method: o.payment_method ?? null,
      payment_status: o.payment_status ?? null,
      created_at: o.created_at,
      delivered_at: o.delivered_at ?? null,
      driver_accepted_at: o.driver_accepted_at ?? null,
      delivery_address: o.delivery_address,
      store_name: o.stores?.name ?? null,
      client_name: client?.name ?? null,
      client_phone: client?.phone ?? null,
    }
  })

  return (
    <div className="mx-auto max-w-5xl px-4 pt-[calc(2rem+env(safe-area-inset-top))] pb-8 space-y-6">
      <DriverRealtime driverId={ctx.id} />
      <PwaSetupCard audience="driver" hideWhenDone />

      {/* Header */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-ink-900 flex items-center gap-2">
            <Truck className="h-6 w-6 text-berry-600" />
            {ctx.full_name || ctx.email}
          </h1>
          <p className="text-sm text-ink-500 mt-1">
            Tableau de bord livreur
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Button asChild variant="ghost" size="sm">
            <Link href="/">
              <ArrowLeft className="h-4 w-4" />
              Retour au site
            </Link>
          </Button>

          <Button asChild variant="outline" size="sm">
            <Link href="/livreur/compte">
              <UserCog className="h-4 w-4" />
              Mon compte
            </Link>
          </Button>

          <form action={signOutAction}>
            <Button type="submit" variant="outline" size="sm">
              <LogOut className="h-4 w-4" />
              Déconnexion
            </Button>
          </form>
        </div>
      </div>

      {/* Tableau de bord complet */}
      <DriverDashboardTabs orders={items} />
    </div>
  )
}