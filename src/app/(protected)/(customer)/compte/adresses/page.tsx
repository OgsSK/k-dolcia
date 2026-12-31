import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { io } from 'next/cache'
import { ArrowLeft } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card'
import { AddressesList } from '@/components/account/addresses-list'

export const metadata: Metadata = { title: 'Mes adresses' }
export const instant = false

export default async function AddressesPage() {
  await io()

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/connexion')

  const { data: addresses } = await supabase
    .from('addresses')
    .select('*')
    .eq('user_id', user.id)
    .order('is_default', { ascending: false })
    .order('created_at', { ascending: false })

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 lg:py-10 space-y-6">
      <Link
        href="/compte"
        className="inline-flex items-center gap-1 text-sm text-berry-600 hover:underline"
      >
        <ArrowLeft className="h-4 w-4" />
        Retour à mon compte
      </Link>

      <div>
        <h1 className="font-serif text-2xl font-semibold text-ink-900">
          Mes adresses
        </h1>
        <p className="text-sm text-ink-500 mt-1">
          Gérez vos adresses de livraison
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Adresses enregistrées</CardTitle>
          <CardDescription>
            Vous pourrez les sélectionner lors du paiement
          </CardDescription>
        </CardHeader>
        <CardContent>
          <AddressesList
            addresses={(addresses ?? []).map((a: any) => ({
              id: a.id,
              label: a.label,
              city: a.city,
              district: a.district,
              street: a.street,
              landmark: a.landmark,
              phone: a.phone,
              is_default: a.is_default,
              latitude: a.latitude ?? null,
              longitude: a.longitude ?? null,
              location_enabled: Boolean(a.location_enabled),
            }))}
          />
        </CardContent>
      </Card>
    </div>
  )
}