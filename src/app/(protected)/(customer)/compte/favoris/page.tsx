import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { io } from 'next/cache'
import { ArrowLeft } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { FavoritesList } from '@/components/account/favorites-list'

export const metadata: Metadata = { title: 'Mes favoris' }
export const instant = false

export default async function FavoritesPage() {
  await io()

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/connexion')

  const { data: favorites } = await supabase
    .from('favorites')
    .select(
      `
      id, product_id, store_id,
      products ( id, slug, name, base_price, product_images ( url, is_primary, display_order ),
                 stores ( name ) ),
      stores ( id, slug, name, logo_url, city, district )
    `
    )
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })

  const productItems = (favorites ?? [])
    .filter((f: any) => f.product_id && f.products)
    .map((f: any) => {
      const imgs = f.products.product_images ?? []
      const primary =
        imgs.find((i: any) => i.is_primary)?.url ??
        [...imgs].sort(
          (a: any, b: any) => a.display_order - b.display_order
        )[0]?.url ??
        null

      return {
        favorite_id: f.id,
        label: f.products.name,
        subtitle: f.products.stores?.name,
        href: `/produits/${f.products.slug}`,
        image_url: primary,
      }
    })

  const storeItems = (favorites ?? [])
    .filter((f: any) => f.store_id && f.stores)
    .map((f: any) => ({
      favorite_id: f.id,
      label: f.stores.name,
      subtitle: [f.stores.district, f.stores.city]
        .filter(Boolean)
        .join(', '),
      href: `/boutiques/${f.stores.slug}`,
      image_url: f.stores.logo_url,
    }))

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 lg:py-10 space-y-6">
      <Link
        href="/compte"
        className="inline-flex items-center gap-1 text-sm text-berry-600 hover:underline"
      >
        <ArrowLeft className="h-4 w-4" />
        Retour à mon compte
      </Link>

      <div>
        <h1 className="font-serif text-2xl font-semibold text-ink-900">
          Mes favoris
        </h1>
        <p className="text-sm text-ink-500 mt-1">
          Vos produits et boutiques enregistrés
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Produits favoris ({productItems.length})
          </CardTitle>
          <CardDescription>
            Vos desserts préférés, prêts à commander
          </CardDescription>
        </CardHeader>
        <CardContent>
          <FavoritesList
            items={productItems}
            emptyText="Vous n'avez encore aucun produit en favori. Cliquez sur le cœur d'une fiche produit pour l'enregistrer."
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Boutiques favorites ({storeItems.length})
          </CardTitle>
          <CardDescription>
            Les pâtissiers que vous suivez
          </CardDescription>
        </CardHeader>
        <CardContent>
          <FavoritesList
            items={storeItems}
            emptyText="Vous ne suivez encore aucune boutique."
          />
        </CardContent>
      </Card>
    </div>
  )
}