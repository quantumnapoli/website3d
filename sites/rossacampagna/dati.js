// Conserve, piatti e abbinamenti. Testi di esempio: il marchio è di fantasia.
export const CONSERVE = [
  { id: 'passata', nome: 'Passata', img: 'media/b/00.webp', c: '#c6ebce' },
  { id: 'pelati', nome: 'Pelati', img: 'media/pelati.webp', c: '#ffc928' },
  { id: 'datterini', nome: 'Datterini', img: 'media/datterini.webp', c: '#a9d8f0' },
  { id: 'concentrato', nome: 'Concentrato', img: 'media/tubo.webp', c: '#dc2c16' },
];
export const PIATTI = [
  { nome: 'Spaghetti al pomodoro', usa: ['passata'], testo: '<b>Passata.</b> Una bottiglia da 700 g basta per sei. Olio, aglio, venti minuti a fuoco basso, basilico alla fine.' },
  { nome: 'Pizza in teglia', usa: ['pelati'], testo: '<b>Pelati.</b> Scolati e rotti con le mani, con sale e olio. Vanno sopra crudi: si cuociono in forno.' },
  { nome: 'Pesce in padella', usa: ['datterini'], testo: '<b>Datterini.</b> Interi, con un po’ del loro succo. Dieci minuti insieme al pesce e sono pronti.' },
  { nome: 'Ragù della domenica', usa: ['pelati', 'concentrato'], testo: '<b>Pelati e concentrato.</b> I pelati per la polpa, un cucchiaio di concentrato quando la carne è rosolata.' },
  { nome: 'Zuppa di lenticchie', usa: ['concentrato'], testo: '<b>Concentrato.</b> Un cucchiaio nel soffritto, prima dell’acqua: dà colore e fondo.' },
  { nome: 'Pasta al forno', usa: ['passata', 'pelati'], testo: '<b>Passata e pelati.</b> Metà e metà: la passata lega, i pelati lasciano i pezzi.' },
];
