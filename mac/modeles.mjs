// Les modèles d'e-mail (spec : hephaistos, notes/spec-crm-2026-11-21.md, § 3.7), dans les six langues de l'app (EW-51).
// Texte brut, vouvoiement, sans prénom. Les noms de boutons sont ceux de l'app (module_core/lib/l10n, button_OptimizeRoute
// et button_StartRoute).
import { ET, LOCALE_DATE, STORES } from './langues.mjs';
import { reponseRecente } from './dossier.mjs';

export { langueDe } from './langues.mjs';

export const MODELES = {
  // Le rappel de fin d'essai (fondateur, 25/11, sa version mot pour mot) : le même pour tous, sans l'usage, sans mode
  // d'emploi ni chemin pour arrêter. La brique « emails-utilisateurs » (hephaistos) en garde les règles.
  essai_j2: {
    fr: ['Votre essai Easy Way se termine {{jour_fin}}', `Bonjour,

J'espère qu'Easy Way vous plaît. Votre essai se termine {{jour_fin}}, et l'abonnement démarre ce jour-là.

Si quelque chose ne va pas, un court message suffit.

{{signature}}`],
    en: ['Your Easy Way trial ends {{jour_fin}}', `Hello,

I hope you are enjoying Easy Way. Your trial ends {{jour_fin}}, and the subscription starts that day.

If anything is not right, a short message is enough.

{{signature}}`],
    de: ['Ihre Easy Way Testphase endet {{jour_fin}}', `Hallo,

ich hoffe, Easy Way gefällt Ihnen. Ihre Testphase endet {{jour_fin}}, und an diesem Tag beginnt das Abo.

Wenn etwas nicht passt, genügt eine kurze Nachricht.

{{signature}}`],
    es: ['Su prueba de Easy Way termina {{jour_fin}}', `Hola:

Espero que Easy Way le esté gustando. Su prueba termina {{jour_fin}} y ese día empieza la suscripción.

Si algo no va bien, basta con un mensaje corto.

{{signature}}`],
    it: ['La sua prova di Easy Way termina {{jour_fin}}', `Buongiorno,

spero che Easy Way le piaccia. La sua prova termina {{jour_fin}} e quel giorno inizia l'abbonamento.

Se qualcosa non va, basta un breve messaggio.

{{signature}}`],
    pt: ['O seu teste do Easy Way termina {{jour_fin}}', `Olá,

Espero que esteja a gostar do Easy Way. O seu teste termina {{jour_fin}} e nesse dia começa a assinatura.

Se algo não estiver bem, basta uma mensagem curta.

{{signature}}`],
  },
  // L'e-mail de bienvenue (INT-EW-9) : court, signé, il finit par une aide offerte, sans question. Il se prépare
  // toujours, mais ne part qu'une fois la bienvenue sortie de l'essai par le fondateur (INT-EW-94).
  // EW-91 (fondateur, 07/12, textes validés mot pour mot) : il montre au nouveau qu'il n'a pas à ressaisir ses clients ;
  // le livreur, qui a des adresses du jour et pas des clients, reçoit `bienvenue_livreur` (`preparer.mjs`,
  // `actionBienvenue`). Le guide existe en français et en anglais : les autres langues mènent à l'anglais et le disent.
  bienvenue: {
    fr: ['Mettez vos clients sur la carte', `Bonjour,

Je suis le développeur d'Easy Way. Inutile de ressaisir vos clients un par un : l'app les prend là où ils sont déjà (contacts du téléphone, fichier Excel, export de votre CRM, photo d'une liste) et les place sur la carte à partir de leur adresse.

Le guide, pas à pas : https://www.easyway-planner.com/premiers-clients?lang=fr

Si ça bloque, répondez à cet e-mail : je vous aide.

{{signature}}`],
    en: ['Get your customers on the map', `Hello,

I'm the developer of Easy Way. No need to re-enter your customers one by one: the app picks them up where they already are (phone contacts, Excel file, export from your CRM, photo of a list) and places them on the map from their address.

The step-by-step guide: https://www.easyway-planner.com/premiers-clients?lang=en

If you get stuck, reply to this email and I'll help you.

{{signature}}`],
    de: ['Bringen Sie Ihre Kunden auf die Karte', `Hallo,

ich bin der Entwickler von Easy Way. Sie müssen Ihre Kunden nicht einzeln neu eingeben: Die App holt sie dort ab, wo sie schon sind (Handy-Kontakte, Excel-Datei, Export aus Ihrem CRM, Foto einer Liste), und setzt sie anhand ihrer Adresse auf die Karte.

Die Anleitung, Schritt für Schritt (auf Englisch): https://www.easyway-planner.com/premiers-clients?lang=en

Wenn Sie nicht weiterkommen, antworten Sie auf diese E-Mail, ich helfe Ihnen.

{{signature}}`],
    es: ['Ponga a sus clientes en el mapa', `Hola:

Soy el desarrollador de Easy Way. No hace falta volver a introducir sus clientes uno por uno: la app los toma de donde ya están (contactos del teléfono, archivo de Excel, exportación de su CRM, foto de una lista) y los coloca en el mapa a partir de su dirección.

La guía, paso a paso (en inglés): https://www.easyway-planner.com/premiers-clients?lang=en

Si se atasca, responda a este correo y le ayudo.

{{signature}}`],
    it: ['Metta i suoi clienti sulla mappa', `Buongiorno,

sono lo sviluppatore di Easy Way. Non serve reinserire i suoi clienti uno per uno: l'app li prende là dove sono già (contatti del telefono, file Excel, esportazione del suo CRM, foto di un elenco) e li colloca sulla mappa a partire dall'indirizzo.

La guida, passo dopo passo (in inglese): https://www.easyway-planner.com/premiers-clients?lang=en

Se si blocca, risponda a questa e-mail: la aiuto io.

{{signature}}`],
    pt: ['Coloque os seus clientes no mapa', `Olá,

Sou o programador do Easy Way. Não precisa de voltar a introduzir os seus clientes um a um: a app vai buscá-los onde já estão (contactos do telefone, ficheiro Excel, exportação do seu CRM, fotografia de uma lista) e coloca-os no mapa a partir da morada.

O guia, passo a passo (em inglês): https://www.easyway-planner.com/premiers-clients?lang=en

Se tiver alguma dificuldade, responda a este e-mail e eu ajudo.

{{signature}}`],
  },
  // La bienvenue du livreur (EW-91, fondateur, 07/12, mot pour mot) : ses adresses du jour, collées ou en photo. Sans
  // phrase sur « clients » : elle prenait le livreur pour un idiot (fondateur, 07/12, EW-94).
  bienvenue_livreur: {
    fr: ['Mettez vos adresses du jour sur la carte', `Bonjour,

Je suis le développeur d'Easy Way. Inutile de retaper vos adresses une par une : collez votre liste, ou prenez votre feuille de route en photo, et l'app les place sur la carte.

Le guide, pas à pas : https://www.easyway-planner.com/premiers-clients?lang=fr

Si ça bloque, répondez à cet e-mail : je vous aide.

{{signature}}`],
    en: ["Get today's addresses on the map", `Hello,

I'm the developer of Easy Way. No need to retype your addresses one by one: paste your list, or take a photo of your route sheet, and the app places them on the map.

The step-by-step guide: https://www.easyway-planner.com/premiers-clients?lang=en

If you get stuck, reply to this email and I'll help you.

{{signature}}`],
    de: ['Bringen Sie Ihre Adressen des Tages auf die Karte', `Hallo,

ich bin der Entwickler von Easy Way. Sie müssen Ihre Adressen nicht einzeln abtippen: Fügen Sie Ihre Liste ein oder fotografieren Sie Ihren Tourenplan, und die App setzt sie auf die Karte.

Die Anleitung, Schritt für Schritt (auf Englisch): https://www.easyway-planner.com/premiers-clients?lang=en

Wenn Sie nicht weiterkommen, antworten Sie auf diese E-Mail, ich helfe Ihnen.

{{signature}}`],
    es: ['Ponga sus direcciones del día en el mapa', `Hola:

Soy el desarrollador de Easy Way. No hace falta volver a escribir sus direcciones una por una: pegue su lista, o haga una foto de su hoja de ruta, y la app las coloca en el mapa.

La guía, paso a paso (en inglés): https://www.easyway-planner.com/premiers-clients?lang=en

Si se atasca, responda a este correo y le ayudo.

{{signature}}`],
    it: ['Metta gli indirizzi del giorno sulla mappa', `Buongiorno,

sono lo sviluppatore di Easy Way. Non serve riscrivere i suoi indirizzi uno per uno: incolli il suo elenco, o fotografi il suo foglio di viaggio, e l'app li colloca sulla mappa.

La guida, passo dopo passo (in inglese): https://www.easyway-planner.com/premiers-clients?lang=en

Se si blocca, risponda a questa e-mail: la aiuto io.

{{signature}}`],
    pt: ['Coloque as moradas do dia no mapa', `Olá,

Sou o programador do Easy Way. Não precisa de voltar a escrever as suas moradas uma a uma: cole a sua lista, ou tire uma fotografia à sua folha de rota, e a app coloca-as no mapa.

O guia, passo a passo (em inglês): https://www.easyway-planner.com/premiers-clients?lang=en

Se tiver alguma dificuldade, responda a este e-mail e eu ajudo.

{{signature}}`],
  },
  // L'e-mail des premiers clients (EW-72), à J2, seulement à qui n'a encore ajouté aucun client : une seule chose à
  // faire, et l'aide offerte en fin, sans question (fondateur, 04/12). Texte validé par le fondateur le 08/12, avec ses
  // preuves : la bienvenue donne déjà les sources et le guide, celui-ci dit qu'il suffit de quelques adresses, même tapées
  // (livreurs compris, donc « adresses » et jamais « clients ») ; cinq langues traduites et relues par Fable.
  premiers_clients: {
    fr: ["Quelques adresses suffisent pour démarrer", `Bonjour,

Pour démarrer avec Easy Way, pas besoin de tout importer : les adresses de votre prochaine tournée suffisent, même tapées à la main. Le reste viendra plus tard.

Si quelque chose coince, répondez-moi : je vous aide 🙂

{{signature}}`],
    en: ["A few addresses are all you need to get started", `Hello,

To get started with Easy Way, there's no need to import everything: the addresses for your next route are enough, even typed in by hand. The rest can come later.

If you get stuck, just reply to this email: I'm happy to help 🙂

{{signature}}`],
    de: ["Ein paar Adressen reichen für den Start", `Hallo,

um mit Easy Way loszulegen, müssen Sie nicht alles importieren: Die Adressen Ihrer nächsten Tour genügen, auch von Hand eingetippt. Der Rest kann später folgen.

Wenn es irgendwo hakt, antworten Sie mir einfach: Ich helfe Ihnen gern 🙂

{{signature}}`],
    es: ["Unas pocas direcciones bastan para empezar", `Hola:

Para empezar con Easy Way no hace falta importarlo todo: bastan las direcciones de su próxima ruta, aunque las escriba a mano. El resto vendrá después.

Si se atasca en algún punto, respóndame: le ayudo 🙂

{{signature}}`],
    it: ["Bastano pochi indirizzi per iniziare", `Buongiorno,

per iniziare con Easy Way non serve importare tutto: bastano gli indirizzi del suo prossimo giro, anche inseriti a mano. Il resto verrà dopo.

Se qualcosa non va, mi risponda: la aiuto volentieri 🙂

{{signature}}`],
    pt: ["Alguns endereços já bastam para começar", `Olá,

Para começar a usar o Easy Way, não precisa importar tudo: os endereços da sua próxima rota já bastam, mesmo digitados à mão. O resto pode vir depois.

Se travar em algum ponto, é só me responder: eu ajudo você 🙂

{{signature}}`],
  },
  // Fondateur, 26/11 : « je », plus direct (brique emails-utilisateurs).
  bug_corrige: {
    fr: ['Le problème que vous avez signalé est corrigé', `Bonjour,

Vous m'avez signalé un problème dans Easy Way : {{titre}}.

C'est corrigé dans la version {{version}}, disponible sur {{store}} : il suffit de mettre l'app à jour. Merci de me l'avoir signalé. S'il revient, répondez-moi.

{{signature}}`],
    en: ['The problem you reported is fixed', `Hello,

You told me about a problem in Easy Way: {{titre}}.

It is fixed in version {{version}}, available on {{store}}: just update the app. Thank you for telling me. If it comes back, reply to me.

{{signature}}`],
    de: ['Das gemeldete Problem ist behoben', `Hallo,

Sie haben mir ein Problem in Easy Way gemeldet: {{titre}}.

Es ist in Version {{version}} behoben, ab sofort {{store}} verfügbar: Aktualisieren Sie einfach die App. Danke für Ihre Meldung. Wenn es wieder auftritt, antworten Sie mir.

{{signature}}`],
    es: ['El problema que me indicó está corregido', `Hola:

Me indicó un problema en Easy Way: {{titre}}.

Está corregido en la versión {{version}}, ya disponible {{store}}: solo tiene que actualizar la app. Gracias por avisarme. Si vuelve a pasar, respóndame.

{{signature}}`],
    it: ['Il problema che mi ha segnalato è risolto', `Buongiorno,

mi ha segnalato un problema in Easy Way: {{titre}}.

È risolto nella versione {{version}}, disponibile {{store}}: basta aggiornare l'app. Grazie per la segnalazione. Se si ripresenta, mi risponda.

{{signature}}`],
    pt: ['O problema que me indicou está corrigido', `Olá,

Indicou-me um problema no Easy Way: {{titre}}.

Está corrigido na versão {{version}}, já disponível {{store}}: basta atualizar a app. Obrigado por me avisar. Se voltar a acontecer, responda-me.

{{signature}}`],
  },

  // La relance d'onboarding : elle n'affirme que ce que dit la fiche Firebase (l'onboarding n'est pas fini).
  // Fondateur, 26/11 : sans la phrase générale ni la promesse de ne pas relancer.
  onboarding: {
    fr: ['Easy Way : quelque chose vous a bloqué ?', "Bonjour,\n\nVous avez commencé à configurer Easy Way sans aller jusqu'au bout. Qu'est-ce qui vous a arrêté ? Je vous aide à finir.\n\n{{signature}}"],
    en: ['Easy Way: did something get in the way?', 'Hello,\n\nYou started setting up Easy Way without getting to the end. What stopped you? I will help you finish.\n\n{{signature}}'],
    de: ['Easy Way: Hat Sie etwas aufgehalten?', 'Hallo,\n\nSie haben begonnen, Easy Way einzurichten, aber nicht bis zum Ende. Was hat Sie aufgehalten? Ich helfe Ihnen, es abzuschließen.\n\n{{signature}}'],
    es: ['Easy Way: ¿algo le ha frenado?', 'Hola:\n\nEmpezó a configurar Easy Way sin llegar hasta el final. ¿Qué le frenó? Le ayudo a terminar.\n\n{{signature}}'],
    it: ['Easy Way: qualcosa l’ha bloccata?', 'Buongiorno,\n\nha iniziato a configurare Easy Way senza arrivare alla fine. Cosa l’ha fermata? La aiuto a finire.\n\n{{signature}}'],
    pt: ['Easy Way: alguma coisa o travou?', 'Olá,\n\nComeçou a configurar o Easy Way sem chegar ao fim. O que o fez parar? Eu ajudo-o a terminar.\n\n{{signature}}'],
  },
};

