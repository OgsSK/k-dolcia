'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard,
  Users,
  ShoppingBag,
  Package,
  Star,
  Tag,
  Settings,
  Wallet,
  Store,
  RotateCcw,
  CreditCard,
  type LucideIcon,
  Megaphone,
} from 'lucide-react'
import { cn } from '@/lib/utils'

export type SidebarIconName =
  | 'dashboard'
  | 'users'
  | 'shopping-bag'
  | 'package'
  | 'star'
  | 'tag'
  | 'settings'
  | 'wallet'
  | 'store'
  | 'refund'
  | 'credit-card'
  | 'megaphone'

const ICONS: Record<SidebarIconName, LucideIcon> = {
  dashboard: LayoutDashboard,
  users: Users,
  'shopping-bag': ShoppingBag,
  package: Package,
  star: Star,
  tag: Tag,
  settings: Settings,
  wallet: Wallet,
  store: Store,
  refund: RotateCcw,
  'credit-card': CreditCard,
  megaphone: Megaphone,
}

export interface SidebarItem {
  href: string
  label: string
  icon: SidebarIconName
  exact?: boolean
  badge?: number
}

interface SidebarProps {
  items: SidebarItem[]
  section?: string
  onNavigate?: () => void
}

export function Sidebar({ items, section, onNavigate }: SidebarProps) {
  const pathname = usePathname()

  return (
    <div className="p-3">
      {section && (
        <p className="px-3 mb-2 text-xs font-semibold uppercase tracking-wider text-ink-400">
          {section}
        </p>
      )}
      <nav className="space-y-1">
        {items.map((item) => {
          const active = item.exact
            ? pathname === item.href
            : pathname.startsWith(item.href)
          const Icon = ICONS[item.icon] ?? LayoutDashboard

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              className={cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors',
                active
                  ? 'bg-berry-50 text-berry-700'
                  : 'text-ink-700 hover:bg-cream-100 hover:text-ink-900'
              )}
            >
              <Icon
                className={cn(
                  'h-4 w-4 shrink-0',
                  active ? 'text-berry-600' : 'text-ink-500'
                )}
              />
              <span className="flex-1 truncate">{item.label}</span>
              {item.badge && item.badge > 0 && (
                <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-berry-600 px-1.5 text-[10px] font-bold text-white">
                  {item.badge}
                </span>
              )}
            </Link>
          )
        })}
      </nav>
    </div>
  )
}