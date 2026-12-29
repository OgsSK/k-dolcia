import { redirect } from 'next/navigation'
import { io } from 'next/cache'
import {
  LayoutDashboard,
  Users,
  ShoppingBag,
  Package,
  Star,
  Tag,
  Settings,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { Sidebar, type SidebarItem } from '@/components/ui/sidebar'
import { DashTopbar } from '@/components/dashboard/dash-topbar'
import { Logo } from '@/components/layout/logo'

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

  const { count: pendingSellers } = await supabase
    .from('seller_profiles')
    .select('id', { count: 'exact', head: true })
    .in('status', ['submitted', 'under_review'])

  const navItems: SidebarItem[] = [
    { href: '/admin', label: 'Dashboard', icon: LayoutDashboard, exact: true },
    {
      href: '/admin/vendeurs',
      label: 'Vendeurs',
      icon: Users,
      badge: pendingSellers ?? 0,
    },
    { href: '/admin/commandes', label: 'Commandes', icon: ShoppingBag },
    { href: '/admin/produits', label: 'Produits', icon: Package },
    { href: '/admin/avis', label: 'Avis', icon: Star },
    { href: '/admin/categories', label: 'Catégories', icon: Tag },
    { href: '/admin/parametres', label: 'Paramètres', icon: Settings },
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
        />
        <main className="flex-1">{children}</main>
      </div>
    </div>
  )
}