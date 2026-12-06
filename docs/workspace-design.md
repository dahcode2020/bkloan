# Espaces HelvetiaFlow — tableau de bord SaaS

## Direction retenue

Connexion, espace client et administration utilisent la palette de la page principale : orange **#FD640F**, encre **#1B1A1B**, blanc et gris clair **#F5F6FA**. Le brief éducatif est interprété uniquement pour sa composition : aucun cours, mentor ou violet ne remplace les fonctions financières.

- Inter déjà hébergé dans le projet ; pas de chargement de police distant.
- Navigation blanche, surfaces opaques, cartes de 20–24 px, ombres discrètes ; aucun verre ni mode sombre. Dégradés réservés aux bannières d’accueil.
- Orange associé à du texte encre ; orange assombri pour les petits textes sur fond clair et les indications de focus.
- Bannières financières, soldes séparés par devise, graphiques et rail de synthèse sur grand écran ; disposition empilée et navigation repliable sur mobile.
- Synthèse basée uniquement sur les demandes et événements chargés. Un registre vide produit zéro, jamais des valeurs d’objectif inventées. Le pourcentage représente uniquement les demandes au statut « completed », pas une progression bancaire ou un score d’identité.
- Recherche **locale des rubriques uniquement** : accents ignorés, sélection par flèches/Entrée ou clic, fermeture par Échap/perte de focus. Aucune donnée financière recherchée, requête distante ni conservation de saisie.
- Icônes Lucide ; composants Button/Card locaux selon la composition shadcn/ui (Radix Slot, class-variance-authority, clsx/tailwind-merge).

## Accessibilité et périmètre

`app/workspace-design.css` est chargé globalement mais limité aux classes des espaces privés, de leurs démonstrations et de la page portail. La page principale et le formulaire public ne sont pas modifiés.

Focus clavier, liens d’évitement, tableaux accessibles, graphiques avec détail textuel, dialogues natifs et préférences de mouvement/contraste sont conservés. `WorkspaceMain` utilise une entrée verticale de 6 px sans rebond et retire les styles de transformation une fois au repos. Pas de calques de flou/composition permanents.

Aucune modification des actions serveur, autorisations, RPC, migrations, codes de retrait, activation, KYC, documents ou règles comptables. Les soldes restent des écritures internes, jamais une preuve de fonds bancaires. L’absence de configuration conserve les formulaires verrouillés ; les démonstrations restent en lecture seule. Aucun nouveau service ni variable d’environnement requis.

Le skill apple-design précédemment demandé reste installé dans le dépôt ; sa recommandation de chrome translucide est volontairement remplacée par la consigne plus récente de surfaces opaques.

## Vérification

`npm run typecheck`, `npm test`, `npm run build`. Tests unitaires des synthèses, bornes mensuelles UTC, classes UI et garde-fous visuels. Recette navigateur desktop/mobile : connexion, sélection client/admin, inscription verrouillée, recherche clavier et clic, navigation des démonstrations, tableaux, préférences d’accessibilité et dialogue de suivi. Régression photo/KYC/retraits dans l’environnement isolé aux prestataires simulés.

Les vérifications locales ne valent ni déploiement, ni migration distante, ni validation des prestataires réels.

## Harmonisation de la palette — référence du bouton fournie

L’orange de la capture a été échantillonné : **#FD640F** (fond **#F5F6FA**, texte **#1B1A1B**). Les couleurs décoratives sont désormais centralisées dans des variables communes aux connexions et aux espaces client/admin :

| Rôle | Couleur |
| --- | --- |
| Orange principal, actions et sélection de navigation | `#FD640F` |
| Survol des actions | `#E95700` |
| Éclaircissement des bannières | `#FF853F` |
| Fond neutre des icônes et informations | `#EEF0F3` |
| Bordures secondaires et deuxième série des graphiques | `#DDE0E5` |
| Orange foncé pour petits textes et focus accessibles | `#A33A00` |
| Texte principal / secondaire | `#1B1A1B` / `#65656B` |
| Fond / surfaces / bordures neutres | `#F5F6FA` / blanc / `#E7E7EB` |

