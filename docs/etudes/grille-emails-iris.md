# La grille d'un e-mail d'Iris (18 points, oui ou non)

Pour noter un e-mail qu'Iris CRM prépare pour un utilisateur d'Easy Way. Elle tient seule : un relecteur l'applique sans lire les notes d'un autre. Écrite le 2026-12-07 pour la notation EW-89 ; le second relecteur (EW-90) et le fondateur (3 e-mails de calibrage) l'appliquent telle quelle. H3 et H4 réécrits le 2026-12-09 (INT-EW-127), parce que les deux relecteurs s'y opposaient sur 4 groupes chacun ; la version 1 reste dans `grille-emails-iris-v1-2026-12-07.md`.

## Comment noter

- Chaque point se répond **oui**, **non** ou **pas vérifiable**. Jamais deviné : si la preuve manque (donnée absente, choix laissé au fondateur au moment d'envoyer), c'est « pas vérifiable ».
- Chaque réponse porte sa **preuve** : la phrase du texte, ou le fichier et la fonction du code (dossier `mac/` du dépôt d'Iris).
- Une note par famille et une note totale : **points oui sur points vérifiables** (oui + non). Un « pas vérifiable » ne compte ni pour ni contre.
- On note le texte **français** du modèle, tel que le code le rend (signature à part). Les autres langues ne comptent que pour le point M7.
- Un e-mail qui a plusieurs suites (selon une réponse au questionnaire, par exemple) se note par groupe de suites qui se ressemblent. Si les suites d'un groupe diffèrent sur un point, on répond comme la majorité et on écrit l'exception.
- Le « parcours ordinaire » (M3) est le chemin le plus courant qui mène à l'e-mail, tel que les fenêtres du code le permettent (par exemple : inscription, essai de 7 jours démarré le même jour).

## Le moment (8 points) : l'e-mail tombe juste pour la personne

**M1. La situation est encore vraie quand il part.** Le code relit la situation que l'e-mail nomme juste avant l'envoi (`envoi.mjs`, `gardeFouType` et `envoyerAction`), ou cette situation ne peut plus changer (une inscription, un bug déjà signalé).
- Passe : le rappel de fin d'essai ; la porte relit RevenueCat et le bloque si la personne a payé ou annulé.
- Échoue : un e-mail « vous n'avez pas fini » préparé lundi, envoyé jeudi, sans relire si la personne a fini entre-temps.

**M2. Aucune phrase n'est fausse pour quelqu'un qui le reçoit.** Pour chaque affirmation sur la personne ou sur l'app, le code garantit qu'elle est vraie pour tous les destinataires possibles. Un prix ou une limite que le code ne peut pas confirmer rend le point « pas vérifiable ».
- Passe : « Vous avez arrêté votre abonnement » quand seul un arrêt par la personne (pas une carte refusée) déclenche l'e-mail.
- Échoue : « Content que la version 7.6.9 ait réglé votre problème » quand rien ne dit que le problème est réglé pour elle.

**M3. Pas deux e-mails d'Iris dans la même semaine.** Dans le parcours ordinaire qui mène à cet e-mail, aucun autre e-mail d'Iris ne peut lui arriver dans les 7 jours avant. L'écart de 72 h de la porte ne suffit pas à dire oui. « Pas vérifiable » si la date dépend d'un choix du fondateur (une campagne).
- Passe : la demande d'avis, qui part au plus tôt 7 jours après le seul e-mail qui la précède.
- Échoue : une relance prévue 5 jours après le premier e-mail.

**M4. Le moment d'envoi est choisi et justifié.** Le délai entre le fait déclencheur et l'envoi est écrit dans le code, avec sa raison en commentaire ou dans une décision citée.
- Passe : « préparé 24 h après l'arrêt, pas avant (choix du fondateur, 23/11) ».
- Échoue : préparé à la première passe qui voit le fait, sans délai ni raison écrite.

**M5. Il va au persona, ou reste neutre.** Rien dans le texte ne suppose un autre métier qu'un commercial terrain qui travaille seul (pas de colis, de livraison, d'équipe à gérer), sauf si le code réserve cette phrase à ce métier.
- Passe : « Une tournée commence par vos clients » ; une phrase sur Boxy réservée aux livreurs par le code.
- Échoue : « Vos livraisons du jour » envoyé à tous.

**M6. Les règles du message sont tenues.** Ni offre ni prix à un abonné payé qui résilie (décision du 21/11 : un seul e-mail, sans offre) ; pas de mode d'emploi pas à pas de l'app ; pas de chemin pour se désabonner ou arrêter (fondateur, 25/11).
- Passe : « Vous avez arrêté votre abonnement à Easy Way. Qu'est-ce qui vous a fait arrêter ? »
- Échoue : à un résilié, « notre autre app fait la même chose pour 7,99 € par mois » ; « allez dans Réglages > Abonnements pour arrêter ».

**M7. Il part dans la bonne langue, en entier.** La langue est celle de la personne (`langues.mjs`, `langueDePersonne`), et rien dans le texte (lien, titre, mot) ne reste dans une autre langue sans le dire ou sans que la porte le bloque.
- Passe : un lien vers un guide anglais, dans un e-mail allemand, qui dit « (auf Englisch) ».
- Échoue : un titre écrit en français glissé dans un e-mail espagnol et envoyé tel quel.

**M8. L'arrêt est respecté.** Un désinscrit, une adresse arrêtée ou une adresse en rebond ne le reçoit jamais (`envoi.mjs`, `envoyerAction`). Le fondateur a retiré le pied « répondez STOP » le 22/11 : l'absence de lien de désinscription dans le texte ne fait pas échouer ce point.
- Passe : l'e-mail passe par la porte, qui bloque « désinscrit » et « adresse en rebond ».
- Échoue : un e-mail envoyé par un autre chemin que la porte.

## L'intention (4 points) : l'e-mail demande une seule chose, facile

**I1. Un seul objectif.** On peut dire en une phrase ce que la personne doit faire ou ressentir après l'avoir lu, et le texte ne demande rien d'autre. Une aide offerte au service du même objectif ne compte pas comme un second.
- Passe : « Qu'est-ce qui vous a arrêté ? Je vous aide à finir. »
- Échoue : « laissez un avis » puis « et si quelque chose vous gêne, répondez-moi » : deux demandes qui vont en sens contraire.

**I2. Le geste est court.** Ce qui est demandé se fait depuis le téléphone en moins d'une minute : une réponse d'une ligne, un mot, un clic. Un e-mail qui ne demande rien du tout échoue.
- Passe : « Cela vous intéresse ? Répondez simplement « oui ». »
- Échoue : « Racontez-moi vos premiers jours avec l'app » ; ou un e-mail qui informe sans rien demander.

**I3. Il finit par une question qui appelle une réponse.** Le texte contient une vraie question (point d'interrogation) adressée à la personne, pas seulement une annonce ou « répondez si besoin ».
- Passe : « Quelle fonction vous a le plus manqué ? »
- Échoue : « S'il revient, répondez-moi. »

**I4. Il dit ce que la réponse ou le geste va changer.** Le texte dit ce que le fondateur fera de la réponse, ou ce que la personne y gagne, en une phrase vraie.
- Passe : « Quel problème avez-vous rencontré ? Je le corrige et je vous préviens quand c'est fait. »
- Échoue : « Si quelque chose ne va pas, un court message suffit. » (rien ne dit ce qui suit le message).

## Le ton humain (6 points) : on voit qu'une personne écrit

**H1. Écrit à la première personne, par quelqu'un qui agit.** Au moins un « je », « me » ou « moi » du fondateur, et jamais « nous », « notre », « l'équipe ».
- Passe : « Je vous montre comment ici » ; « répondez-moi ».
- Échoue : « Vous avez annulé votre essai. Qu'est-ce que vous espériez ? » (personne ne parle) ; « Notre app Boxy ».

**H2. Il dit pourquoi il écrit à cette personne maintenant.** La première phrase après la salutation nomme le fait qui le fait écrire à elle (son inscription, son essai qui finit, son départ, son bug), pas un besoin du fondateur.
- Passe : « Votre essai se termine vendredi » ; « Vous m'avez signalé un problème ».
- Échoue : « Je cherche quelques personnes pour essayer les nouvelles versions » (pourquoi elle ? rien ne le dit).

**H3. Une phrase écrit-elle en toutes lettres un fait propre à cette personne, autre que celui qui déclenche l'e-mail ?** (version 2, 09/12)
- Le fait déclencheur ne compte pas, ni ses détails : l'inscription, l'essai qui finit et sa date, l'arrêt de l'essai ou de l'abonnement, le bug corrigé, la configuration pas finie, le gros usage. Le store où elle a l'app (`{{store}}`) non plus.
- Compte : un nombre de son usage, une fonction, un fichier ou une source qu'elle a utilisés, le titre du bug qu'elle a signalé, ou la raison qu'elle a donnée écrite comme sa raison (« vous avez indiqué que l'app était trop lente »). Un champ `{{…}}` rempli de ces faits compte.
- Ne compte pas : une raison dite sans son contenu (« vous avez dit pourquoi »), une question qui la suppose sans l'écrire (« À quel moment l'app était-elle lente ? »), une suite choisie selon sa réponse mais qui ne la nomme pas, un fait sur l'app et pas sur elle (le numéro de version, le prix), une généralité (« beaucoup de tournées », « votre problème »).
- Preuve : recopier la phrase et dire quel mot porte le fait. Pas de phrase à recopier : non.
- Oui (Bug corrigé) : « Vous m'avez signalé un problème dans Easy Way : {{titre}}. » Le titre de son bug est écrit.
- Oui (Résiliation, version 1 retirée, réserve) : « Dans l'app, vous avez indiqué que l'app était trop lente. » Sa raison est écrite.
- Non (Essai annulé, suite lenteur) : « Vous avez annulé votre essai d'Easy Way, et vous avez dit pourquoi dans l'app, merci. À quel moment l'app était-elle lente ? » La raison est supposée, jamais écrite comme la sienne.
- Non (Demande d'avis, retirée le 09/12) : « Content que la version {{version}} ait réglé votre problème. » La version est un fait de l'app ; « votre problème » ne dit pas lequel.

**H4. Une phrase affirme-t-elle ce que cette personne a ressenti ou perdu ?** (version 2, 09/12)
- Compte : une phrase affirmative qui a pour sujet ou pour objet ce qu'elle a vécu (une gêne, du temps ou un effort dépensé, une déception, un plaisir), nommé par un mot de ressenti ou de perte (gêné, perdu, agacé, déçu, content pour vous, pénible…). La phrase peut venir du fondateur (« Désolé que… ») tant qu'elle affirme le vécu de la personne.
- Ne compte pas : une phrase au conditionnel ou en « si » (« si quelque chose vous a gêné »), une question, même si elle suppose une gêne (« À quel moment l'app était-elle lente ? »), un effort qu'on lui évite ou qu'elle n'aura pas à faire (« inutile de ressaisir vos clients »), un merci, un souhait (« j'espère que… »), « pas de souci », un émoji, le ressenti du seul fondateur (« Content que la version… »).
- Preuve : recopier la phrase et dire le mot de ressenti ou de perte, et pourquoi elle est affirmative. Pas de phrase à recopier : non.
- Oui : aucun modèle d'Iris, actuel ou dans la réserve, ne passe au 09/12. Exemple inventé : « Désolé que l'import vous ait fait perdre une soirée. »
- Non (Essai annulé sans suite) : « Vous avez arrêté l'essai, pas de souci 🙂 Si quelque chose vous a manqué ou gêné, dites-le-moi. » La gêne est au conditionnel.
- Non (Bienvenue) : « Inutile de ressaisir vos clients un par un. » C'est un effort évité, pas un vécu.
- Non (Demande d'avis, retirée le 09/12) : « Et si quelque chose vous gêne encore, répondez-moi. » Au conditionnel. C'était l'exemple « passe » de la version 1 : il ne passe plus.

**H5. Aucune formule d'entreprise, de marketing ni de jargon.** Aucune de ces formes : « n'hésitez pas », « un petit rappel », « la moindre question ou le moindre souci », « cher utilisateur », « nous », « notre », « l'équipe », « je me permets », « découvrez », « profitez », « exclusif », point d'exclamation, émoji, mot anglais d'outil (onboarding, premium, feature).
- Passe : « Si vous bloquez, répondez simplement à cet e-mail : je vous aide. »
- Échoue : « Je me permets une seule relance » ; « Notre app Boxy ».

**H6. Court, sauf s'il apporte.** Un e-mail qui demande ou prévient fait 50 mots au plus, sans l'objet, la salutation, la signature ni les liens (règle du fondateur, 25/11). Un e-mail qui donne quelque chose d'utile (un guide, une aide) peut dépasser si chaque phrase sert.
- Passe : le rappel de fin d'essai, 25 mots.
- Échoue : un rappel de 95 mots.

## Ce que la grille ne note pas

- Ce que l'e-mail **produit** (réponses, retours dans l'app, désinscriptions) : à compter à part, dans les données d'Iris (`crm_envois`, `a_repondu_le` des fiches, « A répondu » des campagnes), en séparant les commerciaux des autres métiers.
- La qualité de l'objet, au-delà de M2 et M7.
- Le texte d'une campagne écrite par le fondateur : seul le texte proposé par défaut est dans le code.
