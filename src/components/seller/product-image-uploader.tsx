'use client'

import { useState } from 'react'
import { X, Upload, Loader2 } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { Alert } from '@/components/ui/alert'

interface ProductImageUploaderProps {
  value: string[]
  onChange: (urls: string[]) => void
  maxImages?: number
}

export function ProductImageUploader({
  value,
  onChange,
  maxImages = 5,
}: ProductImageUploaderProps) {
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleFiles(files: FileList | null) {
    if (!files || files.length === 0) return

    setError(null)
    setUploading(true)

    try {
      const supabase = createClient()
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!user) throw new Error('Session expirée, reconnectez-vous')

      const remaining = maxImages - value.length
      const filesToUpload = Array.from(files).slice(0, remaining)
      const newUrls: string[] = []

      for (const file of filesToUpload) {
        if (!file.type.startsWith('image/')) {
          throw new Error(`"${file.name}" n'est pas une image`)
        }
        if (file.size > 5 * 1024 * 1024) {
          throw new Error(`"${file.name}" dépasse 5 Mo`)
        }

        const ext = file.name.split('.').pop()?.toLowerCase() ?? 'jpg'
        const filename = `${crypto.randomUUID()}.${ext}`
        const path = `${user.id}/${filename}`

        const { error: uploadError } = await supabase.storage
          .from('product-images')
          .upload(path, file, { cacheControl: '3600', upsert: false })

        if (uploadError) throw uploadError

        const {
          data: { publicUrl },
        } = supabase.storage.from('product-images').getPublicUrl(path)

        newUrls.push(publicUrl)
      }

      onChange([...value, ...newUrls])
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur lors de l'upload")
    } finally {
      setUploading(false)
    }
  }

  function removeImage(url: string) {
    onChange(value.filter((u) => u !== url))
  }

  return (
    <div className="space-y-3">
      {error && <Alert variant="danger">{error}</Alert>}

      <div className="grid grid-cols-3 gap-3">
        {value.map((url, index) => (
          <div
            key={url}
            className="relative aspect-square rounded-lg overflow-hidden bg-cream-100"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={url}
              alt={`Image ${index + 1}`}
              className="w-full h-full object-cover"
            />
            <button
              type="button"
              onClick={() => removeImage(url)}
              className="absolute top-1 right-1 h-6 w-6 rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-black/80"
              aria-label="Supprimer l'image"
            >
              <X className="h-3 w-3" />
            </button>
            {index === 0 && (
              <span className="absolute bottom-1 left-1 text-[10px] bg-chocolate-600 text-white px-1.5 py-0.5 rounded">
                Principale
              </span>
            )}
          </div>
        ))}

        {value.length < maxImages && (
          <label className="aspect-square rounded-lg border-2 border-dashed border-chocolate-200 flex flex-col items-center justify-center gap-1 cursor-pointer hover:bg-chocolate-50 transition-colors">
            {uploading ? (
              <Loader2 className="h-5 w-5 text-chocolate-500 animate-spin" />
            ) : (
              <>
                <Upload className="h-5 w-5 text-chocolate-500" />
                <span className="text-xs text-chocolate-600 text-center px-2">
                  Ajouter
                </span>
              </>
            )}
            <input
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => handleFiles(e.target.files)}
              disabled={uploading}
            />
          </label>
        )}
      </div>

      <p className="text-xs text-gray-500">
        {value.length}/{maxImages} image(s). Max 5 Mo par image. La première est
        utilisée comme photo principale.
      </p>
    </div>
  )
}