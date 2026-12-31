'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { UserPlus, Loader2, Copy, Check } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Alert } from '@/components/ui/alert'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { inviteDriverAction } from '@/actions/drivers'

export function DriverInviteForm() {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [email, setEmail] = useState('')
  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [inviteUrl, setInviteUrl] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  function submit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setInviteUrl(null)

    startTransition(async () => {
      const res = await inviteDriverAction({
        email,
        full_name: fullName || null,
        phone: phone || null,
      })
      if (res && 'error' in res) {
        setError(res.error)
        return
      }
      if (res && 'success' in res) {
        setEmail('')
        setFullName('')
        setPhone('')
        if (res.invitation_url) setInviteUrl(res.invitation_url)
        router.refresh()
      }
    })
  }

  async function copyUrl() {
    if (!inviteUrl) return
    try {
      await navigator.clipboard.writeText(inviteUrl)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {}
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <UserPlus className="h-4 w-4 text-berry-600" />
          Inviter un livreur
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="text-xs font-medium text-ink-700 block mb-1">
                Email *
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="livreur@exemple.com"
                className="w-full rounded-lg border border-cream-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-berry-500/20 focus:border-berry-400"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-ink-700 block mb-1">
                Nom complet
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Optionnel"
                className="w-full rounded-lg border border-cream-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-berry-500/20 focus:border-berry-400"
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
                placeholder="Optionnel"
                className="w-full rounded-lg border border-cream-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-berry-500/20 focus:border-berry-400"
              />
            </div>
          </div>

          {error && <Alert variant="danger">{error}</Alert>}

          {inviteUrl && (
            <Alert variant="success">
              <p className="text-sm font-medium mb-2">
                ✅ Invitation envoyée. Si l’email n’est pas arrivé, copiez le
                lien ci-dessous et envoyez-le par WhatsApp :
              </p>
              <div className="flex items-center gap-2 bg-white/60 rounded-lg p-2">
                <code className="text-xs flex-1 truncate">{inviteUrl}</code>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={copyUrl}
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      Copié
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copier
                    </>
                  )}
                </Button>
              </div>
            </Alert>
          )}

          <Button type="submit" disabled={isPending || !email}>
            {isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <UserPlus className="h-4 w-4" />
            )}
            Envoyer l’invitation
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}