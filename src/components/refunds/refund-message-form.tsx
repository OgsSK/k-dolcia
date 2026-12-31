'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Send, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Alert } from '@/components/ui/alert'
import { RefundAttachmentsUploader } from './refund-attachments-uploader'
import { sendRefundMessageAction } from '@/actions/refunds'

interface Props {
  refundId: string
  placeholder?: string
}

export function RefundMessageForm({
  refundId,
  placeholder = 'Votre message...',
}: Props) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [message, setMessage] = useState('')
  const [attachments, setAttachments] = useState<string[]>([])
  const [error, setError] = useState<string | null>(null)

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    if (!message.trim()) return

    startTransition(async () => {
      const res = await sendRefundMessageAction({
        refundId,
        message: message.trim(),
        attachments,
      })
      if (res && 'error' in res) {
        setError(res.error)
      } else {
        setMessage('')
        setAttachments([])
        router.refresh()
      }
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-2">
      {error && <Alert variant="danger">{error}</Alert>}
      <Textarea
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        placeholder={placeholder}
        rows={3}
        maxLength={2000}
      />
      <RefundAttachmentsUploader
        refundId={refundId}
        value={attachments}
        onChange={setAttachments}
        max={3}
      />
      <Button
        type="submit"
        size="sm"
        disabled={isPending || !message.trim()}
      >
        {isPending ? (
          <>
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            Envoi...
          </>
        ) : (
          <>
            <Send className="h-3.5 w-3.5" />
            Envoyer
          </>
        )}
      </Button>
    </form>
  )
}