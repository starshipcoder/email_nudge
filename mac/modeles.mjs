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
  // L'e-mail de bienvenue (INT-EW-9) : court, signé, une question à laquelle on répond en une ligne. Il se prépare
  // toujours, mais ne part qu'une fois la bienvenue sortie de l'essai par le fondateur (INT-EW-94), après son oui sur ce texte.
  bienvenue: {
    // EW-71 (04/12) : une seule action, le guide « vos premiers clients » (le trou de l'activation est l'ajout des
    // clients, hephaistos T1895) ; en fin, une question de fait sur le même but, où est la liste de clients, à laquelle le fondateur répond par le bon lien (le fondateur, 04/12 : une campagne sert un seul objectif ; la question de l'installation est retirée). Le guide existe en français et en
    // anglais : les autres langues mènent à l'anglais et le disent.
    fr: ['Vos premiers clients dans Easy Way', `Bonjour,

Merci d'avoir installé Easy Way. Une tournée commence par vos clients : vous pouvez les ajouter depuis les contacts du téléphone, un fichier Excel, un export de votre CRM ou une liste d'adresses à coller. Je vous montre comment ici :
https://www.easyway-planner.com/premiers-clients?lang=fr

Vos clients sont où aujourd'hui : téléphone, Excel, CRM, carnet ? Répondez en un mot, je vous envoie le plus simple pour les mettre dans l'app.

{{signature}}`],
    en: ['Your first customers in Easy Way', `Hello,

Thank you for installing Easy Way. A route starts with your customers: you can add them from your phone contacts, an Excel file, an export from your CRM or a pasted list of addresses. I'll show you how here:
https://www.easyway-planner.com/premiers-clients?lang=en

Where are your customers today: phone, Excel, CRM, notebook? Reply in one word and I'll send you the simplest way to get them into the app.

{{signature}}`],
    de: ['Ihre ersten Kunden in Easy Way', `Hallo,

vielen Dank, dass Sie Easy Way installiert haben. Eine Tour beginnt mit Ihren Kunden: Sie können sie aus Ihren Handy-Kontakten, einer Excel-Datei, einem Export aus Ihrem CRM oder einer eingefügten Adressliste hinzufügen. Hier zeige ich Ihnen, wie das geht (auf Englisch):
https://www.easyway-planner.com/premiers-clients?lang=en

Wo sind Ihre Kunden heute: Handy, Excel, CRM, Notizbuch? Antworten Sie mit einem Wort, und ich schicke Ihnen den einfachsten Weg, sie in die App zu bringen.

{{signature}}`],
    es: ['Sus primeros clientes en Easy Way', `Hola:

Gracias por instalar Easy Way. Una ruta empieza por sus clientes: puede añadirlos desde los contactos del teléfono, un archivo de Excel, una exportación de su CRM o una lista de direcciones pegada. Aquí le muestro cómo (en inglés):
https://www.easyway-planner.com/premiers-clients?lang=en

¿Dónde tiene hoy a sus clientes: teléfono, Excel, CRM, libreta? Respóndame con una palabra y le envío la forma más sencilla de pasarlos a la app.

{{signature}}`],
    it: ['I suoi primi clienti in Easy Way', `Buongiorno,

Grazie per aver installato Easy Way. Un giro di visite inizia dai suoi clienti: può aggiungerli dai contatti del telefono, da un file Excel, da un'esportazione del suo CRM o incollando un elenco di indirizzi. Qui le mostro come (in inglese):
https://www.easyway-planner.com/premiers-clients?lang=en

Dove sono oggi i suoi clienti: telefono, Excel, CRM, agenda? Mi risponda con una parola e le mando il modo più semplice per inserirli nell'app.

{{signature}}`],
    pt: ['Os seus primeiros clientes no Easy Way', `Olá,

Obrigado por instalar o Easy Way. Uma rota começa pelos seus clientes: pode adicioná-los a partir dos contactos do telefone, de um ficheiro Excel, de uma exportação do seu CRM ou colando uma lista de moradas. Aqui mostro-lhe como fazer isso (em inglês):
https://www.easyway-planner.com/premiers-clients?lang=en

Onde estão hoje os seus clientes: telemóvel, Excel, CRM, caderno? Responda numa palavra e envio-lhe a forma mais simples de os pôr na app.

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

// Le texte français de la bienvenue, montré sur la carte des Réglages : ouvrir le réglage vaut oui sur ce texte.
export function apercuBienvenue(signature) {
  return rendre('bienvenue', 'fr', { signature: signature || '(ta signature, à régler plus bas)' });
}

// Le même e-mail rendu en français, pour la relecture du fondateur (rien si l'e-mail est déjà en français).
export function rendreAvecTraduction(nom, langue, variablesDe) {
  const texte = rendre(nom, langue, variablesDe(langue));
  return langue === 'fr' ? texte : { ...texte, traduction_fr: rendre(nom, 'fr', variablesDe('fr')) };
}
