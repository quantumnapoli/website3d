// Risposte all'invito, salvate su Netlify Blobs. Ogni risposta ha la sua chiave: nessuna ne cancella un'altra.
// Nell'elenco, per ogni nome vale l'ultima risposta: chi cambia idea risponde di nuovo.
import { getStore } from '@netlify/blobs';
import { createHash, timingSafeEqual } from 'node:crypto';

const headers = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' };

// La password dell'elenco sta solo nella variabile LISTA_PASSWORD su Netlify, mai nel codice.
const digest = (v) => createHash('sha256').update(v).digest();
function allowed(req) {
  const secret = process.env.LISTA_PASSWORD, given = (req.headers.get('authorization') ?? '').replace(/^Bearer /, '');
  return !!secret && timingSafeEqual(digest(given), digest(encodeURIComponent(secret)));
}

export default async (req) => {
  const store = getStore({ name: 'presenze', consistency: 'strong' });

  if (req.method === 'POST') {
    const body = await req.json().catch(() => null);
    if (body?.sito) return Response.json({ ok: true }, { headers }); // campo trappola: lo compilano solo i bot
    const nome = String(body?.nome ?? '').replace(/[\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);
    const viene = body?.viene, persone = viene === true ? Number(body?.persone) : 0;
    if (!nome || typeof viene !== 'boolean' || !Number.isInteger(persone) || persone > 20 || (viene && persone < 1)) return new Response('Dati non validi', { status: 400, headers });
    const quando = Date.now();
    await store.setJSON(`${quando}-${crypto.randomUUID().slice(0, 8)}`, { nome, viene, persone, quando });
    return Response.json({ ok: true }, { headers });
  }
  if (req.method !== 'GET') return new Response('Metodo non ammesso', { status: 405, headers });

  if (!allowed(req)) return new Response('Password errata', { status: 401, headers });

  const { blobs } = await store.list();
  const rows = (await Promise.all(blobs.map(({ key }) => store.get(key, { type: 'json' })))).filter(Boolean);
  const last = new Map();
  rows.sort((a, b) => a.quando - b.quando).forEach((r) => last.set(r.nome.toLocaleLowerCase('it'), r));
  return Response.json([...last.values()].sort((a, b) => b.quando - a.quando), { headers });
};

export const config = { path: '/api/presenze' };
