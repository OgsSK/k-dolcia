import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { io } from 'next/cache'
import { Package } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { AdminProductActions } from '@/components/admin/admin-product-actions'

export const metadata: Metadata = { title: 'Produits — Admin' }
export const instant = false

export default async function AdminProductsPage() {
  await io()

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/connexion')

  const { data: profile } = await supabase
    .from('user_profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  if (
    !profile ||
    (profile.role !== 'admin' && profile.role !== 'super_admin')
  ) {
    redirect('/')
  }

  const { data: products } = await supabase
    .from('products')
    .select(
      `
      id, name, base_price, availability, is_active, moderation_status,
      created_at,
      product_images ( url, is_primary, display_order ),
      stores ( name, slug ),
      product_categories ( name )
    `
    )
    .order('created_at', { ascending: false })
    .limit(200)

  const items = products ?? []

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 lg:px-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink-900">Produits</h1>
        <p className="text-sm text-ink-500 mt-1">
          {items.length} produit{items.length > 1 ? 's' : ''} sur la plateforme
        </p>
      </div>

      {items.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center space-y-3">
            <Package className="h-10 w-10 text-ink-300 mx-auto" />
            <p className="text-ink-900 font-medium">Aucun produit</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {items.map((p: any) => {
            const imgs = p.product_images ?? []
            const primary =
              imgs.find((i: any) => i.is_primary)?.url ??
              [...imgs].sort(
                (a: any, b: any) => a.display_order - b.display_order
              )[0]?.url

            return (
              <Card key={p.id}>
                <CardContent className="p-4 flex items-center gap-4">
                  <div className="w-14 h-14 rounded-lg bg-cream-200 overflow-hidden shrink-0 flex items-center justify-center">
                    {primary ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={primary}
                        alt={p.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-xl">🍰</span>
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium text-ink-900 truncate">
                        {p.name}
                      </span>
                      {!p.is_active && (
                        <Badge variant="neutral" className="text-[10px]">
                          Masqué
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-ink-500 mt-0.5">
                      {p.stores?.name ?? 'Boutique supprimée'} ·{' '}
                      {p.product_categories?.name ?? 'Sans catégorie'} ·{' '}
                      {p.base_price.toLocaleString('fr-FR')} F
                    </p>
                  </div>

                  <AdminProductActions
                    productId={p.id}
                    isActive={p.is_active}
                  />
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}