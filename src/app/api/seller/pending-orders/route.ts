import { NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

// Commandes en attente de confirmation du vendeur connecté (pour la sonnerie)
export async function GET() {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ count: 0 }, { status: 401 })
  const admin = createAdminClient()
  const { data: seller } = await admin.from('seller_profiles').select('id').eq('user_id', user.id).maybeSingle()
  if (!seller) return NextResponse.json({ count: 0, seller: false })
  const { data: stores } = await admin.from('stores').select('id').eq('seller_id', seller.id)
  const ids = (stores ?? []).map((s) => s.id)
  if (!ids.length) return NextResponse.json({ count: 0 })
  const { data: orders } = await admin
    .from('orders')
    .select('id')
    .in('store_id', ids)
    .eq('status', 'pending_confirmation')
    .order('created_at', { ascending: false })
    .limit(20)
  return NextResponse.json(
    { count: orders?.length ?? 0, seller: true, ids: (orders ?? []).map((o) => o.id) },
    { headers: { 'Cache-Control': 'private, no-store' } }
  )
}
