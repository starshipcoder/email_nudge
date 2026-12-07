// EW-95 (fondateur, 07/12 : « il faut que tu sois capable de corriger les messages que tu me proposes d'envoyer ») :
// quand un modèle d'e-mail change, les e-mails déjà préparés dans « Aujourd'hui » suivent. À chaque passe (et donc au
// démarrage du service), le sujet, le corps et la traduction française de chaque action prête ou reportée d'une sorte à
// modèle sont refaits depuis le modèle actuel, avec les variables gardées sur l'action. Rien ne part d'ici : seul le
// texte change, ni le statut, ni l'échéance, ni un point à vérifier.
// Jamais touchée : une action dont le fondateur a modifié le texte (`modifie_a_la_main`, posé par `suivi().modifierTexte`)
// ou la traduction (`a_retraduire`), une action envoyée, ignorée, expirée ou close.
import { jourFin, rendreAvecTraduction } from './modeles.mjs';
import { texteDepart, texteEssaiAnnule } from './brouillons.mjs';
import { texteOnboarding } from './contacter.mjs';

export const SORTES_A_MODELE = ['bienvenue', 'premiers_clients', 'essai_j2', 'essai_annule', 'resiliation', 'onboarding'];
const STATUTS = ['prete', 'reportee'];

// Le texte que donnerait le modèle actuel, ou null si l'action ne garde pas ses variables (créée avant EW-95).
export function texteDuModele(a, signature) {
  if (!a.langue || !signature) return null;
  switch (a.type) {
    // Avant EW-91, une seule bienvenue : sans `modele`, c'est `bienvenue`.
    case 'bienvenue': return rendreAvecTraduction(a.modele ?? 'bienvenue', a.langue, () => ({ signature }));
    case 'premiers_clients': return rendreAvecTraduction('premiers_clients', a.langue, () => ({ signature }));
    case 'essai_j2': {
      if (!a.fin) return null;
      return rendreAvecTraduction('essai_j2', a.langue, (lg) => ({ jour_fin: jourFin(a.fin, lg, a.fuseau_pays ?? null), signature }));
    }
    case 'essai_annule': return a.suite ? texteEssaiAnnule(a.suite === 'aucune' ? null : a.suite, a.langue, signature) : null;
    case 'resiliation': return a.suite ? texteDepart(a.suite === 'aucune' ? null : a.suite, a.langue, signature) : null;
    case 'onboarding': return texteOnboarding(a.langue, signature);
    default: return null;
  }
}

const memeTexte = (x, y) => (x?.sujet ?? null) === (y?.sujet ?? null) && (x?.corps ?? null) === (y?.corps ?? null);

// Une passe : refait les textes qui ont changé, note au journal combien. Retourne { refaites, sans_variables, erreurs }.
export async function remettreAJour({ db, maintenant = new Date() }) {
  const { signature } = (await db.lire('crm_reglages', 'general')) ?? {};
  if (!signature) return { refaites: 0, raison: 'signature à régler' };
  let refaites = 0; let sansVariables = 0; let erreurs = 0;
  for (const a of await db.lister('crm_actions')) {
    if (!STATUTS.includes(a.statut) || !SORTES_A_MODELE.includes(a.type) || a.modifie_a_la_main || a.a_retraduire) continue;
    let neuf;
    try { neuf = texteDuModele(a, signature); } catch { erreurs += 1; continue; }
    if (!neuf) { sansVariables += 1; continue; }
    const traduction = neuf.traduction_fr ?? null;
    if (memeTexte(a, neuf) && memeTexte(a.traduction_fr, traduction)) continue;
    await db.ecrire('crm_actions', a.id, { sujet: neuf.sujet, corps: neuf.corps, ...(traduction ? { traduction_fr: traduction } : {}),
      texte_refait_le: maintenant, maj_le: maintenant });
    refaites += 1;
  }
  if (refaites) {
    await db.ajouter('crm_journal', { le: maintenant, quoi: `${refaites} e-mail${refaites > 1 ? 's' : ''} préparé${refaites > 1 ? 's' : ''} remis au texte actuel de son modèle`, rc: null });
  }
  return { refaites, ...(sansVariables ? { sans_variables: sansVariables } : {}), ...(erreurs ? { erreurs } : {}) };
}

