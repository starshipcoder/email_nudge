# Iris CRM, la page du Mac pour suivre les utilisateurs d'Easy Way

La page de suivi des utilisateurs d'Easy Way, servie sur le Mac seulement (`http://localhost:4810`). Elle lit et écrit la base Firestore `email-nudge` par la connexion Google du Mac (`gcloud auth application-default login`) ; aucune clé dans ce dossier.

- `serveur.mjs` : le serveur local (127.0.0.1 seulement, hôte vérifié, écritures acceptées de la page seule).
- `suivi.mjs` : ce que la page sait faire (inscrits, fiche, prénom, réglages, journal).
- `firestore.mjs` : le client Firestore REST.
- `web/` : la page.
- `installer.sh` : la lance au démarrage du Mac (launchd).
- Tests : `node --test mac/test/suivi.test.mjs` (base en mémoire, sans réseau).
- « Aujourd'hui » ne lit que les actions prêtes ou reportées et les messages reçus, par une requête Firestore filtrée (`firestore.mjs`, `chercher`), jamais tout l'historique (BUG-EW-16). `node mac/mesurer-aujourdhui.mjs` compare les deux lectures sur la vraie base, en nombres seulement.

Spec : hephaistos, `notes/spec-crm-2026-11-21.md`. Au premier lancement, les envois sont coupés et le mode à blanc est mis.

## Garde-fous

Ce que le code tient aujourd'hui. Un agent qui code ici ne voit pas le cadrage d'Iris : il ne retire ni n'assouplit aucune de ces lignes sans l'accord du fondateur. Tout envoi à un utilisateur passe par une seule porte, `envoi.mjs`, `porteEnvoi().envoyerAction` ; rien d'autre n'appelle Resend pour écrire à quelqu'un.

