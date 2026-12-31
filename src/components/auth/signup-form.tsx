'use client'

import { HumanCheckField } from '@/components/security/human-check-field'

import { useActionState, useState } from 'react'
import Link from 'next/link'
import { MailCheck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Alert } from '@/components/ui/alert'
import { PasswordInput } from '@/components/ui/password-input'
import { PasswordStrength } from '@/components/auth/password-strength'
import { GoogleButton } from '@/components/auth/google-button'
import { signUpAction, type AuthState } from '@/actions/auth'

export function SignupForm() {
  const [state, formAction, pending] = useActionState<AuthState, FormData>(
    signUpAction,
    null
  )
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  const mismatch =
    confirmPassword.length > 0 && password !== confirmPassword

  // ✅ Écran de confirmation : email envoyé
  if (state && 'success' in state && state.success === 'check_email') {
    return (
      <div className="space-y-5 py-4 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-berry-50 text-berry-600">
          <MailCheck className="h-7 w-7" strokeWidth={1.75} />
        </div>

        <div className="space-y-2">
          <p className="font-serif text-xl font-semibold text-ink-900">
            Vérifiez votre boîte mail
          </p>
          <p className="text-sm text-ink-600 leading-relaxed">
            Un lien de confirmation vient d&apos;être envoyé à{' '}
            <strong className="text-ink-900">{state.email}</strong>.
            <br />
            Cliquez dessus pour activer votre compte.
          </p>
        </div>

        <div className="rounded-lg border border-cream-300 bg-cream-100 p-3 text-xs text-ink-500 text-left space-y-1">
          <p>• Pensez à vérifier vos spams / courriers indésirables.</p>
          <p>• Le lien expire au bout de 24h.</p>
        </div>

        <p className="text-sm text-ink-500">
          Déjà confirmé ?{' '}
          <Link
            href="/connexion"
            className="text-berry-600 hover:underline font-medium"
          >
            Se connecter
          </Link>
        </p>
      </div>
    )
  }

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
        {state?.error && <Alert variant="danger">{state.error}</Alert>}

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="firstName">Prénom</Label>
            <Input
              id="firstName"
              name="firstName"
              required
              autoComplete="given-name"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="lastName">Nom</Label>
            <Input
              id="lastName"
              name="lastName"
              required
              autoComplete="family-name"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="phone">Téléphone</Label>
          <Input
            id="phone"
            name="phone"
            type="tel"
            placeholder="+223 70 00 00 00"
            required
            autoComplete="tel"
          />
        </div>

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
          <Label htmlFor="password">Mot de passe</Label>
          <PasswordInput
            id="password"
            name="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={8}
            required
            autoComplete="new-password"
          />
          <PasswordStrength password={password} className="mt-2" />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="confirmPassword">
            Confirmer le mot de passe
          </Label>
          <PasswordInput
            id="confirmPassword"
            name="confirmPassword"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            minLength={8}
            required
            autoComplete="new-password"
          />
          {mismatch && (
            <p className="text-xs text-danger-600 font-medium">
              Les mots de passe ne correspondent pas
            </p>
          )}
        </div>

        <HumanCheckField action="signup" resetKey={state} />

        <Button
          type="submit"
          className="w-full"
          disabled={pending || mismatch}
        >
          {pending ? 'Création...' : 'Créer mon compte'}
        </Button>

        <p className="text-center text-sm text-ink-500">
          Déjà un compte ?{' '}
          <Link
            href="/connexion"
            className="text-berry-600 hover:underline font-medium"
          >
            Se connecter
          </Link>
        </p>
      </form>
    </div>
  )
}