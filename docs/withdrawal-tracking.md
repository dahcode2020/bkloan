# Suivi administratif des retraits — v7

## Limites et libellés

Ce module gère des étapes **internes**, pas un réseau bancaire. Il n’exécute aucun virement, ne certifie aucun paiement et ne vérifie pas automatiquement les preuves externes. Les codes sont **gratuits**, temporaires et à usage unique ; aucune somme ne doit être demandée pour les obtenir ou les saisir. Ils ne doivent jamais être présentés comme des codes d’autorisation bancaire.

- **100 % = « Étapes administratives terminées »**. La réservation reste en place et le solde n’est pas débité par cette progression.
- Action séparée existante : consignation d’un paiement effectué et réellement vérifié **hors plateforme** par l’admin, avec référence, motif d’audit et confirmation `PAIEMENT_EXTERNE_VERIFIE`. Elle seule poste l’écriture manuelle, libère la réservation et autorise le libellé : **« Délai indicatif de réception : 1 à 5 jours ouvrés, sous réserve des délais et contrôles bancaires. »** Aucune date ou réception n’est garantie ; le registre n’est pas une preuve bancaire.
- Si un plan a été publié, la consignation est interdite avant sa fin. Les anciens paiements sans plan restent consultables à 100 %, explicitement comme consignations manuelles. Une annulation comptable retire le libellé de délai et ne rappelle pas un paiement bancaire.

## Déploiement coordonné

1. Sauvegarder le projet **CLIENT** et tester la migration sur une copie. Appliquer **002 → 003 → 004 → 005 → 006 → 007** ; sur une base v6, appliquer seulement `supabase/client-migrations/202611300007_withdrawal_tracking.sql`. Ne pas appliquer au projet ADMIN, ni réexécuter les anciennes migrations.
2. Déployer le code en maintenance coordonnée : snapshots et capacités annoncent **7**. Les gardes client/admin refusent les anciennes versions, même si l’option de suivi est désactivée.
3. Conserver portail, pont serveur, habilitations staff, confirmation email et AAL2 configurés comme précédemment. Ajouter `WITHDRAWAL_TRACKING_ENABLED=true` et **`WITHDRAWAL_CODE_SECRET` d’au moins 32 caractères cryptographiquement aléatoires**, uniquement dans le gestionnaire de secrets serveur. Aucun préfixe `NEXT_PUBLIC_`. Secret distinct des clés Supabase, Resend et dispatch ; ne pas le partager dans le chat, Git ou les logs.
4. Canal plateforme : aucun prestataire email nécessaire. Canal email : activer `RESEND_DELIVERY_ENABLED`, configurer domaine validé et `RESEND_*`, ainsi que `CLIENT_SITE_URL` canonique HTTPS. Le destinataire vient exclusivement de l’adresse confirmée de l’identité CLIENT ; aucun destinataire arbitraire n’est accepté. L’envoi de codes est synchrone et dédié, distinct de la file des notifications génériques.
5. Valider la politique de confidentialité, la nécessité des motifs/notices, la durée de conservation et les habilitations avant production. Ce module ne remplace aucun contrôle réglementaire ou bancaire.

Rotation du secret : les enveloppes existantes deviennent illisibles et les anciens codes ne correspondent plus aux HMAC. Suspendre les émissions pendant la rotation, puis réémettre explicitement les codes encore nécessaires. Ne pas changer de secret entre deux instances actives. Les anciens codes expirent au bout de quinze minutes mais leurs métadonnées restent en base ; pas de purge automatique livrée. Prévoir une politique de rétention et sauvegarde pour messages et métadonnées (tables privées et messages immuables).

## Parcours

**Admin → Demandes ou Dépôts :** publier de 1 à 8 étapes, avec pourcentages entiers strictement croissants de 1 à 99, intitulé, motif et notice rouge facultative. Le plan est figé dès publication pour éviter de changer les conditions en cours de route. Un mauvais plan doit conduire à un rejet/annulation explicite puis à une nouvelle demande, pas à une réécriture silencieuse. Ouvrir le suivi pour émettre un code par canal privé ou email et répondre au client. La discussion s’actualise toutes les dix secondes pendant son ouverture. L’auditeur peut consulter mais pas publier, envoyer un message ni émettre un code.

