// Piste 4 du chantier « Communication avec les utilisateurs » (EW-46) : la relance d'un onboarding abandonné, et les
// questions tirées de l'usage, montrées sur la fiche (plus d'e-mail aux gros utilisateurs depuis le 09/12, fondateur :
// une campagne ciblée fait ce travail). Rien ne part d'ici : la passe crée des actions « prêtes », envoyées par la porte
// d'envoi (envoi.mjs). Aucune coordonnée dans les textes ni dans les questions : des comptes d'événements.
import { adressesArretees, cleUtilisateur } from './envoi.mjs';
import { langueDePersonne } from './langues.mjs';
import { resumer } from './dossier.mjs';
import { lecteurs, personne } from './regle.mjs';
import { SORTES } from './sortes.mjs';

// L'onboarding : inscrit depuis plus d'un jour sans l'avoir fini. Au-delà de 14 jours, la relance arrive trop tard
// (et la première passe ne réveille pas tout l'historique des inscrits).
export const ONBOARDING_FENETRE = SORTES.onboarding.fenetre;
export const ECHEANCE_ONBOARDING = SORTES.onboarding.echeance;
// Un gros utilisateur : au moins 12 jours actifs sur les 4 dernières semaines et au moins 10 tournées démarrées.
// Il est signalé sur sa fiche, avec les questions tirées de son usage.
export const GROS = { jours_4_semaines: 12, tournees: 10 };
export const MAX_QUESTIONS = 5;

const ts = (v) => (v ? new Date(v).getTime() : NaN);

export function onboardingsAbandonnes(users, maintenant) {
  const t = maintenant.getTime();
  return users.filter((u) => u.onboarding_complete !== true && !u.trial_active && !u.subscription_active)
    .filter((u) => { const age = t - ts(u.created_at); return age >= ONBOARDING_FENETRE[0] && age <= ONBOARDING_FENETRE[1]; });
}

const sur = (d) => Boolean(d && d.lie !== false && !d.a_jour?.en_retard && d.parcours);
const demarrees = (d) => d.parcours?.tournees?.demarrees ?? d.usage?.tournees ?? 0;
const jours4 = (d) => (d.usage?.semaines ?? []).slice(-4).reduce((a, b) => a + b, 0);

// Sans données sûres (personne non reliée à Mixpanel, base en retard), on ne dit pas qu'elle utilise beaucoup l'app.
export function estGros(d) {
  return sur(d) && jours4(d) >= GROS.jours_4_semaines && demarrees(d) >= GROS.tournees;
}

// Les noms des sources d'import (parcours.mjs, IMPORTS) vers leur événement et leur nom dans chaque langue.
const IMPORTS = {
  CSV: { cle: 'Csv', noms: { fr: 'un fichier CSV', en: 'a CSV file', de: 'einer CSV-Datei', es: 'un archivo CSV', it: 'un file CSV', pt: 'um ficheiro CSV' } },
  Excel: { cle: 'Excel', noms: { fr: 'un fichier Excel', en: 'an Excel file', de: 'einer Excel-Datei', es: 'un archivo Excel', it: 'un file Excel', pt: 'um ficheiro Excel' } },
  'Google Sheets': { cle: 'Gsheet', noms: { fr: 'Google Sheets', en: 'Google Sheets', de: 'Google Sheets', es: 'Google Sheets', it: 'Google Sheets', pt: 'Google Sheets' } },
  'contacts du téléphone': { cle: 'Native', noms: { fr: 'les contacts du téléphone', en: 'your phone contacts', de: 'den Telefonkontakten', es: 'los contactos del teléfono', it: 'i contatti del telefono', pt: 'os contactos do telefone' } },
};

