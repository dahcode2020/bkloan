# Audit de sécurité — HelvetiaFlow

**Date :** 30 novembre 2026  
**Révision examinée :** `20f3132dfc968d5ae10e216896555dd835cab0a6`  
**Branche :** `arena/4e037cef-bkloan`  
**Nature :** revue de code et de configuration, tests automatisés et sondes locales non intrusives. Aucun correctif applicatif effectué dans cet audit.

## 1. Synthèse

Les contrôles examinés présentent de bonnes bases : vérification serveur des identités, séparation des espaces administrateur/client, MFA pour les opérations sensibles du registre interne, permissions SQL, opérations équilibrées et idempotentes, scanner de documents obligatoire avec refus en cas d’échec.

**Aucune vulnérabilité critique ni élevée n’a été démontrée dans ce périmètre local. Cela ne constitue pas une validation de sécurité de la production.** Trois écarts de défense sont confirmés : couverture incomplète des en-têtes HTTP, absence de contrôle MFA explicite dans le changement de mot de passe administrateur et limite du filtre PDF préliminaire. L’exploitation des deux derniers au-delà de cette couche n’est pas démontrée : elle dépend respectivement du fournisseur d’identité et du scanner externe.

| Référence | Constat | Niveau local / priorité | État de preuve |
| --- | --- | --- | --- |
| SEC-01 | En-têtes de protection incomplets et limités à certaines routes | Modéré / P1 | Code et HTTP local |
| SEC-02 | Changement de mot de passe administrateur sans vérification MFA applicative | Modéré conditionnel / P1 | Action exécutée avec fournisseur simulé ; contrôle réel du fournisseur non vérifié |
| SEC-03 | Filtre PDF par expression régulière contournable par noms encodés | Faible avec scanner obligatoire / P2 | Validation isolée reproduite ; aucun contournement du scanner démontré |
| EXP-01 | Protection anti-abus des connexions/récupérations dépendante de services externes | À vérifier / P1 | Limites de configuration distante inconnues |
| EXP-02 | Pièces KYC transmises au scanner puis par email : maîtrise du cycle de vie externe | Risque organisationnel / P1 avant collecte réelle | Flux de code confirmé ; garanties contractuelles/techniques distantes inconnues |
| EXP-03 | Codes de suivi administratif sans expiration | Risque résiduel accepté fonctionnellement / P2 | Migration 009 examinée ; protections compensatoires présentes |

P1 : prochain lot de durcissement et vérification avant ouverture sensible. P2 : défense en profondeur. Les niveaux sont qualitatifs, sans score CVSS ni affirmation d’exposition réelle en production.

## 2. Périmètre et résultats exécutés

Revue ciblée des actions serveur d’authentification, de la passerelle d’administration, des routes privées, du registre financier interne et des migrations SQL, du suivi des retraits, des photos/documents/KYC, des emails, des configurations HTTP et des dépendances. Recherche heuristique de secrets sur les fichiers suivis actuels.

| Vérification | Résultat |
| --- | --- |
| `npm run typecheck` | Réussi |
| `npm test` | 212 tests réussis, 0 échec, 0 ignoré |
| `npm run build` | Réussi |
| `npm audit --json` | 0 vulnérabilité connue signalée, 221 dépendances dans les métadonnées npm |
| HTTP local sans authentification | `/`, `/demande`, `/mentions-legales`, `/espace-client`, `/admin/connexion` : 200 ; `/espace-client/compte` : redirection 307 vers la connexion ; POST dispatch sans secret : 401 |
| Mot de passe administrateur, fournisseur simulé | Une vérification d’identité, un appel `updateUser`, aucun appel de vérification d’assurance MFA |
| Filtre PDF isolé | Noms actifs littéraux refusés ; équivalents encodés acceptés par le filtre préliminaire |
| Secrets, motifs ciblés | Aucun résultat pour clés privées PEM, tokens GitHub classiques, clés `sb_secret_` et clés Resend selon les motifs utilisés |

