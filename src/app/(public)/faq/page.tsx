import type { Metadata } from 'next'
import Link from 'next/link'
import { FaqAccordion } from '@/components/legal/faq-accordion'

export const metadata: Metadata = {
  title: 'FAQ',
  description: "Questions fréquentes sur K'Dolcia",
}

const FAQ_ITEMS = [
  {
    question: "Comment créer un compte sur K'Dolcia ?",
    answer:
      "Cliquez sur « Connexion » en haut à droite, puis « Créer un compte ». Renseignez votre prénom, nom, téléphone, email et un mot de passe. Vous recevrez un email de confirmation.",
  },
  {
    question: 'Comment passer une commande ?',
    answer:
      "Parcourez les catégories ou utilisez la barre de recherche. Ajoutez un ou plusieurs produits d'une même boutique à votre panier. Une fois prêt, cliquez sur « Passer la commande », choisissez votre mode de récupération (retrait ou livraison) et votre mode de paiement, puis confirmez.",
  },
  {
    question: 'Quels sont les modes de paiement acceptés ?',
    answer:
      "Chaque boutique choisit les modes qu'elle accepte : (1) paiement en espèces à la livraison ou au retrait, et/ou (2) paiement mobile (Orange Money, Moov Money, Wave) par transfert. Vous choisissez au moment de la commande. Si vous optez pour le paiement mobile, vous recevrez les instructions après acceptation de votre commande par la boutique, et la commande passera en préparation dès validation du paiement.",
  },
  {
    question:
      'Pourquoi ne puis-je pas mélanger des produits de différentes boutiques dans un panier ?',
    answer:
      "Chaque commande est préparée et livrée par un vendeur unique. Pour garantir la qualité du service, un panier ne peut contenir que des produits d'une même boutique. Si vous voulez commander chez deux vendeurs différents, passez deux commandes séparées.",
  },
  {
    question: 'Comment suivre ma commande ?',
    answer:
      "Depuis votre espace « Mon compte » > « Mes commandes », cliquez sur la commande pour voir sa timeline : en attente de confirmation, acceptée, en préparation, prête, en livraison, livrée. Si un paiement mobile est attendu, un encart vous indique les instructions à suivre.",
  },
  {
    question: 'Puis-je annuler ma commande ?',
    answer:
      "Vous pouvez annuler votre commande tant que le vendeur ne l'a pas acceptée. Une fois acceptée, l'annulation n'est plus possible, mais vous pouvez demander un remboursement en cas de problème.",
  },
  {
    question: 'Comment demander un remboursement ?',
    answer:
      "Sur la page de détail de votre commande, cliquez sur « Demander un remboursement ». Sélectionnez un motif et décrivez le problème. Notre équipe examine votre demande sous 48h ouvrées.",
  },
  {
    question: 'Comment laisser un avis ?',
    answer:
      "Une fois votre commande livrée ou récupérée, un bouton « Laisser un avis » apparaît sur la page de la commande. Vous pouvez noter le produit et ajouter un commentaire. Un seul avis par commande.",
  },
  {
    question: 'Comment contacter un vendeur ?',
    answer:
      "Les vendeurs sont joignables via les informations affichées sur leur fiche boutique (téléphone). Pour les urgences liées à une commande, utilisez la page Contact ou créez un ticket.",
  },
  {
    question: 'Comment devenir vendeur ?',
    answer:
      "Si vous avez un compte, cliquez sur « Devenir vendeur » dans le menu ou allez sur /vendeur/inscription. Remplissez le formulaire : activité, boutique, contact. Notre équipe examine votre candidature sous 48h ouvrées.",
  },
  {
    question: 'Mes données sont-elles protégées ?',
    answer:
      "Oui. K'Dolcia met en œuvre des mesures strictes pour protéger vos données personnelles. Consultez notre politique de confidentialité pour tous les détails.",
  },
  {
    question: 'Que faire en cas de problème avec ma commande ?',
    answer:
      "Utilisez la page Contact pour créer un ticket. Décrivez le problème (produit manquant, retard, qualité, etc.) et joignez si possible des photos. Notre équipe vous répondra rapidement.",
  },
  {
    question: 'Comment recevoir mes notifications ?',
    answer:
      "Les notifications apparaissent automatiquement dans votre espace (icône cloche en haut à droite). Vous recevez des alertes à chaque changement de statut de commande.",
  },
  {
    question: 'Puis-je mettre des produits en favori ?',
    answer:
      "Oui ! Cliquez sur le cœur d'une carte produit ou d'une fiche boutique. Retrouvez tous vos favoris dans « Mon compte » > « Mes favoris ».",
  },
]

export default function FAQPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 lg:px-8 lg:py-14">
      <div className="mb-8">
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-ink-900 tracking-tight">
          Questions fréquentes
        </h1>
        <p className="text-ink-500 mt-3">
          Vous ne trouvez pas votre réponse ?{' '}
          <Link href="/contact" className="text-berry-600 hover:underline">
            Contactez-nous
          </Link>
          .
        </p>
      </div>

      <FaqAccordion items={FAQ_ITEMS} />

      <div className="mt-10 text-sm text-ink-500">
        <p>
          Vous êtes vendeur ? Consultez la{' '}
          <Link href="/faq-vendeur" className="text-berry-600 hover:underline">
            FAQ vendeur
          </Link>
          .
        </p>
      </div>
    </div>
  )
}