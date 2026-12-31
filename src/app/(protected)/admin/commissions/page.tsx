import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { io } from 'next/cache'
import Link from 'next/link'
import { CheckCircle2, Clock, Wallet, AlertTriangle, Store, Gift, EyeOff } from 'lucide-react'
import { createClient, getCurrentUser } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { CommissionPaymentRow } from '@/components/admin/commission-payment-row'
import { StoreCommissionControls } from '@/components/admin/store-commission-controls'
import { getSellerCommissionStatus, type SellerCommissionStatus } from '@/lib/seller/balance'
import { COMMISSION_RULES, fcfa, formatDay } from '@/lib/commission/config'
import { getDefaultCommissionRate } from '@/lib/commission/rate'

export const metadata: Metadata = { title: 'Commissions — Admin' }
export const instant = false

type Tab = 'pending' | 'overdue' | 'stores' | 'history'

const PAYMENT_FIELDS = `
  id, amount, method, reference, payer_name, payer_phone, proof_path, notes, status,
  confirmed_at, rejection_reason, created_at,
  seller_profiles ( business_name )
`

function flatten(list: any[]) {
  return list.map((p) => ({ ...p, seller_name: p.seller_profiles?.business_name ?? null }))
}

const STATE_BADGE: Record<string, { label: string; variant: 'success' | 'warning' | 'danger' | 'neutral' | 'honey' }> = {
  exempt: { label: 'Gratuite', variant: 'honey' },
  clear: { label: 'À jour', variant: 'success' },
  invoiced: { label: 'Facturée', variant: 'warning' },
  overdue: { label: 'En retard', variant: 'danger' },
  suspended: { label: 'Masquée', variant: 'danger' },
}

interface Row {
  storeId: string
  storeName: string
  storeSlug: string
  sellerId: string
  sellerName: string
  exempt: boolean
  exemptNote: string | null
  rate: number | null
  status: SellerCommissionStatus
}

function StoreRow({ r, defaultRate }: { r: Row; defaultRate: number }) {
  const badge = STATE_BADGE[r.status.state]
  return (
    <Card className={r.status.state === 'overdue' || r.status.state === 'suspended' ? 'border-danger-200' : ''}>
      <CardContent className="py-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between" data-testid={`admin-store-commission-${r.storeId}`}>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <Link href={`/boutiques/${r.storeSlug}`} className="font-medium text-ink-900 hover:text-berry-700">
                {r.storeName}
              </Link>
              <Badge variant={badge.variant} className="text-[10px]">{badge.label}</Badge>
              {r.exempt && r.status.state !== 'exempt' && (
                <Badge variant="honey" className="text-[10px]">Gratuite</Badge>
              )}
              {!r.exempt && (
                <Badge variant={r.rate === null ? 'neutral' : 'info'} className="text-[10px]">
                  {r.rate === null ? `${defaultRate} % (standard)` : `${r.rate} % (personnalisé)`}
                </Badge>
              )}
              {r.status.is_pending && <Badge variant="warning" className="text-[10px]">Paiement à valider</Badge>}
            </div>
            <p className="text-xs text-ink-500 mt-0.5">{r.sellerName}</p>
            <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-0.5 text-xs sm:grid-cols-4">
              <span className="text-ink-500">À payer : <strong className="text-ink-900 tabular-nums">{fcfa(r.status.due_now)}</strong></span>
              <span className="text-ink-500">Mois en cours : <strong className="text-ink-900 tabular-nums">{fcfa(r.status.current_month)}</strong></span>
              {r.status.due_at && (
                <span className="text-ink-500">Échéance : <strong className="text-ink-900">{formatDay(r.status.due_at)}</strong></span>
              )}
              {r.status.is_overdue && (
                <span className="text-danger-600">{r.status.days_overdue} j de retard</span>
              )}
            </div>
            {r.exemptNote && <p className="mt-1 text-xs italic text-ink-500">Note : {r.exemptNote}</p>}
          </div>
          <StoreCommissionControls
            storeId={r.storeId}
            sellerId={r.sellerId}
            storeName={r.storeName}
            exempt={r.exempt}
            hidden={r.status.suspended}
            rate={r.rate}
            defaultRate={defaultRate}
          />
        </div>
      </CardContent>
    </Card>
  )
}