// Le jour de fin en toutes lettres, avec la préposition de la langue (« vendredi », « on Friday »…), à l'heure du pays de
// la personne s'il est connu, de Paris sinon (bilan du 25/11 : une fin à 23 h 30 UTC est samedi à Paris, vendredi au Mexique).
// Le rappel part deux jours avant : le jour de la semaine suffit et reste vrai si l'envoi glisse d'un jour.
const DEVANT_LE_JOUR = { fr: '', en: 'on ', de: 'am ', es: 'el ', it: '' };
const FUSEAU_DU_PAYS = {
  GB: 'Europe/London', IE: 'Europe/Dublin', PT: 'Europe/Lisbon', MA: 'Africa/Casablanca', DZ: 'Africa/Algiers', TN: 'Africa/Tunis',
  SN: 'Africa/Dakar', CI: 'Africa/Abidjan', RE: 'Indian/Reunion', YT: 'Indian/Mayotte', GP: 'America/Guadeloupe', MQ: 'America/Martinique',
  GF: 'America/Cayenne', NC: 'Pacific/Noumea', PF: 'Pacific/Tahiti', US: 'America/Chicago', CA: 'America/Toronto', MX: 'America/Mexico_City',
  BR: 'America/Sao_Paulo', AR: 'America/Argentina/Buenos_Aires', CO: 'America/Bogota', CL: 'America/Santiago', PE: 'America/Lima',
  VE: 'America/Caracas', EC: 'America/Guayaquil', UY: 'America/Montevideo', PY: 'America/Asuncion', BO: 'America/La_Paz',
  CR: 'America/Costa_Rica', DO: 'America/Santo_Domingo', GT: 'America/Guatemala', PA: 'America/Panama', AO: 'Africa/Luanda',
  MZ: 'Africa/Maputo', ZA: 'Africa/Johannesburg', AU: 'Australia/Sydney', NZ: 'Pacific/Auckland',
};
export function jourFin(iso, langue, pays = null) {
  const timeZone = FUSEAU_DU_PAYS[String(pays ?? '').toUpperCase()] ?? 'Europe/Paris';
  const jour = new Intl.DateTimeFormat(LOCALE_DATE[langue] ?? 'en-GB', { timeZone, weekday: 'long' }).format(new Date(iso));
  if (langue === 'pt') return `${/^(sábado|domingo)/.test(jour) ? 'no' : 'na'} ${jour}`;
  return `${DEVANT_LE_JOUR[langue] ?? 'on '}${jour}`;
}

