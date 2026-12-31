import { describe, it, expect } from 'vitest'
import { z } from 'zod'

// ===== Schémas répliqués (source de vérité dans les actions) =====
// Testent que les règles de validation sont cohérentes.

const signUpSchema = z.object({
  firstName: z.string().min(2, 'Prénom trop court').max(50),
  lastName: z.string().min(2, 'Nom trop court').max(50),
  phone: z
    .string()
    .regex(/^\+?[0-9\s]{8,20}$/, 'Numéro de téléphone invalide')
    .transform((v) => v.replace(/\s/g, '')),
  email: z.string().email('Email invalide'),
  password: z.string().min(8, 'Mot de passe de 8 caractères minimum'),
})

describe('signUpSchema', () => {
  it('validates a complete valid signup', () => {
    const result = signUpSchema.safeParse({
      firstName: 'Fatou',
      lastName: 'Traoré',
      phone: '+223 70 12 34 56',
      email: 'fatou@example.com',
      password: 'motdepasse123',
    })
    expect(result.success).toBe(true)
    if (result.success) {
      // Le transform retire les espaces du téléphone
      expect(result.data.phone).toBe('+22370123456')
    }
  })

  it('rejects short names', () => {
    const result = signUpSchema.safeParse({
      firstName: 'A',
      lastName: 'Traoré',
      phone: '+223 70 12 34 56',
      email: 'fatou@example.com',
      password: 'motdepasse123',
    })
    expect(result.success).toBe(false)
  })

  it('rejects invalid phone', () => {
    const result = signUpSchema.safeParse({
      firstName: 'Fatou',
      lastName: 'Traoré',
      phone: 'abc',
      email: 'fatou@example.com',
      password: 'motdepasse123',
    })
    expect(result.success).toBe(false)
  })

  it('rejects invalid email', () => {
    const result = signUpSchema.safeParse({
      firstName: 'Fatou',
      lastName: 'Traoré',
      phone: '+223 70 12 34 56',
      email: 'not-an-email',
      password: 'motdepasse123',
    })
    expect(result.success).toBe(false)
  })

  it('rejects short password', () => {
    const result = signUpSchema.safeParse({
      firstName: 'Fatou',
      lastName: 'Traoré',
      phone: '+223 70 12 34 56',
      email: 'fatou@example.com',
      password: 'short',
    })
    expect(result.success).toBe(false)
  })
})

const refundSchema = z.object({
  order_id: z.string().uuid(),
  category: z.enum([
    'not_delivered',
    'wrong_product',
    'damaged',
    'missing_item',
    'quality_issue',
    'late',
    'other',
  ]),
  reason: z
    .string()
    .min(10, 'Décrivez le problème (10 caractères minimum)')
    .max(1000),
})

describe('refundSchema', () => {
  it('validates a valid refund request', () => {
    const result = refundSchema.safeParse({
      order_id: '550e8400-e29b-41d4-a716-446655440000',
      category: 'damaged',
      reason: 'Le gâteau est arrivé écrasé dans la boîte.',
    })
    expect(result.success).toBe(true)
  })

  it('rejects invalid UUID', () => {
    const result = refundSchema.safeParse({
      order_id: 'not-a-uuid',
      category: 'damaged',
      reason: 'Le gâteau est arrivé écrasé dans la boîte.',
    })
    expect(result.success).toBe(false)
  })

  it('rejects invalid category', () => {
    const result = refundSchema.safeParse({
      order_id: '550e8400-e29b-41d4-a716-446655440000',
      category: 'invalid_category',
      reason: 'Le gâteau est arrivé écrasé dans la boîte.',
    })
    expect(result.success).toBe(false)
  })

  it('rejects short reason', () => {
    const result = refundSchema.safeParse({
      order_id: '550e8400-e29b-41d4-a716-446655440000',
      category: 'damaged',
      reason: 'court',
    })
    expect(result.success).toBe(false)
  })
})

const addressSchema = z.object({
  label: z.string().min(1).max(50),
  city: z.string().min(2).max(100),
  district: z.string().min(2).max(100),
  street: z.string().max(200).optional().or(z.literal('')),
  landmark: z.string().max(200).optional().or(z.literal('')),
  phone: z.string().regex(/^\+?[0-9\s]{8,20}$/),
})

describe('addressSchema', () => {
  it('accepts optional fields as empty strings', () => {
    const result = addressSchema.safeParse({
      label: 'Domicile',
      city: 'Bamako',
      district: 'Hamdallaye',
      street: '',
      landmark: '',
      phone: '+223 70 12 34 56',
    })
    expect(result.success).toBe(true)
  })

  it('accepts optional fields as undefined', () => {
    const result = addressSchema.safeParse({
      label: 'Domicile',
      city: 'Bamako',
      district: 'Hamdallaye',
      phone: '+223 70 12 34 56',
    })
    expect(result.success).toBe(true)
  })
})