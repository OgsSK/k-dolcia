import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { io } from 'next/cache'
import {
  Users,
  Store,
  Package,
  ShoppingBag,
  TrendingUp,
  Wallet,
  AlertCircle,
  ArrowRight,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { KpiCard } from '@/components/seller/kpi-card'
import { SalesChart } from '@/components/seller/sales-chart'
import { SectionHeader } from '@/components/ui/section-header'

export const metadata: Metadata = { title: 'Administration' }
export const instant = false

const orderStatusLabels: Record<string, string> = {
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
  refund_in_progress: 'Remboursement en cours',
  refunded: 'Remboursée',
}

const orderStatusVariants: Record<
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

export default async function AdminDashboardPage() {
  await io()

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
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

  // ============================================================
  // Fetch KPIs en parallèle
  // ============================================================
  const [
    clientsRes,
    sellersRes,
    pendingSellersRes,
    storesRes,
    productsRes,
    ordersRes,
    deliveredRes,
    pendingOrdersRes,
    recentOrdersRes,
    thirtyDaysRes,
  ] = await Promise.all([
    supabase
      .from('user_profiles')
      .select('id', { count: 'exact', head: true })
      .eq('role', 'client'),
    supabase
      .from('seller_profiles')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'approved'),
    supabase
      .from('seller_profiles')
      .select('id', { count: 'exact', head: true })
      .in('status', ['submitted', 'under_review']),
    supabase
      .from('stores')
      .select('id', { count: 'exact', head: true })
      .eq('is_active', true)
      .eq('moderation_status', 'approved'),
    supabase
      .from('products')
      .select('id', { count: 'exact', head: true })
      .eq('is_active', true)
      .eq('moderation_status', 'approved'),
    supabase.from('orders').select('id', { count: 'exact', head: true }),
    // ✅ sélection enrichie : id + commission_amount pour calculer les commissions nettes
    supabase
      .from('orders')
      .select('id, subtotal, total, commission_amount')
      .in('status', ['delivered', 'completed']),
    supabase
      .from('orders')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'pending_confirmation'),
    supabase
      .from('orders')
      .select('id, order_number, status, total, created_at, stores(name)')
      .order('created_at', { ascending: false })
      .limit(6),
    (() => {
      const thirtyDaysAgo = new Date()
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)
      return supabase
        .from('orders')
        .select('created_at, total')
        .gte('created_at', thirtyDaysAgo.toISOString())
        .in('status', ['delivered', 'completed'])
    })(),
  ])

  const clientsCount = clientsRes.count ?? 0
  const sellersCount = sellersRes.count ?? 0
  const pendingSellersCount = pendingSellersRes.count ?? 0
  const storesCount = storesRes.count ?? 0
  const productsCount = productsRes.count ?? 0
  const ordersCount = ordersRes.count ?? 0
  const pendingOrdersCount = pendingOrdersRes.count ?? 0

  const deliveredOrders = deliveredRes.data ?? []

  // ============================================================
  // Récupérer les remboursements partiels sur ces commandes
  // (les remboursements TOTAUX sont déjà exclus via status='refunded')
  // ============================================================
  const deliveredIds = deliveredOrders.map((o: any) => o.id)

  const { data: partialRefunds } =
    deliveredIds.length > 0
      ? await supabase
          .from('refunds')
          .select('order_id, approved_amount, commission_refunded')
          .in('order_id', deliveredIds)
          .eq('status', 'completed')
      : { data: [] }

  const refundedByOrder: Record<
    string,
    { amount: number; commission: number }
  > = {}
  for (const r of partialRefunds ?? []) {
    const cur = refundedByOrder[r.order_id] ?? { amount: 0, commission: 0 }
    cur.amount += r.approved_amount ?? 0
    cur.commission += r.commission_refunded ?? 0
    refundedByOrder[r.order_id] = cur
  }

  // ============================================================
  // CA et commissions NETS (alignés sur le vendeur)
  // ============================================================
  const gmvBrut = deliveredOrders.reduce(
    (s, o: any) => s + (o.total ?? 0),
    0
  )
  const caNet = deliveredOrders.reduce(
    (s, o: any) => s + (o.total ?? 0) - (refundedByOrder[o.id]?.amount ?? 0),
    0
  )

  const commissionsBrutes = deliveredOrders.reduce(
    (s, o: any) => s + (o.commission_amount ?? 0),
    0
  )
  const commissionsNettes = deliveredOrders.reduce(
    (s, o: any) =>
      s +
      (o.commission_amount ?? 0) -
      (refundedByOrder[o.id]?.commission ?? 0),
    0
  )

  // Chart 30 jours
  const dailyData: Record<string, number> = {}
  for (let i = 29; i >= 0; i--) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    dailyData[d.toISOString().slice(0, 10)] = 0
  }
  for (const o of thirtyDaysRes.data ?? []) {
    const key = o.created_at.slice(0, 10)
    if (key in dailyData) dailyData[key] += o.total ?? 0
  }
  const chartData = Object.entries(dailyData)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, value]) => ({ date, value }))

  const recentOrders = recentOrdersRes.data ?? []

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 lg:px-8 space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-ink-900">Tableau de bord</h1>
        <p className="text-sm text-ink-500 mt-1">
          Vue d&apos;ensemble de la plateforme K&apos;Dolcia
        </p>
      </div>

      {/* Alertes */}
      {(pendingSellersCount > 0 || pendingOrdersCount > 0) && (
        <div className="grid gap-3 sm:grid-cols-2">
          {pendingSellersCount > 0 && (
            <Link
              href="/admin/vendeurs"
              className="flex items-center gap-3 p-4 rounded-xl border border-warning-200 bg-warning-50 hover:shadow-sm transition-all"
            >
              <AlertCircle className="h-5 w-5 text-warning-600 shrink-0" />
              <div className="flex-1">
                <p className="text-sm font-medium text-warning-700">
                  {pendingSellersCount} candidature
                  {pendingSellersCount > 1 ? 's' : ''} vendeur en attente
                </p>
              </div>
              <ArrowRight className="h-4 w-4 text-warning-600" />
            </Link>
          )}
          {pendingOrdersCount > 0 && (
            <Link
              href="/admin/commandes?status=pending_confirmation"
              className="flex items-center gap-3 p-4 rounded-xl border border-warning-200 bg-warning-50 hover:shadow-sm transition-all"
            >
              <ShoppingBag className="h-5 w-5 text-warning-600 shrink-0" />
              <div className="flex-1">
                <p className="text-sm font-medium text-warning-700">
                  {pendingOrdersCount} commande
                  {pendingOrdersCount > 1 ? 's' : ''} en attente de confirmation
                </p>
              </div>
              <ArrowRight className="h-4 w-4 text-warning-600" />
            </Link>
          )}
        </div>
      )}

      {/* KPI grid — tous cliquables */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Chiffre d'affaires"
          value={`${caNet.toLocaleString('fr-FR')} F`}
          icon={TrendingUp}
          variant="berry"
          hint={`GMV brut ${gmvBrut.toLocaleString('fr-FR')} F`}
          href="/admin/commandes"
        />
        <KpiCard
          label="Commissions gagnées"
          value={`${commissionsNettes.toLocaleString('fr-FR')} F`}
          icon={Wallet}
          variant="success"
          hint="Revenu net de la plateforme"
          href="/admin/commissions"
        />
        <KpiCard
          label="Commandes totales"
          value={ordersCount.toLocaleString('fr-FR')}
          icon={ShoppingBag}
          variant="default"
          hint={
            pendingOrdersCount > 0
              ? `${pendingOrdersCount} en attente`
              : 'Aucune en attente'
          }
          href="/admin/commandes"
        />
        <KpiCard
          label="Produits actifs"
          value={productsCount.toLocaleString('fr-FR')}
          icon={Package}
          variant="honey"
          hint={`${storesCount} boutique${storesCount > 1 ? 's' : ''} active${storesCount > 1 ? 's' : ''}`}
          href="/admin/produits"
        />
      </div>

      {/* Communauté — cliquable */}
      <div className="grid gap-4 sm:grid-cols-2">
        <KpiCard
          label="Clients inscrits"
          value={clientsCount.toLocaleString('fr-FR')}
          icon={Users}
          variant="default"
          href="/admin/clients"
        />
        <KpiCard
          label="Vendeurs actifs"
          value={sellersCount.toLocaleString('fr-FR')}
          icon={Store}
          variant="berry"
          hint={
            pendingSellersCount > 0
              ? `${pendingSellersCount} en attente`
              : undefined
          }
          href="/admin/vendeurs"
        />
      </div>

      {/* Chart */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Évolution du GMV — 30 derniers jours
          </CardTitle>
        </CardHeader>
        <CardContent>
          <SalesChart data={chartData} height={180} />
        </CardContent>
      </Card>

      {/* Dernières commandes */}
      <div>
        <SectionHeader
          title="Dernières commandes"
          action={{ label: 'Tout voir', href: '/admin/commandes' }}
        />
        {recentOrders.length === 0 ? (
          <Card>
            <CardContent className="py-8 text-center text-sm text-ink-400">
              Aucune commande pour le moment
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-2">
            {recentOrders.map((o: any) => (
              <Link
                key={o.id}
                href={`/admin/commandes/${o.id}`}
                className="flex items-center gap-3 p-3 rounded-lg border border-cream-300 bg-white hover:border-berry-300 hover:shadow-sm transition-all"
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-medium text-ink-900 text-sm">
                      {o.order_number}
                    </span>
                    <Badge
                      variant={orderStatusVariants[o.status] ?? 'default'}
                      className="text-[10px]"
                    >
                      {orderStatusLabels[o.status] ?? o.status}
                    </Badge>
                  </div>
                  <p className="text-xs text-ink-500 mt-0.5">
                    {o.stores?.name ?? 'Boutique supprimée'} ·{' '}
                    {new Date(o.created_at).toLocaleString('fr-FR', {
                      day: '2-digit',
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                </div>
                <span className="font-bold text-ink-900 text-sm tabular-nums shrink-0">
                  {o.total.toLocaleString('fr-FR')} F
                </span>
                <ArrowRight className="h-4 w-4 text-ink-400 shrink-0" />
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}