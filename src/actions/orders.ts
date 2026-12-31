// src/actions/orders.ts

'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { notifyAndEmail } from '@/lib/email/notify'
import {
  orderConfirmationTemplate,
  newOrderForSellerTemplate,
} from '@/lib/email/templates'
import { validatePromoCodeAction } from '@/actions/promotions'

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
  if (sellerSpecific) {
    return { rate: sellerSpecific.rate, isPromo: sellerSpecific.is_promotional }
  }

  const global = active.find((s: any) => s.seller_id === null)
  if (global) return { rate: global.rate, isPromo: global.is_promotional }

  const { data: ps } = await supabase
    .from('platform_settings')
    .select('value')
    .eq('key', 'default_commission_rate')
    .maybeSingle()

  if (ps?.value && typeof ps.value === 'object') {
    const r = (ps.value as { rate?: unknown }).rate
    if (typeof r === 'number') return { rate: r, isPromo: false }
  }

  return { rate: 10, isPromo: false }
}

export type PaymentMethod = 'cash_on_delivery' | 'online_transfer'

interface CreateOrderInput {
  deliveryMode: 'seller_delivery' | 'click_and_collect'
  addressId?: string
  deliveryZoneId?: string
  paymentMethod: PaymentMethod
  clientNotes?: string
  promotionCode?: string
}

