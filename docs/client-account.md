# Espace personnel client — socle historique version 002

> **Historique uniquement.** Les règles métier actuelles nécessitent la migration 003 et sont décrites dans [le registre intégré](integrated-platform.md). Le pont admin/client, les profils automatiques, les dépôts soumis à décision et les retraits/virements immédiats remplacent les règles de projection et les demandes de débit décrites ci-dessous. Ne pas utiliser cette procédure 002 seule pour activer le code actuel.

## Accès et périmètre livré

- `/espace-client` : landing et authentification existantes, conservées sans changement du défilement vertical.
- `/espace-client/compte` : tableau de bord privé. Sous-routes : `comptes`, `transactions`, `depots`, `retraits`, `virements`, `beneficiaires`, `cartes`, `credits`, `messages`, `profil`, `securite`.
- `/espace-client/demo` : visite publique de **Camille Exemple**, en lecture seule, bouton « Explorer l’espace de Camille ». Sans mot de passe : ce n’est pas une authentification. Exemples synthétiques, aucune donnée réelle, aucune écriture/Auth/RPC/cookie/stockage navigateur. La navigation conserve l’ouverture uniquement en mémoire React ; rechargement/quitter ferme la visite. Les formulaires restent sans effet même si leurs contrôles sont réactivés dans le DOM.

L’interface métier et ses RPC sont développées, mais **aucun projet Supabase réel, compte client, migration distante ni source financière n’a été provisionné par cette livraison**. Sans activation, l’espace privé ne remplace jamais des données manquantes par des soldes d’exemple. La démo est séparée du DAL réel.

Il s’agit d’un **portail de gestion interne**, pas d’une banque. Références INT non bancaires ; pas d’IBAN, PAN, CVV, émission de carte ni paiement externe. Les demandes enregistrées ne valent ni exécution, ni acceptation financière.

## Couverture des fonctionnalités A–L

| Rubrique | Utilisable après configuration | Limites explicites |
| --- | --- | --- |
| A. Accès | Inscription protégée existante, email/mot de passe, confirmation email, récupération, changement de mot de passe, déconnexion locale/globale, enrôlement et validation TOTP | Vérification SMS, liste détaillée des appareils, révocation individuelle et alertes de connexion non raccordées |
| B. Tableau de bord | Comptabilisé/disponible estimé par devise, références internes, mouvements récents, graphique six mois, entrées/sorties du mois, demandes en attente, notifications et raccourcis | Aucun total multidevise converti ; les entrées/sorties incluent les transferts, pas une qualification comptable de revenus/dépenses |
| C. Profil | Consultation nom/adresse/téléphone/email, statut manuel d’identité, demande de modification soumise à contrôle ; changement d’email avec mot de passe et AAL2 | Le profil ne change pas à la soumission ; téléphone non vérifié ; photo et documents désactivés |
| D. Comptes | Comptes rattachés, soldes, disponible, références internes, statuts ; demandes d’ouverture/clôture ; relevés via historique | Pas de création de compte bancaire, IBAN ou ouverture à l’inscription ; clôture demandable seulement à solde nul et sans demande financière en attente |
| E–F. Dépôts/retraits | Compte/montant/moyen déclaré/motif/confirmation, suivi, annulation d’une demande en attente | Aucun débit/crédit automatique, aucun prestataire de paiement, aucune preuve téléversée |
| G. Virements | Demande entre comptes propres ou vers un bénéficiaire interne, même devise ; ajout/modification/suppression bénéficiaires ; suivi et reçu de **mouvement comptabilisé** | Aucun SEPA/SWIFT/change, aucune preuve d’exécution pour une simple demande ; aucun débit du destinataire à la soumission |
| H. Cartes | Écran transparent de service non raccordé | Aucune demande, émission, activation, plafond ou action de blocage bancaire factice |
| I. Crédits | Liens simulateur/dossier public local, demande d’étude interne et suivi | Pas d’octroi, échéancier contractuel, prélèvement, remboursement ni dépôt documentaire |
| J. Historique | Tous les mouvements importés du client, recherche référence/ID, filtres dates/type/compte, pagination locale par 10, détail, PDF/CSV/Excel XML, reçu interne PDF | PDF non certifié bancaire ; Excel **SpreadsheetML `.xml`**, pas `.xlsx` ; exports limités à la sélection filtrée, sans troncature cachée |
| K. Messagerie | Notifications internes de demande/statut, lu/non lu, support/réclamation/signalement, réponses d’équipe provisionnées par opérateur et visibles au seul propriétaire | Pas d’email/SMS/push, pas de panneau de réponse opérateur inter-projets livré |
| L. Sécurité | AAL2 en base, contrôle de propriété, gel immédiat du profil, signalement, déconnexion globale et modification d’email renforcée | Pas de blocage d’une carte/banque externe ; pas de réactivation autonome ou récupération MFA contournant le fournisseur |

**Formulaire public inchangé :** `/demande` et le simulateur public restent locaux. Aucun dossier public n’est collecté ou automatiquement associé au compte. La demande d’étude du portail est un nouveau formulaire privé, explicitement persisté après activation.

