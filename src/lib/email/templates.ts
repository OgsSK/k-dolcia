import { COMMISSION_PAYMENT } from '@/lib/commission/config'
// src/lib/email/templates.ts

import { buildUrl } from './client'

const BRAND = {
  berry: '#7C1D48',
  honey: '#D4A574',
  cream: '#FDFBF7',
  creamBorder: '#E5D9C3',
  ink: '#1F1A17',
  inkBody: '#514439',
  inkMuted: '#918576',
}

interface TemplateOptions {
  title: string
  body: string
  cta?: { label: string; url: string }
  signature?: string
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function renderText(text: string): string {
  return escapeHtml(text).replace(/\n/g, '<br>')
}

function renderBodyContent(body: string): string {
  const looksLikeHtml = /<\/?[a-z][\s\S]*>/i.test(body)
  if (looksLikeHtml) {
    return body
  }
  return `<p style="margin:0 0 24px 0;font-size:15px;line-height:1.6;color:${BRAND.inkBody};">${renderText(
    body
  )}</p>`
}

export function basicEmailTemplate({
  title,
  body,
  cta,
  signature,
}: TemplateOptions): string {
  const year = new Date().getFullYear()
  const ctaUrl = cta ? buildUrl(cta.url) : null

  return `
<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(title)}</title>
</head>
<body style="margin:0;padding:0;background:${BRAND.cream};font-family:Inter,-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${BRAND.cream};">
    <tr>
      <td align="center" style="padding:32px 16px;">
        <table role="presentation" width="560" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;width:100%;">
          <tr>
            <td align="center" style="padding-bottom:24px;">
              <div style="font-family:Georgia,'Times New Roman',serif;font-size:28px;font-weight:700;color:${BRAND.ink};letter-spacing:-0.03em;">
                K'Dolcia<span style="color:${BRAND.honey};">.</span>
              </div>
            </td>
          </tr>

          <tr>
            <td style="background:#ffffff;border:1px solid ${BRAND.creamBorder};border-radius:16px;padding:32px;">
              <h1 style="margin:0 0 16px 0;font-family:Georgia,'Times New Roman',serif;font-size:22px;font-weight:600;color:${BRAND.ink};letter-spacing:-0.02em;line-height:1.3;">
                ${escapeHtml(title)}
              </h1>

              ${renderBodyContent(body)}

              ${
                cta
                  ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin-top:24px;">
                <tr>
                  <td style="background:${BRAND.berry};border-radius:10px;">
                    <a href="${ctaUrl}" style="display:inline-block;padding:12px 24px;color:#ffffff;text-decoration:none;font-weight:600;font-size:14px;">
                      ${escapeHtml(cta.label)}
                    </a>
                  </td>
                </tr>
              </table>`
                  : ''
              }

              ${
                signature
                  ? `<p style="margin:24px 0 0 0;font-size:14px;color:${BRAND.inkMuted};line-height:1.6;">${renderText(
                      signature
                    )}</p>`
                  : ''
              }
            </td>
          </tr>

