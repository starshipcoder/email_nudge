// Combien de relances d'onboarding prêtes ou reportées visent une personne qui a fini l'onboarding depuis, d'après sa
// fiche Firebase (BUG-EW-14) : la passe suivante les fera expirer, et la porte les refuse déjà au clic. Firestore en
// lecture seule, rien n'est écrit ni envoyé ; des comptes seulement, aucun identifiant.
// Usage : node mac/compter-onboardings.mjs
import { clientFirestore } from './firestore.mjs';
import { cleUtilisateur } from './envoi.mjs';
import { raisonSansRelanceOnboarding } from './contacter.mjs';

const db = clientFirestore();
const users = new Map((await db.lister('users', ['onboarding_complete'])).map((u) => [cleUtilisateur(u.id), u]));
const actions = (await db.lister('crm_actions')).filter((a) => a.type === 'onboarding' && a.user_id);
const c = { attente: 0, fini: 0, sansFiche: 0, envoyees: 0, expirees: 0 };
for (const a of actions) {
  if (a.statut === 'envoyee') c.envoyees += 1;
  if (a.statut === 'expiree') c.expirees += 1;
  if (!['prete', 'reportee'].includes(a.statut)) continue;
  c.attente += 1;
  const u = users.get(cleUtilisateur(a.user_id));
  if (!u) c.sansFiche += 1;
  else if (raisonSansRelanceOnboarding(u)) c.fini += 1;
}
console.log(`Relances d'onboarding prêtes ou reportées : ${c.attente} ; onboarding fini depuis : ${c.fini} ; sans fiche : ${c.sansFiche}`);
console.log(`Déjà envoyées : ${c.envoyees} ; expirées : ${c.expirees}`);
