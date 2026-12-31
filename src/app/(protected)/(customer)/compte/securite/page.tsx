// src/app/(protected)/(customer)/compte/securite/page.tsx

import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { io } from 'next/cache'
import { AlertTriangle } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Alert } from '@/components/ui/alert'
import { PasswordForm } from '@/components/account/password-form'
import { ChangeEmailForm } from '@/components/account/change-email-form'
import { DeleteAccountDialog } from '@/components/account/delete-account-dialog'

export const metadata: Metadata = { title: 'Sécurité' }
export const instant = false

export default async function CompteSecuritePage({
  searchParams,
}: {
  searchParams: Promise<{ password_updated?: string }>
}) {
  await io()
  const params = await searchParams

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/connexion')

  // ✅ Détecte si l'utilisateur a déjà un mot de passe utilisable :
  //    - identité "email" (compte email/password classique)
  //    - ou flag "password_set" posé lors d'une définition précédente
  //      (utile pour les comptes Google-only qui définissent un mot de passe)
  const hasPassword = Boolean(
    user.identities?.some((i) => i.provider === 'email') ||
      (user.user_metadata as { password_set?: boolean } | undefined)
        ?.password_set === true
  )

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-bold text-ink-900">
          Sécurité &amp; compte
        </h1>
        <p className="text-sm text-ink-500 mt-1">
          Gérez votre mot de passe, votre adresse email et les paramètres
          sensibles.
        </p>
      </div>

      {params.password_updated && (
        <Alert variant="success">
          ✅ Votre mot de passe a bien été mis à jour.
        </Alert>
      )}

      {/* Mot de passe */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Mot de passe</CardTitle>
        </CardHeader>
        <CardContent>
          <PasswordForm hasPassword={hasPassword} />
        </CardContent>
      </Card>

      {/* Changement d'email */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Adresse email</CardTitle>
        </CardHeader>
        <CardContent>
          <ChangeEmailForm currentEmail={user.email ?? ''} />
        </CardContent>
      </Card>

      {/* Zone de danger */}
      <Card className="border-danger-200">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2 text-danger-900">
            <AlertTriangle className="h-4 w-4 text-danger-600" />
            Zone de danger
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-ink-600 leading-relaxed">
            Supprimer votre compte est définitif. Votre profil sera anonymisé,
            vos favoris et adresses supprimés, et vous ne pourrez plus vous
            connecter.
          </p>
          <p className="text-sm text-ink-600 leading-relaxed">
            <strong className="text-ink-900">Conservé :</strong> l&apos;historique
            de vos commandes passées (obligation légale comptable — 5 ans).
          </p>
          <DeleteAccountDialog />
        </CardContent>
      </Card>
    </div>
  )
}