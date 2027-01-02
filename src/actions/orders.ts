// src/actions/orders.ts

'use server'

import { computeCommission, getCommissionRate } from '@/lib/commission/rate'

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
import { computeStoreStatus } from '@/lib/stores/hours'
import {
  getActiveAutoPromos,
  computeEffectivePrice,
} from '@/lib/promotions/auto'

export type OrderState = { error: string } | null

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
        business_hours, status_note,
        accepts_pickup, accepts_delivery,
        accepts_cash_on_delivery, accepts_online_payment,
        mobile_money_number, commission_exempt, commission_rate, commission_suspended_at
      )
    `
    )
    .eq('user_id', user.id)
    .maybeSingle()

  if (!cart) return { error: 'Panier introuvable' }
  if (!cart.stores || (cart.stores as any).commission_suspended_at) {
    return { error: "Cette boutique n'est pas disponible pour le moment." }
  }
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

  // ✅ Règle #4 : boutique ouverte MAINTENANT (logique unifiée)
  const storeStatus = computeStoreStatus({
    is_open: store.is_open,
    business_hours: store.business_hours,
    status_note: store.status_note,
  })

  if (!storeStatus.isOpen) {
    return {
      error: `Cette boutique est actuellement fermée. ${storeStatus.detail}`,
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

    // unit_price stocké = prix catalogue avec options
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

  // 🔥 Promos auto — calculées pour comparaison (no cumul avec code)
  const autoPromos = await getActiveAutoPromos(cart.store_id)
  let autoDiscountTotal = 0
  const autoPromoSummary = new Map<
    string,
    { name: string; label: string; totalDiscount: number }
  >()

  for (const item of cartItems) {
    const product: any = item.products
    if (!product) continue
    // ✅ Promo appliquée sur le prix catalogue avec options
    const unitPrice = Number(item.unit_price ?? product.base_price)
    const effective = computeEffectivePrice(product.id, unitPrice, autoPromos)
    if (effective.discount > 0 && effective.applied_promo) {
      const d = effective.discount * item.quantity
      autoDiscountTotal += d
      const existing = autoPromoSummary.get(effective.applied_promo.id)
      if (existing) existing.totalDiscount += d
      else
        autoPromoSummary.set(effective.applied_promo.id, {
          name: effective.applied_promo.name,
          label: effective.applied_promo.label,
          totalDiscount: d,
        })
    }
  }

  const autoDiscountLabel =
    autoPromoSummary.size === 0
      ? null
      : autoPromoSummary.size === 1
        ? Array.from(autoPromoSummary.values())[0].label
        : `${autoPromoSummary.size} promos`

  // Promotion (no cumul : code prioritaire, sinon auto)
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
    // no cumul : auto ignorée quand code appliqué
  } else if (autoDiscountTotal > 0) {
    // Aucun code → applique les promos auto
    discountAmount = autoDiscountTotal
    promotionName = autoDiscountLabel
      ? `Promo auto (${autoDiscountLabel})`
      : 'Promo automatique'
    // promotionId / promotionCode restent null
  }

  // Commission
  const commission = await getCommissionRate(
    store.seller_id,
    Boolean(store.commission_exempt),
    store.commission_rate ?? null
  )
  const commissionBase = subtotal - discountAmount
  const { amount: commissionAmount, sellerNet } = computeCommission(
    commissionBase,
    commission.rate
  )

  // Total
  const total = subtotal + finalDeliveryFee - discountAmount

  // Créer la commande
  const admin = createAdminClient()
  const { data: order, error: orderErr } = await admin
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
  const { error: itemsErr } = await admin
    .from('order_items')
    .insert(orderItemsToInsert.map((it) => ({ ...it, order_id: order.id })))
  if (itemsErr) {
    await admin.from('orders').delete().eq('id', order.id)
    return { error: "Erreur lors de l'enregistrement des articles" }
  }

  // Historique
  await admin.from('order_status_history').insert({
    order_id: order.id,
    to_status: 'pending_confirmation',
    changed_by: user.id,
    notes: 'Commande créée par le client',
  })

  // Commission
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
  await admin.from('payments').insert({
    order_id: order.id,
    amount: total,
    currency: 'XOF',
    method: input.paymentMethod,
    status: 'pending',
  })

  // Tracing promo (uniquement si code promo — auto a promotionId=null)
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