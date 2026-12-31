import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { io } from 'next/cache'
import { ShoppingBag, ChevronRight } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

export const metadata: Metadata = { title: 'Commandes — Admin' }
export const instant = false

const STATUS_LABELS: Record<string, string> = {
  pending_confirmation: 'En attente',
  accepted: 'Acceptée',
  preparing: 'En préparation',
  ready_for_pickup: 'Prête',
  awaiting_delivery: 'Attente livraison',
  in_delivery: 'En livraison',
  delivered: 'Livrée',
  completed: 'Terminée',
  refused: 'Refusée',
  cancelled: 'Annulée',
  refund_in_progress: 'Remboursement...',
  refunded: 'Remboursée',
}

const STATUS_VARIANTS: Record<
  string,
  'default' | 'success' | 'warning' | 'danger' | 'info'
> = {
  pending_confirmation: 'warning',
  accepted: 'info',
  preparing: 'info',
  ready_for_pickup: 'info',
  awaiting_delivery: 'info',
  in_delivery: 'info',
  delivered: 'success',
  completed: 'success',
  refused: 'danger',
  cancelled: 'danger',
  refund_in_progress: 'warning',
  refunded: 'default',
}

const TABS = [
  { key: 'all', label: 'Toutes', statuses: null },
  { key: 'pending', label: 'En attente', statuses: ['pending_confirmation'] },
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
  { key: 'done', label: 'Terminées', statuses: ['delivered', 'completed'] },
  { key: 'cancelled', label: 'Annulées', statuses: ['refused', 'cancelled'] },
]

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string }>
}) {
  await io()
  const params = await searchParams
  const activeTab = TABS.find((t) => t.key === params.status) ?? TABS[0]
  const query = (params.q ?? '').trim()

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/connexion')

  const { data: profile } = await supabase
    .from('user_profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  if (
    !profile ||
    (profile.role !== 'admin' && profile.role !== 'super_admin')
  ) {
    redirect('/')
  }

  let queryReq = supabase
    .from('orders')
    .select(
      `
      id, order_number, status, total, created_at, delivery_mode,
      client_id,
      stores(name),
      order_items ( quantity )
    `
    )
    .order('created_at', { ascending: false })
    .limit(100)

  if (activeTab.statuses) {
    queryReq = queryReq.in('status', activeTab.statuses)
  }
  if (query) {
    queryReq = queryReq.ilike('order_number', `%${query}%`)
  }

  const { data: orders } = await queryReq

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 lg:px-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink-900">Commandes</h1>
        <p className="text-sm text-ink-500 mt-1">
          Supervision de toutes les commandes de la plateforme
        </p>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-cream-300 overflow-x-auto">
        {TABS.map((t) => (
          <Link
            key={t.key}
            href={
              t.key === 'all'
                ? '/admin/commandes'
                : `/admin/commandes?status=${t.key}`
            }
            className={cn(
              'px-4 py-2.5 text-sm font-medium border-b-2 -mb-px whitespace-nowrap transition-colors',
              t.key === activeTab.key
                ? 'border-berry-600 text-berry-700'
                : 'border-transparent text-ink-500 hover:text-ink-900'
            )}
          >
            {t.label}
          </Link>
        ))}
      </div>

      {/* Liste */}
      {!orders || orders.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center space-y-3">
            <ShoppingBag className="h-10 w-10 text-ink-300 mx-auto" />
            <p className="text-ink-900 font-medium">
              Aucune commande dans cette vue
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {orders.map((o: any) => {
            const items = o.order_items ?? []
            const qty = items.reduce((s: number, i: any) => s + (i.quantity ?? 0), 0)
            return (
              <Link
                key={o.id}
                href={`/admin/commandes/${o.id}`}
                className="flex items-center gap-4 p-4 rounded-lg border border-cream-300 bg-white hover:border-berry-300 hover:shadow-sm transition-all"
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-medium text-ink-900">
                      {o.order_number}
                    </span>
                    <Badge
                      variant={STATUS_VARIANTS[o.status] ?? 'default'}
                      className="text-[10px]"
                    >
                      {STATUS_LABELS[o.status] ?? o.status}
                    </Badge>
                  </div>
                  <p className="text-sm text-ink-500 mt-1">
                    {o.stores?.name ?? 'Boutique supprimée'} · {qty} article
                    {qty > 1 ? 's' : ''} ·{' '}
                    {new Date(o.created_at).toLocaleString('fr-FR', {
                      day: '2-digit',
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                </div>
                <span className="font-bold text-ink-900 tabular-nums shrink-0">
                  {o.total.toLocaleString('fr-FR')} F
                </span>
                <ChevronRight className="h-4 w-4 text-ink-400 shrink-0" />
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}