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

  // Swipe mobile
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

  // Média à afficher selon le contexte
  const showVideo = current.media_type === 'video' && isDesktop
  const imgSrc =
    current.media_type === 'video' && !isDesktop
      ? current.poster_url ?? current.media_url
      : current.media_url

  return (
    <section className="border-b border-cream-300">
      {/* ============ MOBILE : overlay full-bleed ============ */}
      <div
        className="relative lg:hidden"
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      >
        <Image
          key={`m-${current.id}`}
          src={imgSrc}
          alt={current.media_alt ?? ''}
          fill
          priority={index === 0}
          sizes="100vw"
          className="object-cover"
          style={{ animation: `heroFadeIn ${transitionMs}ms ease-in-out` }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-black/20" />

        <div
          key={`m-content-${current.id}`}
          className="relative z-10 flex min-h-[560px] flex-col justify-end p-5 pb-20"
          style={{ animation: `heroFadeIn ${transitionMs}ms ease-in-out` }}
        >
          {current.eyebrow && (
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/90 mb-2">
              {current.eyebrow}
            </p>
          )}
          <h1 className="font-semibold text-[28px] leading-[1.15] text-white tracking-tight whitespace-pre-line drop-shadow-sm">
            {current.title}
          </h1>
          {current.subtitle && (
            <p className="mt-3 text-[13px] text-white/90 leading-relaxed line-clamp-3 drop-shadow-sm">
              {current.subtitle}
            </p>
          )}

          <div className="mt-4 flex flex-col items-start gap-2">
            {current.cta_primary_label && current.cta_primary_href && (
              <Button asChild size="md">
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
                className="border-white/40 bg-white/10 text-white hover:bg-white/20"
              >
                <Link href={current.cta_secondary_href}>
                  {current.cta_secondary_label}
                </Link>
              </Button>
            )}
          </div>

          <div className="mt-4 pt-3 border-t border-white/20 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[10px] text-white/85">
            <span className="inline-flex items-center gap-1">
              <ShieldCheck className="h-3 w-3" />
              Vendeurs vérifiés
            </span>
            <span className="inline-flex items-center gap-1">
              <Truck className="h-3 w-3" />
              Livraison ou retrait
            </span>
            <span className="inline-flex items-center gap-1">
              <StoreIcon className="h-3 w-3" />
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
              variant="light"
            />
          )}
        </div>
      </div>

      {/* ============ DESKTOP : 2 colonnes ============ */}
      <div
        className="hidden lg:block bg-gradient-to-b from-berry-50 to-cream-50"
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      >
        <div className="mx-auto max-w-7xl px-8 py-12">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div
              key={`d-content-${current.id}`}
              style={{ animation: `heroFadeIn ${transitionMs}ms ease-in-out` }}
            >
              {current.eyebrow && (
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-berry-600 mb-4">
                  {current.eyebrow}
                </p>
              )}
              <h1 className="font-semibold text-5xl lg:text-6xl text-ink-900 leading-[1.05] tracking-tight whitespace-pre-line">
                {current.title}
              </h1>
              {current.subtitle && (
                <p className="mt-6 text-lg text-ink-600 max-w-lg leading-relaxed">
                  {current.subtitle}
                </p>
              )}
              <div className="mt-8 flex flex-wrap gap-3">
                {current.cta_primary_label && current.cta_primary_href && (
                  <Button asChild size="lg">
                    <Link href={current.cta_primary_href}>
                      {current.cta_primary_label}
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </Button>
                )}
                {current.cta_secondary_label && current.cta_secondary_href && (
                  <Button asChild size="lg" variant="outline">
                    <Link href={current.cta_secondary_href}>
                      {current.cta_secondary_label}
                    </Link>
                  </Button>
                )}
              </div>

              {total > 1 && (
                <div className="mt-8">
                  <CarouselControls
                    index={index}
                    total={total}
                    onPrev={goPrev}
                    onNext={goNext}
                    canPause={canAutoplay}
                    paused={userPaused}
                    onTogglePause={() => setUserPaused((v) => !v)}
                    onGoTo={setIndex}
                    variant="dark"
                  />
                </div>
              )}
            </div>

            <div className="relative aspect-[4/5] w-full rounded-2xl overflow-hidden bg-cream-100 shadow-sm">
              {showVideo ? (
                <video
                  key={`d-video-${current.id}`}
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
                  key={`d-img-${current.id}`}
                  src={imgSrc}
                  alt={current.media_alt ?? ''}
                  fill
                  priority={index === 0}
                  sizes="50vw"
                  className="object-cover"
                  style={{ animation: `heroFadeIn ${transitionMs}ms ease-in-out` }}
                />
              )}
            </div>
          </div>

          <div className="mt-8 pt-6 border-t border-cream-300/60 flex flex-wrap items-center gap-x-6 gap-y-3 text-xs text-ink-500">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-success-600" />
              Vendeurs vérifiés
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Truck className="h-4 w-4 text-berry-600" />
              Livraison ou retrait
            </span>
            <span className="inline-flex items-center gap-1.5">
              <StoreIcon className="h-4 w-4 text-honey-600" />
              Paiement à la réception
            </span>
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
  variant,
}: {
  index: number
  total: number
  onPrev: () => void
  onNext: () => void
  canPause: boolean
  paused: boolean
  onTogglePause: () => void
  onGoTo: (i: number) => void
  variant: 'light' | 'dark'
}) {
  const dotActive =
    variant === 'light' ? 'bg-white' : 'bg-berry-600'
  const dotInactive =
    variant === 'light' ? 'bg-white/40' : 'bg-ink-300'
  const btnClass =
    variant === 'light'
      ? 'text-white/85 hover:text-white'
      : 'text-ink-600 hover:text-ink-900'

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={onPrev}
        aria-label="Slide précédent"
        className={cn('p-1 transition-colors', btnClass)}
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
              i === index ? `${dotActive} w-6` : `${dotInactive} w-1.5`
            )}
          />
        ))}
      </div>

      <button
        type="button"
        onClick={onNext}
        aria-label="Slide suivant"
        className={cn('p-1 transition-colors', btnClass)}
      >
        <ChevronRight className="h-5 w-5" />
      </button>

      {canPause && (
        <button
          type="button"
          onClick={onTogglePause}
          aria-label={paused ? 'Reprendre le défilement' : 'Mettre en pause'}
          className={cn('p-1 transition-colors', btnClass)}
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