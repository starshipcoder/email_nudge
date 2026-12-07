# Les e-mails d'Iris, notés un par un (2026-12-07)

**Ce que dit cette note.** Iris peut préparer 10 sortes d'e-mails, soit 14 textes différents une fois leurs suites séparées. Notés sur la grille à 18 points ([grille-emails-iris.md](grille-emails-iris.md)), ils tiennent bien **le moment** (le code relit presque toujours la situation avant d'envoyer) et **l'intention** (une demande, courte). Ils perdent leurs points sur **le ton humain** : un seul des 14 textes reconnaît ce que la personne a vécu (H4), 7 sur 14 n'ont aucun « je » (H1), 9 sur 14 ne citent rien de précis de son usage ou de ses mots (H3). L'hypothèse du fondateur (« notre ton est un peu froid, ça manque d'empathie ») est confirmée sur le texte ; ce que ces e-mails produisent (les réponses) ne se compte pas depuis cette copie.

- **Tâche :** EW-89, chantier « Communication avec les utilisateurs ». Rien n'est envoyé ni corrigé.
- **Sources :** le code d'Iris à la branche `file/T2003` (commit d36ec84) : `mac/modeles.mjs`, `brouillons.mjs`, `contacter.mjs`, `bugs.mjs`, `avis.mjs`, `preparer.mjs`, `envoi.mjs`, `sortes.mjs`, `langues.mjs`, `web/app.js` ; la brique hephaistos `research/briques/emails-utilisateurs.md` (textes validés et règles du 25 et 26/11) ; les briques `essais-annules.md`, `abonnes.md`, `inscrits-email-nudge.md` pour les ordres de grandeur.
- **Écrite où :** dans le dépôt d'Iris (`docs/etudes/`), parce que la copie n'écrit pas dans hephaistos (lecture seule). À recopier sous `research/etudes/` d'hephaistos si le fondateur le veut.
- **Limites :** pas de réseau ni de base dans cette copie. Les envois réels (`crm_envois`), les réponses (`a_repondu_le`) et les réglages du jour (`en_essai`, `envoi_auto`) sont dans Firestore, sur le Mac : ils ne sont pas lus. Les volumes par mois sont **déduits** des briques, jamais comptés ici. Notation faite par un seul relecteur : le seuil de confiance (écart d'au plus 1 point sur 10 avec EW-90 et le fondateur) reste à mesurer.

## 1. L'inventaire

Tous passent par la porte d'envoi (`envoi.mjs`, `envoyerAction`) et le clic du fondateur, sauf les sortes automatiques quand le réglage `envoi_auto` est allumé (de 8 h à 20 h). La bienvenue est « en essai » par défaut (`sortes.mjs:5`) : elle ne part qu'à l'adresse de test tant que le fondateur ne l'a pas sortie. Textes signés `{{signature}}` (son prénom), vouvoiement, sans prénom de la personne, en six langues (fr, en, de, es, it, pt), anglais par défaut ; le pied WhatsApp s'ajoute s'il est réglé.

| # | E-mail (sorte) | Déclencheur exact | Objectif (ce que la personne doit faire ou ressentir) | Par mois (déduit) |
|---|---|---|---|---|
| E1 | Bienvenue (`bienvenue`) | Inscrit qui a donné une adresse, dans les 72 h après l'inscription, pas un compte de test, ni désinscrit, ni en rebond ; une fois par personne (`preparer.mjs`, `bienvenues`, 114). Expire à 72 h. | **Écrit** (EW-71, 04/12) : qu'elle ajoute ses premiers clients avec le guide, et sache qu'elle peut demander de l'aide. | ~115 : 1 218 inscrits avec adresse de janvier au 20/11 (brique `inscrits-email-nudge`). Ne part pas aux utilisateurs tant qu'elle est en essai. |
| E2 | Rappel de fin d'essai (`essai_j2`) | Essai dont la fin tombe entre 26 et 60 h d'ici, pas payé, pas annulé sans reprise (`preparer.mjs:12`, `candidats`) ; la porte le refuse à moins de 24 h de la fin. | **Écrit en partie** (objectif du chantier, décision du 21/11) : ne pas être surprise par le débit ; **déduit** : écrire si quelque chose ne va pas. | ~20 sur iOS : 401 essais iOS en 20 mois (brique `essais-annules`) ; Android non compté ; seulement les inscrits avec adresse. |
| E3a | Essai annulé, la ligne pour tous (`essai_annule`) | Annulation d'essai par la personne (pas carte refusée, remboursement ni développeur), dans les 7 jours, sans paiement ni reprise ensuite (`preparer.mjs:107`), sans réponse récente au questionnaire. | **Écrit** (26/11) : qu'elle dise ce qu'elle espérait de l'app. | ~13 sur iOS avec E3b et E3c : 266 annulés jamais payés en 20 mois (brique `essais-annules`). |
| E3b | Essai annulé, suite d'une raison avec question | Comme E3a, avec une réponse au questionnaire de moins de 60 jours : plus besoin, fonction manquante, bugs, lenteur, difficulté (`brouillons.mjs`, `suiteEssai`). | **Écrit** (26/11) : rebondir sur sa raison sans la redemander, et qu'elle précise. | Compris dans E3a ; 52 réponses au questionnaire en tout (brique `essais-annules`, C6). |
| E3c | Essai annulé, suite sans question (gratuit ou Boxy) | Comme E3b, raison « trop cher » ou « fonctions payantes inutiles » ; Boxy seulement pour un livreur sur l'App Store (`brouillons.mjs:230`). | **Écrit** (26/11) : qu'elle sache qu'elle garde la version gratuite, ou qu'une app moins chère existe. | Compris dans E3a. |
| E4a | Résiliation, la ligne pour tous (`resiliation`) | Arrêt d'un abonnement payé par la personne, 24 h après l'arrêt et jusqu'à 7 jours (`preparer.mjs:16`), une fois par personne pour toujours ; rien si elle part dans les 48 h du 1er débit sans avoir utilisé l'app pendant l'essai (Q-EW-69). | **Écrit** (26/11) : qu'elle dise ce qui l'a fait arrêter. | Pas compté. Repère : 36 premiers départs avant renouvellement (14 hebdos, 22 mensuels) dans le relevé du 09/11 (brique `abonnes`). |
| E4b | Résiliation, suite d'une raison avec question | Comme E4a, avec une réponse récente au questionnaire (mêmes suites que E3b). | **Écrit** (26/11) : rebondir sur sa raison. | Compris dans E4a. |
| E4c | Résiliation, suite sans question (gratuit ou Boxy) | Comme E4b, raison « trop cher » ou « fonctions payantes inutiles ». | **Écrit** (26/11), même texte que E3c. | Compris dans E4a. |
| E5 | Onboarding abandonné (`onboarding`) | Inscrit depuis 1 à 14 jours, onboarding pas fini sur la fiche Firebase (ni vu fini dans Mixpanel quand le dossier se lit), ni essai ni abonnement ; une fois (`contacter.mjs:14`, 199). Échéance 7 jours. | **Écrit** (README, EW-46) : qu'elle dise ce qui l'a bloquée, et finisse avec l'aide du fondateur. | Pas compté. |
| E6 | Gros utilisateur (`gros`) | 12 jours actifs sur 4 semaines et 10 tournées démarrées, sur des données Mixpanel sûres, au moins 3 questions tirées de l'usage ; une fois (`contacter.mjs`, `estGros`). | **Écrit** (26/11) : ouvrir une conversation par une question large et facile. | Pas compté. |
| E7 | Bug corrigé (`bug_corrige`) | Un « Signaler un bug » noté par le fondateur (titre public, version qui corrige) dont la version est en vente sur le store de la personne ; une par personne et par version (`bugs.mjs`, `preparer`). | **Écrit** (spec § 3.11 C) : qu'elle mette l'app à jour, et revienne si le problème revient. | Pas compté (dépend des bugs notés). |
| E8 | Demande d'avis (`demande_avis`) | 7 à 21 jours après un « bug corrigé » vraiment envoyé, si elle a rouvert l'app depuis, n'a pas répondu et n'est pas désinscrite (`avis.mjs:9`, 59). | **Écrit** (EW-56) : qu'elle laisse un avis sur le store. | Pas compté (au plus le nombre de E7 envoyés). |
| E9 | Campagne, texte proposé par défaut (« Bêta-testeurs ») | Le fondateur crée la campagne, la prépare (300 personnes au plus) et clique « Envoyer les prêtes » (`campagnes.mjs`, `web/app.js:366`). | **Déduit** du texte : qu'elle réponde « oui » pour tester les versions avant leur sortie. | Dépend du fondateur. |
| E10 | Relance de campagne, texte par défaut | 5 jours après l'envoi de E9 (proposé par défaut, 3 à 30 possibles), à qui n'a pas répondu (`web/app.js:366`, `envoi.mjs`). | **Déduit** : qu'elle réponde « oui », sinon qu'elle sache qu'elle n'a rien à faire. | Dépend du fondateur. |

Hors inventaire : `brouillonResiliation` (`brouillons.mjs:291`), l'ancien e-mail de résiliation qui citait l'usage, n'est plus appelé par rien (seulement réexporté par `dossier.mjs`) ; les textes des campagnes que le fondateur écrit lui-même (dix conversations avec des commerciaux, etc.) sont dans Firestore, pas dans le code.

## 2. Les notes

Oui = O, non = N, pas vérifiable = PV. Note = oui sur vérifiables. Le détail des preuves est sous le tableau.

| # | M1 | M2 | M3 | M4 | M5 | M6 | M7 | M8 | **Moment** | I1 | I2 | I3 | I4 | **Intention** | H1 | H2 | H3 | H4 | H5 | H6 | **Ton** | **Total** | sur 10 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| E1 Bienvenue | O | O | O | O | O | O | O | O | **8/8** | O | O | N | O | **3/4** | O | O | N | N | O | O | **4/6** | **15/18** | 8,3 |
| E2 Fin d'essai | O | O | N | O | O | O | O | O | **7/8** | O | O | N | N | **2/4** | O | O | N | N | O | O | **4/6** | **13/18** | 7,2 |
| E3a Essai annulé, ligne | O | O | N | N | O | O | O | O | **6/8** | O | O | O | N | **3/4** | N | O | N | N | O | O | **3/6** | **12/18** | 6,7 |
| E3b Essai annulé, raison + question | O | O | N | N | O | O | O | O | **6/8** | O | O | O | N | **3/4** | N | O | O | N | O | O | **4/6** | **13/18** | 7,2 |
| E3c Essai annulé, gratuit ou Boxy | O | PV | N | N | O | O | O | O | **5/7** | O | N | N | N | **1/4** | N | O | O | N | N | O | **3/6** | **9/17** | 5,3 |
| E4a Résiliation, ligne | O | O | N | O | O | O | O | O | **7/8** | O | O | O | N | **3/4** | N | O | N | N | O | O | **3/6** | **13/18** | 7,2 |
| E4b Résiliation, raison + question | O | O | N | O | O | O | O | O | **7/8** | O | O | O | N | **3/4** | N | O | O | N | O | O | **4/6** | **14/18** | 7,8 |
| E4c Résiliation, gratuit ou Boxy | O | PV | N | O | O | N | O | O | **5/7** | O | N | N | N | **1/4** | N | O | O | N | N | O | **3/6** | **9/17** | 5,3 |
| E5 Onboarding abandonné | N | N | N | O | O | O | O | O | **5/8** | O | O | O | O | **4/4** | O | O | N | N | O | O | **4/6** | **13/18** | 7,2 |
| E6 Gros utilisateur | O | O | O | O | O | O | O | O | **8/8** | O | O | O | N | **3/4** | N | O | N | N | O | O | **3/6** | **14/18** | 7,8 |
| E7 Bug corrigé | O | O | PV | O | O | O | O | O | **7/7** | O | O | N | N | **2/4** | O | O | O | N | O | O | **5/6** | **14/17** | 8,2 |
| E8 Demande d'avis | O | N | O | O | O | O | O | O | **7/8** | N | O | N | O | **2/4** | O | O | N | O | O | O | **5/6** | **14/18** | 7,8 |
| E9 Campagne bêta | O | O | PV | PV | O | O | O | O | **6/6** | O | O | O | O | **4/4** | O | N | N | N | O | O | **3/6** | **13/16** | 8,1 |
| E10 Relance bêta | O | O | N | O | O | O | O | O | **7/8** | O | O | N | O | **3/4** | O | N | N | N | N | O | **2/6** | **12/18** | 6,7 |

Par point, sur les 14 textes : H4 (empathie) 1 oui ; H3 (un fait précis d'elle) 5 oui ; H1 (« je ») 7 oui ; M3 (pas deux e-mails la même semaine) 3 oui, 9 non, 2 pas vérifiables ; I3 (une question) 7 oui ; I4 (ce que la réponse change) 5 oui. Tous passent M5, M7, M8 et H6 : ces points ne séparent pas les e-mails d'Iris aujourd'hui.

### Les preuves, point par point

Les mots comptés (H6) sont ceux du corps français, sans objet, salutation, signature ni lien, comptés par un script sur les modèles : E1 50, E2 25, E3a 16, E3b 22 à 30, E3c 26 à 30, E4a 14, E4b 30 au plus, E5 environ 22, E6 environ 15, E7 33, E8 31, E9 environ 50, E10 environ 26. E1 apporte un guide : 50 mots passent dans tous les cas.

**E1 Bienvenue** (`modeles.mjs`, `bienvenue`)
- M1 O : l'inscription ne peut pas cesser d'être vraie. M2 O : « Merci d'avoir installé Easy Way », les quatre sources d'ajout sont celles validées (EW-71). M3 O : c'est le premier e-mail d'Iris. M4 O : fenêtre de 72 h écrite et justifiée (`preparer.mjs:112`). M5 O : « Une tournée commence par vos clients… un export de votre CRM ». M6 O : un lien vers un guide, pas un mode d'emploi pas à pas. M7 O : de, es, it, pt disent « (en anglais) » pour le guide. M8 O : porte, et pas préparée pour un désinscrit ou une adresse en rebond (`preparer.mjs:228`).
- I1 O : ajouter ses clients ; l'aide sert le même but. I2 O : un clic vers le guide. I3 N : aucune question, choix du fondateur (EW-71 : « une aide offerte, pas de question »). I4 O : « je vous aide ».
- H1 O : « Je vous montre comment ici ». H2 O : « Merci d'avoir installé Easy Way ». H3 N : rien de ce qu'elle a fait ou dit à l'onboarding (métier, source choisie) n'est repris, alors que `parcours.mjs` le sait. H4 N : « Si vous bloquez » est une hypothèse, pas ce qu'elle a vécu. H5 O. H6 O.

**E2 Rappel de fin d'essai** (`modeles.mjs`, `essai_j2`)
- M1 O : la porte relit RevenueCat (`envoi.mjs:93`). M2 O : le jour en toutes lettres, à l'heure de son pays (`jourFin`). M3 N : avec l'essai de 7 jours démarré à l'inscription, la bienvenue (0 à 72 h) et ce rappel (jours 4 à 6) tombent dans la même semaine ; le rappel ne respecte pas l'écart de 72 h (`envoi.mjs:187`). Sans effet tant que la bienvenue reste en essai. M4 O : 26 à 60 h, Apple prélève dans les 24 h avant la fin (`preparer.mjs:9`). M5 à M8 O.
- I1 O. I2 O : rien à faire, un court message si besoin. I3 N : pas de question. I4 N : « Si quelque chose ne va pas, un court message suffit » ne dit pas ce qui suit.
- H1 O : « J'espère ». H2 O : « Votre essai se termine vendredi ». H3 N : rien de son essai (texte le même pour tous, choix du 25/11). H4 N : « J'espère qu'Easy Way vous plaît » est un souhait. H5 O. H6 O.

**E3a Essai annulé, la ligne** (`brouillons.mjs:162`, `ESSAI_COURT`)
- M1 O : la porte le bloque si l'essai a repris ou si elle a payé (`envoi.mjs:99`). M2 O : seules les annulations par la personne (`preparer.mjs:106`). M3 N : 44 % des annulations tombent dans l'heure qui suit le début de l'essai (brique `essais-annules`), donc vers l'inscription : la bienvenue part, puis cet e-mail au plus tôt 72 h après, dans la même semaine. M4 N : préparé à la première passe, sans délai ni raison écrite (`preparer.mjs:107`), alors que la résiliation attend 24 h. M5 à M8 O.
- I1, I2, I3 O : « Qu'est-ce que vous espériez que l'app fasse pour vous ? ». I4 N.
- H1 N : aucun « je » ; deux phrases sur elle, personne ne parle. H2 O : « Vous avez annulé votre essai ». H3 N. H4 N. H5 O. H6 O (16 mots).

**E3b Essai annulé, raison + question** (`ESSAI_REPONSE`, suites `dontNeedAnymore`, `missingFeatures`, `tooBuggy`, `tooSlow`, `difficultToUse`)
- Moment comme E3a.
- I1, I2, I3 O. I4 N : oui pour 2 suites sur 5 (« Je le corrige et je vous préviens », « Je regarde moi-même »), non pour les 3 autres.
- H1 N : « je » dans 2 suites sur 5 seulement. H2 O. H3 O : « vous avez dit pourquoi dans l'app, merci » et une question qui part de sa raison. H4 N : « merci » seul. H5 O. H6 O.

**E3c Essai annulé, gratuit ou Boxy** (suites `gratuit`, `boxy`)
- M2 PV : « jusqu'à 16 arrêts par tournée » et « 7,99 € par mois » ne se vérifient pas depuis le code d'Iris ; en anglais et dans les autres langues, Boxy dit « for less » sans prix. M3, M4 N comme E3a. M6 O : Boxy pour les essais annulés est validé par le fondateur (26/11) ; la règle « sans offre » vise les abonnés payés.
- I2 N : la suite gratuite ne demande rien ; Boxy demande d'installer une autre app. I3 N : pas de question. I4 N.
- H1 N : pas de « je » ; « Notre app Boxy ». H3 O : sa raison. H5 N : « Notre » (Boxy). H6 O.

**E4a Résiliation, la ligne** (`brouillons.mjs:238`, `DEPART.ligne`)
- M1 O : « plus résilié » bloque (`envoi.mjs:98`). M2 O : seul un arrêt par la personne. M3 N : 12 des 28 premiers paiements récents résilient dans les 48 h (brique `abonnes`, C3) ; le rappel de fin d'essai est parti 1 à 2,5 jours avant le débit, cet e-mail part au plus tôt 24 h après l'arrêt : deux e-mails en moins d'une semaine, que l'écart de 72 h ne retient pas toujours. M4 O : 24 h, Q-EW-63. M5 à M8 O.
- I1, I2, I3 O : « Qu'est-ce qui vous a fait arrêter ? ». I4 N.
- H1 N. H2 O. H3 N. H4 N. H5 O. H6 O (14 mots).

**E4b Résiliation, raison + question**
- Moment comme E4a. Intention et ton comme E3b (mêmes suites) : H3 O, H1 N, H4 N, I4 N.

**E4c Résiliation, gratuit ou Boxy**
- M6 N : à un abonné payé qui résilie en disant « trop cher », livreur sur l'App Store, l'e-mail propose Boxy avec son prix (`brouillons.mjs:230` et 256). Cela contredit la décision du 21/11 (« un seul e-mail, sans offre, à chaque abonné payé qui résilie ») ; la version A du 26/11 a repris les suites de l'essai annulé sans le relever. À trancher par le fondateur.
- Le reste comme E3c.

**E5 Onboarding abandonné** (`contacter.mjs:157`)
- M1 N : la porte ne relit que l'abonnement (`envoi.mjs:100`) ; si la personne finit l'onboarding entre la préparation et l'envoi (échéance 7 jours), l'e-mail part quand même. M2 N : « sans aller jusqu'au bout » repose sur la fiche Firebase ; Mixpanel ne la contredit que si le dossier se lit (`contacter.mjs:199`). M3 N : bienvenue (0 à 72 h) puis cette relance (dès le jour 1, retenue jusqu'à 72 h après la bienvenue) : même semaine. M4 O : 1 à 14 jours, avec sa raison.
- I1 à I4 O : « Qu'est-ce qui vous a arrêté ? Je vous aide à finir. »
- H1 O : « Je vous aide ». H2 O. H3 N : rien de l'étape où elle s'est arrêtée, que `parcours.mjs` connaît. H4 N. H5 O. H6 O.

**E6 Gros utilisateur** (`contacter.mjs:140`)
- M1 à M8 O : données sûres exigées (`estGros`) ; aucun autre e-mail d'Iris n'a de déclencheur pour un utilisateur régulier.
- I1 à I3 O : « Comment ça se passe, de votre côté ? ». I4 N.
- H1 N : aucun « je ». H2 O. H3 N : « beaucoup de tournées » ; les questions précises restent sur l'action, pour la relance (choix du 26/11). H4 N. H5 O. H6 O (environ 15 mots).

**E7 Bug corrigé** (`modeles.mjs`, `bug_corrige`)
- M3 PV : l'écart de 72 h ne le retient pas (`envoi.mjs:187`), la date dépend de la sortie de la version. M7 O : un titre français dans un autre e-mail bloque l'envoi jusqu'à sa traduction (`bugs.mjs:113`). Les autres points du moment O.
- I3 N : « S'il revient, répondez-moi » n'est pas une question. I4 N.
- H1 O : « Vous m'avez signalé », « répondez-moi ». H3 O : le titre du problème. H4 N : « Merci de me l'avoir signalé ». H5 O. H6 O.

**E8 Demande d'avis** (`avis.mjs:17`)
- M2 N : « Content que la version 7.6.9 ait réglé votre problème » ; le code sait seulement qu'elle a rouvert l'app (`avis.mjs:59`), pas que c'est réglé. M3 O : 7 jours au moins après le bug corrigé.
- I1 N : un avis, ou une réponse si ça gêne encore : deux demandes (voulues, pour détourner un mécontent de la note). I3 N. I4 O : « m'aiderait beaucoup ».
- H1 O. H3 N : « votre problème », pas nommé. H4 O : « si quelque chose vous gêne encore ». H5 O. H6 O.

**E9 Campagne bêta** (`web/app.js:366`)
- M3, M4 PV : la date est celle que choisit le fondateur. M7 O : une campagne n'a qu'une langue, ce texte ne va qu'aux francophones.
- I1 à I4 O : « Cela vous intéresse ? Répondez simplement « oui ». »
- H2 N : rien ne dit pourquoi elle est choisie. H3 N. H4 N : « Aucune obligation » respecte son temps sans parler d'elle. H5 O. H6 O.

**E10 Relance bêta**
- M3 N : 5 jours après la campagne.
- I3 N : « Si cela vous intéresse, répondez « oui » » n'est pas une question.
- H2 N. H3 N. H4 N. H5 N : « Je me permets une seule relance ».

## 3. Ce que ces e-mails produisent

**Pas vérifiable depuis cette copie.** Les envois (`crm_envois`), les réponses (`a_repondu_le` des fiches, « A répondu » des campagnes) et les désinscriptions (`crm_desinscrits`) sont dans Firestore, sur le Mac ; séparer les commerciaux des autres demande la fiche (`role`) ou le métier de l'onboarding (`parcours.mjs`). Au 25/11, la brique `emails-utilisateurs` notait qu'aucun e-mail réel n'était encore parti d'Iris ; rien dans le dépôt ne dit combien sont partis depuis. Seul repère extérieur : « what were you hoping it would do? » (E3a) a eu environ 20 % de réponses sur une centaine d'envois chez un autre praticien (brique `emails-utilisateurs`, Reddit n° 5).

## 4. Les trois plus faibles sur le ton humain : ce qui manque

1. **Relance bêta (E10, 2 sur 6)** : rien ne dit à la personne pourquoi c'est elle qu'on relance, et « je me permets » sonne comme une lettre de service, pas comme quelqu'un qui la connaît.
2. **Résiliation, la ligne (E4a, 3 sur 6)** : deux phrases sur un fait administratif, sans « je » ni un mot sur ce qu'elle a vécu avec l'app : un formulaire poli, pas quelqu'un qui regrette qu'elle parte.
3. **Essai annulé, la ligne (E3a, 3 sur 6)** : la même chose, à quelqu'un qui n'a souvent pas eu le temps d'essayer (44 % annulent dans l'heure) : la question est bonne, mais personne ne se montre derrière.