// Échoue si une variable reste vide ou non remplacée : un e-mail à trous ne part jamais.
export function rendre(nom, langue, variables) {
  const modele = MODELES[nom]?.[langue];
  if (!modele) throw new Error(`Modèle inconnu : ${nom}`);
  const remplir = (texte) => texte.replace(/\{\{(\w+)\}\}/g, (_, cle) => {
    const v = variables[cle];
    if (v === undefined || v === null || v === '') throw new Error(`Variable manquante : ${cle}`);
    return String(v);
  });
  return { sujet: remplir(modele[0]), corps: remplir(modele[1]) };
}

// Les deux textes français de la bienvenue (EW-91), montrés sur la carte des Réglages : celui des livreurs, celui de
// tous les autres.
export function apercuBienvenue(signature) {
  const variables = { signature: signature || '(ta signature, à régler plus bas)' };
  return [{ pour: 'Tous les métiers, sauf livreur', ...rendre('bienvenue', 'fr', variables) },
    { pour: 'Livreurs (métier déclaré à l’onboarding)', ...rendre('bienvenue_livreur', 'fr', variables) }];
}

// Le texte français de l'e-mail des premiers clients (EW-72), montré sur la carte des Réglages pour sa validation.
export function apercuPremiersClients(signature) {
  return rendre('premiers_clients', 'fr', { signature: signature || '(ta signature, à régler plus bas)' });
}

