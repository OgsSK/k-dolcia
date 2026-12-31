import type { Metadata } from 'next'
import Link from 'next/link'
import { LegalLayout } from '@/components/legal/legal-layout'

export const metadata: Metadata = {
  title: 'Politique cookies',
  description: "Utilisation des cookies sur la plateforme K'Dolcia",
}

export default function CookiesPage() {
  return (
    <LegalLayout
      title="Politique cookies"
      lastUpdated="29 décembre 2026"
    >
      <h2>1. Qu&apos;est-ce qu&apos;un cookie ?</h2>
      <p>
        Un cookie est un petit fichier texte déposé sur votre appareil lors de
        la visite d&apos;un site web. Il permet au site de se souvenir de vos
        actions et préférences.
      </p>

      <h2>2. Cookies utilisés par K&apos;Dolcia</h2>
      <p>
        K&apos;Dolcia utilise uniquement des cookies{' '}
        <strong>strictement nécessaires</strong> au fonctionnement de la
        plateforme :
      </p>
      <table>
        <thead>
          <tr>
            <th>Cookie</th>
            <th>Finalité</th>
            <th>Durée</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Session d&apos;authentification</td>
            <td>Maintenir votre connexion</td>
            <td>7 jours</td>
          </tr>
          <tr>
            <td>Panier</td>
            <td>Conserver votre panier</td>
            <td>Session</td>
          </tr>
          <tr>
            <td>Préférences d&apos;affichage</td>
            <td>Mémoriser vos préférences</td>
            <td>1 an</td>
          </tr>
        </tbody>
      </table>
      <p>
        Nous n&apos;utilisons{' '}
        <strong>aucun cookie publicitaire ou de tracking</strong> tiers.
      </p>

      <h2>3. Gestion</h2>
      <p>
        Vous pouvez à tout moment supprimer ou bloquer les cookies depuis les
        paramètres de votre navigateur. Le blocage des cookies strictement
        nécessaires peut empêcher le fonctionnement normal du site (connexion,
        panier).
      </p>
      <p>
        Pour plus d&apos;informations sur les cookies et sur la manière de les
        gérer, consultez le site de la CNIL (
        <a
          href="https://www.cnil.fr/fr/cookies-et-autres-traceurs"
          target="_blank"
          rel="noopener noreferrer"
        >
          cnil.fr
        </a>
        ).
      </p>

      <h2>4. Contact</h2>
      <p>
        Pour toute question relative aux cookies, écrivez-nous à{' '}
        <a href="mailto:contact@exemple.com">contact@exemple.com</a> ou consultez
        notre{' '}
        <Link href="/confidentialite">politique de confidentialité</Link>.
      </p>
    </LegalLayout>
  )
}