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

export function thumbUrl(src: string) {
  return `/_next/image?url=${encodeURIComponent(src)}&w=256&q=75`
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

export async function clearOfflineData() {
  localStorage.removeItem(KEY)
  if ('caches' in window) {
    const keys = await caches.keys()
    await Promise.all(
      keys.filter((k) => k.startsWith('kdolcia-pages')).map((k) => caches.delete(k))
    )
  }
}
