# Espaces client et admin — finition apple-design

Skill demandé installé dans le projet via `npx skills add emilkowalski/skills --skill apple-design --yes`. Source et révision sont dans `skills-lock.json`. Les deux copies installées et le lien local Claude sont conservés ; aucune installation globale ni clé n’est nécessaire.

## Applications concrètes

- Typographie système à tailles hiérarchisées, interlettrage resserré uniquement pour les titres, montants à chiffres tabulaires et textes secondaires plus lisibles.
- Palette HelvetiaFlow préservée : orange légèrement assombri pour les petits libellés blancs (contraste supérieur à 4,5:1), cartes de solde anthracite et surfaces claires.
- Navigation client claire et navigation admin structurelle plus dense ; barres d’outils translucides uniquement lorsqu’elles restent au-dessus d’un contenu qui défile. Pas de verre empilé ni de décor animé permanent.
- Contrôles tactiles confortables, feedback immédiat `:active`, focus clavier visible, lien d’évitement côté client et tableaux défilants accessibles au clavier.
- Entrées de contenu verticales de 6 px au ressort sans rebond. Nettoyage lors de la navigation, aucune temporisation de saisie, aucun verrouillage des actions ; le HTML serveur reste visible sans JavaScript. Les styles de transformation sont retirés une fois au repos pour éviter les calques composites permanents et les conflits avec les fenêtres natives.
- Préférences indépendantes : réduction des mouvements (y compris changement en cours de session), réduction de transparence et contraste renforcé. Les menus natifs et boîtes de dialogue gardent leur comportement clavier.

## Périmètre

`app/workspace-design.css` est chargé globalement mais limité par `.hf-workspace`, `.hf-auth` et `.portal-auth`. Les classes s’appliquent aux vrais espaces et aux démonstrations en lecture seule. `WorkspaceMain` est uniquement une présentation de `<main>` : aucune modification de l’authentification, des autorisations, de la conservation des données, du registre, des retraits, des codes ou des RPC. Aucune migration ni configuration supplémentaire.

Pas de balayage ou de geste caché ajouté aux opérations financières : les actions sensibles restent des boutons explicites et accessibles. Pas d’images, de dépendance supplémentaire d’animation ou de police distante ; Framer Motion était déjà présent.

## Vérification

`npm run typecheck`, `npm test`, `npm run build`. Recette navigateur client/admin sur desktop et mobile, navigation, formulaires, démonstrations sans écritures, contrôle des préférences d’accessibilité, puis régression des parcours photo/KYC et retraits dans l’environnement isolé à Auth/Resend simulés. Aucun test local ne vaut déploiement ni validation des prestataires réels.
