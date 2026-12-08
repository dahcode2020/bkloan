# Reprise des changements de `arena/a9ea950a-bkloan`

## Source et méthode

- Branche de travail conservée : **`arena/4e037cef-bkloan`**.
- Point de départ local : `eb9f963` (kit Bolt et audit local présents).
- Source récupérée : **`c2f74ba6e5524b3e217fc43507e2f81350988eaf`**, précédée de `1f206f7` sur `arena/a9ea950a-bkloan`.
- L’historique source est regroupé en deux commits applicatifs après le commit initial commun, sans commits intermédiaires distincts pour chaque étape. La reprise a donc été effectuée par comparaison de contenu, pas par fusion aveugle de l’historique ni remplacement complet de la branche.
- Aucune création/changement de branche, aucune modification de `main`, aucune suppression des livrables propres à cette branche.

## Changements repris

| Domaine | Contenu |
| --- | --- |
| Images | Six visuels Facebook PNG et leur archive d’origine, repris à l’identique. Les visuels de financement et les huit tuiles du portail déjà présents sont conservés. |
| Accueil | Nouvelle composition `HomePage`, CSS limité à l’accueil, navigation mobile, présentation des solutions/projets, liens utiles et animations respectant la préférence de mouvement réduit. |
| Sécurité technique | En-têtes généraux `nosniff`, permissions et politique de référent ; suppression de `X-Powered-By` ; callbacks fermés en 503 sans configuration et redirections vers l’origine canonique seulement ; intégration iframe Bolt/StackBlitz limitée au développement sur les pages publiques/démos prévues. |
| KYC | Nouvelles pièces : identité, justificatif de domicile, contrat de partenariat. Migration CLIENT 011 et conservation des libellés/types des anciens dossiers. Interface, validation, emails, démos et mentions alignés. |
| Cartes | Démonstration locale avec banques d’exemple, sans collecte de PAN/CVV/PIN ni connexion Skyflow réelle ; masquage automatique et disparition au rechargement. |
| Langues | Sélecteur FR/EN/DE/ES, préférence locale, détection de langue du navigateur, navigation traduite, certains libellés multilingues et messages FR/EN. **Couverture partielle**, signalée dans l’interface et documentée. |
| Documentation | Instructions Bolt/Webpack, préparation Skyflow, état des traductions, revue de sécurité ciblée de la source et tests associés. |

## Adaptations nécessaires sur cette branche

1. **Kit Bolt conservé et actualisé** : l’installation CLIENT neuve compose maintenant 002 → 011 dans une transaction. Le manifeste, les tests et les vérifications tiennent compte de 011 ; le contrat RPC demeure en version 9. La vérification catalogue contrôle les nouveaux types KYC.
2. **README, variables et mémoire Bolt fusionnés** : maintien du nom de branche actuel, des commandes `db:prepare:bolt` / `db:check-config` et des prérequis d’identités ADMIN/CLIENT distinctes.
3. **Audit existant conservé** : `docs/security-audit-2026-11-30.md` et ses preuves restent un instantané de la révision examinée. `docs/security-audit.md` provenant de la source le complète sans prétendre le remplacer. Les ajouts d’en-têtes ne constituent pas une résolution totale de SEC-01 : CSP complète/HSTS restent à valider ; SEC-02 (garde MFA explicite du changement de mot de passe admin) et SEC-03 (heuristique PDF) ne sont pas corrigés par cette reprise.
4. **Correction de rendu identifiée en recette** : taille explicite de police du grand SVG de marque de l’accueil. Sans cette taille, les lettres de la source étaient presque aplaties avec leur longueur SVG imposée. Un test de non-régression est ajouté.

## Vérifications locales

- `npm audit --json` : aucune vulnérabilité connue signalée pour l’arbre installé au moment du contrôle.
- `npm run db:prepare:bolt` : génération des deux installateurs et du manifeste, sans connexion distante.
- `npm run typecheck`, `npm test` et `npm run build` : exécutés sur le résultat intégré ; **233 tests réussis**, aucun échec.
- Recette navigateur desktop/mobile : accueil et ses images locales, menu, interactions de solutions, liens, absence de débordement à 320/375/768/1440 px ; FR/EN/DE/ES et préférence persistante ; notice de traduction partielle.
- Vérifications HTTP locales : en-têtes généraux présents, politique privée `no-referrer` conservée, absence de `X-Powered-By`, accès privé anonyme redirigé et callbacks sans configuration en 503 sans redirection.
- Portail : huit images chargées, liens et légendes conservés, grille mobile et animation verticale épinglée sur écrans hauts ; clavier, mouvement réduit et contenu sans JavaScript.
- Démonstration client : douze rubriques, vues par devise, navigation mobile, filtres, exports CSV/Excel/PDF et reçus, refus des écritures même après manipulation locale de l’interface, absence d’appel fournisseur ou d’envoi de données, fermeture au rechargement.
- Cartes : exemple sans champ bancaire sensible, masquage après 60 secondes avec horloge de test et effacement au rechargement ; nouveaux libellés KYC et démonstration admin accessibles.
- Formulaire public : validation, aperçu/modification, grâce de 36 mois au-dessus de 10 millions, téléchargement PDF réel et impression, absence de persistance ou de transmission des données saisies, réinitialisation au rechargement.
- Contrôle visuel des captures desktop/mobile de l’accueil.

Les images locales ont été vérifiées chargées. Une image Unsplash préexistante incluse dans le simulateur dépend toujours d’un accès externe ; son chargement n’est pas validé dans cet environnement réseau restreint. Aucun visuel supplémentaire n’a été régénéré par cette intégration.

## Limites et mise en service

- Aucun déploiement distant ni installation SQL sur Bolt/Supabase effectué. Le succès des tests locaux ne valide pas les paramètres Auth, emails, MFA, scanner, API ou permissions d’une infrastructure distante.
- Si une base est déjà installée jusqu’à 010, ne pas relancer le kit d’installation neuve : sauvegarder, vérifier l’historique réel et appliquer uniquement la migration 011 selon `docs/client-verification.md`. Si elle est neuve et compatible, suivre `docs/bolt-database.md`.
- Les traductions, documents légaux, PDF et messages ne sont **pas intégralement localisés**. Voir `docs/internationalisation.md`.
- Aucune carte réelle n’est associable ; Skyflow reste non connecté. Voir `docs/skyflow-card-sandbox.md`.
- La source n’a pas reçu de push et son état n’a pas été modifié.
