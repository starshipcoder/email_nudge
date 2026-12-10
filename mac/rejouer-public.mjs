// EW-104 : le rejeu de la relecture du public des campagnes sur la vraie base, sans rien écrire ni envoyer : combien
// d'actions de campagne prêtes ou reportées la passe ferait expirer, par raison, et combien attendraient « C'est vérifié ».
// À lancer en session avant de relancer le service d'Iris, pour régler ACTIF_DEPUIS_JOURS (campagnes.mjs) sur ces comptes.
// Des nombres seulement, jamais une adresse ni un identifiant. Usage : node mac/rejouer-public.mjs
import { clientFirestore } from './firestore.mjs';
import { campagnes, ACTIF_DEPUIS_JOURS, TOURNEES_MIN } from './campagnes.mjs';
import { usageDe } from './serveur.mjs';

const db = clientFirestore();
const actions = (await db.lister('crm_actions')).filter((a) => ['campagne', 'campagne_relance'].includes(a.type) && ['prete', 'reportee'].includes(a.statut));
const parType = (t) => actions.filter((a) => a.type === t).length;
console.log(`Seuils : actif depuis ${ACTIF_DEPUIS_JOURS} jours au plus, ${TOURNEES_MIN} tournée(s) au moins.`);
console.log(`Ouvertes : ${parType('campagne')} premier(s) envoi(s), ${parType('campagne_relance')} relance(s).`);
// Une porte absente : le rejeu ne peut rien envoyer.
const r = await campagnes(db, { porte: null, usageDe }).relire({ simuler: true });
console.log(`Relues : ${r.relues} ; sortiraient du public : ${r.expirees} ; à vérifier (usage illisible) : ${r.a_verifier} ; point levé : ${r.levees}`);
for (const [raison, n] of Object.entries(r.raisons ?? {})) console.log(`  ${raison} : ${n}`);
process.exit(0);
