# K'Dolcia — Marketplace du sucré (Mali)
Stack: Next.js 16.5 (cacheComponents, partialPrefetching) + Supabase, deployed on Render.

## Dec 2026 — Mobile performance pass
- Middleware: no Supabase call for anonymous visitors; getClaims() instead of getUser()
- getCurrentUser() (React cache) dedupes auth calls across layout/page/components (53 call sites)
- loading.tsx (PageLoading skeleton) on 68 routes -> instant feedback on navigation
- Protected layout auth gate wrapped in Suspense
- Home: public sections 'use cache' + cacheLife('minutes'); hero no longer blocks on auth
- Favorites IDs & search suggestions moved from server actions to GET routes (/api/favorites, /api/search/suggestions)
- Removed double refresh (router.refresh after revalidating actions) for cart, favorites, notifications; optimistic cart qty & favorite heart
- Service worker: cache-first for /_next/static, navigation preload, no interception of RSC/data
- Removed backdrop-blur (scroll jank), unused Fraunces axes, useless Google Fonts preconnect

## Backlog
- P1: remove router.refresh() in other components where actions already revalidate the current page
- P1: admin layout counts in Suspense
- P2: 'use cache' for product/store public pages
