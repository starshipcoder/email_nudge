// INT-EW-94 : chaque sorte d'e-mail automatique se met « en essai » tant que le fondateur n'est pas satisfait du texte.
// En essai, elle se prépare dans Aujourd'hui sur de vraies personnes et « M'envoyer un essai » marche, mais la porte
// d'envoi refuse de l'envoyer à la personne, et elle ne fait pas sonner l'alerte du téléphone.
export const SORTES_AUTO = ['essai_j2', 'resiliation', 'essai_annule', 'bienvenue', 'premiers_clients', 'onboarding'];
export const EN_ESSAI_PAR_DEFAUT = ['bienvenue', 'premiers_clients'];
// Une sorte ajoutée après la première écriture des réglages n'est pas dans la liste `en_essai` déjà gardée : elle y
// serait « rendue aux utilisateurs » sans le oui du fondateur. Elle reste donc en essai tant qu'il ne l'a pas rendue
// lui-même depuis les Réglages (`rendues`, écrit par suivi().changerReglage). EW-72 : l'e-mail des premiers clients.
export const NOUVELLES_EN_ESSAI = ['premiers_clients'];

export function listeEnEssai(reglages) {
  const base = Array.isArray(reglages?.en_essai) ? reglages.en_essai : EN_ESSAI_PAR_DEFAUT;
  const rendues = Array.isArray(reglages?.rendues) ? reglages.rendues : [];
  return [...new Set([...base, ...NOUVELLES_EN_ESSAI.filter((t) => !rendues.includes(t))])];
}
export const enEssai = (reglages, type) => listeEnEssai(reglages).includes(type);

// Ce qui peut sonner sur le téléphone : une sorte en essai ne part pas, elle ne sonne donc pas.
export const actionsQuiSonnent = (actions, reglages) => actions.filter((a) => !enEssai(reglages, a.type));
