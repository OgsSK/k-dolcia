import type { Metadata } from 'next'
import Link from 'next/link'
import { io } from 'next/cache'
import { Mail, Phone, MessageCircle, Clock, LogIn } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ContactForm } from '@/components/legal/contact-form'
import { getContactInfo, deriveContactLinks } from '@/lib/settings/contact'

export const metadata: Metadata = {
  title: 'Contact',
  description: "Contactez l'équipe K'Dolcia",
}

export const instant = false

export default async function ContactPage() {
  await io()

  const [supabase, contact] = await Promise.all([
    createClient(),
    getContactInfo(),
  ])
  const { data: { user } } = await supabase.auth.getUser()

  const waLinks = deriveContactLinks(contact.whatsapp)
  const phoneLinks = deriveContactLinks(contact.phone)

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 lg:px-8 lg:py-14">
      <div className="mb-10">
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-ink-900 tracking-tight">
          Contactez-nous
        </h1>
        <p className="text-ink-500 mt-3 max-w-2xl">
          Une question, un problème, une suggestion ? Notre équipe vous répond
          sous 48h ouvrées.
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
        {/* Formulaire */}
        <div>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Envoyer un message</CardTitle>
            </CardHeader>
            <CardContent>
              {user ? (
                <ContactForm />
              ) : (
                <div className="space-y-4">
                  <p className="text-sm text-ink-600">
                    Pour envoyer un message via notre formulaire et suivre son
                    traitement, vous devez être connecté.
                  </p>
                  <Link
                    href="/connexion?redirect=/contact"
                    className="inline-flex items-center gap-2 rounded-md bg-berry-600 px-4 py-2 text-sm font-medium text-white hover:bg-berry-700"
                  >
                    <LogIn className="h-4 w-4" />
                    Se connecter
                  </Link>
                  <p className="text-xs text-ink-500">
                    Vous pouvez aussi nous joindre directement via les canaux
                    ci-contre.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Canaux */}
        <div className="space-y-4">
          <Card>
            <CardContent className="p-4 space-y-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-ink-400 mb-1">
                  Email
                </p>
                <a
                  href={`mailto:${contact.email}`}
                  className="text-sm font-medium text-ink-900 hover:text-berry-600 flex items-center gap-2"
                >
                  <Mail className="h-4 w-4 text-berry-600" />
                  {contact.email}
                </a>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-ink-400 mb-1">
                  WhatsApp
                </p>
                <a
                  href={waLinks.whatsapp}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm font-medium text-ink-900 hover:text-berry-600 flex items-center gap-2"
                >
                  <MessageCircle className="h-4 w-4 text-success-600" />
                  {contact.whatsapp}
                </a>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-ink-400 mb-1">
                  Téléphone
                </p>
                <a
                  href={phoneLinks.tel}
                  className="text-sm font-medium text-ink-900 hover:text-berry-600 flex items-center gap-2"
                >
                  <Phone className="h-4 w-4 text-berry-600" />
                  {contact.phone}
                </a>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-ink-400 mb-1">
                  Horaires
                </p>
                <p className="text-sm text-ink-700 flex items-center gap-2">
                  <Clock className="h-4 w-4 text-ink-400" />
                  {contact.hours}
                </p>
                {contact.hours_note && (
                  <p className="text-xs text-ink-500 mt-1 pl-6">
                    {contact.hours_note}
                  </p>
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4 text-sm text-ink-600 space-y-2">
              <p className="font-medium text-ink-900">Avant de nous écrire</p>
              <p>
                Consultez la{' '}
                <Link href="/faq" className="text-berry-600 hover:underline">
                  FAQ
                </Link>{' '}
                ou la{' '}
                <Link
                  href="/faq-vendeur"
                  className="text-berry-600 hover:underline"
                >
                  FAQ vendeur
                </Link>{' '}
                — votre réponse y est peut-être déjà.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}