Le scan de secrets est limité et ne couvre ni tous les formats (notamment secrets génériques/JWT), ni tout l’historique Git, ni les variables déployées. « 0 vulnérabilité npm » signifie zéro avis connu remonté au moment de l’exécution, pas absence de vulnérabilités.

Preuves versionnées :
- [Réponses HTTP et sondes locales expurgées](security-audit/local-evidence-2026-11-30.json).
- [Résultat npm audit](security-audit/npm-audit-2026-11-30.json).
- [Script reproductible](security-audit/reproduce-local.cjs), à lancer depuis la racine : `node docs/security-audit/reproduce-local.cjs`, avec l’application locale sur le port 3000. Il écrit dans `.cache/security-audit/`, utilise HTTP loopback et des fournisseurs simulés, sans envoi de document ni changement de mot de passe réel.

## 3. Constats détaillés

### SEC-01 — Protection HTTP incomplète

**Preuves :** `proxy.ts:16-21,45`, `next.config.ts`, `vercel.json` et réponses HTTP locales.

Le proxy n’applique ses protections qu’à `/admin`, `/espace-client` et `/demo-admin`. Les réponses locales de `/`, `/demande` et `/mentions-legales` ne comportent ni CSP, ni protection anti-encadrement, ni `X-Content-Type-Options`, ni `Referrer-Policy`. Sur les routes couvertes, la CSP contient `frame-ancestors`, `form-action`, `base-uri` et `object-src`, mais aucune restriction `default-src`/`script-src`. Elle ne constitue donc pas une politique complète de limitation des scripts. L’en-tête `X-Powered-By: Next.js` est aussi présent sur les pages sondées.

**Risque :** encadrement des pages publiques par un tiers, politique de référent non imposée par l’application et moindre défense en profondeur face à une éventuelle injection. Aucune injection XSS n’a été démontrée. Une CSP absente ne crée pas, à elle seule, une XSS.

**Recommandations :** définir un socle global (`nosniff`, politique de référent, permissions minimales, politique d’encadrement adaptée) et désactiver `poweredByHeader`. Préserver l’exception d’intégration Arena uniquement sur les pages destinées à l’aperçu. Déployer d’abord une CSP complète en Report-Only, puis en application après inventaire des scripts/styles, nonces ou hashes et tests Next/React/CAPTCHA. Vérifier HSTS et TLS sur le domaine HTTPS réel avant activation ; l’absence d’HSTS sur HTTP local ne prouve pas son absence au CDN.

**Recette attendue :** tests d’en-têtes sur toutes les familles de routes, y compris erreurs et API ; tests navigateur des formulaires, de la connexion et de l’aperçu, sans casser les scripts légitimes.

### SEC-02 — Absence de contrôle MFA explicite pour le mot de passe administrateur

**Preuves :** `lib/admin/actions.ts:51-61`, `lib/admin/auth.ts` (`requireAdmin`, `getAdminIdentity`). Comparaison : `lib/client/actions.ts:69-81` et `lib/platform-admin/bridge.ts:16-20`.

L’action exige une identité serveur autorisée et un mot de passe de 12 à 128 caractères, puis appelle `auth.updateUser`. Elle ne vérifie pas le niveau d’assurance MFA de la session. Le garde d’identité contrôle l’utilisateur et l’autorisation, pas `aal2`. La sonde simulée confirme qu’aucune consultation du niveau d’assurance n’intervient avant la mise à jour. L’action équivalente côté client contient déjà ce contrôle.

**Risque conditionnel :** si le fournisseur accepte cette modification depuis une session `aal1` d’un administrateur ayant un facteur actif, une session de premier facteur compromise pourrait modifier le mot de passe sans le second facteur. Le fournisseur hébergé peut lui-même bloquer l’opération ; ce point n’a pas été testé. Ce constat **ne démontre ni contournement MFA distant, ni accès au registre financier** : la passerelle de ce dernier exige séparément `aal2` et un rôle SQL.

