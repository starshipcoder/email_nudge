# La carte des e-mails d’Iris

Simulation : rien ne part d’ici. Fichier produit par `node mac/carte.mjs` ; ne pas l’écrire à la main.

## L’arbre

```
Inscription avec une adresse
└─ dans les 72 h
   ├─ ancien utilisateur, nouveau compte ...................... aucun
   ├─ livreur à l’onboarding .................................. Bienvenue du livreur
   └─ autre métier, ou inconnu ................................ Bienvenue
Nouveau, 2 jours après l’inscription (EW-72)
├─ groupe sans e-mail (une personne sur deux) ................. aucun
├─ a déjà ajouté un client, même après la préparation ......... aucun
├─ essai qui finit avant J2 + 132 h (le rappel passe avant) ... aucun
└─ sinon ...................................................... Premiers clients
Essai qui finit dans 2 jours
├─ a déjà payé ou annulé ...................................... aucun
└─ sinon ...................................................... Rappel de fin d’essai
Essai arrêté
├─ carte refusée ou remboursé ................................. aucun
├─ arrêté par nous ............................................ Essai annulé (une ligne), écart : voulu aucun
├─ a repris ou payé avant l’envoi ............................. aucun
├─ a répondu au questionnaire de l’app
│  ├─ trop cher, livreur sur iPhone ........................... Essai annulé : Boxy
│  ├─ trop cher, sinon ........................................ Essai annulé : la version gratuite
│  ├─ les fonctions payantes ne lui servent pas ............... Essai annulé : la version gratuite
│  ├─ plus besoin de l’app .................................... Essai annulé : son activité a changé ?
│  ├─ il manque des fonctions ................................. Essai annulé : laquelle ?
│  ├─ trop de bugs ............................................ Essai annulé : quel problème ?
│  ├─ trop lente .............................................. Essai annulé : à quel moment ?
│  ├─ difficile à utiliser .................................... Essai annulé : où était-ce compliqué ?
│  └─ autre raison ............................................ Essai annulé (une ligne)
└─ sinon ...................................................... Essai annulé (une ligne)
Abonnement payant arrêté
├─ remboursé ou carte refusée ................................. aucun
├─ arrêté par nous ............................................ Résiliation (une ligne), écart : voulu aucun
├─ a repris, ou a déjà reçu un e-mail de départ ............... aucun
├─ essai oublié (1er débit, < 48 h, sans usage) ............... aucun
├─ trop cher, livreur sur iPhone .............................. Résiliation : la version gratuite, sans offre
├─ a répondu au questionnaire de l’app ........................ Résiliation (mêmes réponses que l’essai annulé)
└─ sinon ...................................................... Résiliation (une ligne)
Bug signalé, puis corrigé dans une version .................... Bug corrigé
Contacts (onboarding)
├─ ancien utilisateur, nouveau compte ......................... aucun
└─ onboarding pas fini, ni essai ni abonnement ................ Onboarding abandonné
Pour tous : désinscrit, adresse en erreur, sans adresse, compte de test → aucun
            72 h entre deux e-mails (sauf le rappel, l’essai annulé et le bug corrigé)
```

- Écart avec l’arbre validé, « Essai arrêté », « arrêté par nous » : voulu : aucun. La fiche Firebase ne dit pas qui a arrêté : le code y voit un arrêt par la personne.
- Écart avec l’arbre validé, « Abonnement payant arrêté », « arrêté par nous » : voulu : aucun. La fiche Firebase ne dit pas qui a arrêté : le code y voit un arrêt par la personne.
- Un compte de test ne reçoit rien ; l’onboarding et le bug corrigé partent alors à l’adresse de test du fondateur.

## Les e-mails, en français

### Bienvenue du livreur

Exemple : scénario « Bienvenue d’un livreur ».

> **Objet :** Mettez vos adresses du jour sur la carte
>
> Bonjour,
>
> Je suis le développeur d'Easy Way. Inutile de retaper vos adresses une par une : collez votre liste, ou prenez votre feuille de route en photo, et l'app les place sur la carte.
>
> Le guide, pas à pas : https://www.easyway-planner.com/premiers-clients?lang=fr
>
> Si ça bloque, répondez à cet e-mail : je vous aide.
>
> Harold

### Bienvenue

Exemple : scénario « Essai iOS utilisé, puis payé ».

