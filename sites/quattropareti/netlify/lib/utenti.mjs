// Account: email e password (scrypt), sessione in cookie HttpOnly, profilo da giocatore.
import { randomBytes, scrypt, timingSafeEqual, createHash } from 'node:crypto';
import { promisify } from 'node:util';
import { archivio, leggi, Errore } from './archivio.mjs';

const cifra = promisify(scrypt);
const impronta = (t) => createHash('sha256').update(t).digest('hex');
const codice = (n) => randomBytes(n).toString('base64url');
const DURATA = 30 * 24 * 3600;

export const pulisci = (s, max = 24) => String(s ?? '').replace(/[\p{Cc}\p{Cf}<>]/gu, '').replace(/\s+/g, ' ').trim().slice(0, max);

export function profilo(d) {
  const nome = pulisci(d.nome);
  if (nome.length < 2) throw new Errore(400, 'Scrivi il nome con cui vuoi comparire.');
  if (!['destra', 'sinistra', 'entrambi'].includes(d.lato)) throw new Errore(400, 'Scegli il lato del campo.');
  if (!['destro', 'mancino'].includes(d.mano)) throw new Errore(400, 'Scegli se sei destro o mancino.');
  const livello = Number(d.livello);
  if (![1, 2, 3, 4].includes(livello)) throw new Errore(400, 'Scegli il livello.');
  return { nome, lato: d.lato, mano: d.mano, livello };
}

/** La foto arriva già ridotta dal browser (JPEG quadrato, senza dati di scatto). */
export function fotoDa(dato) {
  if (!dato) return null;
  const m = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(dato);
  const b = m && Buffer.from(m[1], 'base64');
  if (!b || b.length < 100 || b.length > 90_000 || b[0] !== 0xff || b[1] !== 0xd8 || b[2] !== 0xff) throw new Errore(400, 'La foto non è leggibile: scegline un’altra.');
  return b;
}

const posta = (e) => String(e ?? '').trim().toLowerCase();
const chiaveMail = (e) => `email/${impronta(e)}`;

export async function iscrivi(d) {
  const email = posta(d.email), password = String(d.password ?? '');
  if (email.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Errore(400, 'Controlla l’indirizzo email.');
  if (password.length < 8 || password.length > 72) throw new Errore(400, 'La password va da 8 a 72 caratteri.');
  if (!d.consenso) throw new Errore(400, 'Per iscriverti devi accettare come vengono usati i dati.');
  const p = profilo(d), foto = fotoDa(d.foto);
  const a = archivio(), id = codice(12), sale = codice(16);
  const preso = await a.setJSON(chiaveMail(email), { id }, { onlyIfNew: true });
  if (!preso.modified) throw new Errore(409, 'Con questa email c’è già un account: prova ad accedere.');
  await a.setJSON(`credenziali/${id}`, { sale, chiave: (await cifra(password, sale, 32)).toString('base64'), email });
  if (foto) await a.set(`foto/${id}`, new Blob([foto]));
  await a.setJSON(`utenti/${id}`, { id, ...p, foto: foto ? Date.now() : 0 });
  return id;
}

export async function accedi(d) {
  const email = posta(d.email), password = String(d.password ?? '').slice(0, 72);
  const trovato = await leggi(chiaveMail(email));
  const cr = trovato && (await leggi(`credenziali/${trovato.id}`));
  // si calcola comunque l'hash, così i tempi di risposta non rivelano se l'email esiste
  const prova = await cifra(password, cr?.sale ?? 'x', 32);
  if (!cr || !timingSafeEqual(prova, Buffer.from(cr.chiave, 'base64'))) throw new Errore(401, 'Email o password non corrette.');
  return trovato.id;
}

export async function passwordGiusta(id, password) {
  const cr = await leggi(`credenziali/${id}`);
  if (!cr) return false;
  return timingSafeEqual(await cifra(String(password ?? '').slice(0, 72), cr.sale, 32), Buffer.from(cr.chiave, 'base64'));
}

const cookie = (req, valore, secondi) => `qp_s=${valore}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${secondi}${new URL(req.url).protocol === 'https:' ? '; Secure' : ''}`;
const gettone = (req) => /(?:^|;\s*)qp_s=([A-Za-z0-9_-]{20,})/.exec(req.headers.get('cookie') ?? '')?.[1];

export async function apriSessione(req, id) {
  const t = codice(32);
  await archivio().setJSON(`sessioni/${impronta(t)}`, { id, scade: Date.now() + DURATA * 1000 });
  return cookie(req, t, DURATA);
}

export async function chiudiSessione(req) {
  const t = gettone(req);
  if (t) await archivio().delete(`sessioni/${impronta(t)}`);
  return cookie(req, '', 0);
}

export async function chiSono(req) {
  const t = gettone(req);
  if (!t) return null;
  const s = await leggi(`sessioni/${impronta(t)}`);
  if (!s || s.scade < Date.now()) return null;
  return leggi(`utenti/${s.id}`); // null se l'account è stato cancellato
}

export async function cancella(id) {
  const a = archivio(), cr = await leggi(`credenziali/${id}`);
  if (cr) await a.delete(chiaveMail(cr.email));
  await Promise.all([`credenziali/${id}`, `utenti/${id}`, `foto/${id}`, `avvisi/${id}`, `push/${id}`].map((k) => a.delete(k)));
}
