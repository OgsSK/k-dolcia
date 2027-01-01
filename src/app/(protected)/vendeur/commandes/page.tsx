import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { io } from 'next/cache'
import { Package } from 'lucide-react'
import { createClient, getCurrentUser } from '@/lib/supabase/server'
import { Card, CardContent } from '@/components/ui/card'
import { OrderCard } from '@/components/seller/order-card'

export const metadata: Metadata = { title: 'Mes commandes' }
export const instant = false

const TABS = [
  {
    key: 'pending',
    label: 'Nouvelles',
    statuses: ['pending_confirmation'],
  },
  {
    key: 'active',
    label: 'En cours',
    statuses: [
      'accepted',
      'preparing',
      'ready_for_pickup',
      'awaiting_delivery',
      'in_delivery',
    ],
  },
  {
    key: 'done',
    label: 'Terminées',
    statuses: ['delivered', 'completed'],
  },
  {
    key: 'all',
    label: 'Toutes',
    statuses: null,
  },
]

export default async function SellerOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>
}) {
  await io()
  const { tab = 'pending' } = await searchParams
  const activeTab = TABS.find((t) => t.key === tab) ?? TABS[0]

  const supabase = await createClient()
  const user = await getCurrentUser()
  if (!user) redirect('/connexion')

  const { data: seller } = await supabase
    .from('seller_profiles')
    .select('id, status')
    .eq('user_id', user.id)
    .maybeSingle()

  if (!seller || seller.status !== 'approved') redirect('/vendeur')

  const { data: store } = await supabase
    .from('stores')
    .select('id')
    .eq('seller_id', seller.id)
    .is('deleted_at', null) // ✅ filtre les boutiques soft-deleted
    .maybeSingle()

  if (!store) redirect('/vendeur')

  let query = supabase
    .from('orders')
    .select(
      `
      id, order_number, status, total, created_at, delivery_mode,
      order_items ( product_name, quantity, line_total )
    `
    )
    .eq('store_id', store.id)
    .order('created_at', { ascending: false })
    .limit(100)

  if (activeTab.statuses) {
    query = query.in('status', activeTab.statuses)
  }

  const { data: orders } = await query

  const { count: pendingCount } = await supabase
    .from('orders')
    .select('id', { count: 'exact', head: true })
    .eq('store_id', store.id)
    .eq('status', 'pending_confirmation')

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink-900">
          Mes commandes
        </h1>
        <p className="text-sm text-ink-500 mt-1">
          Gérez les commandes reçues et suivez leur avancement
        </p>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-cream-300 overflow-x-auto">
        {TABS.map((t) => (
          <Link
            key={t.key}
            href={`/vendeur/commandes?tab=${t.key}`}
            className={`px-4 py-2 text-sm font-medium border-b-2 whitespace-nowrap transition-colors ${
              t.key === activeTab.key
                ? 'border-chocolate-600 text-ink-900'
                : 'border-transparent text-ink-500 hover:text-berry-800'
            }`}
          >
            {t.label}
            {t.key === 'pending' && pendingCount && pendingCount > 0 && (
              <span className="ml-1.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-berry-600 px-1 text-[10px] font-bold text-white">
                {pendingCount}
              </span>
            )}
          </Link>
        ))}
      </div>

      {/* Orders */}
      {!orders || orders.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center space-y-3">
            <Package className="h-10 w-10 text-chocolate-300 mx-auto" />
            <p className="text-ink-900 font-medium">
              Aucune commande dans cette vue
            </p>
            <p className="text-sm text-ink-500">
              {activeTab.key === 'pending'
                ? 'Les nouvelles commandes apparaîtront ici dès qu\u2019un client passera commande.'
                : 'Aucune commande ne correspond à ce filtre.'}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {orders.map((order: any) => (
            <OrderCard key={order.id} order={order} />
          ))}
        </div>
      )}
    </div>
  )
}