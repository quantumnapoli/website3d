// La curva di tostatura: valori indicativi e generali (temperatura del chicco), uguali in tutta la pagina.
// [avanzamento, °C, minuti]. Il primo crack sta attorno ai 196 °C, il secondo attorno ai 224 °C.
export const CURVA = [[0, 25, 0], [0.2, 138, 4.4], [0.36, 165, 6.4], [0.48, 184, 8.2], [0.56, 196, 9.4], [0.66, 207, 10.5], [0.74, 215, 11.4], [0.83, 224, 12.4], [0.92, 235, 13.4], [1, 248, 14.6]];
const leggi = (p, k) => { p = Math.max(0, Math.min(1, p)); for (let i = 1; i < CURVA.length; i++) if (p <= CURVA[i][0]) { const a = CURVA[i - 1], b = CURVA[i]; return a[k] + (b[k] - a[k]) * ((p - a[0]) / (b[0] - a[0])); } return CURVA.at(-1)[k]; };
export const gradi = (p) => leggi(p, 1);
export const minuti = (p) => leggi(p, 2);
export const orologio = (p) => { const s = Math.round(minuti(p) * 60); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
export const PRIMO = 0.56, SECONDO = 0.83, CENERE = 0.95;

export const LIVELLI = [
  { fino: 0.3, nome: 'Ancora verde', gusto: 'Per ora sa di erba e di fieno. Con questo il caffè non si fa: continua a tenere premuto.', metodo: null, caffe: null },
  { fino: PRIMO, nome: 'Biondo', gusto: 'Profuma di pane e cereali, ma in tazza è aspro e poco dolce. Aspetta il primo crack.', metodo: null, caffe: null },
  { fino: 0.61, nome: 'Nocciola', gusto: 'Chiaro e profumato: fiori, agrumi, miele, con una bella acidità.', metodo: 'Filtro', caffe: 'davanzale' },
  { fino: 0.69, nome: 'Nocciola scuro', gusto: 'Dolce e fruttato: caramello, mela rossa, mandorla.', metodo: 'Filtro e moka', caffe: 'ballatoio' },
  { fino: 0.8, nome: 'Bruno', gusto: 'Rotondo ed equilibrato: nocciola tostata, cioccolato, poca acidità.', metodo: 'Moka ed espresso', caffe: 'cortile' },
  { fino: 0.87, nome: 'Bruno scuro', gusto: 'Pieno e cremoso: cacao, pane tostato, un amaro gentile.', metodo: 'Espresso e moka', caffe: 'portone' },
  { fino: CENERE, nome: 'Quasi nero', gusto: 'Deciso e corposo: cacao amaro, liquirizia, spezie. L’acidità è quasi sparita.', metodo: 'Espresso', caffe: 'lanterna' },
  { fino: 2, nome: 'Bruciato', gusto: 'Questo è carbone. Va bene per la griglia, non per la tazzina. Succede anche ai migliori, di solito quando squilla il telefono.', metodo: null, caffe: null },
];
export const livello = (p) => LIVELLI.find((l) => p < l.fino);
