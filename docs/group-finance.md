# Registre privé du groupe — socle hybride

## Ce que signifie « réel et local au groupe »

Deux espaces logiques et habilitations indépendantes dans la base du projet **admin** :

- **Sandbox** : essais, profils de test, écritures sans valeur réelle. Pas de données personnelles ou financières réelles.
- **Interne** : registre persistant de gestion du groupe, avec contrôle d’identité manuel et authentification TOTP renforcée. Les écritures peuvent documenter des mouvements réalisés hors du site ou des répartitions internes ; elles n’exécutent pas un mouvement bancaire.

Il n’y a pas de conversion/copie d’un compte ou d’un solde sandbox vers l’interne. Les références `TEST-…` et `INT-…` sont des UUID internes, **jamais des IBAN**. Les zones France/Allemagne/Lettonie/Royaume-Uni sont des attributs de suivi et ne prouvent pas l’ouverture d’un compte dans ces pays. Pas d’émission de carte, PAN, CVV ou paiement externe. Le carrefour client public est un autre service d’identité : aucun compte de connexion client n’est créé ou lié implicitement à ces profils.

L’usage par un groupe fermé ne suffit pas à exclure les règles relatives aux dépôts, paiements, crédit, protection des consommateurs ou données personnelles. Faire qualifier le modèle réel avant de détenir ou transférer des fonds pour autrui. Ce logiciel n’accorde aucun statut de banque, prestataire de paiement ou agrément.

**Local au groupe ne veut pas dire hors ligne.** Cette implémentation utilise Next.js et PostgreSQL/Supabase. Le propriétaire choisit hébergement, région et accès réseau. Un intranet nécessite HTTPS, service d’identité accessible, sauvegardes et exploitation adaptés. Aucun serveur PostgreSQL de production ni projet Supabase réel n’est créé/configuré par cette livraison.

## Fonctions opérationnelles dans ce socle, après activation

- Tableau de bord : totaux exacts du registre sélectionné, comptes actifs/restreints, opérations comptabilisées/en attente, soldes par devise et graphique des entrées/sorties sur six mois. Source absente = « — », pas des exemples chiffrés ; aucun total multidevise arbitraire.
- Profils : personnes/entreprises, création, coordonnées, recherche locale par nom/email/référence de compte parmi les 100 lignes chargées, statut, décision manuelle d’identité, archivage seulement après clôture des comptes. Pas de suppression physique ni d’upload KYC. Modifier le nom ou l’email invalide le contrôle d’identité ; dans l’espace interne, un membre actif repasse en attente et ses opérations sont bloquées jusqu’à nouveau contrôle/activation.
- Comptes : création à solde nul, type courant/professionnel interne, devise EUR/USD/GBP/CHF, zone de suivi, état actif/suspendu/bloqué/fermé. Numéro interne unique, devise non modifiable. Clôture seulement à solde nul et sans opération en attente.
- Opérations : entrées/sorties consignées avec référence justificative, transferts internes entre comptes de même devise, demandes en attente et approbation/rejet par une **autre personne**. Les demandes ne réservent/modifient pas un solde ; celui-ci est recalculé à l’approbation. Aucun découvert autorisé. Les écritures postées ne sont jamais modifiées : demande de contre-écriture, à nouveau soumise à validation. Une contre-écriture peut être refusée si le compte source n’a plus le montant disponible.
- Rapports : PDF et CSV compatible Excel, générés côté navigateur à partir des lignes chargées. Pas de XLSX, pas de relevé bancaire certifié ; les CSV neutralisent les préfixes de formules usuels. Exports confidentiels sous la responsabilité de l’opérateur.
- Habilitations : propriétaire, opérateur, validateur, auditeur ; création/désactivation des rattachements à une identité admin confirmée existante. Pas de formulaire public d’inscription employé. Le propriétaire ne modifie ni ses propres droits ni ceux d’un autre propriétaire via cette interface.
- Audit : auteur, objet, action, motif et date pour chaque mutation aboutie, écrit dans la même transaction que la modification. Pas de journal des mots de passe ni du QR TOTP. Les événements de connexion restent chez le fournisseur Auth.
- Notifications : brouillons persistants uniquement, aucun message envoyé et aucun faux accusé de livraison.
- Sécurité : enrôlement et vérification TOTP via Supabase, état du niveau de session. Le registre interne exige `aal2` **dans PostgreSQL**, pas simplement dans l’interface.

