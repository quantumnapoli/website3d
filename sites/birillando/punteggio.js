// Punteggio del bowling con le regole vere: strike, spare e decimo frame.
// Una partita è la lista dei birilli abbattuti, tiro per tiro.

/** Divide i tiri in dieci frame. chiuso = non aspetta altri tiri; totale = null finché mancano i bonus. */
export function frame(tiri) {
  const out = []; let i = 0, somma = 0, noto = true;
  for (let f = 0; f < 10; f++) {
    const a = tiri[i], b = tiri[i + 1], c = tiri[i + 2];
    let t, chiuso, punti = null;
    if (f < 9) {
      const strike = a === 10;
      t = strike ? [10] : [a, b].filter((v) => v !== undefined);
      chiuso = strike || b !== undefined;
      if (strike) { if (b !== undefined && c !== undefined) punti = 10 + b + c; }
      else if (b !== undefined) { if (a + b === 10) { if (c !== undefined) punti = 10 + c; } else punti = a + b; }
      i += strike ? 1 : 2;
    } else {
      const bonus = a === 10 || a + b === 10;
      t = [a, b, bonus ? c : undefined].filter((v) => v !== undefined);
      chiuso = b !== undefined && (!bonus || c !== undefined);
      if (chiuso) punti = t.reduce((x, y) => x + y, 0);
      i += 3;
    }
    if (punti === null) noto = false; else if (noto) somma += punti;
    out.push({ tiri: t, chiuso, totale: noto ? somma : null });
  }
  return out;
}
/** Frame in corso (0..9), oppure 10 a partita finita. */
export const corrente = (tiri) => { const k = frame(tiri).findIndex((f) => !f.chiuso); return k < 0 ? 10 : k; };
/** Birilli in piedi prima del prossimo tiro: 10 a inizio frame (e dopo strike o spare nel decimo). */
export function restano(tiri) {
  const k = corrente(tiri); if (k > 9) return 0;
  const t = frame(tiri)[k].tiri;
  if (k < 9) return t.length ? 10 - t[0] : 10;
  if (!t.length || t[0] === 10 && t.length === 1) return 10;
  if (t.length === 1) return 10 - t[0];
  return t[0] !== 10 ? 10 : t[1] === 10 ? 10 : 10 - t[1];
}
/** Simboli da scrivere nelle caselle: X, /, –, numero. */
export function simboli(f, k) {
  return f.tiri.map((v, j) => {
    const prima = f.tiri[j - 1];
    const intero = k === 9 ? j === 0 || (j === 1 && f.tiri[0] === 10) || (j === 2 && (f.tiri[1] === 10 || f.tiri[0] !== 10)) : j === 0;
    if (intero) return v === 10 ? 'X' : v === 0 ? '–' : String(v);
    return prima + v === 10 ? '/' : v === 0 ? '–' : String(v);
  });
}
export const totale = (tiri) => frame(tiri).reduce((m, f) => f.totale ?? m, 0);
