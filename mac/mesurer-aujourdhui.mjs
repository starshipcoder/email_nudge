// Ce que coûte « Aujourd'hui » sur la vraie base (BUG-EW-16) : l'ancienne lecture complète face à la lecture filtrée.
// Des nombres et des durées seulement, aucune adresse ni aucun texte. Lecture seule. Usage : node mac/mesurer-aujourdhui.mjs
import { clientFirestore } from './firestore.mjs';
import { suivi } from './suivi.mjs';

const db = clientFirestore();
await db.lister('crm_reglages'); // le jeton gcloud est demandé une fois, hors mesure
const chrono = async (quoi) => { const t = performance.now(); const r = await quoi(); return [r, Math.round(performance.now() - t)]; };

const [toutesActions, msActions] = await chrono(() => db.lister('crm_actions'));
const [tousMessages, msMessages] = await chrono(() => db.lister('crm_messages'));
const avant = suivi({ ...db, chercher: undefined });
const apres = suivi(db);
const [[a1, r1], msAvant] = await chrono(() => Promise.all([avant.aujourdhui(), avant.reponses()]));
const [[a2, r2], msApres] = await chrono(() => Promise.all([apres.aujourdhui(), apres.reponses()]));
const memes = JSON.stringify([a1, r1]) === JSON.stringify([a2, r2]);

console.log(`crm_actions : ${toutesActions.length} documents (${msActions} ms à tout relire)`);
console.log(`crm_messages : ${tousMessages.length} documents (${msMessages} ms à tout relire)`);
console.log(`Aujourd'hui avant : ${msAvant} ms ; après : ${msApres} ms ; ${a2.length} actions, ${r2.length} réponses ; même liste : ${memes ? 'oui' : 'NON'}`);