// Le même e-mail rendu en français, pour la relecture du fondateur (rien si l'e-mail est déjà en français).
export function rendreAvecTraduction(nom, langue, variablesDe) {
  const texte = rendre(nom, langue, variablesDe(langue));
  return langue === 'fr' ? texte : { ...texte, traduction_fr: rendre(nom, 'fr', variablesDe('fr')) };
}

// ---------- Les e-mails composés : essai annulé et résiliation, la suite de sa réponse au questionnaire ----------

const BONJOUR = { fr: 'Bonjour,', en: 'Hello,', de: 'Hallo,', es: 'Hola:', it: 'Buongiorno,', pt: 'Olá,' };

// L'essai annulé (fondateur, 08/12) : dire qu'une personne est là, sans pousser ni questionner ; un ton humain et pro
// (« le créateur », jamais « seul »), un seul emoji. Remplace la question « qu'espériez-vous… » du 26/11. Même texte pour
// qui n'a pas répondu au questionnaire, ou a répondu « autre raison ». Relu par Fable. Brique emails-utilisateurs.
export const ESSAI_COURT = {
  fr: { sujet: 'Easy Way', corps: "Bonjour,\n\nJe suis Harold, le créateur d'Easy Way. Vous avez arrêté l'essai, pas de souci 🙂\n\nSi quelque chose vous a manqué ou gêné, dites-le-moi, même en deux mots : ça m'aide vraiment.\n\nBonne journée," },
  en: { sujet: 'Easy Way', corps: "Hello,\n\nI'm Harold, the creator of Easy Way. You cancelled your trial, no problem 🙂\n\nIf anything was missing or bothered you, let me know, even just a few words: it really helps.\n\nHave a good day," },
  de: { sujet: 'Easy Way', corps: 'Hallo,\n\nich bin Harold, der Gründer von Easy Way. Sie haben die Testphase beendet, kein Problem 🙂\n\nWenn Ihnen etwas gefehlt oder Sie etwas gestört hat, sagen Sie es mir, gern auch in ein paar Worten: Das hilft mir wirklich.\n\nEinen schönen Tag noch,' },
  es: { sujet: 'Easy Way', corps: 'Hola:\n\nSoy Harold, el creador de Easy Way. Ha cancelado la prueba, no pasa nada 🙂\n\nSi algo le faltó o le molestó, dígamelo, aunque sea en dos palabras: me ayuda de verdad.\n\nQue tenga un buen día,' },
  it: { sujet: 'Easy Way', corps: "Buongiorno,\n\nsono Harold, il creatore di Easy Way. Ha interrotto la prova, nessun problema 🙂\n\nSe qualcosa le è mancato o le ha dato fastidio, me lo dica, anche in due parole: mi aiuta davvero.\n\nBuona giornata," },
  pt: { sujet: 'Easy Way', corps: 'Olá,\n\nSou o Harold, o criador do Easy Way. Cancelou o teste, não há problema 🙂\n\nSe algo lhe faltou ou lhe desagradou, diga-me, nem que seja em duas palavras: ajuda-me mesmo.\n\nTenha um bom dia,' },
};

