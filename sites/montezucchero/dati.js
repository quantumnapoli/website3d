// MONTEZUCCHERO: scelte della torta e conto delle porzioni
// «con» è la colata che sta bene con quella crema; f = fondo, i = inchiostro
export const CREME = [
  { id: 'panna', nome: 'Panna', f: '#5e3c9c', i: '#ffffff' },
  { id: 'pistacchio', nome: 'Pistacchio', f: '#9b1433', i: '#ffffff' },
  { id: 'cacao', nome: 'Cacao', f: '#f3cda6', i: '#25143f' },
  { id: 'limone', nome: 'Limone', f: '#1d5f6b', i: '#ffffff' },
];
const colata = (foto, crema) => (foto === 'nozze' ? '' : crema === 'limone' || (crema === 'panna' && foto === 'cara') ? '_caramello' : '_fondente');
export const SOPRA = {
  1: [{ id: 'frutta', nome: 'Frutta', testo: 'fragole e mirtilli', foto: 'frutti' }, { id: 'macaron', nome: 'Macaron', testo: 'macaron e marshmallow', foto: 'cara' }],
  2: [{ id: 'frutta', nome: 'Frutta', testo: 'fragole e mirtilli', foto: 'due' }, { id: 'macaron', nome: 'Macaron', testo: 'frutta e macaron', foto: 'duemac' }],
  3: [{ id: 'fiori', nome: 'Fiori', testo: 'fresie bianche', foto: 'nozze' }],
};
export const foto = (base, crema) => `media/torte/${base}_${crema}${colata(base, crema)}.webp`;
export const sulbordo = (base, crema) => ({ _caramello: 'colata di caramello', _fondente: 'colata di cioccolato fondente', '': 'lavorata a righe' })[colata(base, crema)];
export const DENTRO = [
  { id: 'ciliegie', nome: 'Panna e ciliegie', all: 'glutine, uova, latte, soia' },
  { id: 'pistacchio', nome: 'Pistacchio e lamponi', all: 'glutine, uova, latte, frutta a guscio' },
  { id: 'cacao', nome: 'Cacao e panna', all: 'glutine, uova, latte, soia' },
  { id: 'limone', nome: 'Limone', all: 'glutine, uova, latte' },
];
// porzioni: una fetta da dessert copre circa 28 cm² di torta alta 10 cm
export const MISURE = [16, 20, 24, 28, 32, 36, 40];
export const fette = (d) => Math.floor((Math.PI * d * d) / 4 / 28);
/** diametri più piccoli che bastano per n persone, con piani distanti almeno 8 cm */
export function calcola(piani, persone) {
  const somme = piani === 1 ? MISURE.map((d) => [d]) : piani === 2 ? MISURE.filter((d) => d >= 24).map((d) => [d, d - 8]) : MISURE.filter((d) => d >= 32).map((d) => [d, d - 8, d - 16]);
  const c = somme.map((d) => ({ d, n: d.reduce((a, x) => a + fette(x), 0) })), ok = c.find((x) => x.n >= persone);
  return ok ? { ...ok, basta: true } : { ...c[c.length - 1], basta: false };
}
