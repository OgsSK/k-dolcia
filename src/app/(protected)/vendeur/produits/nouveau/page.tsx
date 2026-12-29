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
import { ProductForm } from '@/components/seller/product-form'

export const metadata: Metadata = {
  title: 'Nouveau produit',
}

export const instant = false

export default async function NewProductPage() {
  await io()

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/connexion')

  const { data: seller } = await supabase
    .from('seller_profiles')
    .select('id, status')
    .eq('user_id', user.id)
    .maybeSingle()

  if (!seller || seller.status !== 'approved') redirect('/vendeur')

  const { data: categories } = await supabase
    .from('product_categories')
    .select('id, name')
    .eq('is_active', true)
    .order('display_order')

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-chocolate-900">
          Nouveau produit
        </h1>
        <p className="text-sm text-gray-600 mt-1">
          Ajoutez une nouvelle création à votre catalogue
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Informations du produit</CardTitle>
          <CardDescription>
            Tous les champs marqués * sont obligatoires
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ProductForm categories={categories ?? []} />
        </CardContent>
      </Card>
    </div>
  )
}