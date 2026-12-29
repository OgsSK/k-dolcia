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
import { SellerSignupForm } from '@/components/seller/seller-signup-form'

export const metadata: Metadata = {
  title: 'Devenir vendeur',
}

export const instant = false

export default async function SellerSignupPage() {
  await io()

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect('/connexion')

  // Déjà vendeur ? → dashboard
  const { data: seller } = await supabase
    .from('seller_profiles')
    .select('id')
    .eq('user_id', user.id)
    .maybeSingle()

  if (seller) redirect('/vendeur')

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-chocolate-900">
          Devenir vendeur sur K&apos;Dolcia
        </h1>
        <p className="mt-1 text-sm text-gray-600">
          Rejoignez la marketplace du sucré au Mali et recevez vos premières
          commandes.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Votre candidature</CardTitle>
          <CardDescription>
            Tous les champs marqués * sont obligatoires
          </CardDescription>
        </CardHeader>
        <CardContent>
          <SellerSignupForm />
        </CardContent>
      </Card>
    </div>
  )
}