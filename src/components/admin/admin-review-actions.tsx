'use client'

import { useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Check, EyeOff, Trash2, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { adminModerateReviewAction } from '@/actions/reviews'

interface Props {
  reviewId: string
  status: string
}

export function AdminReviewActions({ reviewId, status }: Props) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

  function run(action: 'approve' | 'hide' | 'delete') {
    startTransition(async () => {
      await adminModerateReviewAction(reviewId, action)
      router.refresh()
    })
  }

  return (
    <div className="flex items-center gap-1 shrink-0">
      {status !== 'approved' && (
        <Button
          size="sm"
          variant="outline"
          onClick={() => run('approve')}
          disabled={isPending}
          className="text-success-600 border-success-200 hover:bg-success-50"
        >
          <Check className="h-4 w-4" /> Approuver
        </Button>
      )}
      {status === 'approved' && (
        <Button
          size="sm"
          variant="outline"
          onClick={() => run('hide')}
          disabled={isPending}
          className="text-ink-600"
        >
          <EyeOff className="h-4 w-4" /> Masquer
        </Button>
      )}
      <Button
        size="icon"
        variant="ghost"
        onClick={() => run('delete')}
        disabled={isPending}
        className="text-danger-600 hover:bg-danger-50"
        aria-label="Supprimer"
      >
        {isPending ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Trash2 className="h-4 w-4" />
        )}
      </Button>
    </div>
  )
}