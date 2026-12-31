// src/app/(protected)/(customer)/compte/page.tsx

import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { io } from 'next/cache'
import {
  User,
  MapPin,
  Heart,
  Shield,
  Package,
  Bell,
  LogOut,
  ArrowRight,
  Truck,
} from 'lucide-react'
import { createClient, getCurrentUser } from '@/lib/supabase/server'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { signOutAction } from '@/actions/auth'

export const metadata: Metadata = { title: 'Mon compte' }
export const instant = false

export default async function AccountPage() {
  await io()

  const supabase = await createClient()
  const user = await getCurrentUser()
  if (!user) redirect('/connexion')

  const { data: profile } = await supabase
    .from('user_profiles')
    .select('*')
    .eq('id', user.id)
    .single()

  if (!profile) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10">
        <p className="text-danger-600">Profil introuvable</p>
      </div>
    )
  }

  const seenAt = profile.orders_seen_at ?? '1970-01-01T00:00:00.000Z'

  const [
    totalOrdersRes,
    unseenOrdersRes,
    notifCountRes,
    favCountRes,
    driverRes,
  ] = await Promise.all([
    supabase
      .from('orders')
      .select('id', { count: 'exact', head: true })
      .eq('client_id', user.id),
    supabase
      .from('orders')
      .select('id', { count: 'exact', head: true })
      .eq('client_id', user.id)
      .gt('created_at', seenAt),
    supabase
      .from('notifications')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .eq('is_read', false),
    supabase
      .from('favorites')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', user.id),
    // ✅ Vérifie si l'utilisateur est aussi un livreur actif
    supabase
      .from('drivers')
      .select('id')
      .eq('user_id', user.id)
      .eq('is_active', true)
      .eq('is_suspended', false)
      .maybeSingle(),
  ])

  const totalOrders = totalOrdersRes.count ?? 0
  const unseenOrders = unseenOrdersRes.count ?? 0
  const notifCount = notifCountRes.count ?? 0
  const favCount = favCountRes.count ?? 0
  const isDriver = Boolean(driverRes.data)

  const quickLinks = [
    // ✅ Carte « Espace livreur » en premier si l'utilisateur est livreur
    ...(isDriver
      ? [
          {
            href: '/livreur',
            label: 'Espace livreur',
            desc: 'Mes courses et livraisons',
            icon: Truck,
          },
        ]
      : []),
    {
      href: '/compte/commandes',
      label: 'Mes commandes',
      desc: `${totalOrders} commande${totalOrders > 1 ? 's' : ''}`,
      icon: Package,
      badge: unseenOrders,
    },
    {
      href: '/compte/notifications',
      label: 'Notifications',
      desc:
        notifCount > 0
          ? `${notifCount} non lue${notifCount > 1 ? 's' : ''}`
          : 'Aucune non lue',
      icon: Bell,
      badge: notifCount,
    },
    {
      href: '/compte/favoris',
      label: 'Mes favoris',
      desc: `${favCount} favori${favCount > 1 ? 's' : ''}`,
      icon: Heart,
    },
    {
      href: '/compte/adresses',
      label: 'Mes adresses',
      desc: 'Gérer les adresses de livraison',
      icon: MapPin,
    },
    {
      href: '/compte/profil',
      label: 'Mon profil',
      desc: 'Nom, téléphone',
      icon: User,
    },
    {
      href: '/compte/securite',
      label: 'Sécurité',
      desc: 'Mot de passe',
      icon: Shield,
    },
  ]

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 space-y-6">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="font-serif text-2xl font-semibold text-ink-900">
            {profile.first_name ? `Bonjour, ${profile.first_name}` : 'Bonjour'}
          </h1>
          <p className="text-sm text-ink-500 mt-1">
            Bienvenue dans votre espace personnel
          </p>
        </div>
        <form action={signOutAction}>
          <Button type="submit" variant="outline" size="sm">
            <LogOut className="h-4 w-4" />
            Déconnexion
          </Button>
        </form>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Informations personnelles
          </CardTitle>
          <CardDescription>Vos données de profil</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <p className="text-xs text-ink-400 mb-1">Nom complet</p>
              <p className="font-medium text-ink-900">
                {profile.first_name} {profile.last_name}
              </p>
            </div>
            <div>
              <p className="text-xs text-ink-400 mb-1">Email</p>
              <p className="font-medium text-ink-900">{profile.email}</p>
            </div>
            <div>
              <p className="text-xs text-ink-400 mb-1">Téléphone</p>
              <p className="font-medium text-ink-900">
                {profile.phone ?? 'Non renseigné'}
              </p>
            </div>
            <div>
              <p className="text-xs text-ink-400 mb-1">Rôle</p>
              <Badge variant="default" className="capitalize">
                {profile.role}
              </Badge>
            </div>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link href="/compte/profil">Modifier mes informations</Link>
          </Button>
        </CardContent>
      </Card>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {quickLinks.map((link) => {
          const Icon = link.icon
          const showBadge =
            'badge' in link &&
            typeof link.badge === 'number' &&
            link.badge > 0
          return (
            <Link
              key={link.href}
              href={link.href}
              className="group flex items-center gap-3 p-4 rounded-xl border border-cream-300 bg-white hover:border-berry-300 hover:shadow-sm transition-all"
            >
              <div className="h-10 w-10 rounded-lg bg-berry-50 flex items-center justify-center shrink-0">
                <Icon className="h-5 w-5 text-berry-600" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-ink-900 flex items-center gap-2">
                  {link.label}
                  {showBadge && (
                    <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-berry-600 px-1.5 text-[10px] font-bold text-white">
                      {link.badge}
                    </span>
                  )}
                </p>
                <p className="text-xs text-ink-500 truncate">{link.desc}</p>
              </div>
              <ArrowRight className="h-4 w-4 text-ink-400 group-hover:text-ink-700 shrink-0" />
            </Link>
          )
        })}
      </div>
    </div>
  )
}