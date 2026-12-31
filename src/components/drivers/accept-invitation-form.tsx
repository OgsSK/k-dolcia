'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2, Check } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Alert } from '@/components/ui/alert'
import { acceptDriverInvitationAction } from '@/actions/drivers'

interface Props {
  token: string
  email: string
}

export function AcceptInvitationForm({ token, email }: Props) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState<string | null>(null)

  function submit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)

    if (password.length < 8) {
      setError('Mot de passe : 8 caractères minimum')
      return
    }
    if (password !== confirm) {
      setError('Les mots de passe ne correspondent pas')
      return
    }

    startTransition(async () => {
      const res = await acceptDriverInvitationAction({ token, password })
      if (res && 'error' in res) {
        setError(res.error)
        return
      }
      router.push('/livreur')
      router.refresh()
    })
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <div>
        <label className="text-xs font-medium text-ink-700 block mb-1">
          Email
        </label>
        <input
          type="email"
          value={email}
          disabled
          className="w-full rounded-lg border border-cream-300 bg-cream-50 px-3 py-2 text-sm text-ink-500"
        />
      </div>

      <div>
        <label className="text-xs font-medium text-ink-700 block mb-1">
          Mot de passe
        </label>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="new-password"
          required
          minLength={8}
          className="w-full rounded-lg border border-cream-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-berry-500/20 focus:border-berry-400"
        />
      </div>

      <div>
        <label className="text-xs font-medium text-ink-700 block mb-1">
          Confirmer le mot de passe
        </label>
        <input
          type="password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          autoComplete="new-password"
          required
          minLength={8}
          className="w-full rounded-lg border border-cream-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-berry-500/20 focus:border-berry-400"
        />
      </div>

      {error && <Alert variant="danger">{error}</Alert>}

      <Button
        type="submit"
        disabled={isPending || password.length < 8 || password !== confirm}
        className="w-full"
      >
        {isPending ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Check className="h-4 w-4" />
        )}
        Activer mon compte
      </Button>
    </form>
  )
}