## Deux projets, pas de rapprochement implicite par email

Le registre administrateur (`group_private`, projet ADMIN) et les identités publiques clients (projet CLIENT) restent isolés. **Ce portail n’est pas une synchronisation automatique avec le registre admin déjà livré.** Les UUID Auth des projets ne sont pas interchangeables. Ne jamais rapprocher automatiquement deux personnes par la seule égalité de leur email.

La source du portail est une **projection de consultation**, `client_private.transactions`, alimentée seulement par une console/processus de rapprochement de confiance. Les requêtes client n’y écrivent jamais. Le registre admin peut devenir sa source autoritative après développement d’un connecteur serveur contrôlé : mapping explicite identité client → membre/compte autorisé, références sources uniques, rapprochement idempotent, contrôle de cohérence et audit. Ce connecteur, l’écran de traitement des demandes par les équipes et la synchronisation continue **restent à construire**. Ne pas copier les données sandbox ou démo dans des profils internes.

Dans ce socle, un responsable autorisé utilise la console SQL sécurisée du projet CLIENT pour provisionner les profils/comptes, importer les mouvements vérifiés, traiter les demandes et publier une réponse. Il ne doit pas marquer « traitée » une demande financière avant vérification et rapprochement de l’écriture source. Un changement de statut ne crédite/débite jamais un compte. Ce workflow manuel exige une procédure opérationnelle séparée avant tout usage réel.

## Activation sécurisée

1. Suivre `docs/client-portal.md` : projet CLIENT réellement distinct, email confirmé, CAPTCHA natif, SMTP, HTTPS et callbacks exacts, politiques Auth, mots de passe, durées des jetons. Configurer aussi TOTP et la **confirmation sécurisée du changement d’email** chez le fournisseur. Ne pas partager de secret dans le chat.
2. Revoir/sauvegarder la base, puis exécuter **uniquement** `supabase/client-migrations/202611300002_client_portal.sql` dans le projet CLIENT. Le répertoire est volontairement distinct de `supabase/migrations` (registre ADMIN). Ne pas appliquer les deux migrations au même projet, ni lancer un déploiement aveugle de tous les SQL.
3. Faire inscrire/inviter et confirmer l’identité client. Adapter `supabase/client-bootstrap.example.sql` dans la console sécurisée ; il refuse un sujet absent/non confirmé ou déjà rattaché et crée un profil à contrôler et un compte **à zéro**, pas un utilisateur Auth ni un administrateur. Les données réelles ne doivent pas être commitées.
4. Contrôler l’identité par une procédure adaptée. Mettre à jour le statut manuel en base seulement après contrôle ; un changement de nom invalide automatiquement `kyc` et requiert une seconde mise à jour contrôlée pour le revalider. Ce drapeau n’est pas une certification réglementaire.
5. Configurer `CLIENT_PORTAL_ENABLED=true` côté serveur et redémarrer/redéployer. Une clé publishable/anon suffit ; aucun secret/service_role dans l’application. Ce drapeau désactive l’UI/DAL, **pas** les autorisations RPC : déprovisionner/bloquer en base pour révoquer des accès effectifs.
6. Le client s’enrôle dans Sécurité et valide son TOTP. Les demandes financières, modifications du profil et bénéficiaires exigent `aal2`, même sans facteur encore inscrit. Dès qu’un facteur est vérifié, **toute lecture métier et toute commande RPC** nécessitent AAL2. La page Sécurité reste accessible pour compléter cette vérification.
7. Avant de charger un mouvement réel : contrôler l’identité, le mapping de propriété et la référence source. L’importeur doit verrouiller les lignes `profiles` puis `accounts` dans une transaction (même ordre que les commandes), garantir les signes/cohérence/devise et le non-découvert requis par le registre source, insérer une `external_reference` unique et terminer/rejeter les demandes correspondantes dans **la même transaction**. Les montants sont des centimes entiers ; un import partiel ou un traitement de statut seul n’est pas un rapprochement.
8. Réaliser la recette réelle ci-dessous, vérifier les sauvegardes/restaurations et faire valider le périmètre juridique/confidentialité avant toute ouverture au groupe.

## Disponibilité et demandes

- Solde comptabilisé = somme exacte BigInt/bigint des mouvements autorisés importés du compte ; zéro sans mouvement. Aucun crédit à l’inscription ou à la demande de dépôt.
- Disponible **estimé du portail** = solde comptabilisé − demandes de retrait/virement encore en attente. Un compte non actif ou un profil bloqué présente un disponible nul. Ce n’est pas une réservation de fonds chez une banque. Les transferts propres peuvent apparaître à la fois en entrée et en sortie dans le graphique.
- Chaque commande verrouille le profil et, si nécessaire, le compte. La somme des débits en attente est vérifiée sous ce verrou. Référence UUID + contenu de commande = idempotence ; réutilisation différente refusée. L’annulation/rejet libère le disponible, sans supprimer le suivi.
- Une demande de virement vérifie source propriétaire/active, destination différente/active, profil destinataire contrôlé/non bloqué, même devise et propriété ou bénéficiaire préalablement ajouté. Aucun endpoint ne révèle l’identité/le solde d’un destinataire.
- Un gel bloque immédiatement les nouvelles commandes financières du portail, pas les opérations bancaires externes ni les demandes précédentes. Support, réclamation, signalement, lecture, annulation et lu restent disponibles (avec AAL2 si inscrit). Seule une procédure opérateur peut réactiver le profil.
- 30 commandes **abouties** par heure et par profil, compteur persistant sérialisé. Les tentatives refusées ne sont pas comptées : compléter impérativement par les limites Auth/passerelle/WAF distribuées.

