# Publier Prière Box sur l’App Store et Google Play

Ce guide décrit les étapes pour construire et soumettre l’application. Rien n’est publié automatiquement : chaque soumission est relue par Apple et Google, qui décident seuls de l’approbation.

## 1. Prérequis

| Quoi | Où | Coût |
|---|---|---|
| Compte Expo (gratuit) | https://expo.dev/signup | 0 € |
| Apple Developer Program | https://developer.apple.com/programs/ | 99 $ / an |
| Google Play Console | https://play.google.com/console/signup | 25 $ une fois |
| Node.js 20 ou plus | https://nodejs.org | 0 € |

## 2. Avant le premier build

1. Exécuter les 4 scripts SQL de `supabase/migrations/` dans Supabase (SQL Editor), dans l’ordre.
2. Dans Supabase, **Authentication → URL Configuration** : vérifier l’e-mail de confirmation.
3. Relire la politique de confidentialité (`src/app/confidentialite.tsx`) et la publier aussi sur une page web publique : les deux stores demandent une URL.
4. Installer l’outil de build : `npm install -g eas-cli`, puis `eas login` et `eas init` dans le dossier du projet.

## 3. Construire

```bash
# Version de test Android (fichier .apk à installer directement)
eas build --profile preview --platform android

# Versions de production
eas build --profile production --platform ios
eas build --profile production --platform android
```

Les variables `EXPO_PUBLIC_SUPABASE_URL` et `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` sont lues dans `.env`. Ne jamais y mettre la clé secrète ni la clé `service_role`.

## 4. Soumettre

```bash
eas submit --platform ios      # envoie vers App Store Connect (TestFlight puis revue)
eas submit --platform android  # envoie vers Google Play Console
```

## 5. Fiches des stores (à remplir)

- **Nom** : Prière Box
- **Sous-titre / description courte** : Ton bol de prière, tes défis et ton suivi spirituel.
- **Catégorie** : Style de vie (iOS) / Style de vie (Android)
- **Classification** : tout public
- **Captures d’écran** : iPhone 6,9" et 6,5", Android téléphone (au moins 2)
- **URL de la politique de confidentialité** : obligatoire
- **Confidentialité des données** (Apple « App Privacy », Google « Sécurité des données ») :
  e-mail, nom (prénom), contenu utilisateur (sujets de prière). Usage : fonctionnement de l’app. Pas de suivi, pas de publicité, pas de partage avec des tiers. Suppression du compte disponible dans l’app.
- **Compte de démonstration** pour les relecteurs : créer un compte de test et donner ses identifiants dans le formulaire de revue (Apple l’exige pour les apps avec connexion obligatoire).

## 6. Points d’attention pour la revue

- La suppression du compte depuis l’application est obligatoire chez Apple : elle est dans **Avatar → Mes données personnelles**.
- Les notifications ne sont demandées que lorsque l’utilisateur active un rappel.
- Les mélodies sont des créations originales générées pour l’application (`scripts/generate-music.py`), sans droits tiers.
