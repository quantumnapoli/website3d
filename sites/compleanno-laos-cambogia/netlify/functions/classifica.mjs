// Classifica di "Carica il tuk-tuk", salvata su Netlify Blobs.
// Una chiave per punteggio: nessuna scrittura può cancellarne un'altra.
// La chiave inizia con (999 - punti), così l'ordine alfabetico è già la classifica.
import { getStore } from '@netlify/blobs';

export default async (req) => {
  const store = getStore({ name: 'classifica', consistency: 'strong' });

  if (req.method === 'POST') {
    const body = await req.json().catch(() => null);
    const nome = String(body?.nome ?? '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, 18);
    const punti = Number(body?.punti);
    if (!nome || !Number.isInteger(punti) || punti < 1 || punti > 150) return new Response('Dati non validi', { status: 400 });
    const key = `${String(999 - punti).padStart(3, '0')}-${Date.now()}-${crypto.randomUUID().slice(0, 8)}`;
    await store.setJSON(key, { nome, punti });
  } else if (req.method !== 'GET') {
    return new Response('Metodo non ammesso', { status: 405 });
  }

  const { blobs } = await store.list();
  const top = [];
  const seen = new Set();
  // per ogni nome conta solo il punteggio migliore
  for (const { key } of blobs.sort((a, b) => a.key.localeCompare(b.key))) {
    if (top.length === 5) break;
    const row = await store.get(key, { type: 'json' });
    if (!row || seen.has(row.nome.toLowerCase())) continue;
    seen.add(row.nome.toLowerCase());
    top.push(row);
  }
  return Response.json(top, { headers: { 'Cache-Control': 'no-store' } });
};

export const config = { path: '/api/classifica' };
