'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Save, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Alert } from '@/components/ui/alert'
import { updateProfileAction } from '@/actions/profile'

interface ProfileFormProps {
  initialFirstName: string
  initialLastName: string
  initialPhone: string
  email: string
}

export function ProfileForm({
  initialFirstName,
  initialLastName,
  initialPhone,
  email,
}: ProfileFormProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    setSuccess(false)
    const fd = new FormData(e.currentTarget)

    startTransition(async () => {
      const res = await updateProfileAction({
        first_name: fd.get('first_name'),
        last_name: fd.get('last_name'),
        phone: fd.get('phone'),
      })
      if (res && 'error' in res) {
        setError(res.error)
      } else {
        setSuccess(true)
        router.refresh()
        setTimeout(() => setSuccess(false), 2500)
      }
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && <Alert variant="danger">{error}</Alert>}
      {success && <Alert variant="success">Profil mis à jour</Alert>}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="first_name">Prénom *</Label>
          <Input
            id="first_name"
            name="first_name"
            defaultValue={initialFirstName}
            required
            minLength={2}
            maxLength={50}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="last_name">Nom *</Label>
          <Input
            id="last_name"
            name="last_name"
            defaultValue={initialLastName}
            required
            minLength={2}
            maxLength={50}
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="phone">Téléphone *</Label>
        <Input
          id="phone"
          name="phone"
          type="tel"
          defaultValue={initialPhone}
          placeholder="+223 70 00 00 00"
          required
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="email">Email</Label>
        <Input id="email" value={email} disabled />
        <p className="text-xs text-ink-400">
          L&apos;email ne peut pas être modifié pour le moment.
        </p>
      </div>

      <Button type="submit" disabled={isPending}>
        {isPending ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" /> Enregistrement...
          </>
        ) : (
          <>
            <Save className="h-4 w-4" /> Enregistrer
          </>
        )}
      </Button>
    </form>
  )
}