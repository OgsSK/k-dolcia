'use client'

import { useMemo, useState } from 'react'
import { Search, SlidersHorizontal, Tag } from 'lucide-react'
import { Input } from '@/components/ui/input'
import {
  ProductCard,
  type ProductCardData,
} from '@/components/products/product-card'

export interface StoreProductItem extends ProductCardData {
  category_id?: string | null
  category_name?: string | null
  category_slug?: string | null
}

interface Props {
  products: StoreProductItem[]
  storeSlug: string
}

type SortKey = 'default' | 'newest' | 'price_asc' | 'price_desc'

// Nombre minimum de catégories distinctes pour afficher le filtre
const MIN_CATEGORIES_TO_SHOW = 2

export function StoreProductsSection({ products, storeSlug }: Props) {
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<SortKey>('default')
  const [onlyAvailable, setOnlyAvailable] = useState(false)
  const [category, setCategory] = useState<string>('all')

  // Catégories présentes dans la boutique + compteur
  const categories = useMemo(() => {
    const map = new Map<string, { id: string; name: string; count: number }>()
    for (const p of products) {
      const id = p.category_id ?? '__none'
      const name = p.category_name ?? 'Autres'
      const existing = map.get(id)
      if (existing) {
        existing.count += 1
      } else {
        map.set(id, { id, name, count: 1 })
      }
    }
    return [...map.values()].sort((a, b) => b.count - a.count)
  }, [products])

  const showCategoryFilter = categories.length >= MIN_CATEGORIES_TO_SHOW

  const filtered = useMemo(() => {
    let list = [...products]

    // Filtre catégorie
    if (category !== 'all') {
      list = list.filter((p) => (p.category_id ?? '__none') === category)
    }

    // Recherche texte
    const q = query.trim().toLowerCase()
    if (q) {
      list = list.filter((p) => p.name.toLowerCase().includes(q))
    }

    // Disponibilité
    if (onlyAvailable) {
      list = list.filter((p) => p.availability === 'available')
    }

    // Tri
    if (sort === 'price_asc') {
      list.sort((a, b) => a.base_price - b.base_price)
    } else if (sort === 'price_desc') {
      list.sort((a, b) => b.base_price - a.base_price)
    }
    // 'newest' / 'default' : déjà triés par created_at desc côté serveur

    return list
  }, [products, query, sort, onlyAvailable, category])

  return (
    <section className="space-y-4">
      {/* En-tête + barre d'outils */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-serif text-xl font-semibold text-ink-900">
          Nos produits ({products.length})
        </h2>

        <div className="flex flex-wrap items-center gap-2">
          {/* Recherche */}
          <div className="relative w-full sm:w-56">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Rechercher un produit..."
              className="pl-9"
            />
          </div>

          {/* Tri */}
          <div className="relative">
            <SlidersHorizontal className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as SortKey)}
              className="h-10 rounded-md border border-cream-300 bg-white pl-9 pr-3 text-sm text-ink-900 focus:outline-none focus:ring-2 focus:ring-berry-500"
            >
              <option value="default">Recommandés</option>
              <option value="newest">Nouveautés</option>
              <option value="price_asc">Prix croissant</option>
              <option value="price_desc">Prix décroissant</option>
            </select>
          </div>

          {/* Filtre dispo */}
          <label className="inline-flex items-center gap-2 rounded-md border border-cream-300 bg-white px-3 h-10 text-sm text-ink-700 cursor-pointer">
            <input
              type="checkbox"
              checked={onlyAvailable}
              onChange={(e) => setOnlyAvailable(e.target.checked)}
              className="h-4 w-4 rounded border-ink-300 text-berry-600"
            />
            Disponibles uniquement
          </label>
        </div>
      </div>

      {/* Filtre par catégories (affiché à partir de 2 catégories) */}
      {showCategoryFilter && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-400 mr-1">
            <Tag className="h-3.5 w-3.5" />
            Catégories :
          </span>

          <button
            type="button"
            onClick={() => setCategory('all')}
            className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
              category === 'all'
                ? 'border-berry-600 bg-berry-600 text-white'
                : 'border-cream-300 bg-white text-ink-700 hover:border-berry-300 hover:text-berry-600'
            }`}
          >
            Toutes ({products.length})
          </button>

          {categories.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCategory(c.id)}
              className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                category === c.id
                  ? 'border-berry-600 bg-berry-600 text-white'
                  : 'border-cream-300 bg-white text-ink-700 hover:border-berry-300 hover:text-berry-600'
              }`}
            >
              {c.name} ({c.count})
            </button>
          ))}
        </div>
      )}

      {/* Grille produits */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-cream-300 bg-cream-100 p-10 text-center">
          <p className="text-sm text-ink-500">
            Aucun produit ne correspond à votre recherche.
          </p>
          {category !== 'all' && (
            <button
              type="button"
              onClick={() => setCategory('all')}
              className="mt-3 text-xs font-medium text-berry-600 hover:underline"
            >
              Voir toutes les catégories
            </button>
          )}
        </div>
      ) : (
        <div className="grid gap-4 grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {filtered.map((p) => (
            <ProductCard
              key={p.id}
              product={{ ...p, store_slug: storeSlug }}
            />
          ))}
        </div>
      )}
    </section>
  )
}