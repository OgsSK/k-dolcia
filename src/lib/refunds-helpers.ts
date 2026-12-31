import 'server-only'
import { createAdminClient } from '@/lib/supabase/admin'

export async function fetchRefundWithMessages(orderId: string) {
  const admin = createAdminClient()

  const { data: refund } = await admin
    .from('refunds')
    .select('*')
    .eq('order_id', orderId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (!refund) return null

  const { data: messages } = await admin
    .from('refund_messages')
    .select('*')
    .eq('refund_id', refund.id)
    .order('created_at', { ascending: true })

  const authorIds = [...new Set((messages ?? []).map((m: any) => m.author_id))]
  const profilesMap: Record<string, string> = {}

  if (authorIds.length > 0) {
    const { data: profiles } = await admin
      .from('user_profiles')
      .select('id, first_name, last_name')
      .in('id', authorIds)

    for (const p of profiles ?? []) {
      const name = `${p.first_name ?? ''} ${p.last_name ?? ''}`.trim()
      profilesMap[p.id] = name
    }
  }

  const enriched = (messages ?? []).map((m: any) => ({
    id: m.id,
    author_id: m.author_id,
    author_role: m.author_role,
    message: m.message,
    attachments: m.attachments ?? [],
    created_at: m.created_at,
    author_name: profilesMap[m.author_id] || null,
  }))

  return { refund, messages: enriched }
}