Les bannières reprennent l’orange plutôt que des mélanges beige/brun. Leurs CTA secondaires sont blancs pour rester distincts. Les boutons principaux de formulaires utilisent le même orange que « Nouveau virement », avec texte anthracite (pas blanc). Les icônes décoratives utilisent un fond gris neutre avec un accent orange foncé lisible. Rouge et vert restent réservés aux erreurs, avertissements sensibles et états de succès existants ; aucun statut n’a changé de sens. Mise en page et comportements inchangés.

Les tests de palette contrôlent les couleurs de référence et des contrastes de texte d’au moins 4,5:1 sur les combinaisons utilisées.

### Ajustement après référence du fond pêche

La seconde capture correspond exactement à `#FFF0E6`. Cette teinte et les bordures pêche associées ont été retirées au profit du gris neutre **#EEF0F3**, avec des bordures **#DDE0E5**. Ces surfaces utilisent désormais les tokens `--hf-surface-muted` et `--hf-muted-border` : icônes, badges de synthèse, informations, aperçus de cartes et états de survol. L’orange principal, les bannières, les cartes blanches, les états d’erreur/succès, la mise en page et les comportements sont inchangés.

### Références de cartes et boutons indisponibles

Les fiches de cartes utilisent un composant dédié `CardReference` : objet anthracite, filet et pastille orange, lettrage blanc, motif géométrique discret, hiérarchie compacte pour l’émetteur, les quatre derniers chiffres, le titulaire et l’échéance. La mention « Référence déclarée » et la légende « Fiche interne · sans émission » distinguent clairement ce visuel d’un instrument émis par HelvetiaFlow. Aucun logo de réseau, puce, NFC, numéro complet, PIN ou CVV n’est ajouté. Les états enregistré/suspendu/archivé restent ceux du registre ; les explications et consignes concernant l’émetteur restent visibles. Pas de dégradé ni d’animation décorative. Adaptation aux petits écrans et noms longs sans troncature des données.

Le fond pêche résiduel des boutons provenait de deux opacités superposées : celle du fieldset désactivé et celle du bouton orange. Les formulaires désactivés ne sont plus délavés dans leur ensemble ; leurs champs et boutons utilisent explicitement les fonds gris neutres opaques de la palette. Les boutons disponibles restent orange. Aucun contrôle `disabled`, verrouillage de démonstration, état d’attente ou contrôle d’autorisation n’est supprimé. La règle couvre aussi les connexions et les formulaires admin pour éviter le même défaut ailleurs.

### Visibilité des mots de passe

Le composant partagé `PasswordField` remplace le lien souligné par un bouton œil dans le champ, avec cible de 40 px, focus visible, libellé « Afficher/Masquer le mot de passe », `aria-pressed`, `aria-controls` et label associé par identifiant unique. Le bouton est de type `button` : il ne soumet pas le formulaire. Chaque champ, y compris la confirmation, conserve son propre état et son autocomplete initial. Client, admin et réinitialisation utilisent la même présentation ; les fieldsets désactivés le restent. Aucune journalisation, conservation ou transmission supplémentaire du mot de passe.

Pour le renouvellement des références internes, voir [la migration 010](random-internal-references.md).

### Grille de plateforme entièrement illustrée

Chacune des huit cases a désormais une image de fond pleine taille (`fill` / `object-cover`). Les deux photographies existantes restent en place. Six nouveaux visuels générés illustrent l’accès personnel, le financement de projets, l’investissement, les équipements en crédit-bail, les documents et l’administration. Fichiers WebP locaux, environ 510 Ko pour les six réunis, sans téléchargement vers un service tiers au chargement de la page. Les images des liens sont décoratives (`alt` vide), le thème étant déjà porté par le titre ; la mention de génération reste visible sous la grille.

Les liens, titres, descriptions et restrictions ne changent pas. Les légendes sont dans des panneaux blancs opaques pour rester lisibles indépendamment de la photographie ; aucun verre ni voile pêche au survol. Les animations restent verticales. L’épinglage des deux rangées est réservé aux écrans d’au moins 900 px de haut : sur les fenêtres courtes et sur mobile, les cases restent dans le flux pour ne couper ni images ni descriptions. Mode sans JavaScript et réduction des mouvements conservés.
