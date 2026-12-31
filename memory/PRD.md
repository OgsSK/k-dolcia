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

## Dec 2026 — Preview + Web Push PWA
- Emergent preview: /app/frontend/{package.json,start.sh,build.sh} run `next start` on :3000 (build via `bash frontend/build.sh`, EMERGENT_PREVIEW=1 allows iframe + server action origins); /app/backend/server.py = FastAPI proxy :8001 -> :3000 for /api. Both gitignored.
- Web push: web-push lib, tables push_subscriptions + app_secrets (VAPID auto-generated, stored in DB), /api/push (GET key, POST subscribe ?test=1, DELETE). Every createNotification also sends a push (after()). Emails skipped when user has push unless type in ESSENTIAL_EMAIL_TYPES (lib/email/notify.ts)
- SW v4: push + notificationclick. InstallPrompt = nudge (push first, then install; snooze 3/7 days), PwaSetupCard in /compte/notifications, /vendeur, /livreur (always retrievable)

## Dec 2026 — Push reminders, preferences, order alarm
- Migration 20261231_push_reminders.sql APPLIED: pg_cron job kd-order-reminders (*/5) -> net.http_post to https://kdolcia.actoos.com and preview /api/cron/order-reminders with Bearer app_secrets.cron_token; orders.seller_reminder_count/seller_reminded_at; notification_preferences table
- /api/cron/order-reminders: seller push at 10 min, seller+admins at 30 min (atomic lock)
- Push categories (lib/push-categories.ts) + UI PushPreferences in /compte/notifications; urgent types => long vibration + requireInteraction
- NewOrderAlarm (vendeur layout): polls /api/seller/pending-orders every 20s, WebAudio chime while orders wait, mute toggle

## Dec 2026 — Driver/cart reminders, admin broadcast, mobile-first shells
- order-reminders endpoint also: driver pickup reminders (ready_at +15/+35 min, orders.driver_reminder_count; seller warned if no driver), abandoned cart push after 2h (carts.reminder_sent_at, trigger trg_cart_items_touch updates carts.updated_at)
- /admin/push broadcast (clients/sellers/drivers/all) -> notifications + push (respects push_promos), table push_broadcasts; action called with plain args (preview Cloudflare WAF returned 403 on that multipart form)
- Seller shell (vendeur/layout.tsx): desktop sidebar + DashTopbar (mobile menu, notifications, order alarm) + SellerBottomNav 5 tabs; Driver bottom nav (livreur/layout.tsx); AutoBreadcrumbs excluded on /vendeur & /admin; admin commissions store rows stack on mobile; home CTAs full width on mobile

## Dec 2026 — Mobile polish (zoom, auth flicker, caching)
- Inputs 16px on mobile (no iOS auto-zoom); viewport keeps pinch zoom
- Header snapshot (components/layout/chrome-snapshot.tsx) shown as Suspense fallback; ProtectedFallback keeps chrome on public->protected nav; cleared on logout
- experimental.staleTimes {dynamic:60, static:300}; PageLoading fades in after 350ms (.kd-late); markOrdersAsSeen no longer revalidates (kept router cache)

## Backlog
- P2: admin-refund-actions & delete-account still use router.refresh()

- P2: payment instructions show current-month amount when nothing is due yet
- P2: admin breadcrumb strip above admin header
- P2: 'En retard' tab counts manual hides with 0 due

- P2: driver pickup reminders via same pg_cron endpoint
- P2: other multipart server-action forms may hit preview Cloudflare 403 (production unaffected) — switch to arg-based calls if seen
