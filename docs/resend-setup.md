# Resend — configuration préparée, en attente de raccordement

## État réel

Le transport REST Resend est déjà intégré aux notifications métier, codes de suivi administratif des retraits et transmissions authentifiées de documents/KYC. Le profil local est préparé avec **contact@helvetiaflow.com** comme expéditeur et adresse de réponse. Ce choix ne prouve ni l’existence de la boîte ni la validation du domaine dans Resend.

**Aucun compte Resend, domaine DNS, clé distante, SMTP Auth, planificateur ou webhook n’a été configuré depuis cette session. Aucun email réel n’a été envoyé.** Le connecteur Resend n’est pas proposé dans cet environnement et aucune clé privée Resend n’y est disponible. Les envois restent explicitement désactivés ; aucun service d’attente ou polling n’est lancé.

## Profil serveur prêt à renseigner

Dans le gestionnaire de secrets du serveur **Next.js**, ou dans un fichier local privé `.env.local` :

```dotenv
RESEND_API_KEY=
RESEND_FROM_EMAIL=contact@helvetiaflow.com
RESEND_REPLY_TO_EMAIL=contact@helvetiaflow.com
RESEND_DELIVERY_ENABLED=false
# Renseigner CLIENT_SITE_URL avec la véritable origine HTTPS du portail.
CLIENT_SITE_URL=
# À fournir seulement pour le planificateur de notifications : secret aléatoire >=32 caractères.
NOTIFICATION_DISPATCH_SECRET=
```

Ne pas remplacer les valeurs déjà présentes pour Bolt/Auth. Le serveur utilise les deux adresses officielles par défaut si ces variables sont absentes ; un expéditeur explicitement vide ou invalide verrouille la configuration. L’ajout d’une clé ne déclenche pas l’envoi : le drapeau doit être explicitement `true`. Ne jamais placer la clé dans `NEXT_PUBLIC_*`, `VITE_*`, le dépôt, les paramètres publics du site ou le chat. Une clé Resend détectée dans une variable publique verrouille également cette configuration (faire tourner toute clé déjà exposée).

Aucune nouvelle dépendance Resend n’est nécessaire : le transport appelle l’API HTTPS officielle côté serveur, avec délai maximum, refus des redirections, clé d’idempotence stable et erreurs expurgées. Un reçu `accepted` n’est pas une preuve de livraison ou de lecture.

## Au moment du raccordement

1. Dans le compte Resend, ajouter et faire vérifier le domaine **helvetiaflow.com**. Publier les enregistrements DNS exacts indiqués par le tableau de bord (DKIM/SPF et réglages de domaine). Ne pas inventer de valeurs DNS ; vérifier les enregistrements existants avant modification et définir DMARC avec le responsable du domaine.
2. Créer une clé dédiée à l’envoi, limitée au domaine et aux droits nécessaires. La saisir directement dans le gestionnaire de secrets du serveur Next.js. La présence d’une clé dans une fonction Edge ou ailleurs ne garantit pas son injection dans Next.js.
3. Renseigner la véritable origine HTTPS `CLIENT_SITE_URL`. Redéployer/redémarrer pour charger les valeurs. Le portail, le pont et la base CLIENT doivent être configurés et vérifiés séparément ; Resend ne les remplace pas.
4. Exécuter `npm run mail:check-config` dans le terminal privé Node 22. Cette commande charge `.env.local` s’il existe (les variables du processus restent prioritaires), **ne fait aucun appel réseau et n’envoie rien**. Le code de sortie est 1 si la configuration est incomplète ; 0 indique seulement une cohérence syntaxique. Les valeurs, clés, adresses et URL ne sont pas imprimées. `providerVerified` et `dnsVerified` restent `false`, même avec une configuration complète.
5. Avec autorisation explicite, effectuer une recette dédiée sur un environnement contrôlé et une boîte autorisée, vérifier le domaine, les quotas, les refus et le reçu dans Resend. La commande précédente n’est pas cette recette. Activer `RESEND_DELIVERY_ENABLED=true` uniquement au moment décidé, puis redéployer. Il n’y a aucune activation automatique à la saisie de la clé.
6. Pour les notifications en file : configurer séparément un planificateur capable de faire **POST** sur `/api/notifications/dispatch` avec le secret serveur. Le cron natif GET de Vercel n’est pas raccordé. Les canaux email sont décochés par défaut ; leur activation relève du propriétaire. Revoir les éléments déjà en attente avant l’ouverture. Voir [canaux, reprises et limites](communications.md).

Les documents et KYC restent désactivés avec `DOCUMENTS_UPLOAD_ENABLED=false` et `CLIENT_KYC_UPLOAD_ENABLED=false`. Leur activation demande un destinataire privé fixe, un vrai scanner et la validation des règles de confidentialité/conservation. Ne pas leur attribuer automatiquement la boîte administrateur.

## Emails de connexion, confirmation et mot de passe

Les emails **Auth** sont gérés par les deux projets d’identité ADMIN/CLIENT. Les variables `RESEND_*` du transport métier **ne configurent pas leur SMTP**. Si Resend doit aussi servir ces emails, configurer séparément le SMTP personnalisé dans les consoles privées des fournisseurs Auth, selon les paramètres fournis par Resend, avec expéditeur vérifié, clé privée et liens de retour autorisés. Recetter confirmation, invitation et récupération dans chaque projet, sans ouvrir l’inscription ADMIN ni désactiver MFA. Aucune modification SQL d’utilisateur ni mot de passe automatique.

## Revenir en attente

Remettre `RESEND_DELIVERY_ENABLED=false`, puis redéployer. Le dispatcher retourne sans consulter la file ni construire de connexion base ; documents, KYC et codes par email restent bloqués par leurs gardes. Un appel déjà en cours peut néanmoins aboutir : vérifier le prestataire avant tout rejeu manuel. Les fonctions locales de `/demande` ne sont jamais reliées à Resend par cette préparation.

## Vérifications locales de cette préparation

- 273 tests réussis, dont six tests dédiés au mode attente, à la configuration serveur et au diagnostic sans envoi.
- TypeScript et build de production réussis ; aucune dépendance de production ajoutée.
- Diagnostic réel de cet environnement : `standby=true`, `sendingOptIn=false`, clé et origine du portail manquantes, `providerVerified=false`, `dnsVerified=false`, `emailSent=false`.
- Aperçu : accueil/connexion admin/espace client HTTP 200, ancienne démo admin HTTP 404, route de dispatch sans authentification HTTP 401.
