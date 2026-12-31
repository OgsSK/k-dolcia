'use client'

import { useState } from 'react'
import { ImagePlus, Loader2, Trash2 } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

const MAX = 5 * 1024 * 1024

// Capture du SMS Orange Money (bucket privé, visible par le vendeur et l'admin)
export function CommissionProofUploader() {
  const [path, setPath] = useState<string | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setError(null)
    if (!file.type.startsWith('image/')) return setError('Image uniquement (photo ou capture)')
    if (file.size > MAX) return setError('Image trop lourde (5 Mo maximum)')

    setUploading(true)
    try {
      const supabase = createClient()
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!user) return setError('Session expirée, reconnectez-vous')
      const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg'
      const p = `${user.id}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`
      const { error: upErr } = await supabase.storage
        .from('commission-proofs')
        .upload(p, file, { contentType: file.type, upsert: false })
      if (upErr) return setError("L'envoi de l'image a échoué, réessayez")
      setPath(p)
      setPreview(URL.createObjectURL(file))
    } finally {
      setUploading(false)
    }
  }

  async function remove() {
    if (path) await createClient().storage.from('commission-proofs').remove([path])
    setPath(null)
    setPreview(null)
  }

  return (
    <div className="space-y-1.5">
      <p className="text-sm font-medium text-ink-900">Capture du SMS de paiement (recommandé)</p>
      <input type="hidden" name="proof_path" value={path ?? ''} />
      {preview ? (
        <div className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={preview}
            alt="Capture du paiement"
            className="h-20 w-20 rounded-lg border border-cream-300 object-cover"
            data-testid="commission-proof-preview"
          />
          <button
            type="button"
            onClick={remove}
            className="inline-flex items-center gap-1 text-xs text-danger-600"
            data-testid="commission-proof-remove-button"
          >
            <Trash2 className="h-3.5 w-3.5" /> Retirer
          </button>
        </div>
      ) : (
        <label
          className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-cream-400 bg-white px-3 py-4 text-sm text-ink-600 transition-colors hover:border-berry-300"
          data-testid="commission-proof-upload"
        >
          {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
          {uploading ? 'Envoi…' : 'Ajouter la capture'}
          <input
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={handleFile}
            disabled={uploading}
            data-testid="commission-proof-input"
          />
        </label>
      )}
      {error && <p className="text-xs text-danger-600" data-testid="commission-proof-error">{error}</p>}
    </div>
  )
}
