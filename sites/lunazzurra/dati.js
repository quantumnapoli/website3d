// PISCINE LUNAZZURRA: testi delle fasi, rivestimenti, camera del render (per agganciare le quote al fotogramma)
export const NF = 48;
// da/a: tempo del cantiere (0–1). q: quota [testo, punto xyz in metri, dove sta la scritta (dx, dy in px)]
export const FASI = [
  { a: 0.05, t: 'Tracciamo la vasca sul prato', p: 'Il perimetro si segna con picchetti e cordino, nel punto deciso durante il sopralluogo.' },
  { a: 0.275, t: 'Scaviamo', p: 'Lo scavo segue già la forma della vasca: gradini, zona bassa, zona per nuotare.', q: ['2,45 m nel punto più fondo', [3.1, 0, -2.45], 0.21] },
  { a: 0.365, t: 'Prepariamo il fondo', p: 'Ghiaia per far passare l’acqua piovana, poi uno strato di cemento magro per lavorare in piano.', q: ['Ghiaia e magrone, 14 cm', [-0.6, 0, -1.64], 0.31] },
  { a: 0.465, t: 'Armiamo la vasca', p: 'Due reti di ferro, sul fondo e nelle pareti. Reggono la spinta della terra e quella dell’acqua.', q: ['Rete doppia, maglia da 20 cm', [3.6, 0, -2.2], 0.4] },
  { a: 0.6, t: 'Gettiamo il cemento', p: 'Fondo e pareti diventano un pezzo solo. Poi si impermeabilizza e si riempie intorno.', q: ['Cemento armato, 26 cm', [4.13, 0, -1.3], 0.545] },
  { a: 0.832, t: 'Posiamo mosaico e pietra', p: 'Prima l’interno della vasca, tessera dopo tessera. Poi il bordo e il lastricato.', q: ['Tessere da 5 cm', [1.4, 0, -1.7], 0.7] },
  { a: 9, t: 'Riempiamo fino al bordo', p: 'L’acqua sale piano. Intanto si provano filtro, scarichi e luci.' },
];
export const RIV = [
  { id: 'azzurro', n: 'Mosaico azzurro', p: 'Tessere di vetro da 5 cm in quattro toni. L’acqua resta azzurra anche con il cielo coperto.', c: ['#2b93ad', '#5cbccb', '#a5dfe0', '#17708f'] },
  { id: 'verde', n: 'Mosaico verde', p: 'Tessere di vetro color salvia e smeraldo. Sta bene vicino a prato, ulivi e pietra.', c: ['#2b7a63', '#5da08a', '#9fcab6', '#1b5c4e'] },
  { id: 'sabbia', n: 'Telo sabbia', p: 'Telo in PVC armato saldato sul posto. Fondo liscio e acqua turchese chiara.', c: ['#ddd2bd'] },
  { id: 'pietra', n: 'Gres pietra', p: 'Lastre in gres grigio da 60 per 30. L’acqua diventa blu profondo e fa da specchio.', c: ['#7d8a90', '#8b979b', '#717e85', '#97a2a5'] },
];
const l = (a, b, u) => a + (b - a) * u, s = (x) => x * x * (3 - 2 * x);
export const CAMERA = {
  g: (t) => { const u = s(t); return { w: 1240, h: 827, f: l(43, 45, u), P: [l(-3.4, 0.8, u), l(-19, -18.4, u), l(5.9, 6.6, u)], T: [0.1, 1.2, 0.95], sh: 0.05 }; },
  p: (t) => { const u = s(t); return { w: 720, h: 926, f: 82, P: [l(-3.2, 1.2, u), -24.6, 8.6], T: [0, 1.2, 0.1], sh: 0 }; },
};
