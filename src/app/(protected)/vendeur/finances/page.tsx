// src/app/(protected)/vendeur/finances/page.tsx
import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { io } from 'next/cache'
import {
  CheckCircle2,
  Clock,
  XCircle,
  AlertCircle,
  Receipt,
  CalendarDays,
  Percent,
  FileText,
  Paperclip,
} from 'lucide-react'
import { createClient, getCurrentUser } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Divider } from '@/components/ui/divider'
import { CommissionPaymentForm } from '@/components/seller/commission-payment-form'
import { CommissionRealtimeRefresher } from '@/components/seller/commission-realtime-refresher'
import { CommissionStatusBanner } from '@/components/seller/commission-status-banner'
import { getSellerCommissionStatus } from '@/lib/seller/balance'
import { getCommissionRate } from '@/lib/commission/rate'
import {
  COMMISSION_RULES,
  fcfa,
  formatDay,
  monthStart,
  nextMonthStart,
  periodKey,
  periodLabel,
} from '@/lib/commission/config'
import Link from 'next/link'

export const metadata: Metadata = { title: 'Finances' }
export const instant = false

const paymentStatus: Record<
  string,
  { label: string; variant: 'warning' | 'success' | 'danger' }
> = {
  pending: { label: 'En vérification', variant: 'warning' },
  confirmed: { label: 'Validé', variant: 'success' },
  rejected: { label: 'Refusé', variant: 'danger' },
}

const methodLabels: Record<string, string> = {
  orange_money: 'Orange Money',
  moov_money: 'Moov Money',
  wave: 'Wave',
  bank_transfer: 'Virement',
  cash: 'Espèces',
  other: 'Autre',
}

function Kpi({
  icon,
  label,
  value,
  hint,
  testId,
}: {
  icon: React.ReactNode
  label: string
  value: string
  hint: string
  testId: string
}) {
  return (
    <Card>
      <CardContent className="py-4">
        <p className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-ink-500">
          {icon}
          {label}
        </p>
        <p
          className="mt-2 text-2xl font-bold tabular-nums text-ink-900"
          data-testid={testId}
        >
          {value}
        </p>
        <p className="mt-1 text-xs text-ink-500">{hint}</p>
      </CardContent>
    </Card>
  )
}

function Calendar() {
  const r = COMMISSION_RULES
  const steps = [
    { day: '1er', text: 'Relevé du mois précédent' },
    { day: `${1 + r.paymentDays - r.preReminderDays}`, text: 'Rappel' },
    { day: `${1 + r.paymentDays}`, text: 'Date limite de paiement' },
    {
      day: `${1 + r.paymentDays + r.suspendAfterDueDays}`,
      text: 'Boutique masquée si impayé',
    },
  ]
  return (
    <ol
      className="grid grid-cols-2 gap-2 sm:grid-cols-4"
      data-testid="commission-calendar"
    >
      {steps.map((s) => (
        <li
          key={s.day}
          className="rounded-lg border border-cream-300 bg-white p-3"
        >
          <p className="text-lg font-bold text-berry-700">{s.day}</p>
          <p className="text-xs text-ink-600">{s.text}</p>
        </li>
      ))}
    </ol>
  )
}

