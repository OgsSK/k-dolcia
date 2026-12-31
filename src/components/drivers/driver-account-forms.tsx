'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2, Save, KeyRound } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Alert } from '@/components/ui/alert'
import {
  updateDriverProfileAction,
  changeDriverPasswordAction,
} from '@/actions/drivers'

export function DriverProfileForm({
  initialFullName,
  initialPhone,
}: {
  initialFullName: string | null
  initialPhone: string | null
}) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [fullName, setFullName] = useState(initialFullName ?? '')
  const [phone, setPhone] = useState(initialPhone ?? '')
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  function submit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setSuccess(false)
    startTransition(async () => {
      const res = await updateDriverProfileAction({
        full_name: fullName || null,
        phone: phone || null,
      })
      if (res && 'error' in res) {
        setError(res.error)
      } else {
        setSuccess(true)
        router.refresh()
      }
    })
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <div>
        <label className="text-xs font-medium text-ink-700 block mb-1">
          Nom complet
        </label>
        <input
          type="text"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          className="w-full rounded-lg border border-cream-300 bg-white px-3 py-2 text-sm"
        />
      </div>
      <div>
        <label className="text-xs font-medium text-ink-700 block mb-1">
          Téléphone
        </label>
        <input
          type="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          className="w-full rounded-lg border border-cream-300 bg-white px-3 py-2 text-sm"
        />
      </div>
      {error && <Alert variant="danger">{error}</Alert>}
      {success && <Alert variant="success">Profil mis à jour.</Alert>}
      <Button type="submit" disabled={isPending}>
        {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
        Enregistrer
      </Button>
    </form>
  )
}

export function DriverPasswordForm() {
  const [isPending, startTransition] = useTransition()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  function submit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setSuccess(false)
    if (password.length < 8) {
      setError('8 caractères minimum')
      return
    }
    if (password !== confirm) {
      setError('Les mots de passe ne correspondent pas')
      return
    }
    startTransition(async () => {
      const res = await changeDriverPasswordAction({ password })
      if (res && 'error' in res) {
        setError(res.error)
      } else {
        setSuccess(true)
        setPassword('')
        setConfirm('')
      }
    })
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <div>
        <label className="text-xs font-medium text-ink-700 block mb-1">
          Nouveau mot de passe
        </label>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full rounded-lg border border-cream-300 bg-white px-3 py-2 text-sm"
        />
      </div>
      <div>
        <label className="text-xs font-medium text-ink-700 block mb-1">
          Confirmer
        </label>
        <input
          type="password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          className="w-full rounded-lg border border-cream-300 bg-white px-3 py-2 text-sm"
        />
      </div>
      {error && <Alert variant="danger">{error}</Alert>}
      {success && <Alert variant="success">Mot de passe modifié.</Alert>}
      <Button type="submit" disabled={isPending}>
        {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
        Changer le mot de passe
      </Button>
    </form>
  )
}