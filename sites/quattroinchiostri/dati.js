// QUATTROINCHIOSTRI — testi e misure. I lavori mostrati sono esempi di fantasia; formati e grammature sono quelli in uso.
export const DIDA = [
  ['#00a5e3', 'Questo è un solo punto di ciano, visto da vicinissimo.', .150, .285],
  ['#e6007c', 'Passa il magenta. Dove copre il ciano nasce il blu.', .305, .425],
  ['#ffec00', 'Passa il giallo. Compaiono il rosso e il verde.', .445, .565],
  ['#171717', 'Il nero dà forza alle ombre e stampa i testi.', .585, .715],
  ['#171717', 'Manifesto finito: 70 × 100 cm, stampato e affisso.', .885, 1.1],
];
export const CARTE = [
  { nome: 'Patinata lucida', f: '#f8f8f5', carta: [.95, .95, .94], grana: .006, guadagno: 0, d: 'Il punto resta piccolo e netto, i colori sono pieni. Per cataloghi con molte foto.' },
  { nome: 'Uso mano', f: '#f1eee4', carta: [.88, .86, .78], grana: .055, guadagno: .42, d: 'Il punto si allarga nella fibra, i colori sono più morbidi. Per libri, carta intestata e taccuini.' },
  { nome: 'Riciclata', f: '#d3cfc4', carta: [.65, .62, .55], grana: .13, guadagno: .5, d: 'Il fondo grigio abbassa i toni e si vedono le fibre. Per chi vuole un aspetto naturale.' },
  { nome: 'Avana', f: '#c3a47c', carta: [.52, .37, .20], grana: .12, guadagno: .45, d: 'Il bianco non c’è: è il marrone della carta. Per scatole, etichette e buste.' },
];
export const VOCI = [
  ['Abbondanza di 3 mm', 'Senza abbondanza, il taglio lascia un filo bianco sul bordo. Fai uscire il fondo di 3 mm per lato.', 1],
  ['Testi lontani dal taglio', 'Un testo troppo vicino al bordo rischia di essere tagliato. Tienilo ad almeno 4 mm.', 2],
  ['Immagini a 300 punti per pollice', 'Una foto presa da internet sgrana. Servono 300 punti per pollice alla misura di stampa.', 3],
  ['Colori in quadricromia', 'I colori accesi dello schermo in stampa non esistono. Converti in CMYK e vedi prima quelli veri.', 4],
  ['Caratteri incorporati', 'Se il carattere non è nel PDF, ne compare un altro. Incorporalo oppure converti i testi in tracciati.', 5],
];
export const FILE_OK = 'Così va bene: abbondanza, margini, foto nitide, quadricromia e caratteri incorporati. Lo controlliamo comunque prima di stampare.';
// pezzo: larghezza e altezza finite in mm; pezzi = quanti ne servono per copia; spessore in micron per grammo
export const PEZZI = [
  { id: 'big', nome: 'Biglietti', plur: 'biglietti da visita', w: 85, h: 55, pezzi: 1, g: [350, 400, 600], img: 0 },
  { id: 'vol', nome: 'Volantini A5', plur: 'volantini A5', w: 148, h: 210, pezzi: 1, g: [130, 170, 250], img: 1 },
  { id: 'cat', nome: 'Catalogo A4', plur: 'cataloghi A4 da 16 pagine', w: 420, h: 297, pezzi: 4, g: [115, 150, 200], img: 2 },
  { id: 'man', nome: 'Manifesti 50 × 70', plur: 'manifesti 50 × 70', w: 500, h: 700, ab: 0, pezzi: 1, g: [115, 150, 200], img: 3 },
  { id: 'sca', nome: 'Scatole', plur: 'scatole 80 × 40 × 120 mm', w: 255, h: 210, pezzi: 1, g: [300, 350, 400], img: 4 },
];