**Rien ne part sans le clic du fondateur**
- Envoi automatique éteint par défaut (fondateur, 04/12 : le réglage `envoi_auto` l'allume) : la passe de chaque heure crée des actions « prêtes » (`preparer.mjs`, `preparer`) ; allumé, de 8 h à 20 h, elle envoie aussi les e-mails automatiques prêts par la porte (`auto.mjs`, `envoisAuto`), jamais une campagne ni sa relance, une demande d'avis ni une action à vérifier ; une plainte ou trois rebonds dans une passe l'éteignent, et sans retours de Resend lisibles la passe n'envoie rien. Chaque lot envoyé est noté au journal. Sinon, seule la route `POST /api/envoyer` (`serveur.mjs`, `application`) ou « Envoyer les prêtes » d'une campagne (`campagnes.mjs`, `campagnes().envoyer`) appelle la porte.
- Un seul clic sur « Envoyer à la personne », puis 5 secondes pour annuler ; le texte affiché est enregistré avant s'il a changé (`web/app.js`, `uneAction`).
- Les écritures ne viennent que de la page : serveur sur 127.0.0.1, hôte vérifié, en-tête `x-crm` exigé (`serveur.mjs`, `hoteAutorise` et `ecritureAutorisee`).

**Coupe-circuit et mode à blanc**
- Au premier lancement, envois coupés et mode à blanc (`suivi.mjs`, `REGLAGES_PAR_DEFAUT` et `suivi().reglages`) ; sans réglages lus, la porte se comporte de même (`envoi.mjs`, `envoyerAction`).
- Envois coupés : la porte refuse tout, adresse de test comprise (`envoi.mjs`, `envoyerAction`, « envois coupés »).
- À blanc : l'envoi est noté dans `crm_envois` mais rien ne part, l'action reste prête et ne compte ni pour l'écart de 72 h ni pour une relance (`envoi.mjs`, `envoyerAction` ; `campagnes.mjs`, `suivreMembre`).

**L'adresse de test**
- Sans expéditeur, adresse de réponse et adresse de test valides, rien ne part (`envoi.mjs`, `envoyerAction`, « réglage manquant ») ; ces adresses sont vérifiées à l'enregistrement (`suivi.mjs`, `suivi().changerReglage`).
- « M'envoyer un essai » part à l'adresse de test seulement, sujet préfixé `[ESSAI]`, sans toucher l'action (`envoi.mjs`, `envoyerAction`, canal `test_moi`).
- Un utilisateur de test (`is_test_user` ou fiche `test`) reçoit à l'adresse de test, jamais à la sienne (`envoi.mjs`, `envoyerAction`).
- Une campagne dont le nom commence par TEST ne vise que les utilisateurs de test ; les autres ne les visent jamais (`campagnes.mjs`, `concernes`).

**Une fois par personne, et pas trop souvent**
- L'e-mail aux abonnés payés qui résilient : seulement un arrêt par la personne (pas une carte refusée ni un remboursement), préparé 24 h après l'arrêt, une seule fois par personne, même si elle revient puis repart (`preparer.mjs`, `candidats` et `preparer`) ; la porte refuse une seconde résiliation à qui en a déjà reçu une (`envoi.mjs`, `envoyerAction`, « déjà écrit à son départ »).
- La relance d'un onboarding abandonné (inscrit depuis 1 à 14 jours, onboarding non fini, ni essai ni abonnement) et l'action « contacter » d'un gros utilisateur se créent une seule fois par personne, jamais pour un désinscrit ou une adresse en rebond ; la relance ne part pas à qui s'est abonné entre-temps (`contacter.mjs`, `preparerContacts` ; `envoi.mjs`, `gardeFouType`).
- L'e-mail de bienvenue ne vise ni un compte de test, ni un désinscrit, ni une adresse en rebond. Envoyé, il retient 72 h tout autre e-mail à la personne : avec l'essai d'une semaine, une bienvenue envoyée au plus tard 3 jours après l'inscription laisse encore partir le rappel de fin d'essai (à envoyer au plus tard 12 h avant la fin), de justesse ; un essai plus court le ferait expirer.
- Un ancien utilisateur qui recrée un compte (de l'usage, un essai ou un paiement dans Mixpanel au moins 7 jours avant l'inscription de la fiche) ne reçoit ni bienvenue ni relance d'onboarding ; l'index des identifiants relie aussi un id RevenueCat cité dans les propriétés d'un événement de l'app sous un autre distinct_id (BUG-EW-15 ; `dossier.mjs`, `ancienUtilisateur` et `indexIds` ; `preparer.mjs`, `preparer` ; `contacter.mjs`, `preparerContacts` ; tests : `mac/test/ancien.test.mjs`). `node mac/compter-anciens.mjs` compte les bienvenues et relances déjà préparées qui touchent ce cas.
- L'e-mail de bienvenue : préparé chaque adresse donnée dans les 72 h après l'inscription, une seule fois par personne ; il expire au bout de ces 72 h (`suivi.mjs`, `REGLAGES_PAR_DEFAUT` ; `preparer.mjs`, `bienvenues` et `preparer`).
- Deux bienvenues, textes validés mot pour mot par le fondateur (07/12, EW-91) : le livreur reçoit `bienvenue_livreur` (ses adresses du jour), tout autre métier, inconnu ou absent, `bienvenue` (ses clients) ; même sorte « bienvenue », donc même réglage « en essai ». Le métier est celui de l'onboarding : `role` de la fiche Firebase, sinon le dossier Mixpanel (`brouillons.mjs`, `estLivreur` ; `preparer.mjs`, `actionBienvenue`). La carte des Réglages montre les deux textes français (`modeles.mjs`, `apercuBienvenue`).
- Chaque sorte d'e-mail automatique (fin d'essai, résiliation, essai annulé, bienvenue, onboarding abandonné, gros utilisateur) se met « en essai » dans les Réglages : elle se prépare, « M'envoyer un essai » marche, mais la porte refuse l'envoi à la personne et l'alerte du téléphone ne sonne pas (`sortes.mjs`, `enEssai` ; `envoi.mjs`, `envoyerAction` ; INT-EW-94). La bienvenue est en essai par défaut.
- Le même identifiant d'action ne se crée jamais deux fois, et un même départ vu deux fois (fiche Firebase et base Mixpanel) ne fait qu'une action en 7 jours (`preparer.mjs`, `preparer`).
- Le verrou `crm_envois/{action}` est créé avant l'appel à Resend : un second clic répond « déjà envoyé » ; Resend reçoit une clé d'idempotence (`envoi.mjs`, `envoyerAction` et `resendReel`).
- 72 h au moins entre deux e-mails à la même personne, sauf « Ton bug est corrigé » (`envoi.mjs`, `envoyerAction`, `ECART_HEURES`).
- 90 envois par jour au plus, heure de Paris, réglable de 1 à 90 (`envoi.mjs`, `PLAFOND_JOUR` ; `suivi.mjs`, `suivi().changerReglage`) ; 300 membres au plus par campagne (`campagnes.mjs`, `MAX_MEMBRES`).
- Une relance ne part jamais à qui a répondu, ni à qui a répondu par Gmail après l'envoi (`envoi.mjs`, `envoyerAction` ; `campagnes.mjs`, `campagnes().repondu`) ; elle part 3 jours au moins après l'envoi (`campagnes.mjs`, `verifierCampagne`).

