export const pietre = {
  bianca: { nome: 'Bianca a vena grigia', dove: 'Piani, tavoli, bagni interi. Porta luce, ma con limone e vino vuole attenzione.', trave: '#eef0f2' },
  verde: { nome: 'Verde a vena chiara', dove: 'Isole, camini, lavabi. Il colore riempie anche una stanza piccola.', trave: '#1c6b52' },
  rossa: { nome: 'Rossa a vena chiara', dove: 'Tavoli e rivestimenti. Sta bene con il legno chiaro e con il blu.', trave: '#8b2a30' },
  nera: { nome: 'Nera a vena bianca', dove: 'Scale, top, docce. Le impronte si vedono di più: spesso si sceglie levigata.', trave: '#1c1e26' },
};
// w, h: metri sulla lastra; s: spessore in cm; k: forma del contorno; area: metri quadri, se non e' un rettangolo
export const pezzi = {
  tavolo: { nome: 'Tavolo', w: 2.25, h: .958, s: 3, k: 5, area: 1.96 },
  cucina: { nome: 'Isola di cucina', w: .95, h: 1.55, s: 2, k: 1 },
  lavabo: { nome: 'Top del bagno', w: 1.4, h: .955, s: 2, k: 4 },
  scala: { nome: 'Cinque gradini', w: 2.3, h: 1.65, s: 3, k: 3 },
};
export const PESO = 2700;   // kg al metro cubo, valore medio del marmo
