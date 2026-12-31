import type { Metadata } from 'next'
import { LegalLayout } from '@/components/legal/legal-layout'

export const metadata: Metadata = {
  title: 'Politique de remboursement',
  description: "Procédure de remboursement sur K'Dolcia",
}

export default function PolitiqueRemboursementPage() {
  return (
    <LegalLayout
      title="Politique de remboursement"
      lastUpdated="29 décembre 2026"
    >
      <h2>1. Cas de remboursement</h2>
      <p>
        Une demande de remboursement peut être formulée dans les cas suivants
        :
      </p>
      <ul>
        <li>Commande non livrée</li>
        <li>Produit manquant</li>
        <li>Produit endommagé ou impropre à la consommation</li>
        <li>Erreur de produit (mauvais article livré)</li>
        <li>Qualité manifestement insuffisante</li>
        <li>Retard important non signalé</li>
      </ul>

      <h2>2. Procédure</h2>
      <p>
        Le client formule sa demande depuis la page de détail de sa commande
        dans son espace personnel, en choisissant un motif et en décrivant le
        problème.
      </p>

      <h2>3. Délais</h2>
      <p>
        L&apos;équipe K&apos;Dolcia examine chaque demande sous 48h ouvrées. Le
        client est notifié de la décision par email et notification in-app.
      </p>

      <h2>4. Décision</h2>
      <p>Trois issues sont possibles :</p>
      <ul>
        <li>
          <strong>Approbation totale</strong> : le remboursement porte sur le
          montant total de la commande
        </li>
        <li>
          <strong>Approbation partielle</strong> : le remboursement porte sur
          un ou plusieurs articles concernés
        </li>
        <li>
          <strong>Refus</strong> : un motif détaillé est notifié au client
        </li>
      </ul>

      <h2>5. Modalités</h2>
      <p>
        Une fois approuvé, le remboursement est effectué selon le mode de
        paiement initial :
      </p>
      <ul>
        <li>
          <strong>Paiement en espèces</strong> : remboursement via Mobile
          Money ou en main propre après coordination
        </li>
        <li>
          <strong>Paiement mobile (transfert)</strong> : remboursement sur le
          compte d&apos;origine sous 5 jours ouvrés après validation de la
          demande par notre équipe.
        </li>
      </ul>
      <p>
        Un justificatif (référence de transaction) est envoyé au client après
        traitement effectif.
      </p>
    </LegalLayout>
  )
}