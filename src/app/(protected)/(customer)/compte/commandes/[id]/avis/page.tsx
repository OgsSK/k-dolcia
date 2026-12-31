import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { io } from 'next/cache'
import { ArrowLeft } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { ReviewForm } from '@/components/reviews/review-form'
import { Alert } from '@/components/ui/alert'

export const metadata: Metadata = { title: 'Laisser un avis' }
export const instant = false

export default async function LeaveReviewPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  await io()
  const { id } = await params

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/connexion')

  const { data: order } = await supabase
    .from('orders')
    .select(
      `
      id, order_number, client_id, store_id, status,
      stores ( name, slug ),
      order_items ( product_id, product_name )
    `
    )
    .eq('id', id)
    .eq('client_id', user.id)
    .maybeSingle()

  if (!order) notFound()

  if (order.status !== 'delivered' && order.status !== 'completed') {
    return (
      <div className="mx-auto max-w-2xl px-4 py-10">
        <Alert variant="warning">
          Vous pourrez laisser un avis après réception de votre commande.
        </Alert>
        <Link href={`/compte/commandes/${id}`} className="text-sm text-berry-600 hover:underline mt-4 inline-block">
          ← Retour à la commande
        </Link>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 lg:py-10 space-y-6">
      <Link
        href={`/compte/commandes/${id}`}
        className="inline-flex items-center gap-1 text-sm text-berry-600 hover:underline"
      >
        <ArrowLeft className="h-4 w-4" />
        Retour à la commande
      </Link>

      <div>
        <h1 className="font-serif text-2xl font-semibold text-ink-900">
          Laisser un avis
        </h1>
        <p className="text-sm text-ink-500 mt-1">
          Commande {order.order_number} · {(order.stores as any)?.name ?? 'Boutique'}
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Votre expérience</CardTitle>
          <CardDescription>
            Votre avis aide les autres clients et récompense les bons vendeurs
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ReviewForm
            orderId={order.id}
            storeId={order.store_id}
          />
        </CardContent>
      </Card>
    </div>
  )
}