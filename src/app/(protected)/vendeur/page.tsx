// src/app/(protected)/vendeur/page.tsx

import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { io } from 'next/cache'
import {
  Package,
  ShoppingBag,
  Wallet,
  TrendingUp,
  Clock,
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Store as StoreIcon,
  Pencil,
  ExternalLink,
  Image as ImageIcon,
  FileText,
  CalendarClock,
  PlusCircle,
  EyeOff,
  Power,
  Home,
  Tag,
  MessageSquare,
  Users,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Alert } from '@/components/ui/alert'
import { KpiCard } from '@/components/seller/kpi-card'
import { SalesChart } from '@/components/seller/sales-chart'
import {
  TopProducts,
  type TopProduct,
} from '@/components/seller/top-products'
import { SectionHeader } from '@/components/ui/section-header'
import {
  getSellerCommissionBalance,
  getSellerCommissionStatus,
} from '@/lib/seller/balance'

export const metadata: Metadata = { title: 'Espace vendeur' }
export const instant = false

const statusLabels: Record<string, string> = {
  draft: 'Brouillon',
  submitted: 'En attente de validation',
  under_review: 'En cours de vérification',
  info_requested: 'Informations demandées',
  approved: 'Approuvé',
  rejected: 'Refusé',
  suspended: 'Suspendu',
  disabled: 'Désactivé',
}

const statusVariants: Record<
  string,
  'default' | 'success' | 'warning' | 'danger' | 'info'
> = {
  draft: 'default',
  submitted: 'warning',
  under_review: 'info',
  info_requested: 'warning',
  approved: 'success',
  rejected: 'danger',
  suspended: 'danger',
  disabled: 'default',
}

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
}

