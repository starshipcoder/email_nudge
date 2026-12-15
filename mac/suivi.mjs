// Ce que la page de suivi sait faire, au-dessus d'un client Firestore (vrai ou en mémoire pour les tests).
import { EN_ESSAI_PAR_DEFAUT, SORTES_AUTO, listeEnEssai } from './sortes.mjs';
export const CHAMPS_USERS = ['first_name', 'phone_number', 'locale', 'role', 'needs', 'revenuecat_id', 'created_at',
  'onboarding_complete', 'paywall_passed', 'trial_active', 'trial_start_date', 'trial_end_date', 'subscription_active',
  'plan', 'churned_at', 'routes_created', 'contacts_total', 'visits_logged', 'is_test_user', 'last_action_at'];

// notif_telephone : les notifications ntfy (INT-EW-72), ouvertes par défaut.
// en_essai : les sortes d'e-mail automatiques qui ne partent pas aux utilisateurs (INT-EW-94, sortes.mjs) ; la
// bienvenue l'est par défaut, tant que le fondateur n'a pas dit oui à son texte.
// envoi_auto (04/12) : les e-mails automatiques prêts partent seuls à chaque passe, de 8 h à 20 h (auto.mjs).
export const REGLAGES_PAR_DEFAUT = { envois_coupes: true, a_blanc: true, notif_telephone: true, envoi_auto: false, en_essai: EN_ESSAI_PAR_DEFAUT };

export function etat(u) {
  if (u.subscription_active && u.plan && u.plan !== 'trial') return 'payant';
  if (u.trial_active) return 'essai';
  if (u.churned_at) return 'parti';
  return 'gratuit';
}

export function ligneUtilisateur(u) {
  return {
    id: u.id, email: u.id, prenom: u.first_name ?? '', telephone: u.phone_number ?? '', rc: u.revenuecat_id ?? '',
    langue: u.locale ?? '', role: u.role ?? '', besoins: u.needs ?? [], inscrit_le: u.created_at ?? null,
    etat: etat(u), onboarding_fini: Boolean(u.onboarding_complete), paywall_passe: Boolean(u.paywall_passed),
    essai_debut: u.trial_start_date ?? null, essai_fin: u.trial_end_date ?? null, formule: u.plan ?? '',
    parti_le: u.churned_at ?? null, tournees: u.routes_created ?? 0, contacts: u.contacts_total ?? 0,
    visites: u.visits_logged ?? 0, test: Boolean(u.is_test_user), dernier_signe: u.last_action_at ?? null,
  };
}

const FILTRES = {
  essai: (l) => l.etat === 'essai',
  payants: (l) => l.etat === 'payant',
  partis: (l) => l.etat === 'parti',
  tests: (l) => l.test,
  onboarding: (l) => !l.onboarding_fini,
};

export function filtrer(lignes, { q = '', filtre = '' } = {}) {
  const texte = q.trim().toLowerCase();
  return lignes
    .filter((l) => !filtre || (FILTRES[filtre] ?? (() => true))(l))
    .filter((l) => !texte || l.email.toLowerCase().includes(texte) || l.rc === q.trim() || l.prenom.toLowerCase().includes(texte))
    // Sous « Partis », le départ le plus récent d'abord : trié par inscription, un ancien inscrit parti hier tombait
    // au-delà des 50 lignes affichées (fondateur, 15/12 : « j'ai eu des churn mais je les vois pas »).
    .sort(filtre === 'partis'
      ? (a, b) => String(b.parti_le ?? '').localeCompare(String(a.parti_le ?? ''))
      : (a, b) => String(b.inscrit_le ?? '').localeCompare(String(a.inscrit_le ?? '')));
}

export function nettoyerPrenom(prenom) {
  const p = String(prenom ?? '').replace(/\s+/g, ' ').trim();
  if (p.length > 60) throw new Error('Le prénom fait plus de 60 caractères.');
  if (/[<>@\n]/.test(p)) throw new Error('Le prénom contient un caractère interdit.');
  return p;
}

const ADRESSE_REFUSEE = 'Adresse e-mail invalide : colle une seule adresse, sans rien autour.';

