'use client'

import { useState } from 'react'
import { ImagePlus, Loader2, Trash2, Eye } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { Alert } from '@/components/ui/alert'

interface Props {
  orderId: string
  value: string | null
  onChange: (url: string | null) => void
}

export function PaymentProofUploader({ orderId, value, onChange }: Props) {
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return

    setError(null)

    if (file.size > 5 * 1024 * 1024) {
      setError('Fichier trop lourd (max 5 Mo)')
      return
    }
    if (!file.type.startsWith('image/')) {
      setError('Format non supporté (image uniquement)')
      return
    }

    setUploading(true)
    try {
      const supabase = createClient()
      const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg'
      const path = `${orderId}/${Date.now()}-${Math.random()
        .toString(36)
        .slice(2, 8)}.${ext}`

      const { error: uploadError } = await supabase.storage
        .from('payment-proofs')
        .upload(path, file, {
          cacheControl: '3600',
          upsert: false,
          contentType: file.type,
        })

      if (uploadError) {
        setError(uploadError.message)
        return
      }

      const { data } = supabase.storage
        .from('payment-proofs')
        .getPublicUrl(path)
      onChange(data.publicUrl)
    } catch (err) {
      console.error(err)
      setError("Erreur lors de l'upload")
    } finally {
      setUploading(false)
      e.target.value = ''
    }
  }

  if (value) {
    return (
      <div className="space-y-2">
        <div className="relative inline-block">
          <img
            src={value}
            alt="Preuve de paiement"
            className="h-24 w-auto rounded-lg border border-cream-300 object-cover"
          />
          <div className="absolute -top-2 -right-2 flex gap-1">
            <a
              href={value}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full bg-white border border-cream-300 p-1.5 shadow hover:bg-cream-100"
              aria-label="Voir en grand"
            >
              <Eye className="h-3.5 w-3.5 text-ink-700" />
            </a>
            <button
              type="button"
              onClick={() => onChange(null)}
              className="rounded-full bg-white border border-cream-300 p-1.5 shadow hover:bg-danger-50 text-danger-600"
              aria-label="Supprimer"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-2">
      <label className="flex h-24 w-32 cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-cream-300 bg-cream-50 text-ink-400 hover:border-berry-300 hover:text-berry-600 transition-colors">
        {uploading ? (
          <Loader2 className="h-5 w-5 animate-spin" />
        ) : (
          <ImagePlus className="h-5 w-5" />
        )}
        <span className="text-[11px] font-medium">
          {uploading ? 'Envoi...' : 'Ajouter la capture'}
        </span>
        <input
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleFile}
          disabled={uploading}
        />
      </label>
      {error && <Alert variant="danger">{error}</Alert>}
    </div>
  )
}