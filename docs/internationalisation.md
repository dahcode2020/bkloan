# Site multilingue — FR / EN / DE / ES

## Périmètre livré

Le français reste la langue par défaut. L’anglais, l’allemand et l’espagnol sont proposés par quatre drapeaux circulaires (France, Royaume-Uni, Allemagne et Espagne) dans le coin inférieur droit. Cette commande unique reste disponible sur l’accueil, le portail d’accès, le dossier public, les pages juridiques et l’espace client, sans occuper leurs en-têtes ni se répéter dans le pied de page. Le drapeau actif est entouré d’orange. Chaque bouton possède un nom accessible, une infobulle et une cible tactile de 44 px. Les drapeaux sont des fichiers SVG locaux, sans dépendance externe ; la commande est masquée à l’impression.

- Accueil : navigation, solutions, contenus animés, simulateur, FAQ, pied de page et libellés d’accessibilité.
- Accès : connexion client/administrateur, inscription, récupération et nouveau mot de passe ; messages applicatifs de validation et d’erreur, contrôles MFA et anti-robot.
- Espace client : les 13 rubriques, recherche de navigation, formulaires, états applicatifs, historique, suivi administratif des retraits, documents, profil, sécurité et démonstration en lecture seule.
- Documents : simulation et demande de financement PDF, relevé/reçu interne PDF, CSV et fichier Excel XML existant. Les libellés et nombres suivent la langue active ; les valeurs métier, identifiants et protections contre l’injection CSV/XML sont conservés.
- Notifications : traduction d’affichage des notifications système reconnues par leur événement et leur titre généré. Les messages libres, notices rédigées par l’équipe, noms, coordonnées, références et données privées ne sont pas traduits automatiquement. Les anciennes notifications sans métadonnée d’événement restent telles quelles. Les échanges privés restent dans la langue de leur auteur.

Cette livraison concerne le site public et le parcours client, pas la traduction intégrale du back-office de gestion. Les emails du fournisseur d’identité et les emails transactionnels sortants gardent leurs modèles actuels ; leur personnalisation distante n’a pas été effectuée.

## Fonctionnement et confidentialité

- `lib/i18n/messages.json` est la **source unique** : clé française puis traductions `[anglais, allemand, espagnol]`. Le catalogue contient 1 439 entrées à la livraison.
- `lib/i18n/core.ts` centralise langues autorisées, traductions et formats `Intl`. Les nouveaux textes interpolés doivent utiliser des paramètres explicites ; le rapprochement des anciens modèles est linéaire, sans regex à retour arrière. Aucune traduction HTML exécutée ni service de traduction externe.
- `getI18n()` valide la préférence au rendu serveur, y compris pour `html.lang` et les métadonnées des pages concernées.
- `LanguageProvider` actualise l’interface sans rechargement, puis mémorise le choix par une action serveur. Les formulaires locaux ne sont pas réinitialisés par le changement de langue. Le composant de présentation Sécurité utilise le même contexte ; les contrôles d’identité restent exclusivement côté serveur.
- Cookie `hf_locale` à la racine, un an, `httpOnly`, `SameSite=Lax`, `Secure` en production. Il contient uniquement `fr`, `en`, `de` ou `es`, et n’accorde aucun accès. Une valeur invalide est rejetée ; le français est utilisé si le cookie n’est pas valide.
- `/demande` reste local : pas d’enregistrement en base, pas d’envoi silencieux, pas de stockage persistant des champs. Le changement de langue ne transmet que la préférence. L’adresse destinataire reste non configurée et le bouton d’envoi reste désactivé. PDF, impression et pièce jointe manuelle sont inchangés.
- Aucun changement de schéma ni installation de base distante requis. Les règles MFA, activation client et accès administrateur restent inchangées.

## Maintenance

1. Ajouter la copie française et les trois traductions dans `messages.json`, puis utiliser `tr()` uniquement sur du texte applicatif. Ne pas passer noms, références, coordonnées ou messages privés à ce traducteur.
2. Utiliser les valeurs canoniques existantes pour les `value` des options ; traduire seulement le libellé affiché. Utiliser `intlLocale` pour les nombres et dates affichés.
3. Exécuter `node scripts/i18n/inventory.cjs` : inventaire des références et export TSV échappé dans `.cache/i18n/`. Cet outil est en lecture seule et ne reconstruit jamais le catalogue à partir d’un ancien inventaire. Certaines entrées sont utilisées dynamiquement et peuvent ne pas avoir de référence littérale détectable.
4. Exécuter les tests, le contrôle TypeScript, la compilation et la recette navigateur ci-dessous. Vérifier les longues traductions allemandes/espagnoles sur petit écran et les PDF générés après toute modification de contenu.

## Vérifications locales du 30 novembre 2026

- `npm test` : **260 tests réussis**, dont 14 tests de localisation.
- `npm run typecheck` et `npm run build` : réussis.
- `npm audit --json` : aucune vulnérabilité signalée.
- `scripts/i18n/browser-check.cjs` sur le build de production local : **4 langues × 7 pages publiques/d’accès/juridiques**, modes connexion/inscription/récupération/administration, **13 rubriques client**, dialogue de retrait, largeurs **320 / 375 / 1 366 px**. Aucun débordement horizontal ni erreur JavaScript détecté ; aucun texte français connu du catalogue laissé non traduit sur les surfaces contrôlées.
- Drapeaux : un seul groupe de quatre boutons, fichiers chargés et position dans le coin inférieur droit validés sur les pages contrôlées aux trois largeurs. Activation au clavier validée.
- Action réelle de changement de langue : cookie et persistance après navigation/rechargement validés ; champ privé du dossier conservé mais absent des requêtes émises.
- Régression locale : CSP à nonce et protections d’accès, interface client/admin, parcours local de demande avec téléchargement PDF, illustrations et animations verticales : réussis.

Ces résultats sont des contrôles locaux, pas une certification linguistique ou bancaire, ni une recette des connexions Auth/MFA/email/Bolt en production. Le contrôle de texte du navigateur détecte la copie connue du catalogue ; il ne remplace pas une relecture humaine exhaustive des traductions.

### Rejouer la recette navigateur

Sur un système Linux compatible Chromium, installer des dépendances de recette isolées (non requises en production) :

```sh
npm install --prefix .cache/i18n-browser --no-save playwright@1.65.2 @sparticuz/chromium@158.0.0
npm run build
npm start -- --port 3001
```

Dans un second terminal :

```sh
PLAYWRIGHT_MODULE="$PWD/.cache/i18n-browser/node_modules/playwright" \
CHROMIUM_MODULE="$PWD/.cache/i18n-browser/node_modules/@sparticuz/chromium/build/index.js" \
node scripts/i18n/browser-check.cjs
```

Les bibliothèques système nécessaires à Chromium doivent être installées sur l’hôte. `I18N_BASE_URL` permet de choisir une autre URL de recette (par défaut `http://127.0.0.1:3001`). Le script utilise uniquement des données synthétiques et conserve son rapport dans `.cache/i18n/browser-evidence.json`, hors Git. Les indicateurs désactivant la sécurité web du navigateur sont explicitement exclus.

La popup d’association de cartes de simulation (numéro complet synthétique, CVV de simulation, couleur) et l’aperçu temporisé client/admin sont également traduits dans les quatre langues ; voir [cartes personnelles](client-cards.md).
