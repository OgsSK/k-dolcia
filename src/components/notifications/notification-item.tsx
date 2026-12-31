'use client'

import { useTransition } from 'react'
import { useRouter } from 'next/navigation'
import {
  Bell,
  CheckCircle2,
  XCircle,
  ChefHat,
  PackageCheck,
  Truck,
  ShoppingBag,
  Wallet,
  Trash2,
  Loader2,
} from 'lucide-react'
import { cn, formatRelativeTime } from '@/lib/utils'
import {
  markNotificationAsRead,
  deleteNotification,
} from '@/actions/notifications'

export interface NotificationData {
  id: string
  type: string
  title: string
  body: string | null
  data: Record<string, any> | null
  is_read: boolean
  created_at: string
}

const ICONS: Record<string, any> = {
  order_created: ShoppingBag,
  order_accepted: CheckCircle2,
  order_refused: XCircle,
  order_preparing: ChefHat,
  order_ready_pickup: PackageCheck,
  order_ready_delivery: PackageCheck,
  order_in_delivery: Truck,
  order_delivered: CheckCircle2,
  seller_approved: CheckCircle2,
  seller_refused: XCircle,
  payout_created: Wallet,
  payout_paid: CheckCircle2,
}

const COLORS: Record<string, string> = {
  order_created: 'text-berry-600 bg-berry-50',
  order_accepted: 'text-info-600 bg-info-50',
  order_refused: 'text-danger-600 bg-danger-50',
  order_preparing: 'text-info-600 bg-info-50',
  order_ready_pickup: 'text-info-600 bg-info-50',
  order_ready_delivery: 'text-info-600 bg-info-50',
  order_in_delivery: 'text-info-600 bg-info-50',
  order_delivered: 'text-success-600 bg-success-50',
  seller_approved: 'text-success-600 bg-success-50',
  seller_refused: 'text-danger-600 bg-danger-50',
  payout_created: 'text-honey-700 bg-honey-100',
  payout_paid: 'text-success-600 bg-success-50',
}

interface NotificationItemProps {
  notification: NotificationData
}

export function NotificationItem({ notification: n }: NotificationItemProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

  const Icon = ICONS[n.type] ?? Bell
  const colorClass = COLORS[n.type] ?? 'text-ink-600 bg-cream-200'
  const href = n.data?.href as string | undefined

  function handleClick() {
    if (isPending) return

    startTransition(async () => {
      if (!n.is_read) {
        await markNotificationAsRead(n.id)
      }
      if (href) {
        router.push(href)
      }
      router.refresh()
    })
  }

  function handleDelete(e: React.MouseEvent) {
    e.stopPropagation()
    if (isPending) return

    startTransition(async () => {
      await deleteNotification(n.id)
      router.refresh()
    })
  }

  return (
    <div
      onClick={handleClick}
      className={cn(
        'group flex items-start gap-3 p-4 rounded-lg border transition-colors',
        href && 'cursor-pointer',
        !n.is_read
          ? 'bg-berry-50 border-berry-200 hover:bg-berry-100'
          : 'bg-white border-cream-300 hover:bg-cream-100'
      )}
    >
      <div
        className={cn(
          'h-10 w-10 rounded-full flex items-center justify-center shrink-0',
          colorClass
        )}
      >
        {isPending ? (
          <Loader2 className="h-5 w-5 animate-spin" />
        ) : (
          <Icon className="h-5 w-5" />
        )}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-start gap-2">
          <p
            className={cn(
              'text-sm leading-snug',
              !n.is_read
                ? 'font-semibold text-ink-900'
                : 'font-medium text-ink-700'
            )}
          >
            {n.title}
          </p>
          {!n.is_read && (
            <span className="mt-1.5 h-2 w-2 rounded-full bg-berry-600 shrink-0" />
          )}
        </div>

        {n.body && (
          <p className="text-sm text-ink-500 mt-1 leading-snug">{n.body}</p>
        )}

        <p
          className="text-xs text-ink-400 mt-2"
          suppressHydrationWarning
        >
          {formatRelativeTime(n.created_at)}
        </p>
      </div>

      <button
        type="button"
        onClick={handleDelete}
        disabled={isPending}
        className="opacity-0 group-hover:opacity-100 transition-opacity p-2 rounded-md hover:bg-danger-50 text-ink-400 hover:text-danger-600 shrink-0"
        aria-label="Supprimer"
      >
        <Trash2 className="h-4 w-4" />
      </button>
    </div>
  )
}