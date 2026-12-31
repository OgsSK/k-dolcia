'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Home, Search, ShoppingBag, User } from 'lucide-react'
import { cn } from '@/lib/utils'

interface BottomNavProps {
  cartCount?: number
  isAuthenticated?: boolean
}

const NAV = [
  { href: '/', label: 'Accueil', icon: Home, exact: true },
  { href: '/recherche', label: 'Explorer', icon: Search, exact: false },
  {
    href: '/panier',
    label: 'Panier',
    icon: ShoppingBag,
    exact: false,
    badge: true,
  },
  { href: '/compte', label: 'Compte', icon: User, exact: false, auth: true },
]

export function BottomNav({
  cartCount = 0,
  isAuthenticated = false,
}: BottomNavProps) {
  const pathname = usePathname()

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-40 border-t border-cream-300 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/80 md:hidden pb-[env(safe-area-inset-bottom)]"
      aria-label="Navigation principale"
    >
      <ul className="grid grid-cols-4">
        {NAV.map((item) => {
          const active = item.exact
            ? pathname === item.href
            : pathname.startsWith(item.href)

          const href =
            item.auth && !isAuthenticated
              ? `/connexion?redirect=${item.href}`
              : item.href

          const Icon = item.icon

          return (
            <li key={item.href}>
              <Link
                href={href}
                className={cn(
                  'relative flex flex-col items-center justify-center gap-0.5 py-2.5 text-[11px] font-medium transition-colors',
                  active
                    ? 'text-berry-600'
                    : 'text-ink-500 hover:text-ink-700'
                )}
              >
                <span className="relative">
                  <Icon
                    className={cn('h-5 w-5', active && 'stroke-[2.25]')}
                  />
                  {item.badge && cartCount > 0 && (
                    <span className="absolute -top-1.5 -right-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-berry-600 px-1 text-[9px] font-bold text-white">
                      {cartCount > 9 ? '9+' : cartCount}
                    </span>
                  )}
                </span>
                <span>{item.label}</span>
                {active && (
                  <span className="absolute top-0 left-1/2 -translate-x-1/2 h-0.5 w-8 rounded-full bg-berry-600" />
                )}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}