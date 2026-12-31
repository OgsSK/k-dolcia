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

## Dec 2026 — Iteration 2
- 93 server actions now call refresh() (next/cache); removed redundant client router.refresh() in ~65 components (seller/admin/driver/client)
- Product & store pages: public data in 'use cache' (cacheLife minutes, cacheTag product:/store:), live queries (open status, reviews page, viewer) in parallel
- Admin layout: auth gate in Suspense, sidebar/topbar counters stream in background (getAdminCounts cached per request)
- Offline: recently viewed products (localStorage, /offline list), SW caches last 20 product/store pages + 80 optimized images

## Dec 2026 — Iteration 3
- Sign-out sets kd_clear_offline cookie; OfflineDataGuard (root layout) clears cached pages + recent list
- Home: "Vus récemment" row (RecentlyViewedRow, localStorage)
- NetworkStatus banner: offline pill + "Connexion rétablie" with Recharger button

## Backlog
- P2: admin-refund-actions & delete-account still use router.refresh()