export default async function FinancesPage() {
  await io()

  const supabase = await createClient()
  const user = await getCurrentUser()
  if (!user) redirect('/connexion')

  const { data: seller } = await supabase
    .from('seller_profiles')
    .select('id, status, business_name')
    .eq('user_id', user.id)
    .maybeSingle()

  if (!seller || seller.status !== 'approved') redirect('/vendeur')

  const admin = createAdminClient()
  const now = new Date()
  const cutoff = monthStart(now)

  const [status, { data: storesRaw }, { data: paymentsRaw }] =
    await Promise.all([
      getSellerCommissionStatus(seller.id),
      admin
        .from('stores')
        .select('id, commission_exempt, commission_rate')
        .eq('seller_id', seller.id),
      admin
        .from('commission_payments')
        .select(
          'id, amount, method, reference, payer_name, payer_phone, proof_path, notes, status, rejection_reason, created_at'
        )
        .eq('seller_id', seller.id)
        .order('created_at', { ascending: false }),
    ])

  const storeIds = (storesRaw ?? []).map((s) => s.id)
  const exempt = status.exempt
  const [rate, { data: ordersRaw }] = await Promise.all([
    getCommissionRate(
      seller.id,
      exempt,
      storesRaw?.[0]?.commission_rate ?? null
    ),
    storeIds.length
      ? admin
          .from('orders')
          .select(
            'id, order_number, subtotal, discount_amount, commission_rate, commission_amount, delivered_at, completed_at, updated_at, refunds ( commission_refunded, status )'
          )
          .in('store_id', storeIds)
          .in('status', ['delivered', 'completed'])
          .order('updated_at', { ascending: false })
          .limit(40)
      : Promise.resolve({ data: [] as any[] }),
  ])

  const payments = paymentsRaw ?? []
  const pendingPayment =
    payments.find((p: any) => p.status === 'pending') ?? null

  const orders = (ordersRaw ?? []).map((o: any) => {
    const doneAt = new Date(o.completed_at ?? o.delivered_at ?? o.updated_at)
    const refunded = (o.refunds ?? [])
      .filter((r: any) => r.status === 'completed')
      .reduce(
        (s: number, r: any) => s + Number(r.commission_refunded ?? 0),
        0
      )
    return {
      ...o,
      doneAt,
      refunded,
      billed: doneAt < cutoff,
      net: Number(o.commission_amount ?? 0) - refunded,
    }
  })

  const payAmount = status.due_now > 0 ? status.due_now : status.balance_due
  const months = [
    ...new Set([
      periodKey(now),
      ...orders.map((o) => periodKey(o.doneAt)),
    ]),
  ]
    .sort()
    .reverse()
    .slice(0, 12)

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 lg:px-8 space-y-6">
      {/* ✅ Temps réel : bascule auto dès que l'admin valide/rejette
          un paiement, ou dès qu'un nouveau paiement est inséré. */}
      <CommissionRealtimeRefresher sellerId={seller.id} />

      <div>
        <h1 className="text-2xl font-bold text-ink-900">Finances</h1>
        <p className="text-sm text-ink-500 mt-1">
          Votre commission K&apos;Dolcia, mois par mois
        </p>
      </div>

      <CommissionStatusBanner status={status} />

      <div className="grid gap-3 sm:grid-cols-3">
        <Kpi
  icon={<Receipt className="h-3.5 w-3.5" />}
  label="À payer maintenant"
  value={fcfa(status.due_now)}
  hint={
    status.due_at
      ? `Avant le ${formatDay(status.due_at)}`
      : status.due_now > 0
      ? 'Paiement attendu'
      : 'Rien à régler pour le moment'
  }
  testId="finances-due-now"
/>
        <Kpi
          icon={<CalendarDays className="h-3.5 w-3.5" />}
          label="Mois en cours"
          value={fcfa(status.current_month)}
          hint={`Sera facturé le ${formatDay(nextMonthStart(now))}`}
          testId="finances-current-month"
        />
        <Kpi
          icon={<Percent className="h-3.5 w-3.5" />}
          label="Votre taux"
          value={exempt ? 'Offert' : `${rate.rate} %`}
          hint={
            exempt
              ? 'Aucune commission sur vos ventes'
              : 'Sur le montant des produits (hors livraison)'
          }
          testId="finances-rate"
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Comment ça marche</CardTitle>
          <CardDescription>
            La commission n&apos;est due que sur les commandes livrées. Une
            commande annulée, refusée ou remboursée n&apos;est pas facturée.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Calendar />
        </CardContent>
      </Card>

      {payAmount > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Régler ma commission
            </CardTitle>
            <CardDescription>
              {status.due_now > 0
                ? 'Payez puis déclarez votre paiement pour que nous le validions.'
                : 'Vous pouvez aussi payer en avance le mois en cours.'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {/* ✅ Si un paiement est déjà en attente, on affiche un état
                « en attente » côté formulaire (dérivé de la DB). Le
                realtime + router.refresh() ramène l'état à jour dès que
                l'admin agit. */}
            <CommissionPaymentForm
              suggestedAmount={payAmount}
              existingPending={
                pendingPayment
                  ? {
                      reference: pendingPayment.reference,
                      amount: pendingPayment.amount,
                      created_at: pendingPayment.created_at,
                    }
                  : null
              }
            />
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Détail par commande</CardTitle>
          <CardDescription>
            Les 40 dernières commandes livrées
          </CardDescription>
        </CardHeader>
        <CardContent>
          {orders.length === 0 ? (
            <p className="py-6 text-center text-sm text-ink-400">
              Aucune commande livrée pour le moment
            </p>
          ) : (
            <div
              className="divide-y divide-cream-200"
              data-testid="finances-orders-list"
            >
              {orders.map((o) => (
                <div
                  key={o.id}
                  className="flex items-center justify-between gap-3 py-2.5 text-sm"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-ink-900">
                      {o.order_number}
                    </p>
                    <p className="text-xs text-ink-500">
                      Livrée le {formatDay(o.doneAt)} ·{' '}
                      {fcfa(
                        Number(o.subtotal) -
                          Number(o.discount_amount ?? 0)
                      )}{' '}
                      · {Number(o.commission_rate ?? 0)} %
                      {o.refunded > 0 &&
                        ` · ${fcfa(o.refunded)} annulés (remboursement)`}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-semibold tabular-nums text-ink-900">
                      {fcfa(o.net)}
                    </p>
                    <Badge
                      variant={o.billed ? 'default' : 'info'}
                      className="text-[10px]"
                    >
                      {o.billed ? 'Facturée' : 'Mois en cours'}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
          <Divider className="my-3" />
          <div className="grid grid-cols-2 gap-y-1 text-sm">
            <span className="text-ink-500">
              Ventes livrées (total)
            </span>
            <span className="text-right tabular-nums">
              {fcfa(status.revenue)}
            </span>
            <span className="text-ink-500">Commission totale</span>
            <span className="text-right tabular-nums">
              {fcfa(status.commission_due)}
            </span>
            <span className="text-ink-500">
              Annulée (remboursements)
            </span>
            <span className="text-right tabular-nums text-success-700">
              {status.commission_refunded > 0 ? '−' : ''}
              {fcfa(status.commission_refunded)}
            </span>
            <span className="text-ink-500">Déjà payé</span>
            <span className="text-right tabular-nums text-success-700">
              {status.commission_paid > 0 ? '−' : ''}
              {fcfa(status.commission_paid)}
            </span>
            <span className="font-semibold text-ink-900">
              Solde total
            </span>
            <span
              className="text-right font-bold tabular-nums"
              data-testid="finances-total-balance"
            >
              {fcfa(status.balance_due)}
            </span>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <FileText className="h-4 w-4 text-berry-600" />
            Mes relevés mensuels
          </CardTitle>
          <CardDescription>
            À télécharger en PDF ou à imprimer
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div
            className="flex flex-wrap gap-2"
            data-testid="finances-statements-list"
          >
            {months.map((k) => (
              <Link
                key={k}
                href={`/vendeur/finances/releve/${k}`}
                data-testid={`finances-statement-link-${k}`}
                className="rounded-full border border-cream-300 bg-white px-3 py-1.5 text-sm capitalize text-ink-700 transition-colors hover:border-berry-300 hover:text-berry-700"
              >
                {periodLabel(k)}
                {k === periodKey(now) && ' (en cours)'}
              </Link>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Mes paiements</CardTitle>
        </CardHeader>
        <CardContent>
          {payments.length === 0 ? (
            <p className="py-6 text-center text-sm text-ink-400">
              Aucun paiement déclaré
            </p>
          ) : (
            <div
              className="space-y-2"
              data-testid="finances-payments-list"
            >
              {payments.map((p: any) => {
                const st =
                  paymentStatus[p.status] ?? paymentStatus.pending
                return (
                  <div
                    key={p.id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-cream-300 bg-white p-3"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-medium text-sm tabular-nums text-ink-900">
                          {fcfa(p.amount)}
                        </span>
                        <Badge
                          variant={st.variant}
                          className="text-[10px]"
                        >
                          {st.label}
                        </Badge>
                      </div>
                      <p className="text-xs text-ink-500 mt-0.5">
                        {methodLabels[p.method] ?? p.method} · réf.{' '}
                        {p.reference} ·{' '}
                        {new Date(p.created_at).toLocaleDateString(
                          'fr-FR'
                        )}
                        {p.proof_path && (
                          <span className="ml-1 inline-flex items-center gap-0.5">
                            ·{' '}
                            <Paperclip className="h-3 w-3" /> capture
                            jointe
                          </span>
                        )}
                      </p>
                      {p.status === 'rejected' &&
                        p.rejection_reason && (
                          <p className="text-xs text-danger-600 mt-0.5">
                            Motif : {p.rejection_reason}
                          </p>
                        )}
                    </div>
                    {p.status === 'confirmed' && (
                      <CheckCircle2 className="h-5 w-5 text-success-600 shrink-0" />
                    )}
                    {p.status === 'pending' && (
                      <Clock className="h-5 w-5 text-warning-600 shrink-0" />
                    )}
                    {p.status === 'rejected' && (
                      <XCircle className="h-5 w-5 text-danger-600 shrink-0" />
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <div className="rounded-xl border border-cream-300 bg-cream-50 p-4 text-sm text-ink-600 flex items-start gap-2">
        <AlertCircle className="h-4 w-4 text-ink-400 shrink-0 mt-0.5" />
        <p>
          Le taux est fixé au moment de chaque commande. Si une commande
          livrée est ensuite remboursée, la commission correspondante est
          annulée automatiquement et déduite de votre prochain relevé.
        </p>
      </div>
    </div>
  )
}