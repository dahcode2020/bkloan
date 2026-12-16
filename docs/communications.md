> **Version courante : v9.** Le code exige les migrations CLIENT 002 → 009 en maintenance coordonnée ; voir [le suivi administratif des retraits](withdrawal-tracking.md). Les étapes historiques ci-dessous ne remplacent pas cette exigence.

# Cartes, crédits, notifications et documents — version CLIENT 4

Complète `integrated-platform.md`. La version courante exige aussi les migrations CLIENT **005** (`external-withdrawals.md`) et **006** (`client-verification.md`). Rien n’est configuré chez Resend, dans un projet Supabase distant ou chez l’hébergeur par le seul ajout de ce code. Le formulaire public `/demande` reste **local, sans collecte ni transmission serveur**.

## Activation sûre

1. Sauvegarder puis tester sur une copie du **projet CLIENT**. Appliquer dans l’ordre `202611300002_client_portal.sql`, `202611300003_integrated_ledger.sql`, puis `202611300004_services_notifications.sql`, puis `202611300005_external_withdrawals.sql` puis `202611300006_client_verification.sql` puis `202611300007_withdrawal_tracking.sql` puis `202611300008_private_withdrawal_steps.sql` et `202611300009_withdrawal_management.sql`. Sur une base déjà en 003, appliquer 004 puis 005 puis 006 puis 007 puis 008 puis 009. Ne pas réexécuter les migrations ni les appliquer au projet ADMIN. Déployer le code v9 en maintenance coordonnée : les gardes exigent les snapshots/capacités v9.
2. Conserver les deux projets Auth distincts, le rattachement staff explicite, la confirmation email et AAL2. `CLIENT_PORTAL_ENABLED=true`, `ADMIN_CLIENT_BRIDGE_ENABLED=true` et `CLIENT_PORTAL_SERVER_KEY` restent nécessaires. Les droits serveur ne sont jamais des clés publiques. L’auditeur ne peut pas écrire ; les politiques de canaux sont réservées au propriétaire.
3. Configurer les variables ci-dessous dans le gestionnaire de secrets, jamais dans le navigateur/Git/chat. Redéployer après changement. Garder les deux drapeaux d’envoi à `false` jusqu’à recette et revue de confidentialité.

## Cartes et crédit

**Cartes admin** établit une fiche interne ou associe une référence existante : client, émetteur déclaré, quatre derniers chiffres, mois/année d’expiration et devise. Le nom est copié depuis le profil au moment de l’association. Il ne change pas rétroactivement si le profil est modifié. Aucun PAN complet, CVV ou PIN ne doit être saisi, même dans un motif libre. Suspendre/archiver ne bloque pas un moyen de paiement chez un émetteur ; une fiche archivée est terminale. Pas d’émission bancaire, de plafond ni de paiement carte.

**Crédits** reçoit les demandes `loan` authentifiées du client. Validation avec montant retenu (éventuellement ajusté) ou refus, réponse et motif d’audit obligatoires. Le montant demandé demeure intact, la décision est immuable et sans écriture de solde, contrat, décaissement ni échéancier. La validation exige profil actif, identité contrôlée et email confirmé. Les anciens dossiers traités sans décision structurée restent historiques. Le traitement générique ne peut plus contourner ce menu. Un dossier annulé/refusé/traité ne peut pas être décidé une deuxième fois.

Une **notice de frais proposés** possède titre, texte, montant/devise et motif. Affichage explicitement rouge et libellé textuel dans le tableau de bord client, Crédits et Messages. Aucune dette, facturation, prélèvement, demande de paiement de déblocage ou preuve de fonds n’est générée.

## Resend et canaux événementiels

**Profil préparé, en attente de raccordement :** expéditeur/réponse `contact@helvetiaflow.com`, clé privée absente et envois désactivés par défaut. Voir [la procédure de connexion Resend](resend-setup.md). `npm run mail:check-config` contrôle uniquement la configuration hors ligne, sans envoi ni vérification DNS/API.

