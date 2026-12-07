// Combien de bienvenues prêtes ou reportées visent une personne déjà contactée ou partie (BUG-EW-18) : la passe
// suivante les fera expirer. Firestore en lecture seule ; des comptes seulement, aucun identifiant.
// Usage : node mac/compter-bienvenues.mjs
import { clientFirestore } from './firestore.mjs';
import { cleUtilisateur } from './envoi.mjs';
import { raisonSansBienvenue } from './preparer.mjs';

const db = clientFirestore();
const users = new Map((await db.lister('users', ['churned_at'])).map((u) => [cleUtilisateur(u.id), u]));
const fiches = new Map((await db.lister('crm_fiches')).map((f) => [f.id, f]));
const actions = await db.lister('crm_actions');
const c = { total: 0, 'déjà contacté': 0, parti: 0, garder: 0 };
for (const a of actions.filter((x) => x.type === 'bienvenue' && ['prete', 'reportee'].includes(x.statut) && x.user_id)) {
  const cle = cleUtilisateur(a.user_id);
  const raison = raisonSansBienvenue(users.get(cle) ?? { id: a.user_id }, { fiche: fiches.get(cle) ?? {}, actions });
  c.total += 1;
  c[raison ?? 'garder'] += 1;
}
console.log(`Bienvenues prêtes ou reportées : ${c.total} ; déjà contacté : ${c['déjà contacté']} ; parti : ${c.parti} ; gardées : ${c.garder}`);
