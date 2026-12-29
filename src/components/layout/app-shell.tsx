import { Suspense } from 'react'
import { createClient } from '@/lib/supabase/server'
import { Header } from './header'
import { Footer } from './footer'
import { BottomNav } from '@/components/ui/bottom-nav'
import { StickyCart } from '@/components/ui/sticky-cart'

async function AppShellChrome() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  let profile = null
  let cartCount = 0
  let cartTotal = 0

  if (user) {
    const [profileRes, cartRes] = await Promise.all([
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
    ])
    profile = profileRes.data
    const items = ((cartRes.data as any)?.cart_items ?? []) as any[]
    cartCount = items.reduce((s, i) => s + i.quantity, 0)
    cartTotal = items.reduce(
      (s, i) => s + i.quantity * (i.products?.base_price ?? 0),
      0
    )
  }

  return (
    <>
      <Header
        cartCount={cartCount}
        user={
          profile
            ? {
                firstName: profile.first_name ?? undefined,
                email: profile.email ?? undefined,
                role: profile.role,
              }
            : null
        }
      />
      <BottomNav cartCount={cartCount} isAuthenticated={!!user} />
      <StickyCart itemCount={cartCount} total={cartTotal} />
    </>
  )
}

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-cream-50">
      <Suspense fallback={<Header user={null} />}>
        <AppShellChrome />
      </Suspense>
      <main className="flex-1 pb-20 md:pb-0">{children}</main>
      <Footer />
    </div>
  )
}