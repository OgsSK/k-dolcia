'use client'

import { useState, useTransition } from 'react'
import { Send, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Alert } from '@/components/ui/alert'
import { submitContactAction } from '@/actions/contact'

const CATEGORIES = [
  { value: 'account', label: 'Mon compte' },
  { value: 'order', label: 'Une commande' },
  { value: 'payment', label: 'Un paiement' },
  { value: 'delivery', label: 'Une livraison' },
  { value: 'product', label: 'Un produit' },
  { value: 'seller', label: 'Un vendeur' },
  { value: 'refund', label: 'Un remboursement' },
  { value: 'technical', label: 'Problème technique' },
  { value: 'other', label: 'Autre' },
]

export function ContactForm() {
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    const form = e.currentTarget
    const fd = new FormData(form)

    startTransition(async () => {
      const res = await submitContactAction({
        category: fd.get('category'),
        subject: fd.get('subject'),
        description: fd.get('description'),
      })
      if (res && 'error' in res) {
        setError(res.error)
      } else {
        setSuccess(true)
        form.reset()
        setTimeout(() => setSuccess(false), 5000)
      }
    })
  }

  if (success) {
    return (
      <Alert variant="success">
        ✅ Votre message a bien été envoyé. Notre équipe vous répondra sous 48h
        ouvrées à l&apos;adresse email de votre compte.
      </Alert>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && <Alert variant="danger">{error}</Alert>}

      <div className="space-y-1.5">
        <Label htmlFor="category">Sujet *</Label>
        <select
          id="category"
          name="category"
          required
          className="flex h-11 w-full rounded-md border border-ink-200 bg-white px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-berry-500"
        >
          <option value="">-- Choisir --</option>
          {CATEGORIES.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="subject">Titre du message *</Label>
        <Input
          id="subject"
          name="subject"
          placeholder="Résumé en une phrase"
          required
          minLength={3}
          maxLength={200}
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="description">Message *</Label>
        <Textarea
          id="description"
          name="description"
          placeholder="Décrivez votre demande..."
          rows={6}
          maxLength={2000}
          required
          minLength={10}
        />
      </div>

      <Button type="submit" disabled={isPending}>
        {isPending ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" /> Envoi...
          </>
        ) : (
          <>
            <Send className="h-4 w-4" /> Envoyer le message
          </>
        )}
      </Button>
    </form>
  )
}