          <tr>
            <td align="center" style="padding-top:24px;">
              <p style="margin:0;font-size:12px;color:${BRAND.inkMuted};line-height:1.5;">
                © ${year} K'Dolcia · La marketplace du sucré au Mali
              </p>
              <p style="margin:6px 0 0 0;font-size:12px;color:${BRAND.inkMuted};line-height:1.5;">
                <a href="${buildUrl('/')}" style="color:${BRAND.berry};text-decoration:none;">kdolcia.actoos.com</a>
                ·
                <a href="${buildUrl('/contact')}" style="color:${BRAND.inkMuted};text-decoration:underline;">Contact</a>
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `.trim()
}

// ===== Templates métier =====

interface OrderItem {
  product_name: string
  quantity: number
  unit_price: number
  line_total: number
}

export function orderConfirmationTemplate(data: {
  orderNumber: string
  orderId: string
  items: OrderItem[]
  subtotal: number
  deliveryFee: number
  total: number
  storeName: string
  deliveryMode: 'seller_delivery' | 'click_and_collect'
}): { subject: string; html: string } {
  const itemsHtml = data.items
    .map(
      (it) =>
        `<tr><td style="padding:8px 0;font-size:14px;color:${BRAND.inkBody};">${escapeHtml(
          it.product_name
        )} × ${it.quantity}</td><td align="right" style="padding:8px 0;font-size:14px;color:${BRAND.ink};font-weight:600;">${it.line_total.toLocaleString(
          'fr-FR'
        )} F</td></tr>`
    )
    .join('')

  const deliveryLine =
    data.deliveryFee > 0
      ? `<tr><td style="padding:8px 0;font-size:14px;color:${BRAND.inkBody};">Livraison</td><td align="right" style="padding:8px 0;font-size:14px;color:${BRAND.ink};">${data.deliveryFee.toLocaleString(
          'fr-FR'
        )} F</td></tr>`
      : ''

  const body = `
<p style="margin:0 0 16px 0;font-size:15px;line-height:1.6;color:${BRAND.inkBody};">Votre commande <strong style="color:${BRAND.ink};">${escapeHtml(
    data.orderNumber
  )}</strong> auprès de <strong style="color:${BRAND.ink};">${escapeHtml(
    data.storeName
  )}</strong> a bien été enregistrée.</p>

<div style="background:${BRAND.cream};border-radius:10px;padding:16px;margin:16px 0;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
    ${itemsHtml}
    ${deliveryLine}
    <tr>
      <td style="padding:12px 0 0 0;border-top:1px solid ${BRAND.creamBorder};font-size:15px;font-weight:600;color:${BRAND.ink};">Total</td>
      <td align="right" style="padding:12px 0 0 0;border-top:1px solid ${BRAND.creamBorder};font-size:16px;font-weight:700;color:${BRAND.ink};">${data.total.toLocaleString(
        'fr-FR'
      )} F</td>
    </tr>
  </table>
</div>

<p style="margin:16px 0 0 0;font-size:15px;line-height:1.6;color:${BRAND.inkBody};">Mode de récupération : <strong style="color:${BRAND.ink};">${
    data.deliveryMode === 'click_and_collect' ? 'Retrait en boutique' : 'Livraison'
  }</strong></p>
<p style="margin:8px 0 0 0;font-size:15px;line-height:1.6;color:${BRAND.inkBody};">Vous recevrez une notification dès que le vendeur aura accepté votre commande.</p>
`

  return {
    subject: `Commande ${data.orderNumber} confirmée`,
    html: basicEmailTemplate({
      title: '✅ Commande confirmée',
      body,
      cta: {
        label: 'Voir ma commande',
        url: `/compte/commandes/${data.orderId}`,
      },
      signature: "Merci de votre confiance,\nL'équipe K'Dolcia",
    }),
  }
}

export function newOrderForSellerTemplate(data: {
  orderNumber: string
  orderId: string
  itemCount: number
  total: number
}): { subject: string; html: string } {
  const body = `
<p style="margin:0 0 16px 0;font-size:15px;line-height:1.6;color:${BRAND.inkBody};">Vous avez reçu une nouvelle commande de <strong style="color:${BRAND.ink};">${
    data.itemCount
  } article${data.itemCount > 1 ? 's' : ''}</strong> pour un montant total de <strong style="color:${BRAND.ink};">${data.total.toLocaleString(
    'fr-FR'
  )} F</strong>.</p>

<p style="margin:16px 0 0 0;font-size:15px;line-height:1.6;color:${BRAND.inkBody};">Merci de l'accepter ou de la refuser dans les plus brefs délais depuis votre espace vendeur.</p>
`

  return {
    subject: `Nouvelle commande ${data.orderNumber}`,
    html: basicEmailTemplate({
      title: 'Nouvelle commande',
      body,
      cta: {
        label: 'Voir la commande',
        url: `/vendeur/commandes/${data.orderId}`,
      },
    }),
  }
}

export function sellerApprovedTemplate(data: {
  businessName: string
}): { subject: string; html: string } {
  const body = `
<p style="margin:0 0 16px 0;font-size:15px;line-height:1.6;color:${BRAND.inkBody};">Félicitations ! Votre compte vendeur <strong style="color:${BRAND.ink};">${escapeHtml(
    data.businessName
  )}</strong> a été approuvé par notre équipe.</p>
<p style="margin:16px 0 0 0;font-size:15px;line-height:1.6;color:${BRAND.inkBody};">Vous pouvez dès à présent :</p>
<ul style="margin:8px 0 0 0;padding-left:20px;color:${BRAND.inkBody};line-height:1.8;font-size:15px;">
  <li>Compléter les informations de votre boutique (logo, bannière, horaires)</li>
  <li>Configurer vos zones de livraison</li>
  <li>Ajouter vos premiers produits</li>
</ul>
`

  return {
    subject: 'Votre compte vendeur est approuvé',
    html: basicEmailTemplate({
      title: 'Compte vendeur approuvé',
      body,
      cta: {
        label: 'Accéder à mon espace vendeur',
        url: '/vendeur',
      },
    }),
  }
}

export function sellerRefusedTemplate(data: {
  businessName: string
  reason: string
}): { subject: string; html: string } {
  const body = `
<p style="margin:0 0 16px 0;font-size:15px;line-height:1.6;color:${BRAND.inkBody};">Nous avons bien examiné votre candidature pour <strong style="color:${BRAND.ink};">${escapeHtml(
    data.businessName
  )}</strong>.</p>

<p style="margin:16px 0 0 0;font-size:15px;line-height:1.6;color:${BRAND.inkBody};">Malheureusement, nous ne sommes pas en mesure de donner une suite favorable pour le motif suivant :</p>
<p style="margin:8px 0 0 0;padding:12px 16px;background:${BRAND.cream};border-left:3px solid ${BRAND.berry};border-radius:6px;color:${BRAND.ink};font-style:italic;font-size:14px;">${escapeHtml(
    data.reason
  )}</p>

<p style="margin:16px 0 0 0;font-size:15px;line-height:1.6;color:${BRAND.inkBody};">Vous pouvez nous contacter pour plus d'informations ou soumettre une nouvelle candidature ultérieurement.</p>
`

  return {
    subject: 'Candidature vendeur refusée',
    html: basicEmailTemplate({
      title: 'Candidature non retenue',
      body,
      cta: {
        label: 'Nous contacter',
        url: '/contact',
      },
    }),
  }
}

export function sellerSuspendedTemplate(data: {
  businessName: string
  reason: string
}): { subject: string; html: string } {
  const body = `
<p style="margin:0 0 16px 0;font-size:15px;line-height:1.6;color:${BRAND.inkBody};">Votre boutique <strong style="color:${BRAND.ink};">${escapeHtml(
    data.businessName
  )}</strong> a été suspendue par notre équipe de modération.</p>

<p style="margin:16px 0 0 0;font-size:15px;line-height:1.6;color:${BRAND.inkBody};">Motif invoqué :</p>
<p style="margin:8px 0 0 0;padding:12px 16px;background:${BRAND.cream};border-left:3px solid ${BRAND.berry};border-radius:6px;color:${BRAND.ink};font-style:italic;font-size:14px;">${escapeHtml(
    data.reason
  )}</p>

<p style="margin:16px 0 0 0;font-size:15px;line-height:1.6;color:${BRAND.inkBody};">Pendant cette suspension, votre boutique et vos produits ne sont plus visibles sur la plateforme. Les commandes en cours restent valables et doivent être honorées.</p>

<p style="margin:16px 0 0 0;font-size:15px;line-height:1.6;color:${BRAND.inkBody};">Pour toute demande de réactivation ou information complémentaire, contactez notre équipe via la page Contact.</p>
`

  return {
    subject: `Votre boutique "${data.businessName}" a été suspendue`,
    html: basicEmailTemplate({
      title: 'Boutique suspendue',
      body,
      cta: {
        label: 'Nous contacter',
        url: '/contact',
      },
    }),
  }
}

export function sellerReactivatedTemplate(data: {
  businessName: string
}): { subject: string; html: string } {
  const body = `
<p style="margin:0 0 16px 0;font-size:15px;line-height:1.6;color:${BRAND.inkBody};">Bonne nouvelle ! Votre boutique <strong style="color:${BRAND.ink};">${escapeHtml(
    data.businessName
  )}</strong> est de nouveau active sur K'Dolcia.</p>

<p style="margin:16px 0 0 0;font-size:15px;line-height:1.6;color:${BRAND.inkBody};">Vos produits sont à nouveau visibles par les clients et vous pouvez recevoir de nouvelles commandes.</p>

<p style="margin:16px 0 0 0;font-size:15px;line-height:1.6;color:${BRAND.inkBody};">Merci de votre compréhension et bonne reprise !</p>
`

  return {
    subject: `Votre boutique "${data.businessName}" est réactivée`,
    html: basicEmailTemplate({
      title: '✅ Boutique réactivée',
      body,
      cta: {
        label: 'Accéder à mon espace vendeur',
        url: '/vendeur',
      },
    }),
  }
}

export function clientSuspendedTemplate(data: {
  clientName: string
  reason: string
}): { subject: string; html: string } {
  const body = `
<p style="margin:0 0 16px 0;font-size:15px;line-height:1.6;color:${BRAND.inkBody};">Bonjour ${escapeHtml(
    data.clientName || 'cher client'
  )},</p>

<p style="margin:0 0 16px 0;font-size:15px;line-height:1.6;color:${BRAND.inkBody};">Votre compte K'Dolcia a été <strong>suspendu</strong> par notre équipe de modération.</p>

<p style="margin:16px 0 0 0;font-size:15px;line-height:1.6;color:${BRAND.inkBody};">Motif invoqué :</p>
<p style="margin:8px 0 0 0;padding:12px 16px;background:${BRAND.cream};border-left:3px solid ${BRAND.berry};border-radius:6px;color:${BRAND.ink};font-style:italic;font-size:14px;">${escapeHtml(
    data.reason
  )}</p>

<p style="margin:16px 0 0 0;font-size:15px;line-height:1.6;color:${BRAND.inkBody};">Pendant cette suspension, vous ne pouvez plus passer de nouvelles commandes. Vos commandes en cours restent valables et seront traitées normalement.</p>

<p style="margin:16px 0 0 0;font-size:15px;line-height:1.6;color:${BRAND.inkBody};">Pour toute demande de réactivation ou information complémentaire, contactez notre équipe via la page Contact.</p>
`

  return {
    subject: 'Votre compte K\'Dolcia a été suspendu',
    html: basicEmailTemplate({
      title: 'Compte suspendu',
      body,
      cta: { label: 'Nous contacter', url: '/contact' },
    }),
  }
}

export function clientReactivatedTemplate(data: {
  clientName: string
}): { subject: string; html: string } {
  const body = `
<p style="margin:0 0 16px 0;font-size:15px;line-height:1.6;color:${BRAND.inkBody};">Bonjour ${escapeHtml(
    data.clientName || 'cher client'
  )},</p>

<p style="margin:0 0 16px 0;font-size:15px;line-height:1.6;color:${BRAND.inkBody};">Bonne nouvelle : votre compte K'Dolcia a été <strong>réactivé</strong>. Vous pouvez de nouveau passer commande librement.</p>

<p style="margin:16px 0 0 0;font-size:15px;line-height:1.6;color:${BRAND.inkBody};">Merci de votre compréhension et à bientôt sur K'Dolcia.</p>
`

  return {
    subject: 'Votre compte K\'Dolcia est réactivé',
    html: basicEmailTemplate({
      title: '✅ Compte réactivé',
      body,
      cta: { label: 'Découvrir les boutiques', url: '/boutiques' },
    }),
  }
}

export function refundStatusTemplate(data: {
  orderNumber: string
  orderId: string
  status: 'approved' | 'rejected' | 'completed'
  amount: number
  reason?: string
}): { subject: string; html: string } {
  let title = ''
  let body = ''
  let subject = ''

  if (data.status === 'approved') {
    title = '✅ Remboursement approuvé'
    subject = `Remboursement approuvé — ${data.orderNumber}`
    body = `
<p style="margin:0 0 16px 0;font-size:15px;line-height:1.6;color:${BRAND.inkBody};">Votre demande de remboursement pour la commande <strong style="color:${BRAND.ink};">${escapeHtml(
      data.orderNumber
    )}</strong> a été approuvée.</p>
<p style="margin:16px 0 0 0;font-size:15px;line-height:1.6;color:${BRAND.inkBody};">Montant : <strong style="color:${BRAND.ink};">${data.amount.toLocaleString(
      'fr-FR'
    )} FCFA</strong></p>
<p style="margin:8px 0 0 0;font-size:15px;line-height:1.6;color:${BRAND.inkBody};">Le remboursement sera traité sous peu. Vous recevrez une nouvelle notification dès que le virement sera effectué.</p>
`
  } else if (data.status === 'rejected') {
    title = 'Demande de remboursement refusée'
    subject = `Remboursement refusé — ${data.orderNumber}`
    body = `
<p style="margin:0 0 16px 0;font-size:15px;line-height:1.6;color:${BRAND.inkBody};">Après examen, votre demande de remboursement pour la commande <strong style="color:${BRAND.ink};">${escapeHtml(
      data.orderNumber
    )}</strong> n'a pas pu être acceptée.</p>
${
  data.reason
    ? `<p style="margin:8px 0 0 0;padding:12px 16px;background:${BRAND.cream};border-left:3px solid ${BRAND.berry};border-radius:6px;color:${BRAND.ink};font-style:italic;font-size:14px;">${escapeHtml(
        data.reason
      )}</p>`
    : ''
}
<p style="margin:16px 0 0 0;font-size:15px;line-height:1.6;color:${BRAND.inkBody};">Pour toute question, n'hésitez pas à nous contacter.</p>
`
  } else {
    title = '✅ Remboursement effectué'
    subject = `Remboursement effectué — ${data.orderNumber}`
    body = `
<p style="margin:0 0 16px 0;font-size:15px;line-height:1.6;color:${BRAND.inkBody};">Bonne nouvelle ! Votre remboursement pour la commande <strong style="color:${BRAND.ink};">${escapeHtml(
      data.orderNumber
    )}</strong> a été effectué.</p>
<p style="margin:16px 0 0 0;font-size:15px;line-height:1.6;color:${BRAND.inkBody};">Montant remboursé : <strong style="color:${BRAND.ink};">${data.amount.toLocaleString(
      'fr-FR'
    )} FCFA</strong></p>
<p style="margin:8px 0 0 0;font-size:15px;line-height:1.6;color:${BRAND.inkBody};">Le virement apparaîtra sur votre compte sous 1 à 5 jours ouvrés selon votre moyen de paiement.</p>
`
  }

  return {
    subject,
    html: basicEmailTemplate({
      title,
      body,
      cta: {
        label: 'Voir la commande',
        url: `/compte/commandes/${data.orderId}`,
      },
    }),
  }
}

export function payoutCreatedTemplate(data: {
  amount: number
  method: string
}): { subject: string; html: string } {
  const body = `
<p style="margin:0 0 16px 0;font-size:15px;line-height:1.6;color:${BRAND.inkBody};">Un versement de <strong style="color:${BRAND.ink};">${data.amount.toLocaleString(
    'fr-FR'
  )} FCFA</strong> a été initié à votre profit.</p>
<p style="margin:8px 0 0 0;font-size:15px;line-height:1.6;color:${BRAND.inkBody};">Moyen : <strong style="color:${BRAND.ink};">${escapeHtml(
    data.method
  )}</strong></p>
<p style="margin:8px 0 0 0;font-size:15px;line-height:1.6;color:${BRAND.inkBody};">Vous recevrez une nouvelle notification dès que le versement sera effectué.</p>
`

  return {
    subject: 'Versement initié',
    html: basicEmailTemplate({
      title: 'Versement initié',
      body,
      cta: {
        label: 'Voir mes finances',
        url: '/vendeur/finances',
      },
    }),
  }
}

export function payoutPaidTemplate(data: {
  amount: number
}): { subject: string; html: string } {
  const body = `
<p style="margin:0 0 16px 0;font-size:15px;line-height:1.6;color:${BRAND.inkBody};">Votre versement de <strong style="color:${BRAND.ink};">${data.amount.toLocaleString(
    'fr-FR'
  )} FCFA</strong> a bien été effectué.</p>
<p style="margin:8px 0 0 0;font-size:15px;line-height:1.6;color:${BRAND.inkBody};">Merci pour votre collaboration avec K'Dolcia.</p>
`

  return {
    subject: '✅ Versement effectué',
    html: basicEmailTemplate({
      title: '✅ Versement effectué',
      body,
      cta: {
        label: 'Voir mes finances',
        url: '/vendeur/finances',
      },
    }),
  }
}

export function contactNotificationTemplate(data: {
  ticketNumber: string
  category: string
  subject: string
  description: string
  senderName: string
  senderEmail: string
}): { subject: string; html: string } {
  const body = `
<p style="margin:0 0 16px 0;font-size:15px;line-height:1.6;color:${BRAND.inkBody};">Un nouveau message vient d'être envoyé via le formulaire de contact.</p>

<div style="background:${BRAND.cream};border-radius:10px;padding:16px;margin:16px 0;font-size:14px;color:${BRAND.inkBody};">
  <p style="margin:0 0 8px 0;"><strong>Ticket :</strong> ${escapeHtml(
    data.ticketNumber
  )}</p>
  <p style="margin:0 0 8px 0;"><strong>Catégorie :</strong> ${escapeHtml(
    data.category
  )}</p>
  <p style="margin:0 0 8px 0;"><strong>De :</strong> ${escapeHtml(
    data.senderName
  )} (${escapeHtml(data.senderEmail)})</p>
  <p style="margin:0 0 8px 0;"><strong>Sujet :</strong> ${escapeHtml(
    data.subject
  )}</p>
  <p style="margin:0;"><strong>Message :</strong></p>
  <p style="margin:8px 0 0 0;white-space:pre-line;">${escapeHtml(
    data.description
  )}</p>
</div>
`

  return {
    subject: `[Contact] ${data.subject} (${data.ticketNumber})`,
    html: basicEmailTemplate({
      title: 'Nouveau message de contact',
      body,
    }),
  }
}

// ===== Commande acceptée — instructions de paiement =====

export function orderAwaitingPaymentTemplate(data: {
  orderNumber: string
  orderId: string
  amount: number
  storeName: string
  mobileMoneyNumber: string
  providerLabel?: string
  instructions?: string | null
}): { subject: string; html: string } {
  const provider = data.providerLabel || 'votre opérateur mobile money'

  const body = `
<p style="margin:0 0 16px 0;font-size:15px;line-height:1.6;color:${BRAND.inkBody};">
  Bonne nouvelle : <strong style="color:${BRAND.ink};">${escapeHtml(
    data.storeName
  )}</strong> a accepté votre commande <strong style="color:${BRAND.ink};">${escapeHtml(
    data.orderNumber
  )}</strong>.
</p>

<p style="margin:0 0 16px 0;font-size:15px;line-height:1.6;color:${BRAND.inkBody};">
  Pour finaliser votre commande, effectuez un transfert mobile du montant ci-dessous vers le numéro marchand de la boutique.
</p>

<div style="background:${BRAND.cream};border-radius:10px;padding:16px;margin:16px 0;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
    <tr>
      <td style="padding:8px 0;font-size:14px;color:${BRAND.inkBody};">Montant à transférer</td>
      <td align="right" style="padding:8px 0;font-size:17px;font-weight:700;color:${BRAND.ink};">${data.amount.toLocaleString(
        'fr-FR'
      )} FCFA</td>
    </tr>
    <tr>
      <td style="padding:8px 0;border-top:1px solid ${BRAND.creamBorder};font-size:14px;color:${BRAND.inkBody};">Opérateur</td>
      <td align="right" style="padding:8px 0;border-top:1px solid ${BRAND.creamBorder};font-size:15px;font-weight:600;color:${BRAND.ink};">${escapeHtml(
        provider
      )}</td>
    </tr>
    <tr>
      <td style="padding:8px 0;border-top:1px solid ${BRAND.creamBorder};font-size:14px;color:${BRAND.inkBody};">Numéro marchand</td>
      <td align="right" style="padding:8px 0;border-top:1px solid ${BRAND.creamBorder};font-size:15px;font-weight:600;color:${BRAND.ink};font-family:'Courier New',monospace;">${escapeHtml(
        data.mobileMoneyNumber
      )}</td>
    </tr>
    <tr>
      <td style="padding:8px 0;border-top:1px solid ${BRAND.creamBorder};font-size:14px;color:${BRAND.inkBody};">Motif du transfert <span style="color:${BRAND.inkMuted};font-size:12px;">(à saisir dans l&apos;appli)</span></td>
      <td align="right" style="padding:8px 0;border-top:1px solid ${BRAND.creamBorder};font-size:15px;font-weight:600;color:${BRAND.ink};font-family:'Courier New',monospace;">${escapeHtml(
        data.orderNumber
      )}</td>
    </tr>
  </table>
</div>

<p style="margin:16px 0 0 0;font-size:15px;line-height:1.6;color:${BRAND.inkBody};">
  Après votre transfert, vous recevrez un SMS de confirmation de <strong>${escapeHtml(
    provider
  )}</strong>. Il contient une <strong>référence de transaction</strong> (ex : <span style="font-family:'Courier New',monospace;">MP-XXXXXX.XXXX.XXXXXX</span>).
</p>

<p style="margin:16px 0 0 0;font-size:15px;line-height:1.6;color:${BRAND.inkBody};">
  Cliquez sur le bouton ci-dessous et collez <strong>cette référence</strong> pour que la boutique puisse vérifier et valider votre paiement.
</p>

<div style="background:#FFF7E6;border-left:3px solid ${BRAND.honey};border-radius:6px;padding:12px 16px;margin:16px 0;font-size:13px;color:${BRAND.inkBody};">
  ⚠️ <strong>À ne pas confondre :</strong> le n° <span style="font-family:'Courier New',monospace;">${escapeHtml(
    data.orderNumber
  )}</span> est uniquement le <em>motif</em> du transfert. Ne le collez pas comme référence de transaction — il ne prouve pas votre paiement.
</div>

${
  data.instructions
    ? `<p style="margin:16px 0 0 0;padding:12px 16px;background:${BRAND.cream};border-left:3px solid ${BRAND.berry};border-radius:6px;color:${BRAND.ink};font-size:14px;font-style:italic;">Instructions de la boutique : ${escapeHtml(
        data.instructions
      )}</p>`
    : ''
}
`

  return {
    subject: `Votre commande ${data.orderNumber} attend votre paiement`,
    html: basicEmailTemplate({
      title: 'Commande acceptée — paiement en attente',
      body,
      cta: {
        label: 'Voir ma commande et envoyer la référence',
        url: `/compte/commandes/${data.orderId}`,
      },
    }),
  }
}

// ===== Rappel paiement (H+6) =====

export function paymentReminderTemplate(data: {
  orderNumber: string
  orderId: string
  amount: number
  storeName: string
  mobileMoneyNumber: string
  providerLabel?: string
  instructions?: string | null
}): { subject: string; html: string } {
  const provider = data.providerLabel || 'votre opérateur mobile money'

  const body = `
<p style="margin:0 0 16px 0;font-size:15px;line-height:1.6;color:${BRAND.inkBody};">
  Petit rappel : votre commande <strong style="color:${BRAND.ink};">${escapeHtml(
    data.orderNumber
  )}</strong> chez <strong style="color:${BRAND.ink};">${escapeHtml(
    data.storeName
  )}</strong> attend toujours votre paiement.
</p>

<p style="margin:0 0 16px 0;font-size:15px;line-height:1.6;color:${BRAND.inkBody};">
  Sans paiement sous <strong>24 heures</strong>, la commande sera annulée automatiquement.
</p>

<div style="background:${BRAND.cream};border-radius:10px;padding:16px;margin:16px 0;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
    <tr>
      <td style="padding:8px 0;font-size:14px;color:${BRAND.inkBody};">Montant à transférer</td>
      <td align="right" style="padding:8px 0;font-size:17px;font-weight:700;color:${BRAND.ink};">${data.amount.toLocaleString(
        'fr-FR'
      )} FCFA</td>
    </tr>
    <tr>
      <td style="padding:8px 0;border-top:1px solid ${BRAND.creamBorder};font-size:14px;color:${BRAND.inkBody};">Opérateur</td>
      <td align="right" style="padding:8px 0;border-top:1px solid ${BRAND.creamBorder};font-size:15px;font-weight:600;color:${BRAND.ink};">${escapeHtml(
        provider
      )}</td>
    </tr>
    <tr>
      <td style="padding:8px 0;border-top:1px solid ${BRAND.creamBorder};font-size:14px;color:${BRAND.inkBody};">Numéro marchand</td>
      <td align="right" style="padding:8px 0;border-top:1px solid ${BRAND.creamBorder};font-size:15px;font-weight:600;color:${BRAND.ink};font-family:'Courier New',monospace;">${escapeHtml(
        data.mobileMoneyNumber
      )}</td>
    </tr>
    <tr>
      <td style="padding:8px 0;border-top:1px solid ${BRAND.creamBorder};font-size:14px;color:${BRAND.inkBody};">Motif du transfert <span style="color:${BRAND.inkMuted};font-size:12px;">(à saisir dans l&apos;appli)</span></td>
      <td align="right" style="padding:8px 0;border-top:1px solid ${BRAND.creamBorder};font-size:15px;font-weight:600;color:${BRAND.ink};font-family:'Courier New',monospace;">${escapeHtml(
        data.orderNumber
      )}</td>
    </tr>
  </table>
</div>

<p style="margin:16px 0 0 0;font-size:15px;line-height:1.6;color:${BRAND.inkBody};">
  Après votre transfert, copiez la <strong>référence du SMS</strong> ${escapeHtml(
    provider
  )} (ex : <span style="font-family:'Courier New',monospace;">MP-XXXXXX.XXXX.XXXXXX</span>) et collez-la sur la page de la commande pour que la boutique valide votre paiement.
</p>

<div style="background:#FFF7E6;border-left:3px solid ${BRAND.honey};border-radius:6px;padding:12px 16px;margin:16px 0;font-size:13px;color:${BRAND.inkBody};">
  ⚠️ <strong>À ne pas confondre :</strong> le n° <span style="font-family:'Courier New',monospace;">${escapeHtml(
    data.orderNumber
  )}</span> est uniquement le <em>motif</em> du transfert. Ne le collez pas comme référence de transaction — il ne prouve pas votre paiement.
</div>
`

  return {
    subject: `Rappel : paiement attendu pour ${data.orderNumber}`,
    html: basicEmailTemplate({
      title: 'Paiement toujours en attente',
      body,
      cta: {
        label: 'Régler maintenant',
        url: `/compte/commandes/${data.orderId}`,
      },
    }),
  }
}

// ===== Commande annulée (paiement non reçu) =====

export function orderPaymentExpiredTemplate(data: {
  orderNumber: string
  orderId: string
  amount: number
  storeName: string
}): { subject: string; html: string } {
  const body = `
<p style="margin:0 0 16px 0;font-size:15px;line-height:1.6;color:${BRAND.inkBody};">
  Votre commande <strong style="color:${BRAND.ink};">${escapeHtml(
    data.orderNumber
  )}</strong> chez <strong style="color:${BRAND.ink};">${escapeHtml(
    data.storeName
  )}</strong> a été <strong>annulée automatiquement</strong>.
</p>

<p style="margin:0 0 16px 0;font-size:15px;line-height:1.6;color:${BRAND.inkBody};">
  Le paiement mobile de <strong>${data.amount.toLocaleString(
    'fr-FR'
  )} FCFA</strong> n&apos;a pas été confirmé dans le délai imparti de 24 heures après acceptation par la boutique.
</p>

<p style="margin:0 0 16px 0;font-size:15px;line-height:1.6;color:${BRAND.inkBody};">
  Vous pouvez passer une nouvelle commande à tout moment. Si vous avez effectué un transfert par erreur, contactez notre équipe avec votre référence de transaction (celle du SMS mobile money).
</p>
`

  return {
    subject: `Commande ${data.orderNumber} annulée (paiement non reçu)`,
    html: basicEmailTemplate({
      title: 'Commande annulée',
      body,
      cta: {
        label: 'Voir la commande',
        url: `/compte/commandes/${data.orderId}`,
      },
      signature: "L'équipe K'Dolcia",
    }),
  }
}

// ===== Remboursements =====

export function refundRequestedTemplate(data: {
  orderNumber: string
  orderId: string
  amount: number
  category: string
  reason: string
}): { subject: string; html: string } {
  const body = `
<p style="margin:0 0 16px 0;font-size:15px;line-height:1.6;color:${BRAND.inkBody};">
  Une demande de remboursement a été déposée pour la commande <strong style="color:${BRAND.ink};">${escapeHtml(
    data.orderNumber
  )}</strong>.
</p>

<div style="background:${BRAND.cream};border-radius:10px;padding:16px;margin:16px 0;font-size:14px;color:${BRAND.inkBody};">
  <p style="margin:0 0 8px 0;"><strong>Montant demandé :</strong> ${data.amount.toLocaleString(
    'fr-FR'
  )} FCFA</p>
  <p style="margin:0 0 8px 0;"><strong>Motif :</strong> ${escapeHtml(
    data.category
  )}</p>
  <p style="margin:0 0 8px 0;"><strong>Description :</strong></p>
  <p style="margin:0;white-space:pre-line;">${escapeHtml(data.reason)}</p>
</div>

<p style="margin:16px 0 0 0;font-size:15px;line-height:1.6;color:${BRAND.inkBody};">
  Rendez-vous sur la commande pour examiner la demande, demander plus d'informations ou décider.
</p>
`

  return {
    subject: `Demande de remboursement — ${data.orderNumber}`,
    html: basicEmailTemplate({
      title: 'Nouvelle demande de remboursement',
      body,
      cta: {
        label: 'Voir la demande',
        url: `/vendeur/commandes/${data.orderId}`,
      },
    }),
  }
}

export function refundInfoRequestedTemplate(data: {
  orderNumber: string
  orderId: string
  message: string
}): { subject: string; html: string } {
  const body = `
<p style="margin:0 0 16px 0;font-size:15px;line-height:1.6;color:${BRAND.inkBody};">
  La boutique a besoin d'informations complémentaires concernant votre demande de remboursement sur la commande <strong style="color:${BRAND.ink};">${escapeHtml(
    data.orderNumber
  )}</strong>.
