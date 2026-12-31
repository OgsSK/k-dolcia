'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Save, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Alert } from '@/components/ui/alert'
import { updateStoreInfoAction } from '@/actions/store'

interface StoreInfoFormProps {
  initialName: string
  initialDescription: string
}

export function StoreInfoForm({
  initialName,
  initialDescription,
}: StoreInfoFormProps) {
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
      const res = await updateStoreInfoAction({
        name: fd.get('name'),
        description: fd.get('description'),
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
      {success && <Alert variant="success">Modifications enregistrées</Alert>}

      <div className="space-y-1.5">
        <Label htmlFor="name">Nom de la boutique *</Label>
        <Input
          id="name"
          name="name"
          defaultValue={initialName}
          required
          minLength={2}
          maxLength={100}
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="description">Description</Label>
        <Textarea
          id="description"
          name="description"
          defaultValue={initialDescription}
          placeholder="Présentez votre activité, vos spécialités, votre histoire..."
          rows={5}
          maxLength={2000}
        />
        <p className="text-xs text-ink-400">
          Cette description apparaîtra sur votre boutique publique.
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