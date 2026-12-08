> Note d’intégration : ce document provient de la branche `arena/a9ea950a-bkloan` (révision `c2f74ba`) et décrit sa revue ciblée. Il complète, sans le remplacer, [l’audit local de cette branche](security-audit-2026-11-30.md). Les nouvelles validations sont consignées dans [le compte rendu d’intégration](integration-a9ea950a.md). Aucun contrôle distant ni certification de production n’est impliqué.

# Audit de sécurité ciblé — 6 décembre 2026

## Périmètre et limites

Revue statique ciblée du dépôt : configuration Next/Bolt, en-têtes, authentification et callbacks admin/client, cookies, contrôles d’accès, inscription, endpoint de notifications et transmission de documents. Vérification des dépendances installées par `npm audit` et exécution des tests automatisés locaux. Ce n’est ni un test d’intrusion complet, ni une certification ; aucun compte, projet Supabase, domaine ou déploiement réel n’a été inspecté. Les résultats dépendent de la configuration de production.

## Résultats et corrections

| Priorité | Constat | État |
| --- | --- | --- |
| Moyenne, selon la configuration du proxy | Si la configuration d’authentification manquait, les callbacks construisaient une redirection absolue depuis l’origine de la requête. Un en-tête Host non fiable peut conduire à une redirection vers un domaine non souhaité. | Corrigé : réponse 503 non mise en cache si la configuration manque ; sinon seule l’origine canonique configurée est utilisée. |
| Faible | Le site public ne définissait pas explicitement `nosniff`, une politique de permissions et une politique de référent générale ; Next pouvait identifier sa technologie. | Corrigé : en-têtes généraux ajoutés, `X-Powered-By` supprimé. La politique de référent plus stricte des routes privées est conservée. |
| Fonctionnel / sécurité | La politique iframe de la page publique client et des démos ne reconnaissait pas les hôtes Bolt/StackBlitz. | Corrigé **en développement uniquement** pour ces pages ; l’administration et les pages privées restent interdites en iframe. Ne pas utiliser de données réelles en aperçu. |
| Information | `npm audit` ne signale aucune vulnérabilité connue pour l’arbre installé au moment du contrôle. | À répéter régulièrement : une absence de signalement ne garantit pas l’absence de vulnérabilité. |

Les actions privées examinées utilisent une identité vérifiée par le fournisseur, des contrôles serveur et des mécanismes en base ; les cookies sont HTTP-only, limités par chemin et sécurisés quand l’origine est HTTPS. Les documents sont désactivés par défaut et leur transmission exige un scanner configuré. Ces propriétés n’ont pas été vérifiées contre une infrastructure réelle.

## Avant production

1. Contrôler les URL canoniques HTTPS, les projets Supabase distincts, RLS, rôles, MFA, quotas/rate limits, sauvegardes et migrations sur une copie avant activation. Les migrations 002–009 constituent le contrat v9 ; la migration complémentaire 010 et ses précautions sont décrites dans [références internes](random-internal-references.md).
2. L’inscription est désactivée par défaut. Si elle est activée, vérifier **dans Supabase** la confirmation email, Turnstile natif et les limites anti-abus : la présence d’une clé de site dans l’application ne prouve pas que le fournisseur valide le CAPTCHA. Recetter avec des tokens invalides, expirés et réutilisés.
3. Ne jamais activer la transmission de documents ou KYC avant validation du scanner, du destinataire, des habilitations, de la confidentialité et de la conservation. Ne jamais exposer les clés élevées, tokens et secrets dans le navigateur, Git ou les journaux.
4. Tester et déployer une CSP complète adaptée aux scripts, images, polices et services réellement utilisés (idéalement avec nonces), d’abord en mode rapport. La CSP existante des routes privées limite l’intégration, les formulaires, les objets et la base, mais **ne constitue pas une politique complète contre les scripts malveillants**. Vérifier aussi HSTS au niveau de l’hébergeur et HTTPS sur tout le domaine.
5. Réaliser un test d’intrusion indépendant et une revue juridique/confidentialité avant collecte de données personnelles ou exploitation financière. Vérifier la journalisation, les alertes, la gestion des incidents et la rotation des secrets.
6. Répéter `npm audit`, `npm test`, `npm run typecheck` et `npm run build` après chaque changement et contrôler les en-têtes sur le domaine effectivement déployé.
