// src/actions/geocoding.ts

'use server'

import { z } from 'zod'

// Viewbox Bamako (west,north,east,south)
const BAMAKO_VIEWBOX = '-8.15,12.75,-7.85,12.55'

// ✅ Bounding box Mali (large, couvre tout le pays)
const MALI_BOUNDS = {
  minLat: 10.0,
  maxLat: 25.1,
  minLng: -12.3,
  maxLng: 4.3,
}

export interface GeoResult {
  label: string
  latitude: number
  longitude: number
  placeId: string | null
  street?: string | null
  district?: string | null
  city?: string | null
}

const searchSchema = z.object({
  query: z.string().min(2).max(200),
})

const reverseSchema = z.object({
  latitude: z.number().gte(-90).lte(90),
  longitude: z.number().gte(-180).lte(180),
})

const cache = new Map<string, { at: number; data: GeoResult[] }>()
const CACHE_TTL = 5 * 60 * 1000

const UA = "KDolcia/1.0 (contact@kdolcia.com)"

function isInsideMali(lat: number, lng: number): boolean {
  return (
    lat >= MALI_BOUNDS.minLat &&
    lat <= MALI_BOUNDS.maxLat &&
    lng >= MALI_BOUNDS.minLng &&
    lng <= MALI_BOUNDS.maxLng
  )
}

function pickComponents(addr: any): {
  street: string | null
  district: string | null
  city: string | null
} {
  if (!addr) return { street: null, district: null, city: null }
  return {
    street:
      addr.road ||
      addr.pedestrian ||
      addr.footway ||
      addr.path ||
      null,
    district:
      addr.suburb ||
      addr.neighbourhood ||
      addr.quarter ||
      addr.residential ||
      addr.hamlet ||
      null,
    city:
      addr.city ||
      addr.town ||
      addr.village ||
      addr.municipality ||
      null,
  }
}

async function nominatimSearch(q: string): Promise<GeoResult[]> {
  const params = new URLSearchParams({
    q,
    format: 'json',
    addressdetails: '1',
    limit: '6',
    viewbox: BAMAKO_VIEWBOX,
    bounded: '1',
    countrycodes: 'ml',
    'accept-language': 'fr',
  })

  const res = await fetch(
    `https://nominatim.openstreetmap.org/search?${params.toString()}`,
    {
      headers: { 'User-Agent': UA, Accept: 'application/json' },
      cache: 'no-store',
    }
  )

  if (!res.ok) {
    console.error('[geocoding] nominatim error:', res.status)
    return []
  }
  const json = (await res.json()) as any[]
  return json.map((r) => ({
    label: r.display_name as string,
    latitude: Number(r.lat),
    longitude: Number(r.lon),
    placeId: r.place_id ? String(r.place_id) : null,
    ...pickComponents(r.address),
  }))
}

async function nominatimReverse(
  lat: number,
  lng: number
): Promise<GeoResult | null> {
  const params = new URLSearchParams({
    lat: String(lat),
    lon: String(lng),
    format: 'json',
    zoom: '18',
    'accept-language': 'fr',
  })
  const res = await fetch(
    `https://nominatim.openstreetmap.org/reverse?${params.toString()}`,
    {
      headers: { 'User-Agent': UA, Accept: 'application/json' },
      cache: 'no-store',
    }
  )
  if (!res.ok) return null
  const json = (await res.json()) as any
  if (!json || !json.display_name) return null
  return {
    label: json.display_name as string,
    latitude: lat,
    longitude: lng,
    placeId: json.place_id ? String(json.place_id) : null,
    ...pickComponents(json.address),
  }
}

export async function searchAddressAction(
  input: unknown
): Promise<{ results: GeoResult[] } | { error: string }> {
  const parsed = searchSchema.safeParse(input)
  if (!parsed.success) return { error: 'Requête invalide' }

  const q = parsed.data.query.trim().toLowerCase()
  const cached = cache.get(q)
  if (cached && Date.now() - cached.at < CACHE_TTL) {
    return { results: cached.data }
  }

  try {
    const results = await nominatimSearch(parsed.data.query)
    cache.set(q, { at: Date.now(), data: results })
    return { results }
  } catch (err) {
    console.error('[geocoding] search failed:', err)
    return { error: 'Service indisponible' }
  }
}

export async function reverseGeocodeAction(
  input: unknown
): Promise<{ result: GeoResult } | { error: string }> {
  const parsed = reverseSchema.safeParse(input)
  if (!parsed.success) return { error: 'Coordonnées invalides' }

  // ✅ Refus si la position est hors du Mali
  if (!isInsideMali(parsed.data.latitude, parsed.data.longitude)) {
    return {
      error:
        "Votre position semble être en dehors du Mali. Utilisez la recherche d'adresse pour saisir votre quartier.",
    }
  }

  try {
    const result = await nominatimReverse(
      parsed.data.latitude,
      parsed.data.longitude
    )
    if (!result) return { error: 'Adresse introuvable' }
    return { result }
  } catch (err) {
    console.error('[geocoding] reverse failed:', err)
    return { error: 'Service indisponible' }
  }
}