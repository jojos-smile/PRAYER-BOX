# PRAYER BOX par JYV

Application mobile chrétienne (iOS et Android) construite avec Expo (React Native) et TypeScript.

> « Cherchez premièrement le royaume et la justice de Dieu. » Matthieu 6:33

## Lancer l'application

```bash
npm install
npx expo start
```

Scanne le QR code avec l'application **Expo Go** (iOS ou Android) pour l'ouvrir sur ton téléphone.

## Vérifications

```bash
npm test           # règles métier (bol, points, niveaux, défis, Ma journée)
npm run typecheck  # vérification TypeScript
```

## Organisation

- `src/app/` : écrans (Expo Router). `intro` (animation d'ouverture), `attention`, `presentation`, `profil` (avatar et prénom), `menu`, et les 3 onglets dans `(tabs)/`.
- `src/domain/` : règles métier pures et testées (aucune dépendance à l'interface).
- `src/storage/` : sauvegarde locale persistante (SQLite).
- `src/components/` : composants visuels (avatar, fond étoilé, boutons…).

## Avancement

| Module | État |
| --- | --- |
| 1. Accueil et profil | Livré |
| 2. Bol de prière | À venir |
| 3. Mes défis | À venir (règles déjà codées et testées) |
| 4. Ma journée | À venir (règles déjà codées et testées) |
| 5. Paramètres, sécurité, publication | À venir |
