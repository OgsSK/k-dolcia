import type { Metadata } from 'next'
import { io } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { AdminReviewsManager } from '@/components/admin/admin-reviews-manager'

export const metadata: Metadata = { title: 'Modération des avis' }
export const instant = false

const PAGE_SIZE = 15
const VALID_SORTS = ['recent', 'oldest', 'highest', 'lowest', 'flagged'] as const
const VALID_STATUS = ['all', 'pending', 'approved', 'hidden', 'rejected', 'flagged'] as const

export default async function AdminReviewsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; sort?: string; status?: string }>
}) {
  await io()
  const sp = await searchParams

  const parsedPage = sp.page ? parseInt(sp.page, 10) : NaN
  const page = Number.isFinite(parsedPage) && parsedPage >= 1 ? parsedPage : 1

  const sort = (VALID_SORTS as readonly string[]).includes(sp.sort ?? '')
    ? (sp.sort as (typeof VALID_SORTS)[number])
    : 'recent'

  const status = (VALID_STATUS as readonly string[]).includes(sp.status ?? '')
    ? (sp.status as (typeof VALID_STATUS)[number])
    : 'all'

  // Auth admin
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/connexion')

  const { data: profile } = await supabase
    .from('user_profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  if (!profile || (profile.role !== 'admin' && profile.role !== 'super_admin')) {
    redirect('/')
  }

  // Client admin (bypass RLS pour voir pending/hidden)
  const admin = createAdminClient()

  // Comptage par statut (pour les chips)
  const { data: statusRows } = await admin
    .from('reviews')
    .select('moderation_status, flagged_count')

  const statusCounts = {
    all: 0,
    pending: 0,
    approved: 0,
    hidden: 0,
    rejected: 0,
    flagged: 0,
  }
  for (const r of statusRows ?? []) {
    statusCounts.all += 1
    const s = r.moderation_status as keyof typeof statusCounts | null
    if (s && s in statusCounts && s !== 'all' && s !== 'flagged') {
      statusCounts[s] += 1
    }
    if ((r.flagged_count ?? 0) > 0) statusCounts.flagged += 1
  }

  // Comptage pour la pagination (avec filtre actif)
  let countQ = admin.from('reviews').select('id', { count: 'exact', head: true })
  if (status === 'flagged') {
    countQ = countQ.gt('flagged_count', 0)
  } else if (status !== 'all') {
    countQ = countQ.eq('moderation_status', status)
  }
  const { count } = await countQ
  const total = count ?? 0

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const from = (safePage - 1) * PAGE_SIZE
  const to = from + PAGE_SIZE - 1

  // Requête liste
  let listQ = admin
    .from('reviews')
    .select(
      `
      id, order_id, client_id, store_id, product_id,
      rating, comment, aspects, is_verified, moderation_status,
      flagged_count, seller_reply, seller_replied_at, created_at,
      is_anonymous, author_name,
      stores ( name, slug ),
      products ( name, slug )
    `
    )

  if (status === 'flagged') listQ = listQ.gt('flagged_count', 0)
  else if (status !== 'all') listQ = listQ.eq('moderation_status', status)

  if (sort === 'recent') {
    listQ = listQ.order('created_at', { ascending: false })
  } else if (sort === 'oldest') {
    listQ = listQ.order('created_at', { ascending: true })
  } else if (sort === 'highest') {
    listQ = listQ
      .order('rating', { ascending: false })
      .order('created_at', { ascending: false })
  } else if (sort === 'lowest') {
    listQ = listQ
      .order('rating', { ascending: true })
      .order('created_at', { ascending: false })
  } else {
    // flagged
    listQ = listQ
      .order('flagged_count', { ascending: false })
      .order('created_at', { ascending: false })
  }

  const { data: reviews } = await listQ.range(from, to)

  // Emails clients (via admin client)
  const clientIds = Array.from(
    new Set(
      (reviews ?? [])
        .map((r: any) => r.client_id)
        .filter((v: any): v is string => Boolean(v))
    )
  )

  let profilesMap: Record<string, { email?: string | null; first_name?: string | null; last_name?: string | null }> = {}
  if (clientIds.length > 0) {
    const { data: profiles } = await admin
      .from('user_profiles')
      .select('id, email, first_name, last_name')
      .in('id', clientIds)
    for (const p of profiles ?? []) {
      profilesMap[p.id] = {
        email: p.email,
        first_name: p.first_name,
        last_name: p.last_name,
      }
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 lg:px-8">
      <div className="mb-6">
        <h1 className="font-serif text-2xl font-semibold text-ink-900">
          Modération des avis
        </h1>
        <p className="text-sm text-ink-500 mt-1">
          Approuvez, masquez ou supprimez les avis clients.
        </p>
      </div>

      <AdminReviewsManager
        reviews={(reviews ?? []) as any}
        profilesMap={profilesMap}
        page={safePage}
        totalPages={totalPages}
        total={total}
        sort={sort}
        status={status}
        statusCounts={statusCounts}
      />
    </div>
  )
}