## Hors de cette première étape

Le catalogue A–K demandé n’est **pas intégralement implémenté** : pas d’émission ou de gestion de cartes, comptes bancaires réels, connexion open banking, virements externes/SEPA/SWIFT, rapprochement automatique de comptes externes, détection AML/fraude, vérification documentaire KYC automatisée, circuit complet de prêts/échéances/remboursements/impayés, modèles et diffusion de notifications, frais/plafonds/change paramétrables, gestion centrale de toutes les sessions ou récupération MFA autonome.

Les rubriques Cartes/Crédits sont explicitement non activées, sans boutons d’exécution factices. Le simulateur/PDF public et les demandes de financement restent locaux ; leur collecte n’est pas ajoutée. La liste et l’export des opérations sont bornés aux 100 dernières lignes (50 brouillons), l’audit aux 100 dernières ; les indicateurs agrègent toute la base. Pagination complète, profil détaillé et historique exhaustif restent à ajouter avant de dépasser cette limite opérationnelle.

## Activation du premier administrateur et du groupe

1. Suivre `docs/admin-module.md` pour créer le projet Supabase **admin**, activer email/mot de passe et **désactiver les inscriptions publiques**. Conserver un projet différent pour les comptes clients du portail.
2. Depuis l’interface sécurisée Supabase Auth, inviter/créer au moins **deux identités distinctes**, faire confirmer leurs emails et leur laisser choisir leur mot de passe par le lien officiel. Ne jamais partager un mot de passe dans le chat ni créer d’identifiant par défaut dans le dépôt. Définir politique de mots de passe, SMTP, quotas, protections anti-abus, alertes et durées de jetons.
3. Configurer les variables `ADMIN_*` de `.env.example` sur l’hébergeur. Ajouter les deux emails exacts à `ADMIN_ALLOWED_EMAILS`. Une clé publishable/anon suffit ; aucune clé `service_role` ni `sb_secret_` n’est nécessaire à l’application.
4. Activer TOTP chez le fournisseur, autoriser les callbacks exacts et valider les politiques de session. Les deux personnes s’enrôleront chacune sur `/admin/securite` puis saisiront leur code à six chiffres. Le QR est personnel et secret. Prévoir hors interface une procédure d’assistance vérifiant réellement l’identité en cas de perte du facteur, et protéger l’accès opérateur au fournisseur.
5. Dans la console SQL sécurisée du **projet admin**, exécuter `supabase/migrations/202611300001_group_finance.sql`. Ne pas l’appliquer au projet clients. Sauvegarder et revoir la migration avant toute base existante ; c’est une migration initiale transactionnelle, pas un script à rejouer aveuglément sur des tables déjà créées.
6. Copier `supabase/bootstrap.example.sql` dans cette console, remplacer les deux emails par ceux des identités admin confirmées et exécuter. Le script refuse des identités absentes/identiques ; il crée un espace sandbox et un espace interne et rattache propriétaire + validateur. Il n’ajoute **aucun profil client ni solde**. Ne pas mettre ces emails réels ou secrets dans un commit.
7. Passer `GROUP_FINANCE_ENABLED=true` dans l’environnement serveur puis redémarrer/redéployer. Ce drapeau active l’interface, **pas** une barrière d’autorisation de base : les RPC restent protégées par les habilitations, même si elles sont appelées directement. Sans migration ou rattachement, l’UI indique l’indisponibilité et ne simule pas de données.
8. En sandbox : le propriétaire ajoute un membre, le validateur l’active, le propriétaire crée un compte EUR puis consigne une entrée avec référence. Le validateur vérifie séparément cette saisie et la comptabilise. Contrôler les soldes et le journal, tester transfert/rejet/contre-écriture.
9. En interne : répéter sans réutiliser de données sandbox, après revue juridique/opérationnelle et avec une session **aal2** des deux personnes. Le profil doit d’abord avoir un contrôle d’identité manuel consigné, puis être activé. Ne pas considérer ce statut comme un certificat réglementaire KYC.

