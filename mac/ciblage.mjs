// EW-104 : les e-mails comparés au statut réel des personnes, en comptes (cadrage hephaistos
// research/etudes/cadrage-iris-email-contre-statut-2026-12-09.md, § 3). Le statut se calcule ici, à part des filtres des
// campagnes, pour ne pas valider une règle par elle-même. Rien n'est écrit ni envoyé ; aucune adresse ni identifiant ne
// sort d'ici : des sortes, des noms de campagne, des statuts et des nombres. Le script : compter-ciblage.mjs.
const JOUR = 86400000;

export const ABONNEMENTS = ['payant', 'essai', 'parti', 'aucun'];
export const USAGES = ['nouveau', 'jamais_servi', 'regulier', 'en_pause', 'endormi', 'illisible'];

// L'abonnement, lu sur la fiche Firebase et dans la base Mixpanel seulement (aucun appel RevenueCat).
export function abonnementDe(etat, ab) {
  if (etat === 'payant' || (ab?.premier_paiement && !ab.resilie_le)) return 'payant';
  if (etat === 'essai') return 'essai';
  if (etat === 'parti' || ab?.resilie_le) return 'parti';
  return 'aucun';
}

// L'usage au jour `quand`, le premier qui va : nouveau (inscrit depuis moins de 7 jours), jamais servi (aucune tournée),
// régulier (actif depuis 7 jours au plus), en pause (8 à 30 jours), endormi (plus de 30), illisible (personne non
// reliée, ou base Mixpanel qui ne couvre pas ce jour).
export function usageAu({ lisible, inscrit_le: inscrit, tournees, dernier_jour: dernier, quand }) {
  const t = new Date(quand).getTime();
  if (inscrit && t - new Date(inscrit).getTime() < 7 * JOUR) return 'nouveau';
  if (!lisible) return 'illisible';
  if (!tournees) return 'jamais_servi';
  if (!dernier) return 'endormi';
  const j = (t - new Date(`${dernier}T12:00:00Z`).getTime()) / JOUR;
  return j <= 7 ? 'regulier' : j <= 30 ? 'en_pause' : 'endormi';
}

export const nomStatut = (s) => `${s.abonnement} · ${s.usage.replace('_', ' ')}`;

const tout = () => true;
const ab = (...l) => (s) => l.includes(s.abonnement);
const us = (...l) => (s) => l.includes(s.usage);
// Pour qui chaque texte est écrit. Une case hors de son public est un e-mail mal ciblé ; « illisible » n'est jamais
// compté fautif. Une sorte ou un filtre ajouté sans sa ligne ici sort « non déclaré » dans le tableau.
export const POUR_QUI = {
  essai_j2: { texte: 'en essai', colle: ab('essai') },
  resiliation: { texte: 'payant qui a résilié', colle: ab('payant', 'parti') },
  essai_annule: { texte: 'essai annulé', colle: ab('essai', 'aucun', 'parti') },
  bienvenue: { texte: 'nouveau', colle: us('nouveau') },
  premiers_clients: { texte: 'nouveau, sans abonnement payé', colle: (s) => s.usage === 'nouveau' && s.abonnement !== 'payant' },
  onboarding: { texte: 'sans abonnement, nouveau ou jamais servi', colle: (s) => s.abonnement === 'aucun' && ['nouveau', 'jamais_servi'].includes(s.usage) },
  bug_corrige: { texte: 'tous', colle: tout },
  // Les campagnes, par leur filtre.
  'campagne:payants': { texte: 'payant', colle: ab('payant') },
  'campagne:essais': { texte: 'en essai', colle: ab('essai') },
  'campagne:actifs_30j': { texte: 'payant ou essai, ou actif depuis 30 jours', colle: (s) => ab('payant', 'essai')(s) || us('regulier', 'en_pause', 'nouveau')(s) },
  'campagne:commerciaux_recents': { texte: 'payant, ou actif depuis 30 jours', colle: (s) => s.abonnement === 'payant' || us('regulier', 'en_pause', 'nouveau')(s) },
  'campagne:commerciaux_actifs': { texte: 'régulier (actif depuis 7 jours, au moins une tournée)', colle: us('regulier') },
  'campagne:actifs_mixpanel': { texte: 'actif depuis 30 jours, ou payant', colle: (s) => s.abonnement === 'payant' || us('regulier', 'en_pause')(s) },
  'campagne:commerciaux_partis_essai': { texte: 'essai fini sans payer, plus actif', colle: (s) => ['aucun', 'parti'].includes(s.abonnement) && us('en_pause', 'endormi')(s) },
  'campagne:commerciaux_partis': { texte: 'pas payant, plus actif depuis 30 jours (au moins une tournée)', colle: (s) => s.abonnement !== 'payant' && us('endormi')(s) },
  'campagne:responsables': { texte: 'a essayé l’app, quel que soit son usage depuis', colle: () => true },
  'campagne:responsables_relance': { texte: 'a reçu l’e-mail aux responsables sans répondre', colle: () => true },
};
export const cleTexte = (e) => (['campagne', 'campagne_relance'].includes(e.type) ? `campagne:${e.filtre}` : e.type);
const verdict = (e) => {
  if (e.statut.usage === 'illisible') return 'illisible';
  const p = POUR_QUI[cleTexte(e)];
  if (!p) return 'non_declare';
  return p.colle(e.statut) ? 'juste' : 'mal_cible';
};

