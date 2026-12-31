'use client'

import type { ReactNode } from 'react'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { DashMobileNav } from './dash-mobile-nav'
import { DashUserMenu } from './dash-user-menu'
import { NotificationBell } from '@/components/layout/notification-bell'
import type { SidebarItem } from '@/components/ui/sidebar'

interface DashTopbarProps {
  title: string
  subtitle?: string
  user: {
    firstName?: string
    email?: string
  } | null
  notificationCount?: number
  mobileNavItems: SidebarItem[]
  mobileNavSection?: string
  rightSlot?: ReactNode
}

export function DashTopbar({
  title,
  subtitle,
  user,
  notificationCount = 0,
  mobileNavItems,
  mobileNavSection,
  rightSlot,
}: DashTopbarProps) {
  return (
    <header className="sticky top-0 z-30 h-16 border-b border-cream-300 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/80">
      <div className="flex h-full items-center gap-3 px-4 lg:px-6">
        <DashMobileNav items={mobileNavItems} section={mobileNavSection} />

        <div className="flex-1 min-w-0">
          <p className="font-serif font-semibold text-ink-900 truncate text-base">
            {title}
          </p>
          {subtitle && (
            <p className="text-xs text-ink-400 truncate">{subtitle}</p>
          )}
        </div>

        {rightSlot}

        <Link
          href="/"
          className="hidden sm:inline-flex items-center gap-1.5 text-xs font-medium text-ink-500 hover:text-ink-900 transition-colors px-2 py-1.5 rounded-md hover:bg-cream-100"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Retour au site
        </Link>

        {user && <NotificationBell count={notificationCount} />}
        <DashUserMenu user={user} />
      </div>
    </header>
  )
}