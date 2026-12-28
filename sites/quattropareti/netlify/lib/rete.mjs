// Risposte, lettura del corpo e controllo dell'origine per le funzioni.
import { Errore } from './archivio.mjs';

export const json = (dati, stato = 200, intestazioni = {}) => Response.json(dati, { status: stato, headers: { 'cache-control': 'no-store', ...intestazioni } });

export async function corpo(req) {
  if (!req.headers.get('content-type')?.startsWith('application/json')) throw new Errore(415, 'Richiesta non valida.');
  const t = await req.text();
  if (t.length > 160_000) throw new Errore(413, 'Dati troppo grandi.');
  try { return JSON.parse(t || '{}') ?? {}; } catch { throw new Errore(400, 'Richiesta non valida.'); }
}

export const gestisci = (fn) => async (req, context) => {
  try {
    // le modifiche si accettano solo dalle pagine di questo sito
    if (req.method !== 'GET' && req.headers.get('origin') !== new URL(req.url).origin) throw new Errore(403, 'Richiesta rifiutata.');
    return await fn(req, context);
  } catch (e) {
    if (e instanceof Errore) return json({ errore: e.message }, e.stato);
    console.error(e);
    return json({ errore: 'Qualcosa non ha funzionato: riprova tra poco.' }, 500);
  }
};
