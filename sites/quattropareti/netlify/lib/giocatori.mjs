// Giocatori dimostrativi (persone inventate, foto generate): riempiono il calendario finché il circolo non apre.
// Sono sempre segnati come esempi nell'interfaccia.
export const ESEMPI = [
  ['es01', 'Chiara', 'destra', 'destro', 2], ['es02', 'Davide', 'sinistra', 'destro', 3], ['es03', 'Marta', 'destra', 'destro', 2],
  ['es04', 'Franco', 'destra', 'mancino', 3], ['es05', 'Samuele', 'sinistra', 'mancino', 4], ['es06', 'Giulia', 'entrambi', 'destro', 1],
  ['es07', 'Peppe', 'sinistra', 'destro', 2], ['es08', 'Lin', 'destra', 'destro', 3], ['es09', 'Nico', 'sinistra', 'destro', 4],
  ['es10', 'Rosa', 'entrambi', 'mancino', 2], ['es11', 'Tommaso', 'destra', 'destro', 1], ['es12', 'Aurora', 'sinistra', 'destro', 3],
].map(([id, nome, lato, mano, livello]) => ({ id, nome, lato, mano, livello, foto: `media/giocatori/${id}.webp`, esempio: true }));

// generatore stabile: stessa data e stesso orario danno sempre gli stessi esempi
function caso(seme) {
  let h = 2166136261;
  for (const c of seme) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; };
}

/** Per un giorno e un orario restituisce {campo: [4 posti: id o null]}. Nessun esempio gioca in due campi insieme. */
export function esempiDi(data, ora, campi) {
  const r = caso(`${data} ${ora}`), liberi = [...ESEMPI], esito = {};
  const sera = ora >= '17:00' && ora <= '20:00';
  for (const campo of campi) {
    const posti = [null, null, null, null];
    // quanti giocatori: di sera i campi sono più pieni
    const x = r(), n = sera ? (x < 0.14 ? 0 : x < 0.34 ? 1 : x < 0.58 ? 2 : x < 0.86 ? 3 : 4) : (x < 0.58 ? 0 : x < 0.72 ? 1 : x < 0.86 ? 2 : x < 0.94 ? 3 : 4);
    const livello = 1 + Math.floor(r() * 4);
    for (let i = 0; i < n; i++) {
      const adatti = liberi.filter((g) => Math.abs(g.livello - livello) <= 1);
      if (!adatti.length) break;
      const g = adatti[Math.floor(r() * adatti.length)];
      liberi.splice(liberi.indexOf(g), 1);
      // posti pari = lato sinistro, dispari = lato destro
      const preferiti = [0, 1, 2, 3].filter((p) => !posti[p] && (g.lato === 'entrambi' || (p % 2 ? 'destra' : 'sinistra') === g.lato));
      const tutti = preferiti.length ? preferiti : [0, 1, 2, 3].filter((p) => !posti[p]);
      posti[tutti[Math.floor(r() * tutti.length)]] = g.id;
    }
    esito[campo] = posti;
  }
  return esito;
}
