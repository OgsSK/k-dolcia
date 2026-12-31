'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Clock, Search, Trash2, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useSearchHistory } from '@/hooks/use-search-history'
import {
  addSearchHistory,
  removeSearchHistory,
  clearSearchHistory,
} from '@/lib/search/history'

export function HeaderSearch({ className }: { className?: string }) {
  const router = useRouter()
  const history = useSearchHistory()

  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)

  const rootRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const trimmed = q.trim()

  // Liste plate : "Rechercher « q »" (si query) + historique filtré
  const items = useMemo(() => {
    const list: { type: 'submit' | 'history'; q: string }[] = []
    if (trimmed) list.push({ type: 'submit', q: trimmed })

    const lower = trimmed.toLowerCase()
    const matched = lower
      ? history.filter((e) => e.q.toLowerCase().includes(lower))
      : history

    for (const e of matched) {
      if (lower && e.q.toLowerCase() === lower) continue
      list.push({ type: 'history', q: e.q })
    }
    return list
  }, [trimmed, history])

  const showDropdown = open && items.length > 0

  // Fermer au clic extérieur
  useEffect(() => {
    if (!open) return
    function onDown(e: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false)
        setActive(-1)
      }
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [open])

  useEffect(() => {
    setActive(-1)
  }, [q])

  function submit(term: string) {
    const t = term.trim()
    if (!t) return
    addSearchHistory(t)
    setOpen(false)
    setActive(-1)
    setQ('')
    inputRef.current?.blur()
    router.push(`/recherche?q=${encodeURIComponent(t)}`)
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setOpen(true)
      setActive((i) => Math.min(i + 1, items.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((i) => Math.max(i - 1, -1))
    } else if (e.key === 'Escape') {
      setOpen(false)
      setActive(-1)
      inputRef.current?.blur()
    }
  }

  return (
    <div ref={rootRef} className={cn('relative w-full max-w-xl', className)}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (active >= 0 && items[active]) submit(items[active].q)
          else submit(q)
        }}
        className="relative"
      >
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
        <input
          ref={inputRef}
          value={q}
          onChange={(e) => {
            setQ(e.target.value)
            setOpen(true)
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          placeholder="Rechercher un dessert, une boutique..."
          className="h-10 w-full rounded-full border border-cream-300 bg-cream-50 pl-10 pr-4 text-sm text-ink-900 placeholder:text-ink-400 focus:border-berry-300 focus:bg-white focus:outline-none focus:ring-2 focus:ring-berry-500/20"
          autoComplete="off"
          aria-label="Rechercher"
          role="combobox"
          aria-expanded={showDropdown}
          aria-controls="search-history-listbox"
          aria-autocomplete="list"
        />
      </form>

      {showDropdown && (
        <div className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-xl border border-cream-300 bg-white shadow-lg">
          {history.length > 0 && (
            <div className="flex items-center justify-between border-b border-cream-200 px-3 py-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-400">
                Recherches récentes
              </span>
              <button
                type="button"
                onClick={clearSearchHistory}
                className="inline-flex items-center gap-1 text-xs text-ink-400 hover:text-danger-600 transition-colors"
              >
                <Trash2 className="h-3 w-3" />
                Effacer
              </button>
            </div>
          )}

          <ul id="search-history-listbox" role="listbox">
            {items.map((item, idx) => (
              <li
                key={`${item.type}-${item.q}`}
                role="option"
                aria-selected={active === idx}
                className={cn(
                  'transition-colors',
                  active === idx ? 'bg-cream-100' : 'hover:bg-cream-50'
                )}
              >
                <div className="flex items-center">
                  <button
                    type="button"
                    onClick={() => submit(item.q)}
                    onMouseEnter={() => setActive(idx)}
                    className="flex min-w-0 flex-1 items-center gap-2.5 px-3 py-2.5 text-left text-sm"
                  >
                    {item.type === 'submit' ? (
                      <Search className="h-4 w-4 shrink-0 text-berry-600" />
                    ) : (
                      <Clock className="h-4 w-4 shrink-0 text-ink-400" />
                    )}
                    <span className="flex-1 truncate text-ink-900">
                      {item.type === 'submit' ? (
                        <>
                          Rechercher «&nbsp;
                          <strong className="font-semibold">{item.q}</strong>
                          &nbsp;»
                        </>
                      ) : (
                        item.q
                      )}
                    </span>
                  </button>

                  {item.type === 'history' && (
                    <button
                      type="button"
                      onClick={() => removeSearchHistory(item.q)}
                      aria-label={`Retirer ${item.q} de l'historique`}
                      className="mr-1 shrink-0 rounded p-1.5 text-ink-300 hover:bg-cream-200 hover:text-danger-600 transition-colors"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}