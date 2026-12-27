// TENDALUCCIOLA: contenuti d'esempio, da sostituire con quelli del cliente
export const NOTE = [
  { t: 'Letto matrimoniale', d: 'Rete e materasso veri, con lenzuola, coperta e cuscini.', x: 0.6, y: 0.565, lx: 0.53, ly: 0.19 },
  { t: 'Lampade sui comodini', d: 'Luce calda e bassa. Ci sono anche le prese per i telefoni.', x: 0.326, y: 0.465, lx: 0.04, ly: 0.3 },
  { t: 'Ventilatore', d: 'Per le notti di luglio. Da settembre c’è la stufa.', x: 0.923, y: 0.39, lx: 0.77, ly: 0.09 },
  { t: 'Teli e accappatoi', d: 'Li trovate piegati nella cesta, puliti a ogni arrivo.', x: 0.968, y: 0.69, lx: 0.735, ly: 0.56 },
  { t: 'Tavolino e cuscini', d: 'Piatti, bicchieri e posate per mangiare anche dentro.', x: 0.45, y: 0.83, lx: 0.04, ly: 0.68 },
];
export const COSE = [
  ['cornetti', 'Cornetti', 'Due cornetti a testa, ancora tiepidi. Senza glutine se ce lo dite prima.', [50.258, 58.21, 15.626, 28.335]],
  ['caffe', 'Caffè', 'Caffè nero in thermos, oppure tè o orzo.', [36.18, 57.925, 8.94, 16.135]],
  ['arance', 'Arance', 'Arance da spremere al momento. Lo spremiagrumi è sul tavolo.', [33.964, 9.464, 17.192, 25.656]],
  ['marmellata', 'Marmellata', 'Marmellata di frutti rossi, da spalmare su pane e burro.', [28.176, 28.848, 14.9, 30.844]],
  ['latte', 'Latte', 'Latte fresco, o di avena se lo preferite.', [42.254, 35.433, 9.933, 12.6]],
  ['frutta', 'Frutta', 'Frutta di stagione intera, da tenere anche per la passeggiata.', [15.358, 70.325, 23.515, 29.675]],
];
// Misure tipiche delle tende a campana: 4, 5 e 6 metri di diametro
export const TENDE = [
  { nome: 'Tenda piccola', d: 4, h: 2.5, max: 2, testo: 'Un letto matrimoniale al centro e la vista sul prato quando aprite la porta.' },
  { nome: 'Tenda media', d: 5, h: 3, max: 4, testo: 'Il matrimoniale e i letti singoli ai lati, con spazio per girarci intorno.' },
  { nome: 'Tenda grande', d: 6, h: 3.5, max: 6, testo: 'Il matrimoniale e fino a quattro singoli. Si sta in piedi quasi ovunque.' },
];
// x, y: punti sulla mappa (2000x1500); p: i punti del cammino per arrivarci dalla tappa prima
export const TAPPE = [
  { t: 'Si lascia l’auto qui', d: 'Il parcheggio è all’ingresso, su ghiaia. Nel campo si va solo a piedi.', p: [[45, 562], [105, 580]] },
  { t: 'Chiavi, docce e cucina', d: 'Alla casa vi diamo il benvenuto. Ci sono bagni con doccia calda, frigorifero e lavandini.', p: [[190, 520], [262, 462]] },
  { t: 'Cinque minuti e siete alla tenda', d: 'Si segue il sentiero nel prato. Per i bagagli c’è una carriola.', p: [[400, 425], [520, 402], [608, 398]] },
  { t: 'Lo stagno', d: 'Dieci minuti a piedi. È coperto di ninfee e la sera si sentono le rane.', dx: true, p: [[560, 510], [505, 640], [470, 745], [452, 822]] },
  { t: 'Il giro nel bosco', d: 'Un anello di un’ora, quasi tutto all’ombra. Alla casa trovate la cartina.', p: [[535, 700], [622, 500], [725, 385], [830, 347], [1040, 374], [1240, 345], [1400, 270]] },
  { t: 'La sera, il falò', d: 'Si accende dopo cena, per chi ha voglia di stare insieme. Poi restano le luci delle tende.', p: [[1440, 170], [1330, 100], [1150, 75], [960, 90], [800, 130], [640, 262], [562, 270]] },
];
export const TENDE_MAPPA = [[620, 335, 96], [505, 130, 78], [770, 268, 78], [690, 180, 78], [335, 215, 96], [425, 350, 78], [262, 420, 80]];
export const MESI = ['Aprile', 'Maggio', 'Giugno', 'Luglio', 'Agosto', 'Settembre', 'Ottobre'];
export const PRIMO = 3; // aprile
