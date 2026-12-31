const CACHE = 'kdolcia-v3'
const PAGES = 'kdolcia-pages-v1'
const IMAGES = 'kdolcia-images-v1'
const KEEP = [CACHE, PAGES, IMAGES]
const OFFLINE_URL = '/offline'
const MAX_PAGES = 20
const MAX_IMAGES = 80

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.add(OFFLINE_URL)))
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys()
      await Promise.all(keys.filter((k) => !KEEP.includes(k)).map((k) => caches.delete(k)))
      if (self.registration.navigationPreload) {
        await self.registration.navigationPreload.enable()
      }
    })()
  )
  self.clients.claim()
})

async function trim(name, max) {
  const cache = await caches.open(name)
  const keys = await cache.keys()
  for (let i = 0; i < keys.length - max; i++) await cache.delete(keys[i])
}

async function putAndTrim(name, req, res, max) {
  const cache = await caches.open(name)
  await cache.delete(req)
  await cache.put(req, res)
  await trim(name, max)
}

function isStaticAsset(url) {
  return (
    url.pathname.startsWith('/_next/static/') ||
    url.pathname.startsWith('/icon') ||
    url.pathname.startsWith('/apple-icon')
  )
}

function isOfflineReadable(url) {
  return url.pathname.startsWith('/produits/') || url.pathname.startsWith('/boutiques/')
}

function cacheFirst(event, name, max) {
  const req = event.request
  event.respondWith(
    caches.match(req).then(
      (cached) =>
        cached ||
        fetch(req).then((res) => {
          if (res.ok) {
            const clone = res.clone()
            event.waitUntil(
              max ? putAndTrim(name, req, clone, max) : caches.open(name).then((c) => c.put(req, clone))
            )
          }
          return res
        })
    )
  )
}

self.addEventListener('message', (event) => {
  const data = event.data
  if (!data || data.type !== 'cache-page' || typeof data.path !== 'string') return
  const url = new URL(data.path, self.location.origin)
  if (url.origin !== self.location.origin || !isOfflineReadable(url)) return
  event.waitUntil(
    (async () => {
      const existing = await caches.match(url.pathname, { cacheName: PAGES })
      if (existing) return
      const res = await fetch(url.pathname, { credentials: 'same-origin' })
      if (res.ok) await putAndTrim(PAGES, url.pathname, res, MAX_PAGES)
    })().catch(() => {})
  )
})

self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET') return

  const url = new URL(req.url)
  if (url.origin !== self.location.origin) return

  // Fichiers versionnés : cache d'abord (instantané au 2e chargement)
  if (isStaticAsset(url)) return cacheFirst(event, CACHE)

  // Photos optimisées : gardées pour l'affichage hors ligne
  if (url.pathname === '/_next/image') return cacheFirst(event, IMAGES, MAX_IMAGES)

  // Pages : réseau d'abord ; fiches produit/boutique gardées pour le hors ligne
  if (req.mode === 'navigate') {
    event.respondWith(
      (async () => {
        try {
          const preloaded = await event.preloadResponse
          const res = preloaded || (await fetch(req))
          if (res.ok && isOfflineReadable(url)) {
            event.waitUntil(putAndTrim(PAGES, url.pathname, res.clone(), MAX_PAGES))
          }
          return res
        } catch {
          const page = isOfflineReadable(url)
            ? await caches.match(url.pathname, { cacheName: PAGES })
            : null
          const offline = page || (await caches.match(OFFLINE_URL))
          return (
            offline ||
            new Response('Hors ligne', {
              status: 503,
              headers: { 'Content-Type': 'text/plain; charset=utf-8' },
            })
          )
        }
      })()
    )
  }
  // Tout le reste (RSC, données, API) passe sans intermédiaire
})
