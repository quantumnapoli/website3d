// Iscrizione e accesso, con un limite di tentativi per indirizzo IP.
import { gestisci, json, corpo } from '../lib/rete.mjs';
import { iscrivi, accedi, apriSessione } from '../lib/utenti.mjs';
import { Errore } from '../lib/archivio.mjs';

export default gestisci(async (req) => {
  if (req.method !== 'POST') throw new Errore(405, 'Richiesta non valida.');
  const d = await corpo(req);
  const id = new URL(req.url).pathname.endsWith('/iscrizione') ? await iscrivi(d) : await accedi(d);
  return json({ ok: true }, 200, { 'set-cookie': await apriSessione(req, id) });
});

export const config = {
  path: ['/api/accesso', '/api/iscrizione'],
  rateLimit: { windowLimit: 15, windowSize: 60, aggregateBy: ['ip', 'domain'] },
};
