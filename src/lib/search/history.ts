const KEY = 'kdolcia:search-history'
const MAX = 8

export interface SearchHistoryEntry {
  q: string
  ts: number
}

const EMPTY: SearchHistoryEntry[] = []
let cache: SearchHistoryEntry[] | null = null
const listeners = new Set<() => void>()

function isBrowser() {
  return typeof window !== 'undefined'
}

function notify() {
  listeners.forEach((l) => l())
}

function readRaw(): SearchHistoryEntry[] {
  if (!isBrowser()) return EMPTY
  try {
    const raw = window.localStorage.getItem(KEY)
    if (!raw) return EMPTY
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return EMPTY
    return parsed
      .filter((e: any) => e && typeof e.q === 'string' && e.q.trim().length > 0)
      .map((e: any) => ({
        q: String(e.q).trim().slice(0, 120),
        ts: typeof e.ts === 'number' ? e.ts : Date.now(),
      }))
  } catch {
    return EMPTY
  }
}

function writeRaw(entries: SearchHistoryEntry[]) {
  if (!isBrowser()) return
  try {
    window.localStorage.setItem(KEY, JSON.stringify(entries))
  } catch {
    // quota / navigation privée → on ignore
  }
  cache = entries
  notify()
}

export function getSearchHistory(): SearchHistoryEntry[] {
  if (!isBrowser()) return EMPTY
  if (cache === null) cache = readRaw()
  return cache
}

export function getSearchHistoryServerSnapshot(): SearchHistoryEntry[] {
  return EMPTY
}

export function addSearchHistory(term: string) {
  const q = term.trim()
  if (!q) return
  const lower = q.toLowerCase()
  const existing = getSearchHistory()
  const next: SearchHistoryEntry[] = [
    { q, ts: Date.now() },
    ...existing.filter((e) => e.q.toLowerCase() !== lower),
  ].slice(0, MAX)
  writeRaw(next)
}

export function removeSearchHistory(term: string) {
  const lower = term.toLowerCase()
  writeRaw(getSearchHistory().filter((e) => e.q.toLowerCase() !== lower))
}

export function clearSearchHistory() {
  writeRaw([])
}

export function subscribeSearchHistory(cb: () => void): () => void {
  if (!isBrowser()) return () => {}
  listeners.add(cb)

  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      cache = null
      notify()
    }
  }
  window.addEventListener('storage', onStorage)

  return () => {
    listeners.delete(cb)
    window.removeEventListener('storage', onStorage)
  }
}