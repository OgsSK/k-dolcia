'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Save, Loader2, Mail, MessageCircle, Phone, Clock } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Alert } from '@/components/ui/alert'
import { updateSettingAction } from '@/actions/admin-settings'
import type { ContactInfo } from '@/lib/settings/contact'

interface Props {
  initial: ContactInfo
}

export function ContactSettingsForm({ initial }: Props) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [form, setForm] = useState<ContactInfo>(initial)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  function update<K extends keyof ContactInfo>(key: K, value: ContactInfo[K]) {
    setForm((f) => ({ ...f, [key]: value }))
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setSuccess(false)

    if (!form.email.includes('@')) {
      setError('Email invalide')
      return
    }
    if (form.whatsapp.replace(/\D/g, '').length < 8) {
      setError('Numéro WhatsApp invalide')
      return
    }
    if (form.phone.replace(/\D/g, '').length < 8) {
      setError('Numéro de téléphone invalide')
      return
    }

    startTransition(async () => {
      const res = await updateSettingAction('contact_info', form)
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
      {success && <Alert variant="success">Coordonnées mises à jour</Alert>}

      <div className="space-y-1.5">
        <Label htmlFor="contact-email" className="flex items-center gap-2">
          <Mail className="h-4 w-4 text-ink-400" /> Email de contact
        </Label>
        <Input
          id="contact-email"
          type="email"
          value={form.email}
          onChange={(e) => update('email', e.target.value)}
          required
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="contact-wa" className="flex items-center gap-2">
            <MessageCircle className="h-4 w-4 text-success-600" /> WhatsApp
          </Label>
          <Input
            id="contact-wa"
            value={form.whatsapp}
            onChange={(e) => update('whatsapp', e.target.value)}
            placeholder="+32 465 74 36 61"
            required
          />
          <p className="text-xs text-ink-400">Lien wa.me généré automatiquement.</p>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="contact-phone" className="flex items-center gap-2">
            <Phone className="h-4 w-4 text-berry-600" /> Téléphone
          </Label>
          <Input
            id="contact-phone"
            value={form.phone}
            onChange={(e) => update('phone', e.target.value)}
            placeholder="+223 XX XX XX XX"
            required
          />
          <p className="text-xs text-ink-400">Lien tel: généré automatiquement.</p>
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="contact-hours" className="flex items-center gap-2">
          <Clock className="h-4 w-4 text-ink-400" /> Horaires
        </Label>
        <Input
          id="contact-hours"
          value={form.hours}
          onChange={(e) => update('hours', e.target.value)}
          placeholder="Lun–Ven · 9h–18h"
          required
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="contact-hours-note">Note horaires</Label>
        <Input
          id="contact-hours-note"
          value={form.hours_note}
          onChange={(e) => update('hours_note', e.target.value)}
          placeholder="Fermé les week-ends et jours fériés"
        />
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