// Combien de bienvenues et de relances d'onboarding, prêtes ou passées, visent un ancien utilisateur qui a recréé un
// compte (BUG-EW-15). Firestore et la base Mixpanel du Mac, en lecture seule ; des comptes seulement, aucun identifiant.
// Usage : node mac/compter-anciens.mjs
import { clientFirestore } from './firestore.mjs';
import { ancienUtilisateur, dossierDe, fermerSources, ouvrirSources } from './dossier.mjs';

const db = clientFirestore();
const users = new Map((await db.lister('users', ['revenuecat_id', 'created_at'])).map((u) => [u.id, u]));
const actions = (await db.lister('crm_actions')).filter((a) => ['bienvenue', 'onboarding'].includes(a.type));
const sources = await ouvrirSources();
try {
  const c = {};
  for (const a of actions) {
    const u = users.get(a.user_id);
    const d = u?.revenuecat_id ? dossierDe({ rc: u.revenuecat_id, sources, user: u }) : null;
    const cote = !d || d.lie === false ? 'non_relie' : ancienUtilisateur(d, u) ? 'ancien' : 'nouveau';
    const cle = `${a.type} ${a.statut}`;
    c[cle] ??= { ancien: 0, nouveau: 0, non_relie: 0 };
    c[cle][cote] += 1;
  }
  console.log(`Base jusqu'au ${sources.fin ? new Date(sources.fin * 1000).toISOString().slice(0, 16) : '?'} (UTC)`);
  for (const [cle, v] of Object.entries(c).sort()) console.log(`${cle} : ${v.ancien} anciens, ${v.nouveau} nouveaux, ${v.non_relie} non reliés à Mixpanel`);
} finally { fermerSources(sources); }
