import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { io } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Alert } from '@/components/ui/alert'
import { Store, Package, Clock, ShoppingBag } from 'lucide-react'

export const metadata: Metadata = { title: 'Espace vendeur' }
export const instant = false

const statusLabels: Record<string, string> = {
  draft: 'Brouillon',
  submitted: 'En attente de validation',
  under_review: 'En cours de vérification',
  info_requested: 'Informations demandées',
  approved: 'Approuvé',
  rejected: 'Refusé',
  suspended: 'Suspendu',
  disabled: 'Désactivé',
}

const statusVariants: Record<
  string,
  'default' | 'success' | 'warning' | 'danger' | 'info'
> = {
  draft: 'default',
  submitted: 'warning',
  under_review: 'info',
  info_requested: 'warning',
  approved: 'success',
  rejected: 'danger',
  suspended: 'danger',
  disabled: 'default',
}

export default async function SellerDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ submitted?: string }>
}) {
  await io()
  const params = await searchParams

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/connexion')

  const { data: seller } = await supabase
    .from('seller_profiles')
    .select('*')
    .eq('user_id', user.id)
    .maybeSingle()

  if (!seller) redirect('/vendeur/inscription')

  const { data: store } = await supabase
    .from('stores')
    .select('*')
    .eq('seller_id', seller.id)
    .maybeSingle()

  const isApproved = seller.status === 'approved'
  const isPending =
    seller.status === 'submitted' || seller.status === 'under_review'
  const isRejected = seller.status === 'rejected'

  let pendingOrders = 0
  if (isApproved && store) {
    const { count } = await supabase
      .from('orders')
      .select('id', { count: 'exact', head: true })
      .eq('store_id', store.id)
      .eq('status', 'pending_confirmation')
    pendingOrders = count ?? 0
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 space-y-6">
      {params.submitted && (
        <Alert variant="success">
          Votre candidature a bien été envoyée. Notre équipe l&apos;examine sous
          48h ouvrées.
        </Alert>
      )}

      <div>
        <h1 className="text-2xl font-bold text-chocolate-900">
          Espace vendeur
        </h1>
        <p className="text-sm text-gray-600 mt-1">
          Bienvenue, {seller.business_name}
        </p>
      </div>

      {/* Statut */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Statut de votre compte</CardTitle>
              <CardDescription>
                {seller.status === 'approved' &&
                  'Vous pouvez publier vos produits'}
                {isPending && "Votre dossier est en cours d'examen"}
                {isRejected && 'Votre dossier a été refusé'}
                {seller.status === 'draft' && 'Votre dossier est en brouillon'}
              </CardDescription>
            </div>
            <Badge variant={statusVariants[seller.status] ?? 'default'}>
              {statusLabels[seller.status] ?? seller.status}
            </Badge>
          </div>
        </CardHeader>
        {isRejected && seller.rejected_reason && (
          <CardContent>
            <Alert variant="danger">
              <strong>Motif du refus :</strong> {seller.rejected_reason}
            </Alert>
          </CardContent>
        )}
      </Card>

      {/* Actions si approuvé */}
      {isApproved && store && (
        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <ShoppingBag className="h-5 w-5 text-chocolate-600" />
                <CardTitle className="text-base">Mes commandes</CardTitle>
              </div>
              <CardDescription>
                {pendingOrders > 0
                  ? `${pendingOrders} nouvelle${pendingOrders > 1 ? 's' : ''} en attente`
                  : 'Aucune nouvelle'}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-gray-600 mb-4">
                Gérez les commandes reçues et suivez leur avancement.
              </p>
              <Button asChild size="sm">
                <Link href="/vendeur/commandes">Voir mes commandes</Link>
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Store className="h-5 w-5 text-chocolate-600" />
                <CardTitle className="text-base">Ma boutique</CardTitle>
              </div>
              <CardDescription>{store.name}</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-gray-600 mb-4">
                Complétez les informations de votre boutique (logo, horaires,
                zones de livraison).
              </p>
              <Button asChild variant="outline" size="sm">
                <Link href="/vendeur/boutique">Gérer ma boutique</Link>
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Package className="h-5 w-5 text-chocolate-600" />
                <CardTitle className="text-base">Mes produits</CardTitle>
              </div>
              <CardDescription>Ajoutez et gérez vos créations</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-gray-600 mb-4">
                Consultez et gérez votre catalogue de produits.
              </p>
              <Button asChild size="sm">
                <Link href="/vendeur/produits">Voir mes produits</Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Message si en attente */}
      {isPending && (
        <Card>
          <CardContent className="py-8 text-center space-y-2">
            <Clock className="h-10 w-10 text-amber-500 mx-auto" />
            <p className="font-medium text-chocolate-900">
              Candidature en cours d&apos;examen
            </p>
            <p className="text-sm text-gray-600">
              Notre équipe vérifie vos informations. Vous recevrez une
              notification dès la décision.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}