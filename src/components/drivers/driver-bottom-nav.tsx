'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Bike, UserRound } from 'lucide-react'
import { cn } from '@/lib/utils'

const NAV = [
  { href: '/livreur', label: 'Livraisons', icon: Bike, match: (p: string) => p === '/livreur' || p.startsWith('/livreur/commandes') },
  { href: '/livreur/compte', label: 'Mon compte', icon: UserRound, match: (p: string) => p.startsWith('/livreur/compte') },
]

// Onglets du bas de l'espace livreur (même style que le reste de l'app)
export function DriverBottomNav() {
  const pathname = usePathname() ?? ''
  if (pathname.startsWith('/livreur/activation')) return null
  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-40 border-t border-cream-300 bg-white md:hidden pb-[env(safe-area-inset-bottom)]"
      aria-label="Navigation livreur"
      data-testid="driver-bottom-nav"
    >
      <ul className="grid grid-cols-2">
        {NAV.map((item) => {
          const active = item.match(pathname)
          const Icon = item.icon
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                data-testid={`driver-nav-${item.href.split('/').pop()}`}
                className={cn(
                  'relative flex flex-col items-center justify-center gap-0.5 py-2.5 text-[11px] font-medium transition-colors',
                  active ? 'text-berry-600' : 'text-ink-500 hover:text-ink-700'
                )}
              >
                <Icon className={cn('h-5 w-5', active && 'stroke-[2.25]')} />
                <span>{item.label}</span>
                {active && <span className="absolute top-0 left-1/2 -translate-x-1/2 h-0.5 w-8 rounded-full bg-berry-600" />}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
