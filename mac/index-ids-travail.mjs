// Le fil à part qui construit l'index des identifiants (BUG-EW-19) : la base Mixpanel en lecture seule, le fichier
// gardé écrit à côté d'elle, l'index renvoyé au serveur, qui ne se fige plus pendant ce temps.
import { parentPort, workerData } from 'node:worker_threads';
import { DatabaseSync } from 'node:sqlite';
import { indexIds, versionIndex } from './dossier.mjs';

const { fichier, lenteurMs = 0 } = workerData;
try {
  // Pour les tests seulement : un fil tenu occupé, comme par une grosse base.
  const fin = Date.now() + lenteurMs;
  while (Date.now() < fin) { /* occupé */ }
  const version = versionIndex(fichier);
  const base = new DatabaseSync(fichier, { readOnly: true });
  try { parentPort.postMessage({ version, ids: [...indexIds(base, fichier)] }); } finally { base.close(); }
} catch (e) {
  parentPort.postMessage({ erreur: String(e?.message ?? e) });
}
