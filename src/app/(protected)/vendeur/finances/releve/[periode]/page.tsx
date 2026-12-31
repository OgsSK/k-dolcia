import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { io } from 'next/cache'
import { ArrowLeft } from 'lucide-react'
import { getCurrentUser } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { PrintButton } from '@/components/seller/print-button'
import { getSellerCommissionStatus } from '@/lib/seller/balance'
import { COMMISSION_PAYMENT, fcfa, formatDay, periodKey, periodLabel } from '@/lib/commission/config'

export const metadata: Metadata = { title: 'Relevé de commission' }
export const instant = false

const methodLabels: Record<string, string> = {
  orange_money: 'Orange Money',
  moov_money: 'Moov Money',
  wave: 'Wave',
  bank_transfer: 'Virement',
  cash: 'Espèces',
  other: 'Autre',
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={`flex justify-between py-1 ${strong ? 'font-bold text-ink-900' : 'text-ink-700'}`}>
      <span>{label}</span>
      <span className="tabular-nums">{value}</span>
    </div>
  )
}

export default async function StatementPage({
  params,
}: {
  params: Promise<{ periode: string }>
}) {
  await io()
  const { periode } = await params
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(periode) || periode > periodKey(new Date())) notFound()

  const user = await getCurrentUser()
  if (!user) redirect('/connexion')

  const admin = createAdminClient()
  const { data: seller } = await admin
    .from('seller_profiles')
    .select('id, status, business_name, contact_email, contact_phone')
    .eq('user_id', user.id)
    .maybeSingle()
  if (!seller || seller.status !== 'approved') redirect('/vendeur')

  const [y, m] = periode.split('-').map(Number)
  const start = new Date(Date.UTC(y, m - 1, 1))
  const end = new Date(Date.UTC(y, m, 1))

  const { data: stores } = await admin.from('stores').select('id, name').eq('seller_id', seller.id)
  const storeIds = (stores ?? []).map((s) => s.id)

  const [{ data: ordersRaw }, { data: paymentsRaw }, status] = await Promise.all([
    storeIds.length
      ? admin
          .from('orders')
          .select('id, order_number, subtotal, discount_amount, commission_rate, commission_amount, delivered_at, completed_at, updated_at, refunds ( commission_refunded, status )')
          .in('store_id', storeIds)
          .in('status', ['delivered', 'completed'])
          .gte('updated_at', start.toISOString())
      : Promise.resolve({ data: [] as any[] }),
    admin
      .from('commission_payments')
      .select('amount, method, reference, confirmed_at')
      .eq('seller_id', seller.id)
      .eq('status', 'confirmed')
      .gte('confirmed_at', start.toISOString())
      .lt('confirmed_at', end.toISOString())
      .order('confirmed_at'),
    getSellerCommissionStatus(seller.id),
  ])

  const orders = (ordersRaw ?? [])
    .map((o: any) => {
      const doneAt = new Date(o.completed_at ?? o.delivered_at ?? o.updated_at)
      const refunded = (o.refunds ?? [])
        .filter((r: any) => r.status === 'completed')
        .reduce((s: number, r: any) => s + Number(r.commission_refunded ?? 0), 0)
      const base = Number(o.subtotal ?? 0) - Number(o.discount_amount ?? 0)
      return { ...o, doneAt, refunded, base, commission: Number(o.commission_amount ?? 0) }
    })
    .filter((o) => o.doneAt >= start && o.doneAt < end)
    .sort((a, b) => a.doneAt.getTime() - b.doneAt.getTime())

  const payments = paymentsRaw ?? []
  const totalBase = orders.reduce((s, o) => s + o.base, 0)
  const totalCommission = orders.reduce((s, o) => s + o.commission, 0)
  const totalRefunded = orders.reduce((s, o) => s + o.refunded, 0)
  const totalPaid = payments.reduce((s, p) => s + Number(p.amount), 0)
  const label = periodLabel(periode)

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 lg:px-8">
      <div className="print-hide mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link href="/vendeur/finances" className="inline-flex items-center gap-1.5 text-sm text-ink-600 hover:text-berry-700" data-testid="statement-back-link">
          <ArrowLeft className="h-4 w-4" /> Finances
        </Link>
        <PrintButton />
      </div>

      <article className="print-area rounded-xl border border-cream-300 bg-white p-6 sm:p-8 text-sm" data-testid="commission-statement">
        <header className="flex flex-wrap items-start justify-between gap-4 border-b border-cream-300 pb-4">
          <div>
            <p className="font-serif text-2xl font-semibold text-ink-900">K&apos;Dolcia</p>
            <p className="text-xs text-ink-500">Relevé de commission</p>
          </div>
          <div className="text-right">
            <p className="text-lg font-semibold capitalize text-ink-900" data-testid="statement-period">{label}</p>
            <p className="text-xs text-ink-500">Édité le {formatDay(new Date())} {new Date().getUTCFullYear()}</p>
          </div>
        </header>

        <section className="mt-4">
          <p className="font-medium text-ink-900">{seller.business_name}</p>
          <p className="text-xs text-ink-500">
            {(stores ?? []).map((s) => s.name).join(', ')}
            {seller.contact_phone && ` · ${seller.contact_phone}`}
            {seller.contact_email && ` · ${seller.contact_email}`}
          </p>
        </section>

        <section className="mt-6">
          <h2 className="mb-2 font-semibold text-ink-900">Commandes livrées</h2>
          {orders.length === 0 ? (
            <p className="text-ink-500">Aucune commande livrée sur cette période.</p>
          ) : (
            <div className="-mx-2 overflow-x-auto px-2">
            <table className="w-full min-w-[520px] text-xs" data-testid="statement-orders-table">
              <thead>
                <tr className="border-b border-cream-300 text-left text-ink-500">
                  <th className="py-1.5 font-medium">Date</th>
                  <th className="py-1.5 font-medium">Commande</th>
                  <th className="py-1.5 text-right font-medium">Produits</th>
                  <th className="py-1.5 text-right font-medium">Taux</th>
                  <th className="py-1.5 text-right font-medium">Commission</th>
                  <th className="py-1.5 text-right font-medium">Annulée</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.id} className="border-b border-cream-200">
                    <td className="py-1.5">{o.doneAt.toLocaleDateString('fr-FR', { timeZone: 'UTC' })}</td>
                    <td className="py-1.5">{o.order_number}</td>
                    <td className="py-1.5 text-right tabular-nums">{fcfa(o.base)}</td>
                    <td className="py-1.5 text-right tabular-nums">{Number(o.commission_rate ?? 0)} %</td>
                    <td className="py-1.5 text-right tabular-nums">{fcfa(o.commission)}</td>
                    <td className="py-1.5 text-right tabular-nums">{o.refunded > 0 ? `−${fcfa(o.refunded)}` : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          )}
        </section>

        <section className="mt-6 ml-auto max-w-xs">
          <Row label="Ventes (produits)" value={fcfa(totalBase)} />
          <Row label="Commission" value={fcfa(totalCommission)} />
          <Row label="Annulée (remboursements)" value={totalRefunded > 0 ? `−${fcfa(totalRefunded)}` : fcfa(0)} />
          <div className="border-t border-cream-300 mt-1 pt-1">
            <Row label={`Commission de ${label}`} value={fcfa(totalCommission - totalRefunded)} strong />
          </div>
        </section>

        <section className="mt-6">
          <h2 className="mb-2 font-semibold text-ink-900">Paiements validés sur la période</h2>
          {payments.length === 0 ? (
            <p className="text-ink-500">Aucun paiement validé sur cette période.</p>
          ) : (
            payments.map((p, i) => (
              <Row
                key={i}
                label={`${formatDay(p.confirmed_at!)} · ${methodLabels[p.method] ?? p.method} · réf. ${p.reference}`}
                value={fcfa(Number(p.amount))}
              />
            ))
          )}
          {payments.length > 0 && <Row label="Total payé" value={fcfa(totalPaid)} strong />}
        </section>

        <footer className="mt-8 rounded-lg bg-cream-50 p-4 text-xs text-ink-600">
          <p className="font-medium text-ink-900" data-testid="statement-balance">
            Solde restant dû à ce jour : {fcfa(status.balance_due)}
          </p>
          <p className="mt-1">
            Paiement par {COMMISSION_PAYMENT.provider} au {COMMISSION_PAYMENT.number} ({COMMISSION_PAYMENT.holder}),
            puis déclaration dans votre espace Finances. Les commandes annulées, refusées ou remboursées ne sont pas
            facturées.
          </p>
        </footer>
      </article>
    </div>
  )
}
