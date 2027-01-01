// src/app/(protected)/admin/apparence/page.tsx

import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { io } from 'next/cache'
import { Palette } from 'lucide-react'
import { createClient, getCurrentUser } from '@/lib/supabase/server'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { HeroSettingsForm } from '@/components/admin/hero-settings-form'
import { getHeroSettings } from '@/lib/hero/get-hero-settings'

export const metadata: Metadata = { title: 'Apparence — Admin' }
export const instant = false

export default async function AdminAppearancePage() {
  await io()
  const supabase = await createClient()
  const user = await getCurrentUser()
  if (!user) redirect('/connexion')

  const { data: profile } = await supabase
    .from('user_profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  if (!profile || (profile.role !== 'admin' && profile.role !== 'super_admin')) {
    redirect('/')
  }

  const hero = await getHeroSettings()

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 space-y-6">
      <div className="flex items-center gap-3">
        <Palette className="h-6 w-6 text-berry-600" />
        <div>
          <h1 className="text-2xl font-bold text-ink-900">Apparence</h1>
          <p className="text-sm text-ink-500 mt-1">
            Contenu de la page d&apos;accueil
          </p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Hero de la page d&apos;accueil
          </CardTitle>
          <CardDescription>
            Le premier bloc que voient les visiteurs en arrivant sur
            K&apos;Dolcia. Image, titre, sous-titre et boutons d&apos;action.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <HeroSettingsForm initial={hero} />
        </CardContent>
      </Card>
    </div>
  )
}