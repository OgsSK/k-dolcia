'use client'

import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { DashMobileNav } from './dash-mobile-nav'
import { DashUserMenu } from './dash-user-menu'
import type { SidebarItem } from '@/components/ui/sidebar'

interface DashTopbarProps {
  title: string
  subtitle?: string
  user: {
    firstName?: string
    email?: string
  } | null
  mobileNavItems: SidebarItem[]
  mobileNavSection?: string
}

export function DashTopbar({
  title,
  subtitle,
  user,
  mobileNavItems,
  mobileNavSection,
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

        <Link
          href="/"
          className="hidden sm:inline-flex items-center gap-1.5 text-xs font-medium text-ink-500 hover:text-ink-900 transition-colors px-2 py-1.5 rounded-md hover:bg-cream-100"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Retour au site
        </Link>

        <DashUserMenu user={user} />
      </div>
    </header>
  )
}