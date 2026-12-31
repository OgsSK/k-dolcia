import type { Metadata } from 'next'
import { io } from 'next/cache'
import { LegalLayout } from '@/components/legal/legal-layout'
import { getContactInfo, deriveContactLinks } from '@/lib/settings/contact'

export const metadata: Metadata = {
  title: 'Mentions légales',
  description: "Informations légales relatives à l'éditeur de K'Dolcia",
}

export const instant = false

export default async function MentionsLegalesPage() {
  await io()
  const contact = await getContactInfo()
  const phoneLinks = deriveContactLinks(contact.phone)

  return (
    <LegalLayout title="Mentions légales" lastUpdated="29 décembre 2026">
      <h2>1. Éditeur du site</h2>
      <p>
        Le site <strong>K&apos;Dolcia</strong> est édité par{' '}
        <strong>Actoos</strong> (Entreprise Individuelle), représentée par{' '}
        <strong>Prénom Nom</strong>.
        <br />
        Bamako, Mali
        <br />
        Email : <a href={`mailto:${contact.email}`}>{contact.email}</a>
        <br />
        Téléphone : <a href={phoneLinks.tel}>{contact.phone}</a>
        <br />
        RCCM : <strong>ML-BKO-01-2026-A-05411</strong>
        <br />
        NINA / NIF : <strong>325900106010016X0014D</strong>
        <br />
        Activité principale : Programmation informatique / Services numériques
      </p>

      <h2>2. Directeur de la publication</h2>
      <p>
        Le directeur de la publication est <strong>Prénom Nom</strong>, en sa
        qualité de représentant légal de l&apos;entreprise Actoos.
      </p>

      <h2>3. Hébergement</h2>
      <p>
        La plateforme est hébergée par :
        <br />
        <strong>Vercel Inc.</strong>
        <br />
        340 S Lemon Ave #4133
        <br />
        Walnut, CA 91789, USA
        <br />
        <a href="https://vercel.com" target="_blank" rel="noopener noreferrer">
          vercel.com
        </a>
      </p>
      <p>
        Les données sont stockées par :
        <br />
        <strong>Supabase Inc.</strong>
        <br />
        <a href="https://supabase.com" target="_blank" rel="noopener noreferrer">
          supabase.com
        </a>
      </p>

      <h2>4. Propriété intellectuelle</h2>
      <p>
        La marque <strong>K&apos;Dolcia</strong>, le logo, le design de la
        plateforme ainsi que l&apos;ensemble des contenus originaux publiés par
        K&apos;Dolcia (textes, graphismes, images, code) sont la propriété
        exclusive d&apos;Actoos / K&apos;Dolcia et protégés par les lois
        applicables en matière de propriété intellectuelle.
      </p>
      <p>
        Toute reproduction, diffusion ou utilisation, même partielle, sans
        autorisation écrite préalable est interdite.
      </p>
      <p>
        Les contenus publiés par les vendeurs (photos produits, descriptions,
        logos) restent la propriété de leurs auteurs respectifs. Le vendeur
        concède à K&apos;Dolcia une licence non exclusive pour les afficher sur
        la plateforme.
      </p>

      <h2>5. Signalement de contenu</h2>
      <p>
        Si vous constatez un contenu illicite, trompeur ou contraire aux règles
        de la plateforme, merci de le signaler depuis la page{' '}
        <a href="/contact">Contact</a> ou directement sur l&apos;élément
        concerné.
      </p>

      <h2>6. Droit applicable</h2>
      <p>
        Le présent site et les présentes mentions sont régis par le{' '}
        <strong>droit malien</strong>. Tout litige relatif à leur
        interprétation ou à leur exécution relève des tribunaux compétents de
        Bamako.
      </p>
    </LegalLayout>
  )
}