// src/components/layout/seller-footer-links.tsx

import Link from 'next/link'
import { getIsSeller } from '@/lib/seller/get-is-seller'

export async function SellerFooterLinks() {
  const isSeller = await getIsSeller()

  if (isSeller) {
    return (
      <li>
        <Link
          href="/vendeur"
          className="hover:text-berry-600 transition-colors"
        >
          Espace vendeur
        </Link>
      </li>
    )
  }

  return (
    <li>
      <Link
        href="/vendeur/inscription"
        className="hover:text-berry-600 transition-colors"
      >
        Devenir vendeur
      </Link>
    </li>
  )
}