</p>

<div style="background:${BRAND.cream};border-radius:10px;padding:16px;margin:16px 0;font-size:14px;color:${BRAND.inkBody};">
  <p style="margin:0;white-space:pre-line;">${escapeHtml(data.message)}</p>
</div>

<p style="margin:16px 0 0 0;font-size:15px;line-height:1.6;color:${BRAND.inkBody};">
  Répondez depuis la page de la commande pour faire avancer la demande.
</p>
`

  return {
    subject: `Informations demandées — ${data.orderNumber}`,
    html: basicEmailTemplate({
      title: 'La boutique demande des informations',
      body,
      cta: {
        label: 'Répondre',
        url: `/compte/commandes/${data.orderId}`,
      },
    }),
  }
}

export function refundApprovedTemplate(data: {
  orderNumber: string
  orderId: string
  amount: number
  storeName: string
}): { subject: string; html: string } {
  const body = `
<p style="margin:0 0 16px 0;font-size:15px;line-height:1.6;color:${BRAND.inkBody};">
  Bonne nouvelle : votre demande de remboursement pour la commande <strong style="color:${BRAND.ink};">${escapeHtml(
    data.orderNumber
  )}</strong> a été <strong>approuvée</strong> par <strong style="color:${BRAND.ink};">${escapeHtml(
    data.storeName
  )}</strong>.
