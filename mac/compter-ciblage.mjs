// EW-104 : les e-mails d'Iris comparés au statut réel des personnes, lu à la revue du lundi (cadrage hephaistos
// research/etudes/cadrage-iris-email-contre-statut-2026-12-09.md, § 3). Firestore et la base Mixpanel du Mac en lecture
// seule, aucun appel RevenueCat ; rien n'est écrit ni envoyé ; des comptes seulement, jamais une adresse ni un identifiant.
// Usage : node mac/compter-ciblage.mjs
import { clientFirestore } from './firestore.mjs';
import { adressesArretees, cleAdresse, cleUtilisateur } from './envoi.mjs';
import { CHAMPS_USERS, ligneUtilisateur } from './suivi.mjs';
import { PAS_USAGE, abonnementDe as abonnementMixpanel, dossierDe, fermerSources, ouvrirSources, personneDe } from './dossier.mjs';
import { ecarteeDeLaBienvenue } from './premiers-clients.mjs';
import { estGros } from './contacter.mjs';
import { abonnementDe, tableauEmails, tableauStatuts, texteCiblage, usageAu } from './ciblage.mjs';

const JOUR = 86400000;
const maintenant = new Date();
const t = maintenant.getTime();
const db = clientFirestore();
const [users, actions, envois, camps, fiches, reglages, groupes] = await Promise.all([db.lister('users', CHAMPS_USERS), db.lister('crm_actions'),
  db.lister('crm_envois'), db.lister('crm_campagnes'), db.lister('crm_fiches'), db.lire('crm_reglages', 'general'), db.lister('crm_groupes')]);
const groupeGarde = new Map(groupes.map((g) => [g.id, g]));
const parId = new Map(users.map((u) => [u.id, u]));
const nomCampagne = new Map(camps.map((c) => [c.id, c.nom]));
const sources = await ouvrirSources(undefined, { attendreIndex: true });
try {
  const mp = sources.mixpanel;
  const fin = sources.fin ? sources.fin * 1000 : null;
  // Le statut d'une personne au jour `quand` : l'abonnement d'aujourd'hui (fiche et Mixpanel), l'usage jusqu'à ce jour.
  const statutAu = (u, quand) => {
    const l = ligneUtilisateur(u);
    const q = new Date(quand).getTime();
    if (!mp || !l.rc) return { abonnement: abonnementDe(l.etat, null), usage: usageAu({ lisible: false, inscrit_le: l.inscrit_le, quand }) };
    const personne = personneDe(sources, l.rc);
    const jour = new Date(q).toISOString().slice(0, 10);
    const dernier = mp.prepare(`SELECT max(jour) j FROM propres WHERE utilisateur = ? AND a_exclure = '' AND ${PAS_USAGE} AND jour <= ?`).get(personne, jour)?.j ?? null;
    const tournees = mp.prepare(`SELECT count(*) n FROM propres WHERE utilisateur = ? AND a_exclure = '' AND nom = 'Action-startRoute' AND temps <= ?`).get(personne, Math.floor(q / 1000))?.n ?? 0;
    const lisible = (personne !== l.rc || Boolean(dernier)) && Boolean(fin) && fin >= q - 36 * 3600000;
    return { abonnement: abonnementDe(l.etat, abonnementMixpanel(mp, l.rc)),
      usage: usageAu({ lisible, inscrit_le: l.inscrit_le, tournees, dernier_jour: dernier, quand }) };
  };
  const statutsDuJour = new Map();
  const statutDuJour = (u) => {
    if (!statutsDuJour.has(u.id)) statutsDuJour.set(u.id, statutAu(u, maintenant));
    return statutsDuJour.get(u.id);
  };

  // Tableau 1 : les e-mails prêts (même anciens) et ceux envoyés depuis 7 jours, au statut du jour d'envoi.
  const avecCampagne = (a) => ({ type: a.type, filtre: a.filtre ?? camps.find((c) => c.id === a.campagne_id)?.filtre ?? null, campagne: nomCampagne.get(a.campagne_id) ?? null });
  const emails = [];
  for (const a of actions.filter((x) => ['prete', 'reportee'].includes(x.statut))) {
    const u = parId.get(a.user_id);
    if (u && !u.is_test_user) emails.push({ ...avecCampagne(a), moment: 'prêt', statut: statutDuJour(u) });
  }
  const actionsParId = new Map(actions.map((a) => [a.id, a]));
  for (const e of envois.filter((x) => x.statut === 'envoye' && x.le && t - new Date(x.le).getTime() <= 7 * JOUR)) {
    const a = actionsParId.get(e.id); const u = a && parId.get(a.user_id);
    if (u && !u.is_test_user) emails.push({ ...avecCampagne(a), moment: 'envoyé', statut: statutAu(u, e.le) });
  }

  // Tableau 2 : les inscrits actifs sur 90 jours (ou inscrits depuis), et les e-mails préparés depuis 7 jours.
  const arretees = await adressesArretees(db, fiches);
  const desinscrits = new Set(fiches.filter((f) => f.desinscrit).map((f) => f.id));
  const oublies = new Set(actions.filter((a) => a.type === 'resiliation' && a.statut === 'sans_envoi').map((a) => a.user_id));
  const personnes = [];
  for (const u of users.filter((x) => !x.is_test_user)) {
    const l = ligneUtilisateur(u);
    const d = mp && l.rc ? dossierDe({ rc: l.rc, sources, maintenant }) : null;
    const recent = (d?.usage.dernier_jour && t - new Date(`${d.usage.dernier_jour}T12:00:00Z`).getTime() <= 90 * JOUR)
      || (l.inscrit_le && t - new Date(l.inscrit_le).getTime() <= 90 * JOUR);
    if (!recent) continue;
    const silence = desinscrits.has(cleUtilisateur(u.id)) || arretees.has(cleAdresse(u.id)) ? 'désinscrits ou adresse arrêtée'
      : ecarteeDeLaBienvenue(groupeGarde.get(cleUtilisateur(u.id)), reglages, l.inscrit_le) ? 'groupe sans e-mail, écartés avant la bienvenue pour tous (EW-156)'
        : oublies.has(u.id) ? 'résiliés après un essai oublié (sans e-mail, Q-EW-69)'
          : d && estGros(d) ? 'gros utilisateurs (plus d’e-mail depuis le 09/12)' : null;
    personnes.push({ statut: statutDuJour(u), silence });
  }
  const prepares = actions.filter((a) => a.cree_le && t - new Date(a.cree_le).getTime() <= 7 * JOUR && a.statut !== 'sans_envoi')
    .map((a) => parId.get(a.user_id)).filter((u) => u && !u.is_test_user).map((u) => ({ statut: statutDuJour(u) }));

  console.log(texteCiblage({ emails: tableauEmails(emails), statuts: tableauStatuts(personnes, prepares),
    baseJusqua: fin ? new Date(fin).toISOString() : null, le: maintenant }));
} finally { fermerSources(sources); }
