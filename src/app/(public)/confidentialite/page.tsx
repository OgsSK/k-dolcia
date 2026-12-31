import type { Metadata } from 'next'
import Link from 'next/link'
import { LegalLayout } from '@/components/legal/legal-layout'

export const metadata: Metadata = {
  title: 'Politique de confidentialité',
  description:
    "Comment K'Dolcia collecte, utilise et protège vos données personnelles",
}

const TOC = [
  { id: 'responsable', label: '1. Responsable du traitement' },
  { id: 'donnees', label: '2. Données collectées' },
  { id: 'finalites', label: '3. Finalités' },
  { id: 'duree', label: '4. Durée de conservation' },
  { id: 'destinataires', label: '5. Destinataires' },
  { id: 'securite', label: '6. Sécurité' },
  { id: 'droits', label: '7. Vos droits' },
  { id: 'cookies', label: '8. Cookies' },
  { id: 'contact', label: '9. Contact' },
]

export default function ConfidentialitePage() {
  return (
    <LegalLayout
      title="Politique de confidentialité"
      lastUpdated="29 décembre 2026"
      toc={TOC}
    >
      <p>
        K&apos;Dolcia accorde une grande importance à la protection de vos
        données personnelles. La présente politique explique quelles données
        nous collectons, pourquoi et comment nous les protégeons.
      </p>

      <h2 id="responsable">1. Responsable du traitement</h2>
      <p>
        Le responsable du traitement est la société éditrice de la plateforme{' '}
        <strong>K&apos;Dolcia</strong>, dont le siège est situé à Bamako, Mali.
        Pour toute question relative à vos données, contactez-nous à{' '}
        <a href="mailto:contact@exemple.com">contact@exemple.com</a>.
      </p>

      <h2 id="donnees">2. Données collectées</h2>
      <p>Nous collectons les catégories de données suivantes :</p>
      <ul>
        <li>
          <strong>Identité</strong> : prénom, nom, date de création de compte
        </li>
        <li>
          <strong>Contact</strong> : téléphone, email, adresses de livraison
        </li>
        <li>
          <strong>Activité</strong> : historique des commandes, avis, favoris
        </li>
        <li>
          <strong>Paiement</strong> : moyen de paiement utilisé, statut de la
          transaction (aucune donnée bancaire complète n&apos;est stockée)
        </li>
        <li>
          <strong>Vendeurs</strong> : informations commerciales, documents
          justificatifs
        </li>
      </ul>

      <h2 id="finalites">3. Finalités</h2>
      <p>Vos données sont utilisées pour :</p>
      <ul>
        <li>Gérer votre compte et vous authentifier</li>
        <li>Traiter et suivre vos commandes</li>
        <li>Assurer la relation client et le support</li>
        <li>Améliorer la plateforme et l&apos;expérience utilisateur</li>
        <li>Respecter nos obligations légales et fiscales</li>
        <li>Vous envoyer des notifications liées à votre activité</li>
      </ul>

      <h2 id="duree">4. Durée de conservation</h2>
      <p>Vos données sont conservées :</p>
      <ul>
        <li>
          <strong>Compte actif</strong> : pendant la durée de votre inscription
        </li>
        <li>
          <strong>Commandes</strong> : 5 ans (obligations comptables)
        </li>
        <li>
          <strong>Documents de vérification vendeur</strong> : pendant la durée
          de la relation contractuelle + 3 ans
        </li>
        <li>
          <strong>Après suppression du compte</strong> : les données comptables
          sont conservées jusqu&apos;à expiration des obligations légales
        </li>
      </ul>

      <h2 id="destinataires">5. Destinataires</h2>
      <p>Vos données peuvent être partagées avec :</p>
      <ul>
        <li>
          <strong>Les vendeurs concernés</strong> : pour exécuter votre commande
          (nom, téléphone, adresse)
        </li>
        <li>
          <strong>Nos prestataires techniques</strong> : hébergement (Supabase),
          envoi de SMS/emails, prestataires de paiement
        </li>
        <li>
          <strong>Les autorités compétentes</strong> : si la loi l&apos;exige
        </li>
      </ul>

      <h2 id="securite">6. Sécurité</h2>
      <p>
        Nous mettons en œuvre des mesures techniques et organisationnelles
        appropriées pour protéger vos données : chiffrement, contrôle
        d&apos;accès strict, journalisation des actions sensibles, sauvegardes
        régulières.
      </p>

      <h2 id="droits">7. Vos droits</h2>
      <p>
        Conformément à la réglementation applicable, vous disposez des droits
        suivants :
      </p>
      <ul>
        <li>Droit d&apos;accès à vos données</li>
        <li>Droit de rectification</li>
        <li>Droit à l&apos;effacement</li>
        <li>Droit à la limitation du traitement</li>
        <li>Droit à la portabilité</li>
        <li>Droit d&apos;opposition</li>
      </ul>
      <p>
        Pour exercer ces droits, écrivez-nous à{' '}
        <a href="mailto:contact@exemple.com">contact@exemple.com</a>.
      </p>

      <h2 id="cookies">8. Cookies</h2>
      <p>
        K&apos;Dolcia utilise des cookies strictement nécessaires au
        fonctionnement (session, panier, préférences). Voir notre{' '}
        <Link href="/cookies">politique cookies</Link> pour plus de détails.
      </p>

      <h2 id="contact">9. Contact</h2>
      <p>
        Pour toute question ou réclamation relative à vos données personnelles,
        contactez-nous à{' '}
        <a href="mailto:contact@exemple.com">contact@exemple.com</a> ou via la
        page <Link href="/contact">Contact</Link>.
      </p>
    </LegalLayout>
  )
}