</p>

<div style="background:${BRAND.cream};border-radius:10px;padding:16px;margin:16px 0;">
  <p style="margin:0;font-size:14px;color:${BRAND.inkBody};">Montant approuvé</p>
  <p style="margin:4px 0 0 0;font-size:22px;font-weight:700;color:${BRAND.ink};">${data.amount.toLocaleString(
    'fr-FR'
  )} FCFA</p>
</div>

<p style="margin:16px 0 0 0;font-size:15px;line-height:1.6;color:${BRAND.inkBody};">
  La boutique va effectuer le transfert vers votre compte mobile money. Vous recevrez une notification dès que ce sera fait, avec la référence de transaction.
</p>
`

  return {
    subject: `Remboursement approuvé — ${data.orderNumber}`,
    html: basicEmailTemplate({
      title: '✅ Remboursement approuvé',
      body,
      cta: {
        label: 'Voir la commande',
        url: `/compte/commandes/${data.orderId}`,
      },
    }),
  }
}

export function refundRejectedTemplate(data: {
  orderNumber: string
  orderId: string
  reason: string
}): { subject: string; html: string } {
  const body = `
<p style="margin:0 0 16px 0;font-size:15px;line-height:1.6;color:${BRAND.inkBody};">
  Votre demande de remboursement pour la commande <strong style="color:${BRAND.ink};">${escapeHtml(
    data.orderNumber
  )}</strong> a été <strong>refusée</strong>.
