// Classifica di "Carica il tuk-tuk", salvata su Netlify Blobs.
// Una chiave per punteggio: nessuna scrittura può cancellarne un'altra.
// La chiave inizia con (999 - punti), così l'ordine alfabetico è già la classifica.
import { getStore } from '@netlify/blobs';

const POSTI = 20;

export default async (req) => {
  const store = getStore({ name: 'classifica', consistency: 'strong' });

  if (req.method === 'POST') {
    const body = await req.json().catch(() => null);
    const nome = String(body?.nome ?? '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, 18);
    const punti = Number(body?.punti);
    if (!nome || !Number.isInteger(punti) || punti < 1 || punti > 150) return new Response('Dati non validi', { status: 400 });
    // l'id della partita arriva dal gioco: rispedirla (nuovo tentativo o nome corretto) non crea doppioni
    const id = /^\d{13}-[0-9a-f]{8}$/.test(body.id) ? body.id : `${Date.now()}-${crypto.randomUUID().slice(0, 8)}`;
    const key = `${String(999 - punti).padStart(3, '0')}-${id}`;
    await store.setJSON(key, { nome, punti });
  } else if (req.method !== 'GET') {
    return new Response('Metodo non ammesso', { status: 405 });
  }

  const { blobs } = await store.list();
  const top = [];
  const seen = new Set();
  // per ogni nome conta solo il punteggio migliore
  blobs.sort((a, b) => a.key.localeCompare(b.key));
  for (let i = 0; i < blobs.length && top.length < POSTI; i += 40) {
    const rows = await Promise.all(blobs.slice(i, i + 40).map(({ key }) => store.get(key, { type: 'json' })));
    for (const row of rows) {
      if (top.length === POSTI) break;
      if (!row || seen.has(row.nome.toLowerCase())) continue;
      seen.add(row.nome.toLowerCase());
      top.push(row);
    }
  }
  return Response.json(top, { headers: { 'Cache-Control': 'no-store' } });
};

export const config = { path: '/api/classifica' };