// Une réponse par objection du questionnaire (fondateur, 26/11). « merci » ouvre ; puis la suite de sa raison.
// Boxy (iOS seulement, absent de Google Play au 26/11) n'est proposé qu'à un livreur sur l'App Store ; 16 arrêts :
// le plafond gratuit (hephaistos, brique prix-offres, C1) ; « je vous préviens » : l'e-mail « bug corrigé ».
const LIEN_BOXY = 'https://apps.apple.com/app/id6756269385';
export const ESSAI_REPONSE = {
  fr: { merci: "Vous avez annulé votre essai d'Easy Way, et vous avez dit pourquoi dans l'app, merci.",
    boxy: `Notre app Boxy, faite pour les livreurs, fait les mêmes tournées pour 7,99 € par mois :\n${LIEN_BOXY}`,
    gratuit: "La version gratuite reste à vous, jusqu'à 16 arrêts par tournée.",
    dontNeedAnymore: "C'est votre activité qui a changé, ou l'app qui ne collait pas à vos tournées ?",
    missingFeatures: 'Quelle fonction vous a le plus manqué ?',
    tooBuggy: "Quel problème avez-vous rencontré ? Je le corrige et je vous préviens quand c'est fait.",
    tooSlow: "À quel moment l'app était-elle lente ? Je regarde moi-même.",
    difficultToUse: "À quel moment l'app vous a-t-elle paru compliquée ?" },
  en: { merci: 'You cancelled your Easy Way trial and told me why in the app, thank you.',
    boxy: `Our app Boxy, made for delivery drivers, plans the same routes for less:\n${LIEN_BOXY}`,
    gratuit: 'The free version is still yours, up to 16 stops per route.',
    dontNeedAnymore: 'Did your work change, or did the app not fit your routes?',
    missingFeatures: 'Which feature did you miss the most?',
    tooBuggy: 'What problem did you run into? I will fix it and let you know when it is done.',
    tooSlow: 'When was the app slow? I will look into it myself.',
    difficultToUse: 'At what point did the app feel complicated?' },
  de: { merci: 'Sie haben Ihre Easy Way Testphase beendet und mir in der App gesagt, warum. Danke.',
    boxy: `Unsere App Boxy, gemacht für Zusteller, plant dieselben Touren günstiger:\n${LIEN_BOXY}`,
    gratuit: 'Die kostenlose Version bleibt Ihnen, mit bis zu 16 Stopps pro Route.',
    dontNeedAnymore: 'Hat sich Ihre Arbeit geändert, oder passte die App nicht zu Ihren Touren?',
    missingFeatures: 'Welche Funktion hat Ihnen am meisten gefehlt?',
    tooBuggy: 'Auf welches Problem sind Sie gestoßen? Ich behebe es und sage Ihnen Bescheid, wenn es erledigt ist.',
    tooSlow: 'Wann war die App langsam? Ich sehe es mir selbst an.',
    difficultToUse: 'An welcher Stelle kam Ihnen die App kompliziert vor?' },
  es: { merci: 'Ha cancelado su prueba de Easy Way y me dijo por qué en la app, gracias.',
    boxy: `Nuestra app Boxy, hecha para repartidores, planifica las mismas rutas por menos:\n${LIEN_BOXY}`,
    gratuit: 'La versión gratuita sigue siendo suya, con hasta 16 paradas por ruta.',
    dontNeedAnymore: '¿Cambió su actividad, o la app no encajaba con sus rutas?',
    missingFeatures: '¿Qué función echó más en falta?',
    tooBuggy: '¿Qué problema encontró? Lo corrijo y le aviso cuando esté hecho.',
    tooSlow: '¿En qué momento fue lenta la app? Lo reviso yo mismo.',
    difficultToUse: '¿En qué momento le pareció complicada la app?' },
  it: { merci: "Ha annullato la sua prova di Easy Way e mi ha detto perché nell'app, grazie.",
    boxy: `La nostra app Boxy, fatta per i corrieri, pianifica gli stessi percorsi spendendo meno:\n${LIEN_BOXY}`,
    gratuit: 'La versione gratuita resta sua, fino a 16 fermate per percorso.',
    dontNeedAnymore: "È cambiata la sua attività, o l'app non si adattava ai suoi percorsi?",
    missingFeatures: 'Quale funzione le è mancata di più?',
    tooBuggy: 'Che problema ha incontrato? Lo correggo e la avviso quando è fatto.',
    tooSlow: "In quale momento l'app era lenta? Controllo di persona.",
    difficultToUse: "In quale momento l'app le è sembrata complicata?" },
  pt: { merci: 'Cancelou o seu teste do Easy Way e disse-me porquê na app, obrigado.',
    boxy: `A nossa app Boxy, feita para estafetas, planeia as mesmas rotas por menos:\n${LIEN_BOXY}`,
    gratuit: 'A versão gratuita continua a ser sua, até 16 paragens por rota.',
    dontNeedAnymore: 'Mudou a sua atividade, ou a app não se adaptava às suas rotas?',
    missingFeatures: 'Que função lhe fez mais falta?',
    tooBuggy: 'Que problema encontrou? Eu corrijo-o e aviso-o quando estiver feito.',
    tooSlow: 'Em que momento a app estava lenta? Vou ver eu próprio.',
    difficultToUse: 'Em que momento a app lhe pareceu complicada?' },
};
// Livreur : le métier choisi à l'onboarding, lu sur la fiche Firebase (`role`, envoyé par l'app à `syncUser`, là dès
// l'inscription) ou dans le dossier Mixpanel (qui s'arrête à la veille).
export const estLivreur = (d, u = null) => [u?.role, d?.parcours?.onboarding?.metier, d?.usage?.metier].some((m) => /livreur|delivery/i.test(String(m ?? '')));