| Variable serveur | Valeur attendue |
| --- | --- |
| `RESEND_API_KEY` | Clé dédiée du compte Resend, droits minimaux nécessaires pour envoyer |
| `RESEND_FROM_EMAIL` | `contact@helvetiaflow.com` préparé ; domaine à vérifier dans Resend, adresse simple sans nom d’affichage |
| `RESEND_REPLY_TO_EMAIL` | `contact@helvetiaflow.com` par défaut ; chaîne vide explicite pour omettre le Reply-To |
| `CLIENT_SITE_URL` | Origine HTTPS canonique du portail, sans chemin ni query |
| `RESEND_DELIVERY_ENABLED` | `false` par défaut, `true` après recette |
| `NOTIFICATION_DISPATCH_SECRET` | Secret aléatoire d’au moins 32 caractères, distinct des autres clés |

Vérifier le domaine expéditeur, les enregistrements DNS demandés par Resend, le périmètre de la clé, quotas et destinataires autorisés dans l’environnement choisi. Ne pas mettre une clé dans les paramètres publics du site. Les emails Auth (confirmation, invitation, mot de passe) restent gérés par **Supabase Auth/son SMTP**, pas par le catalogue métier ni ce transport REST.

Le menu Notifications contient **25 événements** issus de `lib/communications/model.ts` et de la migration : création/coordonnées/statuts du profil, dépôt demandé/approuvé/rejeté, retrait, virement, annulation, entrée extérieure, demandes enregistrées/traitées/rejetées/annulées, crédit demandé/décidé, fiche carte associée/modifiée, notice, frais, réponse, document accepté/échec et information générale. Chaque événement a deux cases indépendantes : **espace client** et **email**. Par défaut espace client coché, email décoché. Choix prospectif seulement, pas de reprise automatique de l’historique ; décocher email supprime aussi les éléments non encore revendiqués de la file pour ce type. Un envoi déjà revendiqué/en cours peut aboutir. Les notices et décisions restent des données métier visibles dans leurs rubriques même si leurs alertes sont décochées.

Les sources métier et la file email sont créées dans la même transaction PostgreSQL. Les emails clients sont volontairement sobres : type d’événement et lien vers l’espace privé, jamais montant de crédit, texte d’une notice, coordonnées, document ou données de carte. Le destinataire doit avoir un email confirmé. Aucun SMS ni push. Pas d’alerte connexion/mot de passe prétendument branchée : ces événements relèvent du fournisseur Auth.

### Planificateur nécessaire

Configurer un planificateur serveur **externe** (pas le navigateur) pour appeler toutes les minutes ou selon le volume :

- méthode **POST** ; URL de votre origine déployée suivie de `/api/notifications/dispatch` ;
- en-tête `Authorization: Bearer <NOTIFICATION_DISPATCH_SECRET>` ;
- réponse 401 sans secret valide, 503 si désactivé/indisponible, 200 avec compteurs si exécuté ; aucune adresse ni clé dans la réponse.

Le cron natif GET de Vercel n’est **pas raccordé** à cette route POST. Aucun `vercel.json` ne simule ce raccordement. Configurer une solution capable d’envoyer POST + en-tête secret ; protéger ses logs. Pas d’appel `curl` avec de vrais secrets dans une commande historisée. Suivre file, erreurs et quotas. La route traite au plus cinq messages par appel avec bail exclusif de dix minutes, trois tentatives maximum, réessai cinq minutes plus tard et fenêtre de vingt heures pour rester sous la durée d’idempotence attendue du prestataire (à revalider avant production). Une panne après acceptation réutilise la même clé stable ; exactement-une-fois n’est pas garanti en dehors de cette fenêtre. Ne pas rejouer manuellement avec une nouvelle clé sans vérifier Resend. Au-delà de la fenêtre : revue humaine, aucun rejeu automatique.

**Accepté** signifie reçu accepté par l’API Resend, **pas livré/lu**. Aucun webhook de livraison/bounce/réclamation n’est livré ; vérifier le tableau de bord prestataire et mettre en place un webhook signé avant d’exposer un état de livraison. Le suivi admin ne divulgue pas le contenu ou les adresses et affiche les 100 derniers statuts.

## Documents authentifiés uniquement

Variables supplémentaires :

