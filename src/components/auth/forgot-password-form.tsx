'use client'

import { HumanCheckField } from '@/components/security/human-check-field'

import { useActionState } from 'react'
import Link from 'next/link'
import { Mail } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Alert } from '@/components/ui/alert'
import { requestPasswordResetAction, type AuthState } from '@/actions/auth'

export function ForgotPasswordForm() {
  const [state, formAction, pending] = useActionState<AuthState, FormData>(
    requestPasswordResetAction,
    null
  )

  if (state && 'success' in state && state.success === 'password_reset_sent') {
    return (
      <div className="space-y-4 text-center py-4">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-berry-50 text-berry-600">
          <Mail className="h-7 w-7" strokeWidth={1.75} />
        </div>
        <p className="font-serif text-xl font-semibold text-ink-900">
          Vérifiez votre boîte mail
        </p>
        <p className="text-sm text-ink-600">
          Si un compte est associé à <strong>{state.email}</strong>, un lien de
          réinitialisation vous a été envoyé.
        </p>
        <p className="text-xs text-ink-400">
          Le lien expire au bout d&apos;une heure.
        </p>
        <Link
          href="/connexion"
          className="inline-block text-sm text-berry-600 hover:underline font-medium"
        >
          ← Retour à la connexion
        </Link>
      </div>
    )
  }

  return (
    <form action={formAction} className="space-y-4">
      {state && 'error' in state && (
        <Alert variant="danger">{state.error}</Alert>
      )}

      <div className="space-y-1.5">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          name="email"
          type="email"
          placeholder="vous@exemple.com"
          required
          autoComplete="email"
        />
      </div>

      <HumanCheckField action="forgot" resetKey={state} />

      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? 'Envoi...' : 'Envoyer le lien de réinitialisation'}
      </Button>

      <p className="text-center text-sm text-ink-500">
        <Link
          href="/connexion"
          className="text-berry-600 hover:underline font-medium"
        >
          ← Retour à la connexion
        </Link>
      </p>
    </form>
  )
}