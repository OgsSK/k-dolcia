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

## Dec 2026 — Commission v2 (business model)
- DB migration supabase/migrations/20261231_commission_v2.sql APPLIED on prod (stores.commission_exempt*, commission_suspended_*, seller_profiles invoice fields, commission_payments payer_name/phone, RLS hides suspended stores, client keeps access to own order stores, RPC commission_seller_summary)
- Rules (src/lib/commission/config.ts): statement 1st, due before 8th, pre-reminder 6th, overdue reminders every 3 days, auto-hide 15th; Orange Money +223 94 61 41 47
- Billing engine src/lib/commission/billing.ts (daily Vercel cron), payment confirm restores store, admin tabs pending/overdue/stores/history with exempt + hide/show
- Refund commission = prorata on products amount (not delivery fee); cron requires CRON_SECRET (or vercel-cron UA)
- Supabase region: eu-central-2 (Zurich). Hosting: Vercel

## Dec 2026 — Commission v3
- Migration 20261231_commission_v3.sql APPLIED: stores.commission_rate (per-store override), commission_payments.proof_path, private bucket commission-proofs (owner/admin read)
- Rate priority: exempt(0) > store rate > dated seller commission_settings > platform default (Admin > Paramètres). Changing default or store rate recomputes undelivered orders
- Public texts (FAQ/CGV/inscription) read rate via getPublicCommissionRate ('use cache' tag commission-rate, updateTag on change)
- Seller: SMS screenshot upload; monthly printable statement /vendeur/finances/releve/YYYY-MM (window.print -> PDF)
- Admin: per-store rate input in Commissions > Boutiques; signed links to proofs

## Backlog
- P2: admin-refund-actions & delete-account still use router.refresh()

- P2: payment instructions show current-month amount when nothing is due yet
- P2: admin breadcrumb strip above admin header
- P2: 'En retard' tab counts manual hides with 0 due
