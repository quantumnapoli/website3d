// Le partite: ogni campo e orario ha 4 posti (0 e 1 da un lato della rete, 2 e 3 dall'altro; pari = lato sinistro, dispari = destro).
// Un giorno intero sta in un solo documento, così i controlli (posto libero, niente doppioni alla stessa ora) sono atomici.
import { CIRCOLO } from './circolo.mjs';
import { ESEMPI, esempiDi } from './giocatori.mjs';
import { leggi, modifica, Errore } from './archivio.mjs';
import { pulisci } from './utenti.mjs';

const orologio = new Intl.DateTimeFormat('en-CA', { timeZone: CIRCOLO.fuso, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
export function adesso() {
  const p = Object.fromEntries(orologio.formatToParts(new Date()).map((x) => [x.type, x.value]));
  return { data: `${p.year}-${p.month}-${p.day}`, ora: `${p.hour}:${p.minute}` };
}
export function finestra() {
  const [a, m, g] = adesso().data.split('-').map(Number);
  return Array.from({ length: CIRCOLO.giorni }, (_, i) => new Date(Date.UTC(a, m - 1, g + i)).toISOString().slice(0, 10));
}
const iniziata = (data, ora, n = adesso()) => data < n.data || (data === n.data && ora <= n.ora);
const giornoLungo = new Intl.DateTimeFormat('it-IT', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
const quando = ({ data, ora, campo }) => `${giornoLungo.format(new Date(`${data}T12:00:00Z`))} alle ${ora}, campo ${campo}`;
const mancano = (n) => (n === 0 ? 'Si gioca!' : n === 1 ? 'Manca 1 giocatore.' : `Mancano ${n} giocatori.`);

function controlla({ data, ora, campo }) {
  const r = { data: String(data), ora: String(ora), campo: Number(campo) };
  if (!finestra().includes(r.data) || !CIRCOLO.orari.includes(r.ora) || !CIRCOLO.campi.includes(r.campo)) throw new Errore(400, 'Orario non disponibile.');
  if (iniziata(r.data, r.ora)) throw new Errore(409, 'Questa partita è già iniziata.');
  return { ...r, k: `${r.ora}|${r.campo}` };
}
const posto = (p) => { if (!Number.isInteger(p) || p < 0 || p > 3) throw new Errore(400, 'Posto non valido.'); return p; };
const esempi = (data, ora) => (CIRCOLO.esempi ? esempiDi(data, ora, CIRCOLO.campi) : {});
/** Posti veri sopra quelli di esempio. */
const occupati = (es, partita) => [0, 1, 2, 3].map((i) => partita?.posti[i] ?? es?.[i] ?? null);
const vuota = () => ({ posti: [null, null, null, null], segue: [] });

/** Cambia una partita in modo atomico e restituisce l'avviso da mandare agli altri (o null). */
async function cambia(io, r, fn) {
  let avviso = null;
  await modifica(`giorno/${r.data}`, (giorno) => {
    avviso = null;
    const g = giorno ?? { partite: {} }, p = (g.partite[r.k] ??= vuota()), es = esempi(r.data, r.ora)[r.campo];
    const testo = fn(p, occupati(es, p), g);
    if (testo === undefined) return undefined;
    if (testo) {
      const liberi = occupati(es, p).filter((x) => !x).length;
      const giocatori = p.posti.filter((x) => x?.u).map((x) => x.u);
      avviso = { ids: [...giocatori, ...p.segue].filter((id) => liberi === 0 || id !== io.id), avviso: { testo: liberi === 0 ? `Partita al completo: ${quando(r)}. Si gioca!` : `${testo}: ${quando(r)}. ${mancano(liberi)}`, data: r.data, ora: r.ora, campo: r.campo } };
    }
    return g;
  });
  return avviso;
}

export async function entra(io, richiesta, numero) {
  const r = controlla(richiesta), n = posto(numero);
  const settimana = await Promise.all(finestra().map((d) => leggi(`giorno/${d}`)));
  const mie = settimana.flatMap((g) => Object.values(g?.partite ?? {})).filter((p) => p.posti.some((x) => x?.u === io.id)).length;
  return cambia(io, r, (p, ora, g) => {
    const mio = p.posti.findIndex((x) => x?.u === io.id);
    if (mio === n) return undefined;
    if (ora[n]) throw new Errore(409, 'Quel posto è appena stato preso: scegline un altro.');
    if (mio >= 0) { p.posti[n] = p.posti[mio]; p.posti[mio] = null; return null; } // cambio posto: nessun avviso
    const altrove = CIRCOLO.campi.find((c) => c !== r.campo && g.partite[`${r.ora}|${c}`]?.posti.some((x) => x?.u === io.id));
    if (altrove) throw new Errore(409, `A quell’ora giochi già nel campo ${altrove}.`);
    if (mie >= CIRCOLO.massimoPartite) throw new Errore(409, `Hai già ${mie} partite in programma: lasciane una per entrare in un’altra.`);
    p.posti[n] = { u: io.id };
    return `${io.nome} è in partita`;
  });
}

export async function aggiungi(io, richiesta, numero, d) {
  const r = controlla(richiesta), n = posto(numero), nome = pulisci(d.nome);
  if (nome.length < 2) throw new Errore(400, 'Scrivi il nome del tuo amico.');
  if (!['destro', 'mancino'].includes(d.mano)) throw new Errore(400, 'Indica se è destro o mancino.');
  return cambia(io, r, (p, ora) => {
    if (!p.posti.some((x) => x?.u === io.id)) throw new Errore(409, 'Prima entra tu nella partita.');
    if (ora[n]) throw new Errore(409, 'Quel posto è appena stato preso: scegline un altro.');
    p.posti[n] = { o: nome, m: d.mano, di: io.id };
    return `${io.nome} porta ${nome}`;
  });
}

/** Senza numero esco io con i miei amici; con il numero tolgo solo quell'amico. */
export async function esci(io, richiesta, numero) {
  const r = controlla(richiesta), solo = numero === undefined || numero === null ? null : posto(numero);
  return cambia(io, r, (p) => {
    const via = p.posti.map((x, i) => (solo === null ? x?.u === io.id || x?.di === io.id : i === solo && x?.di === io.id));
    if (!via.includes(true)) return undefined;
    p.posti = p.posti.map((x, i) => (via[i] ? null : x));
    return `${io.nome} ha liberato ${via.filter(Boolean).length > 1 ? 'dei posti' : 'un posto'}`;
  });
}

export async function segui(io, richiesta, attivo) {
  const r = controlla(richiesta);
  await cambia(io, r, (p) => {
    p.segue = p.segue.filter((id) => id !== io.id);
    if (attivo) p.segue = [...p.segue, io.id].slice(-40);
    return null;
  });
}

/** Cancellazione dell'account: via da tutte le partite in calendario. */
export async function escidaTutto(io) {
  const daAvvisare = [];
  for (const data of finestra()) {
    const g = await leggi(`giorno/${data}`);
    for (const [k, p] of Object.entries(g?.partite ?? {})) {
      const [ora, campo] = k.split('|'), dentro = p.posti.some((x) => x?.u === io.id || x?.di === io.id), seg = p.segue.includes(io.id);
      if ((!dentro && !seg) || iniziata(data, ora)) continue;
      if (seg) await segui(io, { data, ora, campo }, false);
      if (dentro) daAvvisare.push(await esci(io, { data, ora, campo }));
    }
  }
  return daAvvisare.filter(Boolean);
}

/** Tutta la settimana in una risposta: il browser filtra senza altre richieste. */
export async function calendario(io) {
  const giorni = finestra(), dati = await Promise.all(giorni.map((d) => leggi(`giorno/${d}`))), n = adesso();
  const veri = new Set();
  for (const g of dati) for (const p of Object.values(g?.partite ?? {})) for (const x of p.posti) if (x?.u || x?.di) veri.add(x.u ?? x.di);
  const profili = new Map((await Promise.all([...veri].map((id) => leggi(`utenti/${id}`)))).filter(Boolean).map((u) => [u.id, u]));
  // chi non ha fatto l'accesso vede lato, mano e livello degli iscritti, ma non nome e foto
  const sigla = new Map([...profili.keys()].map((id, i) => [id, io ? id : `r${i + 1}`]));
  const giocatori = Object.fromEntries(ESEMPI.map((e) => [e.id, e]));
  for (const [id, u] of profili) giocatori[sigla.get(id)] = { id: sigla.get(id), lato: u.lato, mano: u.mano, livello: u.livello, ...(io ? { nome: u.nome, foto: u.foto ? `api/foto/${id}?v=${u.foto}` : null } : { nome: 'Iscritto', foto: null, nascosto: true }) };
  const mostra = (x) => {
    if (!x) return null;
    if (typeof x === 'string') return { g: x };
    if (x.u) return profili.has(x.u) ? { g: sigla.get(x.u) } : null;
    return profili.has(x.di) ? { o: io ? x.o : 'Ospite', m: x.m, di: sigla.get(x.di) } : null;
  };
  return {
    adesso: n, orari: CIRCOLO.orari, campi: CIRCOLO.campi, durata: CIRCOLO.durata, giocatori,
    giorni: giorni.map((data, i) => ({
      data,
      partite: CIRCOLO.orari.flatMap((ora) => {
        const es = esempi(data, ora);
        return CIRCOLO.campi.map((campo) => {
          const p = dati[i]?.partite[`${ora}|${campo}`];
          return { ora, campo, iniziata: iniziata(data, ora, n), segui: !!(io && p?.segue.includes(io.id)), posti: occupati(es[campo], p).map(mostra) };
        });
      }),
    })),
  };
}
