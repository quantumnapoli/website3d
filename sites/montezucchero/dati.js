// Montezucchero: torte, strati, scelte e conto delle porzioni.
// geo: centro, raggio, cima e base della faccia tagliata (frazioni della foto) · salto: quanto la parete davanti sta più in basso (base, cima)
// strati: quota nella foto orizzontale e nome · briciole: tinte prese dalla torta
export const TORTE = [
  { id: 'viola', nome: 'mirtilli', voce: 'una torta ai mirtilli', ink: '#fbf4ff', fondo: '#7a52bf', briciole: ['#ecd9ab', '#dcc38d', '#f6f0ee', '#6a63c4', '#3a1838'],
    o: { geo: [.5, .262, .345, .757], salto: [.078, .06], lato: 1, bacca: [.2325, .748, .0465, .055] }, v: { geo: [.505, .364, .455, .625], salto: [.036, .029], lato: 1, bacca: [.1398, .6205, .02, .085] },
    strati: [[.25, 'More, mirtilli, timo'], [.395, 'Pan di Spagna'], [.475, 'Confettura di mirtilli'], [.527, 'Mousse ai mirtilli'], [.622, 'Crema al latte'], [.7, 'Pan di Spagna ai mirtilli']] },
  { id: 'limone', nome: 'limone', voce: 'una torta al limone', ink: '#3b2300', fondo: '#f7da48', briciole: ['#e8b94b', '#d9a233', '#fbf1cf', '#ffd23e', '#c98b2a'],
    o: { geo: [.492, .278, .345, .748], salto: [.058, .04], lato: 1 }, v: { geo: [.495, .29, .465, .602], salto: [.021, .015], lato: 1 },
    strati: [[.17, 'Limone candito'], [.305, 'Meringa bruciata'], [.4, 'Biscotto al limone'], [.462, 'Curd di limone'], [.512, 'Crema al limone'], [.71, 'Ancora biscotto']] },
  { id: 'pistacchio', nome: 'pistacchio', voce: 'una torta al pistacchio', ink: '#18210a', fondo: '#97a862', briciole: ['#7fa03a', '#97b84f', '#f3ecc8', '#c3a93c', '#cf1f30'],
    o: { geo: [.497, .304, .35, .833], salto: [.069, .07], lato: 1 }, v: { geo: [.5, .322, .45, .609], salto: [.025, .022], lato: 1 },
    strati: [[.22, 'Lamponi e granella'], [.405, 'Biscotto al pistacchio'], [.468, 'Crema al latte'], [.522, 'Pralinato di pistacchi'], [.655, 'Lamponi interi'], [.726, 'Gelatina di lamponi']] },
  { id: 'cacao', nome: 'cacao', voce: 'una torta al cacao', ink: '#fbeadd', fondo: '#5a2516', briciole: ['#a0623c', '#3b1a10', '#8a4f2e', '#c98a34', '#e0b36a'],
    o: { geo: [.5, .28, .385, .748], salto: [.084, .075], lato: 1 }, v: { geo: [.505, .378, .48, .639], salto: [.035, .032], lato: 1 },
    strati: [[.26, 'Scaglie di fondente'], [.425, 'Mousse al cioccolato'], [.485, 'Biscotto al cacao'], [.585, 'Caramello'], [.668, 'Ancora biscotto'], [.722, 'Croccante di nocciole']] },
  { id: 'fragola', nome: 'fragole', voce: 'una torta panna e fragole', ink: '#fff3ee', fondo: '#c0141b', briciole: ['#f0cf8c', '#e2b970', '#fff6ef', '#fffaf5', '#d5252b'],
    o: { geo: [.5, .284, .42, .812], salto: [.04, .045], lato: 1 }, v: { geo: [.505, .308, .48, .633], salto: [.018, .016], lato: 1 },
    strati: [[.25, 'Fragole'], [.445, 'Pan di Spagna'], [.505, 'Fragole intere'], [.574, 'Confettura di fragole'], [.68, 'Panna montata'], [.77, 'Pan di Spagna']] },
  { id: 'nozze', nome: 'nozze', voce: 'una torta di nozze', ink: '#0c2536', fondo: '#86b4cf', briciole: ['#f0dba4', '#e6cb8a', '#fffaf0', '#f3b9c6', '#fbeeb0'],
    o: { geo: [.495, .226, .155, .822], salto: [.052, .012], lato: -1 }, v: { geo: [.5, .325, .4, .699], salto: [.018, .006], lato: -1 },
    strati: [[.255, 'Sopra, crema ai lamponi'], [.488, 'In mezzo, crema al limone'], [.72, 'Sotto, confettura di fragole']] },
];

