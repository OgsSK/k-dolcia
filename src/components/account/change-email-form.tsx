'use client'

import { useActionState } from 'react'
import { Mail } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Alert } from '@/components/ui/alert'
import { requestEmailChangeAction, type AccountState } from '@/actions/account'

interface Props {
  currentEmail: string
}

export function ChangeEmailForm({ currentEmail }: Props) {
  const [state, formAction, pending] = useActionState<AccountState, FormData>(
    requestEmailChangeAction,
    null
  )

  return (
    <form action={formAction} className="space-y-4">
      <div className="text-sm text-ink-500">
        Email actuel : <strong className="text-ink-900">{currentEmail}</strong>
      </div>

      {state && 'error' in state && (
        <Alert variant="danger">{state.error}</Alert>
      )}
      {state && 'success' in state && (
        <Alert variant="success">{state.success}</Alert>
      )}

      <div className="space-y-1.5">
        <Label htmlFor="email">Nouvel email</Label>
        <Input
          id="email"
          name="email"
          type="email"
          placeholder="nouveau@exemple.com"
          required
          autoComplete="email"
        />
        <p className="text-xs text-ink-400">
          Un lien de confirmation sera envoyé à cette adresse.
        </p>
      </div>

      <Button type="submit" disabled={pending}>
        <Mail className="h-4 w-4" />
        {pending ? 'Envoi...' : "Changer d'email"}
      </Button>
    </form>
  )
}