## Protection des données et exploitation

Tables RLS dans un schéma privé sans privilèges directs pour `anon`/`authenticated`. Deux RPC publiques à `SECURITY DEFINER`, `search_path=''`, contrôlent l’email confirmé en `auth.users`, l’UID, le rattachement, AAL2, les statuts, les montants et les champs permis. Les UUID/commandes cachés du formulaire ne sont jamais une preuve d’autorisation. Aucun endpoint de lecture d’un compte par UID fourni par le navigateur.

Historique de projection et journal de commandes append-only ; demandes/notifications et messages limités au propriétaire à la lecture. Les opérateurs disposant de la console restent des utilisateurs hautement privilégiés : MFA, traçabilité, séparation des tâches, contrôles d’import et revue des accès requis. L’application ne fournit pas de circuit de double validation à cette console. Ne pas confondre ce modèle avec les invariants du registre admin.

Nom/adresse/téléphone, bénéficiaires, demandes, messages, mouvements et notifications sont persistés dans le projet CLIENT ; pas de mot de passe/QR/code TOTP dans ces tables. Le changement d’email réauthentifie sans remplacer la session AAL2 en cours. Cookies HttpOnly limités à `/espace-client`, no-store/noindex/no-referrer, iframe privée interdite ; seules les démos/landing peuvent s’intégrer à l’aperçu. Les jetons déjà émis peuvent survivre à la révocation globale jusqu’à expiration ; le gel en base bloque les nouvelles demandes même avec un tel jeton.

Photo, documents d’identité et preuves de paiement sont **désactivés** tant que stockage privé, politiques d’accès, antivirus, limites de taille/type, conservation et procédures KYC ne sont pas livrés. Ne pas coller de documents sensibles, codes ou mots de passe dans les textes libres. Les informations de confidentialité (`lib/legal.ts`) restent des projets à finaliser : responsable, bases légales, sous-traitants, transferts, conservation, droits/effacement vs obligations d’archivage, sauvegardes.

Les exports sont construits dans le navigateur à partir des seules données déjà autorisées. PDF avec polices locales NotoSans et pied de page Helvetia sur chaque page ; montant en centimes exact, devises séparées. CSV neutralisé contre les formules ; SpreadsheetML déclare les cellules comme chaînes pour ne pas exécuter de formules/perdre de précision. Les téléchargements, impressions et copies deviennent des données confidentielles sous le contrôle de l’utilisateur.

Le snapshot retourne tous les mouvements/demandes du client (pas de limite silencieuse) ; pagination et filtres sont locaux. Prévoir pagination serveur/cursor, filtrage et export en flux avant des historiques volumineux. Ce socle vise un petit groupe, pas une plateforme bancaire à haut volume.

## Vérifications et reste à recetter

Recette locale : tests TypeScript/modèle/exports et migration réellement exécutée avec PostgreSQL PGlite ; identités absentes/non confirmées, anonyme, accès directs privés refusés, isolement A/B, comptes zéro, contraintes MFA/KYC, demandes réservées et idempotentes, compte tiers/devise/cible incorrects, champs forgés, annulation, gel, identité modifiée, immutabilité, notifications, quota. Tests navigateur production : 12 rubriques desktop/mobile, filtre et états vides, téléchargements PDF/Excel/CSV/reçu, démo sans POST/cookie/stockage, gardes privées et mode sans JavaScript. Server Actions réelles testées avec la migration et un **Auth simulé isolé**, processus arrêté après essai : dépôt sans crédit, retraits/réservations/insuffisance, virement/bénéficiaire, profil en attente, support/réclamations, annulation, gel et déconnexion. Régressions portail et démo admin rejouées.

Cela ne valide **pas** un vrai service hébergé. Après configuration : tester deux vrais utilisateurs et leurs emails, CAPTCHA direct/expiré/réutilisé, TOTP faux/expiré/valide/perdu, retour AAL1 et impossibilité de contourner les RPC, changement d’email confirmé aux deux adresses, récupération/mot de passe, cookies HTTPS, CSRF/origines, déconnexion globale, accès croisés/refus de snapshots, isolation inter-projets, import/rapprochement complet, demandes simultanées sous plusieurs connexions PostgreSQL, sauvegarde/restauration et autorisations d’exploitation. PGlite sérialise une connexion : ce n’est pas une preuve de concurrence PostgreSQL multi-connexion.
