// src/components/hero/hero-carousel.tsx
'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import {
  ArrowRight,
  ShieldCheck,
  Truck,
  Store as StoreIcon,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import type { HeroSlide } from '@/lib/hero/types'

interface Props {
  slides: HeroSlide[]
  autoplay: boolean
  transitionMs: number
}

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false)
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    setReduced(mq.matches)
    const h = (e: MediaQueryListEvent) => setReduced(e.matches)
    mq.addEventListener('change', h)
    return () => mq.removeEventListener('change', h)
  }, [])
  return reduced
}

function useIsDesktop() {
  const [isDesktop, setIsDesktop] = useState(false)
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)')
    setIsDesktop(mq.matches)
    const h = (e: MediaQueryListEvent) => setIsDesktop(e.matches)
    mq.addEventListener('change', h)
    return () => mq.removeEventListener('change', h)
  }, [])
  return isDesktop
}

export function HeroCarousel({ slides, autoplay, transitionMs }: Props) {
  const [index, setIndex] = useState(0)
  const [userPaused, setUserPaused] = useState(false)
  const reducedMotion = usePrefersReducedMotion()
  const isDesktop = useIsDesktop()
  const timerRef = useRef<number | undefined>(undefined)

  const total = slides.length
  const current = slides[index]
  const canAutoplay = autoplay && !userPaused && !reducedMotion && total > 1

  // Autoplay
  useEffect(() => {
    if (!canAutoplay) return
    const duration = current.duration_ms
    timerRef.current = window.setTimeout(() => {
      setIndex((i) => (i + 1) % total)
    }, duration)
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current)
    }
  }, [index, canAutoplay, current.duration_ms, total])

  const goPrev = useCallback(
    () => setIndex((i) => (i - 1 + total) % total),
    [total]
  )
  const goNext = useCallback(
    () => setIndex((i) => (i + 1) % total),
    [total]
  )

  // Clavier
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') goPrev()
      if (e.key === 'ArrowRight') goNext()
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [goPrev, goNext])

  // Swipe tactile
  const touchStartX = useRef<number | null>(null)
  const onTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX
  }
  const onTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current == null) return
    const dx = e.changedTouches[0].clientX - touchStartX.current
    if (Math.abs(dx) > 50) {
      if (dx > 0) goPrev()
      else goNext()
    }
    touchStartX.current = null
  }

  // Média à afficher
  const showVideo = current.media_type === 'video' && isDesktop
  const imgSrc =
    current.media_type === 'video' && !isDesktop
      ? current.poster_url ?? current.media_url
      : current.media_url

  return (
    <section
      className="relative w-full overflow-hidden border-b border-cream-300 bg-ink-900"
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      {/* ---------- Média en fond (image ou vidéo) ---------- */}
      {showVideo ? (
        <video
          key={`video-${current.id}`}
          src={current.media_url}
          poster={current.poster_url ?? undefined}
          autoPlay
          muted
          loop
          playsInline
          className="absolute inset-0 w-full h-full object-cover"
          style={{ animation: `heroFadeIn ${transitionMs}ms ease-in-out` }}
        />
      ) : (
        <Image
          key={`img-${current.id}`}
          src={imgSrc}
          alt={current.media_alt ?? ''}
          fill
          priority={index === 0}
          sizes="100vw"
          className="object-cover"
          style={{ animation: `heroFadeIn ${transitionMs}ms ease-in-out` }}
        />
      )}

      {/* ---------- Overlay gradient responsive (lisibilité texte) ----------
          Mobile  : bottom-to-top (bas sombre, haut de l'image net)
          Desktop : left-to-right (gauche sombre pour le texte, droite 100 % nette) */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/40 to-black/10 lg:bg-gradient-to-r lg:from-black/85 lg:via-black/45 lg:to-transparent" />

      {/* ---------- Contenu (texte + CTA + badges + contrôles) ---------- */}
      <div className="relative z-10 flex min-h-[560px] lg:min-h-[640px] xl:min-h-[720px]">
        <div className="mx-auto w-full max-w-7xl px-5 sm:px-6 lg:px-8 flex flex-col justify-end pb-20 lg:pb-14 pt-10">
          <div
            key={`content-${current.id}`}
            style={{ animation: `heroFadeIn ${transitionMs}ms ease-in-out` }}
            className="max-w-2xl"
          >
            {/* Eyebrow */}
            {current.eyebrow && (
              <p className="text-[10px] sm:text-xs font-semibold uppercase tracking-[0.18em] text-white/90 mb-2 sm:mb-3 lg:mb-4">
                {current.eyebrow}
              </p>
            )}

            {/* Titre */}
            <h1 className="font-semibold text-[28px] sm:text-4xl lg:text-5xl xl:text-6xl leading-[1.15] lg:leading-[1.05] text-white tracking-tight whitespace-pre-line drop-shadow-sm">
              {current.title}
            </h1>

            {/* Sous-titre */}
            {current.subtitle && (
              <p className="mt-3 sm:mt-4 lg:mt-6 text-[13px] sm:text-base lg:text-lg text-white/90 leading-relaxed line-clamp-3 sm:line-clamp-none drop-shadow-sm">
                {current.subtitle}
              </p>
            )}

            {/* CTA */}
            <div className="mt-4 sm:mt-6 lg:mt-8 flex flex-col items-start gap-2 sm:flex-row sm:flex-wrap sm:gap-3">
              {current.cta_primary_label && current.cta_primary_href && (
                <Button asChild size="md" className="sm:h-11 sm:px-5">
                  <Link href={current.cta_primary_href}>
                    {current.cta_primary_label}
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
              )}
              {current.cta_secondary_label && current.cta_secondary_href && (
                <Button
                  asChild
                  size="md"
                  variant="outline"
                  className="border-white/40 bg-white/10 text-white hover:bg-white/20 sm:h-11 sm:px-5"
                >
                  <Link href={current.cta_secondary_href}>
                    {current.cta_secondary_label}
                  </Link>
                </Button>
              )}
            </div>
          </div>

          {/* Trust badges + contrôles (bottom) */}
          <div className="mt-6 lg:mt-8 pt-4 lg:pt-6 border-t border-white/20 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-x-4 sm:gap-x-6 gap-y-1.5 text-[10px] sm:text-xs text-white/85">
              <span className="inline-flex items-center gap-1 sm:gap-1.5">
                <ShieldCheck className="h-3 w-3 sm:h-4 sm:w-4" />
                Vendeurs vérifiés
              </span>
              <span className="inline-flex items-center gap-1 sm:gap-1.5">
                <Truck className="h-3 w-3 sm:h-4 sm:w-4" />
                Livraison ou retrait
              </span>
              <span className="inline-flex items-center gap-1 sm:gap-1.5">
                <StoreIcon className="h-3 w-3 sm:h-4 sm:w-4" />
                Paiement à la réception
              </span>
            </div>

            {total > 1 && (
              <CarouselControls
                index={index}
                total={total}
                onPrev={goPrev}
                onNext={goNext}
                canPause={canAutoplay}
                paused={userPaused}
                onTogglePause={() => setUserPaused((v) => !v)}
                onGoTo={setIndex}
              />
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

function CarouselControls({
  index,
  total,
  onPrev,
  onNext,
  canPause,
  paused,
  onTogglePause,
  onGoTo,
}: {
  index: number
  total: number
  onPrev: () => void
  onNext: () => void
  canPause: boolean
  paused: boolean
  onTogglePause: () => void
  onGoTo: (i: number) => void
}) {
  const btnClass = 'text-white/85 hover:text-white transition-colors'

  return (
    <div className="flex items-center gap-2 shrink-0">
      <button
        type="button"
        onClick={onPrev}
        aria-label="Slide précédent"
        className={cn('p-1', btnClass)}
      >
        <ChevronLeft className="h-5 w-5" />
      </button>

      <div className="flex items-center gap-1.5">
        {Array.from({ length: total }).map((_, i) => (
          <button
            key={i}
            type="button"
            onClick={() => onGoTo(i)}
            aria-label={`Aller au slide ${i + 1}`}
            aria-current={i === index ? 'true' : undefined}
            className={cn(
              'h-1.5 rounded-full transition-all',
              i === index ? 'bg-white w-6' : 'bg-white/40 w-1.5'
            )}
          />
        ))}
      </div>

      <button
        type="button"
        onClick={onNext}
        aria-label="Slide suivant"
        className={cn('p-1', btnClass)}
      >
        <ChevronRight className="h-5 w-5" />
      </button>

      {canPause && (
        <button
          type="button"
          onClick={onTogglePause}
          aria-label={paused ? 'Reprendre le défilement' : 'Mettre en pause'}
          className={cn('p-1 ml-1', btnClass)}
        >
          {paused ? (
            <Play className="h-4 w-4" />
          ) : (
            <Pause className="h-4 w-4" />
          )}
        </button>
      )}
    </div>
  )
}