/* ---------- componi ---------- */
export const PIANI = [{ id: 1, nome: 'Uno' }, { id: 2, nome: 'Due' }, { id: 3, nome: 'Tre' }];
export const CREME = [
  { id: 'panna', nome: 'Panna', testo: 'panna', f: '#5e3c9c', i: '#fbf4ff' },
  { id: 'pistacchio', nome: 'Pistacchio', testo: 'crema al pistacchio', f: '#9b1433', i: '#fff3ee' },
  { id: 'cacao', nome: 'Cacao', testo: 'crema al cacao', f: '#f3cda6', i: '#3a170b' },
  { id: 'limone', nome: 'Limone', testo: 'crema al limone', f: '#195763', i: '#fff8e2' },
];
const colata = (foto, crema) => (foto === 'nozze' ? '' : crema === 'limone' || (crema === 'panna' && foto === 'cara') ? '_caramello' : '_fondente');
export const SOPRA = {
  1: [{ id: 'frutta', nome: 'Frutta', testo: 'fragole e mirtilli', foto: 'frutti' }, { id: 'macaron', nome: 'Macaron', testo: 'macaron e marshmallow', foto: 'cara' }],
  2: [{ id: 'frutta', nome: 'Frutta', testo: 'fragole e mirtilli', foto: 'due' }, { id: 'macaron', nome: 'Macaron', testo: 'frutta e macaron', foto: 'duemac' }],
  3: [{ id: 'fiori', nome: 'Fiori', testo: 'fresie bianche', foto: 'nozze' }],
};
export const DENTRO = [
  { id: 'ciliegie', nome: 'Panna e ciliegie', testo: 'panna e ciliegie', all: 'glutine, uova, latte, soia' },
  { id: 'pistacchio', nome: 'Pistacchio e lamponi', testo: 'pistacchio e lamponi', all: 'glutine, uova, latte, frutta a guscio' },
  { id: 'cacao', nome: 'Cacao e caramello', testo: 'cacao e caramello', all: 'glutine, uova, latte, soia' },
  { id: 'limone', nome: 'Curd di limone', testo: 'curd di limone', all: 'glutine, uova, latte' },
];
export const figura = (base, crema) => `media/torte/${base}_${crema}${colata(base, crema)}.webp`;
export const sulbordo = (base, crema) => ({ _caramello: 'colata di caramello', _fondente: 'colata di fondente', '': 'lavorata a righe' })[colata(base, crema)];

/* ---------- porzioni: una fetta da dessert copre circa 28 cm² di torta alta 10 cm ---------- */
export const MISURE = [16, 20, 24, 28, 32, 36, 40];
export const fette = (d) => Math.floor((Math.PI * d * d) / 4 / 28);
/** Diametri più piccoli che bastano per n persone, con piani distanti almeno 8 cm. */
export function calcola(piani, persone) {
  const somme = piani === 1 ? MISURE.map((d) => [d]) : piani === 2 ? MISURE.filter((d) => d >= 24).map((d) => [d, d - 8]) : MISURE.filter((d) => d >= 32).map((d) => [d, d - 8, d - 16]);
  const c = somme.map((d) => ({ d, n: d.reduce((a, x) => a + fette(x), 0) })), ok = c.find((x) => x.n >= persone);
  return ok ? { ...ok, basta: true } : { ...c[c.length - 1], basta: false };
}
/** Quanti piani servono di solito. */
export const pianiPer = (persone) => (persone <= 21 ? 1 : persone <= 44 ? 2 : 3);
