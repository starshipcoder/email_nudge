// Le compte des e-mails d'Iris partis, par sorte et par jour de Paris (INT-EW-144), pour mesurer l'effet d'un e-mail.
// Firestore en lecture seule, quatre champs demandés ; des comptes seulement, aucune adresse, aucun nom, aucun identifiant.
// Usage : node mac/compter-envois.mjs [dossier]. Avec un dossier, écrit envois-iris.md et envois-iris.csv ; sinon, affiche.
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { clientFirestore } from './firestore.mjs';
import { SORTES } from './sortes.mjs';

export const CHAMPS = ['le', 'statut', 'type', 'destinataire_reel'];
const paris = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' });

// Seuls comptent les envois partis à un vrai utilisateur : ni essai, ni à blanc, ni erreur, ni envoi coupé.
export function compter(envois) {
  const comptes = new Map();
  for (const e of envois) {
    if (e.statut !== 'envoye' || e.destinataire_reel !== 'utilisateur') continue;
    const le = new Date(e.le ?? NaN);
    if (Number.isNaN(le.getTime())) throw new Error('un envoi sans date lisible : le compte serait faux');
    // La sorte vient de la table d'Iris : un texte inattendu ne sort jamais tel quel.
    const sorte = Object.hasOwn(SORTES, e.type) ? e.type : 'autre';
    const cle = `${paris.format(le)} ${sorte}`;
    comptes.set(cle, (comptes.get(cle) ?? 0) + 1);
  }
  return [...comptes].sort(([a], [b]) => (a < b ? -1 : 1)).map(([cle, envois]) => {
    const [jour, sorte] = cle.split(' ');
    return { jour, sorte, envois };
  });
}

export const enCsv = (lignes) => `jour,sorte,envois\n${lignes.map((l) => `${l.jour},${l.sorte},${l.envois}\n`).join('')}`;

export function enMarkdown(lignes, releve) {
  const sortes = new Map();
  for (const l of lignes) {
    const s = sortes.get(l.sorte) ?? { total: 0, premier: l.jour, dernier: l.jour };
    sortes.set(l.sorte, { total: s.total + l.envois, premier: s.premier, dernier: l.jour });
  }
  const total = lignes.reduce((n, l) => n + l.envois, 0);
  return `# Les e-mails d'Iris partis, par sorte et par jour

Relevé du ${paris.format(releve)}, par \`node mac/compter-envois.mjs\` (dépôt email_nudge). ${total} envois à de vrais utilisateurs ; ni essais, ni envois à blanc, ni erreurs. Jours de Paris. Parti ne veut pas dire lu.

| E-mail | Sorte | Envois | Premier | Dernier |
|---|---|---|---|---|
${[...sortes].sort(([, a], [, b]) => b.total - a.total).map(([s, v]) => `| ${SORTES[s]?.nom ?? 'Autre'} | \`${s}\` | ${v.total} | ${v.premier} | ${v.dernier} |`).join('\n')}

## Par jour

| Jour | Sorte | Envois |
|---|---|---|
${lignes.map((l) => `| ${l.jour} | \`${l.sorte}\` | ${l.envois} |`).join('\n')}
`;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const lignes = compter(await clientFirestore().lister('crm_envois', CHAMPS));
  const md = enMarkdown(lignes, new Date());
  const dossier = process.argv[2];
  if (dossier) {
    writeFileSync(path.join(dossier, 'envois-iris.md'), md);
    writeFileSync(path.join(dossier, 'envois-iris.csv'), enCsv(lignes));
  }
  console.log(dossier ? `${lignes.length} lignes écrites` : md);
}
