'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  Home,
  Search,
  ShoppingBag,
  User,
  Package,
  Store,
  Settings,
  LayoutDashboard,
  Heart,
  Star,
  Plus,
  ArrowRight,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Alert } from '@/components/ui/alert'
import { Skeleton } from '@/components/ui/skeleton'
import { Chip } from '@/components/ui/chip'
import { Avatar } from '@/components/ui/avatar'
import { Divider } from '@/components/ui/divider'
import { SectionHeader } from '@/components/ui/section-header'
import { StickyCart } from '@/components/ui/sticky-cart'
import { Sidebar } from '@/components/ui/sidebar'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'

export default function DesignSystemPage() {
  const [activeCategory, setActiveCategory] = useState('cookies')

  return (
    <div className="min-h-screen bg-cream-50 pb-32">
      {/* Hero */}
      <section className="bg-gradient-to-b from-berry-50 to-cream-50 border-b border-cream-300">
        <div className="mx-auto max-w-5xl px-4 py-16 text-center">
          <Badge variant="honey" className="mb-4">
            <Star className="h-3 w-3" /> Design System v2
          </Badge>
          <h1 className="text-4xl md:text-5xl font-bold text-ink-900 mb-3">
            K&apos;Dolcia — Berry &amp; Honey
          </h1>
          <p className="text-ink-500 max-w-xl mx-auto">
            La nouvelle identité graphique de la marketplace du sucré.
            Chaleureuse, premium, éditoriale.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-5xl px-4 py-12 space-y-16">
        {/* Palette */}
        <section>
          <SectionHeader
            title="Palette"
            subtitle="Berry (primaire) · Honey (accent) · Cream (base) · Ink (texte)"
          />
          <div className="space-y-6">
            <div>
              <p className="text-xs font-semibold uppercase text-ink-500 mb-2">
                Berry
              </p>
              <div className="grid grid-cols-5 md:grid-cols-10 gap-2">
                {[50, 100, 200, 300, 400, 500, 600, 700, 800, 900].map((s) => (
                  <div key={s}>
                    <div
                      className={`h-16 rounded-md shadow-xs bg-berry-${s}`}
                      style={{
                        backgroundColor: `var(--color-berry-${s})`,
                      }}
                    />
                    <p className="text-[10px] text-ink-500 mt-1 text-center">
                      {s}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase text-ink-500 mb-2">
                Honey
              </p>
              <div className="grid grid-cols-5 md:grid-cols-9 gap-2">
                {[50, 100, 200, 300, 400, 500, 600, 700, 800].map((s) => (
                  <div key={s}>
                    <div
                      className="h-16 rounded-md shadow-xs"
                      style={{
                        backgroundColor: `var(--color-honey-${s})`,
                      }}
                    />
                    <p className="text-[10px] text-ink-500 mt-1 text-center">
                      {s}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase text-ink-500 mb-2">
                Cream &amp; Ink
              </p>
              <div className="grid grid-cols-4 md:grid-cols-7 gap-2">
                {[
                  { c: 'cream-50', v: 'var(--color-cream-50)' },
                  { c: 'cream-100', v: 'var(--color-cream-100)' },
                  { c: 'cream-200', v: 'var(--color-cream-200)' },
                  { c: 'cream-300', v: 'var(--color-cream-300)' },
                  { c: 'ink-900', v: 'var(--color-ink-900)' },
                  { c: 'ink-500', v: 'var(--color-ink-500)' },
                  { c: 'ink-300', v: 'var(--color-ink-300)' },
                ].map((item) => (
                  <div key={item.c}>
                    <div
                      className="h-16 rounded-md shadow-xs border border-cream-300"
                      style={{ backgroundColor: item.v }}
                    />
                    <p className="text-[10px] text-ink-500 mt-1 text-center">
                      {item.c}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Typographie */}
        <section>
          <SectionHeader
            title="Typographie"
            subtitle="Fraunces (titres) · Inter (corps)"
          />
          <Card>
            <CardContent className="p-6 space-y-4">
              <h1 className="text-4xl font-bold text-ink-900">
                Découvrez les saveurs de Bamako
              </h1>
              <h2 className="text-3xl font-semibold text-ink-900">
                Gâteaux d&apos;anniversaire
              </h2>
              <h3 className="text-xl font-semibold text-ink-900">
                Cookies maison géants
              </h3>
              <p className="text-base text-ink-700">
                Le corps de texte en Inter offre une lecture agréable pour les
                descriptions longues et les interfaces denses.
              </p>
              <p className="text-sm text-ink-500">
                Petits textes secondaires, notes, métadonnées.
              </p>
              <p className="text-2xl font-bold text-berry-600 tabular-nums">
                12 500 FCFA
              </p>
            </CardContent>
          </Card>
        </section>

        {/* Boutons */}
        <section>
          <SectionHeader title="Boutons" subtitle="7 variantes · 4 tailles" />
          <Card>
            <CardContent className="p-6 space-y-6">
              <div className="flex flex-wrap gap-3">
                <Button variant="primary">Commander</Button>
                <Button variant="secondary">Voir plus</Button>
                <Button variant="outline">Filtres</Button>
                <Button variant="ghost">Annuler</Button>
                <Button variant="honey">
                  <Star className="h-4 w-4" /> Premium
                </Button>
                <Button variant="danger">Supprimer</Button>
                <Button variant="link">Lien</Button>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <Button size="sm">Petit</Button>
                <Button size="md">Moyen</Button>
                <Button size="lg">
                  Grand <ArrowRight className="h-4 w-4" />
                </Button>
                <Button size="icon" variant="outline">
                  <Heart className="h-4 w-4" />
                </Button>
                <Button disabled>Désactivé</Button>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Formulaires */}
        <section>
          <SectionHeader title="Formulaires" />
          <Card>
            <CardContent className="p-6 space-y-4 max-w-md">
              <div className="space-y-1.5">
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" placeholder="vous@exemple.com" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="phone">Téléphone (erreur)</Label>
                <Input id="phone" error placeholder="+223..." />
                <p className="text-xs text-danger-600">Numéro invalide</p>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="desc">Description</Label>
                <Textarea
                  id="desc"
                  placeholder="Décrivez votre boutique..."
                  rows={3}
                />
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Chips */}
        <section>
          <SectionHeader title="Chips" subtitle="Catégories, filtres" />
          <div className="flex flex-wrap gap-2">
            <Chip active>Cookies</Chip>
            <Chip>Gâteaux</Chip>
            <Chip>Crêpes</Chip>
            <Chip>Glaces</Chip>
            <Chip>Chocolats</Chip>
            <Chip variant="outline">Vegan</Chip>
            <Chip variant="outline">Sans gluten</Chip>
          </div>
        </section>

        {/* Badges */}
        <section>
          <SectionHeader title="Badges" />
          <div className="flex flex-wrap gap-2">
            <Badge>Nouveau</Badge>
            <Badge variant="primary">Top vendeur</Badge>
            <Badge variant="honey">Premium</Badge>
            <Badge variant="success">Vérifié</Badge>
            <Badge variant="warning">En attente</Badge>
            <Badge variant="danger">Refusé</Badge>
            <Badge variant="info">En préparation</Badge>
            <Badge variant="outline">Brouillon</Badge>
            <Badge variant="neutral">Archivé</Badge>
          </div>
        </section>

        {/* Avatars */}
        <section>
          <SectionHeader title="Avatars" />
          <div className="flex items-center gap-3 flex-wrap">
            <Avatar size="xs" fallback="Fatou Traoré" />
            <Avatar size="sm" fallback="Fatou Traoré" />
            <Avatar size="md" fallback="Fatou Traoré" />
            <Avatar size="lg" fallback="Fatou Traoré" variant="honey" />
            <Avatar size="xl" fallback="KD" />
          </div>
        </section>

        {/* Alertes */}
        <section>
          <SectionHeader title="Alertes" />
          <div className="space-y-3 max-w-2xl">
            <Alert variant="info">Votre commande est en préparation.</Alert>
            <Alert variant="success">
              Paiement confirmé ! Votre commande arrive.
            </Alert>
            <Alert variant="warning">
              Produit bientôt épuisé, commandez vite.
            </Alert>
            <Alert variant="danger">
              Le paiement a échoué. Vérifiez votre solde.
            </Alert>
          </div>
        </section>

        {/* Cards produits */}
        <section>
          <SectionHeader
            title="Cards produits"
            subtitle="Image-first · Espacement généreux"
          />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                name: 'Cookie géant chocolat',
                store: 'Fatou Bakery',
                price: 2500,
                image: 'https://images.unsplash.com/photo-1499636136210-6f4ee915583e?w=400&h=400&fit=crop',
              },
              {
                name: 'Layer cake fruits rouges',
                store: 'Les Délices',
                price: 15000,
                image: 'https://images.unsplash.com/photo-1565958011703-44f9829ba187?w=400&h=400&fit=crop',
              },
              {
                name: 'Macarons assortis',
                store: 'Maison Sucrée',
                price: 6000,
                image: 'https://images.unsplash.com/photo-1569864358642-9d1684040f43?w=400&h=400&fit=crop',
              },
            ].map((p) => (
              <Link key={p.name} href="#" className="group">
                <Card className="overflow-hidden h-full flex flex-col transition-all duration-200 hover:shadow-md hover:-translate-y-0.5">
                  <div className="aspect-square bg-cream-100 overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={p.image}
                      alt={p.name}
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                    />
                  </div>
                  <div className="p-4 flex-1 flex flex-col gap-1">
                    <h3 className="font-semibold text-ink-900 line-clamp-2 text-sm">
                      {p.name}
                    </h3>
                    <p className="text-xs text-ink-500">{p.store}</p>
                    <div className="mt-auto pt-3 flex items-center justify-between">
                      <span className="font-bold text-ink-900 tabular-nums">
                        {p.price.toLocaleString('fr-FR')} F
                      </span>
                      <Badge variant="success" className="text-[10px] px-2 py-0">
                        Disponible
                      </Badge>
                    </div>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        </section>

        {/* Skeleton */}
        <section>
          <SectionHeader title="Skeleton" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="overflow-hidden">
                <Skeleton className="aspect-square" />
                <div className="p-4 space-y-2">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-3 w-1/2" />
                  <Skeleton className="h-6 w-24 mt-3" />
                </div>
              </Card>
            ))}
          </div>
        </section>

        {/* Divider */}
        <section>
          <SectionHeader title="Divider" />
          <div className="space-y-6 max-w-md">
            <Divider />
            <Divider label="ou" />
          </div>
        </section>

        {/* Sidebar démo */}
        <section>
          <SectionHeader
            title="Sidebar vendeur"
            subtitle="Pattern EbuyerBaker · desktop uniquement"
          />
          <Card className="overflow-hidden">
            <div className="flex h-[400px]">
              <Sidebar
                section="Espace vendeur"
                items={[
                  {
                    href: '/vendeur',
                    label: 'Dashboard',
                    icon: LayoutDashboard,
                    exact: true,
                  },
                  {
                    href: '/vendeur/commandes',
                    label: 'Commandes',
                    icon: Package,
                    badge: 3,
                  },
                  { href: '/vendeur/produits', label: 'Produits', icon: Store },
                  { href: '/vendeur/finances', label: 'Finances', icon: Star },
                  {
                    href: '/vendeur/parametres',
                    label: 'Paramètres',
                    icon: Settings,
                  },
                ]}
              />
              <div className="flex-1 p-6 bg-cream-50">
                <p className="text-sm text-ink-500">
                  ← Contenu de la page ici
                </p>
              </div>
            </div>
          </Card>
        </section>

        {/* Card classique */}
        <section>
          <SectionHeader title="Card classique" />
          <div className="grid gap-4 sm:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Cookie géant chocolat</CardTitle>
                <CardDescription>
                  Fatou Bakery · Bamako, Hamdallaye
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold text-ink-900 tabular-nums">
                  2 500 FCFA
                </p>
              </CardContent>
              <CardFooter>
                <Button size="sm">
                  <Plus className="h-4 w-4" /> Ajouter
                </Button>
              </CardFooter>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Alertes KPI</CardTitle>
                <CardDescription>Résumé</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-ink-500">CA brut</span>
                  <span className="font-semibold tabular-nums">
                    1 250 000 F
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink-500">Commission</span>
                  <span className="font-semibold tabular-nums text-danger-600">
                    -125 000 F
                  </span>
                </div>
                <Divider />
                <div className="flex justify-between">
                  <span className="font-medium text-ink-900">Net vendeur</span>
                  <span className="font-bold tabular-nums text-success-600">
                    1 125 000 F
                  </span>
                </div>
              </CardContent>
            </Card>
          </div>
        </section>
      </div>

      {/* Sticky cart démo */}
      <StickyCart itemCount={3} total={12500} />
    </div>
  )
}