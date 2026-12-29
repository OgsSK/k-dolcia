import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { io } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Package } from 'lucide-react'

export const metadata: Metadata = { title: 'Mes commandes' }
export const instant = false

const statusLabels: Record<string, string> = {
  pending_confirmation: 'En attente',
  accepted: 'Acceptée',
  preparing: 'En préparation',
  ready_for_pickup: 'Prête',
  awaiting_delivery: 'En attente livreur',
  in_delivery: 'En livraison',
  delivered: 'Livrée',
  completed: 'Terminée',
  refused: 'Refusée',
  cancelled: 'Annulée',
  refund_in_progress: 'Remboursement...',
  refunded: 'Remboursée',
}

const statusVariants: Record<string, 'default' | 'success' | 'warning' | 'danger' | 'info'> = {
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

export default async function OrdersListPage() {
  await io()

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/connexion')

  const { data: orders } = await supabase
    .from('orders')
    .select('id, order_number, status, total, created_at, stores(name)')
    .eq('client_id', user.id)
    .order('created_at', { ascending: false })

  if (!orders || orders.length === 0) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center">
        <Package className="h-12 w-12 text-chocolate-300 mx-auto mb-4" />
        <h1 className="text-2xl font-bold text-chocolate-900">
          Aucune commande pour le moment
        </h1>
        <p className="text-gray-600 mt-2">
          Vos futures commandes apparaîtront ici.
        </p>
        <Link
          href="/categories"
          className="inline-block mt-6 text-chocolate-600 hover:underline"
        >
          Explorer les catégories
        </Link>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="text-2xl font-bold text-chocolate-900 mb-6">
        Mes commandes
      </h1>

      <div className="space-y-3">
        {orders.map((order: any) => (
          <Link key={order.id} href={`/compte/commandes/${order.id}`}>
            <Card className="hover:shadow-sm hover:border-chocolate-300 transition-all">
              <CardContent className="p-4 flex items-center justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-chocolate-900">
                      {order.order_number}
                    </span>
                    <Badge variant={statusVariants[order.status] ?? 'default'}>
                      {statusLabels[order.status] ?? order.status}
                    </Badge>
                  </div>
                  <p className="text-sm text-gray-600 mt-1">
                    {order.stores?.name} · {new Date(order.created_at).toLocaleDateString('fr-FR')}
                  </p>
                </div>
                <p className="font-bold text-chocolate-900 shrink-0">
                  {order.total.toLocaleString('fr-FR')} FCFA
                </p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  )
}