import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { io } from 'next/cache'
import { Plus, Edit } from 'lucide-react'
import { createClient, getCurrentUser } from '@/lib/supabase/server'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'

export const metadata: Metadata = {
  title: 'Mes produits',
}

export const instant = false

const availabilityLabels: Record<string, string> = {
  available: 'Disponible',
  on_reservation: 'Sur réservation',
  scheduled: 'Programmé',
  unavailable: 'Indisponible',
  sold_out: 'Épuisé',
}

const availabilityVariants: Record<
  string,
  'success' | 'warning' | 'default' | 'danger'
> = {
  available: 'success',
  on_reservation: 'warning',
  scheduled: 'warning',
  unavailable: 'default',
  sold_out: 'danger',
}

export default async function ProductsListPage() {
  await io()

  const supabase = await createClient()
  const user = await getCurrentUser()
  if (!user) redirect('/connexion')

  const { data: seller } = await supabase
    .from('seller_profiles')
    .select('id, status')
    .eq('user_id', user.id)
    .maybeSingle()

  if (!seller || seller.status !== 'approved') redirect('/vendeur')

  const { data: store } = await supabase
    .from('stores')
    .select('id')
    .eq('seller_id', seller.id)
    .is('deleted_at', null) // ✅ filtre les boutiques soft-deleted
    .maybeSingle()

  if (!store) redirect('/vendeur')

  const { data: products } = await supabase
    .from('products')
    .select(
      `
      id, name, description, base_price, availability,
      created_at,
      product_images ( url, is_primary, display_order )
    `
    )
    .eq('store_id', store.id)
    .eq('is_active', true)
    .order('created_at', { ascending: false })

  const productCount = products?.length ?? 0

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-ink-900">Mes produits</h1>
          <p className="text-sm text-ink-500 mt-1">
            {productCount} produit{productCount > 1 ? 's' : ''} dans votre
            catalogue
          </p>
        </div>
        <Button asChild>
          <Link href="/vendeur/produits/nouveau">
            <Plus className="h-4 w-4" />
            Nouveau produit
          </Link>
        </Button>
      </div>

      {productCount === 0 ? (
        <Card>
          <CardContent className="py-16 text-center space-y-3">
            <p className="text-ink-900 font-medium">
              Aucun produit pour le moment
            </p>
            <p className="text-sm text-ink-500">
              Ajoutez votre première création pour commencer à vendre.
            </p>
            <Button asChild className="mt-4">
              <Link href="/vendeur/produits/nouveau">
                <Plus className="h-4 w-4" />
                Créer mon premier produit
              </Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {products!.map((product) => {
            const imgs = product.product_images ?? []
            const primaryImg =
              imgs.find((i: any) => i.is_primary)?.url ??
              [...imgs].sort(
                (a: any, b: any) => a.display_order - b.display_order
              )[0]?.url

            return (
              <Card key={product.id}>
                <CardContent className="p-4 flex gap-4">
                  <div className="w-20 h-20 rounded-lg bg-cream-100 shrink-0 overflow-hidden flex items-center justify-center">
                    {primaryImg ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={primaryImg}
                        alt={product.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-2xl">🍰</span>
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <h3 className="font-medium text-ink-900 truncate">
                      {product.name}
                    </h3>
                    <p className="text-sm text-ink-500 truncate">
                      {product.description}
                    </p>
                    <div className="flex items-center gap-2 mt-2 flex-wrap">
                      <span className="font-semibold text-berry-700">
                        {product.base_price.toLocaleString('fr-FR')} FCFA
                      </span>
                      <Badge
                        variant={
                          availabilityVariants[product.availability] ??
                          'default'
                        }
                      >
                        {availabilityLabels[product.availability] ??
                          product.availability}
                      </Badge>
                    </div>
                  </div>

                  <div className="flex gap-1 shrink-0 items-start">
                    <Button asChild variant="ghost" size="icon">
                      <Link
                        href={`/vendeur/produits/${product.id}`}
                        aria-label="Modifier"
                      >
                        <Edit className="h-4 w-4" />
                      </Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}