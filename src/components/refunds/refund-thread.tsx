'use client'

import { User, Store, ShieldCheck, Image as ImageIcon } from 'lucide-react'

interface Message {
  id: string
  author_role: 'client' | 'seller' | 'admin'
  message: string
  attachments: string[]
  created_at: string
  author_name?: string | null
}

interface Props {
  messages: Message[]
  viewerRole?: 'client' | 'seller' | 'admin'
}

const ROLE_META = {
  client: {
    label: 'Client',
    icon: User,
    bg: 'bg-cream-100',
    fg: 'text-ink-700',
  },
  seller: {
    label: 'Boutique',
    icon: Store,
    bg: 'bg-berry-50',
    fg: 'text-berry-700',
  },
  admin: {
    label: 'Support',
    icon: ShieldCheck,
    bg: 'bg-honey-50',
    fg: 'text-honey-700',
  },
} as const

export function RefundThread({ messages }: Props) {
  if (messages.length === 0) {
    return (
      <p className="text-sm text-ink-500 italic">
        Aucun message pour le moment.
      </p>
    )
  }

  return (
    <div className="space-y-3">
      {messages.map((m) => {
        const meta = ROLE_META[m.author_role] ?? ROLE_META.client
        const Icon = meta.icon

        return (
          <div key={m.id} className="flex gap-3">
            <div
              className={`h-8 w-8 shrink-0 rounded-full ${meta.bg} ${meta.fg} flex items-center justify-center`}
            >
              <Icon className="h-4 w-4" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-baseline gap-2 flex-wrap">
                <span className="text-sm font-medium text-ink-900">
                  {m.author_name || meta.label}
                </span>
                <span className="text-xs text-ink-400">
                  {meta.label} ·{' '}
                  {new Date(m.created_at).toLocaleString('fr-FR', {
                    day: '2-digit',
                    month: 'short',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>
              <p className="text-sm text-ink-700 whitespace-pre-line mt-1">
                {m.message}
              </p>
              {m.attachments.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-2">
                  {m.attachments.map((url) => (
                    <a
                      key={url}
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block relative group"
                    >
                      <img
                        src={url}
                        alt="Pièce jointe"
                        className="h-16 w-16 rounded-md border border-cream-300 object-cover hover:border-berry-300 transition-colors"
                      />
                      <span className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 bg-black/30 rounded-md transition-opacity">
                        <ImageIcon className="h-4 w-4 text-white" />
                      </span>
                    </a>
                  ))}
                </div>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}