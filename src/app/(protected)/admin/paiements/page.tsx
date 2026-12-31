import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { io } from 'next/cache'
import {
  Clock,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import {
  Card,
  CardContent,
} from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ValidatePaymentButton } from '@/components/seller/validate-payment-button'
import { ResendInstructionsButton } from '@/components/admin/resend-instructions-button'
import { RunPaymentCronButton } from '@/components/admin/run-payment-cron-button'

export const metadata: Metadata = { title: 'Paiements — Admin' }
export const instant = false

type Tab = 'review' | 'waiting' | 'all'

export default async function AdminPaymentsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>
}) {
  await io()
  const params = await searchParams
  const tab = (params.tab as Tab) || 'review'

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

  // Toutes les commandes en attente de paiement (une seule query, on filtre côté JS)
  const { data: orders } = await supabase
    .from('orders')
    .select(
      `
      id, order_number, status, total, payment_method, payment_status,
      payment_reference, created_at, awaiting_payment_since,
      stores ( name, slug, mobile_money_number )
    `
    )
    .eq('status', 'awaiting_payment')
    .order('awaiting_payment_since', { ascending: true })

  const allOrders = orders ?? []
  const reviewOrders = allOrders.filter((o: any) => o.payment_reference)
  const waitingOrders = allOrders.filter((o: any) => !o.payment_reference)

  const list =
    tab === 'review'
      ? reviewOrders
      : tab === 'waiting'
      ? waitingOrders
      : allOrders

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 space-y-6">
      {/* Header avec bouton cron */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-ink-900">
            Paiements mobiles
          </h1>
          <p className="text-sm text-ink-500 mt-1">
            Commandes en attente de validation de paiement mobile
          </p>
        </div>
        <RunPaymentCronButton />
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 border-b border-cream-300">
        <TabLink
          href="/admin/paiements?tab=review"
          active={tab === 'review'}
        >
          À vérifier ({reviewOrders.length})
        </TabLink>
        <TabLink
          href="/admin/paiements?tab=waiting"
          active={tab === 'waiting'}
        >
          En attente client ({waitingOrders.length})
        </TabLink>
        <TabLink href="/admin/paiements?tab=all" active={tab === 'all'}>
          Toutes ({allOrders.length})
        </TabLink>
      </div>

      {/* Liste */}
      {list.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <CheckCircle2 className="h-10 w-10 text-success-500 mx-auto mb-3" />
            <p className="font-medium text-ink-900">
              Aucun paiement dans cette vue
            </p>
            <p className="text-sm text-ink-500 mt-1">
              {tab === 'review' && 'Toutes les références soumises ont été traitées.'}
              {tab === 'waiting' && 'Aucune commande en attente de référence client.'}
              {tab === 'all' && 'Aucune commande en attente de paiement.'}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {list.map((o: any) => {
            const store: any = o.stores
            const hasRef = Boolean(o.payment_reference)

            return (
              <Card key={o.id}>
                <CardContent className="py-4 space-y-3">
                  {/* En-tête */}
                  <div className="flex items-start justify-between gap-4 flex-wrap">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono font-medium text-ink-900">
                          {o.order_number}
                        </span>
                        {hasRef ? (
                          <Badge variant="warning">
                            <Clock className="h-3 w-3" />
                            À vérifier
                          </Badge>
                        ) : (
                          <Badge variant="default">
                            <AlertCircle className="h-3 w-3" />
                            Attente client
                          </Badge>
                        )}
                      </div>
                      <p className="text-sm text-ink-600 mt-1">
                        {store?.name ?? 'Boutique'} ·{' '}
                        {o.total.toLocaleString('fr-FR')} FCFA
                      </p>
                      <p className="text-xs text-ink-400 mt-0.5">
                        En attente depuis{' '}
                        {o.awaiting_payment_since
                          ? new Date(o.awaiting_payment_since).toLocaleString(
                              'fr-FR',
                              {
                                day: '2-digit',
                                month: 'short',
                                hour: '2-digit',
                                minute: '2-digit',
                              }
                            )
                          : new Date(o.created_at).toLocaleString('fr-FR', {
                              day: '2-digit',
                              month: 'short',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                      </p>
                    </div>

                    <Link
                      href={`/admin/commandes/${o.id}`}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-berry-600 hover:text-berry-700"
                    >
                      Voir la commande
                      <ExternalLink className="h-3 w-3" />
                    </Link>
                  </div>

                  {/* Bloc référence */}
                  {hasRef ? (
                    <div className="rounded-lg bg-cream-100 border border-cream-300 p-3 space-y-2">
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-500">
                          Référence de transaction
                        </p>
                        <p className="font-mono text-sm font-semibold text-ink-900 mt-0.5">
                          {o.payment_reference}
                        </p>
                      </div>
                      <p className="text-xs text-ink-500">
                        Vérifiez que le transfert correspond au numéro marchand{' '}
                        <strong>{store?.mobile_money_number}</strong>, puis
                        validez ou renvoyez les instructions.
                      </p>
                      <div className="flex items-center gap-2 flex-wrap pt-1">
                        <ValidatePaymentButton orderId={o.id} />
                        <ResendInstructionsButton orderId={o.id} />
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-lg bg-cream-100 border border-cream-300 p-3 space-y-2">
                      <p className="text-sm text-ink-600">
                        Le client n&apos;a pas encore soumis sa référence de
                        transaction.
                      </p>
                      <ResendInstructionsButton orderId={o.id} />
                    </div>
                  )}
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}

function TabLink({
  href,
  active,
  children,
}: {
  href: string
  active: boolean
  children: React.ReactNode
}) {
  return (
    <Link
      href={href}
      className={`px-3 py-2 text-sm font-medium border-b-2 -mb-px transition-colors ${
        active
          ? 'border-berry-600 text-berry-700'
          : 'border-transparent text-ink-500 hover:text-ink-900'
      }`}
    >
      {children}
    </Link>
  )
}