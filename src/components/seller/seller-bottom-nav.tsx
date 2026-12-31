'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { LayoutDashboard, Package, ShoppingBag, Store, Wallet } from 'lucide-react'
import { cn } from '@/lib/utils'

const NAV = [
  { href: '/vendeur', label: 'Tableau', icon: LayoutDashboard, exact: true },
  { href: '/vendeur/commandes', label: 'Commandes', icon: ShoppingBag, badge: true },
  { href: '/vendeur/produits', label: 'Produits', icon: Package },
  { href: '/vendeur/finances', label: 'Finances', icon: Wallet },
  { href: '/vendeur/boutique', label: 'Boutique', icon: Store },
]

// Onglets du bas de l'espace vendeur (même style que la navigation client)
export function SellerBottomNav({ pendingCount = 0 }: { pendingCount?: number }) {
  const pathname = usePathname()
  return (
    <nav
      className="print-hide fixed bottom-0 left-0 right-0 z-40 border-t border-cream-300 bg-white lg:hidden pb-[env(safe-area-inset-bottom)]"
      aria-label="Navigation vendeur"
      data-testid="seller-bottom-nav"
    >
      <ul className="grid grid-cols-5">
        {NAV.map((item) => {
          const active = item.exact ? pathname === item.href : pathname.startsWith(item.href)
          const Icon = item.icon
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                data-testid={`seller-nav-${item.label.toLowerCase()}`}
                className={cn(
                  'relative flex flex-col items-center justify-center gap-0.5 py-2.5 text-[11px] font-medium transition-colors',
                  active ? 'text-berry-600' : 'text-ink-500 hover:text-ink-700'
                )}
              >
                <span className="relative">
                  <Icon className={cn('h-5 w-5', active && 'stroke-[2.25]')} />
                  {item.badge && pendingCount > 0 && (
                    <span className="absolute -top-1.5 -right-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-berry-600 px-1 text-[9px] font-bold text-white">
                      {pendingCount > 9 ? '9+' : pendingCount}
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
