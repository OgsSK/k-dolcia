import Link from 'next/link'
import { ChevronRight, Package, Truck, Store } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'

const statusLabels: Record<string, string> = {
  pending_confirmation: 'En attente',
  accepted: 'Acceptée',
  preparing: 'En préparation',
  ready_for_pickup: 'Prête au retrait',
  awaiting_delivery: 'En attente livraison',
  in_delivery: 'En livraison',
  delivered: 'Livrée',
  completed: 'Terminée',
  refused: 'Refusée',
  cancelled: 'Annulée',
}

const statusVariants: Record<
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
}

interface OrderCardProps {
  order: {
    id: string
    order_number: string
    status: string
    total: number
    created_at: string
    delivery_mode: string
    order_items: { product_name: string; quantity: number }[]
  }
}

export function OrderCard({ order }: OrderCardProps) {
  const itemCount = order.order_items.reduce((s, i) => s + i.quantity, 0)
  const previewNames = order.order_items
    .slice(0, 2)
    .map((i) => `${i.product_name} ×${i.quantity}`)
    .join(', ')
  const more = order.order_items.length > 2 ? '…' : ''

  return (
    <Link href={`/vendeur/commandes/${order.id}`}>
      <Card className="hover:shadow-sm hover:border-chocolate-300 transition-all">
        <CardContent className="p-4 flex items-center gap-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-chocolate-50 text-chocolate-600">
            {order.delivery_mode === 'click_and_collect' ? (
              <Store className="h-5 w-5" />
            ) : (
              <Truck className="h-5 w-5" />
            )}
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-semibold text-chocolate-900">
                {order.order_number}
              </span>
              <Badge variant={statusVariants[order.status] ?? 'default'}>
                {statusLabels[order.status] ?? order.status}
              </Badge>
            </div>
            <p className="text-sm text-gray-600 mt-1 truncate">
              {itemCount} article{itemCount > 1 ? 's' : ''} · {previewNames}
              {more}
            </p>
            <p className="text-xs text-gray-500 mt-0.5">
              {new Date(order.created_at).toLocaleString('fr-FR', {
                day: '2-digit',
                month: 'short',
                hour: '2-digit',
                minute: '2-digit',
              })}
            </p>
          </div>

          <div className="text-right shrink-0">
            <p className="font-bold text-chocolate-900">
              {order.total.toLocaleString('fr-FR')} FCFA
            </p>
          </div>

          <ChevronRight className="h-4 w-4 text-gray-400 shrink-0" />
        </CardContent>
      </Card>
    </Link>
  )
}