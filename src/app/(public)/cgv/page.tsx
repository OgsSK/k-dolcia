import type { Metadata } from 'next'
import Link from 'next/link'
import { LegalLayout } from '@/components/legal/legal-layout'

export const metadata: Metadata = {
  title: 'Conditions générales de vente',
  description:
    "Conditions générales de vente de la marketplace K'Dolcia au Mali",
}

const TOC = [
  { id: 'objet', label: '1. Objet' },
  { id: 'role', label: "2. Rôle de K'Dolcia" },
  { id: 'compte', label: '3. Compte client' },
  { id: 'commande', label: '4. Commande' },
  { id: 'prix', label: '5. Prix et paiement' },
  { id: 'livraison', label: '6. Livraison et retrait' },
  { id: 'annulation', label: '7. Annulation et refus' },
  { id: 'remboursement', label: '8. Remboursement' },
  { id: 'avis', label: '9. Avis clients' },
  { id: 'responsabilite', label: '10. Responsabilité' },
  { id: 'modification', label: '11. Modification des CGV' },
  { id: 'droit', label: '12. Droit applicable' },
]

export default function CGVPage() {
  return (
    <LegalLayout
      title="Conditions générales de vente"
      lastUpdated="29 décembre 2026"
      toc={TOC}
    >
      <p>
        Les présentes conditions générales de vente (« CGV ») régissent
        l&apos;utilisation de la plateforme <strong>K&apos;Dolcia</strong>{' '}
        (accessible à l&apos;adresse{' '}
        <a href="https://kdolcia.actoos.com">kdolcia.actoos.com</a>) et les relations entre
        K&apos;Dolcia, les vendeurs et les clients dans le cadre de la vente de
        produits sucrés au Mali.
      </p>

      <h2 id="objet">1. Objet</h2>
      <p>
        K&apos;Dolcia est une <strong>marketplace multi-vendeurs</strong>{' '}
        spécialisée dans la commercialisation de produits sucrés (pâtisseries,
        desserts, glaces, chocolats, boissons sucrées, etc.). La plateforme met
        en relation des vendeurs indépendants et professionnels avec des
        consommateurs situés principalement au Mali.
      </p>
      <p>
        En passant commande via K&apos;Dolcia, le client accepte sans réserve
        les présentes CGV ainsi que la{' '}
        <Link href="/confidentialite">politique de confidentialité</Link> et la{' '}
        <Link href="/politique-remboursement">
          politique de remboursement
        </Link>
        .
      </p>

      <h2 id="role">2. Rôle de K&apos;Dolcia</h2>
      <p>
        K&apos;Dolcia agit en tant qu&apos;
        <strong>intermédiaire technique</strong> entre les vendeurs et les
        clients. À ce titre :
      </p>
      <ul>
        <li>
          La plateforme n&apos;est pas le producteur des produits
          commercialisés
        </li>
        <li>
          Chaque vendeur reste <strong>seul responsable</strong> de la
          préparation, de la qualité sanitaire et de la conformité de ses
          produits
        </li>
        <li>
          La plateforme assure la mise en relation, la gestion des commandes,
          le suivi et la médiation en cas de litige
        </li>
        <li>
          Chaque commande est conclue directement entre le client et le
          vendeur concerné
        </li>
      </ul>

      <h2 id="compte">3. Compte client</h2>
      <p>
        La création d&apos;un compte est nécessaire pour passer commande. Le
        client s&apos;engage à fournir des informations exactes et à maintenir
        la confidentialité de ses identifiants.
      </p>
      <p>
        Le client est responsable de toute activité effectuée depuis son
        compte. En cas d&apos;utilisation frauduleuse, il doit en informer
        immédiatement K&apos;Dolcia.
      </p>

      <h2 id="commande">4. Commande</h2>
      <p>Le processus de commande comprend les étapes suivantes :</p>
      <ol>
        <li>Sélection des produits dans le catalogue</li>
        <li>
          Ajout au panier (un panier ne peut contenir que des produits
          d&apos;une même boutique)
        </li>
        <li>
          Choix du mode de récupération : retrait en boutique ou livraison
        </li>
        <li>Saisie ou sélection d&apos;une adresse de livraison</li>
        <li>Choix du mode de paiement</li>
        <li>Confirmation de la commande</li>
      </ol>
      <p>
        La commande n&apos;est définitivement enregistrée qu&apos;après
        validation par le client et vérification de la disponibilité des
        produits. Un numéro de commande unique est alors généré.
      </p>

      <h2 id="prix">5. Prix et paiement</h2>
      <p>
        Les prix sont affichés en <strong>Francs CFA (FCFA)</strong>, toutes
        taxes comprises. Les frais de livraison éventuels sont indiqués avant
        la confirmation de la commande.
      </p>
      <p>
        Les modes de paiement disponibles sont définis par chaque boutique :
        paiement à la livraison (espèces) et/ou paiement mobile (transfert). Le
        client choisit son mode au moment de la commande. En cas de paiement
        mobile, les instructions sont communiquées{' '}
        <strong>après acceptation de la commande</strong> par la boutique. La
        validation du paiement est effectuée par la boutique après vérification
        du transfert reçu.
      </p>
      <p>
        Aucune donnée bancaire sensible n&apos;est stockée par K&apos;Dolcia.
      </p>

      <h2 id="livraison">6. Livraison et retrait</h2>
      <p>
        Le mode de récupération est défini par le vendeur pour chaque
        boutique :
      </p>
      <ul>
        <li>
          <strong>Retrait en boutique (Click &amp; Collect)</strong> : le
          client récupère sa commande à l&apos;adresse du vendeur
        </li>
        <li>
          <strong>Livraison</strong> : le vendeur livre dans les zones
          qu&apos;il a définies, avec les frais correspondants
        </li>
      </ul>
      <p>
        Les délais de préparation et de livraison sont indicatifs et peuvent
        varier selon la nature des produits et la localisation.
      </p>

      <h2 id="annulation">7. Annulation et refus</h2>
      <p>
        <strong>Côté client</strong> : une commande peut être annulée tant
        qu&apos;elle n&apos;a pas été acceptée par le vendeur.
      </p>
      <p>
        <strong>Côté vendeur</strong> : un vendeur peut refuser une commande en
        indiquant un motif (produit indisponible, capacité insuffisante, etc.).
        Le client en est immédiatement informé.
      </p>

      <h2 id="remboursement">8. Remboursement</h2>
      <p>
        Les demandes de remboursement sont traitées conformément à la{' '}
        <Link href="/politique-remboursement">
          politique de remboursement
        </Link>{' '}
        de K&apos;Dolcia. Chaque demande est examinée par l&apos;équipe
        K&apos;Dolcia et notifiée au client.
      </p>

      <h2 id="avis">9. Avis clients</h2>
      <p>
        Seuls les clients ayant passé une commande terminée peuvent publier un
        avis. Les avis doivent rester courtois et refléter une expérience
        réelle. K&apos;Dolcia se réserve le droit de modérer ou supprimer tout
        avis contraire aux présentes conditions.
      </p>

      <h2 id="responsabilite">10. Responsabilité</h2>
      <p>
        K&apos;Dolcia met en œuvre tous les moyens raisonnables pour assurer la
        disponibilité et la sécurité de la plateforme, sans garantie
        d&apos;absence totale d&apos;interruption ou d&apos;erreur.
      </p>
      <p>
        K&apos;Dolcia ne peut être tenue responsable des dommages indirects
        résultant de l&apos;utilisation de la plateforme, ni du contenu publié
        par les vendeurs.
      </p>

      <h2 id="modification">11. Modification des CGV</h2>
      <p>
        K&apos;Dolcia peut modifier les présentes CGV à tout moment. Les
        modifications entrent en vigueur dès leur publication. Le client est
        invité à consulter régulièrement cette page.
      </p>

      <h2 id="droit">12. Droit applicable</h2>
      <p>
        Les présentes CGV sont régies par le <strong>droit malien</strong>. En
        cas de litige, une solution amiable sera recherchée en priorité. À
        défaut, les tribunaux compétents de Bamako seront saisis.
      </p>
      <hr />
      <p className="text-sm text-ink-500">
        Pour toute question relative aux présentes CGV, contactez-nous via la
        page <Link href="/contact">Contact</Link>.
      </p>
    </LegalLayout>
  )
}