// La suite de l'e-mail selon sa réponse récente au questionnaire, ou null (la ligne pour tous).
export function suiteEssai(d, store) {
  const r = d && reponseRecente(d) ? d.questionnaire.raison : null;
  if (r === 'tooExpensive') return estLivreur(d) && store === 'APP_STORE' ? 'boxy' : 'gratuit';
  if (r === 'noNeedOfPremiumFeature') return 'gratuit';
  return ['dontNeedAnymore', 'missingFeatures', 'tooBuggy', 'tooSlow', 'difficultToUse'].includes(r) ? r : null;
}

// La résiliation d'un abonné (fondateur, 26/11, version A) : comme l'essai annulé, la suite de sa réponse au
// questionnaire, sinon une ligne. « Qu'est-ce qui vous a fait arrêter » : Groove, environ 19 % de réponses de plus que
// « pourquoi » (brique interroger-un-utilisateur). Ni son usage, ni ce qu'on voit de notre côté.
export const DEPART = {
  fr: { sujet: 'Votre abonnement Easy Way', ligne: "Vous avez arrêté votre abonnement à Easy Way. Qu'est-ce qui vous a fait arrêter ?",
    merci: "Vous avez arrêté votre abonnement à Easy Way, et vous avez dit pourquoi dans l'app, merci." },
  en: { sujet: 'Your Easy Way subscription', ligne: 'You cancelled your Easy Way subscription. What made you stop?',
    merci: 'You cancelled your Easy Way subscription and told me why in the app, thank you.' },
  de: { sujet: 'Ihr Easy Way Abo', ligne: 'Sie haben Ihr Easy Way Abo gekündigt. Was hat Sie dazu gebracht aufzuhören?',
    merci: 'Sie haben Ihr Easy Way Abo gekündigt und mir in der App gesagt, warum. Danke.' },
  es: { sujet: 'Su suscripción a Easy Way', ligne: 'Ha cancelado su suscripción a Easy Way. ¿Qué le hizo dejarla?',
    merci: 'Ha cancelado su suscripción a Easy Way y me dijo por qué en la app, gracias.' },
  it: { sujet: 'Il suo abbonamento a Easy Way', ligne: "Ha disdetto il suo abbonamento a Easy Way. Che cosa l'ha fatta smettere?",
    merci: "Ha disdetto il suo abbonamento a Easy Way e mi ha detto perché nell'app, grazie." },
  pt: { sujet: 'A sua assinatura do Easy Way', ligne: 'Cancelou a sua assinatura do Easy Way. O que o fez parar?',
    merci: 'Cancelou a sua assinatura do Easy Way e disse-me porquê na app, obrigado.' },
};
// Un seul e-mail, sans offre, à chaque abonné payé qui résilie (fondateur, 09/12, EW-105) : la suite Boxy, une autre
// app moins chère, devient la ligne de la version gratuite, comme pour tout autre « trop cher ». L'essai annulé la garde.
const sansOffre = (suite) => (suite === 'boxy' ? 'gratuit' : suite);
export function suiteDepart(d, store) {
  return sansOffre(suiteEssai(d, store));
}
// Le texte depuis la suite choisie (null : la ligne pour tous). Une action préparée avant EW-105 peut garder la suite
// `boxy` : son texte se rend sans l'offre.
export function texteDepart(suiteGardee, langue, signature) {
  const suite = sansOffre(suiteGardee);
  const rendre = (lg) => {
    const D = DEPART[lg] ?? DEPART.en;
    const milieu = suite ? [D.merci, (ESSAI_REPONSE[lg] ?? ESSAI_REPONSE.en)[suite]] : [D.ligne];
    return { sujet: D.sujet, corps: [BONJOUR[lg] ?? BONJOUR.en, ...milieu, signature].join('\n\n') };
  };
  const b = rendre(langue);
  return langue === 'fr' ? b : { ...b, traduction_fr: rendre('fr') };
}
export function texteEssaiAnnule(suite, langue, signature) {
  const rendre = (lg) => {
    if (!suite) { const t = ESSAI_COURT[lg] ?? ESSAI_COURT.en; return { sujet: t.sujet, corps: `${t.corps}\n${signature}` }; }
    const R = ESSAI_REPONSE[lg] ?? ESSAI_REPONSE.en;
    return { sujet: (ESSAI_COURT[lg] ?? ESSAI_COURT.en).sujet, corps: [BONJOUR[lg] ?? BONJOUR.en, R.merci, R[suite], signature].join('\n\n') };
  };
  const b = rendre(langue);
  return langue === 'fr' ? b : { ...b, traduction_fr: rendre('fr') };
}

// ---------- Les questions tirées de l'usage, montrées sur la fiche (contacter.mjs, `questionsDe`) ----------

