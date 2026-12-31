'use client'

import { useState } from 'react'
import { ImagePlus, Loader2, X, Eye } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { Alert } from '@/components/ui/alert'

interface Props {
  refundId?: string
  value: string[]
  onChange: (urls: string[]) => void
  max?: number
}

export function RefundAttachmentsUploader({
  refundId = 'draft',
  value,
  onChange,
  max = 5,
}: Props) {
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const remaining = max - value.length

  async function handleFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files
    if (!files || files.length === 0) return

    if (files.length > remaining) {
      setError(`Maximum ${max} images (déjà ${value.length} ajoutées)`)
      return
    }

    setError(null)
    setUploading(true)

    const uploadedUrls: string[] = []
    const supa = createClient()

    for (const file of Array.from(files)) {
      if (file.size > 5 * 1024 * 1024) {
        setError(`${file.name} dépasse 5 Mo`)
        continue
      }
      if (!file.type.startsWith('image/')) {
        setError(`${file.name} n'est pas une image`)
        continue
      }

      try {
        const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg'
        const path = `${refundId}/${Date.now()}-${Math.random()
          .toString(36)
          .slice(2, 8)}.${ext}`

        const { error: uploadErr } = await supa.storage
          .from('refund-attachments')
          .upload(path, file, {
            cacheControl: '3600',
            upsert: false,
            contentType: file.type,
          })

        if (uploadErr) {
          setError(uploadErr.message)
          continue
        }

        const { data } = supa.storage
          .from('refund-attachments')
          .getPublicUrl(path)
        uploadedUrls.push(data.publicUrl)
      } catch (err) {
        console.error(err)
        setError("Erreur lors de l'upload")
      }
    }

    if (uploadedUrls.length > 0) {
      onChange([...value, ...uploadedUrls])
    }

    setUploading(false)
    e.target.value = ''
  }

  function removeAt(i: number) {
    onChange(value.filter((_, idx) => idx !== i))
  }

  return (
    <div className="space-y-2">
      {value.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {value.map((url, i) => (
            <div key={url} className="relative group">
              <img
                src={url}
                alt={`Preuve ${i + 1}`}
                className="h-20 w-20 rounded-lg border border-cream-300 object-cover"
              />
              <a
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="absolute top-1 right-1 rounded-full bg-white/90 p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                aria-label="Voir en grand"
              >
                <Eye className="h-3 w-3 text-ink-700" />
              </a>
              <button
                type="button"
                onClick={() => removeAt(i)}
                className="absolute -top-1.5 -right-1.5 rounded-full bg-danger-600 text-white p-1 shadow-sm hover:bg-danger-700"
                aria-label="Retirer"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      {remaining > 0 && (
        <label className="inline-flex h-20 w-20 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-lg border-2 border-dashed border-cream-300 bg-cream-50 text-ink-400 hover:border-berry-300 hover:text-berry-600 transition-colors">
          {uploading ? (
            <Loader2 className="h-5 w-5 animate-spin" />
          ) : (
            <ImagePlus className="h-5 w-5" />
          )}
          <span className="text-[10px] font-medium">
            {uploading ? 'Envoi...' : `${remaining} restantes`}
          </span>
          <input
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={handleFiles}
            disabled={uploading}
          />
        </label>
      )}

      {error && <Alert variant="danger">{error}</Alert>}
      <p className="text-xs text-ink-400">
        Jusqu&apos;à {max} images · 5 Mo max par image
      </p>
    </div>
  )
}