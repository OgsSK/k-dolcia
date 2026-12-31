'use client'

import { useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Trash2, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { removeFavoriteByIdAction } from '@/actions/favorites'

interface FavoriteItem {
  favorite_id: string
  label: string
  subtitle?: string
  href: string
  image_url: string | null
}

interface FavoritesListProps {
  items: FavoriteItem[]
  emptyText: string
}

export function FavoritesList({ items, emptyText }: FavoritesListProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

  function handleRemove(favoriteId: string) {
    startTransition(async () => {
      await removeFavoriteByIdAction(favoriteId)
      router.refresh()
    })
  }

  if (items.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-cream-300 bg-white p-8 text-center">
        <p className="text-sm text-ink-500">{emptyText}</p>
      </div>
    )
  }

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((it) => (
        <div
          key={it.favorite_id}
          className="relative rounded-xl border border-cream-300 bg-white overflow-hidden group"
        >
          <a href={it.href} className="block">
            <div className="aspect-square bg-cream-100 overflow-hidden">
              {it.image_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={it.image_url}
                  alt={it.label}
                  className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-4xl">
                  🍰
                </div>
              )}
            </div>
            <div className="p-3">
              <p className="text-sm font-medium text-ink-900 line-clamp-2">
                {it.label}
              </p>
              {it.subtitle && (
                <p className="text-xs text-ink-500 truncate mt-0.5">
                  {it.subtitle}
                </p>
              )}
            </div>
          </a>
          <Button
            size="icon"
            variant="ghost"
            onClick={() => handleRemove(it.favorite_id)}
            disabled={isPending}
            className="absolute top-2 right-2 h-8 w-8 bg-white/90 backdrop-blur-sm text-danger-600 hover:bg-danger-50"
            aria-label="Retirer des favoris"
          >
            {isPending ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : (
              <Trash2 className="h-3.5 w-3.5" />
            )}
          </Button>
        </div>
      ))}
    </div>
  )
}