'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ArrowLeft, ChevronRight, Home } from 'lucide-react'

const LABELS: Record<string, string> = {
  vendeur: 'Espace vendeur',
  compte: 'Mon compte',
  admin: 'Administration',
  commandes: 'Commandes',
  produits: 'Mes produits',
  nouveau: 'Nouveau produit',
  finances: 'Finances',
  boutique: 'Ma boutique',
  inscription: 'Devenir vendeur',
  profil: 'Mon profil',
  adresses: 'Mes adresses',
  favoris: 'Mes favoris',
  notifications: 'Notifications',
  securite: 'Sécurité',
  avis: 'Avis',
  vendeurs: 'Vendeurs',
  parametres: 'Paramètres',
  categories: 'Catégories',
  remboursements: 'Remboursements',
  paiements: 'Paiements',
  commissions: 'Commissions',
  promotions: 'Promotions',
  payouts: 'Versements',
  support: 'Support',
}

const PROTECTED_ROOTS = ['vendeur', 'compte', 'admin']
// Espaces vendeur et admin : ils ont leur propre menu
const EXCLUDED = ['/vendeur', '/admin']

function isId(segment: string): boolean {
  return (
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      segment
    ) || /^\d+$/.test(segment)
  )
}

function getLabel(
  segment: string,
  parent: string | undefined,
  root: string
): string {
  if (isId(segment)) {
    if (parent === 'commandes') return 'Détail commande'
    if (parent === 'produits') return 'Détail produit'
    if (parent === 'vendeurs') return 'Fiche vendeur'
    return 'Détail'
  }
  if (segment === 'produits' && root === 'admin') return 'Produits'
  return (
    LABELS[segment] ??
    segment.charAt(0).toUpperCase() + segment.slice(1)
  )
}

export function AutoBreadcrumbs() {
  const pathname = usePathname()
  if (!pathname) return null

  // Pages qui ont déjà leur propre fil d'Ariane
  if (EXCLUDED.some((p) => pathname.startsWith(p))) return null

  const segments = pathname.split('/').filter(Boolean)
  if (segments.length === 0) return null

  const root = segments[0]
  const isProtectedRoot = PROTECTED_ROOTS.includes(root)
  if (!isProtectedRoot) return null

  const backHref =
    segments.length >= 2
      ? '/' + segments.slice(0, -1).join('/')
      : '/'
  const backLabel =
    segments.length >= 2 ? 'Retour' : "Retour à l'accueil"

  const crumbs = segments.map((seg, i) => {
    const href = '/' + segments.slice(0, i + 1).join('/')
    const parent = i > 0 ? segments[i - 1] : undefined
    return {
      href,
      label: getLabel(seg, parent, root),
      isLast: i === segments.length - 1,
    }
  })

  return (
    // ✅ Masqué sur mobile — la BottomNav + header mobile font déjà le boulot
    <div className="hidden lg:block mx-auto max-w-6xl px-4 pt-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href={backHref}
          className="inline-flex items-center gap-1.5 rounded-md border border-cream-300 bg-white px-3 py-1.5 text-xs font-medium text-ink-700 hover:border-berry-300 hover:text-berry-600 transition-colors shadow-sm"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {backLabel}
        </Link>

        <nav
          className="flex flex-wrap items-center gap-1.5 text-xs sm:text-sm text-ink-500"
          aria-label="Fil d'Ariane"
        >
          <Link
            href="/"
            className="inline-flex items-center gap-1 hover:text-berry-600 transition-colors"
          >
            <Home className="h-3.5 w-3.5" />
            Accueil
          </Link>
          {crumbs.map((c) => (
            <span key={c.href} className="inline-flex items-center gap-1.5">
              <ChevronRight className="h-3.5 w-3.5 text-ink-300" />
              {c.isLast ? (
                <span
                  className="text-ink-900 font-medium"
                  aria-current="page"
                >
                  {c.label}
                </span>
              ) : (
                <Link
                  href={c.href}
                  className="hover:text-berry-600 transition-colors"
                >
                  {c.label}
                </Link>
              )}
            </span>
          ))}
        </nav>
      </div>
    </div>
  )
}