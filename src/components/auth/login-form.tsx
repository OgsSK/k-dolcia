'use client'

import { HumanCheckField } from '@/components/security/human-check-field'

import { useActionState } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Alert } from '@/components/ui/alert'
import { PasswordInput } from '@/components/ui/password-input'
import { GoogleButton } from '@/components/auth/google-button'
import {
  signInAction,
  resendConfirmationAction,
  type AuthState,
} from '@/actions/auth'

export function LoginForm() {
  const [state, formAction, pending] = useActionState<AuthState, FormData>(
    signInAction,
    null
  )
  const [resendState, resendAction, resendPending] = useActionState<
    AuthState,
    FormData
  >(resendConfirmationAction, null)

  const searchParams = useSearchParams()
  const callbackError =
    searchParams.get('error') === 'confirmation_failed'
  const oauthError = searchParams.get('error') === 'oauth_failed'
  const accountDeleted = searchParams.get('error') === 'account_deleted'

  const isNotConfirmed =
    state?.error?.toLowerCase().includes('pas encore confirmé') ?? false

  return (
    <div className="space-y-4">
      {/* Google */}
      <GoogleButton next="/compte" />

      {/* Séparateur "ou" */}
      <div className="relative">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-cream-300" />
        </div>
        <div className="relative flex justify-center text-xs uppercase">
          <span className="bg-white px-2 text-ink-400">ou</span>
        </div>
      </div>

      {/* Formulaire email / mot de passe */}
      <form action={formAction} className="space-y-4">
        {state && 'error' in state && (
          <Alert variant="danger">{state.error}</Alert>
        )}

        {!state?.error && callbackError && (
          <Alert variant="danger">
            Le lien de confirmation est invalide ou a expiré. Connectez-vous
            ou créez un nouveau compte.
          </Alert>
        )}

        {!state?.error && oauthError && (
          <Alert variant="danger">
            La connexion avec Google a échoué. Réessayez ou utilisez votre
            email.
          </Alert>
        )}

        {!state?.error && accountDeleted && (
          <Alert variant="danger">
            Votre compte a été supprimé. Vous ne pouvez plus vous connecter
            avec ces identifiants.
          </Alert>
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

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="password">Mot de passe</Label>
            <Link
              href="/mot-de-passe-oublie"
              className="text-xs text-berry-600 hover:underline"
            >
              Mot de passe oublié ?
            </Link>
          </div>
          <PasswordInput
            id="password"
            name="password"
            required
            autoComplete="current-password"
          />
        </div>

        <HumanCheckField action="login" resetKey={state} />

        <Button type="submit" className="w-full" disabled={pending}>
          {pending ? 'Connexion...' : 'Se connecter'}
        </Button>
      </form>

      {/* Renvoi email de confirmation si besoin */}
      {isNotConfirmed && (
        <form
          action={resendAction}
          className="border-t border-cream-300 pt-4 space-y-2"
        >
          {resendState && 'success' in resendState && (
            <Alert variant="success">
              ✅ Un nouvel email de confirmation a été envoyé. Vérifiez votre
              boîte.
            </Alert>
          )}
          {resendState && 'error' in resendState && (
            <Alert variant="danger">{resendState.error}</Alert>
          )}

          <HumanCheckField action="resend" resetKey={resendState} />
          <div className="space-y-1.5">
            <Label htmlFor="resend-email" className="text-xs text-ink-500">
              Email non reçu ? Renvoyer le lien
            </Label>
            <div className="flex gap-2">
              <Input
                id="resend-email"
                name="email"
                type="email"
                placeholder="vous@exemple.com"
                required
                autoComplete="email"
              />
              <Button
                type="submit"
                variant="outline"
                disabled={resendPending}
              >
                {resendPending ? '...' : 'Renvoyer'}
              </Button>
            </div>
          </div>
        </form>
      )}

      <p className="text-center text-sm text-ink-500">
        Pas encore de compte ?{' '}
        <Link
          href="/inscription"
          className="text-berry-600 hover:underline font-medium"
        >
          Créer un compte
        </Link>
      </p>
    </div>
  )
}