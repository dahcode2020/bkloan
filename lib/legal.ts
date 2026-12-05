import { BRAND, BRAND_PHONE_LINE } from './brand';

export interface LegalSection { id: string; title: string; paragraphs: string[]; }
export interface LegalDocument { title: string; intro: string; sections: LegalSection[]; }
export const LEGAL_DRAFT_NOTICE = 'Version de travail à compléter et à faire valider avant publication définitive. Ce modèle ne constitue pas un avis juridique et ne certifie ni l’identité de l’exploitant, ni une affiliation, ni une autorisation d’exercer une activité financière. Il doit être adapté aux activités réelles et aux pays concernés, notamment la Suisse, la France et les autres marchés visés.';

export const LEGAL_NOTICES: LegalDocument = {
  title: 'Mentions légales',
  intro: `Informations relatives au site ${BRAND.name}, sur la base des éléments communiqués par son propriétaire. Les mentions signalées « À compléter » ne sont pas encore vérifiées ni finalisées.`,
  sections: [
    { id: 'editeur', title: '1. Éditeur et identité de l’exploitant', paragraphs: [
      `Nom du site : ${BRAND.name}.`,
      `Dénomination descriptive communiquée : « ${BRAND.descriptor} ». Adresse communiquée : ${BRAND.address}. Téléphones communiqués : ${BRAND_PHONE_LINE}.`,
      'À compléter : raison sociale exacte de la personne morale exploitante, forme juridique, siège social vérifié, registre du commerce et numéro d’immatriculation / IDE, numéro de TVA et capital social lorsque leur mention est applicable.',
      'À compléter : nom et qualité du représentant légal et du responsable de publication, ainsi qu’une adresse email professionnelle de contact.',
      'La mention de filiale, l’adresse et les numéros ci-dessus sont des déclarations du propriétaire du site. L’existence de l’entité, ses droits sur le nom et son rattachement juridique à Helvetia doivent être établis par des justificatifs avant toute présentation comme affiliation vérifiée.',
    ] },
    { id: 'hebergement', title: '2. Hébergement et réalisation technique', paragraphs: [
      'Le projet est configuré pour un déploiement sur Vercel. L’hébergeur effectif de l’instance de production, l’entité contractuelle, son adresse et ses coordonnées de contact restent à confirmer et à renseigner.',
      'Les images, vidéos ou autres ressources de tiers peuvent être chargées depuis des prestataires externes. Leur origine et les traitements techniques associés doivent être documentés dans l’information de confidentialité définitive.',
    ] },
    { id: 'activites-financieres', title: '3. Activités présentées et autorisations', paragraphs: [
      'Le site présente des activités de prêt direct, d’investissement et de crédit-bail. La disponibilité d’une prestation dépend de la situation du demandeur, du projet, du pays concerné et du cadre réglementaire applicable.',
      'À compléter avant toute commercialisation : statut exact de l’intervenant, activités effectivement autorisées, autorités de contrôle compétentes, numéros d’autorisation ou d’enregistrement, registres consultables et périmètre géographique autorisé, lorsque requis.',
      'Aucun agrément ni contrôle par une autorité suisse, française ou européenne n’est attesté par ce modèle. Le seul affichage d’une adresse suisse ou d’un numéro de téléphone ne démontre pas une autorisation financière.',
      'Les pages du site et les simulations ne constituent ni un accord de crédit, ni une offre ferme de financement, ni une recommandation personnalisée, ni une garantie de rendement ou de disponibilité des fonds.',
    ] },
    { id: 'donnees-personnelles', title: '4. Données personnelles et confidentialité', paragraphs: [
      'Le formulaire de demande et le simulateur actuels traitent les informations saisies dans la mémoire de l’onglet du navigateur, afin de préparer un aperçu et des PDF. Le code de ces formulaires ne prévoit ni enregistrement dans une base de données, ni stockage persistant local/session, ni transmission de leur contenu à une API de dépôt.',
      'L’espace client prévoit une inscription publique sur activation, avec email, mot de passe géré par un projet d’identité distinct, confirmation email et cookies de session limités à /espace-client. Une vérification Cloudflare Turnstile est prévue lors de l’inscription et, si configurée, de la connexion et de la récupération. Les données techniques nécessaires à cette vérification sont traitées par ce prestataire. Le fournisseur d’identité conserve les comptes clients, sessions et événements de sécurité selon les réglages à documenter ; ces comptes ne contiennent pas les formulaires de financement publics.',
      'Après activation et rattachement explicite, l’espace personnel conserve dans le projet clients les coordonnées de profil, bénéficiaires, demandes de gestion, réclamations, signalements, réponses et notifications internes. Un journal interne équilibré permet les soldes et relevés de gestion ; dépôts soumis à décision, retraits et virements internes immédiats après activation ne déclenchent aucun paiement externe. Des références personnelles au format IBAN avec clé volontairement invalide 00 servent uniquement au routage interne, sans ouverture bancaire. Les soldes initiaux et apports saisis manuellement ne prouvent pas des fonds réellement détenus. Des notices distinctes peuvent proposer des frais ou consignes sans débit automatique ni paiement exigé pour débloquer des fonds. Les actions d’un administrateur habilité sont auditées via un pont serveur privé. Le contrôle manuel des changements de profil, le rapprochement et la conservation doivent faire l’objet de procédures définies. Les documents et photos ne sont pas téléversés par ce socle. Les visites de démonstration publiques présentent seulement des données synthétiques, sans créer de session réelle.',
      'L’administration privée utilise, après configuration, un service d’identité Supabase Auth pour les comptes administrateurs : emails, mots de passe gérés par le fournisseur, sessions et événements techniques de sécurité. Des cookies de session sont limités à /admin ; ils ne sauvegardent pas les formulaires publics. Les durées, sous-traitants et transferts de ce traitement distinct doivent être finalisés dans l’information de confidentialité avant mise en service.',
      'Après activation explicite, un registre privé distinct permet aux collaborateurs habilités de saisir et conserver des profils de membres et entreprises (nom, email, état et décision manuelle de contrôle d’identité), comptes internes, opérations, justifications, habilitations et brouillons de messages. Les écritures et actions sont journalisées en base. Les espaces de test et de suivi interne sont séparés par leurs autorisations. Ce registre ne reçoit pas les formulaires publics, ne crée pas de comptes bancaires et ne transmet aucun ordre de paiement externe. La détention, le prêt ou le transfert de fonds réels pour des tiers nécessite une analyse juridique et réglementaire spécifique, même pour un groupe fermé.',
      'Avant activation du registre : déterminer l’entité responsable, les finalités et bases juridiques, les habilitations, les lieux et transferts de données, la conservation des profils et écritures, les sauvegardes, les règles d’archivage et de rectification ainsi que le contact pour les droits. Une décision de contrôle d’identité consignée ne constitue pas une certification KYC ni une vérification automatisée de documents. Aucun numéro de carte, cryptogramme ou justificatif d’identité n’est collecté par ce module initial.',
      'L’actualisation de la page efface la saisie locale du formulaire public de demande, et non les données déjà enregistrées dans le registre privé. Les fonctions propres au navigateur, notamment l’autoremplissage ou la restauration de session, restent sous le contrôle de l’utilisateur. Les fichiers téléchargés et les impressions restent sur les équipements ou services choisis par celui-ci.',
      'L’envoi de la demande par email n’est pas activé tant qu’aucune adresse destinataire n’est configurée. Si cette option est activée ultérieurement, elle ouvrira la messagerie de l’utilisateur ; le PDF devra être joint manuellement et l’envoi sera confirmé dans cette messagerie, non par le site.',
      'Cette absence de dépôt des formulaires ne signifie pas absence de tout traitement technique : l’hébergement, la sécurité, les accès réseau et les ressources externes peuvent notamment impliquer des adresses IP, des informations de connexion ou des journaux techniques.',
      'À compléter après audit : identité du responsable du traitement, contact pour la protection des données, finalités et bases juridiques des traitements effectifs, catégories de données et destinataires, durées de conservation, sous-traitants, lieux d’hébergement, transferts internationaux et garanties éventuelles.',
      'Selon le droit applicable et les conditions prévues par celui-ci, les personnes concernées peuvent notamment disposer de droits d’information, d’accès, de rectification, d’effacement, de limitation, d’opposition ou de portabilité, ainsi que de la possibilité de saisir l’autorité compétente. Le contact et les modalités effectives d’exercice de ces droits doivent être indiqués avant publication définitive.',
      'Les champs bancaires et le numéro de sécurité sociale sont facultatifs au stade de préparation. Ne renseignez ces données sensibles que si leur nécessité vous a été expliquée ; ne communiquez aucun mot de passe, code de sécurité bancaire ou code d’authentification.',
    ] },
    { id: 'cookies', title: '5. Cookies, traceurs et ressources externes', paragraphs: [
      'Les formulaires ne mettent pas en place de cookie de sauvegarde de leurs valeurs. Les mécanismes de l’hébergeur et les ressources externes doivent toutefois être audités séparément ; l’absence de tout cookie ou traceur sur l’ensemble du parcours n’est pas garantie par cette mention.',
      'À compléter : liste des cookies et traceurs effectivement utilisés, leurs finalités, leurs durées et les moyens de choix ou de retrait, avec un mécanisme de consentement lorsque la réglementation l’exige. Aucun outil non nécessaire soumis au consentement ne doit être activé avant ce consentement lorsque celui-ci est requis.',
    ] },
    { id: 'propriete-intellectuelle', title: '6. Contenus et propriété intellectuelle', paragraphs: [
      'Les textes, éléments graphiques, logiciels, photographies et signes distinctifs peuvent être protégés par des droits de propriété intellectuelle. Toute utilisation au-delà des droits accordés ou des exceptions légales nécessite l’autorisation du titulaire concerné.',
      'Les droits des tiers, notamment sur les polices, ressources externes et marques éventuellement citées, sont réservés. L’éditeur doit vérifier qu’il dispose des droits nécessaires à leur utilisation ; leur présence ne démontre aucun partenariat.',
      'Certaines scènes de travail sont des illustrations générées par intelligence artificielle. Elles ne représentent pas une équipe réelle, des clients identifiés ni une preuve de réalisation d’un financement.',
    ] },
    { id: 'contact-reclamations', title: '7. Contact et réclamations', paragraphs: [
      `Pour les renseignements généraux, les numéros communiqués sont : ${BRAND_PHONE_LINE}.`,
      'À compléter : adresse email de contact, service et procédure de réclamation, modalités de réponse, médiateur ou organisme de règlement extrajudiciaire compétent et coordonnées lorsque ces dispositifs sont applicables. Aucun médiateur ni délai contractuel ne peut être déduit de ce modèle.',
    ] },
    { id: 'mise-a-jour', title: '8. Version et validation', paragraphs: [
      'Version : projet initial. Date de validation et d’entrée en vigueur : à renseigner après revue juridique et vérification des informations de l’exploitant.',
      'Toute modification des fonctionnalités, des prestataires, de la collecte de données ou de l’activité nécessite une réévaluation de ces mentions. Consultez également les Conditions d’utilisation du site.',
    ] },
  ],
};

