// Marchio di fantasia: misure, durate e tempi sono esempi plausibili, da sostituire con quelli veri.
export const VASI = [
  { id: 'azzurro', nome: 'Sale e salvia', dove: 'Per il bagno e l’ingresso', note: 'Sale marino, salvia, un poco di limone', vaso: 'Vaso di gesso azzurro, 180 g, 30 ore', cera: '#f3efe8', w: [47.6, 49.4, 31.5] },
  { id: 'terracotta', nome: 'Foglia di fico', dove: 'Per la cucina, dopo cena', note: 'Foglia di fico, fico verde, legno chiaro', vaso: 'Vaso di gesso terracotta, 180 g, 30 ore', cera: '#f1efec', w: [54, 50, 31] },
  { id: 'latta', nome: 'Miele e camomilla', dove: 'Per la camera da letto', note: 'Miele, camomilla, fieno', vaso: 'Barattolo grande di latta, 400 g, 55 ore', cera: '#f4e7c6', w: [49.3, 49.8, 43] },
  { id: 'ambra', nome: 'Arancia e cannella', dove: 'Per il soggiorno, d’inverno', note: 'Scorza d’arancia, cannella, chiodi di garofano', vaso: 'Vetro ambrato, 160 g, 26 ore', cera: '#ece8e2', w: [51.7, 49, 34] },
  { id: 'fumo', nome: 'Legna e incenso', dove: 'Per lo studio e le sale grandi', note: 'Legno bruciato, incenso, pepe nero', vaso: 'Vetro fumé, 300 g, 45 ore', cera: '#f0eadd', w: [52, 50, 38] },
];
export const DURATE = [
  { nome: 'Lumino', mis: '4 × 1,5 cm', ore: 4, r: 2, h: 1.7, col: '#ffe9c9' },
  { nome: 'Da tavola', mis: '2,5 × 20 cm', ore: 8, r: 1.25, h: 20, col: '#ff8a73' },
  { nome: 'Cero basso', mis: '7 × 12 cm', ore: 40, r: 3.5, h: 12, col: '#d8e79a' },
  { nome: 'Cero alto', mis: '7 × 20 cm', ore: 70, r: 3.5, h: 20, col: '#ffdc9a' },
];
export const COLORI = [['Burro', '#ffe2a4'], ['Corallo', '#ff8570'], ['Lilla', '#cfb2f5'], ['Pistacchio', '#cfe18c'], ['Avorio', '#fff3df'], ['Indaco', '#4468bd']];
export const OCCASIONI = {
  matrimonio: { q: 120, h: 30, forma: 'tavola', c: 0, nota: 'Di solito tre candele alte ogni sei invitati, più qualcuna di scorta.' },
  ristorante: { q: 60, h: 12, forma: 'cero', c: 1, nota: 'Un cero basso per tavolo non copre i visi e dura più serate.' },
  festa: { q: 40, h: 20, forma: 'tavola', c: 2, nota: 'Per battesimi e compleanni si possono segnare nome e data nella cera.' },
};
