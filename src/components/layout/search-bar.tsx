'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useRouter } from 'next/navigation'
import {
  Clock,
  Search,
  Trash2,
  X,
  Loader2,
  Store as StoreIcon,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { useSearchHistory } from '@/hooks/use-search-history'
import {
  addSearchHistory,
  removeSearchHistory,
  clearSearchHistory,
} from '@/lib/search/history'
import { useDebounce } from '@/hooks/use-debounce'
import { type SuggestionsResult } from '@/actions/search'

interface SearchBarProps {
  className?: string
  placeholder?: string
  hideSuggestions?: boolean
}

// Wrapping sûr pour ne jamais crasher sur iOS private mode / quota
function safe(fn: () => void) {
  try {
    fn()
  } catch {
    // ignore localStorage errors
  }
}

export function SearchBar({
  className,
  placeholder = 'Rechercher un dessert, une boutique...',
  hideSuggestions = false,
}: SearchBarProps) {
  const router = useRouter()
  const history = useSearchHistory()

  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const [loading, setLoading] = useState(false)
  const [results, setResults] = useState<SuggestionsResult | null>(null)
  const [mounted, setMounted] = useState(false)
  const [isMobile, setIsMobile] = useState(false)
  const [dropdownStyle, setDropdownStyle] = useState<React.CSSProperties | null>(
    null
  )

  const rootRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const dropdownRef = useRef<HTMLDivElement>(null)

  const trimmed = q.trim()
  const debounced = useDebounce(trimmed, 250)

  useEffect(() => {
    setMounted(true)
    setIsMobile(window.innerWidth < 768)

    function onResize() {
      setIsMobile(window.innerWidth < 768)
    }
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  // ===== Suggestions DB (debounced) =====
  useEffect(() => {
    if (hideSuggestions) return
    if (debounced.length < 2) {
      setResults(null)
      setLoading(false)
      return
    }
    let cancelled = false
    setLoading(true)

    fetch(`/api/search/suggestions?q=${encodeURIComponent(debounced)}`)
      .then((r) => r.json() as Promise<SuggestionsResult>)
      .then((res) => {
        if (cancelled) return
        setResults(res)
        setLoading(false)
      })
      .catch((err) => {
        console.error('[SearchBar] suggestions error:', err)
        if (cancelled) return
        setResults({ products: [], stores: [] })
        setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [debounced, hideSuggestions])

  // ===== Position du dropdown (portal → calcul manuel) =====
  useEffect(() => {
    if (!open) {
      setDropdownStyle(null)
      return
    }

    function update() {
      if (!inputRef.current) return
      const rect = inputRef.current.getBoundingClientRect()
      const mobile = window.innerWidth < 768

      if (mobile) {
        setDropdownStyle({
          position: 'fixed',
          top: 72,
          left: 12,
          right: 12,
          zIndex: 9999,
        })
      } else {
        setDropdownStyle({
          position: 'fixed',
          top: rect.bottom + 8,
          left: rect.left,
          width: rect.width,
          zIndex: 9999,
        })
      }
    }

    update()
    window.addEventListener('resize', update)
    window.addEventListener('scroll', update, true)

    return () => {
      window.removeEventListener('resize', update)
      window.removeEventListener('scroll', update, true)
    }
  }, [open])

  // ===== Outside click (pointerdown = mouse + touch) =====
  useEffect(() => {
    if (!open) return
    function onDown(e: PointerEvent) {
      const target = e.target as Node
      const inInput = rootRef.current?.contains(target)
      const inDropdown = dropdownRef.current?.contains(target)
      if (!inInput && !inDropdown) {
        setOpen(false)
        setActive(-1)
      }
    }
    document.addEventListener('pointerdown', onDown)
    return () => document.removeEventListener('pointerdown', onDown)
  }, [open])

  useEffect(() => {
    setActive(-1)
  }, [q])

  // ===== Flat items for keyboard nav =====
  type Item =
    | { type: 'submit'; q: string }
    | { type: 'history'; q: string }
    | { type: 'product'; product: SuggestionsResult['products'][number] }
    | { type: 'store'; store: SuggestionsResult['stores'][number] }

  const items = useMemo<Item[]>(() => {
    const list: Item[] = []
    if (trimmed) list.push({ type: 'submit', q: trimmed })

    if (results) {
      for (const p of results.products) {
        list.push({ type: 'product', product: p })
      }
      for (const s of results.stores) {
        list.push({ type: 'store', store: s })
      }
    }

    const lower = trimmed.toLowerCase()
    const matchedHistory = lower
      ? history.filter((e) => e.q.toLowerCase().includes(lower))
      : history
    for (const e of matchedHistory) {
      if (lower && e.q.toLowerCase() === lower) continue
      list.push({ type: 'history', q: e.q })
    }
    return list
  }, [trimmed, results, history])

  const hasSuggestions =
    (results?.products.length ?? 0) > 0 ||
    (results?.stores.length ?? 0) > 0
  const hasHistory = history.length > 0
  const showDropdown =
    open && !hideSuggestions && (trimmed.length > 0 || hasHistory)

  function submit(term: string) {
    const t = term.trim()
    if (!t) return
    safe(() => addSearchHistory(t))
    setOpen(false)
    setActive(-1)
    setQ('')
    inputRef.current?.blur()
    router.push(`/recherche?q=${encodeURIComponent(t)}`)
  }

  function goToProduct(slug: string | null) {
    if (!slug) return
    if (trimmed) safe(() => addSearchHistory(trimmed))
    setOpen(false)
    setActive(-1)
    setQ('')
    inputRef.current?.blur()
    router.push(`/produits/${slug}`)
  }

  function goToStore(slug: string) {
    if (trimmed) safe(() => addSearchHistory(trimmed))
    setOpen(false)
    setActive(-1)
    setQ('')
    inputRef.current?.blur()
    router.push(`/boutiques/${slug}`)
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setOpen(true)
      setActive((i) =>
        items.length === 0 ? -1 : Math.min(i + 1, items.length - 1)
      )
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((i) => Math.max(i - 1, -1))
    } else if (e.key === 'Escape') {
      setOpen(false)
      setActive(-1)
      inputRef.current?.blur()
    } else if (e.key === 'Enter' && active >= 0 && items[active]) {
      e.preventDefault()
      const item = items[active]
      if (item.type === 'submit' || item.type === 'history') {
        submit(item.q)
      } else if (item.type === 'product') {
        goToProduct(item.product.slug)
      } else if (item.type === 'store') {
        goToStore(item.store.slug)
      }
    }
  }

  // ===== Dropdown content (portal) =====
  const dropdownContent =
    showDropdown && dropdownStyle ? (
      <div
        ref={dropdownRef}
        style={dropdownStyle}
        className="overflow-hidden rounded-xl border border-cream-300 bg-white shadow-lg"
      >
        <div className="max-h-[60vh] md:max-h-[420px] overflow-y-auto">
          {/* Loading */}
          {loading && (
            <div className="flex items-center gap-2 px-4 py-3 text-sm text-ink-500">
              <Loader2 className="h-4 w-4 animate-spin" />
              Recherche en cours...
            </div>
          )}

          {/* Products */}
          {!loading && results && results.products.length > 0 && (
            <div className="p-2">
              <p className="px-2 py-1 text-xs font-semibold uppercase tracking-wider text-ink-400">
                Produits
              </p>
              {results.products.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => goToProduct(p.slug)}
                  className="w-full flex items-center gap-3 px-2 py-2 rounded-md hover:bg-cream-100 text-left"
                >
                  <div className="w-10 h-10 rounded-lg bg-cream-200 overflow-hidden shrink-0">
                    {p.image_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={p.image_url}
                        alt={p.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-sm">
                        🍰
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-ink-900 truncate">
                      {p.name}
                    </p>
                    <p className="text-xs text-ink-500 truncate">
                      {p.store_name ?? 'Boutique'}
                    </p>
                  </div>
                  <span className="text-sm font-semibold text-ink-900 tabular-nums shrink-0">
                    {p.base_price.toLocaleString('fr-FR')} F
                  </span>
                </button>
              ))}
            </div>
          )}

          {/* Stores */}
          {!loading && results && results.stores.length > 0 && (
            <div className="p-2 border-t border-cream-300">
              <p className="px-2 py-1 text-xs font-semibold uppercase tracking-wider text-ink-400">
                Boutiques
              </p>
              {results.stores.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => goToStore(s.slug)}
                  className="w-full flex items-center gap-3 px-2 py-2 rounded-md hover:bg-cream-100 text-left"
                >
                  <div className="w-9 h-9 rounded-full bg-berry-100 overflow-hidden shrink-0 flex items-center justify-center">
                    {s.logo_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={s.logo_url}
                        alt={s.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <StoreIcon className="h-4 w-4 text-berry-600" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-ink-900 truncate">
                      {s.name}
                    </p>
                    {(s.district || s.city) && (
                      <p className="text-xs text-ink-500 truncate">
                        {[s.district, s.city].filter(Boolean).join(', ')}
                      </p>
                    )}
                  </div>
                </button>
              ))}
            </div>
          )}

          {/* History */}
          {hasHistory && (
            <div
              className={cn(
                'p-2',
                hasSuggestions && 'border-t border-cream-300'
              )}
            >
              <div className="flex items-center justify-between px-2 py-1">
                <span className="text-xs font-semibold uppercase tracking-wider text-ink-400">
                  Recherches récentes
                </span>
                <button
                  type="button"
                  onClick={() => safe(() => clearSearchHistory())}
                  className="text-xs text-ink-400 hover:text-danger-600 inline-flex items-center gap-1"
                >
                  <Trash2 className="h-3 w-3" /> Effacer
                </button>
              </div>
              {history.slice(0, 5).map((h) => (
                <div key={h.q} className="flex items-center group">
                  <button
                    type="button"
                    onClick={() => submit(h.q)}
                    className="flex-1 flex items-center gap-2 px-2 py-2 rounded-md hover:bg-cream-100 text-left min-w-0"
                  >
                    <Clock className="h-3.5 w-3.5 text-ink-400 shrink-0" />
                    <span className="text-sm text-ink-900 truncate">
                      {h.q}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => safe(() => removeSearchHistory(h.q))}
                    className="shrink-0 p-1.5 text-ink-300 hover:text-danger-600 opacity-0 group-hover:opacity-100 transition-opacity"
                    aria-label={`Retirer ${h.q}`}
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Empty state */}
          {!loading &&
            trimmed.length >= 2 &&
            !hasSuggestions &&
            !hasHistory && (
              <div className="p-6 text-center">
                <p className="text-sm font-medium text-ink-900">
                  Aucun résultat pour «&nbsp;{trimmed}&nbsp;»
                </p>
                <p className="text-xs text-ink-500 mt-1">
                  Essayez un autre mot-clé ou parcourez les{' '}
                  <a
                    href="/categories"
                    onClick={() => setOpen(false)}
                    className="text-berry-600 hover:underline"
                  >
                    catégories
                  </a>
                </p>
              </div>
            )}

          {/* Footer: see all */}
          {trimmed.length > 0 && (
            <button
              type="button"
              onClick={() => submit(q)}
              className="w-full px-4 py-3 text-sm font-medium text-berry-600 hover:bg-berry-50 border-t border-cream-300 text-center transition-colors"
            >
              Voir tous les résultats pour «&nbsp;{trimmed}&nbsp;»
            </button>
          )}
        </div>
      </div>
    ) : null

  return (
    <div ref={rootRef} className={cn('relative w-full', className)}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (active >= 0 && items[active]) {
            const item = items[active]
            if (item.type === 'submit' || item.type === 'history')
              submit(item.q)
            else if (item.type === 'product')
              goToProduct(item.product.slug)
            else if (item.type === 'store') goToStore(item.store.slug)
          } else {
            submit(q)
          }
        }}
        className="relative"
      >
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
        <input
          ref={inputRef}
          value={q}
          onChange={(e) => {
            setQ(e.target.value)
            setOpen(true)
          }}
          onFocus={() => setOpen(true)}
          onTouchStart={() => setOpen(true)}
          onKeyDown={onKeyDown}
          placeholder={isMobile ? 'Rechercher...' : placeholder}
          aria-label="Rechercher un dessert, une boutique"
          className={cn(
            // ⚠️ text-base (16px) sur mobile pour empêcher l'auto-zoom iOS
            'h-10 w-full rounded-full border border-cream-300 bg-cream-50 pl-9 pr-3 text-base md:text-sm text-ink-900 placeholder:text-ink-400 focus:border-berry-300 focus:bg-white focus:outline-none focus:ring-2 focus:ring-berry-500/20',
            'truncate placeholder:truncate'
          )}
          autoComplete="off"
          role="combobox"
          aria-expanded={showDropdown}
          aria-autocomplete="list"
        />
      </form>

      {/* Portal — rendu dans document.body */}
      {mounted && dropdownContent && createPortal(dropdownContent, document.body)}
    </div>
  )
}