> **Objet :** Mettez vos clients sur la carte
>
> Bonjour,
>
> Je suis le développeur d'Easy Way. Inutile de ressaisir vos clients un par un : l'app les prend là où ils sont déjà (contacts du téléphone, fichier Excel, export de votre CRM, photo d'une liste) et les place sur la carte à partir de leur adresse.
>
> Le guide, pas à pas : https://www.easyway-planner.com/premiers-clients?lang=fr
>
> Si ça bloque, répondez à cet e-mail : je vous aide.
>
> Harold

### Premiers clients

Exemple : scénario « Nouveau sans aucun client à J2 ».

> **Objet :** Quelques adresses suffisent pour démarrer
>
> Bonjour,
>
> Pour démarrer avec Easy Way, pas besoin de tout importer : les adresses de votre prochaine tournée suffisent, même tapées à la main. Le reste viendra plus tard.
>
> Si quelque chose coince, répondez-moi : je vous aide 🙂
>
> Harold

### Rappel de fin d’essai

Exemple : scénario « Essai iOS utilisé, puis payé ».

> **Objet :** Votre essai Easy Way se termine mardi
>
> Bonjour,
>
> J'espère qu'Easy Way vous plaît. Votre essai se termine mardi, et l'abonnement démarre ce jour-là.
>
> Si quelque chose ne va pas, un court message suffit.
>
> Harold

### Essai annulé : Boxy

Exemple : scénario « Essai annulé : trop cher, livreur sur iPhone ».

> **Objet :** Easy Way
>
> Bonjour,
>
> Vous avez annulé votre essai d'Easy Way, et vous avez dit pourquoi dans l'app, merci.
>
> Notre app Boxy, faite pour les livreurs, fait les mêmes tournées pour 7,99 € par mois :
> https://apps.apple.com/app/id6756269385
>
> Harold

### Essai annulé : la version gratuite

Exemple : scénario « Essai annulé : trop cher, pas livreur ».

> **Objet :** Easy Way
>
> Bonjour,
>
> Vous avez annulé votre essai d'Easy Way, et vous avez dit pourquoi dans l'app, merci.
>
> La version gratuite reste à vous, jusqu'à 16 arrêts par tournée.
>
> Harold

### Essai annulé : son activité a changé ?

Exemple : scénario « Essai annulé : plus besoin ».

> **Objet :** Easy Way
>
> Bonjour,
>
> Vous avez annulé votre essai d'Easy Way, et vous avez dit pourquoi dans l'app, merci.
>
> C'est votre activité qui a changé, ou l'app qui ne collait pas à vos tournées ?
>
> Harold

### Essai annulé : laquelle ?

Exemple : scénario « Essai annulé : il manque des fonctions ».

> **Objet :** Easy Way
>
> Bonjour,
>
> Vous avez annulé votre essai d'Easy Way, et vous avez dit pourquoi dans l'app, merci.
>
> Quelle fonction vous a le plus manqué ?
>
> Harold

### Essai annulé : quel problème ?

Exemple : scénario « Essai annulé : trop de bugs ».

> **Objet :** Easy Way
>
> Bonjour,
>
> Vous avez annulé votre essai d'Easy Way, et vous avez dit pourquoi dans l'app, merci.
>
> Quel problème avez-vous rencontré ? Je le corrige et je vous préviens quand c'est fait.
>
> Harold

### Essai annulé : à quel moment ?

Exemple : scénario « Essai annulé : trop lente ».

> **Objet :** Easy Way
>
> Bonjour,
>
> Vous avez annulé votre essai d'Easy Way, et vous avez dit pourquoi dans l'app, merci.
>
> À quel moment l'app était-elle lente ? Je regarde moi-même.
>
> Harold

### Essai annulé : où était-ce compliqué ?

Exemple : scénario « Essai annulé : difficile à utiliser ».

> **Objet :** Easy Way
>
> Bonjour,
>
> Vous avez annulé votre essai d'Easy Way, et vous avez dit pourquoi dans l'app, merci.
>
> À quel moment l'app vous a-t-elle paru compliquée ?
>
> Harold

### Essai annulé (une ligne)

Exemple : scénario « Essai annulé : autre raison ».

> **Objet :** Easy Way
>
> Bonjour,
>
> Je suis Harold, le créateur d'Easy Way. Vous avez arrêté l'essai, pas de souci 🙂
>
> Si quelque chose vous a manqué ou gêné, dites-le-moi, même en deux mots : ça m'aide vraiment.
>
> Bonne journée,
> Harold

### Résiliation : la version gratuite, sans offre

Exemple : scénario « Résiliation, trop cher, livreur sur iPhone ».

> **Objet :** Votre abonnement Easy Way
>
> Bonjour,
>
> Vous avez arrêté votre abonnement à Easy Way, et vous avez dit pourquoi dans l'app, merci.
>
> La version gratuite reste à vous, jusqu'à 16 arrêts par tournée.
>
> Harold

### Résiliation (mêmes réponses que l’essai annulé)

Exemple : scénario « Résiliation, avec une réponse au questionnaire ».

> **Objet :** Votre abonnement Easy Way
>
> Bonjour,
>
> Vous avez arrêté votre abonnement à Easy Way, et vous avez dit pourquoi dans l'app, merci.
>
> Quelle fonction vous a le plus manqué ?
>
> Harold

### Résiliation (une ligne)

Exemple : scénario « Résiliation, sans dossier lisible ».

> **Objet :** Votre abonnement Easy Way
>
> Bonjour,
>
> Vous avez arrêté votre abonnement à Easy Way. Qu'est-ce qui vous a fait arrêter ?
>
> Harold

### Bug corrigé

Exemple : scénario « Bug corrigé ».

> **Objet :** Le problème que vous avez signalé est corrigé
>
> Bonjour,
>
> Vous m'avez signalé un problème dans Easy Way : la carte restait vide après un import.
>
> C'est corrigé dans la version 7.6.9, disponible sur l’App Store : il suffit de mettre l'app à jour. Merci de me l'avoir signalé. S'il revient, répondez-moi.
>
> Harold

### Onboarding abandonné

Exemple : scénario « Onboarding abandonné ».

> **Objet :** Easy Way : quelque chose vous a bloqué ?
>
> Bonjour,
>
> Vous avez commencé à configurer Easy Way sans aller jusqu'au bout. Qu'est-ce qui vous a arrêté ? Je vous aide à finir.
>
> Harold

## Les scénarios (vérification)

### Limites

- Les scénarios partent de faits déjà mâchés (la forme que lit `candidats`), pas du SQL de la base Mixpanel : `lireFaits` est hors champ.
- Le moment d’envoi est simulé : le fondateur envoie chaque action dès qu’elle est prête, à la passe qui la prépare ; une action retenue est réessayée à chaque passe suivante. Il ne lève jamais un point « à vérifier ».
- Une passe par jour à 9 h (heure de Paris), plus une passe une heure après chaque fait du scénario. Avant J-3, l’histoire est posée sans passe.
- Le faux RevenueCat rend l’abonnement tiré des mêmes faits ; ce que le vrai RevenueCat répond dans les cas rares (période de grâce, remboursement) n’est pas vérifié.
- Pour « rien de préparé », la raison est celle de l’étiquette du scénario : le code n’en garde pas de trace.
- L’e-mail des premiers clients (EW-72) ne se joue que dans ses scénarios « premiers-clients » : ailleurs, l’ajout de clients n’est pas simulé et rien n’est préparé. Le groupe de chaque adresse est le vrai tirage.

### Hors carte

- Les campagnes du fondateur (cas 37) : hors champ, leur texte est écrit à la main.
- Le gratuit au plafond de 16 arrêts (cas 31) : aucun e-mail n’est construit.
- Le changement d’offre pendant un essai (cas 10) : `rc_product_change_event` est ignoré par Iris, rien à simuler sans inventer la réponse de RevenueCat.
- L’abonnement échu sans arrêt connu (cas 30) : rien n’est préparé, rien à montrer.
- Les rebonds sont posés sur la fiche par le scénario : la lecture des retours de Resend (`livraison.mjs`) n’est pas simulée.
- La ligne WhatsApp ajoutée à l’envoi n’est pas réglée ici.

59 scénarios. Cas du bilan du 25/11 couverts : 43 sur 48 (1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 33, 34, 35, 36, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48). Non couverts : 10, 30, 31, 32, 37.

### Le tableau

| Situation | Condition | E-mail ou aucun | Pourquoi |
|---|---|---|---|
| Essai iOS utilisé, puis payé | S’inscrit et démarre un essai App Store de 7 jours le même matin ; 6 tournées ; l’essai se convertit. | Bienvenue (fr) | préparé J0, envoyé J0 |
| Essai iOS utilisé, puis payé | S’inscrit et démarre un essai App Store de 7 jours le même matin ; 6 tournées ; l’essai se convertit. | Rappel de fin d’essai (fr) | préparé J5, envoyé J5 |
| Essai Android non utilisé | Inscrit depuis 20 jours, essai Google Play de 14 jours, aucune tournée ; l’essai se convertit. | Rappel de fin d’essai (fr) | préparé J12, envoyé J12 |
| Essai Android non utilisé | Inscrit depuis 20 jours, essai Google Play de 14 jours, aucune tournée ; l’essai se convertit. | aucun | Bienvenue : rien de préparé (inscrit depuis plus de 72 h : pas de bienvenue rattrapée) |
| Essai annulé dans l’heure | S’inscrit, démarre un essai et l’annule 30 minutes après. | Bienvenue (fr) | préparé J0, envoyé J0 |
| Essai annulé dans l’heure | S’inscrit, démarre un essai et l’annule 30 minutes après. | Essai annulé (fr) | préparé J0, envoyé J0 |
| Essai annulé dans l’heure, puis repris | Annule son essai 30 minutes après l’avoir démarré, le reprend 10 minutes plus tard, avant la passe suivante, puis paie à la fin de l’essai. (Depuis le 08/12, l’essai annulé part à la passe qui suit l’annulation : une reprise plus tardive arrive après l’e-mail.) | Bienvenue (fr) | préparé J0, envoyé J0 |
| Essai annulé dans l’heure, puis repris | Annule son essai 30 minutes après l’avoir démarré, le reprend 10 minutes plus tard, avant la passe suivante, puis paie à la fin de l’essai. (Depuis le 08/12, l’essai annulé part à la passe qui suit l’annulation : une reprise plus tardive arrive après l’e-mail.) | Rappel de fin d’essai (fr) | préparé J5, envoyé J5 |
| Essai annulé dans l’heure, puis repris | Annule son essai 30 minutes après l’avoir démarré, le reprend 10 minutes plus tard, avant la passe suivante, puis paie à la fin de l’essai. (Depuis le 08/12, l’essai annulé part à la passe qui suit l’annulation : une reprise plus tardive arrive après l’e-mail.) | aucun | Essai annulé : rien de préparé (essai repris avant la passe : rien à écrire) |
| Essai fini par une carte refusée | Essai App Store, la carte est refusée à la fin de l’essai (raison BILLING_ERROR). | Rappel de fin d’essai (fr) | préparé J5, envoyé J5 |
| Essai fini par une carte refusée | Essai App Store, la carte est refusée à la fin de l’essai (raison BILLING_ERROR). | aucun | Essai annulé : rien de préparé (carte refusée : « vous avez annulé » serait faux) |
| Essai remboursé par le support | Essai App Store remboursé par le support le 2e jour (raison CUSTOMER_SUPPORT). | aucun | Essai annulé : rien de préparé (remboursement : pas un choix de la personne) |
| Essai remboursé par le support | Essai App Store remboursé par le support le 2e jour (raison CUSTOMER_SUPPORT). | aucun | Rappel de fin d’essai : rien de préparé (l’essai est arrêté) |
| Essai arrêté par le développeur | Essai arrêté le 2e jour par une décision du développeur (raison DEVELOPER_INITIATED). | Essai annulé (fr) | préparé J2, envoyé J2 |
| Essai annulé le 3e jour, sans réponse au questionnaire | Essai App Store annulé le 3e jour ; pas de réponse au questionnaire de l’app. | Essai annulé (fr) | préparé J3, envoyé J3 |
| Essai annulé avec une réponse au questionnaire | Répond « trop cher » dans l’app puis annule son essai le 3e jour ; 6 tournées, beaucoup d’adresses non trouvées. | Essai annulé (fr) | préparé J3, envoyé J3 |
| Essai annulé le matin du rappel | Annule son essai le 5e jour à 8 h, une heure avant la passe qui prépare le rappel ; la base Mixpanel ne le sait que le lendemain. | aucun | Rappel de fin d’essai : préparé J5, bloqué J5 : déjà payé ou annulé |
| Essai annulé le matin du rappel | Annule son essai le 5e jour à 8 h, une heure avant la passe qui prépare le rappel ; la base Mixpanel ne le sait que le lendemain. | Essai annulé (fr) | préparé J5, envoyé J5 |
| Essai annulé, puis payé deux jours après | Annule son essai le 2e jour, puis achète l’abonnement mensuel le 4e jour. | Essai annulé (fr) | préparé J2, envoyé J2 |
| Résiliation, sans dossier lisible | Payant mensuel qui arrête son abonnement ; personne introuvable dans la base Mixpanel. | Résiliation, modèle (fr) | préparé J2, envoyé J2 |
| Résiliation, avec une réponse au questionnaire | Payant qui répond « il manque des fonctions » dans l’app et arrête son abonnement ; 9 tournées. | Résiliation, depuis le dossier (fr) | préparé J2, envoyé J2 |
| Résiliation, trop cher, livreur sur iPhone | Payant livreur sur l’App Store qui répond « trop cher » dans l’app et arrête son abonnement. | Résiliation, depuis le dossier (fr) | préparé J2, envoyé J2 |
| Résiliation, un problème vu, sans réponse | Payant qui arrête sans répondre ; ses imports de fichier ont échoué 3 fois, aucune tournée. | Résiliation, depuis le dossier (fr) | préparé J2, envoyé J2 |
| Résiliation, jamais parti en tournée | Payant qui arrête sans répondre ; il a regardé la carte mais n’a jamais démarré de tournée. | Résiliation, depuis le dossier (fr) | préparé J2, envoyé J2 |
| Résiliation, base Mixpanel en retard | Payant qui arrête ; la base Mixpanel du Mac a plus d’un jour et demi de retard. | Résiliation, depuis le dossier (fr) | préparé J2, envoyé J2 |
| Résilié juste après son 1er débit, sans avoir utilisé l’app pendant l’essai | Essai de 7 jours ouvert le jour de l’installation, puis plus rien ; débité à la fin de l’essai, il arrête 4 heures après. | Rappel de fin d’essai (fr) | préparé J5, envoyé J5 |
| Résilié juste après son 1er débit, sans avoir utilisé l’app pendant l’essai | Essai de 7 jours ouvert le jour de l’installation, puis plus rien ; débité à la fin de l’essai, il arrête 4 heures après. | aucun | Résiliation : rien de préparé (parti dans les 48 h de son 1er débit sans avoir utilisé l’app pendant l’essai : il a oublié l’essai (fondateur, Q-EW-69)) |
| Résilié juste après son 1er débit, après avoir utilisé l’app pendant l’essai | Essai de 7 jours, deux tournées lancées pendant l’essai ; débité à la fin de l’essai, il arrête 4 heures après. | Rappel de fin d’essai (fr) | préparé J5, envoyé J5 |
| Résilié juste après son 1er débit, après avoir utilisé l’app pendant l’essai | Essai de 7 jours, deux tournées lancées pendant l’essai ; débité à la fin de l’essai, il arrête 4 heures après. | Résiliation, depuis le dossier (fr) | préparé J9, envoyé J9 |
| Résilié qui revient, puis repart | Arrête puis reprend le même soir ; arrête de nouveau 15 jours plus tard ; revient au 45e jour et repart au 60e. | Résiliation, depuis le dossier (fr) | préparé J17, envoyé J17 |
| Arrête le mensuel, prend l’annuel | Arrête son abonnement mensuel, puis prend l’offre annuelle deux heures après. | aucun | Résiliation, depuis le dossier : préparé J2, bloqué J2 : plus résilié |
| Payant remboursé | Payant mensuel remboursé par le support (raison CUSTOMER_SUPPORT). | aucun | Résiliation : rien de préparé (remboursement : seul un arrêt par la personne compte) |
| Payant, carte refusée au renouvellement | Payant mensuel dont la carte est refusée au renouvellement (raison BILLING_ERROR). | aucun | Résiliation : rien de préparé (carte refusée : pas un arrêt par la personne (aucun e-mail prévu, trou R2)) |
| Payant arrêté par le développeur | Payant mensuel dont l’abonnement est arrêté par une décision du développeur (raison DEVELOPER_INITIATED). | Résiliation, depuis le dossier (fr) | préparé J2, envoyé J2 |
| Désinscrit pendant son essai | S’inscrit et démarre un essai, se désinscrit le lendemain, annule son essai le 6e jour. | Bienvenue (fr) | préparé J0, envoyé J0 |
| Désinscrit pendant son essai | S’inscrit et démarre un essai, se désinscrit le lendemain, annule son essai le 6e jour. | aucun | Rappel de fin d’essai : rien de préparé (désinscrit : rien n’est préparé pour lui (EW-64), la porte le refuserait aussi) |
| Désinscrit pendant son essai | S’inscrit et démarre un essai, se désinscrit le lendemain, annule son essai le 6e jour. | aucun | Essai annulé : rien de préparé (désinscrit : rien n’est préparé pour lui (EW-64), la porte le refuserait aussi) |
| Compte de test du fondateur | Compte de test, onboarding pas fini ; signale un bug, corrigé en 7.6.9 ; essai démarré puis annulé ; rouvre l’app. | Onboarding abandonné (fr) | préparé J1, envoyé J1 à l’adresse de test |
| Compte de test du fondateur | Compte de test, onboarding pas fini ; signale un bug, corrigé en 7.6.9 ; essai démarré puis annulé ; rouvre l’app. | Bug corrigé (fr) | préparé J3, envoyé J3 à l’adresse de test |
| Compte de test du fondateur | Compte de test, onboarding pas fini ; signale un bug, corrigé en 7.6.9 ; essai démarré puis annulé ; rouvre l’app. | aucun | Bienvenue : rien de préparé (compte de test) |
| Compte de test du fondateur | Compte de test, onboarding pas fini ; signale un bug, corrigé en 7.6.9 ; essai démarré puis annulé ; rouvre l’app. | aucun | Essai annulé : rien de préparé (compte de test) |
| Adresse en rebond | S’inscrit, démarre un essai ; Resend signale un rebond le jour même ; un bug qu’il a signalé est corrigé. | Bienvenue (fr) | préparé J0, envoyé J0 |
| Adresse en rebond | S’inscrit, démarre un essai ; Resend signale un rebond le jour même ; un bug qu’il a signalé est corrigé. | aucun | Rappel de fin d’essai : rien de préparé (adresse en rebond : la règle unique ne le prépare plus (09/12), la porte le refuserait aussi) |
| Adresse en rebond | S’inscrit, démarre un essai ; Resend signale un rebond le jour même ; un bug qu’il a signalé est corrigé. | aucun | Bug corrigé : rien de préparé (adresse en rebond : la règle unique ne le prépare plus (09/12), la porte le refuserait aussi) |
| Bienvenue, rappel, puis annulation | S’inscrit et démarre un essai ; reçoit la bienvenue puis le rappel ; annule le lendemain du rappel. | Bienvenue (fr) | préparé J0, envoyé J0 |
| Bienvenue, rappel, puis annulation | S’inscrit et démarre un essai ; reçoit la bienvenue puis le rappel ; annule le lendemain du rappel. | Rappel de fin d’essai (fr) | préparé J5, envoyé J5 |
| Bienvenue, rappel, puis annulation | S’inscrit et démarre un essai ; reçoit la bienvenue puis le rappel ; annule le lendemain du rappel. | Essai annulé (fr) | préparé J6, envoyé J6 |
| Personne au Mexique, fin d’essai un vendredi soir | App en espagnol, au Mexique ; l’essai finit vendredi à 23 h 30 UTC, déjà samedi 0 h 30 à Paris, encore vendredi au Mexique. | Rappel de fin d’essai (es) | préparé J6, envoyé J6 |
| Bug corrigé pour une personne en allemand | App en allemand ; signale un bug, le fondateur le note corrigé en 7.6.9, la version sort sur l’App Store. | aucun | Bug corrigé : préparé J2, retenu J2 (à vérifier : le titre public est en français : le traduire dans le texte), expiré J33 |
| Résiliation en italien | App en italien ; payant qui arrête ; pas de dossier lisible. | Résiliation, modèle (it) | préparé J2, envoyé J2 |
| Langue inconnue, pays Brésil | L’app n’a pas envoyé de langue ; la base Mixpanel le voit au Brésil ; annule son essai le 3e jour. | Essai annulé (pt) | préparé J3, envoyé J3 |
| Langue inconnue, pays Belgique | L’app n’a pas envoyé de langue ; la base Mixpanel le voit en Belgique ; essai App Store. | Rappel de fin d’essai (en) | préparé J5, envoyé J5 |
| Ni langue ni pays, store inconnu | Ni langue de l’app ni pays connus ; le store de l’essai n’est pas donné. | Rappel de fin d’essai (en) | préparé J5, envoyé J5 |
| Onboarding abandonné | S’inscrit et laisse l’onboarding en plan ; ni essai ni abonnement. | Bienvenue (fr) | préparé J0, envoyé J0 |
| Onboarding abandonné | S’inscrit et laisse l’onboarding en plan ; ni essai ni abonnement. | Onboarding abandonné (fr) | préparé J1, retenu J1 (trop tôt), envoyé J3 |
| Ancien utilisateur qui recrée un compte | Utilise Easy Way depuis juillet 2025 ; recrée un compte (nouvel identifiant, nouvelle fiche) sans repasser l’onboarding ; ni essai ni abonnement sur ce compte. | aucun | Bienvenue : rien de préparé (ancien utilisateur : de l’usage dans Mixpanel plus de 7 jours avant l’inscription (BUG-EW-15)) |
| Ancien utilisateur qui recrée un compte | Utilise Easy Way depuis juillet 2025 ; recrée un compte (nouvel identifiant, nouvelle fiche) sans repasser l’onboarding ; ni essai ni abonnement sur ce compte. | aucun | Onboarding abandonné : rien de préparé (ancien utilisateur : de l’usage dans Mixpanel plus de 7 jours avant l’inscription (BUG-EW-15)) |
| Bug corrigé | Signale un bug ; le fondateur le note corrigé en 7.6.9 ; la version sort. | Bug corrigé (fr) | préparé J3, envoyé J3 |
| Bug signalé sans être inscrit | Signale un bug avec une adresse de contact, sans être inscrit ; le bug est corrigé. | aucun | Bug corrigé : rien de préparé (personne inscrite à relier au retour) |
| Essai annulé sans adresse donnée | N’a jamais donné d’adresse ; démarre un essai et l’annule le lendemain. | aucun | Essai annulé : rien de préparé (aucune adresse : le fondateur est seulement prévenu) |
| Bienvenue d’un livreur | S’inscrit et dit à l’onboarding qu’il est livreur (EW-91). | Bienvenue (fr) | préparé J0, envoyé J0 |
| Ancien abonné qui recrée un compte, inconnu de Mixpanel | Abonné en janvier 2025 sous le même identifiant RevenueCat ; recrée un compte sans repasser l’onboarding ; pas relié à Mixpanel. | aucun | Bienvenue : rien de préparé (ancien utilisateur : RevenueCat le connaît depuis plus de 7 jours avant l’inscription, sans attendre Mixpanel) |
| Ancien abonné qui recrée un compte, inconnu de Mixpanel | Abonné en janvier 2025 sous le même identifiant RevenueCat ; recrée un compte sans repasser l’onboarding ; pas relié à Mixpanel. | aucun | Onboarding abandonné : rien de préparé (ancien utilisateur : RevenueCat le connaît depuis plus de 7 jours avant l’inscription, sans attendre Mixpanel) |
| Bienvenue encore en attente quand l’essai est annulé | S’inscrit et démarre un essai ; la bienvenue est en essai ; annule le lendemain : l’e-mail d’essai annulé part. | aucun | Bienvenue : préparé J0, retenu J0 (en essai : ne part pas aux utilisateurs), expiré J1 |
| Bienvenue encore en attente quand l’essai est annulé | S’inscrit et démarre un essai ; la bienvenue est en essai ; annule le lendemain : l’e-mail d’essai annulé part. | Essai annulé (fr) | préparé J1, envoyé J1 |
| Bienvenue préparée avant que le relevé de nuit relie l’historique | S’inscrit le matin ; la bienvenue est en essai ; la nuit suivante, le relevé Mixpanel le relie à un usage de 2025. | aucun | Bienvenue : préparé J0, retenu J0 (en essai : ne part pas aux utilisateurs), expiré J1 |
| Bienvenue « en essai » (le réglage par défaut) | S’inscrit ; la bienvenue est en essai, comme le veut le réglage par défaut. | aucun | Bienvenue : préparé J0, retenu J0 (en essai : ne part pas aux utilisateurs), expiré J4 |
| Nouveau sans aucun client à J2 | S’inscrit, sans essai, et n’ajoute aucun client ; groupe e-mail. | Bienvenue (fr) | préparé J0, envoyé J0 |
| Nouveau sans aucun client à J2 | S’inscrit, sans essai, et n’ajoute aucun client ; groupe e-mail. | Premiers clients (J2) (fr) | préparé J2, retenu J2 (trop tôt), envoyé J3 |
| Nouveau qui ajoute un client le lendemain | S’inscrit, sans essai, et importe ses clients le lendemain ; groupe e-mail. | Bienvenue (fr) | préparé J0, envoyé J0 |
| Nouveau qui ajoute un client le lendemain | S’inscrit, sans essai, et importe ses clients le lendemain ; groupe e-mail. | aucun | Premiers clients (J2) : rien de préparé (a déjà ajouté un client) |
| Nouveau qui ajoute un client après la préparation | S’inscrit, sans essai ; l’e-mail est préparé à J2, retenu par les 72 h, et la personne ajoute un client à J2 midi ; groupe e-mail. | Bienvenue (fr) | préparé J0, envoyé J0 |
| Nouveau qui ajoute un client après la préparation | S’inscrit, sans essai ; l’e-mail est préparé à J2, retenu par les 72 h, et la personne ajoute un client à J2 midi ; groupe e-mail. | aucun | Premiers clients (J2) : préparé J2, retenu J2 (trop tôt), expiré J2 |
| Nouveau en essai de 7 jours, sans aucun client | S’inscrit et démarre un essai App Store de 7 jours le même matin ; n’ajoute aucun client ; groupe e-mail. | Bienvenue (fr) | préparé J0, envoyé J0 |
| Nouveau en essai de 7 jours, sans aucun client | S’inscrit et démarre un essai App Store de 7 jours le même matin ; n’ajoute aucun client ; groupe e-mail. | Rappel de fin d’essai (fr) | préparé J5, envoyé J5 |
| Nouveau en essai de 7 jours, sans aucun client | S’inscrit et démarre un essai App Store de 7 jours le même matin ; n’ajoute aucun client ; groupe e-mail. | aucun | Premiers clients (J2) : rien de préparé (le rappel de fin d’essai passe avant : il faudrait partir 60 + 72 h avant la fin de l’essai, soit avant J2) |
| Nouveau du groupe sans e-mail | S’inscrit après le début de la mesure, sans essai, sans client ; le tirage le prive de l’e-mail des premiers clients, jamais de la bienvenue (EW-156). | Bienvenue (fr) | préparé J0, envoyé J0 |
| Nouveau du groupe sans e-mail | S’inscrit après le début de la mesure, sans essai, sans client ; le tirage le prive de l’e-mail des premiers clients, jamais de la bienvenue (EW-156). | aucun | Premiers clients (J2) : rien de préparé (groupe sans e-mail) |
| Essai annulé : trop cher, livreur sur iPhone | Répond « trop cher » au questionnaire puis annule son essai le 3e jour ; livreur, App Store. | Essai annulé (fr) | préparé J3, envoyé J3 |
| Essai annulé : trop cher, pas livreur | Répond « trop cher » au questionnaire puis annule son essai le 3e jour ; commercial, App Store. | Essai annulé (fr) | préparé J3, envoyé J3 |
| Essai annulé : trop cher, livreur sur Android | Répond « trop cher » au questionnaire puis annule son essai le 3e jour ; livreur, Google Play. | Essai annulé (fr) | préparé J3, envoyé J3 |
| Essai annulé : fonctions payantes inutiles | Répond « les fonctions payantes ne lui servent pas » au questionnaire puis annule son essai le 3e jour ; commercial, App Store. | Essai annulé (fr) | préparé J3, envoyé J3 |
| Essai annulé : plus besoin | Répond « plus besoin de l'app » au questionnaire puis annule son essai le 3e jour ; commercial, App Store. | Essai annulé (fr) | préparé J3, envoyé J3 |
| Essai annulé : il manque des fonctions | Répond « il manque des fonctions » au questionnaire puis annule son essai le 3e jour ; commercial, App Store. | Essai annulé (fr) | préparé J3, envoyé J3 |
| Essai annulé : trop de bugs | Répond « trop de bugs » au questionnaire puis annule son essai le 3e jour ; commercial, App Store. | Essai annulé (fr) | préparé J3, envoyé J3 |
| Essai annulé : trop lente | Répond « trop lente » au questionnaire puis annule son essai le 3e jour ; commercial, App Store. | Essai annulé (fr) | préparé J3, envoyé J3 |
| Essai annulé : difficile à utiliser | Répond « difficile à utiliser » au questionnaire puis annule son essai le 3e jour ; commercial, App Store. | Essai annulé (fr) | préparé J3, envoyé J3 |
| Essai annulé : autre raison | Répond « autre raison » au questionnaire puis annule son essai le 3e jour ; commercial, App Store. | Essai annulé (fr) | préparé J3, envoyé J3 |

### Essai iOS utilisé, puis payé

Cas du bilan : 2, 5, 8, 17. S’inscrit et démarre un essai App Store de 7 jours le même matin ; 6 tournées ; l’essai se convertit. J0 : mardi 1 décembre 2026. Envoi simulé : chaque action part dès qu’elle est prête, à la passe qui la prépare.

Résultat : Bienvenue, envoyé ; Rappel de fin d’essai, envoyé.

- J0 9 h : inscription avec une adresse (langue de l’app : fr)
- J0 9 h : Bienvenue préparé
- J0 9 h : Bienvenue envoyé
- J0 10 h : essai démarré (App Store, 7 jours)
- J5 9 h : Rappel de fin d’essai préparé
- J5 9 h : Rappel de fin d’essai envoyé
- J7 10 h : fin de l’essai : premier paiement

#### Bienvenue : envoyé

Langue de la personne : français, d'après l'app.

> **Objet :** Mettez vos clients sur la carte
>
> Bonjour,
>
> Je suis le développeur d'Easy Way. Inutile de ressaisir vos clients un par un : l'app les prend là où ils sont déjà (contacts du téléphone, fichier Excel, export de votre CRM, photo d'une liste) et les place sur la carte à partir de leur adresse.
>
> Le guide, pas à pas : https://www.easyway-planner.com/premiers-clients?lang=fr
>
> Si ça bloque, répondez à cet e-mail : je vous aide.
>
> Harold

#### Rappel de fin d’essai : envoyé

Langue de la personne : français, d'après l'app.

> **Objet :** Votre essai Easy Way se termine mardi
>
> Bonjour,
>
> J'espère qu'Easy Way vous plaît. Votre essai se termine mardi, et l'abonnement démarre ce jour-là.
>
> Si quelque chose ne va pas, un court message suffit.
>
> Harold

### Essai Android non utilisé

Cas du bilan : 3, 6, 8. Inscrit depuis 20 jours, essai Google Play de 14 jours, aucune tournée ; l’essai se convertit. J0 : mardi 1 décembre 2026. Envoi simulé : chaque action part dès qu’elle est prête, à la passe qui la prépare.

Résultat : Rappel de fin d’essai, envoyé ; Bienvenue, rien de préparé.

- J-20 10 h : inscription avec une adresse (langue de l’app : fr)
- J0 10 h : essai démarré (Google Play, 14 jours)
- J12 9 h : Rappel de fin d’essai préparé
- J12 9 h : Rappel de fin d’essai envoyé
- J14 10 h : fin de l’essai : premier paiement

#### Rappel de fin d’essai : envoyé

Langue de la personne : français, d'après l'app.

> **Objet :** Votre essai Easy Way se termine mardi
>
> Bonjour,
>
> J'espère qu'Easy Way vous plaît. Votre essai se termine mardi, et l'abonnement démarre ce jour-là.
>
> Si quelque chose ne va pas, un court message suffit.
>
> Harold

### Essai annulé dans l’heure

Cas du bilan : 11, 45. S’inscrit, démarre un essai et l’annule 30 minutes après. J0 : mardi 1 décembre 2026. Envoi simulé : chaque action part dès qu’elle est prête, à la passe qui la prépare.

**À relire :** Depuis le 08/12 (fondateur), l’essai annulé échappe aux 72 h : il part le jour même, même après la bienvenue du matin.

Résultat : Bienvenue, envoyé ; Essai annulé, envoyé.

- J0 9 h : inscription avec une adresse (langue de l’app : fr)
- J0 9 h : Bienvenue préparé
- J0 9 h : Bienvenue envoyé
- J0 9 h 10 : essai démarré (App Store, 7 jours)
- J0 9 h 40 : annule son essai
- J0 10 h : Essai annulé préparé
- J0 10 h : Essai annulé envoyé

#### Bienvenue : envoyé

Langue de la personne : français, d'après l'app.

> **Objet :** Mettez vos clients sur la carte
>
> Bonjour,
>
> Je suis le développeur d'Easy Way. Inutile de ressaisir vos clients un par un : l'app les prend là où ils sont déjà (contacts du téléphone, fichier Excel, export de votre CRM, photo d'une liste) et les place sur la carte à partir de leur adresse.
>
> Le guide, pas à pas : https://www.easyway-planner.com/premiers-clients?lang=fr
>
> Si ça bloque, répondez à cet e-mail : je vous aide.
>
> Harold

#### Essai annulé : envoyé

Langue de la personne : français, d'après l'app.

> **Objet :** Easy Way
>
> Bonjour,
>
> Je suis Harold, le créateur d'Easy Way. Vous avez arrêté l'essai, pas de souci 🙂
>
> Si quelque chose vous a manqué ou gêné, dites-le-moi, même en deux mots : ça m'aide vraiment.
>
> Bonne journée,
> Harold

### Essai annulé dans l’heure, puis repris

Cas du bilan : 11, 14. Annule son essai 30 minutes après l’avoir démarré, le reprend 10 minutes plus tard, avant la passe suivante, puis paie à la fin de l’essai. (Depuis le 08/12, l’essai annulé part à la passe qui suit l’annulation : une reprise plus tardive arrive après l’e-mail.) J0 : mardi 1 décembre 2026. Envoi simulé : chaque action part dès qu’elle est prête, à la passe qui la prépare.

**À relire :** Corrigé le 25/11 : la carte avait montré qu’après une reprise le rappel n’était jamais préparé (la personne était prélevée sans rappel). Seule compte maintenant la dernière annulation, si aucune reprise ne la suit.

Résultat : Bienvenue, envoyé ; Rappel de fin d’essai, envoyé ; Essai annulé, rien de préparé.

- J0 9 h : inscription avec une adresse (langue de l’app : fr)
- J0 9 h : Bienvenue préparé
- J0 9 h : Bienvenue envoyé
- J0 9 h 10 : essai démarré (App Store, 7 jours)
- J0 9 h 40 : annule son essai
- J0 9 h 50 : reprend (annulation retirée)
- J5 9 h : Rappel de fin d’essai préparé
- J5 9 h : Rappel de fin d’essai envoyé
- J7 9 h 10 : fin de l’essai : premier paiement

#### Bienvenue : envoyé

Langue de la personne : français, d'après l'app.

> **Objet :** Mettez vos clients sur la carte
>
> Bonjour,
>
> Je suis le développeur d'Easy Way. Inutile de ressaisir vos clients un par un : l'app les prend là où ils sont déjà (contacts du téléphone, fichier Excel, export de votre CRM, photo d'une liste) et les place sur la carte à partir de leur adresse.
>
> Le guide, pas à pas : https://www.easyway-planner.com/premiers-clients?lang=fr
>
> Si ça bloque, répondez à cet e-mail : je vous aide.
>
> Harold

#### Rappel de fin d’essai : envoyé

Langue de la personne : français, d'après l'app.

> **Objet :** Votre essai Easy Way se termine mardi
>
> Bonjour,
>
> J'espère qu'Easy Way vous plaît. Votre essai se termine mardi, et l'abonnement démarre ce jour-là.
>
> Si quelque chose ne va pas, un court message suffit.
>
> Harold

### Essai fini par une carte refusée

Cas du bilan : 18, 19. Essai App Store, la carte est refusée à la fin de l’essai (raison BILLING_ERROR). J0 : mardi 1 décembre 2026. Envoi simulé : chaque action part dès qu’elle est prête, à la passe qui la prépare.

Résultat : Rappel de fin d’essai, envoyé ; Essai annulé, rien de préparé.

- J-20 10 h : inscription avec une adresse (langue de l’app : fr)
- J0 10 h : essai démarré (App Store, 7 jours)
- J5 9 h : Rappel de fin d’essai préparé
- J5 9 h : Rappel de fin d’essai envoyé
- J7 10 h : essai arrêté : carte refusée (BILLING_ERROR)

#### Rappel de fin d’essai : envoyé

Langue de la personne : français, d'après l'app.

> **Objet :** Votre essai Easy Way se termine mardi
>
> Bonjour,
>
> J'espère qu'Easy Way vous plaît. Votre essai se termine mardi, et l'abonnement démarre ce jour-là.
>
> Si quelque chose ne va pas, un court message suffit.
>
> Harold

### Essai remboursé par le support

Cas du bilan : 16. Essai App Store remboursé par le support le 2e jour (raison CUSTOMER_SUPPORT). J0 : mardi 1 décembre 2026. Envoi simulé : chaque action part dès qu’elle est prête, à la passe qui la prépare.

Résultat : Essai annulé, rien de préparé ; Rappel de fin d’essai, rien de préparé.

- J-20 10 h : inscription avec une adresse (langue de l’app : fr)
- J0 10 h : essai démarré (App Store, 7 jours)
- J2 10 h : essai arrêté : remboursé par le support (CUSTOMER_SUPPORT)

### Essai arrêté par le développeur

Cas du bilan : 22. Essai arrêté le 2e jour par une décision du développeur (raison DEVELOPER_INITIATED). J0 : mardi 1 décembre 2026. Envoi simulé : chaque action part dès qu’elle est prête, à la passe qui la prépare.

**À relire :** Écart avec le bilan (cas 22 : rien). La base Mixpanel écarte bien la raison DEVELOPER_INITIATED, mais la fiche Firebase passe par `faitsDesFiches`, qui n’écarte que la carte refusée et le remboursement : l’annulation y devient UNSUBSCRIBE et « Vous avez annulé votre essai » part. Suppose que RevenueCat pose `unsubscribe_detected_at` pour une décision du développeur, à vérifier.

Résultat : Essai annulé, envoyé.

- J-20 10 h : inscription avec une adresse (langue de l’app : fr)
- J0 10 h : essai démarré (App Store, 7 jours)
- J2 10 h : essai arrêté : par le développeur (DEVELOPER_INITIATED)
- J2 11 h : Essai annulé préparé
- J2 11 h : Essai annulé envoyé

#### Essai annulé : envoyé

Langue de la personne : français, d'après l'app.

> **Objet :** Easy Way
>
> Bonjour,
>
> Je suis Harold, le créateur d'Easy Way. Vous avez arrêté l'essai, pas de souci 🙂
>
> Si quelque chose vous a manqué ou gêné, dites-le-moi, même en deux mots : ça m'aide vraiment.
>
> Bonne journée,
> Harold

### Essai annulé le 3e jour, sans réponse au questionnaire

Cas du bilan : 12. Essai App Store annulé le 3e jour ; pas de réponse au questionnaire de l’app. J0 : mardi 1 décembre 2026. Envoi simulé : chaque action part dès qu’elle est prête, à la passe qui la prépare.

Résultat : Essai annulé, envoyé.

- J-20 10 h : inscription avec une adresse (langue de l’app : fr)
- J0 10 h : essai démarré (App Store, 7 jours)
- J3 15 h : annule son essai
- J3 16 h : Essai annulé préparé
- J3 16 h : Essai annulé envoyé

#### Essai annulé : envoyé

Langue de la personne : français, d'après l'app.

> **Objet :** Easy Way
>
> Bonjour,
>
> Je suis Harold, le créateur d'Easy Way. Vous avez arrêté l'essai, pas de souci 🙂
>
> Si quelque chose vous a manqué ou gêné, dites-le-moi, même en deux mots : ça m'aide vraiment.
>
> Bonne journée,
> Harold

### Essai annulé avec une réponse au questionnaire

Cas du bilan : 13. Répond « trop cher » dans l’app puis annule son essai le 3e jour ; 6 tournées, beaucoup d’adresses non trouvées. J0 : mardi 1 décembre 2026. Envoi simulé : chaque action part dès qu’elle est prête, à la passe qui la prépare.

Résultat : Essai annulé, envoyé.

- J-20 10 h : inscription avec une adresse (langue de l’app : fr)
- J0 10 h : essai démarré (App Store, 7 jours)
- J3 15 h : répond au questionnaire de l’app : trop cher, « Je fais peu de tournées »
- J3 15 h 05 : annule son essai
- J3 16 h : Essai annulé préparé
- J3 16 h : Essai annulé envoyé

#### Essai annulé : envoyé

Langue de la personne : français, d'après l'app.

> **Objet :** Easy Way
>
> Bonjour,
>
> Vous avez annulé votre essai d'Easy Way, et vous avez dit pourquoi dans l'app, merci.
>
> La version gratuite reste à vous, jusqu'à 16 arrêts par tournée.
>
> Harold

### Essai annulé le matin du rappel

Cas du bilan : 48. Annule son essai le 5e jour à 8 h, une heure avant la passe qui prépare le rappel ; la base Mixpanel ne le sait que le lendemain. J0 : mardi 1 décembre 2026. Envoi simulé : chaque action part dès qu’elle est prête, à la passe qui la prépare.

Résultat : Rappel de fin d’essai, bloqué : déjà payé ou annulé ; Essai annulé, envoyé.

- J-20 10 h : inscription avec une adresse (langue de l’app : fr)
- J0 10 h : essai démarré (App Store, 7 jours)
- J5 8 h : annule son essai
- J5 9 h : Rappel de fin d’essai préparé
- J5 9 h : Essai annulé préparé
- J5 9 h : Rappel de fin d’essai bloqué à l’envoi : déjà payé ou annulé
- J5 9 h : Essai annulé envoyé

#### Rappel de fin d’essai : bloqué : déjà payé ou annulé

Langue de la personne : français, d'après l'app.

> **Objet :** Votre essai Easy Way se termine mardi
>
> Bonjour,
>
> J'espère qu'Easy Way vous plaît. Votre essai se termine mardi, et l'abonnement démarre ce jour-là.
>
> Si quelque chose ne va pas, un court message suffit.
>
> Harold

#### Essai annulé : envoyé

Langue de la personne : français, d'après l'app.

> **Objet :** Easy Way
>
> Bonjour,
>
> Je suis Harold, le créateur d'Easy Way. Vous avez arrêté l'essai, pas de souci 🙂
>
> Si quelque chose vous a manqué ou gêné, dites-le-moi, même en deux mots : ça m'aide vraiment.
>
> Bonne journée,
> Harold

### Essai annulé, puis payé deux jours après

Cas du bilan : 15. Annule son essai le 2e jour, puis achète l’abonnement mensuel le 4e jour. J0 : mardi 1 décembre 2026. Envoi simulé : chaque action part dès qu’elle est prête, à la passe qui la prépare.

Résultat : Essai annulé, envoyé.

- J-20 10 h : inscription avec une adresse (langue de l’app : fr)
- J0 10 h : essai démarré (App Store, 7 jours)
- J2 10 h : annule son essai
- J2 11 h : Essai annulé préparé
- J2 11 h : Essai annulé envoyé
- J4 10 h : achète l’offre mensuelle

#### Essai annulé : envoyé

Langue de la personne : français, d'après l'app.

> **Objet :** Easy Way
>
> Bonjour,
>
> Je suis Harold, le créateur d'Easy Way. Vous avez arrêté l'essai, pas de souci 🙂
>
> Si quelque chose vous a manqué ou gêné, dites-le-moi, même en deux mots : ça m'aide vraiment.
>
> Bonne journée,
> Harold

### Résiliation, sans dossier lisible

Cas du bilan : 23. Payant mensuel qui arrête son abonnement ; personne introuvable dans la base Mixpanel. J0 : mardi 1 décembre 2026. Envoi simulé : chaque action part dès qu’elle est prête, à la passe qui la prépare.

Résultat : Résiliation, envoyé.

- J-60 11 h : inscription avec une adresse (langue de l’app : fr)
- J-20 10 h : achète l’offre mensuelle
- J0 11 h : arrête son abonnement
- J2 9 h : Résiliation, modèle préparé
- J2 9 h : Résiliation, modèle envoyé

#### Résiliation, modèle : envoyé

Langue de la personne : français, d'après l'app.

> **Objet :** Votre abonnement Easy Way
>
> Bonjour,
>
> Vous avez arrêté votre abonnement à Easy Way. Qu'est-ce qui vous a fait arrêter ?
>
> Harold

### Résiliation, avec une réponse au questionnaire

Cas du bilan : 24. Payant qui répond « il manque des fonctions » dans l’app et arrête son abonnement ; 9 tournées. J0 : mardi 1 décembre 2026. Envoi simulé : chaque action part dès qu’elle est prête, à la passe qui la prépare.

Résultat : Résiliation, envoyé.

- J-60 11 h : inscription avec une adresse (langue de l’app : fr)
- J-20 10 h : achète l’offre mensuelle
- J0 11 h : répond au questionnaire de l’app : il manque des fonctions, « Pas de tournée sur plusieurs jours »
- J0 11 h 05 : arrête son abonnement
- J2 9 h : Résiliation, depuis le dossier préparé
- J2 9 h : Résiliation, depuis le dossier envoyé

#### Résiliation, depuis le dossier : envoyé

Langue de la personne : français, d'après l'app.

> **Objet :** Votre abonnement Easy Way
>
> Bonjour,
>
> Vous avez arrêté votre abonnement à Easy Way, et vous avez dit pourquoi dans l'app, merci.
>
> Quelle fonction vous a le plus manqué ?
>
> Harold

### Résiliation, trop cher, livreur sur iPhone

Cas du bilan : 24. Payant livreur sur l’App Store qui répond « trop cher » dans l’app et arrête son abonnement. J0 : mardi 1 décembre 2026. Envoi simulé : chaque action part dès qu’elle est prête, à la passe qui la prépare.

Résultat : Résiliation, envoyé.

- J-60 11 h : inscription avec une adresse (langue de l’app : fr)
- J-20 10 h : achète l’offre mensuelle
- J0 11 h : répond au questionnaire de l’app : trop cher
- J0 11 h 05 : arrête son abonnement
- J2 9 h : Résiliation, depuis le dossier préparé
- J2 9 h : Résiliation, depuis le dossier envoyé

#### Résiliation, depuis le dossier : envoyé

Langue de la personne : français, d'après l'app.

> **Objet :** Votre abonnement Easy Way
>
> Bonjour,
>
> Vous avez arrêté votre abonnement à Easy Way, et vous avez dit pourquoi dans l'app, merci.
>
> La version gratuite reste à vous, jusqu'à 16 arrêts par tournée.
>
> Harold

### Résiliation, un problème vu, sans réponse

Cas du bilan : 25. Payant qui arrête sans répondre ; ses imports de fichier ont échoué 3 fois, aucune tournée. J0 : mardi 1 décembre 2026. Envoi simulé : chaque action part dès qu’elle est prête, à la passe qui la prépare.

Résultat : Résiliation, envoyé.

- J-60 11 h : inscription avec une adresse (langue de l’app : fr)
- J-20 10 h : achète l’offre mensuelle
- J0 11 h : arrête son abonnement
- J2 9 h : Résiliation, depuis le dossier préparé
- J2 9 h : Résiliation, depuis le dossier envoyé

#### Résiliation, depuis le dossier : envoyé

Langue de la personne : français, d'après l'app.

> **Objet :** Votre abonnement Easy Way
>
> Bonjour,
>
> Vous avez arrêté votre abonnement à Easy Way. Qu'est-ce qui vous a fait arrêter ?
>
> Harold

### Résiliation, jamais parti en tournée

Cas du bilan : 26. Payant qui arrête sans répondre ; il a regardé la carte mais n’a jamais démarré de tournée. J0 : mardi 1 décembre 2026. Envoi simulé : chaque action part dès qu’elle est prête, à la passe qui la prépare.

Résultat : Résiliation, envoyé.

- J-60 11 h : inscription avec une adresse (langue de l’app : fr)
- J-20 10 h : achète l’offre mensuelle
- J0 11 h : arrête son abonnement
- J2 9 h : Résiliation, depuis le dossier préparé
- J2 9 h : Résiliation, depuis le dossier envoyé

#### Résiliation, depuis le dossier : envoyé

Langue de la personne : français, d'après l'app.

> **Objet :** Votre abonnement Easy Way
>
> Bonjour,
>
> Vous avez arrêté votre abonnement à Easy Way. Qu'est-ce qui vous a fait arrêter ?
>
> Harold

### Résiliation, base Mixpanel en retard

Cas du bilan : 9, 46. Payant qui arrête ; la base Mixpanel du Mac a plus d’un jour et demi de retard. J0 : mardi 1 décembre 2026. Envoi simulé : chaque action part dès qu’elle est prête, à la passe qui la prépare.

**À relire :** Depuis le 26/11, le texte ne cite plus son usage : un retard de la base Mixpanel ne bloque plus l’e-mail.

Résultat : Résiliation, envoyé.

- J-60 11 h : inscription avec une adresse (langue de l’app : fr)
- J-20 10 h : achète l’offre mensuelle
- J0 11 h : arrête son abonnement
- J2 9 h : Résiliation, depuis le dossier préparé
- J2 9 h : Résiliation, depuis le dossier envoyé

#### Résiliation, depuis le dossier : envoyé

Langue de la personne : français, d'après l'app.

> **Objet :** Votre abonnement Easy Way
>
> Bonjour,
>
> Vous avez arrêté votre abonnement à Easy Way. Qu'est-ce qui vous a fait arrêter ?
>
> Harold

### Résilié juste après son 1er débit, sans avoir utilisé l’app pendant l’essai

Cas du bilan : 23. Essai de 7 jours ouvert le jour de l’installation, puis plus rien ; débité à la fin de l’essai, il arrête 4 heures après. J0 : mardi 1 décembre 2026. Envoi simulé : chaque action part dès qu’elle est prête, à la passe qui la prépare.

Résultat : Rappel de fin d’essai, envoyé ; Résiliation, rien de préparé.

- J-20 10 h : inscription avec une adresse (langue de l’app : fr)
- J0 9 h 10 : essai démarré (App Store, 7 jours)
- J5 9 h : Rappel de fin d’essai préparé
- J5 9 h : Rappel de fin d’essai envoyé
- J7 9 h 10 : fin de l’essai : premier paiement
- J7 13 h 10 : arrête son abonnement
- J9 9 h : Résiliation : pas d’e-mail, partie juste après son 1er débit sans avoir utilisé l'app pendant l'essai : pas d'e-mail (Q-EW-69)

#### Rappel de fin d’essai : envoyé

Langue de la personne : français, d'après l'app.

> **Objet :** Votre essai Easy Way se termine mardi
>
> Bonjour,
>
> J'espère qu'Easy Way vous plaît. Votre essai se termine mardi, et l'abonnement démarre ce jour-là.
>
> Si quelque chose ne va pas, un court message suffit.
>
> Harold

### Résilié juste après son 1er débit, après avoir utilisé l’app pendant l’essai

Cas du bilan : 23. Essai de 7 jours, deux tournées lancées pendant l’essai ; débité à la fin de l’essai, il arrête 4 heures après. J0 : mardi 1 décembre 2026. Envoi simulé : chaque action part dès qu’elle est prête, à la passe qui la prépare.

**À relire :** Le même e-mail que les autres résiliés, sans phrase sur le remboursement (fondateur, 06/12, Q-EW-69).

Résultat : Rappel de fin d’essai, envoyé ; Résiliation, envoyé.

- J-20 10 h : inscription avec une adresse (langue de l’app : fr)
- J0 9 h 10 : essai démarré (App Store, 7 jours)
- J5 9 h : Rappel de fin d’essai préparé
- J5 9 h : Rappel de fin d’essai envoyé
- J7 9 h 10 : fin de l’essai : premier paiement
- J7 13 h 10 : arrête son abonnement
- J9 9 h : Résiliation, depuis le dossier préparé
- J9 9 h : Résiliation, depuis le dossier envoyé

#### Rappel de fin d’essai : envoyé

Langue de la personne : français, d'après l'app.

> **Objet :** Votre essai Easy Way se termine mardi
>
> Bonjour,
>
> J'espère qu'Easy Way vous plaît. Votre essai se termine mardi, et l'abonnement démarre ce jour-là.
>
> Si quelque chose ne va pas, un court message suffit.
>
> Harold

#### Résiliation, depuis le dossier : envoyé

Langue de la personne : français, d'après l'app.

> **Objet :** Votre abonnement Easy Way
>
> Bonjour,
>
> Vous avez arrêté votre abonnement à Easy Way. Qu'est-ce qui vous a fait arrêter ?
>
> Harold

### Résilié qui revient, puis repart

Cas du bilan : 27, 29. Arrête puis reprend le même soir ; arrête de nouveau 15 jours plus tard ; revient au 45e jour et repart au 60e. J0 : mardi 1 décembre 2026. Envoi simulé : chaque action part dès qu’elle est prête, à la passe qui la prépare.

Résultat : Résiliation, envoyé.

- J-60 11 h : inscription avec une adresse (langue de l’app : fr)
- J-20 10 h : achète l’offre mensuelle
- J0 11 h : arrête son abonnement
- J0 19 h : reprend (annulation retirée)
- J10 10 h : renouvellement payé
- J15 11 h : arrête son abonnement
- J17 9 h : Résiliation, depuis le dossier préparé
- J17 9 h : Résiliation, depuis le dossier envoyé
- J45 10 h : achète l’offre mensuelle
- J60 11 h : arrête son abonnement

#### Résiliation, depuis le dossier : envoyé

Langue de la personne : français, d'après l'app.

> **Objet :** Votre abonnement Easy Way
>
> Bonjour,
>
> Vous avez arrêté votre abonnement à Easy Way. Qu'est-ce qui vous a fait arrêter ?
>
> Harold

### Arrête le mensuel, prend l’annuel

Cas du bilan : 28. Arrête son abonnement mensuel, puis prend l’offre annuelle deux heures après. J0 : mardi 1 décembre 2026. Envoi simulé : chaque action part dès qu’elle est prête, à la passe qui la prépare.

Résultat : Résiliation, bloqué : plus résilié.

- J-60 11 h : inscription avec une adresse (langue de l’app : fr)
- J-20 10 h : achète l’offre mensuelle
- J0 11 h : arrête son abonnement
- J0 13 h : achète l’offre annuelle
- J2 9 h : Résiliation, depuis le dossier préparé
- J2 9 h : Résiliation, depuis le dossier bloqué à l’envoi : plus résilié

#### Résiliation, depuis le dossier : bloqué : plus résilié

Langue de la personne : français, d'après l'app.

> **Objet :** Votre abonnement Easy Way
>
> Bonjour,
>
> Vous avez arrêté votre abonnement à Easy Way. Qu'est-ce qui vous a fait arrêter ?
>
> Harold

### Payant remboursé

Cas du bilan : 21. Payant mensuel remboursé par le support (raison CUSTOMER_SUPPORT). J0 : mardi 1 décembre 2026. Envoi simulé : chaque action part dès qu’elle est prête, à la passe qui la prépare.

Résultat : Résiliation, rien de préparé.

- J-60 11 h : inscription avec une adresse (langue de l’app : fr)
- J-20 10 h : achète l’offre mensuelle
- J0 11 h : abonnement arrêté : remboursé par le support (CUSTOMER_SUPPORT)

### Payant, carte refusée au renouvellement

Cas du bilan : 20. Payant mensuel dont la carte est refusée au renouvellement (raison BILLING_ERROR). J0 : mardi 1 décembre 2026. Envoi simulé : chaque action part dès qu’elle est prête, à la passe qui la prépare.

Résultat : Résiliation, rien de préparé.

- J-60 11 h : inscription avec une adresse (langue de l’app : fr)
- J-20 10 h : achète l’offre mensuelle
- J10 10 h : abonnement arrêté : carte refusée (BILLING_ERROR)

### Payant arrêté par le développeur

Cas du bilan : 22. Payant mensuel dont l’abonnement est arrêté par une décision du développeur (raison DEVELOPER_INITIATED). J0 : mardi 1 décembre 2026. Envoi simulé : chaque action part dès qu’elle est prête, à la passe qui la prépare.

**À relire :** Écart avec l’arbre validé (arrêté par nous : aucun), comme pour l’essai arrêté par le développeur : la fiche Firebase ne dit pas qui a arrêté, `faitsDesFiches` en fait un arrêt par la personne. Suppose que RevenueCat pose `unsubscribe_detected_at` pour une décision du développeur, à vérifier.

Résultat : Résiliation, envoyé.

- J-60 11 h : inscription avec une adresse (langue de l’app : fr)
- J-20 10 h : achète l’offre mensuelle
- J0 11 h : abonnement arrêté : par le développeur (DEVELOPER_INITIATED)
- J2 9 h : Résiliation, depuis le dossier préparé
- J2 9 h : Résiliation, depuis le dossier envoyé

#### Résiliation, depuis le dossier : envoyé

Langue de la personne : français, d'après l'app.

> **Objet :** Votre abonnement Easy Way
>
> Bonjour,
>
> Vous avez arrêté votre abonnement à Easy Way. Qu'est-ce qui vous a fait arrêter ?
>
> Harold

### Désinscrit pendant son essai

Cas du bilan : 39. S’inscrit et démarre un essai, se désinscrit le lendemain, annule son essai le 6e jour. J0 : mardi 1 décembre 2026. Envoi simulé : chaque action part dès qu’elle est prête, à la passe qui la prépare.

Résultat : Bienvenue, envoyé ; Rappel de fin d’essai, rien de préparé ; Essai annulé, rien de préparé.

- J0 9 h : inscription avec une adresse (langue de l’app : fr)
- J0 9 h : Bienvenue préparé
- J0 9 h : Bienvenue envoyé
- J0 10 h : essai démarré (App Store, 7 jours)
- J1 11 h : se désinscrit
- J6 11 h : annule son essai

#### Bienvenue : envoyé

Langue de la personne : français, d'après l'app.

> **Objet :** Mettez vos clients sur la carte
>
> Bonjour,
>
> Je suis le développeur d'Easy Way. Inutile de ressaisir vos clients un par un : l'app les prend là où ils sont déjà (contacts du téléphone, fichier Excel, export de votre CRM, photo d'une liste) et les place sur la carte à partir de leur adresse.
>
> Le guide, pas à pas : https://www.easyway-planner.com/premiers-clients?lang=fr
>
> Si ça bloque, répondez à cet e-mail : je vous aide.
>
> Harold

### Compte de test du fondateur

Cas du bilan : 36, 38. Compte de test, onboarding pas fini ; signale un bug, corrigé en 7.6.9 ; essai démarré puis annulé ; rouvre l’app. J0 : mardi 1 décembre 2026. Envoi simulé : chaque action part dès qu’elle est prête, à la passe qui la prépare.

Résultat : Onboarding abandonné, envoyé à l’adresse de test ; Bug corrigé, envoyé à l’adresse de test ; Bienvenue, rien de préparé ; Essai annulé, rien de préparé.

- J0 9 h : compte de test, inscription avec une adresse (langue de l’app : fr, onboarding pas fini)
- J1 9 h : Onboarding abandonné préparé
- J1 9 h : Onboarding abandonné envoyé à l’adresse de test
- J1 11 h : signale un bug (« La carte reste vide après un import »)
- J2 11 h : le fondateur note le bug corrigé en 7.6.9 (« la carte restait vide après un import »)
- J3 8 h : la version 7.6.9 est en vente sur App Store
- J3 9 h : Bug corrigé préparé
- J3 9 h : Bug corrigé envoyé à l’adresse de test
- J4 10 h : essai démarré (App Store, 7 jours)
- J5 10 h : annule son essai
- J12 10 h : rouvre l’app

#### Onboarding abandonné : envoyé à l’adresse de test

Langue de la personne : français, d'après l'app.

> **Objet :** Easy Way : quelque chose vous a bloqué ?
>
> Bonjour,
>
> Vous avez commencé à configurer Easy Way sans aller jusqu'au bout. Qu'est-ce qui vous a arrêté ? Je vous aide à finir.
>
> Harold

#### Bug corrigé : envoyé à l’adresse de test

Langue de la personne : français, d'après l'app.

> **Objet :** Le problème que vous avez signalé est corrigé
>
> Bonjour,
>
> Vous m'avez signalé un problème dans Easy Way : la carte restait vide après un import.
>
> C'est corrigé dans la version 7.6.9, disponible sur l’App Store : il suffit de mettre l'app à jour. Merci de me l'avoir signalé. S'il revient, répondez-moi.
>
> Harold

### Adresse en rebond

Cas du bilan : 40. S’inscrit, démarre un essai ; Resend signale un rebond le jour même ; un bug qu’il a signalé est corrigé. J0 : mardi 1 décembre 2026. Envoi simulé : chaque action part dès qu’elle est prête, à la passe qui la prépare.

Résultat : Bienvenue, envoyé ; Rappel de fin d’essai, rien de préparé ; Bug corrigé, rien de préparé.

- J0 9 h : inscription avec une adresse (langue de l’app : fr)
- J0 9 h : Bienvenue préparé
- J0 9 h : Bienvenue envoyé
- J0 10 h : essai démarré (App Store, 7 jours)
- J0 13 h : Resend signale un rebond sur son adresse
- J1 11 h : signale un bug (« Impossible d’importer mon fichier »)
- J2 11 h : le fondateur note le bug corrigé en 7.6.9 (« l’import d’un fichier Excel échouait »)
- J3 8 h : la version 7.6.9 est en vente sur App Store
- J7 10 h : fin de l’essai : premier paiement

#### Bienvenue : envoyé

Langue de la personne : français, d'après l'app.

> **Objet :** Mettez vos clients sur la carte
>
> Bonjour,
>
> Je suis le développeur d'Easy Way. Inutile de ressaisir vos clients un par un : l'app les prend là où ils sont déjà (contacts du téléphone, fichier Excel, export de votre CRM, photo d'une liste) et les place sur la carte à partir de leur adresse.
>
> Le guide, pas à pas : https://www.easyway-planner.com/premiers-clients?lang=fr
>
> Si ça bloque, répondez à cet e-mail : je vous aide.
>
> Harold

### Bienvenue, rappel, puis annulation

Cas du bilan : 2, 5, 45. S’inscrit et démarre un essai ; reçoit la bienvenue puis le rappel ; annule le lendemain du rappel. J0 : mardi 1 décembre 2026. Envoi simulé : chaque action part dès qu’elle est prête, à la passe qui la prépare.

Résultat : Bienvenue, envoyé ; Rappel de fin d’essai, envoyé ; Essai annulé, envoyé.

- J0 9 h : inscription avec une adresse (langue de l’app : fr)
- J0 9 h : Bienvenue préparé
- J0 9 h : Bienvenue envoyé
- J0 10 h : essai démarré (App Store, 7 jours)
- J5 9 h : Rappel de fin d’essai préparé
- J5 9 h : Rappel de fin d’essai envoyé
- J6 11 h : annule son essai
- J6 12 h : Essai annulé préparé
- J6 12 h : Essai annulé envoyé

#### Bienvenue : envoyé

Langue de la personne : français, d'après l'app.

> **Objet :** Mettez vos clients sur la carte
>
> Bonjour,
>
> Je suis le développeur d'Easy Way. Inutile de ressaisir vos clients un par un : l'app les prend là où ils sont déjà (contacts du téléphone, fichier Excel, export de votre CRM, photo d'une liste) et les place sur la carte à partir de leur adresse.
>
> Le guide, pas à pas : https://www.easyway-planner.com/premiers-clients?lang=fr
>
> Si ça bloque, répondez à cet e-mail : je vous aide.
>
> Harold

#### Rappel de fin d’essai : envoyé

Langue de la personne : français, d'après l'app.

> **Objet :** Votre essai Easy Way se termine mardi
>
> Bonjour,
>
> J'espère qu'Easy Way vous plaît. Votre essai se termine mardi, et l'abonnement démarre ce jour-là.
>
> Si quelque chose ne va pas, un court message suffit.
>
> Harold

#### Essai annulé : envoyé

Langue de la personne : français, d'après l'app.

> **Objet :** Easy Way
>
> Bonjour,
>
> Je suis Harold, le créateur d'Easy Way. Vous avez arrêté l'essai, pas de souci 🙂
>
> Si quelque chose vous a manqué ou gêné, dites-le-moi, même en deux mots : ça m'aide vraiment.
>
> Bonne journée,
> Harold

### Personne au Mexique, fin d’essai un vendredi soir

Cas du bilan : 5, 41. App en espagnol, au Mexique ; l’essai finit vendredi à 23 h 30 UTC, déjà samedi 0 h 30 à Paris, encore vendredi au Mexique. J0 : vendredi 4 décembre 2026. Envoi simulé : chaque action part dès qu’elle est prête, à la passe qui la prépare.

Résultat : Rappel de fin d’essai, envoyé.

- J-20 10 h : inscription avec une adresse (langue de l’app : es)
- J1 0 h 30 : essai démarré (App Store, 7 jours)
- J6 9 h : Rappel de fin d’essai préparé
- J6 9 h : Rappel de fin d’essai envoyé
- J8 0 h 30 : fin de l’essai : premier paiement

#### Rappel de fin d’essai : envoyé

Langue de la personne : espagnol, d'après l'app.

> **Objet :** Votre essai Easy Way se termine vendredi
>
> Bonjour,
>
> J'espère qu'Easy Way vous plaît. Votre essai se termine vendredi, et l'abonnement démarre ce jour-là.
>
> Si quelque chose ne va pas, un court message suffit.
>
> Harold

### Bug corrigé pour une personne en allemand

Cas du bilan : 33, 41, 46. App en allemand ; signale un bug, le fondateur le note corrigé en 7.6.9, la version sort sur l’App Store. J0 : mardi 1 décembre 2026. Envoi simulé : chaque action part dès qu’elle est prête, à la passe qui la prépare.

Résultat : Bug corrigé, expiré (retenu avant : à vérifier : le titre public est en français : le traduire dans le texte).

- J-20 10 h : inscription avec une adresse (langue de l’app : de)
- J0 11 h : signale un bug (« Die Karte bleibt leer »)
- J1 11 h : le fondateur note le bug corrigé en 7.6.9 (« la carte restait vide après un import »)
- J2 8 h : la version 7.6.9 est en vente sur App Store
- J2 9 h : Bug corrigé préparé ; à vérifier : le titre public est en français : le traduire dans le texte
- J2 9 h : Bug corrigé retenu : à vérifier : le titre public est en français : le traduire dans le texte
- J33 9 h : Bug corrigé expiré

#### Bug corrigé : expiré (retenu avant : à vérifier : le titre public est en français : le traduire dans le texte)

Langue de la personne : allemand, d'après l'app. À vérifier : le titre public est en français : le traduire dans le texte.

> **Objet :** Le problème que vous avez signalé est corrigé
>
> Bonjour,
>
> Vous m'avez signalé un problème dans Easy Way : la carte restait vide après un import.
>
> C'est corrigé dans la version 7.6.9, disponible sur l’App Store : il suffit de mettre l'app à jour. Merci de me l'avoir signalé. S'il revient, répondez-moi.
>
> Harold

### Résiliation en italien

Cas du bilan : 23, 41. App en italien ; payant qui arrête ; pas de dossier lisible. J0 : mardi 1 décembre 2026. Envoi simulé : chaque action part dès qu’elle est prête, à la passe qui la prépare.

Résultat : Résiliation, envoyé.

- J-60 11 h : inscription avec une adresse (langue de l’app : it)
- J-20 10 h : achète l’offre mensuelle
- J0 11 h : arrête son abonnement
- J2 9 h : Résiliation, modèle préparé
- J2 9 h : Résiliation, modèle envoyé

#### Résiliation, modèle : envoyé

Langue de la personne : italien, d'après l'app.

> **Objet :** Votre abonnement Easy Way
>
> Bonjour,
>
> Vous avez arrêté votre abonnement à Easy Way. Qu'est-ce qui vous a fait arrêter ?
>
> Harold

### Langue inconnue, pays Brésil

Cas du bilan : 12, 42. L’app n’a pas envoyé de langue ; la base Mixpanel le voit au Brésil ; annule son essai le 3e jour. J0 : mardi 1 décembre 2026. Envoi simulé : chaque action part dès qu’elle est prête, à la passe qui la prépare.

Résultat : Essai annulé, envoyé.

- J-20 10 h : inscription avec une adresse (langue de l’app : aucune)
- J0 10 h : essai démarré (App Store, 7 jours)
- J3 15 h : annule son essai
- J3 16 h : Essai annulé préparé
- J3 16 h : Essai annulé envoyé

#### Essai annulé : envoyé

Langue de la personne : portugais, d'après le pays (BR).

> **Objet :** Easy Way
>
> Bonjour,
>
> Je suis Harold, le créateur d'Easy Way. Vous avez arrêté l'essai, pas de souci 🙂
>
> Si quelque chose vous a manqué ou gêné, dites-le-moi, même en deux mots : ça m'aide vraiment.
>
> Bonne journée,
> Harold

### Langue inconnue, pays Belgique

Cas du bilan : 43. L’app n’a pas envoyé de langue ; la base Mixpanel le voit en Belgique ; essai App Store. J0 : mardi 1 décembre 2026. Envoi simulé : chaque action part dès qu’elle est prête, à la passe qui la prépare.

Résultat : Rappel de fin d’essai, envoyé.

- J-20 10 h : inscription avec une adresse (langue de l’app : aucune)
- J0 10 h : essai démarré (App Store, 7 jours)
- J5 9 h : Rappel de fin d’essai préparé
- J5 9 h : Rappel de fin d’essai envoyé
- J7 10 h : fin de l’essai : premier paiement

#### Rappel de fin d’essai : envoyé

Langue de la personne : anglais en attendant : pays à plusieurs langues (BE), à choisir.

> **Objet :** Votre essai Easy Way se termine mardi
>
> Bonjour,
>
> J'espère qu'Easy Way vous plaît. Votre essai se termine mardi, et l'abonnement démarre ce jour-là.
>
> Si quelque chose ne va pas, un court message suffit.
>
> Harold

### Ni langue ni pays, store inconnu

Cas du bilan : 7, 44. Ni langue de l’app ni pays connus ; le store de l’essai n’est pas donné. J0 : mardi 1 décembre 2026. Envoi simulé : chaque action part dès qu’elle est prête, à la passe qui la prépare.

Résultat : Rappel de fin d’essai, envoyé.

- J-20 10 h : inscription avec une adresse (langue de l’app : aucune)
- J0 10 h : essai démarré (store inconnu, 7 jours)
- J5 9 h : Rappel de fin d’essai préparé
- J5 9 h : Rappel de fin d’essai envoyé
- J7 10 h : fin de l’essai : premier paiement

#### Rappel de fin d’essai : envoyé

Langue de la personne : anglais, par défaut (ni langue ni pays connus).

> **Objet :** Votre essai Easy Way se termine mardi
>
> Bonjour,
>
> J'espère qu'Easy Way vous plaît. Votre essai se termine mardi, et l'abonnement démarre ce jour-là.
>
> Si quelque chose ne va pas, un court message suffit.
>
> Harold

### Onboarding abandonné

Cas du bilan : 2, 4. S’inscrit et laisse l’onboarding en plan ; ni essai ni abonnement. J0 : mardi 1 décembre 2026. Envoi simulé : chaque action part dès qu’elle est prête, à la passe qui la prépare.

Résultat : Bienvenue, envoyé ; Onboarding abandonné, envoyé (retenu avant : trop tôt).

- J0 9 h : inscription avec une adresse (langue de l’app : fr, onboarding pas fini)
- J0 9 h : Bienvenue préparé
- J0 9 h : Bienvenue envoyé
- J1 9 h : Onboarding abandonné préparé
- J1 9 h : Onboarding abandonné retenu : trop tôt
- J3 9 h : Onboarding abandonné envoyé

#### Bienvenue : envoyé

Langue de la personne : français, d'après l'app.

> **Objet :** Mettez vos clients sur la carte
>
> Bonjour,
>
> Je suis le développeur d'Easy Way. Inutile de ressaisir vos clients un par un : l'app les prend là où ils sont déjà (contacts du téléphone, fichier Excel, export de votre CRM, photo d'une liste) et les place sur la carte à partir de leur adresse.
>
> Le guide, pas à pas : https://www.easyway-planner.com/premiers-clients?lang=fr
>
> Si ça bloque, répondez à cet e-mail : je vous aide.
>
> Harold

#### Onboarding abandonné : envoyé (retenu avant : trop tôt)

Langue de la personne : français, d'après l'app.

> **Objet :** Easy Way : quelque chose vous a bloqué ?
>
> Bonjour,
>
> Vous avez commencé à configurer Easy Way sans aller jusqu'au bout. Qu'est-ce qui vous a arrêté ? Je vous aide à finir.
>
> Harold

### Ancien utilisateur qui recrée un compte

Cas du bilan : 2, 4. Utilise Easy Way depuis juillet 2025 ; recrée un compte (nouvel identifiant, nouvelle fiche) sans repasser l’onboarding ; ni essai ni abonnement sur ce compte. J0 : mardi 1 décembre 2026. Envoi simulé : chaque action part dès qu’elle est prête, à la passe qui la prépare.

Résultat : Bienvenue, rien de préparé ; Onboarding abandonné, rien de préparé.

- J0 9 h : inscription avec une adresse (langue de l’app : fr, onboarding pas fini)

### Bug corrigé

Cas du bilan : 33, 35. Signale un bug ; le fondateur le note corrigé en 7.6.9 ; la version sort. J0 : mardi 1 décembre 2026. Envoi simulé : chaque action part dès qu’elle est prête, à la passe qui la prépare.

Résultat : Bug corrigé, envoyé.

- J-30 10 h : inscription avec une adresse (langue de l’app : fr)
- J0 11 h : signale un bug (« La carte reste vide après un import »)
- J1 11 h : le fondateur note le bug corrigé en 7.6.9 (« la carte restait vide après un import »)
- J3 8 h : la version 7.6.9 est en vente sur App Store
- J3 9 h : Bug corrigé préparé
- J3 9 h : Bug corrigé envoyé
- J12 10 h : rouvre l’app

#### Bug corrigé : envoyé

Langue de la personne : français, d'après l'app.

> **Objet :** Le problème que vous avez signalé est corrigé
>
> Bonjour,
>
> Vous m'avez signalé un problème dans Easy Way : la carte restait vide après un import.
>
> C'est corrigé dans la version 7.6.9, disponible sur l’App Store : il suffit de mettre l'app à jour. Merci de me l'avoir signalé. S'il revient, répondez-moi.
>
> Harold

### Bug signalé sans être inscrit

Cas du bilan : 34. Signale un bug avec une adresse de contact, sans être inscrit ; le bug est corrigé. J0 : mardi 1 décembre 2026. Envoi simulé : chaque action part dès qu’elle est prête, à la passe qui la prépare.

Résultat : Bug corrigé, rien de préparé.

- J0 11 h : signale un bug (« Les adresses ne se placent pas »)
- J1 11 h : le fondateur note le bug corrigé en 7.6.9 (« certaines adresses ne se plaçaient pas »)
- J3 8 h : la version 7.6.9 est en vente sur App Store

### Essai annulé sans adresse donnée

Cas du bilan : 1. N’a jamais donné d’adresse ; démarre un essai et l’annule le lendemain. J0 : mardi 1 décembre 2026. Envoi simulé : chaque action part dès qu’elle est prête, à la passe qui la prépare.

Résultat : Essai annulé, rien de préparé.

- J0 10 h : essai démarré (App Store, 7 jours)
- J1 10 h : annule son essai
- J2 9 h : annulation d’un essai d’une personne sans adresse : le fondateur est prévenu sur son téléphone, sans nom ni adresse

### Bienvenue d’un livreur

Cas du bilan : 2. S’inscrit et dit à l’onboarding qu’il est livreur (EW-91). J0 : mardi 1 décembre 2026. Envoi simulé : chaque action part dès qu’elle est prête, à la passe qui la prépare.

Résultat : Bienvenue, envoyé.

- J0 9 h : inscription avec une adresse (langue de l’app : fr)
- J0 9 h : Bienvenue préparé
- J0 9 h : Bienvenue envoyé

#### Bienvenue : envoyé

Langue de la personne : français, d'après l'app.

> **Objet :** Mettez vos adresses du jour sur la carte
>
> Bonjour,
>
> Je suis le développeur d'Easy Way. Inutile de retaper vos adresses une par une : collez votre liste, ou prenez votre feuille de route en photo, et l'app les place sur la carte.
>
> Le guide, pas à pas : https://www.easyway-planner.com/premiers-clients?lang=fr
>
> Si ça bloque, répondez à cet e-mail : je vous aide.
>
> Harold

### Ancien abonné qui recrée un compte, inconnu de Mixpanel

Cas du bilan : 2, 4. Abonné en janvier 2025 sous le même identifiant RevenueCat ; recrée un compte sans repasser l’onboarding ; pas relié à Mixpanel. J0 : mardi 1 décembre 2026. Envoi simulé : chaque action part dès qu’elle est prête, à la passe qui la prépare.

Résultat : Bienvenue, rien de préparé ; Onboarding abandonné, rien de préparé.

- J-700 11 h : achète l’offre mensuelle
- J0 9 h : inscription avec une adresse (langue de l’app : fr, onboarding pas fini)

### Bienvenue encore en attente quand l’essai est annulé

Cas du bilan : 2, 12. S’inscrit et démarre un essai ; la bienvenue est en essai ; annule le lendemain : l’e-mail d’essai annulé part. J0 : mardi 1 décembre 2026. Envoi simulé : chaque action part dès qu’elle est prête, à la passe qui la prépare.

**À relire :** BUG-EW-18 : la bienvenue sort d’« Aujourd’hui » à la passe qui suit l’annulation (raison « parti »), au lieu de partir après l’e-mail d’essai annulé.

Résultat : Bienvenue, expiré (retenu avant : en essai : ne part pas aux utilisateurs) ; Essai annulé, envoyé.

- J0 9 h : inscription avec une adresse (langue de l’app : fr)
- J0 9 h : Bienvenue préparé
- J0 9 h : Bienvenue retenu : en essai : ne part pas aux utilisateurs
- J0 10 h : essai démarré (App Store, 7 jours)
- J1 11 h : annule son essai
- J1 12 h : Bienvenue expiré
- J1 12 h : Essai annulé préparé
- J1 12 h : Essai annulé envoyé

#### Bienvenue : expiré (retenu avant : en essai : ne part pas aux utilisateurs)

Langue de la personne : français, d'après l'app.

> **Objet :** Mettez vos clients sur la carte
>
> Bonjour,
>
> Je suis le développeur d'Easy Way. Inutile de ressaisir vos clients un par un : l'app les prend là où ils sont déjà (contacts du téléphone, fichier Excel, export de votre CRM, photo d'une liste) et les place sur la carte à partir de leur adresse.
>
> Le guide, pas à pas : https://www.easyway-planner.com/premiers-clients?lang=fr
>
> Si ça bloque, répondez à cet e-mail : je vous aide.
>
> Harold

#### Essai annulé : envoyé

Langue de la personne : français, d'après l'app.

> **Objet :** Easy Way
>
> Bonjour,
>
> Je suis Harold, le créateur d'Easy Way. Vous avez arrêté l'essai, pas de souci 🙂
>
> Si quelque chose vous a manqué ou gêné, dites-le-moi, même en deux mots : ça m'aide vraiment.
>
> Bonne journée,
> Harold

### Bienvenue préparée avant que le relevé de nuit relie l’historique

Cas du bilan : 2. S’inscrit le matin ; la bienvenue est en essai ; la nuit suivante, le relevé Mixpanel le relie à un usage de 2025. J0 : mardi 1 décembre 2026. Envoi simulé : chaque action part dès qu’elle est prête, à la passe qui la prépare.

**À relire :** 09/12 : préparée avant le lien, elle sort d’« Aujourd’hui » dès la passe qui suit le relevé (raison « ancien utilisateur »).

Résultat : Bienvenue, expiré (retenu avant : en essai : ne part pas aux utilisateurs).

- J0 9 h : inscription avec une adresse (langue de l’app : fr)
- J0 9 h : Bienvenue préparé
- J0 9 h : Bienvenue retenu : en essai : ne part pas aux utilisateurs
- J1 9 h : Bienvenue expiré

#### Bienvenue : expiré (retenu avant : en essai : ne part pas aux utilisateurs)

Langue de la personne : français, d'après l'app.

> **Objet :** Mettez vos clients sur la carte
>
> Bonjour,
>
> Je suis le développeur d'Easy Way. Inutile de ressaisir vos clients un par un : l'app les prend là où ils sont déjà (contacts du téléphone, fichier Excel, export de votre CRM, photo d'une liste) et les place sur la carte à partir de leur adresse.
>
> Le guide, pas à pas : https://www.easyway-planner.com/premiers-clients?lang=fr
>
> Si ça bloque, répondez à cet e-mail : je vous aide.
>
> Harold

### Bienvenue « en essai » (le réglage par défaut)

Cas du bilan : 47. S’inscrit ; la bienvenue est en essai, comme le veut le réglage par défaut. J0 : mardi 1 décembre 2026. Envoi simulé : chaque action part dès qu’elle est prête, à la passe qui la prépare.

Résultat : Bienvenue, expiré (retenu avant : en essai : ne part pas aux utilisateurs).

- J0 9 h : inscription avec une adresse (langue de l’app : fr)
- J0 9 h : Bienvenue préparé
- J0 9 h : Bienvenue retenu : en essai : ne part pas aux utilisateurs
- J4 9 h : Bienvenue expiré

#### Bienvenue : expiré (retenu avant : en essai : ne part pas aux utilisateurs)

Langue de la personne : français, d'après l'app.

> **Objet :** Mettez vos clients sur la carte
>
> Bonjour,
>
> Je suis le développeur d'Easy Way. Inutile de ressaisir vos clients un par un : l'app les prend là où ils sont déjà (contacts du téléphone, fichier Excel, export de votre CRM, photo d'une liste) et les place sur la carte à partir de leur adresse.
>
> Le guide, pas à pas : https://www.easyway-planner.com/premiers-clients?lang=fr
>
> Si ça bloque, répondez à cet e-mail : je vous aide.
>
> Harold

### Nouveau sans aucun client à J2

Cas du bilan : 2. S’inscrit, sans essai, et n’ajoute aucun client ; groupe e-mail. J0 : mardi 1 décembre 2026. Envoi simulé : chaque action part dès qu’elle est prête, à la passe qui la prépare.

**À relire :** La bienvenue partie le matin de l’inscription retient l’e-mail des premiers clients 72 h : il part à J3.

Résultat : Bienvenue, envoyé ; Premiers clients (J2), envoyé (retenu avant : trop tôt).

- J0 9 h : inscription avec une adresse (langue de l’app : fr)
- J0 9 h : Bienvenue préparé
- J0 9 h : Bienvenue envoyé
- J2 9 h : Premiers clients (J2) préparé
- J2 9 h : Premiers clients (J2) retenu : trop tôt
- J3 9 h : Premiers clients (J2) envoyé

#### Bienvenue : envoyé

Langue de la personne : français, d'après l'app.

> **Objet :** Mettez vos clients sur la carte
>
> Bonjour,
>
> Je suis le développeur d'Easy Way. Inutile de ressaisir vos clients un par un : l'app les prend là où ils sont déjà (contacts du téléphone, fichier Excel, export de votre CRM, photo d'une liste) et les place sur la carte à partir de leur adresse.
>
> Le guide, pas à pas : https://www.easyway-planner.com/premiers-clients?lang=fr
>
> Si ça bloque, répondez à cet e-mail : je vous aide.
>
> Harold

#### Premiers clients (J2) : envoyé (retenu avant : trop tôt)

Langue de la personne : français, d'après l'app.

> **Objet :** Quelques adresses suffisent pour démarrer
>
> Bonjour,
>
> Pour démarrer avec Easy Way, pas besoin de tout importer : les adresses de votre prochaine tournée suffisent, même tapées à la main. Le reste viendra plus tard.
>
> Si quelque chose coince, répondez-moi : je vous aide 🙂
>
> Harold

### Nouveau qui ajoute un client le lendemain

Cas du bilan : 2. S’inscrit, sans essai, et importe ses clients le lendemain ; groupe e-mail. J0 : mardi 1 décembre 2026. Envoi simulé : chaque action part dès qu’elle est prête, à la passe qui la prépare.

Résultat : Bienvenue, envoyé ; Premiers clients (J2), rien de préparé.

- J0 9 h : inscription avec une adresse (langue de l’app : fr)
- J0 9 h : Bienvenue préparé
- J0 9 h : Bienvenue envoyé
- J1 11 h : ajoute un premier client (import ou saisie)

#### Bienvenue : envoyé

Langue de la personne : français, d'après l'app.

> **Objet :** Mettez vos clients sur la carte
>
> Bonjour,
>
> Je suis le développeur d'Easy Way. Inutile de ressaisir vos clients un par un : l'app les prend là où ils sont déjà (contacts du téléphone, fichier Excel, export de votre CRM, photo d'une liste) et les place sur la carte à partir de leur adresse.
>
> Le guide, pas à pas : https://www.easyway-planner.com/premiers-clients?lang=fr
>
> Si ça bloque, répondez à cet e-mail : je vous aide.
>
> Harold

### Nouveau qui ajoute un client après la préparation

Cas du bilan : 2. S’inscrit, sans essai ; l’e-mail est préparé à J2, retenu par les 72 h, et la personne ajoute un client à J2 midi ; groupe e-mail. J0 : mardi 1 décembre 2026. Envoi simulé : chaque action part dès qu’elle est prête, à la passe qui la prépare.

Résultat : Bienvenue, envoyé ; Premiers clients (J2), expiré (retenu avant : trop tôt).

- J0 9 h : inscription avec une adresse (langue de l’app : fr)
- J0 9 h : Bienvenue préparé
- J0 9 h : Bienvenue envoyé
- J2 9 h : Premiers clients (J2) préparé
- J2 9 h : Premiers clients (J2) retenu : trop tôt
- J2 13 h : ajoute un premier client (import ou saisie)
- J2 14 h : Premiers clients (J2) expiré

#### Bienvenue : envoyé

Langue de la personne : français, d'après l'app.

> **Objet :** Mettez vos clients sur la carte
>
> Bonjour,
>
> Je suis le développeur d'Easy Way. Inutile de ressaisir vos clients un par un : l'app les prend là où ils sont déjà (contacts du téléphone, fichier Excel, export de votre CRM, photo d'une liste) et les place sur la carte à partir de leur adresse.
>
> Le guide, pas à pas : https://www.easyway-planner.com/premiers-clients?lang=fr
>
> Si ça bloque, répondez à cet e-mail : je vous aide.
>
> Harold

#### Premiers clients (J2) : expiré (retenu avant : trop tôt)

Langue de la personne : français, d'après l'app.

> **Objet :** Quelques adresses suffisent pour démarrer
>
> Bonjour,
>
> Pour démarrer avec Easy Way, pas besoin de tout importer : les adresses de votre prochaine tournée suffisent, même tapées à la main. Le reste viendra plus tard.
>
> Si quelque chose coince, répondez-moi : je vous aide 🙂
>
> Harold

### Nouveau en essai de 7 jours, sans aucun client

Cas du bilan : 2, 5. S’inscrit et démarre un essai App Store de 7 jours le même matin ; n’ajoute aucun client ; groupe e-mail. J0 : mardi 1 décembre 2026. Envoi simulé : chaque action part dès qu’elle est prête, à la passe qui la prépare.

Résultat : Bienvenue, envoyé ; Rappel de fin d’essai, envoyé ; Premiers clients (J2), rien de préparé.

- J0 9 h : inscription avec une adresse (langue de l’app : fr)
- J0 9 h : Bienvenue préparé
- J0 9 h : Bienvenue envoyé
- J0 10 h : essai démarré (App Store, 7 jours)
- J5 9 h : Rappel de fin d’essai préparé
- J5 9 h : Rappel de fin d’essai envoyé
- J7 10 h : fin de l’essai : premier paiement

#### Bienvenue : envoyé

Langue de la personne : français, d'après l'app.

> **Objet :** Mettez vos clients sur la carte
>
> Bonjour,
>
> Je suis le développeur d'Easy Way. Inutile de ressaisir vos clients un par un : l'app les prend là où ils sont déjà (contacts du téléphone, fichier Excel, export de votre CRM, photo d'une liste) et les place sur la carte à partir de leur adresse.
>
> Le guide, pas à pas : https://www.easyway-planner.com/premiers-clients?lang=fr
>
> Si ça bloque, répondez à cet e-mail : je vous aide.
>
> Harold

#### Rappel de fin d’essai : envoyé

Langue de la personne : français, d'après l'app.

> **Objet :** Votre essai Easy Way se termine mardi
>
> Bonjour,
>
> J'espère qu'Easy Way vous plaît. Votre essai se termine mardi, et l'abonnement démarre ce jour-là.
>
> Si quelque chose ne va pas, un court message suffit.
>
> Harold

### Nouveau du groupe sans e-mail

Cas du bilan : 2. S’inscrit après le début de la mesure, sans essai, sans client ; le tirage le prive de l’e-mail des premiers clients, jamais de la bienvenue (EW-156). J0 : mardi 1 décembre 2026. Envoi simulé : chaque action part dès qu’elle est prête, à la passe qui la prépare.

Résultat : Bienvenue, envoyé ; Premiers clients (J2), rien de préparé.

- J0 9 h : inscription avec une adresse (langue de l’app : fr)
- J0 9 h : Bienvenue préparé
- J0 9 h : Bienvenue envoyé

#### Bienvenue : envoyé

Langue de la personne : français, d'après l'app.

> **Objet :** Mettez vos clients sur la carte
>
> Bonjour,
>
> Je suis le développeur d'Easy Way. Inutile de ressaisir vos clients un par un : l'app les prend là où ils sont déjà (contacts du téléphone, fichier Excel, export de votre CRM, photo d'une liste) et les place sur la carte à partir de leur adresse.
>
> Le guide, pas à pas : https://www.easyway-planner.com/premiers-clients?lang=fr
>
> Si ça bloque, répondez à cet e-mail : je vous aide.
>
> Harold

### Essai annulé : trop cher, livreur sur iPhone

Cas du bilan : 13. Répond « trop cher » au questionnaire puis annule son essai le 3e jour ; livreur, App Store. J0 : mardi 1 décembre 2026. Envoi simulé : chaque action part dès qu’elle est prête, à la passe qui la prépare.

Résultat : Essai annulé, envoyé.

- J-20 10 h : inscription avec une adresse (langue de l’app : fr)
- J0 10 h : essai démarré (App Store, 7 jours)
- J3 15 h : répond au questionnaire de l’app : trop cher
- J3 15 h 05 : annule son essai
- J3 16 h : Essai annulé préparé
- J3 16 h : Essai annulé envoyé

#### Essai annulé : envoyé

Langue de la personne : français, d'après l'app.

> **Objet :** Easy Way
>
> Bonjour,
>
> Vous avez annulé votre essai d'Easy Way, et vous avez dit pourquoi dans l'app, merci.
>
> Notre app Boxy, faite pour les livreurs, fait les mêmes tournées pour 7,99 € par mois :
> https://apps.apple.com/app/id6756269385
>
> Harold

### Essai annulé : trop cher, pas livreur

Cas du bilan : 13. Répond « trop cher » au questionnaire puis annule son essai le 3e jour ; commercial, App Store. J0 : mardi 1 décembre 2026. Envoi simulé : chaque action part dès qu’elle est prête, à la passe qui la prépare.

Résultat : Essai annulé, envoyé.

- J-20 10 h : inscription avec une adresse (langue de l’app : fr)
- J0 10 h : essai démarré (App Store, 7 jours)
- J3 15 h : répond au questionnaire de l’app : trop cher
- J3 15 h 05 : annule son essai
- J3 16 h : Essai annulé préparé
- J3 16 h : Essai annulé envoyé

#### Essai annulé : envoyé

Langue de la personne : français, d'après l'app.

> **Objet :** Easy Way
>
> Bonjour,
>
> Vous avez annulé votre essai d'Easy Way, et vous avez dit pourquoi dans l'app, merci.
>
> La version gratuite reste à vous, jusqu'à 16 arrêts par tournée.
>
> Harold

### Essai annulé : trop cher, livreur sur Android

Cas du bilan : 13. Répond « trop cher » au questionnaire puis annule son essai le 3e jour ; livreur, Google Play. J0 : mardi 1 décembre 2026. Envoi simulé : chaque action part dès qu’elle est prête, à la passe qui la prépare.

Résultat : Essai annulé, envoyé.

- J-20 10 h : inscription avec une adresse (langue de l’app : fr)
- J0 10 h : essai démarré (Google Play, 7 jours)
- J3 15 h : répond au questionnaire de l’app : trop cher
- J3 15 h 05 : annule son essai
- J3 16 h : Essai annulé préparé
- J3 16 h : Essai annulé envoyé

#### Essai annulé : envoyé

Langue de la personne : français, d'après l'app.

> **Objet :** Easy Way
>
> Bonjour,
>
> Vous avez annulé votre essai d'Easy Way, et vous avez dit pourquoi dans l'app, merci.
>
> La version gratuite reste à vous, jusqu'à 16 arrêts par tournée.
>
> Harold

### Essai annulé : fonctions payantes inutiles

Cas du bilan : 13. Répond « les fonctions payantes ne lui servent pas » au questionnaire puis annule son essai le 3e jour ; commercial, App Store. J0 : mardi 1 décembre 2026. Envoi simulé : chaque action part dès qu’elle est prête, à la passe qui la prépare.

Résultat : Essai annulé, envoyé.

- J-20 10 h : inscription avec une adresse (langue de l’app : fr)
- J0 10 h : essai démarré (App Store, 7 jours)
- J3 15 h : répond au questionnaire de l’app : les fonctions payantes ne lui servent pas
- J3 15 h 05 : annule son essai
- J3 16 h : Essai annulé préparé
- J3 16 h : Essai annulé envoyé

#### Essai annulé : envoyé

Langue de la personne : français, d'après l'app.

> **Objet :** Easy Way
>
> Bonjour,
>
> Vous avez annulé votre essai d'Easy Way, et vous avez dit pourquoi dans l'app, merci.
>
> La version gratuite reste à vous, jusqu'à 16 arrêts par tournée.
>
> Harold

### Essai annulé : plus besoin

Cas du bilan : 13. Répond « plus besoin de l'app » au questionnaire puis annule son essai le 3e jour ; commercial, App Store. J0 : mardi 1 décembre 2026. Envoi simulé : chaque action part dès qu’elle est prête, à la passe qui la prépare.

Résultat : Essai annulé, envoyé.

- J-20 10 h : inscription avec une adresse (langue de l’app : fr)
- J0 10 h : essai démarré (App Store, 7 jours)
- J3 15 h : répond au questionnaire de l’app : plus besoin de l'app
- J3 15 h 05 : annule son essai
- J3 16 h : Essai annulé préparé
- J3 16 h : Essai annulé envoyé

#### Essai annulé : envoyé

Langue de la personne : français, d'après l'app.

> **Objet :** Easy Way
>
> Bonjour,
>
> Vous avez annulé votre essai d'Easy Way, et vous avez dit pourquoi dans l'app, merci.
>
> C'est votre activité qui a changé, ou l'app qui ne collait pas à vos tournées ?
>
> Harold

### Essai annulé : il manque des fonctions

Cas du bilan : 13. Répond « il manque des fonctions » au questionnaire puis annule son essai le 3e jour ; commercial, App Store. J0 : mardi 1 décembre 2026. Envoi simulé : chaque action part dès qu’elle est prête, à la passe qui la prépare.

Résultat : Essai annulé, envoyé.

- J-20 10 h : inscription avec une adresse (langue de l’app : fr)
- J0 10 h : essai démarré (App Store, 7 jours)
- J3 15 h : répond au questionnaire de l’app : il manque des fonctions
- J3 15 h 05 : annule son essai
- J3 16 h : Essai annulé préparé
- J3 16 h : Essai annulé envoyé

#### Essai annulé : envoyé

Langue de la personne : français, d'après l'app.

> **Objet :** Easy Way
>
> Bonjour,
>
> Vous avez annulé votre essai d'Easy Way, et vous avez dit pourquoi dans l'app, merci.
>
> Quelle fonction vous a le plus manqué ?
>
> Harold

### Essai annulé : trop de bugs

Cas du bilan : 13. Répond « trop de bugs » au questionnaire puis annule son essai le 3e jour ; commercial, App Store. J0 : mardi 1 décembre 2026. Envoi simulé : chaque action part dès qu’elle est prête, à la passe qui la prépare.

Résultat : Essai annulé, envoyé.

- J-20 10 h : inscription avec une adresse (langue de l’app : fr)
- J0 10 h : essai démarré (App Store, 7 jours)
- J3 15 h : répond au questionnaire de l’app : trop de bugs
- J3 15 h 05 : annule son essai
- J3 16 h : Essai annulé préparé
- J3 16 h : Essai annulé envoyé

#### Essai annulé : envoyé

Langue de la personne : français, d'après l'app.

> **Objet :** Easy Way
>
> Bonjour,
>
> Vous avez annulé votre essai d'Easy Way, et vous avez dit pourquoi dans l'app, merci.
>
> Quel problème avez-vous rencontré ? Je le corrige et je vous préviens quand c'est fait.
>
> Harold

### Essai annulé : trop lente

Cas du bilan : 13. Répond « trop lente » au questionnaire puis annule son essai le 3e jour ; commercial, App Store. J0 : mardi 1 décembre 2026. Envoi simulé : chaque action part dès qu’elle est prête, à la passe qui la prépare.

Résultat : Essai annulé, envoyé.

- J-20 10 h : inscription avec une adresse (langue de l’app : fr)
- J0 10 h : essai démarré (App Store, 7 jours)
- J3 15 h : répond au questionnaire de l’app : trop lente
- J3 15 h 05 : annule son essai
- J3 16 h : Essai annulé préparé
- J3 16 h : Essai annulé envoyé

#### Essai annulé : envoyé

Langue de la personne : français, d'après l'app.

> **Objet :** Easy Way
>
> Bonjour,
>
> Vous avez annulé votre essai d'Easy Way, et vous avez dit pourquoi dans l'app, merci.
>
> À quel moment l'app était-elle lente ? Je regarde moi-même.
>
> Harold

### Essai annulé : difficile à utiliser

Cas du bilan : 13. Répond « difficile à utiliser » au questionnaire puis annule son essai le 3e jour ; commercial, App Store. J0 : mardi 1 décembre 2026. Envoi simulé : chaque action part dès qu’elle est prête, à la passe qui la prépare.

Résultat : Essai annulé, envoyé.

- J-20 10 h : inscription avec une adresse (langue de l’app : fr)
- J0 10 h : essai démarré (App Store, 7 jours)
- J3 15 h : répond au questionnaire de l’app : difficile à utiliser
- J3 15 h 05 : annule son essai
- J3 16 h : Essai annulé préparé
- J3 16 h : Essai annulé envoyé

#### Essai annulé : envoyé

Langue de la personne : français, d'après l'app.

> **Objet :** Easy Way
>
> Bonjour,
>
> Vous avez annulé votre essai d'Easy Way, et vous avez dit pourquoi dans l'app, merci.
>
> À quel moment l'app vous a-t-elle paru compliquée ?
>
> Harold

### Essai annulé : autre raison

Cas du bilan : 13. Répond « autre raison » au questionnaire puis annule son essai le 3e jour ; commercial, App Store. J0 : mardi 1 décembre 2026. Envoi simulé : chaque action part dès qu’elle est prête, à la passe qui la prépare.

Résultat : Essai annulé, envoyé.

- J-20 10 h : inscription avec une adresse (langue de l’app : fr)
- J0 10 h : essai démarré (App Store, 7 jours)
- J3 15 h : répond au questionnaire de l’app : autre raison
- J3 15 h 05 : annule son essai
- J3 16 h : Essai annulé préparé
- J3 16 h : Essai annulé envoyé

#### Essai annulé : envoyé

Langue de la personne : français, d'après l'app.

> **Objet :** Easy Way
>
> Bonjour,
>
> Je suis Harold, le créateur d'Easy Way. Vous avez arrêté l'essai, pas de souci 🙂
>
> Si quelque chose vous a manqué ou gêné, dites-le-moi, même en deux mots : ça m'aide vraiment.
>
> Bonne journée,
> Harold
