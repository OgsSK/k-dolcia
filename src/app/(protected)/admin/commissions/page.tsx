import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { io } from 'next/cache'
import {
  CheckCircle2,
  Clock,
  XCircle,
  Wallet,
  AlertTriangle,
  ExternalLink,
} from 'lucide-react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { CommissionPaymentRow } from '@/components/admin/commission-payment-row'
import { getSellerCommissionBalance } from '@/lib/seller/balance'

export const metadata: Metadata = { title: 'Commissions — Admin' }
export const instant = false

type Tab = 'pending' | 'overdue' | 'history'

export default async function AdminCommissionsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>
}) {
  await io()
  const params = await searchParams
  const tab = (params.tab as Tab) || 'pending'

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

  // ── Pending payments ──
  const { data: pendingRaw } = await admin
    .from('commission_payments')
    .select(
      `
      id, amount, method, reference, notes, status,
      confirmed_at, rejection_reason, created_at,
      seller_profiles ( business_name )
    `
    )
    .eq('status', 'pending')
    .order('created_at', { ascending: true })

  // ── History (confirmed / rejected) ──
  const { data: historyRaw } = await admin
    .from('commission_payments')
    .select(
      `
      id, amount, method, reference, notes, status,
      confirmed_at, rejection_reason, created_at,
      seller_profiles ( business_name )
    `
    )
    .in('status', ['confirmed', 'rejected'])
    .order('confirmed_at', { ascending: false })
    .limit(100)

  // ── Overdue sellers (avec balance > 0 et commission_overdue_since) ──
  const { data: overdueRaw } = await admin
    .from('seller_profiles')
    .select(
      'id, business_name, user_id, commission_overdue_since, commission_invoice_sent_at, status'
    )
    .not('commission_overdue_since', 'is', null)
    .order('commission_overdue_since', { ascending: true })

  // Enrichir overdue avec la balance actuelle
  const overdueEnriched: {
    seller_id: string
    business_name: string
    balance_due: number
    days_overdue: number
    overdue_since: string
    is_suspended: boolean
  }[] = []

  for (const s of overdueRaw ?? []) {
    const balance = await getSellerCommissionBalance(s.id)
    if (balance.balance_due <= 0) continue // plus de dette → skip

    const daysOverdue = Math.floor(
      (Date.now() - new Date(s.commission_overdue_since!).getTime()) /
        (1000 * 60 * 60 * 24)
    )

    overdueEnriched.push({
      seller_id: s.id,
      business_name: s.business_name,
      balance_due: balance.balance_due,
      days_overdue: daysOverdue,
      overdue_since: s.commission_overdue_since!,
      is_suspended: s.status === 'suspended',
    })
  }

  function flatten(list: any[]) {
    return list.map((p) => ({
      id: p.id,
      amount: p.amount,
      method: p.method,
      reference: p.reference,
      notes: p.notes,
      status: p.status,
      rejection_reason: p.rejection_reason,
      confirmed_at: p.confirmed_at,
      created_at: p.created_at,
      seller_name: p.seller_profiles?.business_name ?? null,
    }))
  }

  const pendingFlattened = flatten(pendingRaw ?? [])
  const historyFlattened = flatten(historyRaw ?? [])

  const pendingCount = pendingFlattened.length
  const overdueCount = overdueEnriched.length
  const historyCount = historyFlattened.length

  const pendingTotal = pendingFlattened.reduce((s, p) => s + p.amount, 0)
  const overdueTotal = overdueEnriched.reduce((s, o) => s + o.balance_due, 0)

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink-900">Commissions</h1>
        <p className="text-sm text-ink-500 mt-1">
          Suivi des règlements et des commissions en retard
        </p>
      </div>

      {/* KPI */}
      <div className="grid gap-3 sm:grid-cols-2">
        {pendingCount > 0 && (
          <Card>
            <CardContent className="py-3 flex items-center gap-3">
              <Wallet className="h-5 w-5 text-warning-600 shrink-0" />
              <div className="text-sm">
                <p className="text-ink-900 font-medium tabular-nums">
                  {pendingCount} règlement{pendingCount > 1 ? 's' : ''} à valider
                </p>
                <p className="text-ink-500 text-xs">
                  Total : {pendingTotal.toLocaleString('fr-FR')} FCFA
                </p>
              </div>
            </CardContent>
          </Card>
        )}
        {overdueCount > 0 && (
          <Card className="border-danger-200">
            <CardContent className="py-3 flex items-center gap-3">
              <AlertTriangle className="h-5 w-5 text-danger-600 shrink-0" />
              <div className="text-sm">
                <p className="text-danger-900 font-medium tabular-nums">
                  {overdueCount} vendeur{overdueCount > 1 ? 's' : ''} en retard
                </p>
                <p className="text-danger-600 text-xs">
                  Total dû : {overdueTotal.toLocaleString('fr-FR')} FCFA
                </p>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 border-b border-cream-300">
        <Link
          href="/admin/commissions?tab=pending"
          className={`inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium border-b-2 -mb-px transition-colors ${
            tab === 'pending'
              ? 'border-berry-600 text-berry-700'
              : 'border-transparent text-ink-500 hover:text-ink-900'
          }`}
        >
          <Clock className="h-3.5 w-3.5" />
          À valider
          {pendingCount > 0 && (
            <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-warning-500 px-1.5 text-[10px] font-bold text-white">
              {pendingCount}
            </span>
          )}
        </Link>
        <Link
          href="/admin/commissions?tab=overdue"
          className={`inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium border-b-2 -mb-px transition-colors ${
            tab === 'overdue'
              ? 'border-berry-600 text-berry-700'
              : 'border-transparent text-ink-500 hover:text-ink-900'
          }`}
        >
          <AlertTriangle className="h-3.5 w-3.5" />
          En retard
          {overdueCount > 0 && (
            <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-danger-600 px-1.5 text-[10px] font-bold text-white">
              {overdueCount}
            </span>
          )}
        </Link>
        <Link
          href="/admin/commissions?tab=history"
          className={`inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium border-b-2 -mb-px transition-colors ${
            tab === 'history'
              ? 'border-berry-600 text-berry-700'
              : 'border-transparent text-ink-500 hover:text-ink-900'
          }`}
        >
          <CheckCircle2 className="h-3.5 w-3.5" />
          Historique
          {historyCount > 0 && (
            <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-cream-200 px-1.5 text-[10px] font-bold text-ink-700">
              {historyCount}
            </span>
          )}
        </Link>
      </div>

      {/* Overdue list */}
      {tab === 'overdue' && (
        <>
          {overdueEnriched.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <CheckCircle2 className="h-10 w-10 text-success-500 mx-auto mb-3" />
                <p className="font-medium text-ink-900">
                  Aucun vendeur en retard
                </p>
                <p className="text-sm text-ink-500 mt-1">
                  Tous les vendeurs sont à jour de leur commission.
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-2">
              {overdueEnriched.map((o) => (
                <Card key={o.seller_id} className="border-danger-200">
                  <CardContent className="py-4">
                    <div className="flex items-start justify-between gap-3 flex-wrap">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-medium text-ink-900">
                            {o.business_name}
                          </span>
                          <Badge variant="danger" className="text-[10px]">
                            {o.days_overdue} jour
                            {o.days_overdue > 1 ? 's' : ''} de retard
                          </Badge>
                          {o.is_suspended && (
                            <Badge variant="danger" className="text-[10px]">
                              Suspendu
                            </Badge>
                          )}
                        </div>
                        <p className="text-sm text-ink-700 mt-1">
                          Montant dû :{' '}
                          <strong className="tabular-nums">
                            {o.balance_due.toLocaleString('fr-FR')} FCFA
                          </strong>
                        </p>
                        <p className="text-xs text-ink-400 mt-0.5">
                          En retard depuis le{' '}
                          {new Date(o.overdue_since).toLocaleDateString(
                            'fr-FR'
                          )}
                        </p>
                      </div>
                      <div className="flex flex-col gap-1.5 shrink-0">
                        <Link
                          href={`/admin/vendeurs`}
                          className="inline-flex items-center gap-1.5 rounded-md border border-cream-300 bg-white px-3 py-1.5 text-xs font-medium text-ink-700 hover:border-berry-300 hover:text-berry-600"
                        >
                          Voir le vendeur
                          <ExternalLink className="h-3 w-3" />
                        </Link>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </>
      )}

      {/* Pending / History list */}
      {tab !== 'overdue' && (
        <>
          {tab === 'pending' &&
            (pendingFlattened.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center">
                  <Wallet className="h-10 w-10 text-ink-300 mx-auto mb-3" />
                  <p className="font-medium text-ink-900">
                    Aucun règlement en attente
                  </p>
                  <p className="text-sm text-ink-500 mt-1">
                    Les vendeurs déclarent leurs paiements depuis
                    /vendeur/finances.
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-2">
                {pendingFlattened.map((p) => (
                  <CommissionPaymentRow key={p.id} payment={p} />
                ))}
              </div>
            ))}

          {tab === 'history' &&
            (historyFlattened.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center">
                  <CheckCircle2 className="h-10 w-10 text-ink-300 mx-auto mb-3" />
                  <p className="font-medium text-ink-900">
                    Aucun règlement dans l’historique
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-2">
                {historyFlattened.map((p) => (
                  <CommissionPaymentRow key={p.id} payment={p} />
                ))}
              </div>
            ))}
        </>
      )}
    </div>
  )
}