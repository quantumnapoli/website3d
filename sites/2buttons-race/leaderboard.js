// Classifica globale: miglior giro di ogni pilota, su Supabase (tabella "scores", vista "leaderboard").
// Si scrive solo con la chiave pubblicabile: le regole (RLS e vincoli) stanno nel database, vedi README.
// Si salvano soltanto nome scelto dal giocatore, auto, modalità, giri, tempi e tipo di dispositivo: nessun dato personale.
import { NET } from './net-config.js';

export const lbAvailable = () => !!(NET.url && NET.key) || new URLSearchParams(location.search).has('lb');
const H = () => ({ apikey: NET.key, 'Content-Type': 'application/json' });
const NAME_RE = /^[A-Za-z0-9 ._\-àèéìòùÀÈÉÌÒÙ]{2,16}$/;

export function cleanName(v) { return String(v || '').replace(/\s+/g, ' ').trim().slice(0, 16); }
export function validName(v) { return NAME_RE.test(cleanName(v)); }

/** i migliori giri (uno per pilota) */
export async function fetchTop(limit = 50) {
  const r = await fetch(`${NET.url}/rest/v1/leaderboard?select=name,car,best_lap_ms,device,created_at&order=best_lap_ms.asc&limit=${limit}`, { headers: H() });
  if (!r.ok) throw new Error(`classifica: ${r.status}`);
  return r.json();
}

/** invia un giro; rec: { name, car, mode, laps, best_lap_ms, race_ms, device } */
export async function submitScore(rec) {
  const body = { ...rec, name: cleanName(rec.name) };
  const r = await fetch(`${NET.url}/rest/v1/scores`, { method: 'POST', headers: { ...H(), Prefer: 'return=minimal' }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error(`invio: ${r.status} ${await r.text().catch(() => '')}`);
}
