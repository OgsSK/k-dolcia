// src/components/admin/hero-slide-media-uploader.tsx
'use client'

import { useState } from 'react'
import {
  ImagePlus,
  Film,
  Loader2,
  Trash2,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
  Info,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

const MAX_IMAGE = 5 * 1024 * 1024       // 5 Mo
const MAX_VIDEO = 200 * 1024 * 1024     // 200 Mo (augmenté)

interface Props {
  mediaType: 'image' | 'video'
  mediaUrl: string
  posterUrl: string
  onChange: (patch: {
    media_type?: 'image' | 'video'
    media_url?: string
    poster_url?: string
  }) => void
}

export function HeroSlideMediaUploader({
  mediaType,
  mediaUrl,
  posterUrl,
  onChange,
}: Props) {
  const [uploading, setUploading] = useState(false)
  const [uploadStep, setUploadStep] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [mediaError, setMediaError] = useState(false)

  // -------- Extraction du poster depuis la 1ʳᵉ frame vidéo --------
  async function extractPoster(file: File): Promise<Blob | null> {
    return new Promise((resolve) => {
      const video = document.createElement('video')
      const canvas = document.createElement('canvas')
      const url = URL.createObjectURL(file)
      video.preload = 'metadata'
      video.muted = true
      video.playsInline = true
      video.src = url

      const done = (r: Blob | null) => {
        URL.revokeObjectURL(url)
        resolve(r)
      }

      video.onloadedmetadata = () => {
        video.currentTime = Math.min(1, (video.duration || 2) * 0.1)
      }
      video.onseeked = () => {
        try {
          canvas.width = video.videoWidth || 1920
          canvas.height = video.videoHeight || 1080
          const ctx = canvas.getContext('2d')
          if (!ctx) return done(null)
          ctx.drawImage(video, 0, 0)
          canvas.toBlob((b) => done(b), 'image/jpeg', 0.85)
        } catch {
          done(null)
        }
      }
      video.onerror = () => done(null)
      setTimeout(() => done(null), 20000)
    })
  }

  async function uploadFile(
    bucket: 'site-assets' | 'site-videos',
    file: File | Blob,
    ext: string,
    contentType: string
  ): Promise<string | null> {
    const supabase = createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) {
      setError('Session expirée, reconnectez-vous')
      return null
    }
    const path = `slides/${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 8)}.${ext}`
    console.log('[hero-upload] uploading', {
      bucket,
      path,
      contentType,
      size: file instanceof File ? file.size : file.size,
    })

    const { error: upErr } = await supabase.storage
      .from(bucket)
      .upload(path, file, { contentType, upsert: false })

    if (upErr) {
      console.error('[hero-upload] failed:', upErr)
      const m = (upErr.message || '').toLowerCase()
      if (m.includes('mime')) setError(`Type refusé : ${contentType}`)
      else if (m.includes('size')) setError('Fichier trop lourd')
      else if (m.includes('policy') || m.includes('403'))
        setError('Permission refusée — policies Storage manquantes')
      else setError(`Upload échoué : ${upErr.message}`)
      return null
    }
    const { data: urlData } = supabase.storage
      .from(bucket)
      .getPublicUrl(path)
    console.log('[hero-upload] success:', urlData.publicUrl)
    return urlData.publicUrl
  }

  // -------- Handler unique : photo OU vidéo (auto-détecté) --------
  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setError(null)
    setMediaError(false)

    const isImage = file.type.startsWith('image/')
    const isVideoMime =
      file.type.startsWith('video/') ||
      /\.(mp4|webm|mov|m4v)$/i.test(file.name)

    if (!isImage && !isVideoMime) {
      setError('Photo ou vidéo uniquement (jpg, png, webp, mp4, webm, mov)')
      return
    }

    if (isImage && file.size > MAX_IMAGE) {
      setError('Image trop lourde (5 Mo maximum)')
      return
    }
    if (isVideoMime && file.size > MAX_VIDEO) {
      setError('Vidéo trop lourde (200 Mo maximum)')
      return
    }

    setUploading(true)
    try {
      if (isImage) {
        setUploadStep('Envoi de la photo…')
        const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg'
        const url = await uploadFile('site-assets', file, ext, file.type)
        if (url) {
          onChange({ media_type: 'image', media_url: url, poster_url: '' })
        }
      } else {
        setUploadStep('Envoi de la vidéo (peut prendre 1-2 min)…')
        const ext = file.type === 'video/mp4'
          ? 'mp4'
          : file.type === 'video/webm'
            ? 'webm'
            : /\.mov$/i.test(file.name)
              ? 'mov'
              : 'mp4'
        const videoUrl = await uploadFile('site-videos', file, ext, file.type)
        if (!videoUrl) return

        setUploadStep('Génération du poster…')
        let posterUrl = ''
        try {
          const blob = await extractPoster(file)
          if (blob) {
            const p = await uploadFile('site-assets', blob, 'jpg', 'image/jpeg')
            if (p) posterUrl = p
          }
        } catch (err) {
          console.warn('[hero-video] poster gen failed:', err)
        }

        onChange({
          media_type: 'video',
          media_url: videoUrl,
          poster_url: posterUrl,
        })
      }
    } finally {
      setUploading(false)
      setUploadStep(null)
    }
  }

  function clearMedia() {
    onChange({ media_url: '', poster_url: '' })
    setError(null)
    setMediaError(false)
  }

  // -------- État vide : 1 seul bouton + recommandations vidéo --------
  if (!mediaUrl) {
    return (
      <div className="space-y-3">
        <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-cream-400 bg-white px-3 py-8 text-sm text-ink-600 transition-colors hover:border-berry-300 hover:bg-cream-50">
          {uploading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              {uploadStep ?? 'Envoi…'}
            </>
          ) : (
            <>
              <ImagePlus className="h-4 w-4" />
              <span>Ajouter une photo ou une vidéo</span>
            </>
          )}
          <input
            type="file"
            accept="image/*,video/mp4,video/webm,video/quicktime"
            className="sr-only"
            onChange={handleFile}
            disabled={uploading}
          />
        </label>

        <p className="text-xs text-ink-400">
          Photo : jpg, png, webp jusqu&apos;à 5 Mo · Vidéo : mp4, webm, mov
          jusqu&apos;à 200 Mo
        </p>

        {/* Encadré recommandations qualité */}
        <div className="rounded-lg border border-honey-200 bg-honey-50 p-3 text-xs text-ink-700 space-y-2">
          <p className="flex items-center gap-1.5 font-semibold text-ink-900">
            <Info className="h-3.5 w-3.5 text-honey-700 shrink-0" />
            Recommandations pour une vidéo hero impressionnante
          </p>
          <ul className="space-y-1 pl-5 list-disc">
            <li>
              <strong>1080p</strong> (1920×1080, 16:9) suffit — 4K n&apos;apporte
              rien visuellement et pèse 4× plus lourd
            </li>
            <li>
              <strong>Codec H.264</strong>, débit <strong>5-8 Mbps</strong> —
              universel, lisible partout
            </li>
            <li>
              <strong>Durée &lt; 20s</strong> — boucle courte et mémorable
            </li>
            <li>
              <strong>Pas de son</strong> — le hero joue en mute automatique
            </li>
            <li>
              Poids final visé : <strong>10-25 Mo</strong> pour rester dans le
              quota Supabase
            </li>
          </ul>
          <details className="text-xs">
            <summary className="cursor-pointer font-medium text-ink-800 hover:text-berry-600">
              Commande ffmpeg pour compresser votre vidéo
            </summary>
            <pre className="mt-2 rounded bg-ink-900 text-cream-100 p-2 overflow-x-auto text-[10px]">
{`ffmpeg -i input.mov -c:v libx264 -preset slow -crf 22 \\
  -vf "scale=1920:-2,fps=30" -an -movflags +faststart output.mp4`}
            </pre>
            <p className="mt-1 text-ink-600">
              Un fichier 4K de 200 Mo devient ~15 Mo en 1080p avec une qualité
              visuelle identique.
            </p>
          </details>
        </div>

        {error && (
          <p className="text-xs text-danger-600 flex items-start gap-1">
            <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
            {error}
          </p>
        )}
      </div>
    )
  }

  // -------- État rempli : preview + badge + actions --------
  return (
    <div className="space-y-2">
      <div className="relative w-72 aspect-video rounded-lg border border-cream-300 overflow-hidden bg-cream-100">
        {mediaError ? (
          <div className="flex flex-col items-center justify-center h-full text-ink-400 text-xs p-2 text-center">
            <AlertCircle className="h-5 w-5 mb-1" />
            Média introuvable
            <span className="text-[10px] mt-1 break-all">
              {mediaUrl.slice(0, 40)}...
            </span>
          </div>
        ) : mediaType === 'image' ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={mediaUrl}
            alt=""
            className="w-full h-full object-cover"
            onError={() => setMediaError(true)}
          />
        ) : (
          <video
            key={mediaUrl}
            src={mediaUrl}
            poster={posterUrl || undefined}
            controls
            muted
            playsInline
            preload="metadata"
            className="w-full h-full object-cover bg-black"
            onError={() => setMediaError(true)}
          />
        )}
      </div>

      <div className="flex items-center gap-3 flex-wrap text-xs">
        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full font-medium bg-berry-50 text-berry-700">
          {mediaType === 'image' ? (
            <>
              <ImagePlus className="h-3 w-3" /> Photo
            </>
          ) : (
            <>
              <Film className="h-3 w-3" /> Vidéo
            </>
          )}
        </span>

        <label className="cursor-pointer inline-flex items-center gap-1 text-ink-600 hover:text-berry-600">
          <RefreshCw className="h-3 w-3" />
          Remplacer
          <input
            type="file"
            accept="image/*,video/mp4,video/webm,video/quicktime"
            className="sr-only"
            onChange={handleFile}
            disabled={uploading}
          />
        </label>

        <button
          type="button"
          onClick={clearMedia}
          className="text-danger-600 hover:underline inline-flex items-center gap-1"
        >
          <Trash2 className="h-3 w-3" /> Retirer
        </button>

        {mediaType === 'video' &&
          (posterUrl ? (
            <span className="text-success-700 inline-flex items-center gap-1">
              <CheckCircle2 className="h-3 w-3" /> Poster auto (mobile)
            </span>
          ) : (
            <span className="text-warning-600 inline-flex items-center gap-1">
              <AlertCircle className="h-3 w-3" /> Pas de poster (mobile)
            </span>
          ))}
      </div>

      {uploading && (
        <p className="text-xs text-ink-500 flex items-center gap-1">
          <Loader2 className="h-3 w-3 animate-spin" />
          {uploadStep ?? 'Envoi…'}
        </p>
      )}
      {error && (
        <p className="text-xs text-danger-600 flex items-start gap-1">
          <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
          {error}
        </p>
      )}
    </div>
  )
}