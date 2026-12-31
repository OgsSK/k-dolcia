'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Send, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Alert } from '@/components/ui/alert'
import { resendPaymentInstructionsAction } from '@/actions/orders-payment'

export function ResendInstructionsButton({ orderId }: { orderId: string }) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [feedback, setFeedback] = useState<
    { type: 'error' | 'success'; msg: string } | null
  >(null)

  function handleClick() {
    setFeedback(null)
    startTransition(async () => {
      const res = await resendPaymentInstructionsAction(orderId)
      if (res && 'error' in res) {
        setFeedback({ type: 'error', msg: res.error })
      } else {
        setFeedback({ type: 'success', msg: 'Instructions renvoyées' })
        router.refresh()
        setTimeout(() => setFeedback(null), 3000)
      }
    })
  }

  return (
    <div className="space-y-1.5">
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={handleClick}
        disabled={isPending}
      >
        {isPending ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : (
          <Send className="h-3.5 w-3.5" />
        )}
        Renvoyer
      </Button>
      {feedback && (
        <Alert
          variant={feedback.type === 'error' ? 'danger' : 'success'}
        >
          {feedback.msg}
        </Alert>
      )}
    </div>
  )
}