// Tableau 1. emails : [{ type, filtre, campagne (son nom), moment : 'prêt' | 'envoyé', statut }].
// Une ligne par sorte ou campagne, premier envoi et relance séparés, et ses comptes par statut.
export function tableauEmails(emails) {
  const lignes = new Map();
  for (const e of emails) {
    const nom = e.type === 'campagne' ? `campagne « ${e.campagne ?? e.filtre} »`
      : e.type === 'campagne_relance' ? `relance « ${e.campagne ?? e.filtre} »` : e.type;
    const l = lignes.get(nom) ?? { nom, pour: POUR_QUI[cleTexte(e)]?.texte ?? 'non déclaré', pret: 0, envoye: 0, mal_cible: 0, illisible: 0, statuts: {} };
    l[e.moment === 'envoyé' ? 'envoye' : 'pret'] += 1;
    const v = verdict(e);
    if (v === 'mal_cible') l.mal_cible += 1;
    if (v === 'illisible') l.illisible += 1;
    const k = nomStatut(e.statut);
    l.statuts[k] ??= { n: 0, faute: v === 'mal_cible' };
    l.statuts[k].n += 1;
    lignes.set(nom, l);
  }
  return [...lignes.values()].sort((a, b) => b.mal_cible - a.mal_cible || a.nom.localeCompare(b.nom));
}

// Tableau 2. personnes : [{ statut, silence : null | 'désinscrit' | ... }] (actives sur 90 jours) ;
// prepares : [{ statut }] (e-mails préparés depuis 7 jours). Un statut peuplé sans aucun e-mail est un trou possible ;
// les silences voulus sont comptés à part, pas comme trous.
export function tableauStatuts(personnes, prepares) {
  const parStatut = new Map(); const silences = {};
  for (const p of personnes) {
    if (p.silence) { silences[p.silence] = (silences[p.silence] ?? 0) + 1; continue; }
    const k = nomStatut(p.statut);
    const l = parStatut.get(k) ?? { statut: k, personnes: 0, emails: 0 };
    l.personnes += 1; parStatut.set(k, l);
  }
  for (const e of prepares) {
    const k = nomStatut(e.statut);
    const l = parStatut.get(k) ?? { statut: k, personnes: 0, emails: 0 };
    l.emails += 1; parStatut.set(k, l);
  }
  const lignes = [...parStatut.values()].map((l) => ({ ...l, trou: l.personnes > 0 && l.emails === 0 && !l.statut.endsWith('illisible') }))
    .sort((a, b) => Number(b.trou) - Number(a.trou) || b.personnes - a.personnes);
  return { lignes, silences };
}

// Le texte lu à la revue du lundi : des nombres, des sortes, des noms de campagne, rien d'une personne.
export function texteCiblage({ emails, statuts, baseJusqua = null, le = new Date() }) {
  const l = [`Ciblage des e-mails d'Iris, le ${new Date(le).toISOString().slice(0, 10)} ; base Mixpanel jusqu'au ${baseJusqua ? String(baseJusqua).slice(0, 16) : '?'} (UTC).`, ''];
  l.push('1. E-mails prêts (même anciens) et envoyés depuis 7 jours, par sorte ou campagne × statut réel. « ! » : le texte ne colle pas au statut.');
  if (!emails.length) l.push('  aucun');
  for (const e of emails) {
    l.push(`  ${e.nom} (écrit pour : ${e.pour}) : ${e.pret} prêt(s), ${e.envoye} envoyé(s) ; mal ciblés ${e.mal_cible}${e.illisible ? `, illisibles ${e.illisible}` : ''}`);
    l.push(`    ${Object.entries(e.statuts).sort((a, b) => b[1].n - a[1].n).map(([k, v]) => `${v.faute ? '!' : ''}${k} ${v.n}`).join(' ; ')}`);
  }
  l.push('', '2. Inscrits actifs sur 90 jours et e-mails préparés depuis 7 jours, par statut. « TROU ? » : un statut peuplé sans aucun e-mail.');
  for (const s of statuts.lignes) l.push(`  ${s.trou ? 'TROU ? ' : ''}${s.statut} : ${s.personnes} personne(s), ${s.emails} e-mail(s)`);
  const sil = Object.entries(statuts.silences);
  l.push(`  Silences voulus, à part : ${sil.length ? sil.map(([k, n]) => `${k} ${n}`).join(' ; ') : 'aucun'}`);
  const fautes = emails.reduce((a, e) => a + e.mal_cible, 0);
  l.push('', `En tout : ${fautes} e-mail(s) mal ciblé(s), ${statuts.lignes.filter((s) => s.trou).length} trou(s) possible(s).`);
  return l.join('\n');
}