// Le nom de chaque source d'import (parcours.mjs, `IMPORTS`) dans chaque langue.
export const NOMS_IMPORT = {
  CSV: { fr: 'un fichier CSV', en: 'a CSV file', de: 'einer CSV-Datei', es: 'un archivo CSV', it: 'un file CSV', pt: 'um ficheiro CSV' },
  Excel: { fr: 'un fichier Excel', en: 'an Excel file', de: 'einer Excel-Datei', es: 'un archivo Excel', it: 'un file Excel', pt: 'um ficheiro Excel' },
  'Google Sheets': { fr: 'Google Sheets', en: 'Google Sheets', de: 'Google Sheets', es: 'Google Sheets', it: 'Google Sheets', pt: 'Google Sheets' },
  'contacts du téléphone': { fr: 'les contacts du téléphone', en: 'your phone contacts', de: 'den Telefonkontakten', es: 'los contactos del teléfono', it: 'i contatti del telefono', pt: 'os contactos do telefone' },
};

// Les questions, dans les six langues de l'app. Vouvoiement, une question par ligne.
export const QUESTIONS = {
  fr: {
    tournees: (n, a) => `Vous avez démarré ${n} tournées${a ? `, jusqu'à ${a} arrêts` : ''} : qu'est-ce que vous changez le plus souvent une fois en route ?`,
    import_rate: (n, s) => `L'import depuis ${s} a échoué ${n} fois : qu'est-ce que vous essayiez d'importer ?`,
    optimisation_ratee: (n) => `${n} optimisation${n > 1 ? 's' : ''} de tournée n'${n > 1 ? 'ont' : 'a'} pas abouti : vous souvenez-vous de ce qui coinçait ?`,
    adresses: (n) => `${n} adresses n'ont pas été trouvées sur la carte : de quel genre d'adresses s'agissait-il ?`,
    prospection: () => "Vous utilisez la prospection : qu'est-ce qui vous aide à trouver de nouveaux clients, et qu'est-ce qui vous manque ?",
    prospection_jamais: () => "Vous n'avez pas encore essayé la prospection : comment trouvez-vous vos nouveaux clients aujourd'hui ?",
    import_reussi: (n) => `Vous avez importé ${n} contacts : d'où vient cette liste, et à quelle fréquence la mettez-vous à jour ?`,
    regulier: (n) => `Vous avez ouvert l'app ${n} jours sur les 4 dernières semaines : si vous pouviez changer une seule chose, laquelle ?`,
  },
  en: {
    tournees: (n, a) => `You have started ${n} routes${a ? `, with up to ${a} stops` : ''}: what do you change most often once on the road?`,
    import_rate: (n, s) => `Importing from ${s} failed ${n} time${n > 1 ? 's' : ''}: what were you trying to import?`,
    optimisation_ratee: (n) => `${n} route optimisation${n > 1 ? 's' : ''} did not go through: do you remember what went wrong?`,
    adresses: (n) => `${n} addresses could not be found on the map: what kind of addresses were they?`,
    prospection: () => 'You use prospecting: what helps you find new customers, and what is missing?',
    prospection_jamais: () => 'You have not tried prospecting yet: how do you find new customers today?',
    import_reussi: (n) => `You imported ${n} contacts: where does this list come from, and how often do you update it?`,
    regulier: (n) => `You opened the app ${n} days over the last 4 weeks: if you could change just one thing, what would it be?`,
  },
  de: {
    tournees: (n, a) => `Sie haben ${n} Routen gestartet${a ? `, mit bis zu ${a} Stopps` : ''}: Was ändern Sie unterwegs am häufigsten?`,
    import_rate: (n, s) => `Der Import aus ${s} ist ${n}-mal fehlgeschlagen: Was wollten Sie importieren?`,
    optimisation_ratee: (n) => `${n} Routenoptimierung${n > 1 ? 'en sind' : ' ist'} nicht durchgelaufen: Erinnern Sie sich, woran es hakte?`,
    adresses: (n) => `${n} Adressen wurden auf der Karte nicht gefunden: Um welche Art von Adressen ging es?`,
    prospection: () => 'Sie nutzen die Akquise: Was hilft Ihnen, neue Kunden zu finden, und was fehlt Ihnen?',
    prospection_jamais: () => 'Sie haben die Akquise noch nicht ausprobiert: Wie finden Sie heute neue Kunden?',
    import_reussi: (n) => `Sie haben ${n} Kontakte importiert: Woher kommt diese Liste, und wie oft aktualisieren Sie sie?`,
    regulier: (n) => `Sie haben die App an ${n} Tagen in den letzten 4 Wochen geöffnet: Wenn Sie nur eine Sache ändern könnten, welche wäre es?`,
  },
  es: {
    tournees: (n, a) => `Ha iniciado ${n} rutas${a ? `, con hasta ${a} paradas` : ''}: ¿qué es lo que más cambia una vez en camino?`,
    import_rate: (n, s) => `La importación desde ${s} ha fallado ${n} ${n > 1 ? 'veces' : 'vez'}: ¿qué intentaba importar?`,
    optimisation_ratee: (n) => `${n} ${n > 1 ? 'optimizaciones de ruta no han' : 'optimización de ruta no ha'} funcionado: ¿recuerda qué fallaba?`,
    adresses: (n) => `${n} direcciones no se han encontrado en el mapa: ¿qué tipo de direcciones eran?`,
    prospection: () => 'Usa la prospección: ¿qué le ayuda a encontrar nuevos clientes y qué le falta?',
    prospection_jamais: () => 'Todavía no ha probado la prospección: ¿cómo encuentra hoy a sus nuevos clientes?',
    import_reussi: (n) => `Ha importado ${n} contactos: ¿de dónde viene esta lista y cada cuánto la actualiza?`,
    regulier: (n) => `Ha abierto la app ${n} días en las últimas 4 semanas: si pudiera cambiar una sola cosa, ¿cuál sería?`,
  },
  it: {
    tournees: (n, a) => `Ha avviato ${n} percorsi${a ? `, fino a ${a} tappe` : ''}: cosa cambia più spesso una volta in strada?`,
    import_rate: (n, s) => `L'importazione da ${s} non è riuscita ${n} ${n > 1 ? 'volte' : 'volta'}: cosa stava cercando di importare?`,
    optimisation_ratee: (n) => `${n} ${n > 1 ? 'ottimizzazioni del percorso non sono andate' : 'ottimizzazione del percorso non è andata'} a buon fine: ricorda cosa non funzionava?`,
    adresses: (n) => `${n} indirizzi non sono stati trovati sulla mappa: che tipo di indirizzi erano?`,
    prospection: () => 'Usa la prospezione: cosa la aiuta a trovare nuovi clienti, e cosa le manca?',
    prospection_jamais: () => 'Non ha ancora provato la prospezione: come trova oggi i nuovi clienti?',
    import_reussi: (n) => `Ha importato ${n} contatti: da dove viene questa lista, e ogni quanto la aggiorna?`,
    regulier: (n) => `Ha aperto l'app ${n} giorni nelle ultime 4 settimane: se potesse cambiare una sola cosa, quale sarebbe?`,
  },
  pt: {
    tournees: (n, a) => `Iniciou ${n} rotas${a ? `, com até ${a} paragens` : ''}: o que muda mais vezes quando já está a caminho?`,
    import_rate: (n, s) => `A importação a partir de ${s} falhou ${n} ${n > 1 ? 'vezes' : 'vez'}: o que estava a tentar importar?`,
    optimisation_ratee: (n) => `${n} ${n > 1 ? 'otimizações de rota não funcionaram' : 'otimização de rota não funcionou'}: lembra-se do que correu mal?`,
    adresses: (n) => `${n} moradas não foram encontradas no mapa: que tipo de moradas eram?`,
    prospection: () => 'Usa a prospeção: o que o ajuda a encontrar novos clientes, e o que lhe falta?',
    prospection_jamais: () => 'Ainda não experimentou a prospeção: como encontra hoje os seus novos clientes?',
    import_reussi: (n) => `Importou ${n} contactos: de onde vem esta lista, e com que frequência a atualiza?`,
    regulier: (n) => `Abriu a app ${n} dias nas últimas 4 semanas: se pudesse mudar uma só coisa, qual seria?`,
  },
};