</p>

<div style="background:${BRAND.cream};border-left:3px solid ${BRAND.berry};border-radius:6px;padding:12px 16px;margin:16px 0;font-size:14px;color:${BRAND.ink};font-style:italic;">
  ${escapeHtml(data.reason)}
</div>

<p style="margin:16px 0 0 0;font-size:15px;line-height:1.6;color:${BRAND.inkBody};">
  Si vous pensez que cette décision est injustifiée, vous pouvez contester depuis la page de la commande. Un administrateur examinera votre demande.
</p>
`

  return {
    subject: `Remboursement refusé — ${data.orderNumber}`,
    html: basicEmailTemplate({
      title: 'Demande de remboursement refusée',
      body,
      cta: {
        label: 'Voir la commande',
        url: `/compte/commandes/${data.orderId}`,
      },
    }),
  }
}

export function refundCompletedTemplate(data: {
  orderNumber: string
  orderId: string
  amount: number
  refundReference: string
}): { subject: string; html: string } {
  const body = `
<p style="margin:0 0 16px 0;font-size:15px;line-height:1.6;color:${BRAND.inkBody};">
  Le remboursement de votre commande <strong style="color:${BRAND.ink};">${escapeHtml(
    data.orderNumber
  )}</strong> a été effectué.
</p>

