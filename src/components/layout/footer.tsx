// src/components/layout/footer.tsx

import { Suspense } from 'react'
import Link from 'next/link'
import { Logo } from './logo'
import { CopyrightYear } from './copyright-year'
import { SellerFooterLinks } from './seller-footer-links'

export function Footer() {
  return (
    <footer className="mt-auto border-t border-cream-300 bg-white">
      <div className="mx-auto max-w-7xl px-4 pt-12 pb-[calc(6rem+env(safe-area-inset-bottom))] md:pb-12 lg:px-8">
        <div className="grid gap-8 md:grid-cols-4">
          <div className="space-y-4">
            <Logo size="sm" />
            <p className="text-sm text-ink-500 max-w-xs">
              La marketplace dédiée à l&apos;univers du sucré au Mali.
              Découvrez, commandez, savourez.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-ink-900 mb-3">
              Découvrir
            </h3>
            <ul className="space-y-2 text-sm text-ink-500">
              <li>
                <Link
                  href="/categories"
                  className="hover:text-berry-600 transition-colors"
                >
                  Catégories
                </Link>
              </li>
              <li>
                <Link
                  href="/boutiques"
                  className="hover:text-berry-600 transition-colors"
                >
                  Boutiques
                </Link>
              </li>
              <li>
                <Link
                  href="/recherche"
                  className="hover:text-berry-600 transition-colors"
                >
                  Recherche
                </Link>
              </li>
              <li>
                <Link
                  href="/faq"
                  className="hover:text-berry-600 transition-colors"
                >
                  FAQ
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-ink-900 mb-3">
              Vendeurs
            </h3>
            <ul className="space-y-2 text-sm text-ink-500">
              <Suspense
                fallback={
                  <li>
                    <Link
                      href="/vendeur/inscription"
                      className="hover:text-berry-600 transition-colors"
                    >
                      Devenir vendeur
                    </Link>
                  </li>
                }
              >
                <SellerFooterLinks />
              </Suspense>
              <li>
                <Link
                  href="/faq-vendeur"
                  className="hover:text-berry-600 transition-colors"
                >
                  FAQ vendeur
                </Link>
              </li>
              <li>
                <Link
                  href="/cgv-vendeur"
                  className="hover:text-berry-600 transition-colors"
                >
                  CGV vendeur
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-ink-900 mb-3">
              Aide &amp; légal
            </h3>
            <ul className="space-y-2 text-sm text-ink-500">
              <li>
                <Link
                  href="/contact"
                  className="hover:text-berry-600 transition-colors"
                >
                  Contact
                </Link>
              </li>
              <li>
                <Link
                  href="/cgv"
                  className="hover:text-berry-600 transition-colors"
                >
                  CGV
                </Link>
              </li>
              <li>
                <Link
                  href="/confidentialite"
                  className="hover:text-berry-600 transition-colors"
                >
                  Confidentialité
                </Link>
              </li>
              <li>
                <Link
                  href="/cookies"
                  className="hover:text-berry-600 transition-colors"
                >
                  Cookies
                </Link>
              </li>
              <li>
                <Link
                  href="/mentions-legales"
                  className="hover:text-berry-600 transition-colors"
                >
                  Mentions légales
                </Link>
              </li>
              <li>
                <Link
                  href="/politique-remboursement"
                  className="hover:text-berry-600 transition-colors"
                >
                  Remboursement
                </Link>
              </li>
              <li>
                <Link
                  href="/politique-moderation"
                  className="hover:text-berry-600 transition-colors"
                >
                  Modération
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-cream-300 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-ink-400">
          <p>
            ©{' '}
            <Suspense fallback={<span>2026</span>}>
              <CopyrightYear />
            </Suspense>{' '}
            K&apos;Dolcia. Tous droits réservés.{' '}
            <span className="mx-1 text-ink-300">·</span>{' '}
            <a
              href="https://actoos.com"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-berry-600 transition-colors underline-offset-2 hover:underline"
            >
              Actoos
            </a>
          </p>
          <p>Fait avec 🍫 à Bamako, Mali</p>
        </div>
      </div>
    </footer>
  )
}