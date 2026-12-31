import type { Metadata } from 'next'
import { io } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { SellerReviewsManager } from '@/components/seller/seller-reviews-manager'

export const metadata: Metadata = { title: 'Avis clients' }
export const instant = false

const PAGE_SIZE = 10
const VALID_SORTS = ['recent', 'oldest', 'highest', 'lowest'] as const
const VALID_FILTERS = ['all', 'to_reply', 'replied'] as const

export default async function SellerReviewsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; sort?: string; filter?: string }>
}) {
  await io()
  const sp = await searchParams

  const parsedPage = sp.page ? parseInt(sp.page, 10) : NaN
  const page = Number.isFinite(parsedPage) && parsedPage >= 1 ? parsedPage : 1

  const sort = (VALID_SORTS as readonly string[]).includes(sp.sort ?? '')
    ? (sp.sort as (typeof VALID_SORTS)[number])
    : 'recent'

  const filter = (VALID_FILTERS as readonly string[]).includes(sp.filter ?? '')
    ? (sp.filter as (typeof VALID_FILTERS)[number])
    : 'all'

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/connexion')

  const { data: seller } = await supabase
    .from('seller_profiles')
    .select('id')
    .eq('user_id', user.id)
    .maybeSingle()

  if (!seller) redirect('/vendeur')

  const { data: stores } = await supabase
    .from('stores')
    .select('id, name, slug')
    .eq('seller_id', seller.id)

  const storeIds = (stores ?? []).map((s) => s.id)
  const storeLookup: Record<string, { name: string; slug: string }> = {}
  for (const s of stores ?? []) {
    storeLookup[s.id] = { name: s.name, slug: s.slug }
  }

  if (storeIds.length === 0) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-10">
        <h1 className="font-serif text-2xl font-semibold text-ink-900 mb-4">
          Avis clients
        </h1>
        <p className="text-sm text-ink-500">
          Vous n&apos;avez pas encore de boutique.
        </p>
      </div>
    )
  }

  const { data: products } = await supabase
    .from('products')
    .select('id, name, slug')
    .in('store_id', storeIds)

  const productLookup: Record<string, { name: string; slug: string }> = {}
  for (const p of products ?? []) {
    productLookup[p.id] = { name: p.name, slug: p.slug }
  }

  // Query comptage selon filtre
  let countQ = supabase
    .from('reviews')
    .select('id', { count: 'exact', head: true })
    .in('store_id', storeIds)
    .eq('moderation_status', 'approved')

  if (filter === 'to_reply') countQ = countQ.is('seller_reply', null)
  else if (filter === 'replied') countQ = countQ.not('seller_reply', 'is', null)

  const { count } = await countQ
  const total = count ?? 0

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const from = (safePage - 1) * PAGE_SIZE
  const to = from + PAGE_SIZE - 1

  // Query list
  let listQ = supabase
    .from('reviews')
    .select(
      'id, order_id, client_id, product_id, store_id, rating, comment, aspects, seller_reply, seller_replied_at, created_at, is_verified, is_anonymous, author_name'
    )
    .in('store_id', storeIds)
    .eq('moderation_status', 'approved')

  if (filter === 'to_reply') listQ = listQ.is('seller_reply', null)
  else if (filter === 'replied') listQ = listQ.not('seller_reply', 'is', null)

  if (sort === 'recent') {
    listQ = listQ.order('created_at', { ascending: false })
  } else if (sort === 'oldest') {
    listQ = listQ.order('created_at', { ascending: true })
  } else if (sort === 'highest') {
    listQ = listQ
      .order('rating', { ascending: false })
      .order('created_at', { ascending: false })
  } else {
    listQ = listQ
      .order('rating', { ascending: true })
      .order('created_at', { ascending: false })
  }

  const { data: reviews } = await listQ.range(from, to)

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <div className="mb-6">
        <h1 className="font-serif text-2xl font-semibold text-ink-900">
          Avis clients
        </h1>
        <p className="text-sm text-ink-500 mt-1">
          Répondez aux avis de vos clients. Vous pouvez modifier ou supprimer
          votre réponse à tout moment.
        </p>
      </div>

      <SellerReviewsManager
        reviews={(reviews ?? []) as any}
        storeLookup={storeLookup}
        productLookup={productLookup}
        page={safePage}
        totalPages={totalPages}
        total={total}
        sort={sort}
        filter={filter}
      />
    </div>
  )
}