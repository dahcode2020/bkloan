# Cartes de simulation — design, popup et accès client/admin

## Périmètre actuel

La demande utilisateur porte désormais sur des **cartes de simulation**, accessibles au client connecté qui les ajoute et au back-office autorisé. Le design de référence fourni est repris : fond uni, grand arrondi, filet orange à gauche, marque HelvetiaFlow, pastille de devise et cercles décoratifs. Quatre fonds sont proposés : anthracite, bleu nuit, vert forêt et prune. Le même composant est utilisé côté client et admin.

Les anciennes fiches masquées créées par l’administration ou via la migration 011 sont conservées. Aucun numéro complet réel, CVV réel ou PIN n’est ajouté à ces anciennes fiches.

## Association dans une popup

Le bouton **Associer une carte**, dans l’en-tête de la rubrique Mes cartes, ouvre une fenêtre modale. Il n’y a plus de formulaire d’ajout affiché directement sous les cartes.

Champs :

- émetteur déclaré ;
- **numéro de simulation complet de 16 chiffres, obligatoirement préfixé par `0000`** ;
- **CVV de simulation de trois chiffres** ;
- mois/année d’expiration ;
- devise et couleur ;
- confirmation explicite du caractère fictif des données.

Exemple synthétique : `0000 0000 1234 4242`, CVV de simulation `123`. Le préfixe non bancaire `0000` empêche l’utilisation d’un véritable numéro de carte de réseau. Les vrais numéros de carte, y compris ceux ressemblant à des numéros de test de prestataires, ne sont pas acceptés par ce formulaire ou par sa RPC. Le titulaire et le propriétaire proviennent du profil vérifié et du JWT, jamais de champs modifiables.

Les contrôles sont appliqués côté interface, action serveur et SQL. La popup possède un titre accessible, une fermeture par bouton ou Échap, un confinement natif du focus et une restitution du focus à son bouton d’ouverture. Les champs sont démontés à la fermeture. La visite publique de démonstration reste **en lecture seule** : la popup peut être consultée mais aucune carte n’y est enregistrée.

## Aperçus et délai de 60 secondes

Le visuel fourni est utilisé directement comme aperçu cliquable, côté client et admin. Avant ouverture, il affiche les métadonnées déclaratives (titulaire, émetteur, échéance, devise, quatre derniers chiffres), mais **pas le numéro de simulation complet ni le CVV de simulation**.

Un clic ou Entrée ouvre un dialogue de consultation affichant ces données de simulation complètes pendant **60 secondes**. Le client ou l’administrateur peut masquer plus tôt les données par Échap ou **Masquer maintenant**, puis rouvrir une nouvelle minute. Le décompte utilise une échéance absolue et vérifie aussi le retour sur l’onglet ; une minuterie retardée ne prolonge pas volontairement l’affichage. Les écouteurs/minuteries sont nettoyés à la fermeture ou au départ de la rubrique. Le dialogue n’est pas imprimé.

Le délai est une **protection d’affichage**, pas un coffre-fort : le navigateur autorisé reçoit déjà les données de simulation dans son modèle privé. Une capture d’écran ou l’inspection des données reçues reste possible. Aucun mécanisme de paiement, émission, contrôle bancaire ou débit n’est ajouté.

## Accès et persistance

