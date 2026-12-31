// src/app/livreur/activation/page.tsx

import type { Metadata } from 'next'
import { KeyRound } from 'lucide-react'
import { Alert } from '@/components/ui/alert'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { createAdminClient } from '@/lib/supabase/admin'
import { isInvitationExpired } from '@/lib/drivers/invitation'
import { AcceptInvitationForm } from '@/components/drivers/accept-invitation-form'

export const metadata: Metadata = { title: 'Activer mon compte livreur' }
export const instant = false

export default async function DriverActivationPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>
}) {
  const { token } = await searchParams

  if (!token) {
    return (
      <div className="mx-auto max-w-md px-4 py-16">
        <Alert variant="danger">
          Lien d’invitation manquant. Demandez à la boutique de vous renvoyer
          une invitation.
        </Alert>
      </div>
    )
  }

  const admin = createAdminClient()
  const { data: driver } = await admin
    .from('drivers')
    .select(
      'id, email, full_name, is_active, invite_expires_at, stores (name)'
    )
    .eq('invite_token', token)
    .maybeSingle()

  if (!driver) {
    return (
      <div className="mx-auto max-w-md px-4 py-16">
        <Alert variant="danger">
          Lien invalide ou déjà utilisé. Si vous avez déjà activé votre compte,
          connectez-vous.
        </Alert>
      </div>
    )
  }

  if (driver.is_active) {
    return (
      <div className="mx-auto max-w-md px-4 py-16">
        <Alert variant="success">
          Ce compte est déjà activé. Vous pouvez vous connecter.
        </Alert>
      </div>
    )
  }

  if (isInvitationExpired(driver.invite_expires_at)) {
    return (
      <div className="mx-auto max-w-md px-4 py-16">
        <Alert variant="danger">
          Ce lien d’invitation a expiré. Demandez à la boutique de vous en
          renvoyer un nouveau.
        </Alert>
      </div>
    )
  }

  const storeName = (driver.stores as any)?.name ?? 'votre boutique'

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <KeyRound className="h-5 w-5 text-berry-600" />
            Activer mon compte livreur
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-ink-600">
            Bonjour {driver.full_name || driver.email},{' '}
            <strong>{storeName}</strong> vous invite à rejoindre la plateforme
            en tant que livreur. Choisissez un mot de passe pour activer votre
            compte.
          </p>

          <AcceptInvitationForm token={token} email={driver.email} />
        </CardContent>
      </Card>
    </div>
  )
}