Pour les collaborateurs suivants : créer/inviter l’identité admin chez le fournisseur, confirmer son email, l’ajouter à l’allowlist de l’application, puis le propriétaire lui attribue un rôle **dans chaque espace nécessaire**. Retirer un accès métier exige de désactiver son rattachement en base et, si nécessaire, son compte/ses sessions chez Auth ; retirer seulement l’email de la variable serveur ne révoque pas une habilitation RPC déjà accordée dans PostgreSQL.

## Modèle de sécurité et comptabilisation

- Toutes les tables sont dans `group_private`, schéma non exposé, accès révoqués et RLS sans politiques d’ouverture. Les clients `anon`/`authenticated` n’y accèdent pas directement.
- Trois RPC exposées seulement à `authenticated` : `group_workspaces`, `group_snapshot`, `group_mutate`. Fonctions `SECURITY DEFINER` à `search_path=''`, objets qualifiés. Elles contrôlent l’identité confirmée en `auth.users`, le rattachement actif, le rôle et le `aal` du JWT vérifié par la passerelle Auth. Ne jamais considérer le schéma caché ou le nom de la RPC comme une protection suffisante.
- Les Server Actions/DAL ajoutent la garde admin existante. Les champs cachés, rôles présentés dans le navigateur et métadonnées clients ne donnent aucun privilège. Les contrôles d’origine Next.js, cookies HttpOnly `/admin`, no-store/noindex et interdiction d’iframe privée restent actifs.
- Une ligne de workspace est verrouillée pendant chaque mutation : créations, états et validations d’un même groupe sont sérialisés. Les soldes sont recalculés sous ce verrou, avant insertion des deux écritures. Ce choix privilégie la simplicité pour un petit groupe ; tester le débit attendu avant montée en charge.
- Centimes entiers `bigint`, pas de flottants ni conversion de change. Chaque opération postée a exactement deux écritures de somme nulle et de même devise, contreparties validées par triggers différés. Une contrepartie `NULL` représente le compte de liaison du groupe pour une entrée/sortie, pas une trésorerie bancaire prouvée.
- Idempotence : UUID de commande, empreinte SHA-256 du contenu, auteur et résultat enregistrés transactionnellement. Même commande = même résultat ; réemploi pour un autre contenu/auteur = refus. Ne pas créer une nouvelle saisie à l’aveugle après un délai réseau : consulter d’abord le journal.
- Double contrôle : aucun utilisateur, y compris propriétaire, ne peut approuver/rejeter sa propre demande. Les états client/compte et le solde sont revérifiés à l’approbation. Une suspension entre saisie et validation bloque la comptabilisation.
- Audit, commandes et écritures protégés contre UPDATE/DELETE par triggers et absence de grants. Un administrateur PostgreSQL souverain peut toujours modifier le schéma ou désactiver ces protections : pour une inviolabilité réglementaire, prévoir une archive externe append-only, contrôles d’exploitation et séparation des responsabilités. Ce socle ne revendique pas une certification de coffre-fort ou comptabilité réglementaire.

## Exploitation, données et recette avant utilisation réelle

Finaliser responsable et bases juridiques, information des membres, contrats des sous-traitants, localisation/transferts, sauvegardes chiffrées, restauration, rétention, archivage, rectification par contre-écritures, incidents et suppression des données de test. Les textes de `lib/legal.ts` restent des projets à valider. Ne pas saisir de numéro de carte, secret bancaire, justificatif KYC ou données excessives dans un motif libre.