- Le client connecté ajoute uniquement à son propre profil (`auth.uid()`), avec email confirmé, profil actif, KYC vérifié et session `aal2`.
- Les cartes persistent dans le projet CLIENT et sont relues dans son espace. Le snapshot client reste filtré sur son UID ; un autre client ne les voit pas.
- Le snapshot admin existant expose ces cartes aux seuls intervenants autorisés du pont ADMIN/CLIENT, y compris le rôle d’audit en consultation. La fiche indique le titulaire/client ; le même aperçu temporisé permet d’en consulter les détails de simulation.
- Les tables restent privées avec RLS et sans privilège direct client. La nouvelle RPC `client_fictional_card_associate(jsonb,uuid)` n’est ouverte qu’à `authenticated`, pas à `anon`, `public` ou `service_role`. Le back-office utilise son adaptateur serveur autorisé, pas cette RPC pour lire les cartes.
- Liste blanche stricte, propriétaire non paramétrable, paire numéro/CVV de simulation obligatoire, quatre derniers chiffres cohérents, palette bornée et contrôle des dates également dans PostgreSQL.
- Les limites de 011 restent applicables : dix fiches non archivées, cinq associations par heure et refus des doublons. La clé de requête est idempotente, y compris pour le numéro, le CVV et la couleur fictifs. Un rejeu ne crée ni carte ni notification supplémentaire.
- Le journal de commande contient seulement les métadonnées masquées ; les détails de simulation sont dans les colonnes dédiées de la carte. L’ajout de ces détails/couleurs ne déclenche pas une seconde notification de mise à jour.
- Aucun solde, registre financier, historique d’opération ou activation de profil n’est modifié. Les contrôles admin de statut de fiche restent indépendants de tout émetteur bancaire.

## Migration / installation

La migration additive :

`supabase/client-migrations/202611300012_fictional_cards.sql`

s’applique dans le projet **CLIENT**, après 002 → 011. Elle ajoute `fictional_number`, `fictional_cvv`, `appearance`, la contrainte de paire synthétique et la RPC dédiée. Les anciennes fiches conservent des valeurs nulles pour les deux champs fictifs et leur apparence anthracite.

Le contrat principal reste **v9**. La capacité `self_fictional_cards: true` indique la disponibilité du nouveau formulaire. Sur une base non migrée, la lecture existante reste possible mais l’enregistrement de cartes de simulation est désactivé et l’action serveur refuse la soumission. La migration 011 demeure requise par 012 ; son ancienne RPC d’association masquée ne permet toujours aucun numéro complet.

Le kit Bolt généré par `npm run db:prepare:bolt` comprend maintenant 002 → 012, ainsi que les contrôles de présence et de droits des deux RPC. `CLIENT_PORTAL_ENABLED=true` et la configuration Auth/du pont restent nécessaires. Aucune nouvelle clé ni aucun prestataire de paiement n’est requis pour des données synthétiques.

**Aucune migration distante n’a été appliquée ici.** Le push du code ne constitue pas une installation de base ni une recette Auth/ADMIN en production.

## Vérifications locales

- **260 tests réussis** : validations fictives et masquées, rendu des aperçus, délai, PostgreSQL embarqué, ownership client, accès admin autorisé et refus des autres identités/rôles, MFA/KYC/statut/email, champs supplémentaires, rejet d’un véritable format de carte, contraintes SQL, idempotence intégrale, quotas et registres financiers inchangés.
- TypeScript et compilation de production validés.
- Recette navigateur `scripts/cards/browser-check.cjs` : quatre langues, 320/375/1 366 px, aperçu au design fourni, popup d’association avec les deux champs fictifs, fermeture/focus, vraie attente d’une minute, minuterie retardée, refus des anciennes routes de démonstration administrateur (404) et aucune transmission dans la démonstration client. La consultation des cartes côté administration nécessite désormais une identité réellement habilitée ; la recette locale publique ne la valide pas.
- Recette multilingue complète conservée dans `scripts/i18n/browser-check.cjs`.

Utiliser les dépendances de navigateur et les variables décrites dans [la recette multilingue](internationalisation.md), puis :

```sh
node scripts/cards/browser-check.cjs
```

La recette prend au moins une minute. Son rapport local est dans `.cache/cards/browser-evidence.json`, hors Git. Les connexions réelles au fournisseur d’identité et à la base distante restent à recetter après installation.

### Libellés affichés

Les termes retirés à la demande de l’utilisateur sont remplacés par « de simulation » dans les libellés, messages, infobulles, textes d’accessibilité et traductions FR/EN/DE/ES. Cette modification est uniquement éditoriale : les noms techniques de colonnes/RPC, les migrations et les données privées existantes ne sont pas renommés. Les contrôles de saisie, le préfixe `0000`, la confirmation et le délai de 60 secondes sont inchangés. Aucune nouvelle migration nécessaire pour cette modification de texte.
