'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

export type OrderState = { error: string } | null

async function getCommissionRate(
  sellerId: string,
  supabase: any
): Promise<{ rate: number; isPromo: boolean }> {
  const { data: settings } = await supabase
    .from('commission_settings')
    .select('rate, is_promotional, seller_id, starts_at, ends_at')
    .eq('is_active', true)

  const now = new Date()
  const active = (settings ?? []).filter((s: any) => {
    if (s.starts_at && new Date(s.starts_at) > now) return false
    if (s.ends_at && new Date(s.ends_at) < now) return false
    return true
  })

  const sellerSpecific = active.find((s: any) => s.seller_id === sellerId)
  if (sellerSpecific) return { rate: sellerSpecific.rate, isPromo: sellerSpecific.is_promotional }

  const global = active.find((s: any) => s.seller_id === null)
  if (global) return { rate: global.rate, isPromo: global.is_promotional }

  return { rate: 10, isPromo: false }
}

interface CreateOrderInput {
  deliveryMode: 'seller_delivery' | 'click_and_collect'
  addressId?: string
  deliveryZoneId?: string
  paymentMethod: 'cash_on_delivery' | 'orange_money' | 'moov_money'
  clientNotes?: string
}

export async function createOrderAction(input: CreateOrderInput): Promise<OrderState> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'Non authentifié' }

  // 1) Récupérer le panier
  const { data: cart } = await supabase
    .from('carts')
    .select('id, store_id, stores(id, seller_id, name, accepts_pickup, accepts_delivery)')
    .eq('user_id', user.id)
    .maybeSingle()

  if (!cart || !cart.stores) return { error: 'Panier introuvable' }

  const store: any = cart.stores

  // 2) Vérifier le mode de livraison
  if (input.deliveryMode === 'click_and_collect' && !store.accepts_pickup) {
    return { error: 'Le retrait en boutique n\'est pas disponible' }
  }
  if (input.deliveryMode === 'seller_delivery' && !store.accepts_delivery) {
    return { error: 'La livraison n\'est pas disponible pour cette boutique' }
  }

  // 3) Récupérer les items + produits à jour
  const { data: cartItems } = await supabase
    .from('cart_items')
    .select(
      `
      id, product_id, quantity, notes,
      products ( id, name, base_price, availability, is_active, moderation_status,
        product_images ( url, is_primary, display_order )
      )
    `
    )
    .eq('cart_id', cart.id)

  if (!cartItems || cartItems.length === 0) {
    return { error: 'Panier vide' }
  }

  // 4) Valider chaque produit et calculer sous-total
  let subtotal = 0
  const orderItemsToInsert: any[] = []

  for (const item of cartItems) {
    const product: any = item.products
    if (!product || !product.is_active || product.moderation_status !== 'approved') {
      return { error: `Un produit du panier n'est plus disponible` }
    }
    if (product.availability === 'unavailable' || product.availability === 'sold_out') {
      return { error: `"${product.name}" n'est plus disponible` }
    }

    const imgs = product.product_images ?? []
    const primary =
      imgs.find((i: any) => i.is_primary)?.url ??
      [...imgs].sort((a: any, b: any) => a.display_order - b.display_order)[0]?.url ??
      null

    const unitPrice = product.base_price
    const lineTotal = unitPrice * item.quantity
    subtotal += lineTotal

    orderItemsToInsert.push({
      product_id: product.id,
      product_name: product.name,
      product_image_url: primary,
      quantity: item.quantity,
      unit_price: unitPrice,
      options_price: 0,
      line_total: lineTotal,
      notes: item.notes,
    })
  }

  // 5) Frais de livraison
  let deliveryFee = 0
  let deliveryAddressSnapshot: any = null

  if (input.deliveryMode === 'seller_delivery') {
    if (!input.addressId) return { error: 'Adresse requise pour la livraison' }
    if (!input.deliveryZoneId) return { error: 'Zone de livraison requise' }

    const { data: zone } = await supabase
      .from('delivery_zones')
      .select('id, name, fee, min_order_amount, store_id, is_active')
      .eq('id', input.deliveryZoneId)
      .eq('store_id', cart.store_id)
      .maybeSingle()

    if (!zone || !zone.is_active) return { error: 'Zone de livraison invalide' }
    if (zone.min_order_amount && subtotal < zone.min_order_amount) {
      return { error: `Montant minimum ${zone.min_order_amount} FCFA pour cette zone` }
    }
    deliveryFee = zone.fee

    const { data: address } = await supabase
      .from('addresses')
      .select('*')
      .eq('id', input.addressId)
      .eq('user_id', user.id)
      .maybeSingle()

    if (!address) return { error: 'Adresse introuvable' }

    deliveryAddressSnapshot = {
      label: address.label,
      city: address.city,
      district: address.district,
      street: address.street,
      landmark: address.landmark,
      phone: address.phone,
    }
  }

  // 6) Commission
  const commission = await getCommissionRate(store.seller_id, supabase)
  const commissionAmount = Math.round(subtotal * (commission.rate / 100))
  const sellerNet = subtotal - commissionAmount

  // 7) Total
  const total = subtotal + deliveryFee

  // 8) Créer la commande
  const { data: order, error: orderErr } = await supabase
    .from('orders')
    .insert({
      client_id: user.id,
      store_id: cart.store_id,
      status: 'pending_confirmation',
      delivery_mode: input.deliveryMode,
      delivery_address: deliveryAddressSnapshot,
      delivery_zone_id: input.deliveryZoneId ?? null,
      subtotal,
      delivery_fee: deliveryFee,
      service_fee: 0,
      discount_amount: 0,
      total,
      currency: 'XOF',
      commission_rate: commission.rate,
      commission_amount: commissionAmount,
      seller_net_amount: sellerNet,
      client_notes: input.clientNotes ?? null,
    })
    .select('id, order_number')
    .single()

  if (orderErr || !order) return { error: 'Erreur lors de la création de la commande' }

  // 9) Items
  const { error: itemsErr } = await supabase.from('order_items').insert(
    orderItemsToInsert.map((it) => ({ ...it, order_id: order.id }))
  )
  if (itemsErr) {
    await supabase.from('orders').delete().eq('id', order.id)
    return { error: 'Erreur lors de l\'enregistrement des articles' }
  }

  // 10) Historique statut
  await supabase.from('order_status_history').insert({
    order_id: order.id,
    to_status: 'pending_confirmation',
    changed_by: user.id,
    notes: 'Commande créée par le client',
  })

  // 11) Commission (via admin pour éviter que le client puisse forger des commissions)
  const admin = createAdminClient()
  await admin.from('commissions').insert({
    order_id: order.id,
    seller_id: store.seller_id,
    base_amount: subtotal,
    commission_type: 'percentage',
    commission_rate: commission.rate,
    commission_amount: commissionAmount,
    is_promotional: commission.isPromo,
  })

  // 12) Paiement (pending)
  await supabase.from('payments').insert({
    order_id: order.id,
    amount: total,
    currency: 'XOF',
    method: input.paymentMethod,
    status: 'pending',
  })

  // 13) Vider le panier
  await supabase.from('carts').delete().eq('id', cart.id)

  revalidatePath('/', 'layout')
  redirect(`/compte/commandes/${order.id}?new=1`)
}