'use client'

import { useState, useTransition } from 'react'
import { Save, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Alert } from '@/components/ui/alert'
import { updateSettingAction } from '@/actions/admin-settings'

interface Props {
  settingKey: string
  initialValue: number
  type: 'commission'
}

export function AdminSettingsForm({
  settingKey,
  initialValue,
}: Props) {
  const [isPending, startTransition] = useTransition()
  const [value, setValue] = useState(String(initialValue))
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setSuccess(false)

    const num = Number(value)
    if (isNaN(num) || num < 0 || num > 100) {
      setError('Valeur entre 0 et 100 requise')
      return
    }

    startTransition(async () => {
      const res = await updateSettingAction(settingKey, {
        rate: num,
        type: 'percentage',
      })
      if (res && 'error' in res) setError(res.error)
      else {
        setSuccess(true)
        setTimeout(() => setSuccess(false), 2500)
      }
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && <Alert variant="danger">{error}</Alert>}
      {success && <Alert variant="success">Enregistré</Alert>}

      <div className="space-y-1.5 max-w-xs">
        <Label htmlFor="commission-rate">Taux de commission (%)</Label>
        <Input
          id="commission-rate"
          type="number"
          min={0}
          max={100}
          step={0.5}
          value={value}
          onChange={(e) => setValue(e.target.value)}
        />
        <p className="text-xs text-ink-400">
          S&apos;applique à toutes les boutiques sans taux personnalisé : nouvelles
          commandes et commandes pas encore livrées. Les textes du site sont mis
          à jour automatiquement. Taux par boutique : Commissions › Boutiques.
        </p>
      </div>

      <Button type="submit" disabled={isPending}>
        {isPending ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Save className="h-4 w-4" />
        )}
        Enregistrer
      </Button>
    </form>
  )
}