import 'server-only'
import { createClient } from '@/lib/supabase/server'

export interface ContactInfo {
  email: string
  whatsapp: string
  phone: string
  hours: string
  hours_note: string
}

export const DEFAULT_CONTACT_INFO: ContactInfo = {
  email: 'contact@exemple.com',
  whatsapp: '+32 465 74 36 61',
  phone: '+223 XX XX XX XX',
  hours: 'Lun–Ven · 9h–18h',
  hours_note: 'Fermé les week-ends et jours fériés',
}

export async function getContactInfo(): Promise<ContactInfo> {
  try {
    const supabase = await createClient()
    const { data } = await supabase
      .from('platform_settings')
      .select('value')
      .eq('key', 'contact_info')
      .maybeSingle()

    if (!data?.value || typeof data.value !== 'object') {
      return DEFAULT_CONTACT_INFO
    }

    return { ...DEFAULT_CONTACT_INFO, ...(data.value as Partial<ContactInfo>) }
  } catch {
    return DEFAULT_CONTACT_INFO
  }
}

/** "+32 465 74 36 61" → { tel: "tel:+32465743661", whatsapp: "https://wa.me/32465743661" } */
export function deriveContactLinks(display: string): {
  tel: string
  whatsapp: string
} {
  const digits = display.replace(/\D/g, '')
  return {
    tel: `tel:+${digits}`,
    whatsapp: `https://wa.me/${digits}`,
  }
}