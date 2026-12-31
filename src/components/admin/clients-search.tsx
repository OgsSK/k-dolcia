'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { Search, X } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ClientSuspensionActions } from './client-suspension-actions'
import { cn } from '@/lib/utils'

export interface AdminClientRow {
  id: string
  first_name: string | null
  last_name: string | null
  email: string
  phone: string | null
  is_active: boolean | null
  suspended_at: string | null
  suspension_reason: string | null
  created_at: string
}

interface Props {
  clients: AdminClientRow[]
  initialQuery?: string
  initialStatus?: string
}

function Highlight({
  text,
  query,
}: {
  text: string
  query: string
}) {
  const q = query.trim()
  if (!q) return <>{text}</>
  const idx = text.toLowerCase().indexOf(q.toLowerCase())
  if (idx === -1) return <>{text}</>
  return (
    <>
      {text.slice(0, idx)}
      <mark className="bg-honey-200 text-ink-900 rounded px-0.5">
        {text.slice(idx, idx + q.length)}
      </mark>
      {text.slice(idx + q.length)}
    </>
  )
}

export function ClientsSearch({
  clients,
  initialQuery = '',
  initialStatus = '',
}: Props) {
  const [query, setQuery] = useState(initialQuery)
  const [status, setStatus] = useState(initialStatus)

  // Compteurs live (indépendants du filtre courant)
  const counts = useMemo(
    () => ({
      all: clients.length,
      active: clients.filter((c) => !c.suspended_at).length,
      suspended: clients.filter((c) => !!c.suspended_at).length,
    }),
    [clients]
  )

  // Filtrage instantané en mémoire
  const filtered = useMemo(() => {
    let list = clients
    if (status === 'active') list = list.filter((c) => !c.suspended_at)
    else if (status === 'suspended') list = list.filter((c) => !!c.suspended_at)

    const q = query.trim().toLowerCase()
    if (q) {
      list = list.filter((c) => {
        const name = [c.first_name, c.last_name]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
        return (
          name.includes(q) ||
          c.email.toLowerCase().includes(q) ||
          (c.phone?.toLowerCase().includes(q) ?? false)
        )
      })
    }
    return list
  }, [clients, query, status])

  // URL sync silencieuse (pas de navigation, pas de refetch serveur)
  function syncUrl(nextStatus: string, nextQuery: string) {
    const params = new URLSearchParams()
    if (nextStatus) params.set('status', nextStatus)
    if (nextQuery.trim()) params.set('q', nextQuery.trim())
    const qs = params.toString()
    const url = qs ? `/admin/clients?${qs}` : '/admin/clients'
    window.history.replaceState(null, '', url)
  }

  function handleQueryChange(next: string) {
    setQuery(next)
    syncUrl(status, next)
  }

  function handleStatusChange(next: string) {
    setStatus(next)
    syncUrl(next, query)
  }

  function handleClear() {
    setQuery('')
    syncUrl(status, '')
  }

  // Raccourci Escape pour effacer la recherche (confort desktop)
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape' && document.activeElement?.tagName === 'INPUT') {
        handleClear()
        ;(document.activeElement as HTMLInputElement)?.blur()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [status])

  const hasQuery = query.trim().length > 0

  return (
    <div className="space-y-4">
      {/* Barre de recherche — mobile first */}
      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
        <input
          type="text"
          value={query}
          onChange={(e) => handleQueryChange(e.target.value)}
          placeholder="Rechercher un email, un nom, un téléphone…"
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          className={cn(
            // h-11 = 44px (touch target confortable iOS/Android)
            'h-11 w-full rounded-full border border-cream-300 bg-white pl-10 pr-11',
            'text-base md:text-sm text-ink-900 placeholder:text-ink-400',
            'focus:border-berry-300 focus:outline-none focus:ring-2 focus:ring-berry-500/20',
            'truncate'
          )}
          aria-label="Rechercher un client"
        />
        {query && (
          <button
            type="button"
            onClick={handleClear}
            className="absolute right-2 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-full text-ink-400 hover:bg-cream-100 hover:text-ink-700 transition-colors"
            aria-label="Effacer la recherche"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Onglets statut — scroll horizontal sur mobile */}
      <div className="-mx-1 px-1 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {(
          [
            { key: '', label: 'Tous', count: counts.all },
            { key: 'active', label: 'Actifs', count: counts.active },
            { key: 'suspended', label: 'Suspendus', count: counts.suspended },
          ] as const
        ).map((t) => {
          const isActive = status === t.key
          return (
            <button
              key={t.key || 'all'}
              type="button"
              onClick={() => handleStatusChange(t.key)}
              className={cn(
                'flex-shrink-0 rounded-full px-3.5 py-1.5 text-sm font-medium border transition-colors',
                'inline-flex items-center gap-1.5',
                isActive
                  ? 'bg-berry-600 text-white border-berry-600'
                  : 'bg-white text-ink-700 border-cream-300 hover:border-berry-300 hover:bg-cream-50'
              )}
            >
              {t.label}
              <span
                className={cn(
                  'text-xs tabular-nums',
                  isActive ? 'text-white/80' : 'text-ink-400'
                )}
              >
                {t.count}
              </span>
            </button>
          )
        })}
      </div>

      {/* Compteur de résultats */}
      <p className="text-xs text-ink-500" aria-live="polite">
        {filtered.length === 0
          ? 'Aucun résultat'
          : `${filtered.length} client${filtered.length > 1 ? 's' : ''}${
              hasQuery ? ' trouvé' : ''
            }${filtered.length > 1 && hasQuery ? 's' : ''}`}
      </p>

      {/* Liste */}
      {filtered.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center space-y-2">
            <p className="text-sm font-medium text-ink-900">
              {hasQuery
                ? `Aucun résultat pour « ${query.trim()} »`
                : 'Aucun client dans ce filtre'}
            </p>
            <p className="text-xs text-ink-500">
              {hasQuery
                ? 'Essayez un autre mot-clé ou vérifiez les onglets ci-dessus.'
                : 'Changez d’onglet pour voir d’autres comptes.'}
            </p>
            {hasQuery && (
              <button
                type="button"
                onClick={handleClear}
                className="mt-2 text-xs font-medium text-berry-600 hover:underline"
              >
                Effacer la recherche
              </button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {filtered.map((c) => {
            const isSuspended = !!c.suspended_at
            const name =
              [c.first_name, c.last_name].filter(Boolean).join(' ') ||
              'Sans nom'
            return (
              <Card key={c.id}>
                <CardContent className="py-3">
                  <div className="flex items-start gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Link
                          href={`/admin/clients/${c.id}`}
                          className="text-sm font-medium text-ink-900 hover:text-berry-600 truncate"
                        >
                          <Highlight text={name} query={query} />
                        </Link>
                        <Badge
                          variant={isSuspended ? 'danger' : 'success'}
                          className="text-[10px] shrink-0"
                        >
                          {isSuspended ? 'Suspendu' : 'Actif'}
                        </Badge>
                      </div>
                      <p className="text-xs text-ink-500 mt-0.5 truncate">
                        <Highlight text={c.email} query={query} />
                        {c.phone && (
                          <>
                            {' · '}
                            <Highlight text={c.phone} query={query} />
                          </>
                        )}
                      </p>
                      {isSuspended && c.suspension_reason && (
                        <p className="text-xs text-danger-600 mt-1 italic line-clamp-2">
                          Motif : {c.suspension_reason}
                        </p>
                      )}
                    </div>
                    <div className="shrink-0">
                      <ClientSuspensionActions
                        clientId={c.id}
                        isSuspended={isSuspended}
                        reason={c.suspension_reason ?? ''}
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}