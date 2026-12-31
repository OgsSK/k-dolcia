import type { Metadata } from 'next'
import { LegalLayout } from '@/components/legal/legal-layout'

export const metadata: Metadata = {
  title: 'Politique de modération',
  description: "Règles et procédures de modération sur K'Dolcia",
}

export default function PolitiqueModerationPage() {
  return (
    <LegalLayout
      title="Politique de modération"
      lastUpdated="29 décembre 2026"
    >
      <h2>1. Principes</h2>
      <p>
        K&apos;Dolcia s&apos;engage à maintenir un espace sain, respectueux et
        conforme aux règles applicables. La modération vise à protéger les
        clients et les vendeurs contre les contenus frauduleux, dangereux ou
        contraires à l&apos;image de la plateforme.
      </p>

      <h2>2. Contenus interdits</h2>
      <p>Sont notamment interdits :</p>
      <ul>
        <li>Produits illicites, dangereux ou non conformes</li>
        <li>Fausses informations, descriptions trompeuses, photos volées</li>
        <li>Contenus haineux, discriminatoires ou violents</li>
        <li>Publicité pour des produits non autorisés</li>
        <li>Usurpation d&apos;identité</li>
      </ul>

      <h2>3. Modération a priori</h2>
      <p>
        Les candidatures vendeurs sont examinées manuellement. Les documents
        justificatifs peuvent être demandés. Un vendeur non approuvé ne peut pas
        publier de produits.
      </p>

      <h2>4. Modération a posteriori</h2>
      <p>
        Les produits et avis publiés peuvent être contrôlés après publication.
        K&apos;Dolcia se réserve le droit de masquer, suspendre ou supprimer
        tout contenu non conforme.
      </p>

      <h2>5. Signalement</h2>
      <p>
        Tout utilisateur peut signaler un produit, un avis ou un vendeur via la
        page <a href="/contact">Contact</a> ou directement depuis
        l&apos;interface (bouton signaler).
      </p>

      <h2>6. Sanctions</h2>
      <p>En cas de manquement, K&apos;Dolcia peut :</p>
      <ul>
        <li>Adresser un avertissement au vendeur</li>
        <li>Masquer le contenu concerné</li>
        <li>Suspendre temporairement la boutique</li>
        <li>Résilier définitivement le compte vendeur</li>
      </ul>
    </LegalLayout>
  )
}