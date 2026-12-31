'use client'

import { useState } from 'react'
import { Check, Copy } from 'lucide-react'

export function CopyButton({
  value,
  label = 'Copier',
  className = '',
}: {
  value: string
  label?: string
  className?: string
}) {
  const [copied, setCopied] = useState(false)

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      // fallback silencieux
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={copied ? 'Copié' : label}
      title={copied ? 'Copié !' : label}
      className={`inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-ink-400 hover:text-ink-700 hover:bg-cream-100 transition-colors ${className}`}
    >
      {copied ? (
        <Check className="h-3.5 w-3.5 text-success-600" />
      ) : (
        <Copy className="h-3.5 w-3.5" />
      )}
    </button>
  )
}