<div style="background:${BRAND.cream};border-radius:10px;padding:16px;margin:16px 0;">
  <p style="margin:0 0 8px 0;font-size:14px;color:${BRAND.inkBody};">Montant remboursé</p>
  <p style="margin:0 0 8px 0;font-size:22px;font-weight:700;color:${BRAND.ink};">${data.amount.toLocaleString(
    'fr-FR'
  )} FCFA</p>
  <p style="margin:0;padding-top:8px;border-top:1px solid ${BRAND.creamBorder};font-size:13px;color:${BRAND.inkBody};">
    Référence : <span style="font-family:'Courier New',monospace;color:${BRAND.ink};font-weight:600;">${escapeHtml(
      data.refundReference
    )}</span>
  </p>
</div>

<p style="margin:16px 0 0 0;font-size:15px;line-height:1.6;color:${BRAND.inkBody};">
  Le virement peut apparaître sur votre compte sous 1 à 5 jours ouvrés selon votre opérateur. Si vous ne l'avez pas reçu, contactez le support depuis la page de la commande.
</p>
`

  return {
    subject: `Remboursement effectué — ${data.orderNumber}`,
    html: basicEmailTemplate({
      title: '✅ Remboursement effectué',
      body,
      cta: {
        label: 'Voir la commande',
        url: `/compte/commandes/${data.orderId}`,
      },
    }),
  }
}

// ===== Commission à régler (facture envoyée) =====

function commissionEmail(data: {
  businessName: string
  paragraphs: string[]
  amount?: number
  amountLabel?: string
  showPayment?: boolean
}): string {
  const p = (t: string) =>
    `<p style="margin:0 0 16px 0;font-size:15px;line-height:1.6;color:${BRAND.inkBody};">${t}</p>`
  const amountBlock =
    data.amount !== undefined
      ? `<div style="background:${BRAND.cream};border-radius:10px;padding:16px;margin:16px 0;text-align:center;">
  <p style="margin:0;font-size:14px;color:${BRAND.inkBody};">${escapeHtml(data.amountLabel ?? 'Montant à régler')}</p>
  <p style="margin:8px 0 0 0;font-size:28px;font-weight:700;color:${BRAND.ink};">${Math.round(data.amount).toLocaleString('fr-FR')} FCFA</p>