**Recommandations :** exiger explicitement le second facteur lorsqu’il est actif et refuser en cas d’erreur du contrôle, avec un parcours de récupération sécurisé et documenté. Examiner aussi l’obligation de MFA pour tous les administrateurs et la réauthentification récente pour les changements de secret. Ne pas introduire d’exception de récupération permettant de contourner le contrôle.

**Recette attendue :** refus applicatif sans appel `updateUser` pour une session `aal1` avec facteur actif et pour une erreur MFA ; succès `aal2` ; tests du parcours de récupération avec le fournisseur réel sur comptes de test autorisés, puis révocation de sessions vérifiée.

### SEC-03 — Le filtre préliminaire PDF n’est pas un assainisseur

**Preuves :** `lib/communications/documents.ts:7-10`, `lib/client-portal/document-actions.ts:25-30`, `lib/client-verification/actions.ts:27-29` et sonde isolée.

Le filtre cherche des mots comme `/JavaScript`, `/JS` et `/OpenAction` dans les octets décodés. Des noms PDF encodés (`/Open#41ction`, `/Java#53cript`, `/J#53`) ne sont pas reconnus par cette expression. Un PDF synthétique contenant ces noms passe la validation locale ; sa variante littérale est refusée. Aucun fichier n’a été ouvert, exécuté ou envoyé pour cette vérification.

**Protection compensatoire importante :** les deux flux de transmission exigent ensuite un scanner externe. Une réponse positive doit porter le SHA-256 exact du fichier ; une erreur, un refus ou une indisponibilité bloque l’envoi. Le destinataire n’est pas librement choisi par le client. La sonde ne teste pas ce scanner et ne démontre donc pas la réception d’une pièce active.

**Recommandations :** documenter le filtre comme heuristique seulement. Si l’exigence est « aucun contenu actif », employer une analyse structurelle PDF robuste et/ou un assainissement CDR adapté, en plus de l’antimalware. Contractualiser et tester le rejet du contenu actif, y compris noms encodés, objets et flux compressés. Un simple remplacement supplémentaire par regex ne suffit pas à couvrir le format PDF.

**Recette attendue :** corpus synthétique inoffensif de variantes PDF et tests de bout en bout du scanner autorisé ; aucun envoi si le verdict est absent, invalide, négatif ou lié à un autre condensat.

## 4. Contrôles d’exploitation à confirmer

### EXP-01 — Anti-abus et récupération

`lib/admin/actions.ts:11-25,40-48` ne contient pas de quota applicatif partagé ni de CAPTCHA administrateur. La connexion et la récupération client transmettent un CAPTCHA lorsqu’il est configuré (`lib/client/actions.ts:11-28,52-59`) ; l’inscription dispose de contrôles supplémentaires.

Cela ne signifie pas qu’aucune limitation n’existe : les quotas Auth, le CDN et un WAF peuvent compléter l’application. Leur configuration n’a pas été consultée. Confirmer limites IP/compte, temporisation, protection contre le credential stuffing, quotas d’emails, alertes et procédure de déblocage. Ne pas tester par rafales contre la production ; utiliser un environnement autorisé avec seuils convenus. Un compteur mémoire dans un processus serverless ne serait pas une protection partagée suffisante.

### EXP-02 — Confidentialité et cycle de vie des pièces

`lib/client-verification/actions.ts:27-29` envoie les trois pièces KYC au scanner configuré, puis en pièces jointes via Resend au destinataire privé configuré. `lib/client-portal/document-actions.ts:26-33` suit le même principe pour les documents. Le transport HTTPS et l’encodage base64 ne constituent pas un chiffrement de bout en bout des pièces email.

L’absence d’archivage des octets dans la plateforme n’implique donc pas l’absence de copies dans le scanner, le service d’envoi, la messagerie ou leurs sauvegardes. Vérifier nécessité/minimisation, information et base légale, sous-traitants et localisation, durées de conservation, suppression, accès nominatifs/MFA à la boîte et absence de pièces dans les journaux. Pour des pièces d’identité réelles, envisager un espace documentaire chiffré avec droits et durée d’accès contrôlés. Il s’agit d’une revue de flux, pas d’une conclusion juridique de conformité ou de non-conformité.

