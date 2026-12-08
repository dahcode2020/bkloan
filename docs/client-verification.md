> **Version courante : v9.** Le code exige les migrations CLIENT 002 → 009 en maintenance coordonnée ; voir [le suivi administratif des retraits](withdrawal-tracking.md). Les étapes historiques ci-dessous ne remplacent pas cette exigence.

# Photo de profil et vérification documentaire interne — CLIENT v6

## Activation et portée

Appliquer dans la console sécurisée du **projet CLIENT**, après sauvegarde et recette sur une copie : migrations **002 → 003 → 004 → 005 → 006 → 007 → 008 → 009**. Sur une base déjà v5, appliquer `202611300006_client_verification.sql` puis `202611300007_withdrawal_tracking.sql` puis `202611300008_private_withdrawal_steps.sql` et `202611300009_withdrawal_management.sql`. Ne pas exécuter au projet ADMIN ni réappliquer les anciennes migrations. Code et migration doivent être déployés en maintenance coordonnée : snapshots/capacités désormais **v9** et gardes fermées sur les versions précédentes.

Conserver les deux projets Auth distincts, les habilitations staff exactes, confirmation email, TOTP/AAL2 et clés serveur privées. `CLIENT_PORTAL_ENABLED=true`, `ADMIN_CLIENT_BRIDGE_ENABLED=true` et `CLIENT_PORTAL_SERVER_KEY` restent requis pour les écritures privilégiées du pont. Aucun secret dans le navigateur, Git ou chat.

Deux drapeaux **désactivés par défaut** :

