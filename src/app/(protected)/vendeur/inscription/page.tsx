// src/app/(protected)/vendeur/inscription/page.tsx

import type { Metadata } from 'next'
import { getPublicCommissionRate } from '@/lib/commission/public-rate'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { io } from 'next/cache'
import {
  ArrowLeft,
  ArrowRight,
  Clock,
  HelpCircle,
  ShieldCheck,
  Sparkles,
  Store,
  TrendingUp,
} from 'lucide-react'
import { createClient, getCurrentUser } from '@/lib/supabase/server'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Alert } from '@/components/ui/alert'
import { SellerSignupForm } from '@/components/seller/seller-signup-form'

export const metadata: Metadata = {
  title: 'Devenir vendeur',
  description:
    "Rejoignez la marketplace du sucré au Mali et recevez vos premières commandes sur K'Dolcia.",
}

export const instant = false

export default async function SellerSignupPage() {
  await io()

  const supabase = await createClient()
  const user = await getCurrentUser()

  if (!user) redirect('/connexion')

  const { data: seller } = await supabase
    .from('seller_profiles')
    .select('id, status, deleted_at, rejected_reason')
    .eq('user_id', user.id)
    .maybeSingle()

  // ✅ Garde : on redirige vers /vendeur uniquement si le dossier est
  //    vraiment actif (approved / en examen / suspendu). Un compte
  //    `rejected` ou `draft` DOIT pouvoir accéder au formulaire pour
  //    soumettre une nouvelle candidature.
  if (
    seller &&
    !seller.deleted_at &&
    seller.status !== 'rejected' &&
    seller.status !== 'draft'
  ) {
    redirect('/vendeur')
  }

  const commissionRate: number | null = await getPublicCommissionRate()

  const isDowngraded = Boolean(seller?.deleted_at)
  const isRejected =
    Boolean(seller) && !seller?.deleted_at && seller?.status === 'rejected'
  const isReapplication = isDowngraded || isRejected

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 lg:px-8 lg:py-12">
      {/* Breadcrumb + Retour */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <nav className="text-sm text-ink-500" aria-label="Fil d'Ariane">
          <Link href="/" className="hover:text-berry-600 transition-colors">
            Accueil
          </Link>
          <span className="mx-2 text-ink-300">/</span>
          <Link
            href="/compte"
            className="hover:text-berry-600 transition-colors"
          >
            Mon compte
          </Link>
          <span className="mx-2 text-ink-300">/</span>
          <span className="text-ink-900" aria-current="page">
            {isReapplication ? 'Redevenir vendeur' : 'Devenir vendeur'}
          </span>
        </nav>

        <Link
          href="/compte"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-600 hover:text-berry-600 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Retour
        </Link>
      </div>

      {/* ✅ Bandeau contextuel : vendeur downgradé (dernière boutique supprimée) */}
      {isDowngraded && seller?.deleted_at && (
        <div className="mb-6 rounded-lg border border-cream-300 bg-cream-100 p-4 text-sm text-ink-700">
          Vous avez supprimé votre dernière boutique le{' '}
          {new Date(seller.deleted_at).toLocaleDateString('fr-FR')}. Vous êtes
          redevenu client. Remplissez ce formulaire pour redevenir vendeur.
        </div>
      )}

      {/* ✅ Bandeau contextuel : candidature refusée */}
      {isRejected && (
        <div className="mb-6">
          <Alert variant="danger">
            <p>
              Votre précédente candidature a été refusée.
              {seller?.rejected_reason && (
                <>
                  {' '}
                  Motif : <strong>{seller.rejected_reason}</strong>.
                </>
              )}
            </p>
            <p className="text-sm mt-1">
              Vous pouvez corriger les informations et soumettre une nouvelle
              candidature ci-dessous.
            </p>
          </Alert>
        </div>
      )}

      {/* Header */}
      <header className="mb-10 max-w-2xl">
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-ink-900 tracking-tight">
          {isReapplication
            ? 'Redevenir vendeur sur K\u2019Dolcia'
            : "Devenir vendeur sur K'Dolcia"}
        </h1>
        <p className="mt-3 text-base text-ink-500 leading-relaxed">
          {isReapplication
            ? 'Remplissez ce formulaire pour soumettre une nouvelle candidature.'
            : 'Rejoignez la marketplace du sucré au Mali et recevez vos premières commandes.'}
        </p>
      </header>

      <div className="grid gap-8 lg:grid-cols-[1fr_360px] lg:items-start">
        {/* Formulaire */}
        <div>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Votre candidature</CardTitle>
              <p className="text-sm text-ink-500">
                Tous les champs marqués{' '}
                <span className="text-berry-600 font-medium">*</span> sont
                obligatoires
              </p>
            </CardHeader>
            <CardContent>
              <SellerSignupForm />
            </CardContent>
          </Card>
        </div>

        {/* Colonne latérale */}
        <aside className="space-y-4 lg:sticky lg:top-24">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                Pourquoi vendre sur K&apos;Dolcia ?
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex items-start gap-2.5">
                <Store className="h-4 w-4 text-berry-600 shrink-0 mt-0.5" />
                <p className="text-ink-700">
                  Une vitrine dédiée à votre univers sucré, accessible 24h/24.
                </p>
              </div>
              <div className="flex items-start gap-2.5">
                <TrendingUp className="h-4 w-4 text-berry-600 shrink-0 mt-0.5" />
                <p className="text-ink-700">
                  Des clients locaux qui cherchent activement des douceurs à
                  Bamako.
                </p>
              </div>
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="h-4 w-4 text-berry-600 shrink-0 mt-0.5" />
                <p className="text-ink-700">
                  Paiement sécurisé et versements suivis depuis votre espace.
                </p>
              </div>
              <div className="flex items-start gap-2.5">
                <Sparkles className="h-4 w-4 text-berry-600 shrink-0 mt-0.5" />
                <p className="text-ink-700">
                  Accompagnement humain de notre équipe à chaque étape.
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Comment ça marche ?</CardTitle>
            </CardHeader>
            <CardContent>
              <ol className="space-y-3 text-sm">
                <li className="flex gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-berry-50 text-berry-600 text-xs font-semibold">
                    1
                  </span>
                  <div>
                    <p className="font-medium text-ink-900">
                      Envoyez votre candidature
                    </p>
                    <p className="text-xs text-ink-500 mt-0.5">
                      Quelques informations sur votre activité et votre
                      boutique.
                    </p>
                  </div>
                </li>
                <li className="flex gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-berry-50 text-berry-600 text-xs font-semibold">
                    2
                  </span>
                  <div>
                    <p className="font-medium text-ink-900">
                      Validation sous 48h
                    </p>
                    <p className="text-xs text-ink-500 mt-0.5">
                      Notre équipe examine votre dossier et vous notifie.
                    </p>
                  </div>
                </li>
                <li className="flex gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-berry-50 text-berry-600 text-xs font-semibold">
                    3
                  </span>
                  <div>
                    <p className="font-medium text-ink-900">
                      Créez votre boutique
                    </p>
                    <p className="text-xs text-ink-500 mt-0.5">
                      Logo, bannière, description, zones de livraison…
                    </p>
                  </div>
                </li>
                <li className="flex gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-berry-50 text-berry-600 text-xs font-semibold">
                    4
                  </span>
                  <div>
                    <p className="font-medium text-ink-900">
                      Recevez vos commandes
                    </p>
                    <p className="text-xs text-ink-500 mt-0.5">
                      Publiez vos produits et commencez à vendre.
                    </p>
                  </div>
                </li>
              </ol>

              {commissionRate !== null && (
                <div className="mt-4 rounded-lg border border-cream-300 bg-cream-100 p-3 text-xs text-ink-600">
                  <p className="flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-ink-400" />
                    Commission standard actuelle :{' '}
                    <strong className="text-ink-900">
                      {commissionRate} %
                    </strong>{' '}
                    sur les ventes.{' '}
                    <Link
                      href="/cgv-vendeur"
                      className="text-berry-600 hover:underline"
                    >
                      Détails
                    </Link>
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4 space-y-2 text-sm">
              <p className="flex items-center gap-1.5 font-medium text-ink-900">
                <HelpCircle className="h-4 w-4 text-ink-400" />
                Des questions ?
              </p>
              <p className="text-ink-600 leading-relaxed">
                Consultez la{' '}
                <Link
                  href="/faq-vendeur"
                  className="text-berry-600 hover:underline font-medium"
                >
                  FAQ vendeur
                </Link>{' '}
                ou nos{' '}
                <Link
                  href="/cgv-vendeur"
                  className="text-berry-600 hover:underline font-medium"
                >
                  conditions vendeur
                </Link>
                .
              </p>
              <Link
                href="/contact"
                className="inline-flex items-center gap-1 text-sm font-medium text-berry-600 hover:text-berry-700 transition-colors"
              >
                Contacter l&apos;équipe
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  )
}