export const TERMS_OF_USE: LegalDocument = {
  title: 'Conditions d’utilisation',
  intro: `Ces conditions décrivent l’usage du site ${BRAND.name} et de ses outils actuels. Elles ne remplacent pas les conditions particulières d’un éventuel contrat de financement ou d’investissement.`,
  sections: [
    { id: 'objet', title: '1. Objet et périmètre', paragraphs: [
      'Le site présente des solutions de prêt, d’investissement et de crédit-bail, un simulateur, un formulaire préparatoire, des fonctions d’aperçu, d’impression et de téléchargement PDF. Les activités et pays éligibles restent soumis aux autorisations et vérifications applicables.',
      'Le site n’organise actuellement ni signature de contrat de financement, ni versement de fonds, ni paiement de frais, ni dépôt automatique d’une demande auprès d’un établissement. L’espace client dispose d’une page d’accès et de parcours de connexion, d’inscription et de récupération à activer après configuration du service d’identité et des protections. Après activation et provisionnement, l’espace personnel présente les comptes et mouvements de gestion autorisés et permet des demandes de dépôt, étude de crédit, modification de profil et assistance, ainsi que des retraits et virements internes autonomes après activation. Les demandes sont enregistrées pour contrôle, sans exécution de paiement externe ni accord automatique. Les retraits et virements sont immédiatement consignés dans le registre, pas exécutés auprès d’une banque. Les références INT ne sont pas des IBAN ; les relevés et reçus ne certifient pas un mouvement bancaire. Une visite publique distincte contient uniquement des exemples fictifs.',
    ] },
    { id: 'acces', title: '2. Accès au site et prise de connaissance', paragraphs: [
      'La consultation du site public ne nécessite actuellement pas de compte. L’administration privée est réservée aux comptes explicitement autorisés, avec email confirmé et mot de passe géré par le fournisseur d’identité ; elle est distincte des comptes clients et de leur service d’identité. L’inscription client, lorsqu’elle est activée, nécessite une confirmation email et une vérification anti-robot ; elle n’accorde aucun droit administrateur. L’utilisateur conserve à sa charge son accès Internet et son équipement. Il est invité à prendre connaissance de ces conditions et des Mentions légales avant d’utiliser les outils.',
      'Aucune case d’acceptation contractuelle de ces conditions ni aucun contrat de prestation payante n’est mis en place par cette page. La portée juridique de ces conditions, leur mode d’acceptation lorsqu’il est nécessaire et leur opposabilité doivent être validés selon les usages et le droit applicables.',
      'L’accès peut être interrompu pour maintenance, sécurité, incident technique ou évolution du service. Les obligations légales impératives et les engagements contractuels particuliers, s’il en existe, demeurent applicables.',
    ] },
    { id: 'simulation', title: '3. Simulations et limites des estimations', paragraphs: [
      'Les calculs sont indicatifs, non contractuels et ne valent ni approbation d’un dossier ni promesse d’octroi. Les taux, durées et montants proposés par l’outil ne garantissent pas l’éligibilité à une offre réelle.',
      'Le simulateur utilise un amortissement à capital constant, des mensualités dégressives et des arrondis au centime. Le taux nominal annuel et la période de grâce sont déterminés automatiquement par le montant, selon le barème affiché. La grâce simulée ne comporte ni paiement, ni intérêts, ni capitalisation.',
      'La durée de remboursement saisie exclut la grâce ; la durée totale inclut celle-ci. Les frais, assurances, garanties, impôts et coûts de change ne sont pas inclus. Le taux nominal affiché n’est pas un TAEG.',
      'Les devises proposées ne déclenchent aucune conversion. Les limites techniques de l’outil ne correspondent pas à des plafonds d’octroi autorisés ou garantis.',
      'Pour l’investissement et le crédit-bail, les chiffres du formulaire sont une illustration de prêt : ils ne constituent ni des conditions d’investissement, ni un rendement prévisionnel, ni des loyers contractuels. L’investissement comporte notamment un risque de perte en capital et d’illiquidité. Un crédit vous engage et doit être remboursé ; vérifiez vos capacités de remboursement avant tout engagement.',
    ] },
    { id: 'formulaire', title: '4. Formulaire, déclaration et documents', paragraphs: [
      'L’utilisateur est responsable de l’exactitude et de la pertinence des informations qu’il renseigne. Il ne doit pas saisir les données d’autrui sans habilitation et base juridique appropriée. Les champs facultatifs peuvent rester vides lorsque leur utilité n’est pas établie.',
      'La validation du formulaire ouvre un aperçu local ; elle ne transmet pas un dossier, ne crée pas de compte et n’entraîne aucun accord financier. La déclaration sur l’honneur jointe au document ne constitue pas une signature électronique certifiée et ne dispense pas le futur destinataire d’informer la personne sur les vérifications envisagées et leur base juridique.',
      'L’utilisateur peut modifier son aperçu, effacer sa saisie, télécharger un PDF et imprimer le récapitulatif. Il doit vérifier le contenu du document avant toute transmission. Les fichiers exportés restent sous son contrôle et doivent être conservés et partagés avec précaution.',
      'L’option email est actuellement désactivée dans l’attente du destinataire. Son éventuelle activation ouvrira la messagerie de l’utilisateur, depuis laquelle celui-ci choisira le compte expéditeur, ajoutera manuellement le PDF et confirmera l’envoi. Le site ne confirme pas la réception ni la prise en charge d’un dossier par un tiers.',
    ] },
    { id: 'usage-licite', title: '5. Utilisation loyale et sécurité', paragraphs: [
      'L’utilisateur s’engage à ne pas perturber le fonctionnement du site, contourner ses mesures de sécurité, introduire de code malveillant, extraire des données illicitement ou utiliser les contenus et outils à des fins trompeuses, frauduleuses ou contraires à la loi.',
      'L’utilisateur protège son équipement et évite de saisir des informations confidentielles sur un appareil partagé. Il vérifie l’identité et les coordonnées du destinataire avant de transmettre un dossier et ne communique jamais de mots de passe ni de codes bancaires de sécurité.',
    ] },
    { id: 'donnees', title: '6. Confidentialité et services tiers', paragraphs: [
      'Les modalités actuelles de traitement local des formulaires, les limites liées aux fonctions du navigateur, ainsi que les informations techniques et les points restant à compléter figurent dans la rubrique Données personnelles des Mentions légales.',
      'Les services externes, tels que l’hébergement, les médias distants et la messagerie choisie par l’utilisateur, peuvent appliquer leurs propres conditions et politiques. L’éditeur reste tenu de ses obligations légales concernant les prestataires et traitements qu’il détermine.',
    ] },
    { id: 'responsabilite', title: '7. Informations, disponibilité et responsabilité', paragraphs: [
      'L’éditeur doit veiller à la qualité des informations et au fonctionnement des outils dans les limites de ses obligations. Des erreurs, indisponibilités ou différences entre une estimation et une proposition réelle peuvent néanmoins survenir ; toute anomalie doit pouvoir être signalée au contact à compléter dans les Mentions légales.',
      'L’utilisateur ne doit pas prendre une décision financière sur la seule base d’une simulation et peut solliciter un professionnel qualifié pour une analyse de sa situation. Toute proposition réelle doit faire l’objet d’une information et d’une documentation appropriées avant engagement.',
      'Aucune disposition de ce modèle n’exclut ou ne limite une responsabilité qui ne peut légalement l’être, ni les garanties et droits impératifs des consommateurs. La portée des responsabilités doit être adaptée au service réel et au droit applicable.',
    ] },
    { id: 'droits-contenus', title: '8. Réutilisation des contenus', paragraphs: [
      'Les droits de propriété intellectuelle des titulaires concernés et les exceptions légales doivent être respectés. La consultation du site n’emporte pas cession des droits sur les contenus ou les marques. Les précisions correspondantes figurent dans les Mentions légales.',
    ] },
    { id: 'evolution', title: '9. Évolution du site et des conditions', paragraphs: [
      'Le site et ces conditions peuvent évoluer. La version validée devra porter une date d’entrée en vigueur et être conservée selon les exigences applicables. Une modification ne saurait supprimer rétroactivement des droits acquis ou modifier un contrat distinct sans respecter les règles correspondantes.',
      'L’activation effective des comptes clients ou la mise en place future d’un stockage de dossiers, d’un envoi serveur, d’un paiement ou d’une souscription nécessitera des conditions et informations complémentaires adaptées avant activation.',
    ] },
    { id: 'droit-litiges', title: '10. Droit applicable et règlement des différends', paragraphs: [
      'À compléter après identification de l’exploitant et des marchés effectivement desservis : droit applicable, modalités de réclamation et, si pertinent, mécanismes de médiation ou de règlement extrajudiciaire.',
      'L’adresse communiquée à Bâle ne suffit pas à déterminer à elle seule l’ensemble des règles applicables. Aucun choix exclusif de tribunal, renoncement à un recours ou arbitrage obligatoire n’est fixé par ce projet. Les règles impératives de protection du consommateur et de compétence juridictionnelle restent réservées.',
      'Version : projet initial. Date de validation et d’entrée en vigueur : à renseigner après revue juridique.',
    ] },
  ],
};