// Les questions, dans les six langues de l'app. Vouvoiement, une question par ligne.
const Q = {
  fr: {
    tournees: (n, a) => `Vous avez démarré ${n} tournées${a ? `, jusqu'à ${a} arrêts` : ''} : qu'est-ce que vous changez le plus souvent une fois en route ?`,
    import_rate: (n, s) => `L'import depuis ${s} a échoué ${n} fois : qu'est-ce que vous essayiez d'importer ?`,
    optimisation_ratee: (n) => `${n} optimisation${n > 1 ? 's' : ''} de tournée n'${n > 1 ? 'ont' : 'a'} pas abouti : vous souvenez-vous de ce qui coinçait ?`,
    adresses: (n) => `${n} adresses n'ont pas été trouvées sur la carte : de quel genre d'adresses s'agissait-il ?`,
    prospection: () => "Vous utilisez la prospection : qu'est-ce qui vous aide à trouver de nouveaux clients, et qu'est-ce qui vous manque ?",
    prospection_jamais: () => "Vous n'avez pas encore essayé la prospection : comment trouvez-vous vos nouveaux clients aujourd'hui ?",
    import_reussi: (n) => `Vous avez importé ${n} contacts : d'où vient cette liste, et à quelle fréquence la mettez-vous à jour ?`,
    regulier: (n) => `Vous avez ouvert l'app ${n} jours sur les 4 dernières semaines : si vous pouviez changer une seule chose, laquelle ?`,
  },
  en: {
    tournees: (n, a) => `You have started ${n} routes${a ? `, with up to ${a} stops` : ''}: what do you change most often once on the road?`,
    import_rate: (n, s) => `Importing from ${s} failed ${n} time${n > 1 ? 's' : ''}: what were you trying to import?`,
    optimisation_ratee: (n) => `${n} route optimisation${n > 1 ? 's' : ''} did not go through: do you remember what went wrong?`,
    adresses: (n) => `${n} addresses could not be found on the map: what kind of addresses were they?`,
    prospection: () => 'You use prospecting: what helps you find new customers, and what is missing?',
    prospection_jamais: () => 'You have not tried prospecting yet: how do you find new customers today?',
    import_reussi: (n) => `You imported ${n} contacts: where does this list come from, and how often do you update it?`,
    regulier: (n) => `You opened the app ${n} days over the last 4 weeks: if you could change just one thing, what would it be?`,
  },
  de: {
    tournees: (n, a) => `Sie haben ${n} Routen gestartet${a ? `, mit bis zu ${a} Stopps` : ''}: Was ändern Sie unterwegs am häufigsten?`,
    import_rate: (n, s) => `Der Import aus ${s} ist ${n}-mal fehlgeschlagen: Was wollten Sie importieren?`,
    optimisation_ratee: (n) => `${n} Routenoptimierung${n > 1 ? 'en sind' : ' ist'} nicht durchgelaufen: Erinnern Sie sich, woran es hakte?`,
    adresses: (n) => `${n} Adressen wurden auf der Karte nicht gefunden: Um welche Art von Adressen ging es?`,
    prospection: () => 'Sie nutzen die Akquise: Was hilft Ihnen, neue Kunden zu finden, und was fehlt Ihnen?',
    prospection_jamais: () => 'Sie haben die Akquise noch nicht ausprobiert: Wie finden Sie heute neue Kunden?',
    import_reussi: (n) => `Sie haben ${n} Kontakte importiert: Woher kommt diese Liste, und wie oft aktualisieren Sie sie?`,
    regulier: (n) => `Sie haben die App an ${n} Tagen in den letzten 4 Wochen geöffnet: Wenn Sie nur eine Sache ändern könnten, welche wäre es?`,
  },
  es: {
    tournees: (n, a) => `Ha iniciado ${n} rutas${a ? `, con hasta ${a} paradas` : ''}: ¿qué es lo que más cambia una vez en camino?`,
    import_rate: (n, s) => `La importación desde ${s} ha fallado ${n} ${n > 1 ? 'veces' : 'vez'}: ¿qué intentaba importar?`,
    optimisation_ratee: (n) => `${n} ${n > 1 ? 'optimizaciones de ruta no han' : 'optimización de ruta no ha'} funcionado: ¿recuerda qué fallaba?`,
    adresses: (n) => `${n} direcciones no se han encontrado en el mapa: ¿qué tipo de direcciones eran?`,
    prospection: () => 'Usa la prospección: ¿qué le ayuda a encontrar nuevos clientes y qué le falta?',
    prospection_jamais: () => 'Todavía no ha probado la prospección: ¿cómo encuentra hoy a sus nuevos clientes?',
    import_reussi: (n) => `Ha importado ${n} contactos: ¿de dónde viene esta lista y cada cuánto la actualiza?`,
    regulier: (n) => `Ha abierto la app ${n} días en las últimas 4 semanas: si pudiera cambiar una sola cosa, ¿cuál sería?`,
  },
  it: {
    tournees: (n, a) => `Ha avviato ${n} percorsi${a ? `, fino a ${a} tappe` : ''}: cosa cambia più spesso una volta in strada?`,
    import_rate: (n, s) => `L'importazione da ${s} non è riuscita ${n} ${n > 1 ? 'volte' : 'volta'}: cosa stava cercando di importare?`,
    optimisation_ratee: (n) => `${n} ${n > 1 ? 'ottimizzazioni del percorso non sono andate' : 'ottimizzazione del percorso non è andata'} a buon fine: ricorda cosa non funzionava?`,
    adresses: (n) => `${n} indirizzi non sono stati trovati sulla mappa: che tipo di indirizzi erano?`,
    prospection: () => 'Usa la prospezione: cosa la aiuta a trovare nuovi clienti, e cosa le manca?',
    prospection_jamais: () => 'Non ha ancora provato la prospezione: come trova oggi i nuovi clienti?',
    import_reussi: (n) => `Ha importato ${n} contatti: da dove viene questa lista, e ogni quanto la aggiorna?`,
    regulier: (n) => `Ha aperto l'app ${n} giorni nelle ultime 4 settimane: se potesse cambiare una sola cosa, quale sarebbe?`,
  },
  pt: {
    tournees: (n, a) => `Iniciou ${n} rotas${a ? `, com até ${a} paragens` : ''}: o que muda mais vezes quando já está a caminho?`,
    import_rate: (n, s) => `A importação a partir de ${s} falhou ${n} ${n > 1 ? 'vezes' : 'vez'}: o que estava a tentar importar?`,
    optimisation_ratee: (n) => `${n} ${n > 1 ? 'otimizações de rota não funcionaram' : 'otimização de rota não funcionou'}: lembra-se do que correu mal?`,
    adresses: (n) => `${n} moradas não foram encontradas no mapa: que tipo de moradas eram?`,
    prospection: () => 'Usa a prospeção: o que o ajuda a encontrar novos clientes, e o que lhe falta?',
    prospection_jamais: () => 'Ainda não experimentou a prospeção: como encontra hoje os seus novos clientes?',
    import_reussi: (n) => `Importou ${n} contactos: de onde vem esta lista, e com que frequência a atualiza?`,
    regulier: (n) => `Abriu a app ${n} dias nas últimas 4 semanas: se pudesse mudar uma só coisa, qual seria?`,
  },
};
const lg = (langue) => (Q[langue] ? langue : 'en');

