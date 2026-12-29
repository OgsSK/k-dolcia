import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { io } from 'next/cache'
import { createPublicClient } from '@/lib/supabase/public'
import { Card, CardContent } from '@/components/ui/card'

export const metadata: Metadata = {
  title: 'Catégories',
  description: 'Toutes les catégories de produits sucrés sur K\'Dolcia',
}

export const instant = false

export default async function CategoriesPage() {
  await io()

  const supabase = createPublicClient()
  const { data: categories } = await supabase
    .from('product_categories')
    .select('id, name, slug')
    .eq('is_active', true)
    .order('display_order')

  if (!categories || categories.length === 0) {
    redirect('/')
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 lg:px-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-chocolate-900">Catégories</h1>
        <p className="text-gray-600 mt-2">
          Explorez toutes les familles de douceurs disponibles
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map((cat) => (
          <Link key={cat.id} href={`/categories/${cat.slug}`}>
            <Card className="hover:shadow-md hover:border-chocolate-300 transition-all">
              <CardContent className="p-5 flex items-center gap-3">
                <div className="w-11 h-11 rounded-lg bg-chocolate-50 flex items-center justify-center text-chocolate-600 text-xl">
                  🍰
                </div>
                <span className="font-medium text-chocolate-900">{cat.name}</span>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  )
}