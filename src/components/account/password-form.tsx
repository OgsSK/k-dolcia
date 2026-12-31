// src/components/account/password-form.tsx

'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Lock, Loader2, KeyRound } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Alert } from '@/components/ui/alert'
import { PasswordInput } from '@/components/ui/password-input'
import { PasswordStrength } from '@/components/auth/password-strength'
import { updatePasswordAction } from '@/actions/profile'

interface Props {
  /** true = compte avec mot de passe (email ou déjà défini) */
  hasPassword: boolean
}

export function PasswordForm({ hasPassword }: Props) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  const mismatch =
    confirmPassword.length > 0 && newPassword !== confirmPassword

  const canSubmit =
    !isPending &&
    newPassword.length >= 8 &&
    confirmPassword.length >= 8 &&
    !mismatch

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    setSuccess(false)
    const form = e.currentTarget
    const fd = new FormData(form)

    startTransition(async () => {
      const res = await updatePasswordAction({
        current_password: hasPassword
          ? fd.get('current_password')
          : undefined,
        new_password: fd.get('new_password'),
        confirm_password: fd.get('confirm_password'),
      })

      if (res && 'error' in res) {
        setError(res.error)
      } else {
        setSuccess(true)
        form.reset()
        setNewPassword('')
        setConfirmPassword('')
        router.refresh()
        setTimeout(() => setSuccess(false), 4000)
      }
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* ✅ Bandeau pour les comptes Google-only */}
      {!hasPassword && (
        <Alert variant="warning">
          <div className="flex items-start gap-2 text-sm">
            <KeyRound className="h-4 w-4 shrink-0 mt-0.5" />
            <span>
              Votre compte se connecte actuellement via <strong>Google</strong>.
              Vous pouvez définir un mot de passe ci-dessous pour vous
              connecter aussi avec votre email. Le mot de passe Google reste
              géré par Google.
            </span>
          </div>
        </Alert>
      )}

      {error && <Alert variant="danger">{error}</Alert>}
      {success && (
        <Alert variant="success">
          {hasPassword
            ? 'Mot de passe modifié. Utilisez-le lors de votre prochaine connexion.'
            : 'Mot de passe défini. Vous pouvez maintenant vous connecter avec votre email.'}
        </Alert>
      )}

      {hasPassword && (
        <div className="space-y-1.5">
          <Label htmlFor="current_password">Mot de passe actuel *</Label>
          <PasswordInput
            id="current_password"
            name="current_password"
            required
            autoComplete="current-password"
          />
        </div>
      )}

      <div className="space-y-1.5">
        <Label htmlFor="new_password">
          {hasPassword
            ? 'Nouveau mot de passe *'
            : 'Définir un mot de passe *'}
        </Label>
        <PasswordInput
          id="new_password"
          name="new_password"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          required
          minLength={8}
          autoComplete="new-password"
        />
        <PasswordStrength password={newPassword} className="mt-2" />
        <p className="text-xs text-ink-400">8 caractères minimum</p>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="confirm_password">
          Confirmer le mot de passe *
        </Label>
        <PasswordInput
          id="confirm_password"
          name="confirm_password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          required
          minLength={8}
          autoComplete="new-password"
        />
        {mismatch && (
          <p className="text-xs text-danger-600 font-medium">
            Les mots de passe ne correspondent pas
          </p>
        )}
      </div>

      <Button type="submit" disabled={!canSubmit}>
        {isPending ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" /> Enregistrement…
          </>
        ) : (
          <>
            <Lock className="h-4 w-4" />
            {hasPassword
              ? 'Modifier le mot de passe'
              : 'Définir le mot de passe'}
          </>
        )}
      </Button>
    </form>
  )
}