- `CLIENT_AVATAR_UPLOAD_ENABLED=true` : photo privée dans Profil ; pas besoin de Resend ou de bucket Storage.
- `CLIENT_KYC_UPLOAD_ENABLED=true` : dossier dans **Sécurité**. Requiert `RESEND_DELIVERY_ENABLED=true`, `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `CLIENT_SITE_URL` HTTPS et la configuration `DOCUMENTS_RECIPIENT_EMAIL`, `DOCUMENTS_SCANNER_URL`, `DOCUMENTS_SCANNER_TOKEN` de `communications.md`. Le drapeau des documents génériques `DOCUMENTS_UPLOAD_ENABLED` est indépendant : le KYC est accessible avant activation, contrairement à Mes documents.

Rien n’est configuré chez un fournisseur distant par ces modifications. Ne pas activer sans boîte privée réellement vérifiée, domaine expéditeur/quotas Resend valides, vrai scanner de sécurité, base juridique et information de confidentialité finalisées. Aucun partenariat, établissement financier, lettre ou contrat authentique n’est créé ou attesté par le code.

## Photo de profil

Dans **Mon profil**, le client confirmé peut ajouter/remplacer une photo JPEG ou PNG jusqu’à **2 Mio**, avant activation également, avec **AAL2** et profil non bloqué. Image statique d’au moins 32 × 32 pixels et au maximum 12 millions de pixels. Signature et format décodé doivent correspondre ; pas de SVG, GIF, animation ou URL distante.

Le serveur utilise `sharp` pour décoder, orienter et recadrer à au plus 320 × 320 pixels, réencoder en WebP et retirer les métadonnées EXIF/GPS. Le résultat doit peser au plus **128 Kio**. **L’original n’est pas conservé**. La version réduite seule est stockée dans la table privée `client_photos` du PostgreSQL CLIENT. C’est une exception explicite à l’absence de stockage binaire des pièces documentaires ; prévoir sa conservation et celle des sauvegardes. Ce choix borné évite un bucket public ou une URL permanente et convient à un petit registre privé, pas à un service photo de masse.

Les clients ne peuvent pas écrire de binaire directement : un RPC authentifié réserve un jeton lié à l’utilisateur ; seul le serveur privilégié peut finir l’enregistrement avec l’image normalisée. Dix préparations maximum par heure et par client, bail de dix minutes, une seule préparation courante. Une nouvelle tentative invalide l’ancienne. Aucun binaire/photo dans les snapshots client/admin, emails, exports ou audit. Le snapshot contient uniquement `photo_version`.

La route **GET `/espace-client/compte/photo`** vérifie la session et lit uniquement la photo du demandeur via son propre JWT. Réponse WebP, `private, no-store`, `nosniff`, pas de lien public ni de cache partagé. Le paramètre de version ne choisit pas un autre utilisateur. Sans session : 401 ; photo absente ou session sans AAL requis : 404. L’entête et le profil utilisent ce point d’accès, avec initiales en repli. Les démos n’appellent pas cette route privée.

La suppression requiert AAL2 et supprime la photo courante même si l’ajout a été désactivé ; elle invalide les préparations en cours pour éviter une réapparition par une écriture tardive. Les copies de sauvegarde suivent leur propre politique de conservation. Aucune comparaison faciale, biométrie ou preuve d’identité n’est effectuée.

## Mise à jour des pièces KYC — migration 011

Après les migrations CLIENT 002 à 010, appliquer `202611300011_kyc_document_types.sql` avec sauvegarde, recette et déploiement coordonné. Les nouvelles soumissions exigent les identifiants `identity`, `proof_of_address` et `partnership_agreement` ; avant migration, elles sont refusées. Une ancienne version de l’application ne pourra pas créer de nouveau dossier après migration. Les contrôles de taille, MFA, statut, idempotence et quota restent inchangés.

Les dossiers existants ne sont ni modifiés ni requalifiés : `acceptance` reste une ancienne lettre d’acceptation et `partner_contract` un ancien contrat de prêt partenaire. Les décisions antérieures restent inchangées et doivent être évaluées selon la politique KYC de l’exploitant. Les anciens dossiers en attente restent consultables avec leurs libellés d’origine. Une ancienne transmission en cours, échouée ou incertaine ne peut plus être relancée depuis le nouveau formulaire avec des pièces différentes : contrôler le statut auprès de l’équipe et du prestataire avant toute intervention et avant de créer un nouveau dossier. Ne pas contourner le suivi d’idempotence ni dupliquer un envoi incertain.

## Dossier de vérification dans Sécurité

Le client doit fournir **trois fichiers distincts**, obligatoires :

1. **Pièce d’identité** ; pour plusieurs faces/pages, un seul PDF.
2. **Justificatif de domicile**.
3. **Contrat de partenariat** existant.

Ces pièces sont celles demandées pour ce processus interne ; leur nécessité et la légitimité du partenaire doivent être établies par l’exploitant. Elles ne constituent pas une norme universelle KYC. Si elles ne s’appliquent pas au client, il doit contacter l’équipe avant transmission ; ne pas fabriquer, acheter ou faire payer une pièce dans le but de débloquer des fonds. Aucune génération automatique de ces documents ni offre contractuelle n’est fournie.

Formats PDF/PNG/JPEG, noms et signatures contrôlés, PDF actifs refusés, empreintes SHA-256 différentes ; **3 Mio maximum pour les trois pièces réunies**. Le client confirme explicitement la transmission scanner → Resend → boîte privée. Aucun fichier KYC n’est écrit sur disque, PostgreSQL ou Storage. Le serveur garde temporairement les octets en mémoire et exige pour chaque fichier un verdict du scanner `clean:true` avec exactement la bonne empreinte, avant de demander **un email contenant les trois pièces jointes** à l’adresse fixe configurée. L’utilisateur ne choisit jamais le destinataire. Pas d’email si un contrôle échoue.

L’action hérite de `maxDuration=60` pour la rubrique privée : contrôles de fichiers bornés, trois scans en parallèle avec délai de quinze secondes chacun puis API email avec délai de dix secondes. Tester à la limite réelle du plan d’hébergement (taille multipart et durée). Aucun cron n’est requis pour cet email direct ; les alertes métier facultatives restent dans la file de `communications.md`.

## États, reprise et décision

- Email confirmé et **AAL2** requis, même pour un compte `pending`. Le client configure son TOTP dans Sécurité avant l’envoi. Un profil bloqué ne peut pas soumettre ; il n’est jamais débloqué par une pièce ou un reçu email.
- La préparation enregistre uniquement le dossier et ses métadonnées puis met le profil **pending / KYC pending**. Ce passage ne crée ni crédit, solde ni activation. Une erreur scanner/email laisse le compte en attente, jamais validé.
- En cas de reçu accepté par l’API Resend, le dossier devient **`pending_review` / En attente de validation KYC** dans **Administration > Clients**. Le client voit le suivi dans Sécurité. Accepté ≠ livré/lu : aucun webhook de livraison n’est raccordé.
- Les métadonnées privées comprennent noms/types/taille/empreintes des pièces, UUID du client et du dossier, contexte nom/adresse/téléphone/email au moment de la soumission (pour lier la décision au bon profil), dates, bail/tentatives, état, reçu du prestataire et décision/réponse/relecteur. Elles doivent faire l’objet de durées, habilitations et procédures de rectification/effacement définies.
- L’admin voit les **noms seuls des fichiers**, sans aperçu ni téléchargement ; ces noms figurent aussi dans Documents après acceptation email. Le panneau KYC affiche l’identité client déjà connue et le suivi, pas les empreintes ou le contenu des pièces. Seul le propriétaire décide ; opérateur/auditeur ne peuvent pas approuver. Les clients ne voient que leurs dossiers, jamais ceux d’autrui.
- Le propriétaire doit vérifier la réception effective et le contenu/authenticité/cohérence dans la boîte privée, renseigner décision et réponse au client, motif d’audit et confirmation `DOCUMENTS_VERIFIES_HORS_PLATEFORME`. Une décision sur un dossier en échec/en cours, ancien ou lié à un profil modifié est refusée. La décision est terminale et auditée ; un rejeu de la même commande est idempotent.
- **Approbation documentaire ≠ activation** : KYC devient `verified`, profil reste `pending` (ou `blocked` s’il était bloqué). L’activation est une action séparée, qui exige le dernier dossier approuvé correspondant au profil courant, KYC verified et email confirmé. L’ancien bouton/RPC de KYC manuel ne permet plus de déclarer verified sans dossier. Un rejet laisse le compte non activé et permet une nouvelle soumission.
- Les comptes déjà actifs avant 006 ne sont pas invalidés rétroactivement par la migration. Toute nouvelle activation exige cependant le dossier approuvé ; les anciennes décisions manuelles ne sont pas inventées en dossiers documentaires.
- En cas d’erreur/incertitude, reprendre la **même référence et les mêmes fichiers**, jamais un nouvel UUID pour forcer un doublon. Le suivi réutilise la dernière référence récupérable, y compris après actualisation. Trois essais maximum sur vingt heures, bail de dix minutes ; trois nouveaux dossiers par vingt-quatre heures. Une transmission incertaine/en cours ou en attente de revue bloque un nouveau dossier avec le même profil. Au-delà des limites, contrôle humain du prestataire et de la boîte privée requis, sans rejeu automatique.
- Si les coordonnées/email du profil changent, une ancienne décision ne peut pas réactiver le compte. Le client soumet un nouveau dossier ; un ancien dossier non terminal est marqué remplacé. Un email déjà en cours peut néanmoins aboutir : contrôler les références dans la boîte avant toute décision. Pas de synchronisation transactionnelle avec la boîte email externe.

Les alertes de dossier et de décision utilisent l’événement **Statut d’identité** (`kyc_status`) du catalogue existant. Les emails d’alerte génériques ne contiennent ni pièces, ni noms de fichiers, ni numéro d’identité. Les pièces sont uniquement dans l’email direct à la boîte privée. Le formulaire public `/demande` reste local et n’est pas raccordé à ce parcours.

## Confidentialité et limites

Avant activation, finaliser la nécessité/base juridique de chacune des trois pièces, l’identité du responsable, la protection des données sensibles, les habilitations et accès à la boîte, les sous-traitants scanner/Resend, les régions/transferts, chiffrement, journalisation, durées et effacement dans les emails, sauvegardes et métadonnées. **Pas d’archive dans l’application ne signifie pas absence de conservation chez ces prestataires ou dans la messagerie.** Ne jamais utiliser de vraies pièces dans les démos, tests publics ou logs.

Ce contrôle n’est **pas un KYC réglementaire certifié**, ni un contrôle automatisé d’authenticité, de sanctions, de personne politiquement exposée, de vivacité ou d’affiliation à un partenaire. Aucun document ne justifie un paiement pour débloquer des fonds. Les textes juridiques du site restent des projets à faire valider avant mise en service.

## Recette

Tests locaux : migrations réelles PostgreSQL/PGlite 002–006, préparation avant activation/AAL2, trois pièces distinctes/taille, idempotence/bails/isolation, échec sans accord, attente après reçu API, décision propriétaire, activation distincte sans fonds, profil modifié et ancien accord refusé, photo bornée privée, suppression/course et limites ; décodage/réencodage photo réel avec `sharp`, métadonnées retirées. Parcours navigateur avec Auth/scanner/Resend simulés et Server Actions réelles, démos toujours lecture seule. Hébergement Supabase/TOTP/Resend/scanner réels, livraison, concurrence PostgreSQL multi-connexion et conformité ne sont pas prouvés par cette recette.
