import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { io } from 'next/cache'
import {
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  Clock,
  ExternalLink,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import {
  Card,
  CardContent,
} from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { AdminRefundPanel } from '@/components/refunds/admin-refund-panel'
import {
  REFUND_CATEGORY_LABELS,
  REFUND_STATUS_LABELS,
  REFUND_STATUS_VARIANTS,
} from '@/lib/refunds'

export const metadata: Metadata = { title: 'Remboursements — Admin' }
export const instant = false

type Tab = 'escalated' | 'pending' | 'history'

export default async function AdminRefundsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>
}) {
  await io()
  const params = await searchParams
  const tab = (params.tab as Tab) || 'escalated'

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

  // Fetch tous les remboursements (récents)
  const { data: refundsRaw } = await admin
    .from('refunds')
    .select(
      `
      *,
      orders (
        id, order_number, total, client_id, store_id,
        stores ( name )
      )
    `
    )
    .order('created_at', { ascending: false })
    .limit(200)

  // Stats pour les onglets
  const allRefunds = refundsRaw ?? []
  const escalatedRefunds = allRefunds.filter(
    (r: any) => r.status === 'escalated'
  )
  const pendingRefunds = allRefunds.filter((r: any) =>
    ['pending', 'info_requested', 'info_provided'].includes(r.status)
  )
  const historyRefunds = allRefunds.filter((r: any) =>
    ['approved', 'processing', 'completed', 'rejected'].includes(r.status)
  )

  // La liste selon l'onglet
  const list =
    tab === 'escalated'
      ? escalatedRefunds
      : tab === 'pending'
      ? pendingRefunds
      : historyRefunds

  // Pour les escalades, on a besoin des messages + noms des auteurs
  // On enrichit uniquement les refunds affichés
  const enriched: Record<string, { messages: any[]; clientName: string | null }> = {}

  if (tab === 'escalated' && list.length > 0) {
    const refundIds = list.map((r: any) => r.id)

    const { data: messagesRaw } = await admin
      .from('refund_messages')
      .select('*')
      .in('refund_id', refundIds)
      .order('created_at', { ascending: true })

    // Récupérer les noms
    const allAuthorIds = [
      ...new Set((messagesRaw ?? []).map((m: any) => m.author_id)),
    ]
    const profilesMap: Record<string, string> = {}

    if (allAuthorIds.length > 0) {
      const { data: profilesData } = await admin
        .from('user_profiles')
        .select('id, first_name, last_name')
        .in('id', allAuthorIds)
      for (const p of profilesData ?? []) {
        profilesMap[p.id] =
          `${p.first_name ?? ''} ${p.last_name ?? ''}`.trim()
      }
    }

    // Client name pour chaque refund
    const clientIds = [
      ...new Set(
        list.map((r: any) => r.orders?.client_id).filter(Boolean)
      ),
    ]
    if (clientIds.length > 0) {
      const { data: clientProfiles } = await admin
        .from('user_profiles')
        .select('id, first_name, last_name')
        .in('id', clientIds)
      for (const p of clientProfiles ?? []) {
        profilesMap[p.id] =
          profilesMap[p.id] ||
          `${p.first_name ?? ''} ${p.last_name ?? ''}`.trim()
      }
    }

    for (const r of list as any[]) {
      const msgs = (messagesRaw ?? [])
        .filter((m: any) => m.refund_id === r.id)
        .map((m: any) => ({
          id: m.id,
          author_id: m.author_id,
          author_role: m.author_role,
          message: m.message,
          attachments: m.attachments ?? [],
          created_at: m.created_at,
          author_name: profilesMap[m.author_id] || null,
        }))
      enriched[r.id] = {
        messages: msgs,
        clientName: profilesMap[r.orders?.client_id] || null,
      }
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink-900">Remboursements</h1>
        <p className="text-sm text-ink-500 mt-1">
          Suivi des demandes de remboursement clients
        </p>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 border-b border-cream-300">
        <TabLink
          href="/admin/remboursements?tab=escalated"
          active={tab === 'escalated'}
          icon={AlertTriangle}
          count={escalatedRefunds.length}
          danger
        >
          Litiges à trancher
        </TabLink>
        <TabLink
          href="/admin/remboursements?tab=pending"
          active={tab === 'pending'}
          icon={Clock}
          count={pendingRefunds.length}
        >
          En cours
        </TabLink>
        <TabLink
          href="/admin/remboursements?tab=history"
          active={tab === 'history'}
          icon={CheckCircle2}
          count={historyRefunds.length}
        >
          Historique
        </TabLink>
      </div>

      {/* Liste */}
      {list.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <RotateCcw className="h-10 w-10 text-ink-300 mx-auto mb-3" />
            <p className="font-medium text-ink-900">
              Aucun remboursement dans cette vue
            </p>
            <p className="text-sm text-ink-500 mt-1">
              {tab === 'escalated' &&
                'Aucun litige escaladé ne nécessite votre attention.'}
              {tab === 'pending' &&
                'Aucune demande en cours côté boutiques.'}
              {tab === 'history' &&
                "Aucun remboursement traité pour l'instant."}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {tab === 'escalated' ? (
            // Vue riche pour les litiges (AdminRefundPanel complet)
            (list as any[]).map((r) => {
              const data = enriched[r.id]
              const order: any = r.orders
              const store: any = order?.stores

              return (
                <AdminRefundPanel
                  key={r.id}
                  refund={r}
                  orderId={order?.id}
                  orderNumber={order?.order_number ?? '—'}
                  orderTotal={order?.total ?? 0}
                  storeName={store?.name ?? null}
                  clientName={data?.clientName ?? null}
                  messages={data?.messages ?? []}
                />
              )
            })
          ) : (
            // Vue compacte pour pending / history
            (list as any[]).map((r) => {
              const order: any = r.orders
              const store: any = order?.stores
              return (
                <Card key={r.id}>
                  <CardContent className="py-4">
                    <div className="flex items-start justify-between gap-3 flex-wrap">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono font-medium text-ink-900">
                            {order?.order_number}
                          </span>
                          <Badge
                            variant={
                              REFUND_STATUS_VARIANTS[r.status] ?? 'default'
                            }
                          >
                            {REFUND_STATUS_LABELS[r.status] ?? r.status}
                          </Badge>
                        </div>
                        <p className="text-sm text-ink-600 mt-1">
                          {store?.name ?? 'Boutique'} ·{' '}
                          {r.requested_amount?.toLocaleString('fr-FR')} F
                          demandés
                        </p>
                        <p className="text-xs text-ink-400 mt-0.5">
                          {REFUND_CATEGORY_LABELS[r.category] ??
                            r.category}{' '}
                          ·{' '}
                          {new Date(r.created_at).toLocaleString('fr-FR', {
                            day: '2-digit',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </p>
                        {r.approved_amount != null && (
                          <p className="text-xs text-berry-700 font-medium mt-1">
                            Approuvé :{' '}
                            {r.approved_amount.toLocaleString('fr-FR')} F
                          </p>
                        )}
                      </div>

                      {order?.id && (
                        <Link
                          href={`/admin/commandes/${order.id}`}
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-berry-600 hover:text-berry-700"
                        >
                          Voir la commande
                          <ExternalLink className="h-3 w-3" />
                        </Link>
                      )}
                    </div>
                  </CardContent>
                </Card>
              )
            })
          )}
        </div>
      )}
    </div>
  )
}

function TabLink({
  href,
  active,
  icon: Icon,
  count,
  danger,
  children,
}: {
  href: string
  active: boolean
  icon: React.ComponentType<{ className?: string }>
  count: number
  danger?: boolean
  children: React.ReactNode
}) {
  const showDanger = danger && count > 0
  return (
    <Link
      href={href}
      className={`inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium border-b-2 -mb-px transition-colors ${
        active
          ? 'border-berry-600 text-berry-700'
          : 'border-transparent text-ink-500 hover:text-ink-900'
      }`}
    >
      <Icon
        className={`h-3.5 w-3.5 ${
          showDanger ? 'text-danger-600' : ''
        }`}
      />
      {children}
      {count > 0 && (
        <span
          className={`inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[10px] font-bold ${
            showDanger
              ? 'bg-danger-600 text-white'
              : 'bg-cream-200 text-ink-700'
          }`}
        >
          {count}
        </span>
      )}
    </Link>
  )
}