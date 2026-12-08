// Les modèles d'e-mail (spec : hephaistos, notes/spec-crm-2026-11-21.md, § 3.7), dans les six langues de l'app (EW-51).
// Texte brut, vouvoiement, sans prénom. Les noms de boutons sont ceux de l'app (module_core/lib/l10n, button_OptimizeRoute
// et button_StartRoute).
import { LOCALE_DATE } from './langues.mjs';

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
    fr: ['Vos clients sur la carte, sans tout ressaisir', `Bonjour,

Je suis le développeur d'Easy Way. Inutile de ressaisir vos clients un par un : l'app les prend là où ils sont déjà (contacts du téléphone, fichier Excel, export de votre CRM, photo d'une liste) et les place sur la carte à partir de leur adresse.

Le guide, pas à pas : https://www.easyway-planner.com/premiers-clients?lang=fr

Si ça bloque, répondez à cet e-mail : je vous aide.

{{signature}}`],
    en: ['Your customers on the map, without retyping them', `Hello,

I'm the developer of Easy Way. No need to re-enter your customers one by one: the app picks them up where they already are (phone contacts, Excel file, export from your CRM, photo of a list) and places them on the map from their address.

The step-by-step guide: https://www.easyway-planner.com/premiers-clients?lang=en

If you get stuck, reply to this email and I'll help you.

{{signature}}`],
    de: ['Ihre Kunden auf der Karte, ohne alles neu einzugeben', `Hallo,

ich bin der Entwickler von Easy Way. Sie müssen Ihre Kunden nicht einzeln neu eingeben: Die App holt sie dort ab, wo sie schon sind (Handy-Kontakte, Excel-Datei, Export aus Ihrem CRM, Foto einer Liste), und setzt sie anhand ihrer Adresse auf die Karte.

Die Anleitung, Schritt für Schritt (auf Englisch): https://www.easyway-planner.com/premiers-clients?lang=en

Wenn Sie nicht weiterkommen, antworten Sie auf diese E-Mail, ich helfe Ihnen.

{{signature}}`],
    es: ['Sus clientes en el mapa, sin volver a introducirlos', `Hola:

Soy el desarrollador de Easy Way. No hace falta volver a introducir sus clientes uno por uno: la app los toma de donde ya están (contactos del teléfono, archivo de Excel, exportación de su CRM, foto de una lista) y los coloca en el mapa a partir de su dirección.

La guía, paso a paso (en inglés): https://www.easyway-planner.com/premiers-clients?lang=en

Si se atasca, responda a este correo y le ayudo.

{{signature}}`],
    it: ['I suoi clienti sulla mappa, senza reinserirli', `Buongiorno,

sono lo sviluppatore di Easy Way. Non serve reinserire i suoi clienti uno per uno: l'app li prende là dove sono già (contatti del telefono, file Excel, esportazione del suo CRM, foto di un elenco) e li colloca sulla mappa a partire dall'indirizzo.

La guida, passo dopo passo (in inglese): https://www.easyway-planner.com/premiers-clients?lang=en

Se si blocca, risponda a questa e-mail: la aiuto io.

{{signature}}`],
    pt: ['Os seus clientes no mapa, sem voltar a introduzi-los', `Olá,

Sou o programador do Easy Way. Não precisa de voltar a introduzir os seus clientes um a um: a app vai buscá-los onde já estão (contactos do telefone, ficheiro Excel, exportação do seu CRM, fotografia de uma lista) e coloca-os no mapa a partir da morada.

O guia, passo a passo (em inglês): https://www.easyway-planner.com/premiers-clients?lang=en

Se tiver alguma dificuldade, responda a este e-mail e eu ajudo.

{{signature}}`],
  },
  // La bienvenue du livreur (EW-91, fondateur, 07/12, mot pour mot) : ses adresses du jour, collées ou en photo. Sans
  // phrase sur « clients » : elle prenait le livreur pour un idiot (fondateur, 07/12, EW-94).
  bienvenue_livreur: {
    fr: ['Vos adresses du jour sur la carte, sans les retaper', `Bonjour,

Je suis le développeur d'Easy Way. Inutile de retaper vos adresses une par une : collez votre liste, ou prenez votre feuille de route en photo, et l'app les place sur la carte.

Le guide, pas à pas : https://www.easyway-planner.com/premiers-clients?lang=fr

Si ça bloque, répondez à cet e-mail : je vous aide.

{{signature}}`],
    en: ["Today's addresses on the map, without retyping them", `Hello,

I'm the developer of Easy Way. No need to retype your addresses one by one: paste your list, or take a photo of your route sheet, and the app places them on the map.

The step-by-step guide: https://www.easyway-planner.com/premiers-clients?lang=en

If you get stuck, reply to this email and I'll help you.

{{signature}}`],
    de: ['Ihre Adressen des Tages auf der Karte, ohne sie abzutippen', `Hallo,

ich bin der Entwickler von Easy Way. Sie müssen Ihre Adressen nicht einzeln abtippen: Fügen Sie Ihre Liste ein oder fotografieren Sie Ihren Tourenplan, und die App setzt sie auf die Karte.

Die Anleitung, Schritt für Schritt (auf Englisch): https://www.easyway-planner.com/premiers-clients?lang=en

Wenn Sie nicht weiterkommen, antworten Sie auf diese E-Mail, ich helfe Ihnen.

{{signature}}`],
    es: ['Sus direcciones del día en el mapa, sin volver a escribirlas', `Hola:

Soy el desarrollador de Easy Way. No hace falta volver a escribir sus direcciones una por una: pegue su lista, o haga una foto de su hoja de ruta, y la app las coloca en el mapa.

La guía, paso a paso (en inglés): https://www.easyway-planner.com/premiers-clients?lang=en

Si se atasca, responda a este correo y le ayudo.

{{signature}}`],
    it: ['I suoi indirizzi del giorno sulla mappa, senza riscriverli', `Buongiorno,

sono lo sviluppatore di Easy Way. Non serve riscrivere i suoi indirizzi uno per uno: incolli il suo elenco, o fotografi il suo foglio di viaggio, e l'app li colloca sulla mappa.

La guida, passo dopo passo (in inglese): https://www.easyway-planner.com/premiers-clients?lang=en

Se si blocca, risponda a questa e-mail: la aiuto io.

{{signature}}`],
    pt: ['As suas moradas do dia no mapa, sem voltar a escrevê-las', `Olá,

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