**À qui on n'écrit plus**
- Aucun e-mail ne porte de lien de désinscription ni de « STOP » : on se désinscrit depuis la fiche, ou en répondant STOP, que le relais Gmail lit (fondateur, 22/11 ; pas de bouton « Se désabonner » non plus, Q-EW-70, 24/11) ; le rappel de fin d'essai non plus, c'est un e-mail sur le paiement (fondateur, 23/11, Q-EW-68 ; `mac/test/langues.test.mjs`).
- Désinscrit : jamais d'envoi, et on ne se réinscrit pas depuis la page (`envoi.mjs`, `envoyerAction` ; `suivi.mjs`, `suivi().desinscrire` ; `campagnes.mjs`, `concernes`).
- « Arrêter les e-mails » (onglet Utilisateurs) : une adresse collée, connue d'Iris ou non, est arrêtée sans tenir compte de la casse ; ses fiches sont désinscrites, ses e-mails en attente retirés. Un collage imparfait (virgule, « mailto: », deux adresses) est refusé, et l'adresse lue est redite avant de confirmer. `crm_desinscrits` ne garde que l'empreinte de l'adresse. La porte, les campagnes, la passe de chaque heure (bienvenue comprise), l'onboarding abandonné et les gros utilisateurs, les bugs corrigés et les demandes d'avis la refusent (`suivi.mjs`, `suivi().arreterEmails` ; `envoi.mjs`, `adresseArretee` et `adressesArretees` ; tests : `mac/test/arret.test.mjs`). « Désinscrire » sur une fiche et une plainte arrêtent aussi l'adresse ; un « STOP » lu par le relais Gmail n'écrit que la fiche : la porte relit toutes les fiches et refuse aussi l'autre fiche de la même adresse, sous une autre casse, avant toute passe ; la passe de chaque heure garde ensuite son adresse (`envoi.mjs`, `envoyerAction` et `rattraperArrets`). Les fonctions Firebase d'email-nudge ne la lisent pas : aucune fonction en ligne n'écrit aux utilisateurs (seulement les récaps au fondateur), mais le code dormant `sendEmailNow` et `processEmailQueue` l'ignorerait s'il était rebranché.
- Adresse en rebond chez Resend : plus d'envoi (`envoi.mjs`, `envoyerAction` ; `livraison.mjs`, `relireLivraisons`).
- L'abonnement est relu chez RevenueCat juste avant l'envoi : une fin d'essai ne part pas à qui a payé ou annulé, ni moins de 12 h avant la fin ; une résiliation ne part pas à qui s'est réabonné ; une campagne aux payants ou aux essais ne part qu'à qui l'est encore (`envoi.mjs`, `lireAbonne` et `gardeFouType`).
- Résilié moins de 48 h après son 1er débit, venu d'un essai, sans avoir utilisé l'app pendant l'essai (ni tournée lancée, ni 2 jours actifs dans Mixpanel ; le jour de l'installation seul ne compte pas) : pas d'e-mail, il a oublié l'essai ; s'il l'a utilisée, le même e-mail que les autres, sans phrase sur le remboursement ; si son usage ne se lit pas, ou si son débit n'est pas encore dans la base Mixpanel (elle s'arrête à la veille), l'action attend « C'est vérifié » ; la décision « pas d'e-mail » est gardée en action close `sans_envoi`, jamais montrée ni envoyée, que la passe suivante ne rejuge pas (fondateur, 23/11 et 06/12, Q-EW-69 ; `dossier.mjs`, `departApresPremierDebit` et `aUtiliseEssai` ; `preparer.mjs`, `actionDe`). `node mac/compter-premier-debit.mjs` compte les résiliés passés de chaque côté.
- Une action passée son échéance expire au lieu de partir (`envoi.mjs`, `envoyerAction` ; `preparer.mjs`, `preparer`).

