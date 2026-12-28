// Partite, profilo e notifiche.
import { gestisci, json, corpo } from '../lib/rete.mjs';
import { Errore, archivio, leggi, modifica } from '../lib/archivio.mjs';
import { chiSono, chiudiSessione, cancella, passwordGiusta, profilo, fotoDa } from '../lib/utenti.mjs';
import { calendario, entra, aggiungi, esci, segui, escidaTutto } from '../lib/partite.mjs';
import { avvisa, chiavi, iscrizioneValida, salvaPush, togliPush } from '../lib/avvisi.mjs';

export default gestisci(async (req, context) => {
  const via = new URL(req.url).pathname.replace(/^\/api\//, ''), metodo = req.method;
  if (via === 'uscita' && metodo === 'POST') return json({ ok: true }, 200, { 'set-cookie': await chiudiSessione(req) });
  if (via === 'chiave-push' && metodo === 'GET') return json({ chiave: (await chiavi()).publicKey });

  const io = await chiSono(req);
  const stato = async (chi = io, extra = {}) => json({ ...(await calendario(chi)), io: chi && { ...chi, foto: chi.foto ? `api/foto/${chi.id}?v=${chi.foto}` : null }, avvisi: chi ? (await leggi(`avvisi/${chi.id}`))?.lista ?? [] : [], ...extra });
  if (via === 'calendario' && metodo === 'GET') return stato();

  if (!io) throw new Errore(401, 'Accedi o crea il tuo profilo per continuare.');
  if (via.startsWith('foto/') && metodo === 'GET') {
    const id = via.slice(5);
    const f = /^[A-Za-z0-9_-]{16}$/.test(id) && (await archivio().get(`foto/${id}`, { type: 'arrayBuffer' }));
    if (!f) throw new Errore(404, 'Foto non trovata.');
    return new Response(f, { headers: { 'content-type': 'image/jpeg', 'cache-control': 'private, max-age=86400', 'x-content-type-options': 'nosniff' } });
  }

  const d = await corpo(req);
  const sito = context.site?.url?.startsWith('https:') ? context.site.url : 'https://quattropareti-concept.netlify.app';
  // le notifiche partono dopo la risposta, così chi tocca non aspetta
  const spedisci = (...a) => context.waitUntil(Promise.all(a.filter(Boolean).map((x) => avvisa(x.ids, x.avviso, sito))));

  if (via === 'posto' && metodo === 'POST') { spedisci(await entra(io, d, d.pos)); return stato(); }
  if (via === 'posto' && metodo === 'DELETE') { spedisci(await esci(io, d, d.pos)); return stato(); }
  if (via === 'ospite' && metodo === 'POST') { spedisci(await aggiungi(io, d, d.pos, d)); return stato(); }
  if (via === 'segui' && metodo === 'POST') { await segui(io, d, !!d.attivo); return stato(); }
  if (via === 'letti' && metodo === 'POST') { await modifica(`avvisi/${io.id}`, (a) => a && { lista: a.lista.map((x) => ({ ...x, letto: true })) }); return stato(); }
  if (via === 'push' && metodo === 'POST') { await salvaPush(io.id, iscrizioneValida(d.iscrizione)); return json({ ok: true }); }
  if (via === 'push' && metodo === 'DELETE') { await togliPush(io.id, String(d.endpoint)); return json({ ok: true }); }

  if (via === 'io' && metodo === 'PUT') {
    const foto = fotoDa(d.foto), nuovo = { ...io, ...profilo(d) };
    if (foto) { await archivio().set(`foto/${io.id}`, new Blob([foto])); nuovo.foto = Date.now(); }
    await archivio().setJSON(`utenti/${io.id}`, nuovo);
    return stato(nuovo);
  }
  if (via === 'io' && metodo === 'DELETE') {
    if (!(await passwordGiusta(io.id, d.password))) throw new Errore(403, 'La password non è corretta.');
    const avvisi = await escidaTutto(io);
    await cancella(io.id);
    spedisci(...avvisi);
    return json({ ok: true }, 200, { 'set-cookie': await chiudiSessione(req) });
  }
  throw new Errore(404, 'Richiesta non riconosciuta.');
});

export const config = { path: '/api/*', excludedPath: ['/api/accesso', '/api/iscrizione'] };
