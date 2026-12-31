import type { Metadata } from 'next'
import { io } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { AdminStoreReportsManager } from '@/components/admin/admin-store-reports-manager'
import { PurgeReportsButton } from '@/components/admin/purge-reports-button'

export const metadata: Metadata = { title: 'Signalements de boutiques' }
export const instant = false

const PAGE_SIZE = 15
const VALID_SORTS = ['recent', 'oldest'] as const
const VALID_STATUS = [
  'all',
  'pending',
  'reviewed',
  'resolved',
  'dismissed',
] as const

export default async function AdminStoreReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; sort?: string; status?: string }>
}) {
  await io()
  const sp = await searchParams

  const parsedPage = sp.page ? parseInt(sp.page, 10) : NaN
  const page =
    Number.isFinite(parsedPage) && parsedPage >= 1 ? parsedPage : 1

  const sort = (VALID_SORTS as readonly string[]).includes(sp.sort ?? '')
    ? (sp.sort as (typeof VALID_SORTS)[number])
    : 'recent'

  const status = (VALID_STATUS as readonly string[]).includes(sp.status ?? '')
    ? (sp.status as (typeof VALID_STATUS)[number])
    : 'pending'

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

  if (
    !profile ||
    (profile.role !== 'admin' && profile.role !== 'super_admin')
  ) {
    redirect('/')
  }

  const admin = createAdminClient()

  // Compteurs par statut
  const { data: statusRows } = await admin
    .from('store_reports')
    .select('status')

  const statusCounts: Record<string, number> = {
    all: 0,
    pending: 0,
    reviewed: 0,
    resolved: 0,
    dismissed: 0,
  }
  for (const r of statusRows ?? []) {
    statusCounts.all += 1
    if (r.status in statusCounts) statusCounts[r.status] += 1
  }

  // Comptage pour la pagination (avec filtre actif)
  let countQ = admin
    .from('store_reports')
    .select('id', { count: 'exact', head: true })

  if (status !== 'all') countQ = countQ.eq('status', status)
  const { count } = await countQ
  const total = count ?? 0

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const from = (safePage - 1) * PAGE_SIZE
  const to = from + PAGE_SIZE - 1

  // Requête liste — sans jointure reporter (pas de FK directe vers user_profiles)
  let listQ = admin
    .from('store_reports')
    .select(
      `
      id, store_id, reporter_id, category, reason, status,
      seen_at, seen_by, resolved_at, resolved_by, resolution_note,
      created_at, updated_at,
      stores ( id, name, slug, is_active, is_open, logo_url )
    `
    )

  if (status !== 'all') listQ = listQ.eq('status', status)

  if (sort === 'recent') {
    listQ = listQ.order('created_at', { ascending: false })
  } else {
    listQ = listQ.order('created_at', { ascending: true })
  }

  const { data: rawReports, error: listError } = await listQ.range(from, to)

  if (listError) {
    console.error('[admin/signalements] list error:', listError)
  }

  // Récupérer les profils des reporters séparément
  const reporterIds = Array.from(
    new Set(
      (rawReports ?? [])
        .map((r: any) => r.reporter_id)
        .filter((v: any): v is string => Boolean(v))
    )
  )

  let profilesMap: Record<
    string,
    { email?: string | null; first_name?: string | null; last_name?: string | null }
  > = {}

  if (reporterIds.length > 0) {
    const { data: profiles } = await admin
      .from('user_profiles')
      .select('id, email, first_name, last_name')
      .in('id', reporterIds)

    for (const p of profiles ?? []) {
      profilesMap[p.id] = {
        email: p.email,
        first_name: p.first_name,
        last_name: p.last_name,
      }
    }
  }

  // Attacher le reporter à chaque signalement
  const reports = (rawReports ?? []).map((r: any) => ({
    ...r,
    reporter: profilesMap[r.reporter_id] ?? null,
  }))

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 lg:px-8">
      <div className="mb-6 flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="font-serif text-2xl font-semibold text-ink-900">
            Signalements de boutiques
          </h1>
          <p className="text-sm text-ink-500 mt-1">
            Signaux envoyés par les clients. Traitez-les, suspendez la boutique
            si nécessaire, ou supprimez les anciens signalements traités.
          </p>
        </div>
        <PurgeReportsButton
          totalResolved={statusCounts.resolved + statusCounts.dismissed}
        />
      </div>

      <AdminStoreReportsManager
        reports={reports as any}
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