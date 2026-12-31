import type { Metadata } from 'next'
import Link from 'next/link'
import { FaqAccordion } from '@/components/legal/faq-accordion'
import { formatRate, getPublicCommissionRate } from '@/lib/commission/public-rate'

export const metadata: Metadata = {
  title: 'FAQ vendeur',
  description: "Questions fréquentes pour les vendeurs sur K'Dolcia",
}

const faqItems = (rate: string) => [
  {
    question: "Comment devenir vendeur sur K'Dolcia ?",
    answer:
      "Créez d'abord un compte client, puis cliquez sur « Devenir vendeur » dans le menu (ou allez sur /vendeur/inscription). Remplissez le formulaire de candidature avec les informations de votre activité et de votre boutique.",
  },
  {
    question: 'Quels documents dois-je fournir ?',
    answer:
      "Selon votre statut (particulier, indépendant, professionnel), des documents peuvent être demandés : pièce d'identité, RCCM, NIF, attestation sanitaire. L'équipe K'Dolcia vous contacte si nécessaire.",
  },
  {
    question: 'Combien de temps prend la validation ?',
    answer:
      "Notre équipe examine chaque candidature sous 48h ouvrées. Vous recevez une notification dès la décision. En cas de refus, un motif détaillé vous est communiqué.",
  },
  {
    question: "Quelle est la commission K'Dolcia ?",
    answer:
      `La commission standard est de ${rate} du montant des produits des commandes livrées (hors frais de livraison). Certaines boutiques peuvent bénéficier d'un taux réduit ou d'une exonération. Le taux applicable est affiché dans votre espace vendeur et dans chaque détail de commande. Les commandes annulées ou remboursées ne sont pas facturées.`,
  },
  {
    question: 'Comment fonctionne le paiement mobile sur K\'Dolcia ?',
    answer:
      "Vous pouvez activer le paiement mobile dans votre espace boutique et renseigner un numéro marchand. Quand un client choisit ce mode, sa commande passe en 'attente de paiement' après que vous l'avez acceptée. Le client transfère le montant vers votre numéro, puis colle sa référence de transaction dans son espace. Dès que vous confirmez la réception du transfert, la commande passe en préparation. Aucun agrégateur tiers n'est impliqué : la validation est manuelle côté boutique.",
  },
  {
    question: 'Comment et quand payer ma commission ?',
    answer:
      "Vos clients vous paient directement. Le 1er de chaque mois, vous recevez le relevé du mois précédent, à régler avant le 8 par Orange Money au +223 94 61 41 47, puis à déclarer dans « Finances » avec la référence reçue par SMS. Sans paiement, votre boutique est masquée le 15 et réapparaît dès la validation de votre paiement.",
  },
  {
    question: 'Comment créer ma boutique ?',
    answer:
      "Votre boutique est automatiquement créée à la validation de votre candidature. Personnalisez-la depuis « Ma boutique » : logo, bannière, description, horaires, zones de livraison, modes de paiement.",
  },
  {
    question: 'Comment ajouter un produit ?',
    answer:
      "Allez sur « Produits » > « Nouveau produit ». Renseignez le nom, la description, la catégorie, le prix, la disponibilité. Ajoutez jusqu'à 5 photos. Vous pouvez aussi préciser les ingrédients, allergènes et délai de préparation.",
  },
  {
    question: 'Comment gérer les commandes ?',
    answer:
      "Chaque nouvelle commande vous est notifiée. Depuis « Commandes », vous pouvez accepter ou refuser (avec motif), démarrer la préparation, marquer la commande prête, puis la marquer livrée ou récupérée.",
  },
  {
    question: 'Comment configurer ma livraison ?',
    answer:
      "Dans « Ma boutique » > « Zones de livraison », activez la livraison puis définissez les zones que vous livrez (nom, frais, montant minimum, délai estimé). Les frais sont encadrés par des bornes globales (min/max) définies par K'Dolcia.",
  },
  {
    question: 'Que faire en cas de litige avec un client ?',
    answer:
      "Contactez l'équipe K'Dolcia via la page Contact ou depuis le détail de la commande concernée. Notre équipe joue un rôle de médiation pour résoudre le litige équitablement.",
  },
  {
    question: 'Comment puis-je être suspendu ?',
    answer:
      "Un compte vendeur peut être suspendu en cas de manquement grave ou répété : produits non conformes, contenus trompeurs, non-respect des engagements, plaintes clients récurrentes. Une réactivation est possible après correction.",
  },
  {
    question: 'Comment contacter le support vendeur ?',
    answer:
      "Utilisez la page Contact dans votre espace vendeur, ou créez un ticket depuis votre espace personnel. Notre équipe vous répond sous 48h ouvrées.",
  },
]

export default async function FAQVendeurPage() {
  const rate = formatRate(await getPublicCommissionRate())
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 lg:px-8 lg:py-14">
      <div className="mb-8">
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-ink-900 tracking-tight">
          FAQ vendeur
        </h1>
        <p className="text-ink-500 mt-3">
          Toutes les réponses pour développer votre activité sur K&apos;Dolcia.{' '}
          <Link href="/contact" className="text-berry-600 hover:underline">
            Contactez-nous
          </Link>{' '}
          si besoin.
        </p>
      </div>

      <FaqAccordion items={faqItems(rate)} />

      <div className="mt-10 text-sm text-ink-500">
        <p>
          Vous êtes client ? Consultez la{' '}
          <Link href="/faq" className="text-berry-600 hover:underline">
            FAQ client
          </Link>
          .
        </p>
      </div>
    </div>
  )
}