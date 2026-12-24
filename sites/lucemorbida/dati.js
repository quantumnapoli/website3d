export const SOSPENSIONI = [
  { id: 'zafferano', cella: 0, nome: 'Zafferano', testo: 'Giallo chiaro che scende nell’arancio. Scalda una cucina bianca anche da spenta.', dove: 'Sopra un tavolo tondo, una sola', fondo: '#9fd3e6', inchiostro: '#2b1230', cavo: 'verde oliva', cavoC: '#c9c56a' },
  { id: 'corallo', cella: 1, nome: 'Corallo', testo: 'Rosa in alto, arancio in basso, bordo lasciato chiaro. È la più vivace della serie.', dove: 'In fila, su un bancone', fondo: '#ffcf5c', inchiostro: '#3a1020', cavo: 'bianco', cavoC: '#f2f2ea' },
  { id: 'sabbia', cella: 2, nome: 'Sabbia', testo: 'Crema con i puntini di ferro dell’argilla in vista. Sta bene con legno e lino.', dove: 'In camera, ai lati del letto', fondo: '#b53f28', inchiostro: '#fff3df', cavo: 'corda', cavoC: '#d9b277' },
  { id: 'laguna', cella: 3, nome: 'Laguna', testo: 'Azzurro sopra, verde acqua sotto e un filo di ruggine sull’orlo, dove lo smalto si assottiglia.', dove: 'In bagno, lontano dagli schizzi', fondo: '#f6b9b3', inchiostro: '#26203f', cavo: 'cuoio', cavoC: '#a5683a' },
];
// posizione della testa nella foto (unita' 1500), direzione della luce
export const TAVOLO = [
  { id: 'nera', nome: 'Officina nera', x0: 24, x1: 276, l: [78, 104, 150], d: [-.05, 1, 0], c: 3800 },
  { id: 'blu', nome: 'Pantografo blu', x0: 286, x1: 541, l: [337, 146, 150], d: [0, 1, 0], c: 2700 },
  { id: 'bianca', nome: 'Gomito in legno', x0: 545, x1: 791, l: [752, 176, 150], d: [.38, .92, 0], c: 2700 },
  { id: 'treppiede', nome: 'Treppiede oro', x0: 821, x1: 1016, l: [838, 86, 170], d: [-1, .06, -.35], c: 2200 },
  { id: 'gialla', nome: 'Pantografo giallo', x0: 1028, x1: 1256, l: [1202, 150, 170], d: [.05, 1, 0], c: 3000 },
  { id: 'ottone', nome: 'Lettura in ottone', x0: 1280, x1: 1480, l: [1410, 178, 160], d: [-.2, .97, 0], c: 2500 },
];
// lux di partenza per l'illuminazione generale: valori usati di solito per la casa, orientativi
export const STANZE = [
  { nome: 'Soggiorno', k: 2700, lux: 100, kt: 'calda, per stare seduti la sera', nota: 'Meglio due o tre lampade basse che una sola al centro.' },
  { nome: 'Cucina', k: 3000, lux: 200, kt: 'calda ma nitida, i colori del cibo restano veri', nota: 'Sul piano di lavoro servono circa 500 lux: aggiungi una luce dedicata.' },
  { nome: 'Camera', k: 2700, lux: 100, kt: 'calda, non sveglia', nota: 'Per leggere a letto, una lampada da circa 300 lumen per lato.' },
  { nome: 'Bagno', k: 3000, lux: 200, kt: 'calda ma chiara, buona per lo specchio', nota: 'Vicino a doccia e vasca servono apparecchi adatti alla zona: chiedi all’elettricista.' },
  { nome: 'Studio', k: 4000, lux: 300, kt: 'neutra, aiuta a restare concentrati', nota: 'Sulla scrivania arriva a 500 lux con una lampada orientabile.' },
  { nome: 'Ingresso', k: 3000, lux: 100, kt: 'accogliente appena entri', nota: 'Una lampada da parete a metà corridoio toglie il buio in fondo.' },
];
export const PEZZI = ['Cavo tessile', 'Collo in ceramica', 'Portalampada E27', 'Paralume', 'Cordicella con pomello'];
