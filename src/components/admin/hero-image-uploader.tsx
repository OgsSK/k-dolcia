// src/components/admin/hero-image-uploader.tsx
'use client'

import { useState } from 'react'
import { ImagePlus, Loader2, Trash2 } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

const MAX = 5 * 1024 * 1024

interface Props {
  value: string | null
  onChange: (url: string | null) => void
}

export function HeroImageUploader({ value, onChange }: Props) {
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setError(null)

    if (!file.type.startsWith('image/')) {
      return setError('Image uniquement (jpg, png, webp, avif)')
    }
    if (file.size > MAX) {
      return setError('Image trop lourde (5 Mo maximum)')
    }

    setUploading(true)
    try {
      const supabase = createClient()
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!user) return setError('Session expirée, reconnectez-vous')

      const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg'
      const path = `hero/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`

      const { error: upErr } = await supabase.storage
        .from('site-assets')
        .upload(path, file, { contentType: file.type, upsert: false })

      if (upErr) {
        console.error('[hero-upload] failed:', upErr)
        return setError("L'envoi de l'image a échoué, réessayez")
      }

      const { data: urlData } = supabase.storage
        .from('site-assets')
        .getPublicUrl(path)

      onChange(urlData.publicUrl)
    } finally {
      setUploading(false)
    }
  }

  function remove() {
    onChange(null)
  }

  return (
    <div className="space-y-2">
      <p className="text-sm font-medium text-ink-900">Image du hero</p>
      {value ? (
        <div className="space-y-2">
          <div className="relative aspect-[16/9] w-full max-w-md overflow-hidden rounded-lg border border-cream-300 bg-cream-100">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={value}
              alt="Aperçu du hero"
              className="h-full w-full object-cover"
            />
          </div>
          <button
            type="button"
            onClick={remove}
            className="inline-flex items-center gap-1 text-xs text-danger-600"
          >
            <Trash2 className="h-3.5 w-3.5" /> Retirer
          </button>
        </div>
      ) : (
        <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-cream-400 bg-white px-3 py-6 text-sm text-ink-600 transition-colors hover:border-berry-300">
          {uploading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <ImagePlus className="h-4 w-4" />
          )}
          {uploading ? 'Envoi…' : 'Ajouter une image'}
          <input
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={handleFile}
            disabled={uploading}
          />
        </label>
      )}
      {error && <p className="text-xs text-danger-600">{error}</p>}
    </div>
  )
}