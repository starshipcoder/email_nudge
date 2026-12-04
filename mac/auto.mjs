// L'envoi automatique (fondateur, 04/12 : « automatiser l'envoi d'e-mails pour que je n'aie pas à m'en occuper »).
// À chaque passe, les e-mails automatiques prêts partent par la porte d'envoi, qui garde toutes ses règles (envois
// coupés, sorte en essai, désinscrits, 72 h, plafond du jour, abonnement relu chez RevenueCat). Éteint par défaut :
// le réglage envoi_auto l'allume. Une plainte pour courrier indésirable, ou trois rebonds dans une passe, l'éteint seul.
// Ne partent jamais seuls : une campagne (son clic), une demande d'avis, une action « à vérifier » ou à retraduire.
export const SORTES_ENVOI_AUTO = ['essai_j2', 'resiliation', 'essai_annule', 'bienvenue', 'onboarding', 'gros', 'campagne_relance'];
const ARRET = new Set(['envois coupés', 'plafond du jour']);

export async function envoisAuto({ db, envoyer, livraison = null, maintenant = () => new Date() }) {
  const reglages = (await db.lire('crm_reglages', 'general')) ?? {};
  if (reglages.envoi_auto !== true) return { actif: false };
  const coupe = livraison?.plaintes > 0 ? `${livraison.plaintes} plainte(s) pour courrier indésirable`
    : livraison?.rebonds >= 3 ? `${livraison.rebonds} rebonds dans une passe` : null;
  if (coupe) {
    await db.ecrire('crm_reglages', 'general', { envoi_auto: false, envoi_auto_coupe: coupe, maj_le: maintenant() });
    await db.ajouter('crm_journal', { le: maintenant(), quoi: `envoi automatique coupé : ${coupe}`, rc: null });
    return { actif: false, coupe };
  }
  const pretes = (await db.lister('crm_actions'))
    .filter((a) => a.statut === 'prete' && SORTES_ENVOI_AUTO.includes(a.type) && !a.a_verifier && !a.a_retraduire)
    .sort((a, b) => String(a.echeance ?? '9999').localeCompare(String(b.echeance ?? '9999')) || a.id.localeCompare(b.id));
  let envoyes = 0; let bloques = 0; let restants = 0;
  for (const [i, a] of pretes.entries()) {
    const r = await envoyer(a);
    if (r.statut === 'envoye') envoyes += 1;
    else if (r.statut === 'bloquee' && ARRET.has(r.raison)) { restants = pretes.length - i; break; }
    else bloques += 1;
  }
  return { actif: true, envoyes, bloques, restants };
}
