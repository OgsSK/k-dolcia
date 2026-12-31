import type { Metadata } from 'next'
import { formatRate, getPublicCommissionRate } from '@/lib/commission/public-rate'
import Link from 'next/link'
import { LegalLayout } from '@/components/legal/legal-layout'

export const metadata: Metadata = {
  title: 'Conditions générales vendeur',
  description:
    "Conditions générales applicables aux vendeurs sur la marketplace K'Dolcia",
}

const TOC = [
  { id: 'objet', label: '1. Objet' },
  { id: 'eligibilite', label: '2. Éligibilité et vérification' },
  { id: 'obligations', label: '3. Obligations du vendeur' },
  { id: 'produits', label: '4. Produits autorisés et interdits' },
  { id: 'commission', label: '5. Commission' },
  { id: 'versements', label: '6. Paiement de la commission' },
  { id: 'moderation', label: '7. Modération' },
  { id: 'responsabilite', label: '8. Responsabilité' },
  { id: 'resiliation', label: '9. Résiliation' },
  { id: 'droit', label: '10. Droit applicable' },
]

export default async function CGVVendeurPage() {
  const rate = formatRate(await getPublicCommissionRate())
  return (
    <LegalLayout
      title="Conditions générales vendeur"
      lastUpdated="29 décembre 2026"
      toc={TOC}
    >
      <p>
        Les présentes conditions générales (« CGV Vendeur ») régissent les
        relations entre K&apos;Dolcia et tout vendeur souhaitant commercialiser
        des produits sucrés via la plateforme.
      </p>

      <h2 id="objet">1. Objet</h2>
      <p>
        K&apos;Dolcia met à la disposition des vendeurs une plateforme technique
        leur permettant de créer leur boutique, publier leurs produits, recevoir
        et gérer leurs commandes. Le vendeur conserve l&apos;entière
        responsabilité de son activité commerciale.
      </p>

      <h2 id="eligibilite">2. Éligibilité et vérification</h2>
      <p>Pour devenir vendeur, il faut :</p>
      <ul>
        <li>Être âgé de 18 ans minimum</li>
        <li>Exercer une activité de production ou de vente de produits sucrés</li>
        <li>Fournir des informations exactes et vérifiables</li>
        <li>
          Transmettre les documents administratifs requis selon le statut
          (particulier, indépendant, professionnel)
        </li>
      </ul>
      <p>
        Chaque candidature est examinée par l&apos;équipe K&apos;Dolcia. Une
        décision (approbation ou refus avec motif) est notifiée au vendeur sous
        48h ouvrées.
      </p>

      <h2 id="obligations">3. Obligations du vendeur</h2>
      <p>Le vendeur s&apos;engage à :</p>
      <ul>
        <li>Respecter les normes d&apos;hygiène et de sécurité alimentaire</li>
        <li>Préparer les commandes dans les délais annoncés</li>
        <li>Afficher des informations exactes sur ses produits</li>
        <li>Honorer les commandes acceptées</li>
        <li>Répondre aux demandes clients dans un délai raisonnable</li>
        <li>Informer la plateforme en cas d&apos;indisponibilité prolongée</li>
      </ul>

      <h2 id="produits">4. Produits autorisés et interdits</h2>
      <p>
        Seuls les produits sucrés (pâtisseries, desserts, glaces, chocolats,
        boissons sucrées, etc.) sont autorisés sur K&apos;Dolcia.
      </p>
      <p>Sont strictement interdits :</p>
      <ul>
        <li>Produits illicites ou dangereux</li>
        <li>Produits non conformes aux règles sanitaires</li>
        <li>Contenus trompeurs (fausses photos, descriptions erronées)</li>
        <li>Produits sans rapport avec l&apos;univers sucré</li>
      </ul>

      <h2 id="commission">5. Commission</h2>
      <p>
        Une commission est due sur chaque commande livrée, calculée sur le
        montant des produits (hors frais de livraison). Le taux standard est
        de {rate}, sauf taux particulier accordé à une boutique. Il est figé au
        moment de la commande et affiché dans l&apos;espace vendeur. Une
        commande annulée, refusée ou remboursée n&apos;est pas facturée ; un
        remboursement partiel annule la commission au prorata.
      </p>
      <p>
        K&apos;Dolcia peut accorder à certaines boutiques une exonération de
        commission, applicable aux nouvelles commandes et à celles non encore
        livrées.
      </p>

      <h2 id="versements">6. Paiement de la commission</h2>
      <p>
        Les clients paient directement le vendeur. Le 1er de chaque mois, le
        vendeur reçoit le relevé des commissions du mois précédent, à régler
        avant le 8 par Orange Money, puis à déclarer (montant, numéro, nom,
        référence) depuis l&apos;espace Finances. Après validation par
        K&apos;Dolcia, le solde est mis à jour.
      </p>
      <p>
        Sans paiement à l&apos;échéance, des rappels sont envoyés ; le 15 du
        mois, la boutique est masquée de la plateforme jusqu&apos;à
        régularisation. Elle réapparaît dès la validation du paiement.
      </p>

      <h2 id="moderation">7. Modération</h2>
      <p>
        K&apos;Dolcia se réserve le droit de masquer, suspendre ou supprimer
        tout produit ou contenu ne respectant pas les présentes conditions ou
        portant atteinte à l&apos;image de la plateforme.
      </p>

      <h2 id="responsabilite">8. Responsabilité</h2>
      <p>
        Le vendeur est seul responsable de ses produits, de sa production, de sa
        relation avec les clients et du respect de ses obligations légales,
        fiscales et sanitaires.
      </p>

      <h2 id="resiliation">9. Résiliation</h2>
      <p>
        Le vendeur peut cesser son activité sur K&apos;Dolcia à tout moment
        après avoir honoré les commandes en cours. K&apos;Dolcia peut suspendre
        ou résilier l&apos;accès d&apos;un vendeur en cas de manquement grave
        ou répété.
      </p>

      <h2 id="droit">10. Droit applicable</h2>
      <p>
        Les présentes conditions sont régies par le droit malien. Tout litige
        sera soumis aux tribunaux compétents de Bamako.
      </p>
    </LegalLayout>
  )
}