// src/app/livreur/compte/page.tsx

import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { ArrowLeft, UserCog } from 'lucide-react'
import { getCurrentDriver } from '@/lib/drivers/current'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  DriverProfileForm,
  DriverPasswordForm,
} from '@/components/drivers/driver-account-forms'

export const metadata: Metadata = { title: 'Mon compte livreur' }
export const instant = false

export default async function DriverAccountPage() {
  const ctx = await getCurrentDriver()
  if (!ctx) redirect('/')

  return (
    <div className="mx-auto max-w-xl px-4 pt-[calc(2rem+env(safe-area-inset-top))] pb-8 space-y-6">
      <Link
        href="/livreur"
        className="inline-flex items-center gap-1 text-sm text-berry-600 hover:underline"
      >
        <ArrowLeft className="h-4 w-4" />
        Retour à mes courses
      </Link>

      <h1 className="text-2xl font-bold text-ink-900 flex items-center gap-2">
        <UserCog className="h-6 w-6 text-berry-600" />
        Mon compte
      </h1>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Informations personnelles</CardTitle>
        </CardHeader>
        <CardContent>
          <DriverProfileForm
            initialFullName={ctx.full_name}
            initialPhone={ctx.phone}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Mot de passe</CardTitle>
        </CardHeader>
        <CardContent>
          <DriverPasswordForm />
        </CardContent>
      </Card>
    </div>
  )
}