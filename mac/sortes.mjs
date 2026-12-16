// La table des sortes d'e-mail (bilan des e-mails d'Iris, 09/12) : une ligne par sorte. `regles` : ce que la règle unique
// (regle.mjs, `peutRecevoir`) vérifie pour elle, en plus de l'arrêt, du rebond et de l'adresse. `revenuecat` : l'abonnement
// est relu chez RevenueCat avant l'envoi (sans identifiant, elle ne part pas). `sans_ecart` : l'écart de 72 h ne la retient
// pas. `textes` : son texte se rend depuis le modèle à l'affichage et à l'envoi (modeles.mjs, `texteDe`). `echeance` : quand
// elle expire, comptée depuis `depuis`. Les chemins de préparation lisent ces lignes (preparer.mjs, contacter.mjs, bugs.mjs).
import { partSeule } from './auto.mjs';

const H = 3600000;
const JOUR = 24 * H;
export const SORTES = {
  // Fin d'essai entre 26 h et 60 h ; Apple peut prélever dans les 24 h avant la fin : il expire 24 h avant (bilan du 25/11).
  essai_j2: { nom: 'Rappel de fin d’essai', regles: ['test', 'abonnement'], revenuecat: true, sans_ecart: true, textes: true, fenetre: [26 * H, 60 * H], echeance: -24 * H, depuis: 'fin de l’essai' },
  // Seul un arrêt par la personne, préparé 24 h après l'arrêt (Q-EW-63), une fois par personne, pendant 7 jours.
  resiliation: { nom: 'Résiliation', regles: ['test', 'une_resiliation', 'abonnement'], revenuecat: true, textes: true, delai: 24 * H, echeance: 7 * JOUR, depuis: 'arrêt' },
  // Dès la passe qui suit l'annulation, sans attendre l'écart de 72 h (fondateur, 08/12).
  essai_annule: { nom: 'Essai annulé', regles: ['test', 'abonnement'], revenuecat: true, sans_ecart: true, textes: true, echeance: 7 * JOUR, depuis: 'annulation' },
  // Chaque adresse donnée dans les 72 h après l'inscription, une fois par personne (INT-EW-9, BUG-EW-15, BUG-EW-18).
  bienvenue: { nom: 'Bienvenue', regles: ['test', 'deja_contacte', 'parti', 'ancien'], textes: true, echeance: 72 * H, depuis: 'inscription' },
  // À J2, à qui n'a encore ajouté aucun client ; J4 au plus tard (EW-72).
  premiers_clients: { nom: 'Premiers clients (J2)', regles: ['test', 'clients', 'parti', 'rappel_proche', 'ancien', 'abonnement'], textes: true, delai: 48 * H, echeance: 4 * JOUR, depuis: 'inscription' },
  // Inscrit depuis 1 à 14 jours sans avoir fini l'onboarding, ni essai ni abonnement ; 7 jours pour partir (EW-46, BUG-EW-14).
  onboarding: { nom: 'Onboarding abandonné', regles: ['onboarding_fini', 'ancien', 'abonnement'], revenuecat: true, textes: true, fenetre: [1 * JOUR, 14 * JOUR], echeance: 7 * JOUR, depuis: 'préparation' },
  // Dès que la version qui corrige son bug est en vente sur son store ; 30 jours pour partir.
  bug_corrige: { nom: 'Bug corrigé', regles: [], sans_ecart: true, textes: true, echeance: 30 * JOUR, depuis: 'préparation' },
  // Les campagnes : texte écrit par le fondateur, public relu juste avant chaque envoi (EW-104, BUG-EW-25) ; les commerciaux partis, jamais
  // à qui a déjà répondu (EW-98).
  campagne: { nom: 'Campagne', regles: ['public', 'deja_repondu', 'abonnement'], echeance: 30 * JOUR, depuis: 'préparation' },
  campagne_relance: { nom: 'Relance de campagne', regles: ['public', 'repondu', 'deja_repondu', 'abonnement'], depuis: 'envoi' },
};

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

// Ce qui sonne : ce qui attend le fondateur. Ni une sorte en essai (elle ne part pas), ni, l'envoi automatique allumé, ce
// qui part seul (fondateur, 16/12 : une bienvenue créée la nuit sonnait en attendant 8 h).
export const actionsQuiSonnent = (actions, reglages) => {
  const auto = reglages?.envoi_auto === true && reglages.envois_coupes === false;
  return actions.filter((a) => !enEssai(reglages, a.type) && !(auto && partSeule(a)));
};