| Variable | Règle |
| --- | --- |
| `DOCUMENTS_UPLOAD_ENABLED` | `false` par défaut ; activer seulement après recette |
| `DOCUMENTS_RECIPIENT_EMAIL` | Boîte privée fixe de l’équipe ; jamais une adresse fournie par le client |
| `DOCUMENTS_SCANNER_URL` | URL HTTPS de confiance, sans identifiants, query ni fragment |
| `DOCUMENTS_SCANNER_TOKEN` | Secret dédié d’au moins 32 caractères |

Le scanner doit accepter **POST du fichier brut** (`Content-Type: application/octet-stream`, `Authorization: Bearer …`, `X-Content-SHA256`) et retourner rapidement un JSON `{ "clean": true, "sha256": "<empreinte SHA-256 exacte des octets reçus>" }`. Tout autre verdict/panne/empreinte différente ferme l’envoi. Ce service n’est **pas fourni** : choisir un vrai scanner antivirus/contenu et le recetter ; ne jamais configurer une simple fonction qui retourne toujours clean. Les contrôles de signature PDF/PNG/JPEG et l’analyse structurelle PDF isolée (noms décodés, objets compressés, limites de ressources, refus des fonctions actives et fichiers chiffrés/non pris en charge) ne remplacent pas ce scanner. La validation est asynchrone et doit être attendue avant la transmission. Voir [le durcissement PDF et ses limites de compatibilité](security-hardening.md#3-contrôle-structurel-des-pdf). Restreindre son accès réseau et définir sa conservation.

Le client actif, email confirmé et AAL2, choisit un fichier dans **Mes documents** et consent à la transmission. PDF/PNG/JPEG uniquement, 3 Mio maximum, nom contrôlé, dix nouvelles références par client sur vingt-quatre heures, trois essais maximum par référence sur vingt heures. Le corps Server Action autorise 8 Mo pour l’enveloppe multipart ; le contrôle métier reste 3 Mio. L’hébergeur peut imposer une limite de corps/durée plus stricte : tester à la taille maximale, notamment Vercel. Aucun fichier n’est écrit sur disque, dans Supabase Storage ou PostgreSQL : mémoire du serveur → scanner → pièce jointe Resend vers boîte privée. Le message contient l’UUID client et la référence, permettant le rapprochement sécurisé. Les emails clients d’alerte ne contiennent pas le document.

Base privée : nom, propriétaire, empreinte, MIME/taille, dates, statut technique et reçu prestataire, jamais de binaire. L’admin reçoit **uniquement id technique et nom** dans son snapshot Documents et n’affiche que les noms des emails acceptés. Aucun aperçu/téléchargement, même pour l’auditeur. Le client voit son historique de statuts, jamais celui d’autrui. Un fichier refusé/échoué n’apparaît pas comme document remis à l’admin.

Après erreur incertaine, conserver la page et réessayer le **même fichier avec la même référence** pour garder l’idempotence. L’actualisation change la référence : consulter le suivi et Resend/contact équipe avant nouvelle soumission. Pas de fichier conservé pour une reprise autonome du serveur ; le client doit le fournir de nouveau. Une transmission `processing` bloquée ne peut être reprise avant dix minutes. La boîte privée et les services scanner/email peuvent conserver des pièces jointes : **absence de stockage dans la plateforme ne signifie pas absence de conservation chez les prestataires**.

Avant activation : valider responsable/base légale, information du client et consentement de transmission, contrat de sous-traitance, régions/transferts, accès à la boîte, chiffrement, rétention/effacement chez chaque prestataire et logs/sauvegardes. Mettre à jour les projets de textes juridiques avec les données effectives. Éviter toute donnée sensible non nécessaire. Cette transmission n’est pas un KYC automatisé ni une signature électronique.

## Recette

Tests locaux automatisés : migrations PostgreSQL réelles via PGlite, rôles/RPC privées, isolation client, nom carte imposé, champs carte limités, crédit ajusté sans fonds, décisions immuables, politiques/canaux, bail email, idempotence et reçus, documents AAL2/métadonnées seules ; transport Resend simulé (aucun email réel). Tests navigateur avec Auth/Resend/scanner **simulés**, Server Actions et migration réelles, puis démos en lecture seule. La concurrence multi-connexion, DNS/Resend réel, scanner antivirus réel, livraison email et Auth/TOTP hébergé exigent encore une recette fournisseur avant production. Ne pas interpréter un build ou un push comme un déploiement ou une configuration vérifiée.
