// La campagne « Commerciaux partis » (EW-98, fondateur, 07/12 : « Oui, préparer ») : demander aux commerciaux qui ont
// lancé une tournée puis sont partis ce qui les a fait arrêter. Apprendre, rien vendre. Texte écrit par un agent Fable
// neuf, dans les six langues de l'app ; chacun reçoit le sien, la traduction française se relit sur l'action.
// Rien ne part d'ici : le script compte, et avec --creer écrit la campagne en brouillon. Préparer et envoyer restent
// les clics du fondateur dans l'onglet Campagnes.
// Usage : node mac/campagne-partis.mjs            (le compte, en nombres seulement, lecture seule)
//         node mac/campagne-partis.mjs --creer    (puis le brouillon, s'il n'existe pas déjà)
import { fileURLToPath } from 'node:url';

export const NOM_PARTIS = 'Commerciaux partis : ce qui les a fait arrêter';

// Le texte (fondateur, 08/12, objet « Ça n'a pas collé avec Easy Way ? » choisi le 08/12) : le français est le sien, mot pour mot ; les cinq autres langues, traduites et relues
// par un agent Fable neuf (vouvoiement, même ton, un seul emoji). Pas à qui a déjà répondu : questionnaire de départ
// de l'app ou e-mail d'Iris (campagnes.mjs, SANS_REPONSE).
export const TEXTES_PARTIS = {
  fr: { sujet: "Ça n'a pas collé avec Easy Way ?",
    corps: "Bonjour,\n\nJe suis Harold, le créateur d'Easy Way. Il y a quelque temps, vous avez essayé l'app sans la garder.\n\nL'app, le prix, autre chose ? J'aimerais savoir pourquoi, même en deux mots 🙂\n\nBonne journée,\n{{signature}}" },
  en: { sujet: "Easy Way wasn't the right fit?",
    corps: "Hello,\n\nI'm Harold, the creator of Easy Way. A while ago, you tried the app but didn't keep it.\n\nThe app, the price, something else? I'd love to know why, even in just a couple of words 🙂\n\nHave a good day,\n{{signature}}" },
  de: { sujet: "Hat es mit Easy Way nicht gepasst?",
    corps: "Guten Tag,\n\nich bin Harold, der Entwickler von Easy Way. Vor einiger Zeit haben Sie die App ausprobiert, sind aber nicht dabeigeblieben.\n\nLag es an der App, am Preis oder an etwas anderem? Ich würde gern wissen, warum, auch nur in zwei Worten 🙂\n\nEinen schönen Tag,\n{{signature}}" },
  es: { sujet: "¿Easy Way no le convenció?",
    corps: "Hola,\n\nSoy Harold, el creador de Easy Way. Hace un tiempo probó la app, pero no siguió con ella.\n\n¿La app, el precio, otra cosa? Me gustaría saber por qué, aunque sea en dos palabras 🙂\n\nQue tenga un buen día,\n{{signature}}" },
  it: { sujet: "Easy Way non faceva per Lei?",
    corps: "Buongiorno,\n\nsono Harold, il creatore di Easy Way. Qualche tempo fa ha provato l'app, ma non ha continuato a usarla.\n\nL'app, il prezzo, altro? Mi piacerebbe sapere perché, anche in due parole 🙂\n\nBuona giornata,\n{{signature}}" },
  pt: { sujet: "O Easy Way não deu certo para você?",
    corps: "Olá,\n\nSou o Harold, criador do Easy Way. Há algum tempo, você testou o app, mas não continuou usando.\n\nO app, o preço, outra coisa? Gostaria de saber o motivo, mesmo que em duas palavras 🙂\n\nTenha um bom dia,\n{{signature}}" },
};

export const CAMPAGNE_PARTIS = {
  nom: NOM_PARTIS, filtre: 'commerciaux_partis', langue: 'toutes', textes: TEXTES_PARTIS, relance_apres_jours: null,
  hypothese: 'Les commerciaux qui ont lancé une tournée puis sont partis savent dire ce qui les a arrêtés, ce qu’aucune donnée ne dit.',
  mesure: 'Les réponses reçues dans les 10 jours après l’envoi.',
  seuil: 'Au moins 5 réponses en 10 jours ; sous le seuil, pas de seconde vague. Arrêter à la première plainte.',
  lecture: '2026-12-20',
};

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { clientFirestore } = await import('./firestore.mjs');
  const { campagnes } = await import('./campagnes.mjs');
  const { usageDe } = await import('./serveur.mjs');
  const db = clientFirestore();
  const camp = campagnes(db, { porte: null, usageDe });
  const { membres, langues, ecartes } = await camp.apercuDe(CAMPAGNE_PARTIS);
  console.log(`${membres} commerciaux partis concernés (${Object.entries(langues).sort().map(([l, n]) => `${l} ${n}`).join(', ') || 'aucun'}).`);
  console.log(`Écartés parce qu'ils ont déjà répondu : ${ecartes.questionnaire} au questionnaire de départ, ${ecartes.repondu} à un e-mail d'Iris.`);
  if (process.argv.includes('--creer')) {
    const deja = (await camp.liste()).find((c) => c.nom === NOM_PARTIS && c.statut !== 'close');
    if (!deja) { await camp.creer(CAMPAGNE_PARTIS); console.log('Campagne créée en brouillon : onglet Campagnes, « Préparer » puis « Envoyer les prêtes ».'); }
    // Un brouillon d'avant le texte du 08/12 prend le nouveau texte ; une campagne déjà préparée ne se touche pas.
    else if (deja.statut === 'brouillon') { await camp.modifier(deja.id, CAMPAGNE_PARTIS); console.log('Le brouillon existant a pris le nouveau texte.'); }
    else console.log(`La campagne est déjà « ${deja.statut} » : rien de changé. La clore dans la page, puis relancer avec --creer.`);
  }
}
