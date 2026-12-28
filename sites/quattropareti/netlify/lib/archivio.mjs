// Archivio su Netlify Blobs. Ogni modifica usa la scrittura condizionata (etag): se due persone scrivono insieme,
// la seconda rilegge e riprova, quindi un posto non può essere preso due volte.
import { getStore } from '@netlify/blobs';

export class Errore extends Error {
  constructor(stato, messaggio) { super(messaggio); this.stato = stato; }
}

export const archivio = () => getStore({ name: 'padel', consistency: 'strong' });

export const leggi = (chiave) => archivio().get(chiave, { type: 'json' });

/** Legge, passa i dati a `fn`, riscrive solo se nel frattempo nessuno li ha cambiati. `fn` che restituisce undefined non scrive. */
export async function modifica(chiave, fn) {
  const a = archivio();
  for (let giro = 0; giro < 8; giro++) {
    const c = await a.getWithMetadata(chiave, { type: 'json' });
    const nuovo = await fn(c ? structuredClone(c.data) : null);
    if (nuovo === undefined) return c?.data ?? null;
    const r = await a.setJSON(chiave, nuovo, c ? { onlyIfMatch: c.etag } : { onlyIfNew: true });
    if (r.modified) return nuovo;
    await new Promise((ok) => setTimeout(ok, 25 + Math.random() * 60 * (giro + 1)));
  }
  throw new Errore(409, 'Troppe richieste nello stesso momento: riprova.');
}
