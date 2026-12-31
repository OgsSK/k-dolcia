import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { io } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { AdminCategoryForm } from '@/components/admin/admin-category-form'
import { AdminCategoriesList } from '@/components/admin/admin-categories-list'

export const metadata: Metadata = { title: 'Catégories — Admin' }
export const instant = false

export default async function AdminCategoriesPage() {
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

  const { data: categories } = await supabase
    .from('product_categories')
    .select('id, name, slug, display_order, is_active')
    .order('display_order')

  // Compter les produits par catégorie
  const { data: products } = await supabase
    .from('products')
    .select('category_id')

  const counts: Record<string, number> = {}
  for (const p of products ?? []) {
    if (p.category_id) {
      counts[p.category_id] = (counts[p.category_id] ?? 0) + 1
    }
  }

  const enriched = (categories ?? []).map((c: any) => ({
    ...c,
    products_count: counts[c.id] ?? 0,
  }))

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 lg:px-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink-900">Catégories</h1>
        <p className="text-sm text-ink-500 mt-1">
          Gérez les catégories de produits sucrés
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Nouvelle catégorie</CardTitle>
        </CardHeader>
        <CardContent>
          <AdminCategoryForm />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Catégories ({enriched.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <AdminCategoriesList categories={enriched} />
        </CardContent>
      </Card>
    </div>
  )
}