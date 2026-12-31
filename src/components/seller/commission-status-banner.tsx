import Link from 'next/link'
import { AlertCircle, ArrowRight, CalendarClock, EyeOff, Gift, Clock } from 'lucide-react'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import type { SellerCommissionStatus } from '@/lib/seller/balance'
import { fcfa, formatDay } from '@/lib/commission/config'

interface Props {
  status: SellerCommissionStatus
  showCta?: boolean
}

// Bandeau d'état de la commission (dashboard + finances)
export function CommissionStatusBanner({ status, showCta = false }: Props) {
  const cta = showCta && status.due_now > 0 && (
    <Button asChild size="sm" variant="honey">
      <Link href="/vendeur/finances" data-testid="commission-banner-pay-link">
        Régler <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    </Button>
  )

  const pendingNote = status.is_pending && (
    <p className="mt-1 flex items-center gap-1 text-xs">
      <Clock className="h-3 w-3" /> Paiement de {fcfa(status.pending_amount)} en cours de
      vérification.
    </p>
  )

  const wrap = (
    variant: 'danger' | 'warning' | 'info' | 'success',
    icon: React.ReactNode,
    title: string,
    text: string
  ) => (
    <Alert variant={variant} hideIcon data-testid={`commission-banner-${status.state}`}>
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-start gap-2">
          {icon}
          <div>
            <p className="font-medium">{title}</p>
            <p className="text-sm mt-0.5">{text}</p>
            {pendingNote}
          </div>
        </div>
        {cta}
      </div>
    </Alert>
  )

  const iconCls = 'h-4 w-4 shrink-0 mt-0.5'

  switch (status.state) {
    case 'suspended':
      return wrap(
        'danger',
        <EyeOff className={iconCls} />,
        'Votre boutique est masquée',
        status.due_now > 0
          ? `Les clients ne la voient plus. Réglez ${fcfa(status.due_now)} pour la faire réapparaître dès validation.`
          : "Les clients ne la voient plus. Contactez l'équipe K'Dolcia."
      )
    case 'overdue':
      return wrap(
        'danger',
        <AlertCircle className={iconCls} />,
        `Commission en retard de ${status.days_overdue} jour${status.days_overdue > 1 ? 's' : ''}`,
        `${fcfa(status.due_now)} à régler. Sans paiement, votre boutique sera masquée le ${formatDay(status.suspend_at!)}.`
      )
    case 'invoiced':
      return wrap(
        'warning',
        <CalendarClock className={iconCls} />,
        `Commission à régler avant le ${formatDay(status.due_at!)}`,
        `${fcfa(status.due_now)} pour les commandes livrées le mois dernier.`
      )
    case 'exempt':
      return wrap(
        'success',
        <Gift className={iconCls} />,
        'Boutique sans commission',
        "K'Dolcia vous offre la commission : vous gardez 100 % de vos ventes."
      )
    default:
      return null
  }
}
