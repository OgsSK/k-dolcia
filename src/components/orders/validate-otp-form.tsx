'use client'

import { useState, useTransition, useRef, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Check, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Alert } from '@/components/ui/alert'
import { validateDeliveryOtpAction } from '@/actions/delivery-otp'
import { cn } from '@/lib/utils'

interface Props {
  orderId: string
  isPickup: boolean
}

export function ValidateOtpForm({ orderId, isPickup }: Props) {
  const router = useRouter()
  const [digits, setDigits] = useState<string[]>(Array(6).fill(''))
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const inputs = useRef<Array<HTMLInputElement | null>>([])

  useEffect(() => {
    inputs.current[0]?.focus()
  }, [])

  function updateDigit(index: number, value: string) {
    const v = value.replace(/\D/g, '').slice(-1)
    const next = [...digits]
    next[index] = v
    setDigits(next)
    setError(null)
    if (v && index < 5) inputs.current[index + 1]?.focus()
  }

  function onPaste(e: React.ClipboardEvent) {
    const paste = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6)
    if (!paste) return
    e.preventDefault()
    const next = Array(6).fill('')
    for (let i = 0; i < paste.length; i++) next[i] = paste[i]
    setDigits(next)
    const lastIndex = Math.min(paste.length, 6) - 1
    inputs.current[lastIndex]?.focus()
  }

  function onKeyDown(index: number, e: React.KeyboardEvent) {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      inputs.current[index - 1]?.focus()
    }
  }

  function submit() {
    const code = digits.join('')
    if (code.length !== 6) {
      setError('Entrez les 6 chiffres')
      return
    }
    setError(null)
    startTransition(async () => {
      const res = await validateDeliveryOtpAction({ orderId, otp: code })
      if (res && 'error' in res) setError(res.error)
      else {
        setSuccess(true)
        router.refresh()
      }
    })
  }

  if (success) {
    return (
      <Alert variant="success">
        ✅ Code validé — la commande a été marquée{' '}
        {isPickup ? 'récupérée' : 'livrée'}.
      </Alert>
    )
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-ink-600">
        Demandez le code à 6 chiffres au client et saisissez-le ici pour
        confirmer la {isPickup ? 'remise en boutique' : 'livraison'}.
      </p>

      <div className="flex gap-2 justify-center" onPaste={onPaste}>
        {digits.map((d, i) => (
          <input
            key={i}
            ref={(el) => {
              inputs.current[i] = el
            }}
            value={d}
            onChange={(e) => updateDigit(i, e.target.value)}
            onKeyDown={(e) => onKeyDown(i, e)}
            inputMode="numeric"
            maxLength={1}
            aria-label={`Chiffre ${i + 1}`}
            className={cn(
              'w-11 h-14 text-center text-2xl font-bold font-mono rounded-lg border-2 transition-colors',
              'bg-white text-ink-900',
              d
                ? 'border-berry-500 focus:border-berry-600'
                : 'border-cream-300 focus:border-berry-400',
              'focus:outline-none focus:ring-2 focus:ring-berry-500/20'
            )}
          />
        ))}
      </div>

      {error && <Alert variant="danger">{error}</Alert>}

      <div className="flex justify-center">
        <Button
          type="button"
          onClick={submit}
          disabled={isPending || digits.some((d) => !d)}
        >
          {isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Check className="h-4 w-4" />
          )}
          Valider le code
        </Button>
      </div>

      <p className="text-xs text-ink-400 text-center">
        3 échecs consécutifs bloquent les tentatives pendant 1 heure.
      </p>
    </div>
  )
}