**Client → Retraits ou Messages :** le bouton de statut s’active dès publication du suivi ou consignation d’un paiement extérieur vérifié. Fenêtre modale native, pourcentage accessible, animation limitée à la progression persistée (réduction de mouvement respectée), étapes consultables, motif et notice rouge. Le code plateforme est révélé uniquement dans cette fenêtre au client concerné. Un code correct passe à l’étape suivante, puis à 100 % après la dernière étape. La fenêtre affiche une discussion privée par demande et s’actualise toutes les dix secondes si visible, au retour sur l’onglet ou manuellement. Ce n’est pas une connexion WebSocket et la livraison instantanée n’est pas garantie. Aucun mot de passe, TOTP, code bancaire ou document sensible ne doit y être envoyé.

La discussion est close lorsque la demande n’est plus en attente. Les dossiers annulés/rejetés restent consultables comme historique, sans permettre l’utilisation de codes. Le bouton d’un dossier sans plan ni paiement consigné reste désactivé. Démonstrations publiques : exemples fictifs et gestionnaires locaux en lecture seule, aucun code réel ni transmission.

## Sécurité et échecs

- Six chiffres aléatoires générés côté serveur, HMAC-SHA256 lié au retrait, à l’étape et à l’identifiant du code. Le code privé plateforme est conservé sous AES-256-GCM authentifié avec le même contexte ; aucun code brut dans les snapshots, l’audit ou les messages. Les admins et auditeurs ne voient jamais le code. Seul le client propriétaire obtient le code déchiffré via une action serveur authentifiée ; les réponses privées ne doivent pas être mises en cache.
- Durée de quinze minutes, cinq essais incorrects persistants maximum. Une seule émission par minute **sur une même étape**, vingt par heure par retrait ; chaque nouvelle émission invalide immédiatement l’ancien code, même si l’email échoue. Pas de réessai automatique d’envoi de codes.
- Un code email est inutilisable tant que l’acceptation par Resend n’est pas enregistrée ; acceptation ne signifie pas livraison. Un résultat incertain/échoué exige vérification du prestataire et réémission manuelle après le délai de sécurité. Un timeout entre envoi et enregistrement échoue fermé.
- RPC séparées : écritures d’administration et émission/finalisation réservées au service serveur, lecture/validation/messages client sous identité propre ; propriété, identité confirmée, AAL2 pour les écritures, profil actif/KYC vérifié, compte actif et demande en attente. Un changement d’email invalide l’usage d’un code email adressé à l’ancienne identité.
- Tables privées RLS sans droits directs ; anciennes RPC v6 révoquées. Verrou global financier et verrou de suivi empêchent la double consommation et sérialisent progression/annulation/consignation. Les soumissions admin/messages utilisent des références idempotentes ; la validation d’un code déjà consommé ne fait pas progresser à nouveau.
- Au plus trente messages client par heure/identité et cent messages admin par heure/identité. Les vues affichent les cent derniers messages par dossier, dans l’ordre chronologique. Aucun HTML utilisateur rendu ni URL de callback arbitraire. Les notices rouges sont du texte informatif, pas des injonctions de paiement.

## Recette

`npm run typecheck`, `npm test`, `npm run build`. `tests/withdrawal-tracking.test.ts` exécute réellement les migrations 002–007 dans PostgreSQL PGlite avec identités de test : plan borné, isolation, restrictions staff, secrets exclus des snapshots, codes erronés/expirés/remplacés, échecs email, passage 25→70→100 sans débit, discussion, idempotence, annulation, paiement distinct, contrepassation et compatibilité historique.

Une recette navigateur isolée complète ces tests avec Auth et Resend **simulés**, actions serveur réelles et PostgreSQL local. Elle ne prouve ni Supabase hébergé, ni livraison email réelle, ni conformité réglementaire, ni paiement bancaire. Aucune migration distante, configuration de production ou livraison réelle n’est effectuée automatiquement.
