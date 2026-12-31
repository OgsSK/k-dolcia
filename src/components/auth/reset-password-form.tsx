'use client'

import { useActionState, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Alert } from '@/components/ui/alert'
import { PasswordInput } from '@/components/ui/password-input'
import { PasswordStrength } from '@/components/auth/password-strength'
import { setNewPasswordAction, type AuthState } from '@/actions/auth'

export function ResetPasswordForm() {
  const [state, formAction, pending] = useActionState<AuthState, FormData>(
    setNewPasswordAction,
    null
  )
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  const mismatch = confirmPassword.length > 0 && password !== confirmPassword

  return (
    <form action={formAction} className="space-y-4">
      {state && 'error' in state && (
        <Alert variant="danger">{state.error}</Alert>
      )}

      <div className="space-y-1.5">
        <Label htmlFor="password">Nouveau mot de passe</Label>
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
        <Label htmlFor="confirmPassword">Confirmer le mot de passe</Label>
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

      <Button type="submit" className="w-full" disabled={pending || mismatch}>
        {pending ? 'Enregistrement...' : 'Définir le nouveau mot de passe'}
      </Button>
    </form>
  )
}