</div>`
      : ''
  const payBlock = data.showPayment
    ? p(
        `<strong>Comment payer :</strong> envoyez le montant par <strong>${COMMISSION_PAYMENT.provider}</strong> au <strong>${COMMISSION_PAYMENT.number}</strong> (${escapeHtml(COMMISSION_PAYMENT.holder)}), puis déclarez votre paiement dans votre espace <strong>Finances</strong> avec la référence reçue par SMS.`
      )
    : ''
  return [
    p(`Bonjour ${escapeHtml(data.businessName)},`),
    ...data.paragraphs.map(p),
    amountBlock,
    payBlock,
  ].join('\n')
}

export function commissionInvoiceTemplate(data: {
  businessName: string
  amount: number
  periodLabel: string
  dueDate: string
}): { subject: string; html: string } {
  return {
    subject: `Votre relevé de commission K'Dolcia — ${data.periodLabel}`,
    html: basicEmailTemplate({
      title: 'Commission du mois',
      body: commissionEmail({
        businessName: data.businessName,
        paragraphs: [
          `Voici le montant de votre commission K'Dolcia (commandes livrées jusqu'à fin ${escapeHtml(data.periodLabel)}, remboursements et paiements déjà déduits).`,
          `Merci de régler <strong>avant le ${escapeHtml(data.dueDate)}</strong> pour que votre boutique reste visible sur K'Dolcia.`,
        ],
        amount: data.amount,
        showPayment: true,
      }),
      cta: { label: 'Régler ma commission', url: '/vendeur/finances' },
    }),
  }
}