export function suivi(db, { maintenant = () => new Date(), dureeCache = 5 * 60 * 1000 } = {}) {
  // La liste des inscrits (1 232 au 22/11, 2 s à relire dans Firestore) : la page ne l'attend jamais. Un cache vieilli
  // est rendu tel quel et relu en arrière-plan ; seul « frais » (le bouton Rafraîchir) ou le premier appel attendent.
  let cache = null;
  let cacheLe = 0;
  let relecture = null;
  const relire = () => {
    relecture ??= db.lister('users', CHAMPS_USERS).then((docs) => {
      cache = docs.map(ligneUtilisateur);
      cacheLe = maintenant().getTime();
      return cache;
    }).finally(() => { relecture = null; });
    return relecture;
  };
  async function utilisateurs({ frais = false } = {}) {
    if (frais || !cache) return relire();
    if (maintenant().getTime() - cacheLe > dureeCache) relire().catch(() => {});
    return cache;
  }
  // Ne lit que les documents dont `champ` vaut l'une des `valeurs` ; un client sans requête relit tout (BUG-EW-16).
  const chercher = (c, champ, valeurs) => (db.chercher ? db.chercher(c, champ, valeurs) : db.lister(c));
  // Le texte de chaque action, rendu depuis son modèle sauf s'il a été modifié à la main (modeles.mjs, `texteDe`).
  async function avecTextes(actions) {
    const { avecTexte } = await import('./modeles.mjs');
    const { signature } = (await db.lire('crm_reglages', 'general')) ?? {};
    return actions.map((a) => avecTexte(a, signature));
  }
  async function journaliser(quoi, rc) {
    await db.ajouter('crm_journal', { le: maintenant(), quoi, rc: rc || null });
  }
  // Les inscrits dont l'identifiant est cette adresse, sans tenir compte de la casse ni des espaces.
  async function fichesDe(adresse) {
    const { normaliserAdresse } = await import('./envoi.mjs');
    const cible = normaliserAdresse(adresse);
    return (await db.lister('users', ['revenuecat_id'])).filter((u) => normaliserAdresse(u.id) === cible);
  }
  // Seule l'empreinte de l'adresse est écrite (envoi.mjs, cleAdresse).
  async function arreterAdresse(adresse, nbFiches) {
    const { garderArretee } = await import('./envoi.mjs');
    await garderArretee(db, adresse, maintenant(), { fiches: nbFiches });
  }
  return {
    utilisateurs,
    async fiche(id) {
      const u = await db.lire('users', id);
      return u ? ligneUtilisateur(u) : null;
    },
    async changerPrenom(id, prenom) {
      const propre = nettoyerPrenom(prenom);
      const u = await db.lire('users', id);
      if (!u) throw new Error('Inscrit introuvable.');
      await db.modifierExistant('users', id, { first_name: propre });
      await journaliser('prénom corrigé', u.revenuecat_id);
      if (cache) cache = cache.map((l) => (l.id === id ? { ...l, prenom: propre } : l));
      return propre;
    },
    // Au premier lancement, les envois sont coupés et le mode à blanc est mis.
    async reglages() {
      const r = await db.lire('crm_reglages', 'general');
      // La liste montrée compte aussi une sorte nouvelle jamais rendue par le fondateur (sortes.mjs, NOUVELLES_EN_ESSAI).
      if (r) return { ...REGLAGES_PAR_DEFAUT, ...r, en_essai: listeEnEssai(r) };
      await db.ecrire('crm_reglages', 'general', { ...REGLAGES_PAR_DEFAUT, maj_le: maintenant() });
      return { ...REGLAGES_PAR_DEFAUT };
    },
    async changerReglage(cle, valeur) {
      if (['expediteur', 'repondre_a', 'adresse_test'].includes(cle)) {
        const adresse = String(valeur ?? '').trim();
        if (!/^[^@\s<>]+@[^@\s<>]+\.[^@\s<>]+$/.test(adresse.replace(/^[^<]*<|>$/g, ''))) throw new Error('Adresse e-mail invalide.');
        await db.ecrire('crm_reglages', 'general', { [cle]: adresse, maj_le: maintenant() });
        await journaliser(`réglage ${cle} changé`, null);
        return this.reglages();
      }
      if (cle === 'signature') {
        const signature = String(valeur ?? '').trim();
        if (!signature || signature.length > 200 || /[<>]/.test(signature)) throw new Error('La signature fait de 1 à 200 caractères, sans < ni >.');
        await db.ecrire('crm_reglages', 'general', { signature, maj_le: maintenant() });
        return this.reglages();
      }
      // Le numéro WhatsApp du fondateur, au format international, chiffres seuls (33612345678) ; vide pour retirer la ligne.
      if (cle === 'whatsapp') {
        const numero = String(valeur ?? '').replace(/[\s.()-]/g, '').replace(/^\+/, '').replace(/^00/, '');
        if (numero && !/^[1-9]\d{7,14}$/.test(numero)) throw new Error('Le numéro s’écrit au format international, par exemple +33 6 12 34 56 78.');
        await db.ecrire('crm_reglages', 'general', { whatsapp: numero || null, maj_le: maintenant() });
        await journaliser(numero ? 'numéro WhatsApp réglé' : 'numéro WhatsApp retiré', null);
        return this.reglages();
      }
      if (cle === 'plafond_jour') {
        if (!Number.isInteger(valeur) || valeur < 1 || valeur > 90) throw new Error('Le plafond va de 1 à 90 par jour (Resend gratuit : 100).');
        await db.ecrire('crm_reglages', 'general', { plafond_jour: valeur, maj_le: maintenant() });
        return this.reglages();
      }
      // Une sorte d'e-mail mise en essai ou rendue aux utilisateurs (INT-EW-94).
      if (cle === 'en_essai') {
        const type = String(valeur?.type ?? '');
        if (!SORTES_AUTO.includes(type) || typeof valeur?.essai !== 'boolean') throw new Error('Sorte d’e-mail inconnue.');
        const actuels = await this.reglages();
        const avant = actuels.en_essai;
        const en_essai = valeur.essai ? [...new Set([...avant, type])] : avant.filter((t) => t !== type);
        // `rendues` garde ce que le fondateur a rendu lui-même : une sorte nouvelle n'en sort qu'ainsi (NOUVELLES_EN_ESSAI).
        const dejaRendues = Array.isArray(actuels.rendues) ? actuels.rendues : [];
        const rendues = valeur.essai ? dejaRendues.filter((t) => t !== type) : [...new Set([...dejaRendues, type])];
        // EW-72 : la mesure des premiers clients commence le jour où le fondateur rend l'e-mail aux utilisateurs, une fois.
        const debut = type === 'premiers_clients' && !valeur.essai && !actuels.experience_premiers_clients_debut
          ? { experience_premiers_clients_debut: maintenant() } : {};
        await db.ecrire('crm_reglages', 'general', { en_essai, rendues, ...debut, maj_le: maintenant() });
        await journaliser(`${type} : ${valeur.essai ? 'en essai' : 'part aux utilisateurs'}`, null);
        return this.reglages();
      }
      if (!(cle in REGLAGES_PAR_DEFAUT) || typeof valeur !== 'boolean') throw new Error('Réglage inconnu.');
      // Rallumer l'envoi automatique lève la dernière coupure : son message ne revient pas plus tard.
      await db.ecrire('crm_reglages', 'general', { [cle]: valeur, ...(cle === 'envoi_auto' && valeur ? { envoi_auto_coupe: null } : {}), maj_le: maintenant() });
      await journaliser(`${cle} : ${valeur ? 'oui' : 'non'}`, null);
      return this.reglages();
    },
    // Irréversible depuis la page : seul le fondateur, dans la base, pourrait l'enlever.
    async desinscrire(id) {
      const u = await db.lire('users', id);
      if (!u) throw new Error('Inscrit introuvable.');
      const { cleUtilisateur } = await import('./envoi.mjs');
      await db.ecrire('crm_fiches', cleUtilisateur(id), { user_id: id, desinscrit: true, desinscrit_le: maintenant(), maj_le: maintenant() });
      await arreterAdresse(id, 1);
      await journaliser('désinscrit à la main', u.revenuecat_id);
      return true;
    },
    async desinscrit(id) {
      const { cleUtilisateur, adresseArretee } = await import('./envoi.mjs');
      return Boolean((await db.lire('crm_fiches', cleUtilisateur(id)))?.desinscrit) || adresseArretee(db, id);
    },
    // « Arrêter les e-mails » (EW-64) : ce que touchera l'arrêt d'une adresse collée, avant de confirmer.
    async apercuArret(adresse) {
      const { adresseValide, adresseArretee, normaliserAdresse } = await import('./envoi.mjs');
      if (!adresseValide(adresse)) throw new Error(ADRESSE_REFUSEE);
      // L'adresse telle qu'elle a été lue revient à la page, pour que le fondateur la relise avant de confirmer.
      return { adresse: normaliserAdresse(adresse), fiches: (await fichesDe(adresse)).length, deja: await adresseArretee(db, adresse) };
    },
    // L'arrêt : les fiches qui portent l'adresse sont désinscrites, leurs actions en attente sont retirées, et
    // l'adresse est gardée comme arrêtée, connue d'Iris ou non, pour bloquer tout envoi futur. Irréversible depuis la page.
    async arreterEmails(adresse) {
      const { adresseValide, cleUtilisateur, normaliserAdresse } = await import('./envoi.mjs');
      if (!adresseValide(adresse)) throw new Error(ADRESSE_REFUSEE);
      const t = maintenant();
      const fiches = await fichesDe(adresse);
      for (const u of fiches) {
        await db.ecrire('crm_fiches', cleUtilisateur(u.id), { user_id: u.id, desinscrit: true, desinscrit_le: t, raison_desinscription: 'demande', maj_le: t });
        await journaliser('e-mails arrêtés à sa demande', u.revenuecat_id);
      }
      await arreterAdresse(adresse, fiches.length);
      if (!fiches.length) await journaliser('e-mails arrêtés pour une adresse inconnue d’Iris', null);
      const cible = normaliserAdresse(adresse);
      let retirees = 0;
      for (const a of (await db.lister('crm_actions')).filter((x) => normaliserAdresse(x.user_id) === cible && ['prete', 'reportee'].includes(x.statut))) {
        await db.ecrire('crm_actions', a.id, { statut: 'bloquee', raison: 'désinscrit', maj_le: t });
        retirees += 1;
      }
      return { fiches: fiches.length, actions_retirees: retirees };
    },
    async journal() {
      const lignes = [...await db.lister('crm_journal'), ...(await db.lister('crm_envois')).map((e) => ({ ...e, quoi: e.quoi ?? `envoi ${e.statut ?? ''}`.trim() }))];
      return lignes.sort((a, b) => String(b.le ?? '').localeCompare(String(a.le ?? ''))).slice(0, 200);
    },
    // Le fil d'une personne : e-mails de la page (envoyés ou à blanc), e-mails Gmail, WhatsApp notés.
    async fil(id) {
      // Le texte parti est celui que la porte a noté dans crm_envois (le texte d'une action se rend depuis le modèle).
      const envois = new Map((await db.lister('crm_envois')).map((e) => [e.id, e]));
      const actions = (await db.lister('crm_actions')).filter((a) => a.user_id === id && ['envoyee', 'a_blanc', 'erreur'].includes(a.statut))
        .map((a) => ({ le: a.maj_le ?? a.cree_le, sens: 'envoye', source: a.statut === 'a_blanc' ? 'page, à blanc' : a.statut === 'erreur' ? 'page, en erreur' : 'page',
          sujet: envois.get(a.id)?.sujet ?? a.sujet, extrait: String(envois.get(a.id)?.texte ?? a.corps ?? '').slice(0, 500) }));
      const messages = (await db.lister('crm_messages')).filter((m) => m.user_id === id)
        .map((m) => ({ le: m.le, sens: m.sens, source: m.source, sujet: m.sujet ?? '', extrait: m.extrait ?? '' }));
      return [...actions, ...messages].sort((a, b) => String(b.le ?? '').localeCompare(String(a.le ?? '')));
    },
    async noterMessage(id, { sens, source, extrait = '' }) {
      if (!['envoye', 'recu'].includes(sens) || source !== 'whatsapp') throw new Error('Message inconnu.');
      const u = await db.lire('users', id);
      if (!u) throw new Error('Inscrit introuvable.');
      const texte = String(extrait).replace(/\s+/g, ' ').trim().slice(0, 500);
      if (sens === 'recu' && !texte) throw new Error('Coller la réponse reçue.');
      const { cleUtilisateur } = await import('./envoi.mjs');
      const t = maintenant();
      // Une réponse WhatsApp notée par le fondateur est déjà lue.
      await db.ajouter('crm_messages', { user_id: id, cle: cleUtilisateur(id), sens, source, le: t, extrait: texte || 'lien WhatsApp ouvert', ...(sens === 'recu' ? { lu: true } : {}) });
      if (sens === 'recu') await this.aRepondu(id);
      return true;
    },
    // A répondu : la fiche, et ses campagnes en cours (ses relances en attente sont retirées).
    async aRepondu(id) {
      const u = await db.lire('users', id);
      if (!u) throw new Error('Inscrit introuvable.');
      const { cleUtilisateur } = await import('./envoi.mjs');
      const t = maintenant();
      await db.ecrire('crm_fiches', cleUtilisateur(id), { user_id: id, a_repondu_le: t, maj_le: t });
      for (const m of (await db.lister('crm_membres')).filter((x) => x.user_id === id && ['envoye', 'relance', 'a_envoyer'].includes(x.statut))) {
        await db.ecrire('crm_membres', m.id, { statut: 'repondu', repondu_le: t });
      }
      for (const a of (await db.lister('crm_actions')).filter((x) => x.user_id === id && x.type === 'campagne_relance' && ['prete', 'reportee'].includes(x.statut))) {
        await db.ecrire('crm_actions', a.id, { statut: 'ignoree', raison: 'a répondu', maj_le: t });
      }
      await journaliser('a répondu', u.revenuecat_id);
      return true;
    },
    async aujourdhui() {
      const t = maintenant();
      // Seules les actions prêtes ou reportées sont lues, pas tout l'historique (BUG-EW-16).
      const ouvertes = await chercher('crm_actions', 'statut', ['prete', 'reportee']);
      // Les envois de campagne partent depuis leur campagne ; seules leurs relances viennent ici.
      const actions = ouvertes.filter((a) => a.type !== 'campagne').filter((a) => a.statut === 'prete' || (a.statut === 'reportee' && (!a.reporter_au || new Date(a.reporter_au) <= t)))
        .sort((a, b) => String(a.echeance ?? '').localeCompare(String(b.echeance ?? '')));
      // La règle unique (regle.mjs), jugée à chaque regard avec ce qui se lit vite : la fiche, la fiche du CRM, l'adresse
      // arrêtée et ses autres e-mails ouverts. Un e-mail qui ne la passe plus sort d'ici, avec sa raison.
      const { issue, peutRecevoir, personne } = await import('./regle.mjs');
      const { cleAdresse, cleUtilisateur } = await import('./envoi.mjs');
      const jugees = await Promise.all(actions.map(async (a) => {
        if (!a.user_id) return a;
        const cle = cleUtilisateur(a.user_id);
        const [user, fiche, arret] = await Promise.all([db.lire('users', a.user_id), db.lire('crm_fiches', cle), db.lire('crm_desinscrits', cleAdresse(a.user_id))]);
        const raison = peutRecevoir(personne({ userId: a.user_id, user: user ?? undefined, fiches: new Map([[cle, fiche ?? {}]]),
          arretees: new Set(arret?.desinscrit ? [cleAdresse(a.user_id)] : []), actions: ouvertes, action: a }), a.type, t);
        if (!raison) return a;
        await db.ecrire('crm_actions', a.id, { statut: issue(raison), raison, maj_le: t });
        return null;
      }));
      return avecTextes(jugees.filter(Boolean));
    },
    async action(id) {
      return (await avecTextes([await db.lire('crm_actions', id)]))[0] ?? null;
    },
    // Plus tard : demain 9 h (Paris, à l'heure près) ; Ignorer : l'action sort de la liste.
    async traiterAction(id, op) {
      const a = await db.lire('crm_actions', id);
      if (!a || !['prete', 'reportee'].includes(a.statut)) throw new Error('Action introuvable ou déjà traitée.');
      const t = maintenant();
      if (op === 'reporter') {
        const demain = new Date(t.getTime() + 86400000);
        demain.setUTCHours(8, 0, 0, 0);
        await db.ecrire('crm_actions', id, { statut: 'reportee', reporter_au: demain, maj_le: t });
      } else if (op === 'ignorer') {
        await db.ecrire('crm_actions', id, { statut: 'ignoree', maj_le: t });
      } else if (op === 'texte') {
        throw new Error('Utiliser modifierTexte.');
      } else throw new Error('Geste inconnu.');
      return db.lire('crm_actions', id);
    },
    async modifierTexte(id, sujet, corps) {
      const a = await db.lire('crm_actions', id);
      if (!a || !['prete', 'reportee'].includes(a.statut)) throw new Error('Action introuvable ou déjà traitée.');
      if (!String(sujet ?? '').trim() || !String(corps ?? '').trim() || String(corps).length > 5000) throw new Error('Sujet et texte requis (5 000 caractères au plus).');
      // Corriger le texte lève aussi le point à vérifier (titre traduit, usage relu).
      await db.ecrire('crm_actions', id, { sujet: String(sujet).trim(), corps: String(corps), modifie_a_la_main: true, a_retraduire: false, a_verifier: null, maj_le: maintenant() });
      return db.lire('crm_actions', id);
    },
    // « C'est vérifié » : le fondateur a relu le point signalé et garde le texte tel quel.
    async verifier(id) {
      const a = await db.lire('crm_actions', id);
      if (!a || !['prete', 'reportee'].includes(a.statut)) throw new Error('Action introuvable ou déjà traitée.');
      await db.ecrire('crm_actions', id, { a_verifier: null, verifie: a.a_verifier ?? null, verifie_le: maintenant(), maj_le: maintenant() });
      return db.lire('crm_actions', id);
    },
    // Les réponses reçues qu'il n'a pas encore lues (Gmail, ou notées à la main), la plus récente d'abord.
    async reponses() {
      // Seuls les messages reçus sont lus ; « lu » peut manquer, il se filtre ensuite (BUG-EW-16).
      return (await chercher('crm_messages', 'sens', 'recu')).filter((m) => m.sens === 'recu' && !m.lu)
        .map((m) => ({ id: m.id, user_id: m.user_id, source: m.source, le: m.le, sujet: m.sujet ?? '', extrait: m.extrait ?? '' }))
        .sort((a, b) => String(b.le ?? '').localeCompare(String(a.le ?? '')));
    },
    async reponseLue(id) {
      const m = await db.lire('crm_messages', String(id ?? ''));
      if (!m || m.sens !== 'recu') throw new Error('Réponse introuvable.');
      await db.ecrire('crm_messages', m.id, { lu: true, lu_le: maintenant() });
      return true;
    },
    // La traduction française corrigée par le fondateur : le texte dans la langue de la personne est à refaire avant l'envoi.
    async modifierTraduction(id, sujet, corps) {
      const a = await db.lire('crm_actions', id);
      if (!a || !['prete', 'reportee'].includes(a.statut)) throw new Error('Action introuvable ou déjà traitée.');
      if (!a.langue || a.langue === 'fr') throw new Error('Cet e-mail est déjà en français.');
      if (!String(sujet ?? '').trim() || !String(corps ?? '').trim() || String(corps).length > 5000) throw new Error('Sujet et texte requis (5 000 caractères au plus).');
      await db.ecrire('crm_actions', id, { traduction_fr: { sujet: String(sujet).trim(), corps: String(corps) }, a_retraduire: true, maj_le: maintenant() });
      return db.lire('crm_actions', id);
    },
    async choisirLangue(id, langue) {
      const { LANGUES } = await import('./langues.mjs');
      if (langue && !LANGUES.includes(langue)) throw new Error('Langue inconnue.');
      const u = await db.lire('users', id);
      if (!u) throw new Error('Inscrit introuvable.');
      const { cleUtilisateur } = await import('./envoi.mjs');
      await db.ecrire('crm_fiches', cleUtilisateur(id), { user_id: id, langue: langue || null, maj_le: maintenant() });
      await journaliser(`langue choisie : ${langue || 'automatique'}`, u.revenuecat_id);
      return true;
    },
  };
}

