import { Suspense, cache } from 'react'
import { redirect } from 'next/navigation'
import { io } from 'next/cache'
import { createClient, getCurrentUser } from '@/lib/supabase/server'
import { Sidebar, type SidebarItem } from '@/components/ui/sidebar'
import { DashTopbar } from '@/components/dashboard/dash-topbar'
import { Logo } from '@/components/layout/logo'
import { RefreshButton } from '@/components/admin/refresh-button'
import { PageLoading } from '@/components/ui/page-loading'

export const instant = false

const getAdminCounts = cache(async (userId: string) => {
  const supabase = await createClient()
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
      .eq('user_id', userId)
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

  return {
    pendingSellers,
    pendingRefunds,
    pendingPayments,
    pendingCommissions,
    attentionReviews,
    pendingStoreReports,
    suspendedClients,
    notificationCount,
  }
})

type AdminCounts = Partial<Awaited<ReturnType<typeof getAdminCounts>>>

function buildNav({
  pendingSellers,
  pendingRefunds,
  pendingPayments,
  pendingCommissions,
  attentionReviews,
  pendingStoreReports,
  suspendedClients,
}: AdminCounts): SidebarItem[] {
  return [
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
    { href: '/admin/push', label: 'Notifications push', icon: 'megaphone' },
    { href: '/admin/parametres', label: 'Paramètres', icon: 'settings' },
    { href: '/admin/apparence', label: 'Apparence', icon: 'settings' },
  ]
}

type AdminProfile = { first_name: string | null; email: string | null }

function AdminTopbar({
  profile,
  counts,
}: {
  profile: AdminProfile
  counts: AdminCounts
}) {
  return (
    <DashTopbar
      title="Administration"
      subtitle="K'Dolcia"
      notificationCount={counts.notificationCount ?? 0}
      user={{
        firstName: profile.first_name ?? undefined,
        email: profile.email ?? undefined,
      }}
      mobileNavItems={buildNav(counts)}
      mobileNavSection="Administration"
      rightSlot={<RefreshButton />}
    />
  )
}

async function AdminTopbarLive({
  userId,
  profile,
}: {
  userId: string
  profile: AdminProfile
}) {
  const counts = await getAdminCounts(userId)
  return <AdminTopbar profile={profile} counts={counts} />
}

async function AdminSidebarLive({ userId }: { userId: string }) {
  const counts = await getAdminCounts(userId)
  return <Sidebar items={buildNav(counts)} section="Administration" />
}

async function AdminGate({ children }: { children: React.ReactNode }) {
  await io()

  const user = await getCurrentUser()
  if (!user) redirect('/connexion')

  const supabase = await createClient()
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

  return (
    <div className="flex min-h-screen bg-cream-50">
      <aside className="hidden lg:flex lg:flex-col w-64 border-r border-cream-300 bg-white shrink-0">
        <div className="h-16 px-4 flex items-center border-b border-cream-300">
          <Logo size="sm" />
        </div>
        <div className="flex-1 overflow-y-auto">
          <Suspense
            fallback={<Sidebar items={buildNav({})} section="Administration" />}
          >
            <AdminSidebarLive userId={user.id} />
          </Suspense>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <Suspense fallback={<AdminTopbar profile={profile} counts={{}} />}>
          <AdminTopbarLive userId={user.id} profile={profile} />
        </Suspense>
        <main className="flex-1">{children}</main>
      </div>
    </div>
  )
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <Suspense fallback={<PageLoading />}>
      <AdminGate>{children}</AdminGate>
    </Suspense>
  )
}