// ---------- Le texte rendu au dernier moment (bilan des e-mails d'Iris, 09/12, étape 2) ----------
// L'action garde sa sorte et ses variables (langue, modèle, fin d'essai, suite, version) ; son texte se rend ici, à
// l'affichage et à l'envoi, depuis le modèle actuel : un modèle changé vaut tout de suite pour les e-mails déjà prêts.
// Il n'est stocké que si le fondateur l'a modifié à la main (`modifie_a_la_main`), ou corrigé sa traduction
// (`a_retraduire`, qui bloque l'envoi). Une action sans ses variables (une campagne, une action d'avant) garde son texte.
function rendreAction(a, signature) {
  switch (a.type) {
    // Avant EW-91, une seule bienvenue : sans `modele`, c'est `bienvenue`.
    case 'bienvenue': return rendreAvecTraduction(a.modele ?? 'bienvenue', a.langue, () => ({ signature }));
    case 'premiers_clients': case 'onboarding': return rendreAvecTraduction(a.type, a.langue, () => ({ signature }));
    case 'essai_j2': return a.fin ? rendreAvecTraduction('essai_j2', a.langue, (lg) => ({ jour_fin: jourFin(a.fin, lg, a.fuseau_pays ?? null), signature })) : null;
    case 'essai_annule': return a.suite ? texteEssaiAnnule(a.suite === 'aucune' ? null : a.suite, a.langue, signature) : null;
    case 'resiliation': return a.suite ? texteDepart(a.suite === 'aucune' ? null : a.suite, a.langue, signature) : null;
    // Le titre public est écrit en français par le fondateur : il reste tel quel, à traduire à la relecture.
    case 'bug_corrige': return a.titre && a.version && a.plateformes ? rendreAvecTraduction('bug_corrige', a.langue,
      (lg) => ({ titre: a.titre, version: a.version, store: a.plateformes.map((p) => STORES[p][lg]).join(ET[lg]), signature })) : null;
    default: return null;
  }
}
export function texteDe(a, signature) {
  let neuf = null;
  if (a.langue && signature) { try { neuf = rendreAction(a, signature); } catch { neuf = null; } }
  const sujetCorps = a.modifie_a_la_main || !neuf ? { sujet: a.sujet, corps: a.corps } : { sujet: neuf.sujet, corps: neuf.corps };
  const traduction = a.a_retraduire || !neuf ? a.traduction_fr : neuf.traduction_fr;
  return { ...sujetCorps, ...(traduction ? { traduction_fr: traduction } : {}) };
}
// L'action avec son texte du moment, pour la page et la carte.
export const avecTexte = (a, signature) => (a ? { ...a, ...texteDe(a, signature) } : a);
