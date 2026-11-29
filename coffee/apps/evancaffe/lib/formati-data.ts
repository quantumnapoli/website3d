// Componenti dell'esploso dei formati: packshot ufficiali (public/prod), posizioni sulla tavola.
export type C = { n: string; img: string; w: number; h: number; name: string; spec: string; x: number; y: number; size: number; depth: number };
export const AX = 0.63; // quota dell'asse
export const COMPS: C[] = [
  { n: '01', img: '/prod/p13.webp', w: 258, h: 240, name: 'Cialda Oro', spec: 'E.S.E. · 50/50', x: 0.08, y: 0.455, size: 96, depth: 0.6 },
  { n: '02', img: '/prod/p51.webp', w: 389, h: 361, name: 'Cialda Oro Ø 38', spec: 'diametro 38', x: 0.145, y: 0.82, size: 100, depth: 1.1 },
  { n: '03', img: '/prod/p47.webp', w: 395, h: 366, name: 'Espresso Italiano', spec: 'E.S.E. · 100% robusta', x: 0.21, y: 0.455, size: 104, depth: 0.8 },
  { n: '04', img: '/prod/p50.webp', w: 394, h: 379, name: '100% Arabica', spec: 'E.S.E. · cialda', x: 0.275, y: 0.82, size: 104, depth: 1.2 },
  { n: '05', img: '/prod/p52.webp', w: 396, h: 374, name: 'Cialda Dek', spec: 'E.S.E. · decaffeinata', x: 0.34, y: 0.455, size: 104, depth: 0.7 },
  { n: '06', img: '/prod/p48.webp', w: 384, h: 358, name: 'E Cafè Nègar', spec: 'E.S.E. · cialda', x: 0.405, y: 0.82, size: 104, depth: 1 },
  { n: '07', img: '/prod/p1.webp', w: 223, h: 560, name: 'Miscela Strong', spec: 'busta 250 g · grani/macinato', x: 0.5, y: 0.6, size: 118, depth: 0.4 },
  { n: '08', img: '/prod/p57.webp', w: 520, h: 501, name: 'Cialda Orzo', spec: 'E.S.E. / Ø 38 · 75 pz', x: 0.595, y: 0.82, size: 104, depth: 1.1 },
  { n: '09', img: '/prod/p56.webp', w: 520, h: 507, name: 'Cialda Cicoria', spec: 'E.S.E. / Ø 38 · 75 pz', x: 0.66, y: 0.455, size: 104, depth: 0.7 },
  { n: '10', img: '/prod/p26.webp', w: 384, h: 462, name: 'Capsula Nespresso®*', spec: 'compatibile · 100 pz', x: 0.725, y: 0.82, size: 92, depth: 1.2 },
  { n: '11', img: '/prod/p11.webp', w: 387, h: 449, name: 'Capsula A Modo Mio®*', spec: 'compatibile · 100 pz', x: 0.79, y: 0.455, size: 92, depth: 0.8 },
  { n: '12', img: '/prod/p87.webp', w: 486, h: 560, name: 'Capsule Cafè Nègar', spec: '70% arabica · 100 pz', x: 0.855, y: 0.82, size: 100, depth: 1 },
  { n: '13', img: '/prod/p3.webp', w: 293, h: 560, name: 'Busta 1000 g', spec: 'grani / moka / espresso', x: 0.925, y: 0.455, size: 96, depth: 0.6 },
];
