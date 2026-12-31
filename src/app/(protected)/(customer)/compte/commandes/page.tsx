// src/app/(protected)/(customer)/compte/commandes/page.tsx

import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { io } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import {
  OrdersList,
  type AccountOrderRow,
} from '@/components/account/orders-list'
import { MarkOrdersSeen } from '@/components/account/mark-orders-seen'

export const metadata: Metadata = { title: "Mes commandes — K'Dolcia" }
export const instant = false

type TabKey = 'all' | 'active' | 'done' | 'cancelled'

export default async function MesCommandesPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; page?: string; q?: string }>
}) {
  await io()
  const sp = await searchParams

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/connexion')

  const { data: orders } = await supabase
    .from('orders')
    .select(
      'id, order_number, status, total, created_at, stores ( name )'
    )
    .eq('client_id', user.id)
    .order('created_at', { ascending: false })

  const rows: AccountOrderRow[] = (orders ?? []).map((o: any) => ({
    id: o.id,
    order_number: o.order_number,
    status: o.status,
    total: o.total ?? 0,
    created_at: o.created_at,
    store_name: o.stores?.name ?? null,
  }))

  const initialTab: TabKey =
    sp.tab === 'active' ||
    sp.tab === 'done' ||
    sp.tab === 'cancelled'
      ? sp.tab
      : 'all'
  const initialPage = Math.max(1, Number(sp.page ?? '1') || 1)
  const initialQuery = (sp.q ?? '').trim()

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 lg:px-8 space-y-6">
      {/* ✅ Fires à chaque montage → marque les commandes comme vues */}
      <MarkOrdersSeen />

      <header>
        <h1 className="font-serif text-3xl font-semibold text-ink-900 tracking-tight">
          Mes commandes
        </h1>
        <p className="mt-1 text-sm text-ink-500">
          Retrouvez toutes vos commandes passées sur K&apos;Dolcia.
        </p>
      </header>

      <OrdersList
        orders={rows}
        initialTab={initialTab}
        initialQuery={initialQuery}
        initialPage={initialPage}
      />
    </div>
  )
}