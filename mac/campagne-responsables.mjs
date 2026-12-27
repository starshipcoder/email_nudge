// La campagne « Responsables commerciaux » (stratégie, « La version Entreprise », rang 1 ; fondateur, 27/12 : « prépare
// l'envoi aux 30 pour le 05/01 ») : demander aux responsables commerciaux combien de personnes préparent des tournées
// dans leur équipe. Rien n'est vendu : l'offre d'équipe vient au deuxième échange, à qui répond (hephaistos, étude T1962, § 4,
// version 1 changée à la relecture d'un agent Fable neuf, 27/12 : « Vous avez essayé », vrai aussi pour qui n'ouvre plus
// l'app, et « combien de personnes », qui se répond d'un chiffre et ne suppose pas que le responsable fait des tournées).
// Rien ne part d'ici : le script compte, et avec --creer écrit la campagne en brouillon. Préparer et envoyer restent
// des clics dans l'onglet Campagnes. Pas de relance dans une campagne en toutes les langues : la relance du 12/01 est
// une seconde campagne au même public, qui écarte d'office qui a répondu.
// Usage : node mac/campagne-responsables.mjs            (le compte, en nombres seulement, lecture seule)
//         node mac/campagne-responsables.mjs --creer    (puis le brouillon, s'il n'existe pas déjà)
import { fileURLToPath } from 'node:url';

export const NOM_RESPONSABLES = 'Responsables commerciaux : combien dans l’équipe';

export const TEXTES_RESPONSABLES = {
  fr: { sujet: 'Votre équipe et Easy Way',
    corps: 'Bonjour,\n\nVous avez essayé Easy Way. Dans votre équipe, combien de personnes préparent des tournées ?\n\n{{signature}}' },
  en: { sujet: 'Your team and Easy Way',
    corps: 'Hello,\n\nYou tried Easy Way. On your team, how many people plan routes?\n\n{{signature}}' },
  de: { sujet: 'Ihr Team und Easy Way',
    corps: 'Guten Tag,\n\nSie haben Easy Way ausprobiert. Wie viele Personen in Ihrem Team planen Touren?\n\n{{signature}}' },
  es: { sujet: 'Su equipo y Easy Way',
    corps: 'Buenos días:\n\nHa probado Easy Way. En su equipo, ¿cuántas personas planifican rutas?\n\n{{signature}}' },
  it: { sujet: 'Il suo team ed Easy Way',
    corps: 'Buongiorno,\n\nha provato Easy Way. Nel suo team, quante persone pianificano i giri visite?\n\n{{signature}}' },
  pt: { sujet: 'Sua equipe e o Easy Way',
    corps: 'Olá,\n\nVocê testou o Easy Way. Na sua equipe, quantas pessoas planejam rotas?\n\n{{signature}}' },
};

export const CAMPAGNE_RESPONSABLES = {
  nom: NOM_RESPONSABLES, filtre: 'responsables', langue: 'toutes', textes: TEXTES_RESPONSABLES, relance_apres_jours: null,
  hypothese: 'Parmi les responsables commerciaux inscrits, au moins une entreprise a une équipe qui prépare des tournées et paierait des sièges sur facture, sans vue manager.',
  mesure: 'Les réponses, les « oui, une équipe », les devis demandés, signés et payés.',
  seuil: 'Au moins 1 pilote payé (3 sièges) ; moins de 3 réponses : le test n’a rien mesuré, on le dit.',
  lecture: '2027-02-09',
};

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { clientFirestore } = await import('./firestore.mjs');
  const { campagnes } = await import('./campagnes.mjs');
  const { usageDe } = await import('./serveur.mjs');
  const db = clientFirestore();
  const camp = campagnes(db, { porte: null, usageDe });
  const { membres, langues, ecartes } = await camp.apercuDe(CAMPAGNE_RESPONSABLES);
  console.log(`${membres} responsables concernés (${Object.entries(langues).sort().map(([l, n]) => `${l} ${n}`).join(', ') || 'aucun'}).`);
  console.log(`Écartés parce qu'ils ont déjà répondu : ${ecartes.questionnaire} au questionnaire de départ, ${ecartes.repondu} à un e-mail d'Iris.`);
  if (process.argv.includes('--creer')) {
    const deja = (await camp.liste()).find((c) => c.nom === NOM_RESPONSABLES && c.statut !== 'close');
    if (!deja) { await camp.creer(CAMPAGNE_RESPONSABLES); console.log('Campagne créée en brouillon : onglet Campagnes, « Préparer » puis « Envoyer les prêtes ».'); }
    else if (deja.statut === 'brouillon') { await camp.modifier(deja.id, CAMPAGNE_RESPONSABLES); console.log('Le brouillon existant a pris le nouveau texte.'); }
    else console.log(`La campagne est déjà « ${deja.statut} » : rien de changé.`);
  }
}
