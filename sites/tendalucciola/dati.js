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
// s: punto del cammino (0..1), z: ingrandimento
export const TAPPE = [
  { t: 'Si lascia l’auto qui', d: 'Il parcheggio è all’ingresso, su ghiaia. Nel campo si va solo a piedi.', x: 420, y: 1210, s: 0.015 },
  { t: 'Chiavi, docce e cucina', d: 'Alla casa vi diamo il benvenuto. Ci sono bagni con doccia calda, frigorifero e lavandini.', x: 700, y: 1040, s: 0.105 },
  { t: 'Cinque minuti e siete alla tenda', d: 'Si segue il vialetto di pietra. Per i bagagli c’è una carriola.', x: 1060, y: 690, s: 0.235 },
  { t: 'Il ruscello', d: 'Dieci minuti a piedi. L’acqua è bassa: ci si bagnano i piedi, anche i bambini.', x: 1600, y: 760, s: 0.395 },
  { t: 'Il giro nel bosco', d: 'Un anello di un’ora, quasi tutto all’ombra. Alla casa trovate la cartina.', x: 860, y: 330, s: 0.655 },
  { t: 'La sera, il falò', d: 'Si accende dopo cena, per chi ha voglia di stare insieme. Poi restano le luci delle tende.', x: 1090, y: 900, s: 1 },
];
export const MESI = ['Aprile', 'Maggio', 'Giugno', 'Luglio', 'Agosto', 'Settembre', 'Ottobre'];
export const PRIMO = 3; // aprile
