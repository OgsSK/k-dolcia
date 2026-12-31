'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import {
  Clock,
  CheckCircle2,
  Search,
  MapPin,
  ArrowRight,
  Banknote,
  Calendar,
  User,
  Phone,
} from 'lucide-react'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'

export interface DriverOrderItem {
  id: string
  order_number: string
  status: string
  delivery_mode: string
  total: number
  payment_method: string | null
  payment_status: string | null
  created_at: string
  delivered_at: string | null
  driver_accepted_at: string | null
  delivery_address: any
  store_name: string | null
  client_name: string | null
  client_phone: string | null
}

interface Props {
  orders: DriverOrderItem[]
}

const DRIVER_STATUS_LABELS: Record<string, string> = {
  accepted: 'En attente de préparation',
  preparing: 'En préparation',
  ready_for_pickup: 'Prête (retrait)',
  awaiting_delivery: 'Prête à récupérer',
  in_delivery: 'En cours de livraison',
  delivered: 'Livrée',
  completed: 'Terminée',
  cancelled: 'Annulée',
  refused: 'Refusée',
}

const STATUS_VARIANTS: Record<
  string,
  'default' | 'success' | 'warning' | 'danger' | 'info'
> = {
  accepted: 'default',
  preparing: 'warning',
  ready_for_pickup: 'success',
  awaiting_delivery: 'success',
  in_delivery: 'info',
  delivered: 'success',
  completed: 'success',
  cancelled: 'danger',
  refused: 'danger',
}

function isToday(iso: string | null) {
  if (!iso) return false
  const d = new Date(iso)
  const now = new Date()
  return (
    d.getDate() === now.getDate() &&
    d.getMonth() === now.getMonth() &&
    d.getFullYear() === now.getFullYear()
  )
}

function isWithinDays(iso: string | null, days: number) {
  if (!iso) return false
  const d = new Date(iso).getTime()
  const limit = Date.now() - days * 24 * 60 * 60 * 1000
  return d >= limit
}

type TabKey = 'pending' | 'active' | 'history'

