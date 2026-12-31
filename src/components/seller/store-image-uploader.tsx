'use client'

import { useState } from 'react'
import { ImagePlus, Loader2, Trash2 } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { Alert } from '@/components/ui/alert'

interface Props {
  storeId: string
  kind: 'logo' | 'cover'
  value: string | null
  onChange: (url: string | null) => void
  aspect?: 'square' | 'wide'
}

export function StoreImageUploader({
  storeId,
  kind,
  value,
  onChange,
  aspect = kind === 'logo' ? 'square' : 'wide',
}: Props) {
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
      const path = `${storeId}/${kind}-${Date.now()}.${ext}`

      const { error: uploadError } = await supabase.storage
        .from('store-assets')
        .upload(path, file, {
          cacheControl: '3600',
          upsert: false,
          contentType: file.type,
        })

      if (uploadError) {
        setError(uploadError.message)
        return
      }

      const { data } = supabase.storage.from('store-assets').getPublicUrl(path)
      onChange(data.publicUrl)
    } catch (err) {
      console.error(err)
      setError("Erreur lors de l'upload")
    } finally {
      setUploading(false)
      e.target.value = ''
    }
  }

  const isSquare = aspect === 'square'

  return (
    <div className="space-y-2">
      <div
        className={`relative overflow-hidden rounded-xl border border-cream-300 bg-cream-100 ${
          isSquare ? 'h-24 w-24' : 'h-40 w-full sm:max-w-md'
        }`}
      >
        {value ? (
          <>
            <img
              src={value}
              alt={kind}
              className="h-full w-full object-cover"
            />
            <button
              type="button"
              onClick={() => onChange(null)}
              className="absolute top-2 right-2 rounded-full bg-white/90 p-1.5 text-danger-600 hover:bg-white shadow"
              aria-label="Supprimer l'image"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </>
        ) : (
          <label
            className={`flex h-full w-full cursor-pointer flex-col items-center justify-center gap-1 text-ink-400 hover:text-berry-600 transition-colors ${
              uploading ? 'opacity-60 pointer-events-none' : ''
            }`}
          >
            {uploading ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <ImagePlus className="h-5 w-5" />
            )}
            <span className="text-[11px] font-medium">
              {uploading ? 'Envoi...' : 'Ajouter'}
            </span>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleFile}
            />
          </label>
        )}
      </div>
      {error && <Alert variant="danger">{error}</Alert>}
    </div>
  )
}