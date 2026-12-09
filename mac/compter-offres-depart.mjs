// Combien d'e-mails de résiliation prêts ou reportés portent encore une offre (EW-105, fondateur, 09/12 : « un seul
// e-mail, sans offre, à chaque abonné payé qui résilie »). La passe suivante refait ceux qui gardent leur modèle ;
// ceux modifiés à la main, ou préparés sans leurs variables, restent bloqués par la porte jusqu'à correction.
// Firestore en lecture seule ; des comptes seulement, aucun identifiant ni adresse.
// Usage : node mac/compter-offres-depart.mjs
import { clientFirestore } from './firestore.mjs';
import { offreDansDepart } from './envoi.mjs';

const db = clientFirestore();
const c = { total: 0, offre: 0, passe: 0, main: 0, envoyees: 0 };
for (const a of (await db.lister('crm_actions')).filter((x) => x.type === 'resiliation')) {
  if (a.statut === 'envoyee' && offreDansDepart(a)) c.envoyees += 1;
  if (!['prete', 'reportee'].includes(a.statut)) continue;
  c.total += 1;
  if (!offreDansDepart(a)) continue;
  c.offre += 1;
  if (a.suite && !a.modifie_a_la_main && !a.a_retraduire) c.passe += 1; else c.main += 1;
}
console.log(`Résiliations prêtes ou reportées : ${c.total} ; avec offre : ${c.offre} (refaites à la passe : ${c.passe}, à corriger à la main : ${c.main}) ; déjà envoyées avec offre : ${c.envoyees}`);
