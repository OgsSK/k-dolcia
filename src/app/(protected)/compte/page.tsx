import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { io } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { signOutAction } from '@/actions/auth'

export const metadata: Metadata = {
  title: 'Mon compte',
}

// Autorise explicitement cette route à bloquer la navigation
export const instant = false

export default async function AccountPage() {
  // Suspend le pré-rendu avant toute lecture d'horloge ou de cookies
  await io()

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect('/connexion')

  const { data: profile } = await supabase
    .from('user_profiles')
    .select('*')
    .eq('id', user.id)
    .single()

  if (!profile) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10">
        <p className="text-red-600">Profil introuvable</p>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-chocolate-900">Mon compte</h1>
        <p className="text-sm text-gray-600">
          Vos informations personnelles et préférences
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Informations personnelles</CardTitle>
          <CardDescription>Vos données de profil</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <p className="text-xs text-gray-500 mb-1">Nom complet</p>
            <p className="font-medium text-chocolate-900">
              {profile.first_name} {profile.last_name}
            </p>
          </div>
          <div>
            <p className="text-xs text-gray-500 mb-1">Email</p>
            <p className="font-medium text-chocolate-900">{profile.email}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500 mb-1">Téléphone</p>
            <p className="font-medium text-chocolate-900">
              {profile.phone ?? 'Non renseigné'}
            </p>
          </div>
          <div>
            <p className="text-xs text-gray-500 mb-1">Rôle</p>
            <Badge variant="default" className="capitalize">
              {profile.role}
            </Badge>
          </div>
        </CardContent>
      </Card>

      <form action={signOutAction}>
        <Button type="submit" variant="outline">
          Se déconnecter
        </Button>
      </form>
    </div>
  )
}