export default async function SellerDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ submitted?: string }>
}) {
  await io()
  const params = await searchParams

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/connexion')

  const { data: seller } = await supabase
    .from('seller_profiles')
    .select('*')
    .eq('user_id', user.id)
    .maybeSingle()

  if (!seller) redirect('/vendeur/inscription')

  const { data: store } = await supabase
    .from('stores')
    .select('*')
    .eq('seller_id', seller.id)
    .maybeSingle()

  const isApproved = seller.status === 'approved'
  const isPending =
    seller.status === 'submitted' || seller.status === 'under_review'
  const isRejected = seller.status === 'rejected'
  const isSuspended = seller.status === 'suspended'

  // ✅ Statut de commission (overdue, pending, etc.)
  const commissionStatus = isApproved
    ? await getSellerCommissionStatus(seller.id)
    : null

  // ===== Données dashboard si approuvé =====
  let caTotal = 0
  let caThisMonth = 0
  let commissionTotal = 0
  let netTotal = 0
  let pendingCount = 0
  let inProgressCount = 0
  let paidOut = 0
  let balanceDue = 0
  let trendValue: number | null = null
  let chartData: { date: string; value: number }[] = []
  let topProducts: TopProduct[] = []
  let recentOrders: any[] = []
  let deliveredCount = 0
  let productsCount = 0

  // ✅ Compteurs d'avis
  let reviewsTotal = 0
  let reviewsToReply = 0

  // ✅ NOUVEAU : compteur de livreurs actifs
  let driversCount = 0

  if (isApproved && store) {
    const now = new Date()
    const thisMonthStart = new Date(now.getFullYear(), now.getMonth(), 1)
    const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1)
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)

    const { count: prodCount } = await supabase
      .from('products')
      .select('id', { count: 'exact', head: true })
      .eq('store_id', store.id)
    productsCount = prodCount ?? 0

    // ✅ Avis : total + à répondre
    const { count: rTotal } = await supabase
      .from('reviews')
      .select('id', { count: 'exact', head: true })
      .eq('store_id', store.id)
      .eq('moderation_status', 'approved')
    reviewsTotal = rTotal ?? 0

    const { count: rToReply } = await supabase
      .from('reviews')
      .select('id', { count: 'exact', head: true })
      .eq('store_id', store.id)
      .eq('moderation_status', 'approved')
      .is('seller_reply', null)
    reviewsToReply = rToReply ?? 0

    // ✅ NOUVEAU : livreurs actifs (activés + non suspendus)
    const { count: dCount } = await supabase
      .from('drivers')
      .select('id', { count: 'exact', head: true })
      .eq('store_id', store.id)
      .eq('is_active', true)
      .eq('is_suspended', false)
    driversCount = dCount ?? 0

    const { data: deliveredOrders } = await supabase
      .from('orders')
      .select('subtotal, commission_amount, seller_net_amount, created_at')
      .eq('store_id', store.id)
      .in('status', ['delivered', 'completed'])

    const delivered = deliveredOrders ?? []
    deliveredCount = delivered.length

    caTotal = delivered.reduce((s, o) => s + (o.subtotal ?? 0), 0)

    const thisMonth = delivered.filter(
      (o) => new Date(o.created_at) >= thisMonthStart
    )
    const lastMonth = delivered.filter((o) => {
      const d = new Date(o.created_at)
      return d >= lastMonthStart && d < thisMonthStart
    })
    caThisMonth = thisMonth.reduce((s, o) => s + (o.subtotal ?? 0), 0)
    const caLastMonth = lastMonth.reduce((s, o) => s + (o.subtotal ?? 0), 0)
    if (caLastMonth > 0) {
      trendValue = Math.round(((caThisMonth - caLastMonth) / caLastMonth) * 100)
    }

    const { count: pCount } = await supabase
      .from('orders')
      .select('id', { count: 'exact', head: true })
      .eq('store_id', store.id)
      .eq('status', 'pending_confirmation')
    pendingCount = pCount ?? 0

    const { count: ipCount } = await supabase
      .from('orders')
      .select('id', { count: 'exact', head: true })
      .eq('store_id', store.id)
      .in('status', [
        'accepted',
        'preparing',
        'ready_for_pickup',
        'awaiting_delivery',
        'in_delivery',
      ])
    inProgressCount = ipCount ?? 0

    // ✅ Commission due à la plateforme
    const bal = await getSellerCommissionBalance(seller.id)
    balanceDue = bal.balance_due
    paidOut = bal.commission_paid
    commissionTotal = bal.commission_due
    netTotal = caTotal - bal.commission_net

    // Chart 30 jours
    const { data: recent30 } = await supabase
      .from('orders')
      .select('created_at, subtotal')
      .eq('store_id', store.id)
      .in('status', ['delivered', 'completed'])
      .gte('created_at', thirtyDaysAgo.toISOString())

    const dailyData: Record<string, number> = {}
    for (let i = 29; i >= 0; i--) {
      const d = new Date()
      d.setDate(d.getDate() - i)
      dailyData[d.toISOString().slice(0, 10)] = 0
    }
    for (const o of recent30 ?? []) {
      const key = o.created_at.slice(0, 10)
      if (key in dailyData) dailyData[key] += o.subtotal ?? 0
    }
    chartData = Object.entries(dailyData)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, value]) => ({ date, value }))

    // Top produits
    const { data: items } = await supabase
      .from('order_items')
      .select(
        `
        product_id, product_name, product_image_url, quantity, line_total,
        orders!inner(store_id, status)
      `
      )
      .eq('orders.store_id', store.id)
      .in('orders.status', ['delivered', 'completed'])

    const byProduct = new Map<string, TopProduct>()
    for (const it of items ?? []) {
      if (!it.product_id) continue
      const existing = byProduct.get(it.product_id)
      if (existing) {
        existing.quantity_sold += it.quantity
        existing.revenue += it.line_total
      } else {
        byProduct.set(it.product_id, {
          product_id: it.product_id,
          product_name: it.product_name,
          product_image_url: it.product_image_url,
          quantity_sold: it.quantity,
          revenue: it.line_total,
        })
      }
    }
    topProducts = [...byProduct.values()]
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5)

    const { data: recent } = await supabase
      .from('orders')
      .select('id, order_number, status, total, created_at')
      .eq('store_id', store.id)
      .order('created_at', { ascending: false })
      .limit(5)
    recentOrders = recent ?? []
  }

  // ===== Checklist de configuration boutique =====
  const setupItems = store
    ? [
        {
          key: 'logo',
          label: 'Ajouter un logo',
          done: Boolean(store.logo_url),
          href: '/vendeur/boutique',
          icon: ImageIcon,
        },
        {
          key: 'cover',
          label: 'Ajouter une bannière',
          done: Boolean(store.cover_url),
          href: '/vendeur/boutique',
          icon: ImageIcon,
        },
        {
          key: 'description',
          label: 'Rédiger une description',
          done: Boolean(store.description && store.description.length >= 20),
          href: '/vendeur/boutique',
          icon: FileText,
        },
        {
          key: 'hours',
          label: 'Définir vos horaires',
          done: Boolean(
            store.business_hours &&
              typeof store.business_hours === 'object' &&
              Object.keys(store.business_hours).length > 0
          ),
          href: '/vendeur/boutique',
          icon: CalendarClock,
        },
        {
          key: 'products',
          label: 'Publier un premier produit',
          done: productsCount > 0,
          href: '/vendeur/produits/nouveau',
          icon: PlusCircle,
        },
      ]
    : []

  const setupDone = setupItems.filter((i) => i.done).length
  const setupTotal = setupItems.length
  const showChecklist = isApproved && store && setupDone < setupTotal

  const storeInitial = (store?.name || seller.business_name || '?')
    .charAt(0)
    .toUpperCase()

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 lg:px-8 space-y-8">
      {params.submitted && (
        <Alert variant="success">
          Votre candidature a bien été envoyée. Notre équipe l&apos;examine sous
          48h ouvrées.
        </Alert>
      )}

      {/* ===== En-tête ===== */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-4">
          {isApproved && store ? (
            <div className="h-14 w-14 shrink-0 rounded-2xl border border-cream-300 bg-berry-600 text-white shadow-sm flex items-center justify-center overflow-hidden">
              {store.logo_url ? (
                <img
                  src={store.logo_url}
                  alt={store.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className="font-serif text-2xl font-bold">
                  {storeInitial}
                </span>
              )}
            </div>
          ) : (
            <div className="h-14 w-14 shrink-0 rounded-2xl bg-berry-50 text-berry-700 flex items-center justify-center">
              <StoreIcon className="h-6 w-6" />
            </div>
          )}

          <div>
            <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-ink-900 tracking-tight">
              Bonjour, {store?.name || seller.business_name}
            </h1>
            <p className="text-sm text-ink-500 mt-0.5">
              {isApproved
                ? "Voici l'activité de votre boutique"
                : 'Statut de votre candidature vendeur'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-md border border-cream-300 bg-white px-3.5 py-2 text-sm font-medium text-ink-700 hover:border-berry-300 hover:text-berry-600 transition-colors"
          >
            <Home className="h-3.5 w-3.5" />
            Accueil
          </Link>

          {isApproved && store && (
            <>
              <Link
                href={`/boutiques/${store.slug}`}
                target="_blank"
                className="inline-flex items-center gap-1.5 rounded-md border border-cream-300 bg-white px-3.5 py-2 text-sm font-medium text-ink-700 hover:border-berry-300 hover:text-berry-600 transition-colors"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Voir ma boutique
              </Link>
              <Link
                href="/vendeur/boutique"
                className="inline-flex items-center gap-1.5 rounded-md bg-berry-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-berry-700 transition-colors shadow-sm"
              >
                <Pencil className="h-3.5 w-3.5" />
                Modifier ma boutique
              </Link>
            </>
          )}
        </div>
      </div>

      {/* ===== Statut boutique (approuvé) ===== */}
      {isApproved && store && (
        <div className="flex flex-wrap items-center gap-2">
          <Badge
            variant={store.is_open ? 'success' : 'danger'}
            className="gap-1.5"
          >
            <Power className="h-3 w-3" />
            {store.is_open
              ? 'Ouverte · prend des commandes'
              : 'Fermée · ne prend pas de commandes'}
          </Badge>
          <Badge
            variant={store.is_active ? 'info' : 'default'}
            className="gap-1.5"
          >
            <EyeOff className="h-3 w-3" />
            {store.is_active
              ? 'Visible sur la plateforme'
              : 'Masquée aux clients'}
          </Badge>
        </div>
      )}

      {/* ===== Alerte fermeture / masquée ===== */}
      {isApproved && store && !store.is_open && (
        <Alert variant="warning">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-start gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <div>
                <p className="font-medium">
                  Votre boutique est actuellement fermée
                </p>
                <p className="text-sm mt-0.5">
                  {store.status_note ||
                    'Les clients ne peuvent pas passer de commande tant qu’elle reste fermée.'}
                </p>
              </div>
            </div>
            <Button asChild size="sm" variant="honey">
              <Link href="/vendeur/boutique">
                Ouvrir la boutique <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </div>
        </Alert>
      )}

      {isApproved && store && !store.is_active && (
        <Alert variant="warning">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-start gap-2">
              <EyeOff className="h-4 w-4 shrink-0 mt-0.5" />
              <div>
                <p className="font-medium">
                  Votre boutique est masquée sur la plateforme
                </p>
                <p className="text-sm mt-0.5">
                  Vos produits n’apparaissent pas dans le catalogue public.
                </p>
              </div>
            </div>
            <Button asChild size="sm" variant="honey">
              <Link href="/vendeur/boutique">
                Rendre visible <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </div>
        </Alert>
      )}

      {/* ===== Statut non approuvé ===== */}
      {!isApproved && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Statut de votre compte</CardTitle>
                <CardDescription>
                  {isPending && "Votre dossier est en cours d'examen"}
                  {isRejected && 'Votre dossier a été refusé'}
                  {isSuspended &&
                    'Votre boutique est temporairement suspendue'}
                  {seller.status === 'draft' &&
                    'Votre dossier est en brouillon'}
                </CardDescription>
              </div>
              <Badge variant={statusVariants[seller.status] ?? 'default'}>
                {statusLabels[seller.status] ?? seller.status}
              </Badge>
            </div>
          </CardHeader>
          {isRejected && seller.rejected_reason && (
            <CardContent>
              <Alert variant="danger">
                <strong>Motif du refus :</strong> {seller.rejected_reason}
              </Alert>
            </CardContent>
          )}
          {isSuspended && seller.suspension_reason && (
            <CardContent>
              <Alert variant="danger">
                <strong>Motif de la suspension :</strong>{' '}
                {seller.suspension_reason}
              </Alert>
            </CardContent>
          )}
          {isPending && (
            <CardContent>
              <div className="flex flex-col items-center py-6 text-center space-y-2">
                <Clock className="h-10 w-10 text-warning-500" />
                <p className="font-medium text-ink-900">
                  Candidature en cours d&apos;examen
                </p>
                <p className="text-sm text-ink-500 max-w-md">
                  Notre équipe vérifie vos informations. Vous recevrez une
                  notification dès la décision.
                </p>
              </div>
            </CardContent>
          )}
        </Card>
      )}

      {/* ===== Checklist de configuration ===== */}
      {showChecklist && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-4 flex-wrap">
              <div>
                <CardTitle className="text-base">
                  Complétez votre vitrine ({setupDone}/{setupTotal})
                </CardTitle>
                <CardDescription>
                  Quelques étapes pour maximiser vos chances de recevoir des
                  commandes.
                </CardDescription>
              </div>
              <div className="w-32 h-1.5 rounded-full bg-cream-200 overflow-hidden">
                <div
                  className="h-full bg-berry-600 transition-all"
                  style={{
                    width: `${
                      setupTotal > 0 ? (setupDone / setupTotal) * 100 : 0
                    }%`,
                  }}
                />
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid gap-2 sm:grid-cols-2">
              {setupItems.map((item) => {
                const Icon = item.icon
                return (
                  <Link
                    key={item.key}
                    href={item.href}
                    className={`flex items-center gap-3 rounded-lg border px-3 py-2.5 text-sm transition-colors ${
                      item.done
                        ? 'border-cream-200 bg-cream-50 text-ink-400'
                        : 'border-cream-300 bg-white text-ink-800 hover:border-berry-300 hover:bg-cream-50'
                    }`}
                  >
                    {item.done ? (
                      <CheckCircle2 className="h-4 w-4 text-success-600 shrink-0" />
                    ) : (
                      <Icon className="h-4 w-4 text-berry-600 shrink-0" />
                    )}
                    <span
                      className={
                        item.done
                          ? 'line-through text-ink-400'
                          : 'font-medium'
                      }
                    >
                      {item.label}
                    </span>
                    {!item.done && (
                      <ArrowRight className="h-3.5 w-3.5 ml-auto text-ink-400" />
                    )}
                  </Link>
                )
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* ===== Alerte commission en retard ===== */}
      {isApproved && commissionStatus?.is_overdue && (
        <Alert variant="danger">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-start gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <div>
                <p className="font-medium">
                  Commission en retard de {commissionStatus.days_overdue} jour
                  {commissionStatus.days_overdue > 1 ? 's' : ''}
                </p>
                <p className="text-sm mt-0.5">
                  {commissionStatus.balance_due.toLocaleString('fr-FR')} FCFA à
                  régler. Sans paiement, votre boutique pourra être suspendue.
                </p>
              </div>
            </div>
            <Button asChild size="sm" variant="honey">
              <Link href="/vendeur/finances">
                Régler <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </div>
        </Alert>
      )}

      {/* ===== Alerte nouvelles commandes ===== */}
      {isApproved && pendingCount > 0 && (
        <Alert variant="warning">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4" />
              <span className="font-medium">
                {pendingCount} nouvelle{pendingCount > 1 ? 's' : ''} commande
                {pendingCount > 1 ? 's' : ''} en attente de confirmation
              </span>
            </div>
            <Button asChild size="sm" variant="honey">
              <Link href="/vendeur/commandes?tab=pending">
                Voir <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </div>
        </Alert>
      )}

      {/* ===== Alerte avis en attente de réponse ===== */}
      {isApproved && reviewsToReply > 0 && (
        <Alert variant="warning">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2">
              <MessageSquare className="h-4 w-4" />
              <span className="font-medium">
                {reviewsToReply} avis client{reviewsToReply > 1 ? 's' : ''} en
                attente de réponse
              </span>
            </div>
            <Button asChild size="sm" variant="honey">
              <Link href="/vendeur/avis">
                Répondre <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </div>
        </Alert>
      )}

      {/* ===== KPI + Chart + Top produits ===== */}
      {isApproved && store && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <KpiCard
              label="CA brut total"
              value={`${caTotal.toLocaleString('fr-FR')} F`}
              icon={TrendingUp}
              variant="berry"
              trend={
                trendValue !== null
                  ? { value: trendValue, label: 'vs mois dernier' }
                  : undefined
              }
              hint={`${caThisMonth.toLocaleString('fr-FR')} F ce mois`}
            />
            <KpiCard
              label="CA net (après commission)"
              value={`${netTotal.toLocaleString('fr-FR')} F`}
              icon={Wallet}
              variant="success"
              hint={`Sur ${caTotal.toLocaleString('fr-FR')} F de ventes`}
            />
            <KpiCard
              label="Commandes terminées"
              value={deliveredCount.toLocaleString('fr-FR')}
              icon={CheckCircle2}
              variant="default"
              hint={
                inProgressCount > 0
                  ? `${inProgressCount} en cours`
                  : 'Aucune en cours'
              }
            />
            <KpiCard
              label="Commission à régler"
              value={`${balanceDue.toLocaleString('fr-FR')} F`}
              icon={ShoppingBag}
              variant={balanceDue > 0 ? 'honey' : 'default'}
              hint={
                paidOut > 0
                  ? `${paidOut.toLocaleString('fr-FR')} F déjà réglé`
                  : balanceDue > 0
                  ? 'Aucun règlement effectué'
                  : 'À jour'
              }
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-5">
            <Card className="lg:col-span-3">
              <CardHeader>
                <CardTitle className="text-base">
                  Évolution des ventes
                </CardTitle>
                <CardDescription>30 derniers jours</CardDescription>
              </CardHeader>
              <CardContent>
                <SalesChart data={chartData} />
              </CardContent>
            </Card>

            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="text-base">Top produits</CardTitle>
                <CardDescription>Par chiffre d&apos;affaires</CardDescription>
              </CardHeader>
              <CardContent>
                <TopProducts products={topProducts} />
              </CardContent>
            </Card>
          </div>

          {/* ===== Actions rapides ===== */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Link
              href="/vendeur/commandes"
              className="group flex items-center gap-3 p-4 rounded-xl border border-cream-300 bg-white hover:border-berry-300 hover:shadow-sm transition-all"
            >
              <div className="h-11 w-11 rounded-lg bg-berry-50 flex items-center justify-center shrink-0">
                <ShoppingBag className="h-5 w-5 text-berry-600" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-ink-900">Commandes</p>
                <p className="text-xs text-ink-500">
                  {pendingCount > 0
                    ? `${pendingCount} en attente`
                    : 'Aucune en attente'}
                </p>
              </div>
              <ArrowRight className="h-4 w-4 text-ink-400 group-hover:text-ink-700" />
            </Link>

            <Link
              href="/vendeur/produits"
              className="group flex items-center gap-3 p-4 rounded-xl border border-cream-300 bg-white hover:border-berry-300 hover:shadow-sm transition-all"
            >
              <div className="h-11 w-11 rounded-lg bg-berry-50 flex items-center justify-center shrink-0">
                <Package className="h-5 w-5 text-berry-600" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-ink-900">Mes produits</p>
                <p className="text-xs text-ink-500">
                  {productsCount} produit{productsCount > 1 ? 's' : ''} au
                  catalogue
                </p>
              </div>
              <ArrowRight className="h-4 w-4 text-ink-400 group-hover:text-ink-700" />
            </Link>

            <Link
              href="/vendeur/boutique"
              className="group flex items-center gap-3 p-4 rounded-xl border border-cream-300 bg-white hover:border-berry-300 hover:shadow-sm transition-all"
            >
              <div className="h-11 w-11 rounded-lg bg-berry-50 flex items-center justify-center shrink-0">
                <StoreIcon className="h-5 w-5 text-berry-600" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-ink-900">Ma boutique</p>
                <p className="text-xs text-ink-500">
                  Vitrine, horaires, ouverture
                </p>
              </div>
              <ArrowRight className="h-4 w-4 text-ink-400 group-hover:text-ink-700" />
            </Link>

            <Link
              href="/vendeur/promotions"
              className="group flex items-center gap-3 p-4 rounded-xl border border-cream-300 bg-white hover:border-berry-300 hover:shadow-sm transition-all"
            >
              <div className="h-11 w-11 rounded-lg bg-berry-50 flex items-center justify-center shrink-0">
                <Tag className="h-5 w-5 text-berry-600" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-ink-900">Promotions</p>
                <p className="text-xs text-ink-500">Codes promo, offres</p>
              </div>
              <ArrowRight className="h-4 w-4 text-ink-400 group-hover:text-ink-700" />
            </Link>

            <Link
              href="/vendeur/finances"
              className="group flex items-center gap-3 p-4 rounded-xl border border-cream-300 bg-white hover:border-berry-300 hover:shadow-sm transition-all"
            >
              <div className="h-11 w-11 rounded-lg bg-berry-50 flex items-center justify-center shrink-0">
                <Wallet className="h-5 w-5 text-berry-600" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-ink-900">Finances</p>
                <p className="text-xs text-ink-500">
                  {balanceDue > 0
                    ? `${balanceDue.toLocaleString('fr-FR')} F à régler`
                    : 'À jour'}
                </p>
              </div>
              <ArrowRight className="h-4 w-4 text-ink-400 group-hover:text-ink-700" />
            </Link>

            <Link
              href="/vendeur/avis"
              className="group flex items-center gap-3 p-4 rounded-xl border border-cream-300 bg-white hover:border-berry-300 hover:shadow-sm transition-all"
            >
              <div className="h-11 w-11 rounded-lg bg-berry-50 flex items-center justify-center shrink-0">
                <MessageSquare className="h-5 w-5 text-berry-600" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-ink-900">Avis clients</p>
                <p className="text-xs text-ink-500">
                  {reviewsToReply > 0
                    ? `${reviewsToReply} à répondre`
                    : reviewsTotal > 0
                    ? `${reviewsTotal} avis`
                    : 'Aucun avis pour le moment'}
                </p>
              </div>
              <ArrowRight className="h-4 w-4 text-ink-400 group-hover:text-ink-700" />
            </Link>

            {/* ✅ NOUVEAU : Mes livreurs */}
            <Link
              href="/vendeur/livreurs"
              className="group flex items-center gap-3 p-4 rounded-xl border border-cream-300 bg-white hover:border-berry-300 hover:shadow-sm transition-all"
            >
              <div className="h-11 w-11 rounded-lg bg-berry-50 flex items-center justify-center shrink-0">
                <Users className="h-5 w-5 text-berry-600" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-ink-900">Mes livreurs</p>
                <p className="text-xs text-ink-500">
                  {driversCount > 0
                    ? `${driversCount} livreur${
                        driversCount > 1 ? 's' : ''
                      } actif${driversCount > 1 ? 's' : ''}`
                    : 'Aucun livreur — inviter'}
                </p>
              </div>
              <ArrowRight className="h-4 w-4 text-ink-400 group-hover:text-ink-700" />
            </Link>
          </div>

          {/* ===== Dernières commandes ===== */}
          {recentOrders.length > 0 && (
            <div>
              <SectionHeader
                title="Dernières commandes"
                action={{ label: 'Tout voir', href: '/vendeur/commandes' }}
              />
              <div className="space-y-2">
                {recentOrders.map((order) => (
                  <Link
                    key={order.id}
                    href={`/vendeur/commandes/${order.id}`}
                    className="flex items-center gap-3 p-3 rounded-lg border border-cream-300 bg-white hover:border-berry-300 hover:shadow-sm transition-all"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-ink-900 text-sm">
                          {order.order_number}
                        </span>
                        <Badge
                          variant={
                            orderStatusVariants[order.status] ?? 'default'
                          }
                          className="text-[10px]"
                        >
                          {orderStatusLabels[order.status] ?? order.status}
                        </Badge>
                      </div>
                      <p className="text-xs text-ink-500 mt-0.5">
                        {new Date(order.created_at).toLocaleString('fr-FR', {
                          day: '2-digit',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    </div>
                    <span className="font-bold text-ink-900 text-sm tabular-nums shrink-0">
                      {order.total.toLocaleString('fr-FR')} F
                    </span>
                    <ArrowRight className="h-4 w-4 text-ink-400 shrink-0" />
                  </Link>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}