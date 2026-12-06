// Combien de résiliés payés passés sont partis juste après leur 1er débit, et, parmi eux, combien avaient utilisé
// l'app pendant l'essai (Q-EW-69). Toute la base Mixpanel du Mac, en lecture seule, sans réseau ; des comptes
// seulement, aucun identifiant. Usage : node mac/compter-premier-debit.mjs
import { SEUIL_PREMIER_DEBIT_H, aUtiliseEssai, abonnementDe, departApresPremierDebit, fermerSources, ouvrirSources, personneDe, usagePendantEssai } from './dossier.mjs';

const sources = await ouvrirSources();
try {
  const mp = sources.mixpanel;
  if (!mp) throw new Error('base Mixpanel du Mac absente');
  // Un arrêt par la personne d'un abonnement payé, comme dans la préparation (preparer.mjs, candidats).
  const arrets = mp.prepare(`SELECT p.temps, e.proprietes FROM propres p JOIN evenements e ON e.id = p.id
    WHERE p.nom = 'rc_cancellation_event' AND p.a_exclure = '' ORDER BY p.temps`).all()
    .map((r) => ({ temps: r.temps * 1000, p: JSON.parse(r.proprietes) }))
    .filter((a) => a.p.cancel_reason === 'UNSUBSCRIBE' && (a.p.period_type ?? 'NORMAL') === 'NORMAL' && a.p.original_app_user_id);
  const c = { resilies: arrets.length, apres_premier_debit: 0, avec_usage: 0, sans_usage: 0, non_relies: 0 };
  const parMois = new Map();
  for (const a of arrets) {
    const rc = String(a.p.original_app_user_id);
    const ab = abonnementDe(mp, rc);
    if (!departApresPremierDebit(ab, a.temps)) continue;
    c.apres_premier_debit += 1;
    const personne = personneDe(sources, rc);
    const essai = usagePendantEssai(mp, personne, ab);
    const cote = personne === rc && !(essai?.jours_actifs) ? 'non_relies' : aUtiliseEssai(essai) ? 'avec_usage' : 'sans_usage';
    c[cote] += 1;
    const mois = new Date(a.temps).toISOString().slice(0, 7);
    const m = parMois.get(mois) ?? { avec_usage: 0, sans_usage: 0, non_relies: 0 };
    m[cote] += 1; parMois.set(mois, m);
  }
  console.log(`Base jusqu'au ${sources.fin ? new Date(sources.fin * 1000).toISOString().slice(0, 16) : '?'} (UTC)`);
  console.log(`Résiliés payés (arrêt par la personne) : ${c.resilies}`);
  console.log(`Partis moins de ${SEUIL_PREMIER_DEBIT_H} h après leur 1er débit, venu d'un essai : ${c.apres_premier_debit}`);
  console.log(`  ont utilisé l'app pendant l'essai (1 tournée, ou 2 jours actifs) : ${c.avec_usage} -> reçoivent l'e-mail`);
  console.log(`  ne l'ont pas utilisée : ${c.sans_usage} -> rien`);
  console.log(`  pas reliés à Mixpanel : ${c.non_relies} -> e-mail préparé avec un point à vérifier`);
  console.log('Par mois :', JSON.stringify([...parMois]));
} finally { fermerSources(sources); }