// Les questions tirées de l'usage, la plus parlante d'abord. Chacune dit sur quel événement elle s'appuie (appui), pour
// que le fondateur sache d'où elle vient. Rien sans données sûres : on ne pose pas de question sur ce qu'on ne sait pas.
export function questionsDe(d, langue = 'fr') {
  if (!sur(d)) return [];
  const l = lg(langue);
  const sortie = [];
  const ajoute = (id, appui, args) => { if (appui.n > 0) sortie.push({ id, appui, texte: Q[l][id](...args(l)), texte_fr: Q.fr[id](...args('fr')) }); };
  const t = d.parcours.tournees ?? {};
  const n = demarrees(d);
  ajoute('tournees', { evenement: 'Action-startRoute', n }, () => [n, t.arrets_max > 1 ? t.arrets_max : null]);
  const rate = [...(d.parcours.imports ?? [])].filter((i) => i.echecs > 0 && IMPORTS[i.source]).sort((a, b) => b.echecs - a.echecs)[0];
  if (rate) ajoute('import_rate', { evenement: `Event-Import${IMPORTS[rate.source].cle}Error`, n: rate.echecs }, (x) => [rate.echecs, IMPORTS[rate.source].noms[x]]);
  if (t.optimisations_ratees) ajoute('optimisation_ratee', { evenement: 'Action-optimizeRoute (échec)', n: t.optimisations_ratees }, () => [t.optimisations_ratees]);
  const geo = (d.usage?.signaux ?? []).find((s) => s.nom === 'Event-geocoderError');
  if (geo) ajoute('adresses', { evenement: 'Event-geocoderError', n: geo.n }, () => [geo.n]);
  const prospection = (d.usage?.zones ?? []).find((z) => z.zone === 'Prospection');
  if (prospection) ajoute('prospection', { evenement: 'événements de la zone Prospection', n: prospection.n }, () => []);
  else if ((d.usage?.zones_jamais ?? []).includes('Prospection')) ajoute('prospection_jamais', { evenement: 'aucun événement de la zone Prospection', n: d.usage?.jours_actifs || 1 }, () => []);
  const importes = [...(d.parcours.imports ?? [])].filter((i) => i.contacts > 0 && IMPORTS[i.source]).sort((a, b) => b.contacts - a.contacts)[0];
  if (importes && importes.contacts >= 20) ajoute('import_reussi', { evenement: `Event-Import${IMPORTS[importes.source].cle}Success`, n: importes.reussis }, () => [importes.contacts]);
  const j = jours4(d);
  ajoute('regulier', { evenement: 'jours actifs sur 4 semaines', n: j }, () => [j]);
  return sortie.slice(0, MAX_QUESTIONS);
}
// Une passe : la relance d'onboarding (une fois par personne, pour toujours), si la règle unique le permet (regle.mjs) ;
// la passe de preparer.mjs la rejuge ensuite chaque heure. Le même identifiant ne se crée jamais deux fois.
// dossierPour(rc, fiche) : dossierDe ; lireRevenueCat(rc) : « ancien » s'y lit dès l'inscription.
export async function preparerContacts({ db, dossierPour, maintenant = new Date(), lireRevenueCat = null }) {
  const { signature } = (await db.lire('crm_reglages', 'general')) ?? {};
  if (!signature) return { onboarding: 0, raison: 'signature à régler' };
  const users = await db.lister('users', ['revenuecat_id', 'locale', 'created_at', 'onboarding_complete', 'trial_active', 'subscription_active',
    'routes_created', 'last_action_at', 'is_test_user', 'churn_survey_reason', 'churn_survey_text', 'churn_survey_answered_at']);
  const fiches = new Map((await db.lister('crm_fiches')).map((f) => [f.id, f]));
  const actions = await db.lister('crm_actions');
  const existantes = new Set(actions.map((a) => a.id));
  const arretees = await adressesArretees(db, fiches.values());
  const regard = lecteurs({ dossierPour, lireRevenueCat, maintenant });
  const sortie = { onboarding: 0 };
  let erreurs = 0;
  for (const u of onboardingsAbandonnes(users, maintenant)) {
    const cle = cleUtilisateur(u.id);
    const id = `onboarding__${cle}`;
    if (existantes.has(id)) continue;
    const raison = await regard.juger(personne({ userId: u.id, user: u, fiches, arretees, actions, dossier: () => regard.dossier(u) }), 'onboarding');
    if (raison) { sortie[raison] = (sortie[raison] ?? 0) + 1; continue; }
    const d = regard.dossier(u);
    const l = langueDePersonne({ locale: u.locale, pays: d?.pays, choix: fiches.get(cle)?.langue ?? null });
    try {
      await db.creer('crm_actions', id, { type: 'onboarding', user_id: u.id, statut: 'prete', langue: l.langue, langue_source: l.source,
        ...(l.pays ? { pays: l.pays } : {}), ...(d ? { resume: resumer(d, maintenant) } : {}),
        echeance: new Date(maintenant.getTime() + SORTES.onboarding.echeance), cree_le: maintenant });
      existantes.add(id); sortie.onboarding += 1;
    } catch (e) { if (!/existe déjà/.test(String(e?.message))) erreurs += 1; }
  }
  return { ...sortie, ...(erreurs ? { erreurs } : {}) };
}
