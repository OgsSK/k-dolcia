'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Check, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Alert } from '@/components/ui/alert'
import {
  NotificationItem,
  type NotificationData,
} from './notification-item'
import { markAllNotificationsAsRead } from '@/actions/notifications'

interface NotificationsListProps {
  notifications: NotificationData[]
  unreadCount: number
}

export function NotificationsList({
  notifications,
  unreadCount,
}: NotificationsListProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  function handleMarkAll() {
    setError(null)
    startTransition(async () => {
      const res = await markAllNotificationsAsRead()
      if (res && 'error' in res) setError(res.error ?? 'Erreur')
      else router.refresh()
    })
  }

  return (
    <div className="space-y-4">
      {error && <Alert variant="danger">{error}</Alert>}

      {unreadCount > 0 && (
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <p className="text-sm text-ink-500">
            <span className="font-medium text-ink-900 tabular-nums">
              {unreadCount}
            </span>{' '}
            non lue{unreadCount > 1 ? 's' : ''}
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={handleMarkAll}
            disabled={isPending}
          >
            {isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Check className="h-4 w-4" />
            )}
            Tout marquer comme lu
          </Button>
        </div>
      )}

      {notifications.length === 0 ? (
        <div className="rounded-xl border border-dashed border-cream-300 bg-white p-12 text-center">
          <p className="text-sm text-ink-500">
            Aucune notification pour le moment.
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {notifications.map((n) => (
            <NotificationItem key={n.id} notification={n} />
          ))}
        </div>
      )}
    </div>
  )
}