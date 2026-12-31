'use client'

import Link from 'next/link'
import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import { User, LogOut, Package, Store, Settings, Heart, Bell } from 'lucide-react'
import { cn } from '@/lib/utils'
import { signOutAction } from '@/actions/auth'

type UserRole =
  | 'client'
  | 'seller'
  | 'store_manager'
  | 'support'
  | 'moderator'
  | 'admin'
  | 'super_admin'

interface UserMenuProps {
  user?: {
    firstName?: string
    email?: string
    role?: UserRole
  } | null
}

export function UserMenu({ user }: UserMenuProps) {
  if (!user) {
    return (
      <Link
        data-testid="header-login-link"
        href="/connexion"
        className="inline-flex h-10 items-center gap-2 rounded-full px-3 text-sm font-medium text-ink-900 hover:bg-cream-200 transition-colors"
      >
        <User className="h-4 w-4" />
        <span className="hidden sm:inline">Connexion</span>
      </Link>
    )
  }

  const initials = (user.firstName ?? user.email ?? '?')
    .slice(0, 1)
    .toUpperCase()
  const isSeller = user.role === 'seller' || user.role === 'store_manager'
  const isAdmin = user.role === 'admin' || user.role === 'super_admin'

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button
          className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-berry-600 text-white font-semibold hover:bg-berry-700 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-berry-500 focus-visible:ring-offset-2"
          aria-label="Menu utilisateur"
          data-testid="user-menu-trigger"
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
              {user.firstName ?? 'Mon compte'}
            </p>
            {user.email && (
              <p className="text-xs text-ink-400 truncate">{user.email}</p>
            )}
          </div>

          <MenuItem href="/compte" icon={User}>
            Mon compte
          </MenuItem>
          <MenuItem href="/compte/commandes" icon={Package}>
            Mes commandes
          </MenuItem>
          <MenuItem href="/compte/favoris" icon={Heart}>
            Mes favoris
          </MenuItem>
          <MenuItem href="/compte/notifications" icon={Bell}>
            Notifications
          </MenuItem>
          <MenuItem href="/compte/adresses" icon={User}>
            Mes adresses
          </MenuItem>

          {isSeller && (
            <MenuItem href="/vendeur" icon={Store}>
              Espace vendeur
            </MenuItem>
          )}

          {isAdmin && (
            <MenuItem href="/admin" icon={Settings}>
              Administration
            </MenuItem>
          )}

          <DropdownMenu.Separator className="my-1 h-px bg-cream-300" />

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

function MenuItem({
  href,
  icon: Icon,
  children,
}: {
  href: string
  icon: React.ComponentType<{ className?: string }>
  children: React.ReactNode
}) {
  return (
    <DropdownMenu.Item asChild>
      <Link
        href={href}
        className="flex items-center gap-2 rounded-md px-3 py-2 text-sm text-ink-900 cursor-pointer outline-none hover:bg-cream-100 data-[highlighted]:bg-cream-100"
      >
        <Icon className="h-4 w-4" />
        {children}
      </Link>
    </DropdownMenu.Item>
  )
}