export async function createOrderAction(
  input: CreateOrderInput
): Promise<OrderState> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'Non authentifié' }

  const { data: cart } = await supabase
    .from('carts')
    .select(
      `
      id, store_id,
      stores (
        id, seller_id, name, slug,
        is_active, is_open, moderation_status,
        accepts_pickup, accepts_delivery,
        accepts_cash_on_delivery, accepts_online_payment,
        mobile_money_number
      )
    `
    )
    .eq('user_id', user.id)
    .maybeSingle()

  if (!cart || !cart.stores) return { error: 'Panier introuvable' }
  const store: any = cart.stores

  // Règle #1 : propriétaire
  const { data: sellerProfile } = await supabase
    .from('seller_profiles')
    .select('id')
    .eq('user_id', user.id)
    .maybeSingle()

  if (sellerProfile && sellerProfile.id === store.seller_id) {
    return {
      error: 'Vous ne pouvez pas passer commande dans votre propre boutique.',
    }
  }

  // Règles #2/#3 : boutique visible + approuvée
  if (!store.is_active) {
    return { error: "Cette boutique n'est pas disponible pour le moment." }
  }
  if (store.moderation_status !== 'approved') {
    return { error: "Cette boutique n'est pas encore disponible à la commande." }
  }

  // ✅ Règle #4 : boutique ouverte MAINTENANT (statut réel calculé via store_hours + fermeture manuelle)
  const { data: openInfo, error: openErr } = await supabase.rpc(
    'get_store_open_info',
    { p_store_id: store.id }
  )

  if (openErr) {
    console.error('[orders] get_store_open_info failed:', openErr)
    return { error: 'Erreur de vérification des horaires de la boutique' }
  }

  const info = openInfo as
    | {
        is_open: boolean
        reason?: string
        next_open_at?: string | null
        closed_until?: string | null
      }
    | null

  if (!info?.is_open) {
    const next = info?.next_open_at
      ? new Date(info.next_open_at).toLocaleString('fr-FR', {
          weekday: 'long',
          hour: '2-digit',
          minute: '2-digit',
        })
      : null

    return {
      error: next
        ? `Cette boutique est actuellement fermée. Elle rouvre ${next}.`
        : "Cette boutique est actuellement fermée et ne prend pas de commandes.",
    }
  }

  // Règles mode / paiement
  if (input.deliveryMode === 'click_and_collect' && !store.accepts_pickup) {
    return { error: "Le retrait en boutique n'est pas disponible" }
  }
  if (input.deliveryMode === 'seller_delivery' && !store.accepts_delivery) {
    return { error: "La livraison n'est pas disponible pour cette boutique" }
  }
  if (
    input.paymentMethod === 'cash_on_delivery' &&
    !store.accepts_cash_on_delivery
  ) {
    return {
      error:
        "Le paiement à la livraison n'est pas disponible pour cette boutique",
    }
  }
  if (
    input.paymentMethod === 'online_transfer' &&
    !store.accepts_online_payment
  ) {
    return {
      error: "Le paiement mobile n'est pas disponible pour cette boutique",
    }
  }

  // ✅ Sélection enrichie panier
  const { data: cartItems } = await supabase
    .from('cart_items')
    .select(
      `
      id, product_id, quantity, notes, unit_price, selected_options,
      products (
        id, name, base_price, availability, is_active, moderation_status,
        product_images ( url, is_primary, display_order )
      )
    `
    )
    .eq('cart_id', cart.id)

  if (!cartItems || cartItems.length === 0) {
    return { error: 'Panier vide' }
  }

  let subtotal = 0
  const orderItemsToInsert: any[] = []

  for (const item of cartItems) {
    const product: any = item.products
    if (
      !product ||
      !product.is_active ||
      product.moderation_status !== 'approved'
    ) {
      return { error: "Un produit du panier n'est plus disponible" }
    }
    if (
      product.availability === 'unavailable' ||
      product.availability === 'sold_out'
    ) {
      return { error: `"${product.name}" n'est plus disponible` }
    }

    const imgs = product.product_images ?? []
    const primary =
      imgs.find((i: any) => i.is_primary)?.url ??
      [...imgs].sort(
        (a: any, b: any) => a.display_order - b.display_order
      )[0]?.url ??
      null

    const unitPrice = Number(item.unit_price ?? product.base_price)
    const optionsPrice = Math.max(0, unitPrice - Number(product.base_price))
    const lineTotal = unitPrice * item.quantity
    subtotal += lineTotal

    orderItemsToInsert.push({
      product_id: product.id,
      product_name: product.name,
      product_image_url: primary,
      quantity: item.quantity,
      unit_price: unitPrice,
      options_price: optionsPrice,
      selected_options: item.selected_options ?? null,
      line_total: lineTotal,
      notes: item.notes,
    })
  }

  // Frais livraison + zone
  let deliveryFee = 0
  let deliveryAddressSnapshot: any = null
  let deliveryZoneName: string | null = null

  if (input.deliveryMode === 'seller_delivery') {
    if (!input.addressId) return { error: 'Adresse requise pour la livraison' }
    if (!input.deliveryZoneId) return { error: 'Zone de livraison requise' }

    const { data: zone } = await supabase
      .from('delivery_zones')
      .select('id, name, fee, min_order_amount, store_id, is_active')
      .eq('id', input.deliveryZoneId)
      .eq('store_id', cart.store_id)
      .maybeSingle()

    if (!zone || !zone.is_active)
      return { error: 'Zone de livraison invalide' }
    if (zone.min_order_amount && subtotal < zone.min_order_amount) {
      return {
        error: `Montant minimum ${zone.min_order_amount} FCFA pour cette zone`,
      }
    }
    deliveryFee = zone.fee
    deliveryZoneName = zone.name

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
      ...(address.location_enabled &&
      address.latitude != null &&
      address.longitude != null
        ? {
            latitude: address.latitude,
            longitude: address.longitude,
          }
        : {}),
    }
  }

  // Promotion
  let discountAmount = 0
  let finalDeliveryFee = deliveryFee
  let promotionId: string | null = null
  let promotionCode: string | null = null
  let promotionName: string | null = null

  if (input.promotionCode?.trim()) {
    const result = await validatePromoCodeAction({
      code: input.promotionCode.trim(),
      storeId: cart.store_id,
      subtotal,
      deliveryFee,
    })

    if (!result.valid) {
      return {
        error: `Code promo invalide : ${result.reason ?? 'erreur inconnue'}`,
      }
    }

    promotionId = result.promotion_id ?? null
    promotionCode = result.code ?? null
    promotionName = result.name ?? null

    if (result.free_delivery) {
      finalDeliveryFee = 0
      discountAmount = 0
    } else {
      discountAmount = result.discount_amount
    }
  }

  // Commission
  const commission = await getCommissionRate(store.seller_id, supabase)
  const commissionBase = subtotal - discountAmount
  const commissionAmount = Math.round(commissionBase * (commission.rate / 100))
  const sellerNet = commissionBase - commissionAmount

  // Total
  const total = subtotal + finalDeliveryFee - discountAmount

  // Créer la commande
  const { data: order, error: orderErr } = await supabase
    .from('orders')
    .insert({
      client_id: user.id,
      store_id: cart.store_id,
      status: 'pending_confirmation',
      delivery_mode: input.deliveryMode,
      delivery_address: deliveryAddressSnapshot,
      delivery_zone_id: input.deliveryZoneId ?? null,
      delivery_zone_name: deliveryZoneName,
      subtotal,
      delivery_fee: finalDeliveryFee,
      service_fee: 0,
      discount_amount: discountAmount,
      total,
      currency: 'XOF',
      commission_rate: commission.rate,
      commission_amount: commissionAmount,
      seller_net_amount: sellerNet,
      client_notes: input.clientNotes ?? null,
      payment_method: input.paymentMethod,
      payment_status: 'pending',
      promotion_id: promotionId,
      promotion_code: promotionCode,
      promotion_name: promotionName,
    })
    .select('id, order_number')
    .single()

  if (orderErr || !order) {
    console.error('[orders] insert failed:', orderErr)
    return { error: 'Erreur lors de la création de la commande' }
  }

  // Items
  const { error: itemsErr } = await supabase
    .from('order_items')
    .insert(orderItemsToInsert.map((it) => ({ ...it, order_id: order.id })))
  if (itemsErr) {
    await supabase.from('orders').delete().eq('id', order.id)
    return { error: "Erreur lors de l'enregistrement des articles" }
  }

  // Historique
  await supabase.from('order_status_history').insert({
    order_id: order.id,
    to_status: 'pending_confirmation',
    changed_by: user.id,
    notes: 'Commande créée par le client',
  })

  // Commission
  const admin = createAdminClient()
  await admin.from('commissions').insert({
    order_id: order.id,
    seller_id: store.seller_id,
    base_amount: commissionBase,
    commission_type: 'percentage',
    commission_rate: commission.rate,
    commission_amount: commissionAmount,
    is_promotional: commission.isPromo,
  })

  // Paiement
  await supabase.from('payments').insert({
    order_id: order.id,
    amount: total,
    currency: 'XOF',
    method: input.paymentMethod,
    status: 'pending',
  })

  // Tracing promo
  if (promotionId) {
    try {
      await admin.rpc('increment_promotion_uses', {
        p_promo_id: promotionId,
      })
    } catch (err) {
      console.error('[orders] increment promo uses failed:', err)
    }

    await admin.from('promotion_uses').insert({
      promotion_id: promotionId,
      order_id: order.id,
      client_id: user.id,
      amount_discounted: discountAmount || deliveryFee,
    })
  }

  // Notifications
  try {
    const clientEmail = orderConfirmationTemplate({
      orderNumber: order.order_number,
      orderId: order.id,
      items: orderItemsToInsert.map((it) => ({
        product_name: it.product_name,
        quantity: it.quantity,
        unit_price: it.unit_price,
        line_total: it.line_total,
      })),
      subtotal,
      deliveryFee: finalDeliveryFee,
      total,
      storeName: store.name,
      deliveryMode: input.deliveryMode,
    })

    await notifyAndEmail({
      userId: user.id,
      type: 'order_confirmed',
      title: 'Commande confirmée',
      body: `Votre commande ${order.order_number} a bien été enregistrée.`,
      data: {
        href: `/compte/commandes/${order.id}`,
        order_id: order.id,
        order_number: order.order_number,
      },
      email: clientEmail,
    })

    const { data: sellerData } = await admin
      .from('seller_profiles')
      .select('user_id')
      .eq('id', store.seller_id)
      .single()

    if (sellerData?.user_id) {
      const sellerEmail = newOrderForSellerTemplate({
        orderNumber: order.order_number,
        orderId: order.id,
        itemCount: orderItemsToInsert.length,
        total,
      })

      await notifyAndEmail({
        userId: sellerData.user_id,
        type: 'order_created',
        title: 'Nouvelle commande',
        body: `Commande ${order.order_number} · ${total.toLocaleString('fr-FR')} FCFA · ${orderItemsToInsert.length} article${orderItemsToInsert.length > 1 ? 's' : ''}`,
        data: {
          href: `/vendeur/commandes/${order.id}`,
          order_id: order.id,
          order_number: order.order_number,
        },
        email: sellerEmail,
      })
    }
  } catch (err) {
    console.error('[orders] notify failed:', err)
  }

  await supabase.from('carts').delete().eq('id', cart.id)

  revalidatePath('/', 'layout')
  redirect(`/compte/commandes/${order.id}?new=1`)
}

// Wrapper FormData
export async function submitCheckoutAction(
  _prev: OrderState,
  formData: FormData
): Promise<OrderState> {
  const deliveryMode = String(formData.get('deliveryMode') ?? '')
  const addressId = String(formData.get('addressId') ?? '')
  const deliveryZoneId = String(formData.get('deliveryZoneId') ?? '')
  const paymentMethod = String(formData.get('paymentMethod') ?? '')
  const clientNotes = String(formData.get('clientNotes') ?? '')
  const promotionCode = String(formData.get('promotionCode') ?? '')

  if (!deliveryMode || !paymentMethod) {
    return { error: 'Formulaire incomplet' }
  }

  return createOrderAction({
    deliveryMode: deliveryMode as 'seller_delivery' | 'click_and_collect',
    addressId: addressId || undefined,
    deliveryZoneId: deliveryZoneId || undefined,
    paymentMethod: paymentMethod as PaymentMethod,
    clientNotes: clientNotes || undefined,
    promotionCode: promotionCode || undefined,
  })
}