# Plan de test manuel — K'Dolcia

Ce document liste les parcours à valider avant chaque mise en production.

## 🔧 Préparation

- [ ] `npm run test` → tous les tests unitaires passent (vert)
- [ ] `npm run build` → build sans erreur
- [ ] Exécuter `docs/rls-tests.sql` dans Supabase SQL Editor → tous les tests PASS
- [ ] Créer 3 comptes de test :
  - `client1@test.ml` (client)
  - `client2@test.ml` (client)
  - `vendeur@test.ml` (vendeur approuvé avec boutique)
- [ ] Créer 1 compte admin (rôle `super_admin`)

---

## 🧪 Parcours 1 — Authentification

- [ ] Inscription email/password OK
- [ ] Inscription avec téléphone déjà utilisé → erreur claire
- [ ] Connexion OK
- [ ] Déconnexion OK
- [ ] Accès `/compte` déconnecté → redirection `/connexion`
- [ ] Accès `/admin` avec compte client → redirection `/`
- [ ] Accès `/vendeur` avec compte client → redirection `/vendeur/inscription`
- [ ] Mot de passe oublié (à venir) → todo

---

## 🧪 Parcours 2 — Catalogue public

- [ ] `/` charge < 2s, affiche Hero + catégories + boutiques + nouveautés
- [ ] `/categories` affiche 10 catégories avec compteurs
- [ ] `/categories/[slug]` affiche la grille produits
- [ ] `/produits/[slug]` affiche galerie + description + boutique + avis
- [ ] `/boutiques/[slug]` affiche cover + logo + description + produits + avis
- [ ] `/recherche?q=cookie` retourne des résultats
- [ ] `/recherche?q=xyzabc` → message "Aucun résultat"
- [ ] Filtres sidebar : prix, dispo, mode, tri → fonctionnent
- [ ] Suggestions live dans SearchBar (tape "cook" → dropdown)

---

## 🧪 Parcours 3 — Panier + Commande

- [ ] Ajouter produit → icône panier = 1
- [ ] Ajouter 2ᵉ produit même boutique → panier = 2
- [ ] Ajouter produit autre boutique → erreur "mono-boutique"
- [ ] `/panier` → modifier quantité OK, supprimer OK
- [ ] `/commande` → retrait disponible si `accepts_pickup` = true
- [ ] `/commande` → livraison disponible si zones configurées
- [ ] Créer une adresse inline → OK
- [ ] Confirmer commande → redirect vers `/compte/commandes/[id]`
- [ ] Vérifier email client de confirmation reçu
- [ ] Vérifier email vendeur "Nouvelle commande" reçu
- [ ] Panier vidé après commande

---

## 🧪 Parcours 4 — Vendeur

- [ ] `/vendeur/inscription` → soumettre candidature
- [ ] Admin approuve → vendeur reçoit email "approuvé"
- [ ] `/vendeur` dashboard → KPIs à 0 (nouveau)
- [ ] `/vendeur/produits/nouveau` → créer produit avec 2 images
- [ ] `/vendeur/boutique` → uploader logo + cover
- [ ] `/vendeur/boutique/horaires` → configurer + fermeture
- [ ] `/vendeur/boutique/livraison` → ajouter zone "Hamdallaye, 1000 F, 30 min"
- [ ] Vente → `/vendeur/commandes` → accepter → préparer → prête → livrée
- [ ] Email client à chaque étape (acceptation, préparation, prête, livrée)
- [ ] `/vendeur/finances` → CA brut + commissions + net

---

## 🧪 Parcours 5 — Admin

- [ ] `/admin` dashboard → KPIs corrects
- [ ] `/admin/vendeurs` → approuver/refuser
- [ ] `/admin/commandes` → liste + filtres tabs
- [ ] `/admin/commandes/[id]` → annuler avec motif
- [ ] `/admin/produits` → masquer/afficher
- [ ] `/admin/avis` → modérer
- [ ] `/admin/categories` → créer + éditer + toggle
- [ ] `/admin/payouts` → créer versement + marquer payé
- [ ] `/admin/remboursements` → approuver + traiter + refuser
- [ ] `/admin/parametres` → changer commission

---

## 🧪 Parcours 6 — Avis & Favoris

- [ ] Client commande livrée → bouton "Laisser un avis"
- [ ] Avis créé → apparaît sur fiche produit + boutique
- [ ] Vendeur peut répondre (1 fois)
- [ ] Client ne peut pas laisser 2 avis sur même commande
- [ ] Client ne peut pas laisser un avis sur commande non livrée
- [ ] Favori produit → cœur se remplit en berry
- [ ] `/compte/favoris` → liste produits + boutiques

---

## 🧪 Parcours 7 — Remboursements

- [ ] Client clique "Demander un remboursement" sur commande livrée
- [ ] Formulaire : catégorie + description → envoie
- [ ] Admin voit dans `/admin/remboursements`
- [ ] Admin approuve → client reçoit email "approuvé"
- [ ] Admin marque traité → statut `refunded` + client reçoit email
- [ ] Client ne peut pas demander 2 remboursements simultanés

---

## 🧪 Parcours 8 — Isolation RLS (2 comptes)

- [ ] Client A ne voit pas `/compte/commandes/[id]` de B → 404
- [ ] Vendeur A ne voit pas commandes de B
- [ ] Vendeur A ne peut pas éditer produit de B → 404
- [ ] Client A ne voit pas favoris de B
- [ ] Client A ne voit pas notifications de B

---

## 🧪 Parcours 9 — Légal & contact

- [ ] `/cgv`, `/cgv-vendeur`, `/confidentialite`, `/mentions-legales`, `/cookies`, `/politique-remboursement`, `/politique-moderation` accessibles
- [ ] `/faq` accordéon s'ouvre/ferme
- [ ] `/contact` (connecté) → envoyer message → email reçu dans `contact@actoos.com`
- [ ] `/contact` (déconnecté) → message "Se connecter"
- [ ] Email dans pages légales = `contact@actoos.com` partout

---

## 🧪 Parcours 10 — PWA

- [ ] Bannière "Installer K'Dolcia" apparaît (sur `npm run build && npm run start`)
- [ ] Install OK → app dans écran d'accueil
- [ ] Mode hors-ligne → `/offline` s'affiche
- [ ] Favicon `K.` visible dans l'onglet

---

## 🧪 Parcours 11 — Sécurité

- [ ] Rate limit : 9 tentatives `/connexion` → 429
- [ ] Headers : `X-Frame-Options: DENY` visible dans DevTools Network
- [ ] `Strict-Transport-Security` présent
- [ ] CSP présent
- [ ] `X-Powered-By` absent (désactivé)

---

## 🧪 Parcours 12 — Performance

- [ ] Lighthouse mobile `/` > 85
- [ ] LCP < 2.5s sur 3G throttling
- [ ] Images servies en WebP
- [ ] `next/image` sur toutes les images produits/boutiques
- [ ] `/sitemap.xml` accessible et valide
- [ ] `/robots.txt` bloque `/admin`, `/compte`

---

## ✅ Critères de "Ready for prod"

Tous les tests ci-dessus doivent passer, ET :
- [ ] Aucune erreur dans les logs Vercel
- [ ] Aucun warning Resend (`bounced`, `rejected`)
- [ ] Supabase Backup activé (PITR si plan Pro)
- [ ] Monitoring actif (Vercel Analytics ou Sentry)