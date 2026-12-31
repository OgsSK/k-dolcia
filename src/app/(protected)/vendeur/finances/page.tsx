import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { io } from 'next/cache'
import {
  Wallet,
  TrendingDown,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Alert } from '@/components/ui/alert'
import { Divider } from '@/components/ui/divider'
import { CommissionPaymentForm } from '@/components/seller/commission-payment-form'
import {
  getSellerCommissionBalance,
  getSellerCommissionStatus,
} from '@/lib/seller/balance'

export const metadata: Metadata = { title: 'Finances' }
export const instant = false

const paymentStatusLabels: Record<string, string> = {
  pending: 'En attente de validation',
  confirmed: 'Confirmé',
  rejected: 'Rejeté',
}

const paymentStatusVariants: Record<
  string,
  'default' | 'success' | 'warning' | 'danger' | 'info'
> = {
  pending: 'warning',
  confirmed: 'success',
  rejected: 'danger',
}

const methodLabels: Record<string, string> = {
  orange_money: 'Orange Money',
  moov_money: 'Moov Money',
  wave: 'Wave',
  bank_transfer: 'Virement bancaire',
  cash: 'Espèces',
  other: 'Autre',
}

export default async function FinancesPage() {
  await io()

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/connexion')

  const { data: seller } = await supabase
    .from('seller_profiles')
    .select('id, status, business_name')
    .eq('user_id', user.id)
    .maybeSingle()

  if (!seller || seller.status !== 'approved') redirect('/vendeur')

  // ✅ Solde commission (helper central)
  const balance = await getSellerCommissionBalance(seller.id)

  // ✅ Statut commission (overdue, pending, etc.)
  const status = await getSellerCommissionStatus(seller.id)

  // Historique des règlements
  const admin = createAdminClient()
  const { data: paymentsRaw } = await admin
    .from('commission_payments')
    .select(
      'id, amount, method, reference, notes, status, rejection_reason, confirmed_at, created_at'
    )
    .eq('seller_id', seller.id)
    .order('created_at', { ascending: false })

  const payments = paymentsRaw ?? []

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 lg:px-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink-900">Finances</h1>
        <p className="text-sm text-ink-500 mt-1">
          Suivi de vos ventes et de votre commission K&apos;Dolcia
        </p>
      </div>

      {/* ===== Alerte retard ===== */}
      {status.is_overdue && (
        <Alert variant="danger">
          <div className="flex items-start gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <div className="text-sm">
              <p className="font-medium">
                ⚠️ Commission en retard de {status.days_overdue} jour
                {status.days_overdue > 1 ? 's' : ''}
              </p>
              <p className="text-ink-700 mt-0.5">
                Réglez votre commission au plus vite pour éviter la suspension
                de votre boutique.
              </p>
            </div>
          </div>
        </Alert>
      )}

      {/* ===== Carte principale : commission à régler ===== */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Wallet className="h-4 w-4 text-berry-600" />
            Commission à régler
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex justify-between text-sm">
            <span className="text-ink-500">
              CA brut total (commandes livrées)
            </span>
            <span className="font-medium text-ink-900 tabular-nums">
              {balance.revenue.toLocaleString('fr-FR')} F
            </span>
          </div>

          <div className="flex justify-between text-sm">
            <span className="text-ink-500 flex items-center gap-1">
              <TrendingDown className="h-3.5 w-3.5 text-danger-600" />
              Commission K&apos;Dolcia (théorique)
            </span>
            <span className="font-medium text-danger-600 tabular-nums">
              −{balance.commission_due.toLocaleString('fr-FR')} F
            </span>
          </div>

          {balance.commission_refunded > 0 && (
            <div className="flex justify-between text-sm">
              <span className="text-ink-500 flex items-center gap-1">
                <CheckCircle2 className="h-3.5 w-3.5 text-success-600" />
                Commission annulée (remboursements)
              </span>
              <span className="font-medium text-success-700 tabular-nums">
                +{balance.commission_refunded.toLocaleString('fr-FR')} F
              </span>
            </div>
          )}

          <Divider />

          <div className="flex justify-between">
            <span className="font-semibold text-ink-900">
              Commission nette
            </span>
            <span className="font-bold text-ink-900 text-lg tabular-nums">
              {balance.commission_net.toLocaleString('fr-FR')} F
            </span>
          </div>

          <div className="flex justify-between text-sm">
            <span className="text-ink-500">Déjà réglé</span>
            <span className="text-ink-700 tabular-nums">
              {balance.commission_paid.toLocaleString('fr-FR')} F
            </span>
          </div>

          <Divider />

          <div className="flex justify-between items-baseline pt-1">
            <span className="font-semibold text-berry-700">
              Reste à régler
            </span>
            <span className="font-bold text-berry-700 text-2xl tabular-nums">
              {balance.balance_due.toLocaleString('fr-FR')} F
            </span>
          </div>

          <p className="text-xs text-ink-400 pt-1">
            Réglez votre commission via le formulaire ci-dessous. Notre équipe
            validera votre paiement sous 24-48h. Une fois confirmé, votre solde
            est mis à jour automatiquement.
          </p>
        </CardContent>
      </Card>

      {/* ===== Formulaire règlement ===== */}
      {balance.balance_due > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Régler ma commission</CardTitle>
            <CardDescription>
              Déclarez le paiement que vous avez effectué (montant, méthode,
              référence)
            </CardDescription>
          </CardHeader>
          <CardContent>
            <CommissionPaymentForm
              suggestedAmount={balance.balance_due}
            />
          </CardContent>
        </Card>
      )}

      {/* ===== Historique ===== */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Historique des règlements
          </CardTitle>
          <CardDescription>
            Tous les paiements que vous avez déclarés
          </CardDescription>
        </CardHeader>
        <CardContent>
          {payments.length === 0 ? (
            <div className="text-center py-8 text-sm text-ink-400">
              Aucun règlement déclaré pour le moment
            </div>
          ) : (
            <div className="space-y-2">
              {payments.map((p: any) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between gap-3 p-3 rounded-lg border border-cream-300 bg-white"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium text-ink-900 text-sm tabular-nums">
                        {p.amount.toLocaleString('fr-FR')} F
                      </span>
                      <Badge
                        variant={paymentStatusVariants[p.status] ?? 'default'}
                        className="text-[10px]"
                      >
                        {paymentStatusLabels[p.status] ?? p.status}
                      </Badge>
                    </div>
                    <p className="text-xs text-ink-500 mt-0.5">
                      {methodLabels[p.method] ?? p.method}
                      {p.reference && ` · ${p.reference}`} ·{' '}
                      {new Date(p.created_at).toLocaleDateString('fr-FR')}
                    </p>
                    {p.status === 'rejected' && p.rejection_reason && (
                      <p className="text-xs text-danger-600 mt-0.5">
                        Motif du rejet : {p.rejection_reason}
                      </p>
                    )}
                    {p.notes && (
                      <p className="text-xs text-ink-500 mt-0.5 italic">
                        {p.notes}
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
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* ===== Note pédagogique ===== */}
      <div className="rounded-xl border border-cream-300 bg-cream-50 p-4 text-sm text-ink-600 flex items-start gap-2">
        <AlertCircle className="h-4 w-4 text-ink-400 shrink-0 mt-0.5" />
        <p>
          La commission est calculée au moment de chaque commande (figée pour
          cette commande). Les remboursements annulent automatiquement la
          commission correspondante. Vous ne payez que ce que vous devez
          réellement à K&apos;Dolcia.
        </p>
      </div>
    </div>
  )
}