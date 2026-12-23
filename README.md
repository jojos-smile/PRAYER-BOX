# PRIÈRE BOX par JYV

Application mobile chrétienne (iOS et Android) construite avec Expo (React Native) et TypeScript.

> « Cherchez premièrement le royaume et la justice de Dieu. » Matthieu 6:33

## Lancer l'application

```bash
npm install
npx expo start
```

Scanne le QR code avec l'application **Expo Go** (iOS ou Android) pour l'ouvrir sur ton téléphone.

## Base de données (Supabase)

Le compte est obligatoire. La configuration publique du projet Supabase est dans `.env` (clé *publishable*, faite pour être embarquée dans l'appli ; ne jamais y mettre de clé secrète).

Avant le premier lancement, exécute une fois chaque fichier de `supabase/migrations/` dans **Supabase > SQL Editor**. Chaque table est protégée par Row Level Security : un utilisateur ne voit que ses propres données.

## Vérifications

```bash
npm test           # règles métier (bol, points, niveaux, défis, Ma journée)
npm run typecheck  # vérification TypeScript
```

## Organisation

- `src/app/` : écrans (Expo Router). `intro` (animation d'ouverture), `attention`, `compte` (inscription et connexion), `presentation`, `profil` (avatar et prénom), `menu`, et les 5 onglets dans `(tabs)/`. `salon` : le salon de prière partagé.
- `src/domain/` : règles métier pures et testées (aucune dépendance à l'interface).
- `src/storage/` : sauvegarde locale persistante (SQLite).
- `src/components/` : composants visuels (avatar, fond étoilé, boutons…).
- `src/domain/avatar3d.ts` et `src/avatar3d/` : avatar 3D (réglages, déformations, rendu) ; `src/domain/vetements.ts` : garde-robe. Le modèle est dans `assets/avatar/` (MakeHuman, CC0) et se refabrique avec `scripts/avatar3d/`.

## Avancement

| Module | État |
| --- | --- |
| 1. Accueil, compte et profil | Livré |
| 2. Bol de prière | Livré |
| 3. Mes défis | Livré |
| 4. Ma journée | Livré |
| 5. Paramètres, sécurité, publication | Livré (voir PUBLICATION.md) |
| 6. Invitation : salons de prière (7 personnes) | Livré (scripts `0008_salons.sql`, `0009_salons_salle.sql` puis `0010_salons_portraits.sql` à exécuter) |
