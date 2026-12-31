// src/lib/stores/matching.ts

export function normalizePlaceName(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
}

export interface DeliveryZoneLike {
  name: string
  city: string | null
  is_active: boolean
}

/**
 * Vrai si au moins une zone active de la boutique correspond au quartier
 * ou à la ville du client. Matching tolérant : casse, accents, sous-chaînes
 * ("Hamdallaye" matche "Hamdallaye ACI 2000", "hamdallaye", etc.).
 */
export function storeDeliversToDistrict(
  zones: DeliveryZoneLike[] | null | undefined,
  userDistrict: string | null,
  userCity: string | null
): boolean {
  if (!userDistrict && !userCity) return false

  const distN = userDistrict ? normalizePlaceName(userDistrict) : ''
  const cityN = userCity ? normalizePlaceName(userCity) : ''

  for (const z of zones ?? []) {
    if (!z.is_active) continue
    const zoneName = normalizePlaceName(z.name)
    const zoneCity = z.city ? normalizePlaceName(z.city) : ''

    // 1) Quartier client ↔ nom de zone
    if (distN) {
      if (
        zoneName === distN ||
        zoneName.includes(distN) ||
        distN.includes(zoneName)
      ) {
        return true
      }
      // Certains vendeurs mettent le quartier dans `city` par erreur
      if (
        zoneCity &&
        (zoneCity === distN ||
          zoneCity.includes(distN) ||
          distN.includes(zoneCity))
      ) {
        return true
      }
    }

    // 2) Fallback : ville client ↔ city de la zone
    if (!distN && cityN && zoneCity && zoneCity === cityN) {
      return true
    }
  }

  return false
}