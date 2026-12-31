import { describe, it, expect } from 'vitest'
import {
  basicEmailTemplate,
  orderConfirmationTemplate,
  newOrderForSellerTemplate,
  sellerApprovedTemplate,
  refundStatusTemplate,
  payoutPaidTemplate,
} from '@/lib/email/templates'

describe('basicEmailTemplate', () => {
  it('renders title, body, and CTA', () => {
    const html = basicEmailTemplate({
      title: 'Test title',
      body: 'Test body',
      cta: { label: 'Click me', url: '/test' },
    })
    expect(html).toContain('Test title')
    expect(html).toContain('Test body')
    expect(html).toContain('Click me')
    expect(html).toContain('/test')
  })

  it('escapes HTML special characters in title and body', () => {
    const html = basicEmailTemplate({
      title: 'Test <script>alert(1)</script>',
      body: 'Body with & ampersand and "quotes"',
    })
    expect(html).not.toContain('<script>alert(1)</script>')
    expect(html).toContain('&lt;script&gt;')
    expect(html).toContain('&amp;')
    expect(html).toContain('&quot;')
  })

  it('includes the brand logo', () => {
    const html = basicEmailTemplate({ title: 'Test', body: 'Body' })
    expect(html).toContain("K'Dolcia")
    expect(html).toContain('D4A574') // honey color
  })
})

describe('orderConfirmationTemplate', () => {
  it('includes order details', () => {
    const { subject, html } = orderConfirmationTemplate({
      orderNumber: 'KD-2026-000001',
      orderId: 'order-id-123',
      items: [
        {
          product_name: 'Cookie géant',
          quantity: 2,
          unit_price: 2500,
          line_total: 5000,
        },
      ],
      subtotal: 5000,
      deliveryFee: 1000,
      total: 6000,
      storeName: 'Fatou Bakery',
      deliveryMode: 'seller_delivery',
    })

    expect(subject).toContain('KD-2026-000001')
    expect(html).toContain('KD-2026-000001')
    expect(html).toContain('Cookie géant')
    expect(html).toContain('Fatou Bakery')
    expect(html).toContain('6 000 F')
  })
})

describe('newOrderForSellerTemplate', () => {
  it('includes order number and item count', () => {
    const { subject, html } = newOrderForSellerTemplate({
      orderNumber: 'KD-2026-000002',
      orderId: 'order-id-456',
      itemCount: 3,
      total: 15000,
    })

    expect(subject).toContain('KD-2026-000002')
    expect(html).toContain('3 articles')
    expect(html).toContain('15 000 F')
  })
})

describe('sellerApprovedTemplate', () => {
  it('includes business name', () => {
    const { subject, html } = sellerApprovedTemplate({
      businessName: 'Les Délices de Fatou',
    })

    expect(subject).toContain('approuvé')
    expect(html).toContain('Les Délices de Fatou')
  })
})

describe('refundStatusTemplate', () => {
  it('renders approved refund', () => {
    const { subject, html } = refundStatusTemplate({
      orderNumber: 'KD-2026-000003',
      orderId: 'order-id-789',
      status: 'approved',
      amount: 5000,
    })

    expect(subject).toContain('approuvé')
    expect(html).toContain('5 000 FCFA')
  })

  it('renders rejected refund with reason', () => {
    const { subject, html } = refundStatusTemplate({
      orderNumber: 'KD-2026-000004',
      orderId: 'order-id-790',
      status: 'rejected',
      amount: 0,
      reason: 'Produit conforme aux photos',
    })

    expect(subject).toContain('refusé')
    expect(html).toContain('Produit conforme aux photos')
  })

  it('renders completed refund', () => {
    const { subject, html } = refundStatusTemplate({
      orderNumber: 'KD-2026-000005',
      orderId: 'order-id-791',
      status: 'completed',
      amount: 8000,
    })

    expect(subject).toContain('effectué')
    expect(html).toContain('8 000 FCFA')
  })
})

describe('payoutPaidTemplate', () => {
  it('includes amount', () => {
    const { subject, html } = payoutPaidTemplate({ amount: 25000 })
    expect(subject).toContain('effectué')
    expect(html).toContain('25 000 FCFA')
  })
})