// Une base en mémoire, mêmes appels que le client Firestore, pour les tests.
export function baseEnMemoire(collections = {}) {
  const donnees = Object.fromEntries(Object.entries(collections).map(([c, docs]) => [c, new Map(docs.map((d) => [d.id, { ...d }]))]));
  const col = (c) => (donnees[c] ??= new Map());
  let n = 0;
  return {
    donnees,
    async lister(c) { return [...col(c).values()].map((d) => ({ ...d })); },
    async chercher(c, champ, valeurs) { const l = [valeurs].flat(); return [...col(c).values()].filter((d) => l.includes(d[champ])).map((d) => ({ ...d })); },
    async lire(c, id) { const d = col(c).get(id); return d ? { ...d } : null; },
    async ecrire(c, id, champs) { col(c).set(id, { ...(col(c).get(id) ?? { id }), ...champs }); },
    async ajouter(c, champs) { n += 1; col(c).set(`auto${n}`, { id: `auto${n}`, ...champs }); },
    async creer(c, id, champs) {
      if (col(c).has(id)) throw new Error('existe déjà');
      col(c).set(id, { id, ...champs });
    },
    async modifierExistant(c, id, champs) {
      if (!col(c).has(id)) throw new Error('document absent');
      col(c).set(id, { ...col(c).get(id), ...champs });
    },
  };
}