**Ce que dit le texte**
- Un point à vérifier (usage inconnu, base Mixpanel de plus de 36 h) bloque l'envoi jusqu'à « C'est vérifié » ou une correction du texte (`preparer.mjs`, `actionDe` ; `envoi.mjs`, `envoyerAction` ; `suivi.mjs`, `suivi().verifier`).
- Un modèle changé refait les e-mails déjà préparés (EW-95, fondateur, 07/12) : à chaque passe, et donc au démarrage, avant tout envoi automatique, le sujet, le corps et la traduction française de chaque action prête ou reportée (bienvenue, fin d'essai, essai annulé, résiliation, onboarding, gros utilisateur) sont refaits depuis le modèle actuel, avec les variables gardées sur l'action (langue, modèle, fin d'essai, suite du questionnaire) et la signature des Réglages ; le journal dit combien. Jamais une action modifiée à la main (`modifie_a_la_main`), ni à traduction corrigée, ni envoyée, ignorée ou close ; le statut et un point à vérifier ne bougent pas. Une action créée avant, sans ses variables, garde son texte (`rerendre.mjs`, `remettreAJour` ; tests : `mac/test/rerendre.test.mjs`).
- Une campagne ne part pas sans son hypothèse, sa mesure, son seuil et sa date de lecture, sauf TEST (`campagnes.mjs`, `manqueHypothese`) ; seule la variable `{{signature}}` est acceptée (`campagnes.mjs`, `rendreTexte`).

**La langue**
- L'e-mail part dans la langue de la personne parmi fr, en, de, es, it, pt, anglais sinon : son choix sur la fiche, sinon la langue de l'app, sinon son pays (`langues.mjs`, `langueDePersonne`).
- Un e-mail qui n'est pas en français porte sa traduction française pour la relecture (`modeles.mjs`, `rendreAvecTraduction`) ; une traduction corrigée par la route serveur bloque l'envoi jusqu'à ce que le texte soit refait (`suivi.mjs`, `suivi().modifierTraduction` ; `envoi.mjs`, `envoyerAction`).
- Une campagne s'écrit en une langue, fr ou en, et ne vise que les personnes de cette langue (`campagnes.mjs`, `verifierCampagne` et `concernes`).

**Ce qui n'est jamais écrit dans un fichier ni affiché**
- Aucune clé dans le dépôt : Resend et RevenueCat se lisent dans le trousseau du Mac au moment de l'appel, jamais affichées (`envoi.mjs`, `cleTrousseau`) ; Firestore passe par la connexion Google du Mac (`firestore.mjs`).
- Les bases Mixpanel du Mac s'ouvrent en lecture seule (`serveur.mjs`, `passeDuMac`) ; seul l'index des identifiants, sans e-mail, est écrit à côté d'elles, hors git, lisible du seul compte (`dossier.mjs`, `indexIds`).
- Les notifications du téléphone et du Mac ne portent ni adresse ni nom : des nombres et des types d'action (`notif.mjs`, `texteActions` et `texteOrphelines` ; `serveur.mjs`, `texteNotification`).
- L'alerte des gestes d'Easy Way (EW-36), écrite chaque nuit par hephaistos dans `_workshop/alertes/easyway-gestes.json`, ne sonne que par sa ligne courte : des gestes et des nombres, jamais les rangs des personnes ni les replays, qu'Iris ne lit pas ; une clé sonne une fois, un fichier absent ou illisible ne fait rien (`notif.mjs`, `lireAlerteGestes`, `veilleurGestes` et `ligneGestesDHier`).
- Le journal note l'identifiant RevenueCat, pas l'adresse (`suivi.mjs`, `journaliser` ; `envoi.mjs`, `envoyerAction`).
- Les tests tournent sur une base en mémoire et des données inventées, sans réseau (`suivi.mjs`, `baseEnMemoire`).

## Campagnes

Onglet Campagnes : « Nouvelle campagne » propose le texte bêta de la spec, à modifier. Qui : essais, payants, ou payants, essais et actifs sur 30 jours ; une langue par campagne. Un nom qui commence par TEST ne vise que les utilisateurs de test ; sinon, jamais les tests ni les désinscrits. « Préparer » fige les membres (300 au plus), « Envoyer les prêtes » envoie par la porte jusqu'au plafond du jour, le reste au clic suivant. « A répondu » sur un membre ; les relances, 3 à 30 jours après l'envoi, arrivent dans Aujourd'hui et ne partent jamais à qui a répondu. Collections : `crm_campagnes`, `crm_membres` (`{campagne}__{cleUtilisateur}`), actions `campagne` et `campagne_relance`.

## Bugs corrigés

Onglet Bugs : les « Signaler un bug » des 90 derniers jours, lus dans Sentry (trousseau, compte athena, service sentry-readwrite ; lecture seule). Chaque retour est relié à son inscrit par l'identifiant RevenueCat, sinon par l'e-mail donné. Le fondateur note le titre public, la version qui corrige et la tâche BUG-EW. La passe lit les versions en vente au plus toutes les 6 h (App Store : API publique ; Play : trousseau, service play-compte-service, une modification ouverte puis supprimée, jamais validée) ; dès que la version est en vente sur le store de la personne, une action « Bug corrigé » arrive dans Aujourd'hui, une par personne et par version. L'écart de 72 h ne la retient pas. Collections : `crm_bugs/{numéro Sentry}`, `crm_versions/{ios|android}`.

## Langues et dossier

Les e-mails partent dans la langue de la personne, parmi celles de l'app (fr, en, de, es, it, pt), anglais sinon : son choix sur la fiche, sinon la langue de l'app, sinon le pays que Mixpanel connaît (Belgique, Suisse, Canada, Luxembourg : à choisir). Un e-mail qui n'est pas en français s'affiche avec sa traduction française, à relire sans la modifier (fondateur, 23/11) ; la route `op: 'traduction'` existe encore côté serveur et bloque alors l'envoi jusqu'à ce que le texte soit refait. Le dossier d'une personne (fiche et action) réunit son questionnaire de départ (la réponse que l'app envoie à `syncUser`, rangée dans `users` ; Mixpanel en secours ; la source est dite), son usage sur tout l'historique, les problèmes vus et son abonnement ; l'e-mail aux résiliés s'écrit depuis lui. L'index des identifiants (RevenueCat vers Mixpanel) est gardé dans `iris-index-ids.json` à côté de la base Mixpanel, refait quand la base change. `node mac/compter-langues.mjs` : les langues des inscrits, en comptes.

## Onboarding abandonné et gros utilisateurs

Piste 4 du chantier « Communication avec les utilisateurs » (EW-46), `contacter.mjs`, à chaque passe. **Onboarding abandonné** : inscrit depuis 1 à 14 jours, onboarding non fini sur la fiche Firebase (et pas vu fini dans Mixpanel), ni essai ni abonnement ; un e-mail court dans sa langue, qui demande ce qui a bloqué, une seule fois (`onboarding__{cleUtilisateur}`), échéance 7 jours. **Gros utilisateur** : au moins 12 jours actifs sur les 4 dernières semaines et 10 tournées démarrées, sur des données Mixpanel sûres (personne reliée, base à jour) ; le premier tri lit la fiche Firebase (10 tournées créées, une action depuis 14 jours) pour ne lire le dossier que de quelques personnes. Son action « contacter » (`gros__{cleUtilisateur}`, une fois, échéance 14 jours) porte le résumé du dossier et 3 à 5 questions tirées de son usage, chacune avec l'événement qui la fonde (tournées, imports ratés ou réussis, optimisations ratées, adresses introuvables, prospection, régularité) ; l'e-mail en reprend trois, « Copier dans l'e-mail » ajoute les autres. La fiche montre les mêmes questions, avec Copier. Tests : `node --test mac/test/contacter.test.mjs`.