export function DriverDashboardTabs({ orders }: Props) {
  const [tab, setTab] = useState<TabKey>('pending')
  const [query, setQuery] = useState('')
  const [period, setPeriod] = useState<'all' | 'today' | '7d' | '30d'>('all')
  const [visibleCount, setVisibleCount] = useState(15)

  // 1) Séparation des listes
  const pendingOrders = useMemo(
    () =>
      orders.filter(
        (o) =>
          !o.driver_accepted_at &&
          !['delivered', 'completed', 'cancelled', 'refused'].includes(
            o.status
          )
      ),
    [orders]
  )

  const activeOrders = useMemo(
    () =>
      orders.filter(
        (o) =>
          Boolean(o.driver_accepted_at) &&
          [
            'accepted',
            'preparing',
            'ready_for_pickup',
            'awaiting_delivery',
            'in_delivery',
          ].includes(o.status)
      ),
    [orders]
  )

  const historyOrders = useMemo(
    () =>
      orders.filter((o) =>
        ['delivered', 'completed', 'cancelled', 'refused'].includes(o.status)
      ),
    [orders]
  )

  // 2) Stats KPI
  const stats = useMemo(() => {
    const todayDelivered = historyOrders.filter(
      (o) =>
        ['delivered', 'completed'].includes(o.status) &&
        isToday(o.delivered_at ?? o.created_at)
    )

    const cashToday = todayDelivered
      .filter(
        (o) =>
          o.payment_method === 'cash_on_delivery' ||
          o.payment_method === 'cash'
      )
      .reduce((sum, o) => sum + Number(o.total || 0), 0)

    const cashWeek = historyOrders
      .filter(
        (o) =>
          ['delivered', 'completed'].includes(o.status) &&
          isWithinDays(o.delivered_at ?? o.created_at, 7) &&
          (o.payment_method === 'cash_on_delivery' ||
            o.payment_method === 'cash')
      )
      .reduce((sum, o) => sum + Number(o.total || 0), 0)

    return {
      pendingCount: pendingOrders.length,
      activeCount: activeOrders.length,
      todayDeliveredCount: todayDelivered.length,
      cashToday,
      cashWeek,
    }
  }, [pendingOrders, activeOrders, historyOrders])

  // 3) Filtrage historique
  const filteredHistory = useMemo(() => {
    const q = query.trim().toLowerCase()

    return historyOrders.filter((o) => {
      const dateRef = o.delivered_at ?? o.created_at
      if (period === 'today' && !isToday(dateRef)) return false
      if (period === '7d' && !isWithinDays(dateRef, 7)) return false
      if (period === '30d' && !isWithinDays(dateRef, 30)) return false

      if (!q) return true

      const addr = o.delivery_address
      const district = addr?.district?.toLowerCase() ?? ''
      const city = addr?.city?.toLowerCase() ?? ''
      const client = (o.client_name ?? '').toLowerCase()
      const num = o.order_number.toLowerCase()

      return (
        num.includes(q) ||
        client.includes(q) ||
        district.includes(q) ||
        city.includes(q)
      )
    })
  }, [historyOrders, query, period])

  const displayedHistory = filteredHistory.slice(0, visibleCount)

  return (
    <div className="space-y-6">
      {/* ===== KPI Cards ===== */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-ink-500">À accepter</p>
            <p className="text-2xl font-bold text-ink-900 mt-1">
              {stats.pendingCount}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-ink-500">En cours</p>
            <p className="text-2xl font-bold text-ink-900 mt-1">
              {stats.activeCount}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-ink-500">Livrées aujourd’hui</p>
            <p className="text-2xl font-bold text-ink-900 mt-1">
              {stats.todayDeliveredCount}
            </p>
          </CardContent>
        </Card>

        <Card className="border-berry-200 bg-berry-50/50">
          <CardContent className="p-4">
            <p className="text-xs text-berry-700 flex items-center gap-1">
              <Banknote className="h-3.5 w-3.5" />
              Espèces encaissées (7j)
            </p>
            <p className="text-2xl font-bold text-berry-800 mt-1 tabular-nums">
              {stats.cashWeek.toLocaleString('fr-FR')} F
            </p>
            <p className="text-[11px] text-berry-600 mt-0.5">
              Aujourd’hui : {stats.cashToday.toLocaleString('fr-FR')} F
            </p>
          </CardContent>
        </Card>
      </div>

      {/* ===== Onglets ===== */}
      <div className="flex gap-2 border-b border-cream-300 pb-2 flex-wrap">
        <button
          type="button"
          onClick={() => setTab('pending')}
          className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
            tab === 'pending'
              ? 'bg-berry-600 text-white'
              : 'text-ink-600 hover:bg-cream-100'
          }`}
        >
          À accepter ({pendingOrders.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('active')}
          className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
            tab === 'active'
              ? 'bg-berry-600 text-white'
              : 'text-ink-600 hover:bg-cream-100'
          }`}
        >
          En cours ({activeOrders.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('history')}
          className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
            tab === 'history'
              ? 'bg-berry-600 text-white'
              : 'text-ink-600 hover:bg-cream-100'
          }`}
        >
          Historique ({historyOrders.length})
        </button>
      </div>

      {/* ===== Contenu Onglet : À accepter ===== */}
      {tab === 'pending' && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Clock className="h-4 w-4 text-warning-600" />
              Nouvelles courses à accepter ({pendingOrders.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {pendingOrders.length === 0 ? (
              <p className="text-sm text-ink-500 text-center py-6">
                Aucune nouvelle course en attente d’acceptation.
              </p>
            ) : (
              <div className="space-y-3">
                {pendingOrders.map((o) => (
                  <OrderRow key={o.id} order={o} pending />
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* ===== Contenu Onglet : En cours ===== */}
      {tab === 'active' && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Clock className="h-4 w-4 text-berry-600" />
              Courses en cours ({activeOrders.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {activeOrders.length === 0 ? (
              <p className="text-sm text-ink-500 text-center py-6">
                Aucune course active pour le moment.
              </p>
            ) : (
              <div className="space-y-3">
                {activeOrders.map((o) => (
                  <OrderRow key={o.id} order={o} />
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* ===== Contenu Onglet : Historique ===== */}
      {tab === 'history' && (
        <Card>
          <CardHeader className="space-y-3">
            <CardTitle className="text-base flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-success-600" />
              Historique des courses ({filteredHistory.length})
            </CardTitle>

            {/* Filtres historique */}
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1">
                <Search className="h-4 w-4 text-ink-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Rechercher par n° commande, client, quartier..."
                  className="w-full rounded-lg border border-cream-300 bg-white pl-9 pr-3 py-2 text-sm outline-none focus:border-berry-400"
                />
              </div>

              <select
                value={period}
                onChange={(e) => setPeriod(e.target.value as any)}
                className="rounded-lg border border-cream-300 bg-white px-3 py-2 text-sm outline-none focus:border-berry-400"
              >
                <option value="all">Toutes les périodes</option>
                <option value="today">Aujourd’hui</option>
                <option value="7d">7 derniers jours</option>
                <option value="30d">30 derniers jours</option>
              </select>
            </div>
          </CardHeader>

          <CardContent>
            {displayedHistory.length === 0 ? (
              <p className="text-sm text-ink-500 text-center py-6">
                Aucune course ne correspond à ces critères.
              </p>
            ) : (
              <div className="space-y-2">
                {displayedHistory.map((o) => (
                  <OrderRow key={o.id} order={o} history />
                ))}

                {filteredHistory.length > visibleCount && (
                  <div className="pt-3 text-center">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setVisibleCount((c) => c + 15)}
                    >
                      Afficher plus ({filteredHistory.length - visibleCount} restantes)
                    </Button>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}

// ===== Ligne de commande réutilisable =====
function OrderRow({
  order,
  pending = false,
  history = false,
}: {
  order: DriverOrderItem
  pending?: boolean
  history?: boolean
}) {
  const addr = order.delivery_address
  const dateRef = history
    ? order.delivered_at ?? order.created_at
    : order.created_at

  const isCash =
    order.payment_method === 'cash_on_delivery' ||
    order.payment_method === 'cash'

  return (
    <Link
      href={`/livreur/commandes/${order.id}`}
      className={`flex items-center gap-3 p-4 rounded-lg border bg-white hover:border-berry-300 hover:shadow-sm transition-all ${
        pending ? 'border-warning-300 ring-1 ring-warning-100' : 'border-cream-300'
      }`}
    >
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-semibold text-ink-900">
            {order.order_number}
          </span>

          {pending ? (
            <Badge variant="warning">À accepter</Badge>
          ) : (
            <Badge variant={STATUS_VARIANTS[order.status] ?? 'default'}>
              {DRIVER_STATUS_LABELS[order.status] ?? order.status}
            </Badge>
          )}

          {isCash && (
            <Badge variant="default" className="text-[10px]">
              Espèces
            </Badge>
          )}
        </div>

        <div className="text-xs text-ink-600 mt-1 flex items-center gap-3 flex-wrap">
          {addr && (
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3 w-3 text-berry-600 shrink-0" />
              {[addr.district, addr.city].filter(Boolean).join(', ')}
            </span>
          )}
          {order.client_name && (
            <span className="inline-flex items-center gap-1">
              <User className="h-3 w-3 text-ink-400" />
              {order.client_name}
            </span>
          )}
        </div>

        <p className="text-xs text-ink-400 mt-0.5">
          {order.store_name ?? 'Boutique'} ·{' '}
          {new Date(dateRef).toLocaleString('fr-FR', {
            day: '2-digit',
            month: 'short',
            hour: '2-digit',
            minute: '2-digit',
          })}
        </p>
      </div>

      <div className="text-right shrink-0">
        <p className="text-sm font-bold text-ink-900 tabular-nums">
          {Number(order.total).toLocaleString('fr-FR')} F
        </p>
        <ArrowRight className="h-4 w-4 text-ink-400 ml-auto mt-1" />
      </div>
    </Link>
  )
}