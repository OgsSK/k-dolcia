'use client'

import { useRouter } from 'next/navigation'
import { Clock, Trash2, X } from 'lucide-react'
import { useSearchHistory } from '@/hooks/use-search-history'
import {
  removeSearchHistory,
  clearSearchHistory,
} from '@/lib/search/history'

export function RecentSearches({ className }: { className?: string }) {
  const router = useRouter()
  const history = useSearchHistory()

  if (history.length === 0) return null

  return (
    <section className={className}>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="font-serif text-lg font-semibold text-ink-900">
          Recherches récentes
        </h2>
        <button
          type="button"
          onClick={clearSearchHistory}
          className="inline-flex items-center gap-1 text-xs text-ink-400 hover:text-danger-600 transition-colors"
        >
          <Trash2 className="h-3 w-3" />
          Effacer tout
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {history.map((e) => (
          <span
            key={e.q}
            className="inline-flex items-center gap-1.5 rounded-full border border-cream-300 bg-white py-1.5 pl-3 pr-1.5 text-sm text-ink-700 hover:border-berry-300 hover:text-berry-700 transition-colors"
          >
            <button
              type="button"
              onClick={() =>
                router.push(`/recherche?q=${encodeURIComponent(e.q)}`)
              }
              className="inline-flex items-center gap-1.5"
            >
              <Clock className="h-3.5 w-3.5 text-ink-400" />
              {e.q}
            </button>
            <button
              type="button"
              onClick={() => removeSearchHistory(e.q)}
              aria-label={`Retirer ${e.q}`}
              className="rounded-full p-0.5 text-ink-300 hover:bg-cream-200 hover:text-danger-600 transition-colors"
            >
              <X className="h-3 w-3" />
            </button>
          </span>
        ))}
      </div>
    </section>
  )
}