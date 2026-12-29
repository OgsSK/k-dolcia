import { redirect } from 'next/navigation'
import { io } from 'next/cache'
import {
  LayoutDashboard,
  Package,
  Store,
  Star,
  Settings,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { AppShell } from '@/components/layout/app-shell'
import { Sidebar, type SidebarItem } from '@/components/ui/sidebar'
import { DashTopbar } from '@/components/dashboard/dash-topbar'
import { Logo } from '@/components/layout/logo'

export const instant = false

export default async function VendeurLayout({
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

  const [sellerRes, profileRes] = await Promise.all([
    supabase
      .from('seller_profiles')
      .select('id, status, business_name')
      .eq('user_id', user.id)
      .maybeSingle(),
    supabase
      .from('user_profiles')
      .select('first_name, email')
      .eq('id', user.id)
      .single(),
  ])

  const seller = sellerRes.data
  const profile = profileRes.data

  // Non-approved sellers get the public chrome (for /vendeur/inscription or pending dashboard)
  if (!seller || seller.status !== 'approved') {
    return <AppShell>{children}</AppShell>
  }

  // Fetch pending orders count
  const { data: store } = await supabase
    .from('stores')
    .select('id')
    .eq('seller_id', seller.id)
    .maybeSingle()

  let pendingOrders = 0
  if (store) {
    const { count } = await supabase
      .from('orders')
      .select('id', { count: 'exact', head: true })
      .eq('store_id', store.id)
      .eq('status', 'pending_confirmation')
    pendingOrders = count ?? 0
  }

  const navItems: SidebarItem[] = [
    { href: '/vendeur', label: 'Dashboard', icon: LayoutDashboard, exact: true },
    {
      href: '/vendeur/commandes',
      label: 'Commandes',
      icon: Package,
      badge: pendingOrders,
    },
    { href: '/vendeur/produits', label: 'Produits', icon: Store },
    { href: '/vendeur/boutique', label: 'Ma boutique', icon: Store },
    { href: '/vendeur/finances', label: 'Finances', icon: Star },
    { href: '/vendeur/parametres', label: 'Paramètres', icon: Settings },
  ]

  return (
    <div className="flex min-h-screen bg-cream-50">
      <aside className="hidden lg:flex lg:flex-col w-64 border-r border-cream-300 bg-white shrink-0">
        <div className="h-16 px-4 flex items-center border-b border-cream-300">
          <Logo size="sm" />
        </div>
        <div className="flex-1 overflow-y-auto">
          <Sidebar items={navItems} section="Espace vendeur" />
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <DashTopbar
          title={seller.business_name}
          subtitle="Espace vendeur"
          user={
            profile
              ? {
                  firstName: profile.first_name ?? undefined,
                  email: profile.email ?? undefined,
                }
              : null
          }
          mobileNavItems={navItems}
          mobileNavSection="Espace vendeur"
        />
        <main className="flex-1">{children}</main>
      </div>
    </div>
  )
}