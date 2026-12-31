'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Save, Trash2, Loader2, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Alert } from '@/components/ui/alert'
import { cn } from '@/lib/utils'
import {
  updateCategoryAction,
  toggleCategoryAction,
  deleteCategoryAction,
} from '@/actions/admin-categories'

interface Category {
  id: string
  name: string
  slug: string
  display_order: number
  is_active: boolean
  products_count: number
}

interface Props {
  categories: Category[]
}

export function AdminCategoriesList({ categories }: Props) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [editingId, setEditingId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  function handleToggle(id: string, active: boolean) {
    setError(null)
    startTransition(async () => {
      const res = await toggleCategoryAction(id, active)
      if (res && 'error' in res) setError(res.error)
      else router.refresh()
    })
  }

  function handleDelete(id: string) {
    setError(null)
    startTransition(async () => {
      const res = await deleteCategoryAction(id)
      if (res && 'error' in res) setError(res.error)
      else router.refresh()
    })
  }

  function handleUpdate(id: string, e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    const fd = new FormData(e.currentTarget)

    startTransition(async () => {
      const res = await updateCategoryAction(id, {
        name: fd.get('name'),
        slug: fd.get('slug'),
        display_order: Number(fd.get('display_order')),
        is_active: true,
      })
      if (res && 'error' in res) setError(res.error)
      else {
        setEditingId(null)
        router.refresh()
      }
    })
  }

  if (categories.length === 0) {
    return (
      <p className="text-sm text-ink-400 text-center py-4">
        Aucune catégorie
      </p>
    )
  }

  return (
    <div className="space-y-3">
      {error && <Alert variant="danger">{error}</Alert>}

      {categories.map((c) =>
        editingId === c.id ? (
          <form
            key={c.id}
            onSubmit={(e) => handleUpdate(c.id, e)}
            className="space-y-3 p-4 rounded-lg border border-berry-300 bg-berry-50"
          >
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <Input name="name" defaultValue={c.name} required />
              </div>
              <Input
                name="display_order"
                type="number"
                defaultValue={c.display_order}
                min={0}
              />
            </div>
            <Input name="slug" defaultValue={c.slug} required />
            <div className="flex gap-2">
              <Button type="submit" size="sm" disabled={isPending}>
                <Save className="h-4 w-4" /> Enregistrer
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setEditingId(null)}
                disabled={isPending}
              >
                <X className="h-4 w-4" /> Annuler
              </Button>
            </div>
          </form>
        ) : (
          <div
            key={c.id}
            className={cn(
              'flex items-center gap-3 p-3 rounded-lg border bg-white',
              c.is_active ? 'border-cream-300' : 'border-cream-300 opacity-60'
            )}
          >
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-medium text-ink-900">{c.name}</span>
                {!c.is_active && (
                  <Badge variant="neutral" className="text-[10px]">
                    Inactive
                  </Badge>
                )}
              </div>
              <p className="text-xs text-ink-500 mt-0.5">
                /{c.slug} · ordre {c.display_order} ·{' '}
                {c.products_count} produit{c.products_count > 1 ? 's' : ''}
              </p>
            </div>

            <label className="inline-flex items-center gap-1.5 cursor-pointer text-xs text-ink-600 shrink-0">
              <input
                type="checkbox"
                checked={c.is_active}
                onChange={(e) => handleToggle(c.id, e.target.checked)}
                disabled={isPending}
                className="h-4 w-4 accent-berry-600"
              />
              Active
            </label>

            <Button
              size="icon"
              variant="ghost"
              onClick={() => setEditingId(c.id)}
              disabled={isPending}
              aria-label="Modifier"
            >
              <Save className="h-4 w-4" />
            </Button>

            <Button
              size="icon"
              variant="ghost"
              onClick={() => handleDelete(c.id)}
              disabled={isPending}
              className="text-danger-600 hover:bg-danger-50"
              aria-label="Supprimer"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        )
      )}
    </div>
  )
}