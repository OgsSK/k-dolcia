// src/components/seller/product-form.tsx

'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Alert } from '@/components/ui/alert'
import { ProductImageUploader } from './product-image-uploader'
import {
  createProduct,
  updateProduct,
  type ProductState,
} from '@/actions/products'

interface Category {
  id: string
  name: string
}

interface InitialData {
  id: string
  name: string
  description: string
  category_id: string
  base_price: number
  availability: string
  preparation_minutes: number | null
  ingredients: string | null
  allergens: string | null
  image_urls: string[]
}

interface ProductFormProps {
  categories: Category[]
  initialData?: InitialData
}

// ✅ Niveau 1 : seules les 2 valeurs avec un flux réel sont sélectionnables.
//    Les 3 valeurs mortes (on_reservation, scheduled, sold_out) restent
//    valides dans le schéma Zod + l'enum DB, mais ne sont plus proposées
//    au vendeur tant que le flux n'est pas implémenté.
//    → voir Niveau 2 (on_reservation) et Niveau 3 (scheduled / sold_out).
const AVAILABILITY_OPTIONS = [
  { value: 'available', label: 'Disponible immédiatement' },
  { value: 'unavailable', label: 'Indisponible' },
] as const

export function ProductForm({ categories, initialData }: ProductFormProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const [images, setImages] = useState<string[]>(
    initialData?.image_urls ?? []
  )

  const isEdit = !!initialData

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)

    const formData = new FormData(e.currentTarget)
    const prep = formData.get('preparation_minutes') as string
    const ingr = formData.get('ingredients') as string
    const allerg = formData.get('allergens') as string

    const input = {
      name: formData.get('name') as string,
      description: formData.get('description') as string,
      category_id: formData.get('category_id') as string,
      base_price: Number(formData.get('base_price')),
      availability: formData.get('availability') as string,
      preparation_minutes: prep ? Number(prep) : undefined,
      ingredients: ingr || undefined,
      allergens: allerg || undefined,
      image_urls: images,
    }

    startTransition(async () => {
      const res: ProductState = isEdit
        ? await updateProduct(initialData!.id, input)
        : await createProduct(input)

      if (res && 'error' in res) {
        setError(res.error)
        return
      }

      if (res && 'success' in res) {
        // ✅ Après création → direct sur la page d'édition du produit
        //    où se trouve le bloc « Variantes et options »
        if (!isEdit && res.productId) {
          router.push(`/vendeur/produits/${res.productId}`)
        } else {
          router.push('/vendeur/produits')
        }
      }
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && <Alert variant="danger">{error}</Alert>}

      <div className="space-y-1.5">
        <Label htmlFor="name">Nom du produit *</Label>
        <Input
          id="name"
          name="name"
          defaultValue={initialData?.name}
          placeholder="Cookie géant chocolat"
          required
          minLength={2}
          maxLength={120}
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="description">Description *</Label>
        <Textarea
          id="description"
          name="description"
          defaultValue={initialData?.description}
          placeholder="Décrivez votre création : ingrédients principaux, texture, format..."
          required
          minLength={10}
          maxLength={2000}
          rows={4}
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="category_id">Catégorie *</Label>
          <select
            id="category_id"
            name="category_id"
            defaultValue={initialData?.category_id ?? ''}
            required
            className="flex h-10 w-full rounded-lg border border-ink-200 bg-white px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-berry-500"
          >
            <option value="">-- Choisir --</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="base_price">Prix (FCFA) *</Label>
          <Input
            id="base_price"
            name="base_price"
            type="number"
            min={0}
            step={50}
            defaultValue={initialData?.base_price ?? ''}
            placeholder="2500"
            required
          />
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="availability">Disponibilité *</Label>
          <select
            id="availability"
            name="availability"
            defaultValue={initialData?.availability ?? 'available'}
            required
            className="flex h-10 w-full rounded-lg border border-ink-200 bg-white px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-berry-500"
          >
            {AVAILABILITY_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="preparation_minutes">
            Délai de préparation (minutes)
          </Label>
          <Input
            id="preparation_minutes"
            name="preparation_minutes"
            type="number"
            min={0}
            step={5}
            defaultValue={initialData?.preparation_minutes ?? ''}
            placeholder="30"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label>Images *</Label>
        <ProductImageUploader value={images} onChange={setImages} />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="ingredients">Ingrédients (facultatif)</Label>
        <Textarea
          id="ingredients"
          name="ingredients"
          defaultValue={initialData?.ingredients ?? ''}
          placeholder="Farine, beurre, œufs, sucre, chocolat noir..."
          rows={2}
          maxLength={1000}
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="allergens">Allergènes (facultatif)</Label>
        <Input
          id="allergens"
          name="allergens"
          defaultValue={initialData?.allergens ?? ''}
          placeholder="Gluten, œufs, fruits à coque..."
          maxLength={500}
        />
      </div>

      <div className="flex gap-3">
        <Button type="submit" disabled={isPending || images.length === 0}>
          {isPending
            ? 'Enregistrement...'
            : isEdit
            ? 'Enregistrer les modifications'
            : 'Créer le produit'}
        </Button>
        <Button
          type="button"
          variant="ghost"
          onClick={() => router.push('/vendeur/produits')}
          disabled={isPending}
        >
          Annuler
        </Button>
      </div>
    </form>
  )
}