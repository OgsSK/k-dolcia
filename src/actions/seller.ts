'use client'

import { useActionState, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Alert } from '@/components/ui/alert'
import { submitSellerApplication, type SellerState } from '@/actions/seller'

const ACTIVITY_TYPES = [
  { value: 'particulier', label: 'Particulier (à domicile)' },
  { value: 'patissier_independant', label: 'Pâtissier indépendant' },
  { value: 'patisserie', label: 'Pâtisserie' },
  { value: 'boulangerie', label: 'Boulangerie' },
  { value: 'glacier', label: 'Glacier' },
  { value: 'chocolatier', label: 'Chocolatier' },
  { value: 'salon_de_the', label: 'Salon de thé' },
  { value: 'cafe', label: 'Café' },
  { value: 'boutique_specialisee', label: 'Boutique spécialisée' },
  { value: 'evenementiel', label: 'Pâtisserie événementielle' },
  { value: 'autre', label: 'Autre' },
]

export function SellerSignupForm() {
  const [state, formAction, pending] = useActionState<SellerState, FormData>(
    submitSellerApplication,
    null
  )
  const [acceptTerms, setAcceptTerms] = useState(false)

  return (
    <form action={formAction} className="space-y-6">
      {state?.error && <Alert variant="danger">{state.error}</Alert>}

      {/* Section 1 : activité */}
      <div className="space-y-4">
        <h3 className="text-sm font-semibold uppercase tracking-wide text-berry-700">
          Votre activité
        </h3>

        <div className="space-y-1.5">
          <Label htmlFor="businessName">Nom commercial *</Label>
          <Input
            id="businessName"
            name="businessName"
            placeholder="Les Délices de Fatou"
            required
            minLength={2}
            maxLength={100}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="activityType">Type d&apos;activité *</Label>
          <select
            id="activityType"
            name="activityType"
            required
            className="flex h-10 w-full rounded-lg border border-ink-200 bg-white px-3 py-2 text-sm text-ink-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-berry-500"
          >
            <option value="">-- Choisir --</option>
            {ACTIVITY_TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="description">Description de votre activité *</Label>
          <Textarea
            id="description"
            name="description"
            placeholder="Présentez vos spécialités, votre histoire, ce qui vous distingue..."
            required
            minLength={20}
            maxLength={2000}
            rows={4}
          />
          <p className="text-xs text-ink-400">
            20 caractères minimum — cette description apparaîtra sur votre boutique
          </p>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="contactPhone">Téléphone professionnel *</Label>
          <Input
            id="contactPhone"
            name="contactPhone"
            type="tel"
            placeholder="+223 70 00 00 00"
            required
          />
        </div>
      </div>

      {/* Section 2 : boutique */}
      <div className="space-y-4 pt-2 border-t border-cream-300">
        <h3 className="text-sm font-semibold uppercase tracking-wide text-berry-700">
          Votre boutique
        </h3>

        <div className="space-y-1.5">
          <Label htmlFor="storeName">Nom de la boutique *</Label>
          <Input
            id="storeName"
            name="storeName"
            placeholder="Les Délices de Fatou"
            required
            minLength={2}
            maxLength={100}
          />
          <p className="text-xs text-ink-400">
            C&apos;est ce nom que verront les clients sur la marketplace
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="storeCity">Ville *</Label>
            <Input
              id="storeCity"
              name="storeCity"
              placeholder="Bamako"
              required
              minLength={2}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="storeDistrict">Quartier *</Label>
            <Input
              id="storeDistrict"
              name="storeDistrict"
              placeholder="Hamdallaye"
              required
              minLength={2}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="storeLandmark">Point de repère (facultatif)</Label>
          <Input
            id="storeLandmark"
            name="storeLandmark"
            placeholder="À côté de la pharmacie centrale"
            maxLength={200}
          />
          <p className="text-xs text-ink-400">
            Aide les clients à trouver votre boutique plus facilement
          </p>
        </div>
      </div>

      {/* Section 3 : acceptation */}
      <div className="pt-2 border-t border-cream-300">
        <label className="flex items-start gap-2 cursor-pointer">
          <input
            type="checkbox"
            name="acceptTerms"
            required
            checked={acceptTerms}
            onChange={(e) => setAcceptTerms(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-ink-300 accent-chocolate-600"
          />
          <span className="text-sm text-ink-700">
            J&apos;accepte les{' '}
            <a href="/cgv" className="text-berry-600 hover:underline">
              conditions générales vendeur
            </a>{' '}
            et je certifie l&apos;exactitude des informations fournies. *
          </span>
        </label>
      </div>

      <Button
        type="submit"
        className="w-full"
        size="lg"
        disabled={pending || !acceptTerms}
      >
        {pending ? 'Envoi en cours...' : 'Soumettre ma candidature'}
      </Button>

      <p className="text-xs text-center text-ink-400">
        Après validation par l&apos;équipe K&apos;Dolcia, vous pourrez ajouter
        vos produits et recevoir vos premières commandes.
      </p>
    </form>
  )
}