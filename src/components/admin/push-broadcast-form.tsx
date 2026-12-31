'use client'

import { useState, useTransition } from 'react'
import { Bell, Loader2, Send } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Alert } from '@/components/ui/alert'
import { sendPushBroadcastAction, type BroadcastState } from '@/actions/push-broadcast'

const AUDIENCES = [
  { value: 'clients', label: 'Clients' },
  { value: 'sellers', label: 'Vendeurs' },
  { value: 'drivers', label: 'Livreurs' },
  { value: 'all', label: 'Tout le monde' },
]

export function PushBroadcastForm({ counts }: { counts: Record<string, number> }) {
  const [state, setState] = useState<BroadcastState>(null)
  const [pending, startTransition] = useTransition()
  const [url, setUrl] = useState('')
  const [audience, setAudience] = useState('clients')
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')

  const confirmSend = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const label = AUDIENCES.find((a) => a.value === audience)?.label
    if (!window.confirm(`Envoyer cette notification à : ${label} (${counts[audience] ?? 0}) ?`)) return
    startTransition(async () => {
      setState(await sendPushBroadcastAction({ audience, title, body, url }))
    })
  }

  return (
    <form onSubmit={confirmSend} className="space-y-4" data-testid="push-broadcast-form">
      {state && 'error' in state && <Alert variant="danger" data-testid="push-broadcast-error">{state.error}</Alert>}
      {state && 'success' in state && (
        <Alert variant="success" data-testid="push-broadcast-success">
          Envoyée à {state.recipients} personne{state.recipients > 1 ? 's' : ''} (notification interne + push pour ceux qui l&apos;ont activé).
        </Alert>
      )}

      <div className="space-y-1.5">
        <Label>Public</Label>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {AUDIENCES.map((a) => (
            <label
              key={a.value}
              className={`flex cursor-pointer flex-col rounded-lg border px-3 py-2.5 text-sm transition-colors ${
                audience === a.value ? 'border-berry-600 bg-berry-50 text-berry-800' : 'border-cream-300 bg-white text-ink-700'
              }`}
              data-testid={`push-audience-${a.value}`}
            >
              <input type="radio" name="push_audience" value={a.value} checked={audience === a.value} onChange={() => setAudience(a.value)} className="sr-only" />
              <span className="font-medium">{a.label}</span>
              <span className="text-xs text-ink-500">{counts[a.value] ?? 0} pers.</span>
            </label>
          ))}
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="push_title">Titre ({title.length}/60)</Label>
        <Input id="push_title" name="push_title" maxLength={60} required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex : -20 % sur les tiramisus ce week-end" data-testid="push-title-input" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="push_message">Message ({body.length}/160)</Label>
        <Textarea id="push_message" name="push_message" maxLength={160} rows={3} required value={body} onChange={(e) => setBody(e.target.value)} placeholder="Ex : Profitez-en jusqu'à dimanche soir, livraison incluse." data-testid="push-body-input" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="push_link">Page ouverte au clic (optionnel)</Label>
        <Input id="push_link" name="push_link" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="/categories/gateaux" data-testid="push-url-input" />
      </div>

      <div className="rounded-xl bg-ink-900 p-3 text-white" data-testid="push-preview">
        <p className="flex items-center gap-1.5 text-[11px] text-white/60"><Bell className="h-3 w-3" /> K&apos;Dolcia · maintenant</p>
        <p className="mt-1 text-sm font-semibold">{title || 'Titre de la notification'}</p>
        <p className="text-xs text-white/80">{body || 'Votre message apparaîtra ici.'}</p>
      </div>

      <Button type="submit" disabled={pending} className="w-full sm:w-auto" data-testid="push-broadcast-submit">
        {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
        Envoyer
      </Button>
    </form>
  )
}
