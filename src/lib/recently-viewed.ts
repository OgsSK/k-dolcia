// src/lib/recently-viewed.ts

export interface RecentProduct {
  slug: string
  name: string
  price: number
  storeName: string | null
  thumb: string | null
  viewedAt: number
}

const KEY = 'kdolcia-recent-products'
const MAX = 12

/**
 * Retourne l'URL brute, sans wrap dans /_next/image.
 *
 * Pourquoi : `unoptimized: true` est global dans next.config.ts, donc
 * l'optimisation ne sert à rien. Et `/_next/image` valide `remotePatterns`
 * → il rejette le hostname Supabase Storage (`dnidkhxwpomezenokfww.supabase.co`)
 * → 400/404 → onError → fallback 🍰.
 */
export function thumbUrl(src: string) {
  return src
}

export function readRecent(): RecentProduct[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '[]')
  } catch {
    return []
  }
}

export function pushRecent(item: Omit<RecentProduct, 'viewedAt'>) {
  const list = readRecent().filter((p) => p.slug !== item.slug)
  list.unshift({ ...item, viewedAt: Date.now() })
  localStorage.setItem(KEY, JSON.stringify(list.slice(0, MAX)))
}

/** Purge une entrée du localStorage (appelé sur onError). */
export function removeRecent(slug: string) {
  try {
    const list = readRecent().filter((p) => p.slug !== slug)
    localStorage.setItem(KEY, JSON.stringify(list))
  } catch {
    /* noop */
  }
}

export async function clearOfflineData() {
  localStorage.removeItem(KEY)
  if ('caches' in window) {
    const keys = await caches.keys()
    await Promise.all(
      keys.filter((k) => k.startsWith('kdolcia-pages')).map((k) => caches.delete(k))
    )
  }
}