À égalité à 3 sur 6 : le gros utilisateur (E6, aucun « je », « beaucoup de tournées » au lieu d'un fait) et les suites gratuit ou Boxy (E3c, E4c, « Notre app »).

## 5. Pour le calibrage : trois e-mails à noter par le fondateur

Avec la grille seule, sans lire la section 2 :
- **E2, le rappel de fin d'essai** : son texte, mot pour mot ; il teste le moment (M3) et l'intention sans question.
- **E4a, la résiliation, la ligne** : le départ, le plus fréquent, faible sur le ton.
- **E5, l'onboarding abandonné** : fort sur l'intention, faible sur le moment (M1, M2).

Seuil : l'écart moyen avec ces notes (et avec EW-90 sur les 14) doit rester sous 1 point sur 10. Au-dessus, on corrige d'abord la définition des points qui divergent.

## 6. Ce qui reste

- Compter, sur le Mac, envois et réponses par sorte d'e-mail et par métier, pour le chiffre de la tâche (section 3).
- Deux constats de moment, sans rien corriger ici : la relance d'onboarding part même si l'onboarding a été fini entre-temps (E5, M1) ; deux e-mails dans la même semaine sont possibles sur les parcours les plus courants (bienvenue puis essai annulé, rappel puis résiliation dans les 48 h).
- Une contradiction à trancher par le fondateur : Boxy et son prix proposés à un abonné payé qui résilie (E4c) contre la décision « sans offre » du 21/11.
