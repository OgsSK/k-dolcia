// src/components/admin/hero-slides-manager.tsx
'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import {
  ArrowUp,
  ArrowDown,
  Plus,
  Save,
  Trash2,
  Loader2,
  Film,
  Image as ImageIcon,
  Info,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Alert } from '@/components/ui/alert'
import { HeroSlideMediaUploader } from './hero-slide-media-uploader'
import { saveHeroSlidesAction } from '@/actions/hero-slides'

export interface EditableSlide {
  id?: string
  media_type: 'image' | 'video'
  media_url: string
  poster_url: string
  media_alt: string
  eyebrow: string
  title: string
  subtitle: string
  cta_primary_label: string
  cta_primary_href: string
  cta_secondary_label: string
  cta_secondary_href: string
  duration_ms: number
  is_active: boolean
}

interface Props {
  initialSlides: EditableSlide[]
  initialGlobal: {
    autoplay_enabled: boolean
    transition_ms: number
  }
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h5 className="text-xs font-semibold uppercase tracking-wide text-ink-400">
      {children}
    </h5>
  )
}

export function HeroSlidesManager({ initialSlides, initialGlobal }: Props) {
  const router = useRouter()
  const [slides, setSlides] = useState<EditableSlide[]>(initialSlides)
  const [autoplay, setAutoplay] = useState(initialGlobal.autoplay_enabled)
  const [transitionMs, setTransitionMs] = useState(initialGlobal.transition_ms)
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  function updateSlide(idx: number, patch: Partial<EditableSlide>) {
    setSlides((cur) =>
      cur.map((s, i) => (i === idx ? { ...s, ...patch } : s))
    )
  }

  function addSlide() {
    setSlides((cur) => [
      ...cur,
      {
        media_type: 'image',
        media_url: '',
        poster_url: '',
        media_alt: '',
        eyebrow: 'La marketplace du sucré au Mali',
        title: 'Titre du slide',
        subtitle: '',
        cta_primary_label: 'Explorer les catégories',
        cta_primary_href: '/categories',
        cta_secondary_label: 'Devenir vendeur',
        cta_secondary_href: '/vendeur/inscription',
        duration_ms: 6000,
        is_active: true,
      },
    ])
  }

  function removeSlide(idx: number) {
    if (!confirm('Supprimer ce média du carrousel ?')) return
    setSlides((cur) => cur.filter((_, i) => i !== idx))
  }

  function moveSlide(idx: number, dir: -1 | 1) {
    setSlides((cur) => {
      const next = [...cur]
      const j = idx + dir
      if (j < 0 || j >= next.length) return cur
      ;[next[idx], next[j]] = [next[j], next[idx]]
      return next
    })
  }

  function handleSave() {
    setError(null)
    setSuccess(false)
    startTransition(async () => {
      const res = await saveHeroSlidesAction({
        slides,
        autoplay_enabled: autoplay,
        transition_ms: transitionMs,
      })
      if (res && 'error' in res) setError(res.error)
      else {
        setSuccess(true)
        router.refresh()
      }
    })
  }

  const nbPhotos = slides.filter((s) => s.media_type === 'image' && s.is_active).length
  const nbVideos = slides.filter((s) => s.media_type === 'video' && s.is_active).length
  const totalSec = slides
    .filter((s) => s.is_active)
    .reduce((acc, s) => acc + Math.round(s.duration_ms / 1000), 0)

  return (
    <div className="space-y-6">
      {error && <Alert variant="danger">{error}</Alert>}
      {success && (
        <Alert variant="success">
          Enregistré. Visible sur la page d&apos;accueil au prochain
          chargement (F5).
        </Alert>
      )}

      {/* -------- Réglages du carrousel -------- */}
      <div className="rounded-lg border border-cream-300 bg-cream-50 p-4 space-y-4">
        <h3 className="font-medium text-ink-900">Réglages du carrousel</h3>

        <label className="flex items-start gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={autoplay}
            onChange={(e) => setAutoplay(e.target.checked)}
            className="mt-1 h-4 w-4 rounded border-ink-300 accent-chocolate-600"
          />
          <div>
            <span className="text-sm font-medium text-ink-900">
              Défilement automatique
            </span>
            <p className="text-xs text-ink-500 mt-0.5">
              Les médias défilent automatiquement après leur temps d&apos;affichage.
            </p>
          </div>
        </label>

        <div className="space-y-1.5">
          <Label htmlFor="transition_ms" className="text-sm">
            Vitesse de l&apos;animation de fondu
          </Label>
          <div className="flex items-center gap-2">
            <Input
              id="transition_ms"
              type="number"
              min={0.1}
              max={2}
              step={0.1}
              value={transitionMs / 1000}
              onChange={(e) =>
                setTransitionMs(
                  Math.max(100, Math.round(Number(e.target.value) * 1000))
                )
              }
              className="w-24"
            />
            <span className="text-sm text-ink-600">secondes</span>
          </div>
          <p className="text-xs text-ink-500 flex items-start gap-1">
            <Info className="h-3 w-3 shrink-0 mt-0.5" />
            Durée du fondu quand on passe d&apos;un média à l&apos;autre.
          </p>
        </div>
      </div>

      {/* -------- Résumé + Ajouter -------- */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h3 className="font-medium text-ink-900">
            Médias du carrousel ({slides.length})
          </h3>
          <p className="text-xs text-ink-500 mt-0.5">
            {nbPhotos} photo{nbPhotos !== 1 ? 's' : ''} ·{' '}
            {nbVideos} vidéo{nbVideos !== 1 ? 's' : ''} · {totalSec}s de
            défilement total
          </p>
        </div>
        <Button type="button" variant="outline" onClick={addSlide}>
          <Plus className="h-4 w-4" />
          Ajouter un média
        </Button>
      </div>

      {/* -------- Liste des médias -------- */}
      {slides.length === 0 && (
        <div className="rounded-lg border border-dashed border-cream-400 p-8 text-center space-y-3">
          <p className="text-sm text-ink-600">
            Aucun média dans le carrousel
          </p>
          <p className="text-xs text-ink-500">
            Ajoutez une ou plusieurs photos/vidéos — elles défileront sur la
            page d&apos;accueil avec les durées et l&apos;ordre que vous
            choisissez.
          </p>
          <Button type="button" onClick={addSlide}>
            <Plus className="h-4 w-4" />
            Ajouter le premier média
          </Button>
        </div>
      )}

      <div className="space-y-3">
        {slides.map((s, idx) => (
          <div
            key={s.id ?? `new-${idx}`}
            className="rounded-lg border border-cream-300 bg-white p-4 space-y-5"
          >
            {/* Header : badge type + titre + actions */}
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-cream-200">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-xs font-mono text-ink-400 shrink-0">
                  #{idx + 1}
                </span>
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium shrink-0 ${
                    s.media_type === 'video'
                      ? 'bg-berry-100 text-berry-700'
                      : 'bg-cream-200 text-ink-700'
                  }`}
                >
                  {s.media_type === 'video' ? (
                    <>
                      <Film className="h-3 w-3" /> Vidéo
                    </>
                  ) : (
                    <>
                      <ImageIcon className="h-3 w-3" /> Photo
                    </>
                  )}
                </span>
                <h4 className="font-medium text-ink-900 truncate">
                  {s.title || 'Sans titre'}
                </h4>
                <span className="text-xs text-ink-400 shrink-0">
                  · {Math.round(s.duration_ms / 1000)}s
                </span>
              </div>
              <div className="flex gap-1 shrink-0">
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  disabled={idx === 0}
                  onClick={() => moveSlide(idx, -1)}
                  title="Monter"
                >
                  <ArrowUp className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  disabled={idx === slides.length - 1}
                  onClick={() => moveSlide(idx, 1)}
                  title="Descendre"
                >
                  <ArrowDown className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  onClick={() => removeSlide(idx)}
                  title="Supprimer"
                >
                  <Trash2 className="h-4 w-4 text-danger-600" />
                </Button>
              </div>
            </div>

            {/* 1 · Média */}
            <div className="space-y-3">
              <SectionTitle>1 · Média (photo ou vidéo)</SectionTitle>
              <HeroSlideMediaUploader
                mediaType={s.media_type}
                mediaUrl={s.media_url}
                posterUrl={s.poster_url}
                onChange={(patch) => updateSlide(idx, patch)}
              />
              <div className="space-y-1.5">
                <Label className="text-sm">Texte alternatif</Label>
                <Input
                  value={s.media_alt}
                  onChange={(e) =>
                    updateSlide(idx, { media_alt: e.target.value })
                  }
                  placeholder="Assortiment de pâtisseries K'Dolcia"
                  maxLength={120}
                />
              </div>
            </div>

            {/* 2 · Contenu */}
            <div className="space-y-3">
              <SectionTitle>2 · Contenu texte</SectionTitle>
              <div className="space-y-1.5">
                <Label className="text-sm">Surtitre</Label>
                <Input
                  value={s.eyebrow}
                  onChange={(e) => updateSlide(idx, { eyebrow: e.target.value })}
                  placeholder="La marketplace du sucré au Mali"
                  maxLength={80}
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-sm">Titre principal *</Label>
                <Textarea
                  value={s.title}
                  onChange={(e) => updateSlide(idx, { title: e.target.value })}
                  rows={2}
                  required
                  maxLength={120}
                />
                <p className="text-xs text-ink-400">
                  Entrée = saut de ligne forcé
                </p>
              </div>
              <div className="space-y-1.5">
                <Label className="text-sm">Sous-titre</Label>
                <Textarea
                  value={s.subtitle}
                  onChange={(e) =>
                    updateSlide(idx, { subtitle: e.target.value })
                  }
                  rows={2}
                  maxLength={300}
                />
              </div>
            </div>

            {/* 3 · Boutons */}
            <div className="space-y-3">
              <SectionTitle>3 · Boutons d&apos;action</SectionTitle>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label className="text-sm">Bouton principal — texte</Label>
                  <Input
                    value={s.cta_primary_label}
                    onChange={(e) =>
                      updateSlide(idx, { cta_primary_label: e.target.value })
                    }
                    placeholder="Explorer les catégories"
                    maxLength={60}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-sm">Bouton principal — lien</Label>
                  <Input
                    value={s.cta_primary_href}
                    onChange={(e) =>
                      updateSlide(idx, { cta_primary_href: e.target.value })
                    }
                    placeholder="/categories"
                    maxLength={200}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-sm">Bouton secondaire — texte</Label>
                  <Input
                    value={s.cta_secondary_label}
                    onChange={(e) =>
                      updateSlide(idx, { cta_secondary_label: e.target.value })
                    }
                    placeholder="Devenir vendeur"
                    maxLength={60}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-sm">Bouton secondaire — lien</Label>
                  <Input
                    value={s.cta_secondary_href}
                    onChange={(e) =>
                      updateSlide(idx, { cta_secondary_href: e.target.value })
                    }
                    placeholder="/vendeur/inscription"
                    maxLength={200}
                  />
                </div>
              </div>
              <p className="text-xs text-ink-400">
                Laissez vide pour masquer un bouton
              </p>
            </div>

            {/* 4 · Affichage */}
            <div className="space-y-3">
              <SectionTitle>4 · Affichage de ce média</SectionTitle>

              <div className="space-y-1.5">
                <Label className="text-sm">
                  Temps d&apos;affichage
                </Label>
                <div className="flex items-center gap-2">
                  <Input
                    type="number"
                    min={1}
                    max={60}
                    step={1}
                    value={Math.round(s.duration_ms / 1000)}
                    onChange={(e) =>
                      updateSlide(idx, {
                        duration_ms:
                          Math.max(1, Math.min(60, Number(e.target.value))) *
                          1000,
                      })
                    }
                    className="w-24"
                  />
                  <span className="text-sm text-ink-600">secondes</span>
                </div>
                <p className="text-xs text-ink-500 flex items-start gap-1">
                  <Info className="h-3 w-3 shrink-0 mt-0.5" />
                  Ce média reste visible{' '}
                  {Math.round(s.duration_ms / 1000)}s avant de passer au
                  suivant.
                </p>
              </div>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={s.is_active}
                  onChange={(e) =>
                    updateSlide(idx, { is_active: e.target.checked })
                  }
                  className="h-4 w-4 rounded border-ink-300 accent-chocolate-600"
                />
                <span className="text-sm text-ink-700">
                  Actif (affiché sur la page d&apos;accueil)
                </span>
              </label>
            </div>
          </div>
        ))}
      </div>

      {/* -------- Actions finales -------- */}
      <div className="flex items-center gap-3 pt-2 border-t border-cream-300">
        <Button type="button" variant="outline" onClick={addSlide}>
          <Plus className="h-4 w-4" />
          Ajouter un média
        </Button>
        <Button type="button" onClick={handleSave} disabled={pending}>
          {pending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          Enregistrer
        </Button>
      </div>
    </div>
  )
}