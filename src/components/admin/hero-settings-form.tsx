// src/components/admin/hero-settings-form.tsx
'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2, Save } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Alert } from '@/components/ui/alert'
import { HeroImageUploader } from './hero-image-uploader'
import { updateHeroSettingsAction } from '@/actions/hero-settings'
import type { HeroSettings } from '@/lib/hero/get-hero-settings'

interface Props {
  initial: HeroSettings
}

export function HeroSettingsForm({ initial }: Props) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const [imageUrl, setImageUrl] = useState<string | null>(initial.image_url)
  const [imageAlt, setImageAlt] = useState(initial.image_alt ?? '')
  const [eyebrow, setEyebrow] = useState(initial.eyebrow)
  const [title, setTitle] = useState(initial.title)
  const [subtitle, setSubtitle] = useState(initial.subtitle ?? '')
  const [ctaPrimaryLabel, setCtaPrimaryLabel] = useState(
    initial.cta_primary_label ?? ''
  )
  const [ctaPrimaryHref, setCtaPrimaryHref] = useState(
    initial.cta_primary_href ?? ''
  )
  const [ctaSecondaryLabel, setCtaSecondaryLabel] = useState(
    initial.cta_secondary_label ?? ''
  )
  const [ctaSecondaryHref, setCtaSecondaryHref] = useState(
    initial.cta_secondary_href ?? ''
  )
  const [isActive, setIsActive] = useState(initial.is_active)

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setSuccess(false)

    startTransition(async () => {
      const res = await updateHeroSettingsAction({
        eyebrow,
        title,
        subtitle,
        image_url: imageUrl ?? '',
        image_alt: imageAlt,
        cta_primary_label: ctaPrimaryLabel,
        cta_primary_href: ctaPrimaryHref,
        cta_secondary_label: ctaSecondaryLabel,
        cta_secondary_href: ctaSecondaryHref,
        is_active: isActive,
      })
      if (res && 'error' in res) {
        setError(res.error)
      } else {
        setSuccess(true)
        router.refresh()
      }
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && <Alert variant="danger">{error}</Alert>}
      {success && (
        <Alert variant="success">
          Hero mis à jour. Visible sur la home au prochain chargement.
        </Alert>
      )}

      <HeroImageUploader value={imageUrl} onChange={setImageUrl} />

      <div className="space-y-1.5">
        <Label htmlFor="image_alt">
          Texte alternatif de l&apos;image (accessibilité)
        </Label>
        <Input
          id="image_alt"
          value={imageAlt}
          onChange={(e) => setImageAlt(e.target.value)}
          placeholder="Assortiment de pâtisseries K'Dolcia"
          maxLength={120}
        />
        <p className="text-xs text-ink-400">
          Décrit l&apos;image pour les lecteurs d&apos;écran
        </p>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="eyebrow">
          Surtitre (petit texte au-dessus du titre)
        </Label>
        <Input
          id="eyebrow"
          value={eyebrow}
          onChange={(e) => setEyebrow(e.target.value)}
          placeholder="La marketplace du sucré au Mali"
          maxLength={80}
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="title">Titre principal *</Label>
        <Textarea
          id="title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          rows={2}
          required
          maxLength={120}
          placeholder={'Le sucré,\nlivré près de chez vous.'}
        />
        <p className="text-xs text-ink-400">
          Appuyez sur Entrée pour un saut de ligne forcé
        </p>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="subtitle">Sous-titre</Label>
        <Textarea
          id="subtitle"
          value={subtitle}
          onChange={(e) => setSubtitle(e.target.value)}
          rows={3}
          maxLength={300}
          placeholder="Découvrez les créations des pâtissiers indépendants et professionnels de Bamako..."
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="cta_primary_label">
            CTA principal — libellé
          </Label>
          <Input
            id="cta_primary_label"
            value={ctaPrimaryLabel}
            onChange={(e) => setCtaPrimaryLabel(e.target.value)}
            placeholder="Explorer les catégories"
            maxLength={60}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="cta_primary_href">CTA principal — lien</Label>
          <Input
            id="cta_primary_href"
            value={ctaPrimaryHref}
            onChange={(e) => setCtaPrimaryHref(e.target.value)}
            placeholder="/categories"
            maxLength={200}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="cta_secondary_label">
            CTA secondaire — libellé
          </Label>
          <Input
            id="cta_secondary_label"
            value={ctaSecondaryLabel}
            onChange={(e) => setCtaSecondaryLabel(e.target.value)}
            placeholder="Devenir vendeur"
            maxLength={60}
          />
          <p className="text-xs text-ink-400">
            Le CTA secondaire est remplacé dynamiquement par « Mon espace
            vendeur » pour les vendeurs connectés — laisse vide pour utiliser
            le comportement par défaut
          </p>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="cta_secondary_href">CTA secondaire — lien</Label>
          <Input
            id="cta_secondary_href"
            value={ctaSecondaryHref}
            onChange={(e) => setCtaSecondaryHref(e.target.value)}
            placeholder="/vendeur/inscription"
            maxLength={200}
          />
        </div>
      </div>

      <label className="flex items-center gap-2 cursor-pointer">
        <input
          type="checkbox"
          checked={isActive}
          onChange={(e) => setIsActive(e.target.checked)}
          className="h-4 w-4 rounded border-ink-300 accent-chocolate-600"
        />
        <span className="text-sm text-ink-700">
          Afficher ce hero (décoché = revenir au hero par défaut, sans image)
        </span>
      </label>

      <Button type="submit" disabled={isPending}>
        {isPending ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Enregistrement…
          </>
        ) : (
          <>
            <Save className="h-4 w-4" />
            Enregistrer
          </>
        )}
      </Button>
    </form>
  )
}