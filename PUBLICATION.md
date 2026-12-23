# Publier Prière Box sur l'App Store et Google Play

Tout ce qu'il faut pour publier, dans l'ordre. Rien n'est publié automatiquement : Apple et Google relisent chaque version et décident seuls de l'approbation.

Fichiers prêts dans le dossier du projet Claude :
- `stores/captures/iphone-6.9/` : 7 captures 1320×2868 (App Store, iPhone 6,9")
- `stores/captures/iphone-6.5/` : 7 captures 1242×2688 (App Store, iPhone 6,5", facultatif)
- `stores/captures/ipad-13/` : 7 captures 2064×2752 (App Store, iPad 13", obligatoire car l'app fonctionne sur iPad)
- `stores/captures/android/` : 7 captures 1080×1920, la bannière 1024×500 et l'icône 512×512 (Google Play)
- Politique de confidentialité : la page « Prière Box : politique de confidentialité » sur claude.ai, à partager par lien public

---

## 1. Les comptes (à faire tout de suite)

| Compte | Où | Coût | Délai |
|---|---|---|---|
| Expo | https://expo.dev/signup (tu l'as déjà) | gratuit | immédiat |
| Apple Developer Program | https://developer.apple.com/programs/enroll/ | 99 € / an | 1 à 3 jours de vérification |
| Google Play Console | https://play.google.com/console/signup | 25 $ une fois | vérification d'identité de quelques jours |

Inscris-toi en tant que **particulier** chez les deux, sauf si tu as une entreprise avec un numéro D-U-N-S.

## 2. Préparer l'ordinateur (une seule fois)

Dans le Terminal :

```bash
cd ~/prayer-box
git pull
npm install
npm install -g eas-cli
eas login        # ton compte Expo
eas init         # relie le projet à ton compte Expo, réponds « Yes »
```

Les clés Supabase (URL et clé publishable) sont déjà dans le fichier `.env` du projet : le build les embarque automatiquement.

## 3. iOS : construire et envoyer

```bash
eas build --platform ios --profile production
```

- EAS te demande de te connecter avec ton **identifiant Apple** : réponds oui à tout ce qu'il propose (certificats, profils). Il les crée pour toi.
- Le build se fait dans le cloud d'Expo (environ 15 à 30 minutes).

Puis :

```bash
eas submit --platform ios --latest
```

- EAS crée la fiche de l'app dans **App Store Connect** si elle n'existe pas, et envoie le build.
- Ensuite, va sur https://appstoreconnect.apple.com → Mes apps → Prière Box, et remplis la fiche (section 5 plus bas), ajoute les captures, choisis le build, puis **Soumettre pour vérification**.
- L'examen prend en général 1 à 2 jours. Pour une sortie le **25 décembre**, soumets au plus tard le 21 ou le 22 décembre et choisis « Publier manuellement » pour appuyer sur le bouton le jour J. Attention : Apple ferme parfois les soumissions quelques jours autour de Noël.

## 4. Android : construire et envoyer

```bash
eas build --platform android --profile production
```

Le résultat est un fichier `.aab`. Télécharge-le depuis le lien affiché à la fin.

**La première fois, l'envoi se fait à la main** (Google l'exige) :
1. Play Console → **Créer une application** → nom « Prière Box », langue Français, Application, Gratuite.
2. Menu **Tests → Tests fermés** → créer une version → importer le fichier `.aab`.
3. Ajoute **au moins 12 testeurs** (leurs adresses Gmail), qui doivent accepter l'invitation et garder l'app installée **14 jours d'affilée**. C'est obligatoire pour un compte personnel créé récemment.
4. Après 14 jours, demande l'accès à la **Production** dans le tableau de bord, puis publie.

Pour les versions suivantes, `eas submit --platform android --latest` fonctionne, une fois une clé de compte de service Google configurée (EAS l'explique quand tu lances la commande).

## 5. La fiche des stores

### App Store (Apple)

- **Nom** (30 car. max) : `Prière Box`
- **Sous-titre** (30 car. max) : `Ton bol de prière quotidien`
- **Catégorie** : Style de vie (secondaire : Livres ou Éducation)
- **Mots-clés** (100 car. max, séparés par des virgules) :
  `prière,chrétien,bible,foi,dieu,jésus,église,défi,verset,dévotion,louange,évangile,spirituel,exaucé`
- **Texte promotionnel** (170 car. max) :
  `Dépose tes sujets dans ton bol, prie 2 minutes avec Dieu, relève les défis du mois et célèbre chaque prière exaucée.`
- **URL de confidentialité** : le lien public de la page de politique de confidentialité
- **URL d'assistance** : la même page (elle affiche l'adresse `jyvproduction@yahoo.com`)
- **Classification par âge** : réponds « Non » partout, **sauf** aux questions sur la messagerie et le contenu créé par les utilisateurs : réponds « Oui » (salons de prière). Apple calcule l'âge lui-même.
- **Confidentialité de l'app** (« App Privacy ») : données collectées = Adresse e-mail, Nom, Autre contenu de l'utilisateur ; toutes **liées à l'identité**, utilisées pour **Fonctionnalités de l'app**, **pas de suivi**.
- **Informations pour la vérification** : crée un compte de test dans l'app (ex. une adresse e-mail à toi dédiée) et donne l'e-mail et le mot de passe à Apple dans ce champ. Apple l'exige car la connexion est obligatoire.

### Google Play

- **Nom** (30 car. max) : `Prière Box`
- **Description courte** (80 car. max) : `Ton bol de prière, tes défis du mois et ta journée avec Dieu.`
- **Catégorie** : Style de vie
- **Bannière** : `banniere-1024x500.png` ; **Icône** : `icone-512.png`
- **Sécurité des données** : données collectées = Adresse e-mail, Nom, Autres contenus générés par l'utilisateur ; chiffrées en transit ; l'utilisateur peut demander leur suppression (dans l'app) ; non partagées.
- **Classification du contenu** : remplis le questionnaire (aucune violence, etc.), et réponds « Oui » à la question sur les échanges entre utilisateurs (salons de prière).
- **Public cible** : 13 ans et plus (plus simple que de viser les enfants).
- **Accès à l'application** : donne le même compte de test qu'à Apple.

### Description longue (les deux stores)

```
PRIÈRE BOX par JYV : ta vie de prière, chaque jour.

Écris tes sujets de prière, dépose-les dans ton bol, puis laisse l'application en tirer un au hasard. Prends 2 minutes avec Dieu, et regarde ta foi grandir jour après jour.

ÉCRIS ET DÉPOSE
• Jusqu'à 70 sujets de prière, classés par familles : santé, famille, travail, vie spirituelle, évangélisation, caractère…
• Une animation douce : ton papier plié tombe dans le bol.
• La loupe te permet de relire tous tes sujets déposés.

PRIE
• Appuie sur « PRIÈRE » : un sujet est tiré au hasard.
• Un minuteur de 2 minutes t'accompagne.
• 1 sujet de prière = 1 point (9 points maximum par jour).

CÉLÈBRE
• Quand Dieu exauce, marque ta prière « exaucée » et garde une trace de Sa fidélité.

RELÈVE LES DÉFIS DU MOIS
• Chaque mois, tourne la roue : 36 défis spirituels et des bonus cachés.
• Accepte, accomplis, gagne des points.

SUIS TA JOURNÉE
• Prière, lecture de la Bible, louange, jeûne, évangélisation… coche chaque jour ce que tu as vécu avec Dieu.
• Le parcours de la Nouvelle Naissance : repentance, baptême d'eau, baptême du Saint-Esprit.

GRANDIS
• 16 niveaux, du « Débutant » au « Vétéran engagé ».
• Personnalise ton avatar, ton fond d'écran, ton contenant et ta mélodie.

TES DONNÉES T'APPARTIENNENT
• Aucune publicité, aucun suivi.
• Exporte tes données ou supprime ton compte à tout moment.

« Priez sans cesse. » 1 Thessaloniciens 5:17
```

## 6. Avant de soumettre : vérifier

- [ ] Le dépôt GitHub est passé en **privé**.
- [ ] Tous les scripts SQL (`supabase/migrations/`) ont été exécutés dans Supabase, dans l'ordre des numéros. `0011_droits_tables.sql` corrige l'erreur 42501 (accès refusé aux tables).
- [ ] Le lien public de la politique de confidentialité s'ouvre bien dans une fenêtre de navigation privée.
- [ ] Un compte de test existe et fonctionne.
- [ ] Tu as testé l'app une dernière fois avec `npx expo start`.

## 7. Points d'attention pour la revue

### Salons de prière (chat entre utilisateurs)

Apple (règle 1.2) et Google (« Contenu généré par l'utilisateur ») exigent des protections. L'app contient : une charte à accepter avant d'entrer, un filtre de mots et de liens, le signalement d'un message, d'un sujet ou d'une personne, le blocage, et le retrait d'une personne par l'hôte. **Il te reste à faire :**

- **Indiquer l'e-mail de contact `jyvproduction@yahoo.com`** sur la fiche Google Play (« Coordonnées ») et dans les informations de contact d'App Store Connect. Il est déjà affiché dans l'app (Paramètres > Aide, charte, confidentialité). Relève cette boîte régulièrement.
- **Lire les signalements régulièrement**, idéalement chaque jour : Supabase > Table Editor > `room_reports`. Coche `handled` quand c'est traité.
- **Exclure une personne des salons** si le signalement est fondé : ajoute une ligne dans `room_bans` avec son `user_id` (colonne `reported_id` du signalement).
- **Lever une exclusion automatique** (propos inappropriés dans le chat) : dans la table `room_sanctions`, supprime la ligne de la personne (`user_id`). Son compteur repart alors de zéro.
- **Compléter le filtre** si besoin : ajoute des mots en minuscules et sans accents dans `moderation_words`.
- **Partager la page de confidentialité par lien public** : elle contient déjà la partie sur les salons et l'e-mail de contact.
- **Expliquer les salons à Apple** dans les informations pour la vérification, avec un **deuxième compte de test** pour qu'ils puissent essayer à deux.

### Le reste

- La suppression du compte depuis l'application est obligatoire chez Apple : elle est dans **Avatar → Mes données personnelles**.
- Les notifications ne sont demandées que lorsque l'utilisateur active un rappel.
- Les mélodies et sons sont des créations originales générées pour l'application (`scripts/`), sans droits tiers.
- Les captures fournies sont des visuels de présentation fidèles aux écrans de l'app. Si Apple les refuse, remplace-les par de vraies captures prises sur ton iPhone (bouton latéral + volume haut) : elles font directement la bonne taille.