Tests automatiques PostgreSQL WASM/PGlite : migration appliquée, tables inaccessibles aux rôles publics, non-membre refusé, isolation des espaces, MFA interne, identité requise, compte à solde nul, droits, idempotence, double validation, devise, équilibre, solde insuffisant, blocage après saisie, clôture, contre-écriture, audit/écritures immuables. Ces tests exécutent la migration, pas seulement une recherche de chaînes dans le code.

**Encore obligatoire dans le vrai environnement** : appliquer et tester les grants/RLS sur Supabase, appels directs REST/RPC sans identité/avec identité externe, scénarios simultanés depuis deux connexions PostgreSQL indépendantes, pertes réseau et reprises, véritable TOTP/expiration/révocation, SMTP et récupération contrôlée, restauration de sauvegarde, revue sécurité indépendante et rapprochement avec les preuves externes. PGlite est mono-connexion : le test de deux demandes concurrentes logiques ne remplace pas un test de concurrence multi-connexion. Aucun fournisseur bancaire, compte réel, email ou TOTP réel n’a été validé par ces essais locaux.


### Recette locale effectuée

Build de production et TypeScript réussis ; suite incluant l’exécution de la migration dans PostgreSQL WASM. Dans un processus isolé de recette, un fournisseur Auth simulé a été relié à **cette même migration réelle**, sans remplacer les décisions métier SQL : création d’un profil, activation par un validateur, compte à solde nul, saisie d’une entrée, bouton d’auto-approbation désactivé, approbation par un autre compte, solde exact, audit, téléchargement CSV et PDF, refus du non-membre et de l’espace interne sans MFA. Affichage mobile sans débordement et navigation des rubriques vérifiés ; service normal sans configuration toujours verrouillé. Le processus de recette a été arrêté ; aucun compte ou jeu financier de démonstration n’est incorporé à l’application. Les vrais services Auth/TOTP/SMTP/Supabase et les accès multi-connexion restent à recetter.

## Accès à l’administration

La visite publique administrateur, ses profils locaux et les liens d’entrée ont été supprimés. `/demo-admin` et toutes ses sous-pages renvoient 404. Utiliser `/admin/connexion` avec une identité confirmée et autorisée ; les rôles, MFA, la double validation et les gardes serveur restent inchangés. Pour tester des mutations, utiliser un espace sandbox privé avec deux identités réelles distinctes et habilitées. Aucun compte distant n’a été supprimé par ce changement de code.

## Portail personnel client

Le socle `/espace-client/compte` et sa visite publique `/espace-client/demo` sont décrits dans `docs/client-account.md`. Ils utilisent exclusivement le projet CLIENT et sa migration dans `supabase/client-migrations`, pas celle du registre ADMIN. Aucun rapprochement par email ou partage implicite de soldes n’est ajouté. Le connecteur serveur autoritatif et l’écran de traitement inter-projets restent à construire ; ne pas activer le portail réel en supposant que les opérations admin y sont déjà répliquées.

## Version intégrée actuelle

Le pont serveur admin/client et son registre autoritatif CLIENT sont désormais livrés : voir `docs/integrated-platform.md`. Ce guide `group-finance.md` décrit toujours le registre historique ADMIN à double validation, pas les nouveaux retraits/virements autonomes du portail. Les espaces ne sont pas fusionnés implicitement et ne doivent pas partager des identités par simple égalité d’email.

### Recette du retrait des accès administrateur de démonstration

- 267 tests automatisés, TypeScript et build de production réussis.
- Recettes navigateur FR/EN/DE/ES et cartes client réussies ; le script cartes vérifie les réponses HTTP 404 de `/demo-admin`, `/demo-admin/cartes`, `/demo-admin/clients`, `/demo-admin/securite` et d’un chemin imbriqué.
- Suppression des liens d’entrée, routes, composants de visite et profils/exemples administrateur du code applicatif ; connexion et gardes administrateur réels conservés. Les exemples client restent isolés.
- Aucun changement d’identité ou suppression d’utilisateur distant, aucune migration de base nécessaire.