export function commissionReminderTemplate(data: {
  businessName: string
  amount: number
  dueDate: string
  suspendDate: string
  overdue: boolean
}): { subject: string; html: string } {
  const paragraphs = data.overdue
    ? [
        `<strong>Votre commission n'a pas encore été réglée</strong> (échéance dépassée le ${escapeHtml(data.dueDate)}).`,
        `Sans paiement, votre boutique sera <strong>masquée de K'Dolcia le ${escapeHtml(data.suspendDate)}</strong> : les clients ne pourront plus la voir ni commander.`,
      ]
    : [
        `Petit rappel : votre commission est à régler <strong>avant le ${escapeHtml(data.dueDate)}</strong>.`,
      ]
  return {
    subject: data.overdue
      ? `Commission en retard — ${Math.round(data.amount).toLocaleString('fr-FR')} FCFA`
      : `Rappel : commission à régler avant le ${data.dueDate}`,
    html: basicEmailTemplate({
      title: data.overdue ? 'Commission en retard' : 'Rappel de paiement',
      body: commissionEmail({
        businessName: data.businessName,
        paragraphs,
        amount: data.amount,
        showPayment: true,
      }),
      cta: { label: 'Régler maintenant', url: '/vendeur/finances' },
    }),
  }
}

export function commissionSuspendedTemplate(data: {
  businessName: string
  amount: number
  manual: boolean
}): { subject: string; html: string } {
  return {
    subject: "Votre boutique est masquée sur K'Dolcia",
    html: basicEmailTemplate({
      title: 'Boutique masquée',
      body: commissionEmail({
        businessName: data.businessName,
        paragraphs: [
          data.manual
            ? "Votre boutique a été masquée par l'équipe K'Dolcia en raison d'une commission impayée."
            : "Votre commission n'ayant pas été réglée dans les délais, votre boutique est maintenant <strong>masquée</strong> : les clients ne la voient plus.",
          "Vous gardez l'accès à votre espace vendeur. Dès que votre paiement est validé, votre boutique réapparaît.",
        ],
        amount: data.amount,
        amountLabel: 'Montant dû',
        showPayment: true,
      }),
      cta: { label: 'Régler ma commission', url: '/vendeur/finances' },
    }),
  }
}

export function commissionRestoredTemplate(data: {
  businessName: string
}): { subject: string; html: string } {
  return {
    subject: "Votre boutique est de nouveau visible sur K'Dolcia",
    html: basicEmailTemplate({
      title: 'Boutique de nouveau visible',
      body: commissionEmail({
        businessName: data.businessName,
        paragraphs: [
          'Merci ! Votre situation est à jour et votre boutique est de nouveau visible par les clients.',
        ],
      }),
      cta: { label: 'Mon espace vendeur', url: '/vendeur' },
    }),
  }
}

// ===== Invitation livreur =====

export function driverInvitationTemplate(data: {
  storeName: string
  driverName?: string | null
  inviteToken: string
  ttlDays: number
}): { subject: string; html: string } {
  const greeting = data.driverName
    ? `Bonjour ${data.driverName},`
    : 'Bonjour,'

  const body = `
<p style="margin:0 0 16px 0;font-size:15px;line-height:1.6;color:${BRAND.inkBody};">${escapeHtml(
    greeting
  )}</p>

<p style="margin:0 0 16px 0;font-size:15px;line-height:1.6;color:${BRAND.inkBody};">
  <strong style="color:${BRAND.ink};">${escapeHtml(
    data.storeName
  )}</strong> vous invite à rejoindre la plateforme K'Dolcia en tant que <strong>livreur</strong>.
</p>

<p style="margin:0 0 16px 0;font-size:15px;line-height:1.6;color:${BRAND.inkBody};">
  Cliquez sur le bouton ci-dessous pour créer votre mot de passe et activer votre compte.
  Le lien est valable <strong>${data.ttlDays} jours</strong>.
</p>

<p style="margin:16px 0 0 0;font-size:13px;line-height:1.6;color:${BRAND.inkMuted};">
  Si vous n'êtes pas à l'origine de cette demande, ignorez simplement cet email.
  Aucun compte ne sera créé sans votre action.
</p>
`

  return {
    subject: `Invitation livreur — ${data.storeName}`,
    html: basicEmailTemplate({
      title: `Invitation livreur — ${data.storeName}`,
      body,
      cta: {
        label: 'Activer mon compte livreur',
        // URL relative → buildUrl() la préfixera avec l'URL du site
        url: `/livreur/activation?token=${data.inviteToken}`,
      },
    }),
  }
}