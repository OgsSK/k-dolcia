'use client'

import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import { LogOut } from 'lucide-react'
import { cn } from '@/lib/utils'
import { signOutAction } from '@/actions/auth'

interface DashUserMenuProps {
  user: {
    firstName?: string
    email?: string
  } | null
}

export function DashUserMenu({ user }: DashUserMenuProps) {
  const initials = (user?.firstName ?? user?.email ?? '?')
    .slice(0, 1)
    .toUpperCase()

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button
          className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-berry-600 text-white font-semibold hover:bg-berry-700 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-berry-500 focus-visible:ring-offset-2"
          aria-label="Menu utilisateur"
        >
          {initials}
        </button>
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={8}
          className={cn(
            'min-w-56 rounded-xl border border-cream-300 bg-white p-1 shadow-lg z-50',
            'data-[state=open]:animate-in data-[state=closed]:animate-out',
            'data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0',
            'data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95'
          )}
        >
          <div className="px-3 py-2 border-b border-cream-300">
            <p className="text-sm font-medium text-ink-900 truncate">
              {user?.firstName ?? 'Mon compte'}
            </p>
            {user?.email && (
              <p className="text-xs text-ink-400 truncate">{user.email}</p>
            )}
          </div>

          <DropdownMenu.Item
            className="flex items-center gap-2 rounded-md px-3 py-2 text-sm text-danger-600 cursor-pointer outline-none hover:bg-danger-50 data-[highlighted]:bg-danger-50"
            onSelect={(e) => {
              e.preventDefault()
              signOutAction()
            }}
          >
            <LogOut className="h-4 w-4" />
            Déconnexion
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  )
}