function Empty({ icon, title, text }: { icon: React.ReactNode; title: string; text?: string }) {
  return (
    <Card>
      <CardContent className="py-12 text-center">
        <div className="mx-auto mb-3 w-fit">{icon}</div>
        <p className="font-medium text-ink-900">{title}</p>
        {text && <p className="text-sm text-ink-500 mt-1">{text}</p>}
      </CardContent>
    </Card>
  )
}

export default async function AdminCommissionsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>
}) {
  await io()
  const params = await searchParams
  const tab: Tab = (['pending', 'overdue', 'stores', 'history'] as const).includes(params.tab as Tab)
    ? (params.tab as Tab)
    : 'pending'

  const supabase = await createClient()
  const user = await getCurrentUser()
  if (!user) redirect('/connexion')
  const { data: profile } = await supabase.from('user_profiles').select('role').eq('id', user.id).single()
  if (!profile || (profile.role !== 'admin' && profile.role !== 'super_admin')) redirect('/')

  const admin = createAdminClient()
  const [{ data: pendingRaw }, { data: historyRaw }, { data: storesRaw }] = await Promise.all([
    admin.from('commission_payments').select(PAYMENT_FIELDS).eq('status', 'pending').order('created_at'),
    admin
      .from('commission_payments')
      .select(PAYMENT_FIELDS)
      .in('status', ['confirmed', 'rejected'])
      .order('confirmed_at', { ascending: false })
      .limit(100),
    admin
      .from('stores')
      .select('id, name, slug, seller_id, commission_exempt, commission_exempt_note, commission_rate, seller_profiles!inner ( business_name, status )')
      .eq('seller_profiles.status', 'approved')
      .order('name'),
  ])

  const defaultRate = await getDefaultCommissionRate()
  const sellerIds = [...new Set((storesRaw ?? []).map((s: any) => s.seller_id))]
  const statuses = new Map(
    await Promise.all(sellerIds.map(async (id) => [id, await getSellerCommissionStatus(id)] as const))
  )

  const rows: Row[] = (storesRaw ?? []).map((s: any) => ({
    storeId: s.id,
    storeName: s.name,
    storeSlug: s.slug,
    sellerId: s.seller_id,
    sellerName: s.seller_profiles?.business_name ?? '',
    exempt: s.commission_exempt,
    exemptNote: s.commission_exempt_note,
    rate: s.commission_rate === null ? null : Number(s.commission_rate),
    status: statuses.get(s.seller_id)!,
  }))

  const overdueRows = rows.filter((r) => r.status.state === 'overdue' || r.status.state === 'suspended')
  // Liens temporaires (1 h) vers les captures privées
  const proofPaths = [...(pendingRaw ?? []), ...(historyRaw ?? [])]
    .map((p: any) => p.proof_path)
    .filter(Boolean) as string[]
  const signed = proofPaths.length
    ? (await admin.storage.from('commission-proofs').createSignedUrls(proofPaths, 3600)).data ?? []
    : []
  const proofUrl = new Map(signed.map((x) => [x.path, x.signedUrl]))
  const withProof = (list: any[]) =>
    flatten(list).map((p) => ({ ...p, proof_url: p.proof_path ? proofUrl.get(p.proof_path) ?? null : null }))
  const pending = withProof(pendingRaw ?? [])
  const history = withProof(historyRaw ?? [])
  const exemptCount = rows.filter((r) => r.exempt).length
  const dueTotal = rows.reduce((s, r) => s + r.status.due_now, 0)
  const currentTotal = rows.reduce((s, r) => s + r.status.current_month, 0)

  const tabs: { key: Tab; label: string; icon: React.ReactNode; count?: number; tone?: string }[] = [
    { key: 'pending', label: 'À valider', icon: <Clock className="h-3.5 w-3.5" />, count: pending.length, tone: 'bg-warning-500 text-white' },
    { key: 'overdue', label: 'En retard', icon: <AlertTriangle className="h-3.5 w-3.5" />, count: overdueRows.length, tone: 'bg-danger-600 text-white' },
    { key: 'stores', label: 'Boutiques', icon: <Store className="h-3.5 w-3.5" />, count: rows.length, tone: 'bg-cream-200 text-ink-700' },
    { key: 'history', label: 'Historique', icon: <CheckCircle2 className="h-3.5 w-3.5" /> },
  ]

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink-900">Commissions</h1>
        <p className="text-sm text-ink-500 mt-1">
          Relevé le 1er · paiement avant le {1 + COMMISSION_RULES.paymentDays} · boutique masquée le{' '}
          {1 + COMMISSION_RULES.paymentDays + COMMISSION_RULES.suspendAfterDueDays} si impayé
        </p>
      </div>

      <div className="grid gap-3 grid-cols-2 sm:grid-cols-4">
        {[
          { icon: <Wallet className="h-4 w-4 text-warning-600" />, label: 'À valider', value: fcfa(pending.reduce((s, p) => s + Number(p.amount), 0)), id: 'kpi-pending' },
          { icon: <AlertTriangle className="h-4 w-4 text-danger-600" />, label: 'Facturé impayé', value: fcfa(dueTotal), id: 'kpi-due' },
          { icon: <Clock className="h-4 w-4 text-info-600" />, label: 'Mois en cours', value: fcfa(currentTotal), id: 'kpi-current' },
          { icon: <Gift className="h-4 w-4 text-honey-600" />, label: 'Boutiques gratuites', value: String(exemptCount), id: 'kpi-exempt' },
        ].map((k) => (
          <Card key={k.id}>
            <CardContent className="py-3">
              <p className="flex items-center gap-1.5 text-xs text-ink-500">{k.icon}{k.label}</p>
              <p className="mt-1 font-bold tabular-nums text-ink-900" data-testid={k.id}>{k.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="flex items-center gap-1 overflow-x-auto border-b border-cream-300">
        {tabs.map((t) => (
          <Link
            key={t.key}
            href={`/admin/commissions?tab=${t.key}`}
            data-testid={`commission-tab-${t.key}`}
            className={`inline-flex shrink-0 items-center gap-1.5 px-3 py-2 text-sm font-medium border-b-2 -mb-px transition-colors ${
              tab === t.key ? 'border-berry-600 text-berry-700' : 'border-transparent text-ink-500 hover:text-ink-900'
            }`}
          >
            {t.icon}
            {t.label}
            {!!t.count && (
              <span className={`inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[10px] font-bold ${t.tone}`}>
                {t.count}
              </span>
            )}
          </Link>
        ))}
      </div>

      {tab === 'pending' &&
        (pending.length === 0 ? (
          <Empty icon={<Wallet className="h-10 w-10 text-ink-300" />} title="Aucun paiement à valider" text="Vérifiez la référence dans votre historique Orange Money avant de valider." />
        ) : (
          <div className="space-y-2">
            {pending.map((p) => <CommissionPaymentRow key={p.id} payment={p} />)}
          </div>
        ))}

      {tab === 'overdue' &&
        (overdueRows.length === 0 ? (
          <Empty icon={<CheckCircle2 className="h-10 w-10 text-success-500" />} title="Aucune boutique en retard" />
        ) : (
          <div className="space-y-2">{overdueRows.map((r) => <StoreRow key={r.storeId} r={r} defaultRate={defaultRate} />)}</div>
        ))}

      {tab === 'stores' && (
        <div className="space-y-2">
          <p className="flex items-start gap-1.5 text-xs text-ink-500">
            <EyeOff className="h-3.5 w-3.5 shrink-0 mt-0.5" /> « Rendre gratuite » s&apos;applique aux nouvelles commandes et à celles
            pas encore livrées. « Masquer » cache la boutique aux clients ; elle réapparaît dès qu&apos;un paiement
            solde la dette.
          </p>
          {rows.map((r) => <StoreRow key={r.storeId} r={r} defaultRate={defaultRate} />)}
        </div>
      )}

      {tab === 'history' &&
        (history.length === 0 ? (
          <Empty icon={<CheckCircle2 className="h-10 w-10 text-ink-300" />} title="Aucun paiement traité" />
        ) : (
          <div className="space-y-2">{history.map((p) => <CommissionPaymentRow key={p.id} payment={p} />)}</div>
        ))}
    </div>
  )
}
