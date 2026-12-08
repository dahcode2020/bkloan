# Cartes personnelles — association masquée et aperçu temporaire

## Parcours client

Dans **Mes cartes**, un client peut déclarer une référence de sa propre carte :

- banque/émetteur ;
- quatre derniers chiffres uniquement ;
- mois et année d’expiration ;
- devise (EUR, CHF, USD, CAD, GBP).

Le titulaire est repris **côté base** du profil vérifié de l’utilisateur connecté. Le formulaire ne permet pas de choisir un autre titulaire, propriétaire, état ou mode de carte. La référence appartient au profil client et reste disponible dans ses sessions ultérieures ; elle n’établit pas de liaison de paiement avec ses poches comptables internes.

Les cartes existantes renseignées par l’administration restent conservées et consultables. L’aperçu n’affiche par défaut que la référence à quatre chiffres et la devise. Un clic ou la touche Entrée ouvre une fenêtre contenant le titulaire, l’émetteur, l’échéance, la devise, le statut de la fiche et les quatre derniers chiffres.

### Aperçu d’une minute

- Le délai est de **60 secondes à partir de chaque ouverture**, puis la fenêtre se ferme automatiquement et ses informations sont retirées du DOM.
- Le décompte utilise une échéance absolue, pas une simple décrémentation : les minuteries retardées ou le retour sur un onglet ne prolongent pas volontairement l’affichage.
- Le client peut masquer les informations plus tôt par **Masquer maintenant** ou **Échap**, puis rouvrir un nouvel aperçu de 60 secondes.
- La fermeture restitue le focus au bouton d’aperçu. Les minuteries et écouteurs sont nettoyés à la fermeture ou au départ de la rubrique. Aucun état d’affichage n’est conservé dans le stockage du navigateur.
- Le dialogue est masqué à l’impression. Les textes et messages sont disponibles en FR/EN/DE/ES.

**Limite importante :** ce délai est une protection d’affichage, pas un coffre-fort ni une révocation d’accès aux données déjà reçues par le navigateur. Le modèle de lecture privé contient toujours les métadonnées masquées de la carte ; il ne contient jamais de numéro complet ou de cryptogramme. Le délai ne peut empêcher une capture d’écran, une copie ou une consultation des données déjà reçues par un client autorisé.

## Absence de paiement et de données de carte complètes

Cette fonctionnalité enregistre une **déclaration**, sans vérification bancaire de propriété ni de validité. Elle n’émet, n’active et ne bloque aucune carte bancaire, ne débite rien et ne raccorde aucun prestataire de paiement.

Aucun champ de numéro complet, CVV/CVC/cryptogramme ou PIN n’est créé. Les quatre derniers chiffres ne sont pas un numéro de carte utilisable. Les validations serveur et SQL refusent les champs inattendus (notamment PAN, CVV, PIN, propriétaire ou statut), les quatre derniers chiffres mal formés, les longues suites numériques dans le nom de l’émetteur et les dates expirées/incohérentes. Les données libres ne doivent jamais servir à saisir des secrets.

Une future association d’un véritable moyen de paiement nécessiterait un prestataire adapté et ses champs hébergés/tokenisés, sans faire transiter les données complètes de carte par cette application. Rien de tel n’est ajouté ici.

## Contrôles d’accès et limites

- Identité CLIENT confirmée, profil `active`, KYC `verified` et session `aal2` obligatoires côté SQL.
- L’UID provient exclusivement de `auth.uid()` ; aucune clé de service ni identité ADMIN n’est utilisée pour la soumission client.
- Tables privées : RLS et interdiction des accès directs inchangées. Seule la RPC `client_card_associate(jsonb,uuid)` est ouverte au rôle `authenticated` ; elle est fermée à `anon`, `public` et `service_role`.
- Liste blanche stricte des cinq champs, validations applicatives et SQL indépendantes, sérialisation par verrou de profil.
- Idempotence par utilisateur et référence de requête. Rejeu identique sans deuxième carte ; réutilisation avec un autre contenu refusée. La commande n’enregistre que les cinq métadonnées autorisées.
- Référence identique déjà présente et non archivée : refus. Maximum dix références non archivées et cinq nouvelles associations par heure. L’administration peut gérer l’état de la fiche via ses contrôles existants ; le statut interne n’agit pas chez l’émetteur.
- Aucune écriture financière, aucun changement de solde ni activation automatique du profil. Les notifications système existantes de fiche carte continuent de s’appliquer.
- Démonstration : consultation synthétique permise, formulaire d’association désactivé et aucune transmission.

## Activation de la base

Le contrat principal reste **v9**. La migration additive :

`supabase/client-migrations/202611300011_client_card_association.sql`

s’applique dans le projet **CLIENT**, après 002 → 010. Elle ajoute la provenance `admin`/`client`, la RPC d’association et la capacité `self_card_association: true`. Les anciennes fiches reçoivent la provenance `admin`.

Le kit d’installation neuve Bolt généré par `npm run db:prepare:bolt` comprend désormais 002 → 011. Son contrôle vérifie aussi la présence de la capacité et les droits de la RPC. Les anciennes bases v9 sans 011 restent lisibles, mais le formulaire et l’action d’association restent désactivés/refusés. Le portail doit toujours être activé par `CLIENT_PORTAL_ENABLED=true` et disposer de l’identité client configurée. Aucun nouveau secret ni service externe n’est requis pour des références masquées.

**La migration n’a pas été appliquée sur une base distante dans cette livraison.** L’application locale des migrations dans PostgreSQL embarqué ne vaut pas recette de l’identité ou du déploiement en production.

## Recette locale du 30 novembre 2026

- `npm test` : **257/257 réussis**, avec validation de champs, règles de délai, rendu masqué dans quatre langues, RPC sur PostgreSQL embarqué, refus de rôles non autorisés, MFA, KYC, statut/email, isolement des clients, idempotence, doublons, quotas et absence d’écriture financière.
- `npm run typecheck` et `npm run build` : réussis.
- `npm audit --json` : aucune vulnérabilité signalée.
- `scripts/cards/browser-check.cjs` : quatre langues, écrans 320/375/1 366 px, ouverture clavier, focus modal, lecture seule, fermeture Échap, réouverture, aucun détail dans le DOM avant ouverture, aucun envoi lors de la consultation, **vraie attente de 60 secondes**, simulation de minuterie retardée et masquage automatique.
- `scripts/i18n/browser-check.cjs` : parcours public/client multilingue et confidentialité du dossier public conservés.

Pour rejouer la recette navigateur, utiliser les mêmes dépendances et variables `PLAYWRIGHT_MODULE`, `CHROMIUM_MODULE`, `I18N_BASE_URL` que dans [la recette multilingue](internationalisation.md), puis lancer :

```sh
node scripts/cards/browser-check.cjs
```

Elle prend au moins une minute. Son rapport synthétique est écrit dans `.cache/cards/browser-evidence.json`, hors Git. Aucun email réel ni débit n’est effectué.
