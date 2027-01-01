// src/app/(protected)/vendeur/layout.tsx

import { Suspense } from 'react'
import { io } from 'next/cache'
import { getCurrentUser } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { SuspensionBanner } from '@/components/vendeur/suspension-banner'
import { NewOrderAlarm } from '@/components/seller/new-order-alarm'
import { SellerBottomNav } from '@/components/seller/seller-bottom-nav'
import { Sidebar, type SidebarItem } from '@/components/ui/sidebar'
import { DashTopbar } from '@/components/dashboard/dash-topbar'
import { Logo } from '@/components/layout/logo'
import { ProtectedFallback } from '@/components/layout/protected-fallback'

const NAV: SidebarItem[] = [
  { href: '/vendeur', label: 'Tableau de bord', icon: 'dashboard', exact: true },
  { href: '/vendeur/commandes', label: 'Commandes', icon: 'shopping-bag' },
  { href: '/vendeur/produits', label: 'Produits', icon: 'package' },
  { href: '/vendeur/promotions', label: 'Promotions', icon: 'tag' },
  { href: '/vendeur/avis', label: 'Avis clients', icon: 'star' },
  { href: '/vendeur/livreurs', label: 'Livreurs', icon: 'users' },
  { href: '/vendeur/finances', label: 'Finances', icon: 'wallet' },
  { href: '/vendeur/boutique', label: 'Ma boutique', icon: 'store' },
]

function Plain({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SuspensionBanner />
      {children}
    </>
  )
}

// Cadre de l'espace vendeur
async function SellerShell({ children }: { children: React.ReactNode }) {
  await io()
  const user = await getCurrentUser()
  if (!user) return <Plain>{children}</Plain>

  const admin = createAdminClient()
  // ✅ Ajout deleted_at
  const { data: seller } = await admin
    .from('seller_profiles')
    .select('id, status, business_name, deleted_at')
    .eq('user_id', user.id)
    .maybeSingle()

  // ✅ Pas de sidebar si non-approuvé OU downgradé
  if (!seller || seller.status !== 'approved' || seller.deleted_at) {
    return <Plain>{children}</Plain>
  }

  const [{ count: unread }, { data: stores }] = await Promise.all([
    admin
      .from('notifications')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .eq('is_read', false),
    admin.from('stores').select('id').eq('seller_id', seller.id),
  ])
  const storeIds = (stores ?? []).map((s) => s.id)
  const { count: pending } = storeIds.length
    ? await admin
        .from('orders')
        .select('id', { count: 'exact', head: true })
        .in('store_id', storeIds)
        .eq('status', 'pending_confirmation')
    : { count: 0 }

  const nav = NAV.map((i) =>
    i.href === '/vendeur/commandes' && pending
      ? { ...i, badge: pending }
      : i
  )

  return (
    <div className="flex min-h-screen bg-cream-50">
      <aside className="print-hide hidden lg:flex lg:flex-col w-64 border-r border-cream-300 bg-white shrink-0">
        <div className="h-16 px-4 flex items-center border-b border-cream-300">
          <Logo size="sm" />
        </div>
        <div className="flex-1 overflow-y-auto">
          <Sidebar items={nav} section="Espace vendeur" />
        </div>
      </aside>
      <div className="flex-1 flex flex-col min-w-0">
        <div className="print-hide">
          <DashTopbar
            title={seller.business_name ?? 'Espace vendeur'}
            subtitle="Espace vendeur"
            notificationCount={unread ?? 0}
            user={{
              firstName: seller.business_name ?? undefined,
              email: user.email ?? undefined,
            }}
            mobileNavItems={nav}
            mobileNavSection="Espace vendeur"
            rightSlot={<NewOrderAlarm />}
          />
        </div>
        <SuspensionBanner />
        <main className="flex-1 pb-24 lg:pb-0">{children}</main>
      </div>
      <SellerBottomNav pendingCount={pending ?? 0} />
    </div>
  )
}

export default function VendeurLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <Suspense fallback={<ProtectedFallback />}>
      <SellerShell>{children}</SellerShell>
    </Suspense>
  )
}