### EXP-03 — Codes administratifs sans expiration

La migration `supabase/client-migrations/202611300009_withdrawal_management.sql:3-7,65-98` remplace volontairement l’expiration initiale par une durée illimitée. Il s’agit d’une exigence fonctionnelle existante, pas d’une régression à corriger silencieusement. Le code reste associé à la demande/étape, limité à cinq essais, à usage contrôlé et remplaçable ; des contrôles d’identité, MFA et d’état s’appliquent. `lib/withdrawal-tracking/crypto.ts` utilise HMAC contextualisé et AES-GCM pour la protection des codes.

Risque résiduel : un code divulgué peut rester utile plus longtemps tant que les autres conditions sont réunies. Documenter cette acceptation et prévoir remplacement/révocation après incident, changement de destinataire ou clôture. Ne pas assimiler ce code à une autorisation bancaire ; le suivi reste administratif, même à 100 %.

## 5. Protections positives observées

- Identités relues côté serveur via `getUser`, email administrateur confirmé et autorisé ; configuration distincte des espaces client et administrateur ; cookies privés avec options de sécurité et périmètres dédiés (`lib/admin/auth*`, `lib/client/auth*`).
- Passerelle à clé élevée marquée `server-only`, activée explicitement, avec revérification d’identité, exigence `aal2` et contrôle SQL des rôles (`lib/platform-admin/bridge.ts`, migration 003).
- Schéma privé, révocation des accès directs et RLS ; fonctions sensibles avec contrôles d’identité, propriétaire, état du compte et MFA. Ces observations portent sur les migrations versionnées, pas sur les permissions actuellement déployées.
- Registre interne avec écritures équilibrées et immuables, contrôle de concurrence, limites et idempotence dans la migration 003 ; séparation entre registre administratif et paiement externe.
- Documents limités en taille/type et en cadence ; scanner bloquant, requêtes externes avec délais et sans suivi des redirections ; destinataires privés configurés. Photos décodées et réencodées via Sharp avec limites de taille/dimensions (`lib/client-verification/photo.ts`).
- Dispatch des notifications protégé par secret, comparaison de condensats à temps constant ; refus 401 observé localement sans secret (`app/api/notifications/dispatch/route.ts`).
- Pages privées marquées `no-store`, redirections d’authentification cadrées et démonstrations séparées. Le formulaire public `/demande` doit rester local, sans collecte silencieuse ; aucun mécanisme de collecte n’a été ajouté par cet audit.

## 6. Limites et suite proposée

Non vérifiés : domaine de production, TLS/CDN/WAF/HSTS réels, configuration Auth/MFA/CAPTCHA/SMTP distante, déploiement et permissions SQL réels, comptes croisés réels, efficacité du scanner, délivrabilité email, journaux et alertes, rotation des secrets, sauvegardes/restauration et contrats de sous-traitance. Aucun test intrusif, aucune utilisation de vrais dossiers clients ni aucun paiement externe. Les tests automatisés, mocks et bases locales ne remplacent pas ces validations.

La migration 010 des références internes est présente dans le dépôt mais son application distante n’a pas été effectuée ni confirmée dans cette session. Aucun déploiement, changement de paramètres distants ou correctif applicatif n’est inclus dans ce livrable.

**Ordre recommandé :**
1. Vérifier les paramètres Auth/MFA et les protections anti-abus avec le propriétaire ; durcir SEC-02 avec tests de récupération.
2. Généraliser les en-têtes et déployer progressivement la CSP (SEC-01).
3. Valider scanner, traitement du contenu PDF et cycle de vie KYC avant collecte de pièces réelles (SEC-03 / EXP-02).
4. Effectuer une recette de sécurité autorisée sur environnement de préproduction représentatif : utilisateurs A/B, rôles administrateur, sessions `aal1`/`aal2`, limites, révocation et permissions SQL effectives.

**Conclusion :** audit local achevé, durcissements identifiés, sécurité de production non certifiée. Les constats ne justifient ni une promesse d’inviolabilité ni une note globale artificielle.
