import { redirect } from 'next/navigation'
import { io } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { Sidebar, type SidebarItem } from '@/components/ui/sidebar'
import { DashTopbar } from '@/components/dashboard/dash-topbar'
import { Logo } from '@/components/layout/logo'
import { RefreshButton } from '@/components/admin/refresh-button'

export const instant = false

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  await io()

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/connexion')

  const { data: profile } = await supabase
    .from('user_profiles')
    .select('first_name, email, role')
    .eq('id', user.id)
    .single()

  if (
    !profile ||
    (profile.role !== 'admin' && profile.role !== 'super_admin')
  ) {
    redirect('/')
  }

  const [
    pendingSellersRes,
    pendingRefundsRes,
    pendingPaymentsRes,
    pendingCommissionsRes,
    attentionReviewsRes,
    pendingStoreReportsRes,
    suspendedClientsRes,
    notificationCountRes,
  ] = await Promise.all([
    supabase
      .from('seller_profiles')
      .select('id', { count: 'exact', head: true })
      .in('status', ['submitted', 'under_review']),
    supabase
      .from('refunds')
      .select('id', { count: 'exact', head: true })
      .in('status', [
        'escalated',
        'pending',
        'info_requested',
        'info_provided',
      ]),
    supabase
      .from('orders')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'awaiting_payment')
      .not('payment_reference', 'is', null),
    supabase
      .from('commission_payments')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'pending'),
    supabase
      .from('reviews')
      .select('id', { count: 'exact', head: true })
      .gt('flagged_count', 0)
      .in('moderation_status', ['approved', 'pending']),
    supabase
      .from('store_reports')
      .select('id', { count: 'exact', head: true })
      .in('status', ['pending', 'reviewed']),
    // clients actuellement suspendus
    supabase
      .from('user_profiles')
      .select('id', { count: 'exact', head: true })
      .eq('role', 'client')
      .not('suspended_at', 'is', null),
    supabase
      .from('notifications')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .eq('is_read', false),
  ])

  const pendingSellers = pendingSellersRes.count ?? 0
  const pendingRefunds = pendingRefundsRes.count ?? 0
  const pendingPayments = pendingPaymentsRes.count ?? 0
  const pendingCommissions = pendingCommissionsRes.count ?? 0
  const attentionReviews = attentionReviewsRes.count ?? 0
  const pendingStoreReports = pendingStoreReportsRes.count ?? 0
  const suspendedClients = suspendedClientsRes.count ?? 0
  const notificationCount = notificationCountRes.count ?? 0

  const navItems: SidebarItem[] = [
    { href: '/admin', label: 'Dashboard', icon: 'dashboard', exact: true },
    {
      href: '/admin/vendeurs',
      label: 'Vendeurs',
      icon: 'users',
      badge: pendingSellers,
    },
    {
      href: '/admin/clients',
      label: 'Clients',
      icon: 'users',
      badge: suspendedClients,
    },
    {
      href: '/admin/commissions',
      label: 'Commissions',
      icon: 'wallet',
      badge: pendingCommissions,
    },
    { href: '/admin/commandes', label: 'Commandes', icon: 'shopping-bag' },
    {
      href: '/admin/paiements',
      label: 'Paiements',
      icon: 'credit-card',
      badge: pendingPayments,
    },
    {
      href: '/admin/remboursements',
      label: 'Remboursements',
      icon: 'refund',
      badge: pendingRefunds,
    },
    {
      href: '/admin/promotions',
      label: 'Promotions',
      icon: 'tag',
    },
    { href: '/admin/produits', label: 'Produits', icon: 'package' },
    {
      href: '/admin/avis',
      label: 'Avis',
      icon: 'star',
      badge: attentionReviews,
    },
    {
      href: '/admin/signalements',
      label: 'Signalements',
      icon: 'flag',
      badge: pendingStoreReports,
    },
    { href: '/admin/categories', label: 'Catégories', icon: 'tag' },
    { href: '/admin/parametres', label: 'Paramètres', icon: 'settings' },
  ]

  return (
    <div className="flex min-h-screen bg-cream-50">
      <aside className="hidden lg:flex lg:flex-col w-64 border-r border-cream-300 bg-white shrink-0">
        <div className="h-16 px-4 flex items-center border-b border-cream-300">
          <Logo size="sm" />
        </div>
        <div className="flex-1 overflow-y-auto">
          <Sidebar items={navItems} section="Administration" />
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <DashTopbar
          title="Administration"
          subtitle="K'Dolcia"
          notificationCount={notificationCount}
          user={
            profile
              ? {
                  firstName: profile.first_name ?? undefined,
                  email: profile.email ?? undefined,
                }
              : null
          }
          mobileNavItems={navItems}
          mobileNavSection="Administration"
          rightSlot={<RefreshButton />}
        />
        <main className="flex-1">{children}</main>
      </div>
    </div>
  )
}