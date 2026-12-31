import { Suspense } from 'react'
import { ChromeFallback, ChromeSnapshotWriter } from './chrome-snapshot'
import { io } from 'next/cache'
import { createClient, getCurrentUser } from '@/lib/supabase/server'
import { Header } from './header'
import { Footer } from './footer'
import { BottomNav } from '@/components/ui/bottom-nav'
import { StickyCart } from '@/components/ui/sticky-cart'

async function AppShellChrome() {
  await io()

  const supabase = await createClient()
  const user = await getCurrentUser()

  let profile = null
  let cartCount = 0
  let cartTotal = 0
  let notificationCount = 0

  if (user) {
    const [profileRes, cartRes, notifRes] = await Promise.all([
      supabase
        .from('user_profiles')
        .select('first_name, email, role')
        .eq('id', user.id)
        .single(),
      supabase
        .from('carts')
        .select('id, cart_items(quantity, products(base_price))')
        .eq('user_id', user.id)
        .maybeSingle(),
      supabase
        .from('notifications')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', user.id)
        .eq('is_read', false),
    ])

    profile = profileRes.data
    const items = ((cartRes.data as any)?.cart_items ?? []) as any[]
    cartCount = items.reduce((s, i) => s + i.quantity, 0)
    cartTotal = items.reduce(
      (s, i) => s + i.quantity * (i.products?.base_price ?? 0),
      0
    )
    notificationCount = notifRes.count ?? 0
  }

  const headerUser = profile
    ? {
        firstName: profile.first_name ?? undefined,
        email: profile.email ?? undefined,
        role: profile.role,
      }
    : null

  return (
    <>
      <ChromeSnapshotWriter
        snapshot={{ user: headerUser, cartCount, cartTotal, notificationCount }}
      />
      <Header
        cartCount={cartCount}
        notificationCount={notificationCount}
        user={headerUser}
      />
      <BottomNav cartCount={cartCount} isAuthenticated={!!user} />
      <StickyCart itemCount={cartCount} total={cartTotal} />
    </>
  )
}

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-cream-50 pb-20 md:pb-0">
      {/* ⚠️ pb-20 md:pb-0 est maintenant sur le conteneur EXTÉRIEUR */}
      {/* → l'espace est APRÈS le Footer (pour la BottomNav fixe), */}
      {/* → plus entre le contenu et le Footer. */}

      <Suspense fallback={<ChromeFallback />}>
        <AppShellChrome />
      </Suspense>
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  )
}