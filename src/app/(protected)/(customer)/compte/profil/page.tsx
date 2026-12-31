import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { io } from 'next/cache'
import { ArrowLeft } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { ProfileForm } from '@/components/account/profile-form'

export const metadata: Metadata = { title: 'Mon profil' }
export const instant = false

export default async function ProfilePage() {
  await io()

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/connexion')

  const { data: profile } = await supabase
    .from('user_profiles')
    .select('*')
    .eq('id', user.id)
    .single()

  if (!profile) redirect('/compte')

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 lg:py-10 space-y-6">
      <Link
        href="/compte"
        className="inline-flex items-center gap-1 text-sm text-berry-600 hover:underline"
      >
        <ArrowLeft className="h-4 w-4" />
        Retour à mon compte
      </Link>

      <div>
        <h1 className="font-serif text-2xl font-semibold text-ink-900">
          Mon profil
        </h1>
        <p className="text-sm text-ink-500 mt-1">
          Gérez vos informations personnelles
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Informations personnelles</CardTitle>
          <CardDescription>
            Ces informations sont utilisées lors de vos commandes
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ProfileForm
            initialFirstName={profile.first_name ?? ''}
            initialLastName={profile.last_name ?? ''}
            initialPhone={profile.phone ?? ''}
            email={profile.email ?? ''}
          />
        </CardContent>
      </Card>
    </div>
  )
}