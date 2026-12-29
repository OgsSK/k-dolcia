import Link from 'next/link'
import { Logo } from './logo'
import { SearchBar } from './search-bar'
import { CartIcon } from './cart-icon'
import { UserMenu } from './user-menu'

type UserRole =
  | 'client'
  | 'seller'
  | 'store_manager'
  | 'support'
  | 'moderator'
  | 'admin'
  | 'super_admin'

interface HeaderProps {
  cartCount?: number
  user?: {
    firstName?: string
    email?: string
    role?: UserRole
  } | null
}

export function Header({ cartCount = 0, user = null }: HeaderProps) {
  const isSellerOrAdmin =
    user?.role === 'seller' ||
    user?.role === 'store_manager' ||
    user?.role === 'admin' ||
    user?.role === 'super_admin'

  return (
    <header className="sticky top-0 z-30 border-b border-cream-300 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/80">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 lg:px-8">
        <Logo className="shrink-0" />

        <SearchBar className="hidden md:block flex-1 max-w-xl mx-2" />

        <nav className="hidden lg:flex items-center gap-1 ml-4">
          <Link
            href="/categories"
            className="rounded-full px-3.5 py-2 text-sm font-medium text-ink-700 hover:bg-cream-200 hover:text-ink-900 transition-colors"
          >
            Catégories
          </Link>
          <Link
            href="/boutiques"
            className="rounded-full px-3.5 py-2 text-sm font-medium text-ink-700 hover:bg-cream-200 hover:text-ink-900 transition-colors"
          >
            Boutiques
          </Link>
          {user && !isSellerOrAdmin && (
            <Link
              href="/vendeur/inscription"
              className="rounded-full px-3.5 py-2 text-sm font-medium text-berry-600 hover:bg-berry-50 transition-colors"
            >
              Devenir vendeur
            </Link>
          )}
          {isSellerOrAdmin && (
            <Link
              href="/vendeur"
              className="rounded-full px-3.5 py-2 text-sm font-medium text-berry-600 hover:bg-berry-50 transition-colors"
            >
              Espace vendeur
            </Link>
          )}
        </nav>

        <div className="ml-auto flex items-center gap-1">
          <CartIcon count={cartCount} />
          <UserMenu user={user} />
        </div>
      </div>
    </header>
  )
}