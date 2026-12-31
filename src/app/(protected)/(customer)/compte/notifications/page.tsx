import { PushPreferences } from '@/components/pwa/push-preferences'
import { PwaSetupCard } from '@/components/pwa/pwa-setup-card'
import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { io } from 'next/cache'
import { Bell } from 'lucide-react'
import { createClient, getCurrentUser } from '@/lib/supabase/server'
import { cn } from '@/lib/utils'
import {
  NotificationsList,
} from '@/components/notifications/notifications-list'
import type { NotificationData } from '@/components/notifications/notification-item'

export const metadata: Metadata = { title: 'Notifications' }
export const instant = false

export default async function NotificationsPage({
  searchParams,
}: {
  searchParams: Promise<{ filter?: string }>
}) {
  await io()

  const params = await searchParams
  const filter = params.filter === 'unread' ? 'unread' : 'all'

  const supabase = await createClient()
  const user = await getCurrentUser()
  if (!user) redirect('/connexion')

  let query = supabase
    .from('notifications')
    .select('id, type, title, body, data, is_read, created_at')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(100)

  if (filter === 'unread') {
    query = query.eq('is_read', false)
  }

  const { data: notifications } = await query

  const { count: unreadCount } = await supabase
    .from('notifications')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', user.id)
    .eq('is_read', false)

  const items: NotificationData[] = (notifications ?? []) as any

  const tabs = [
    { key: 'all', label: 'Toutes', href: '/compte/notifications' },
    {
      key: 'unread',
      label: 'Non lues',
      href: '/compte/notifications?filter=unread',
    },
  ]

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 lg:py-10">
      {/* Header */}
      <div className="mb-6 flex items-center gap-3">
        <div className="h-10 w-10 rounded-full bg-berry-100 flex items-center justify-center">
          <Bell className="h-5 w-5 text-berry-600" />
        </div>
        <div>
          <h1 className="font-serif text-2xl font-semibold text-ink-900">
            Notifications
          </h1>
          <p className="text-sm text-ink-500">
            Suivez l&apos;activité de vos commandes et de votre compte
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="mb-6 space-y-3">
        <PwaSetupCard />
        <PushPreferences />
      </div>

      <div className="mb-6 flex items-center gap-1 border-b border-cream-300">
        {tabs.map((t) => {
          const active = t.key === filter
          return (
            <Link
              key={t.key}
              href={t.href}
              className={cn(
                'px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors',
                active
                  ? 'border-berry-600 text-berry-700'
                  : 'border-transparent text-ink-500 hover:text-ink-900'
              )}
            >
              {t.label}
              {t.key === 'unread' && (unreadCount ?? 0) > 0 && (
                <span className="ml-2 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-berry-600 px-1.5 text-[10px] font-bold text-white tabular-nums">
                  {unreadCount}
                </span>
              )}
            </Link>
          )
        })}
      </div>

      {/* List */}
      <NotificationsList
        notifications={items}
        unreadCount={unreadCount ?? 0}
      />
    </div>
  )
}