// PALA — le sei infornate. Marchio di fantasia: nomi delle pizze e ingredienti sono quelli della tradizione
// napoletana, nessun prezzo né dato commerciale inventato.
export const HERO = {
  word: 'PALA',
  bg: '#1b0f0a', ink: '#f7ead6', word3d: '#f2e2c6', side: '#b9845a',
  ingr: ['pomodoro', 'basilico', 'aglio', 'peperoncino', 'salame', 'mozzarella', 'origano', 'brace'],
};

export const PIZZE = [
  {
    id: 'margherita', nome: 'Margherita', word: 'MARGHERITA', stile: 'Rossa',
    frase: 'La prima, quella che misura il forno.',
    testo: 'Pomodoro, fior di latte e basilico messi a crudo: il forno fa il resto, e in un minuto e mezzo si vede se ha fatto bene.',
    ingredienti: ['Pomodoro', 'Fior di latte', 'Basilico', 'Olio extravergine'],
    bg: '#b5261c', ink: '#fff3e3', word3d: '#ffe9d0', side: '#e0866b',
    ingr: ['pomodoro', 'basilico', 'mozzarella', 'basilico', 'pomodoro', 'mozzarella'],
  },
  {
    id: 'marinara', nome: 'Marinara', word: 'MARINARA', stile: 'Rossa',
    frase: 'Niente formaggio. Solo pomodoro e fuoco.',
    testo: 'La più antica e la più nuda: pomodoro, aglio a lamelle, origano e un filo d’olio. Se il cornicione è giusto, non le manca niente.',
    ingredienti: ['Pomodoro', 'Aglio', 'Origano', 'Olio extravergine'],
    bg: '#efe0c4', ink: '#2b130b', word3d: '#b4291c', side: '#6f170f',
    ingr: ['pomodoro', 'aglio', 'origano', 'aglio', 'pomodoro', 'origano'],
  },
  {
    id: 'diavola', nome: 'Diavola', word: 'DIAVOLA', stile: 'Rossa',
    frase: 'Si arriccia nel forno, brucia sul palato.',
    testo: 'Il salame piccante si chiude a coppetta sotto la fiamma e trattiene il suo olio rosso; il peperoncino fresco arriva dopo.',
    ingredienti: ['Pomodoro', 'Fior di latte', 'Salame piccante', 'Peperoncino fresco'],
    bg: '#1d1412', ink: '#fbe9dc', word3d: '#ff4b24', side: '#8e1a0a',
    ingr: ['salame', 'peperoncino', 'mozzarella', 'salame', 'peperoncino', 'brace'],
  },
  {
    id: 'friarielli', nome: 'Salsiccia e friarielli', word: 'FRIARIELLI', stile: 'Bianca',
    frase: 'La domenica napoletana, in un disco.',
    testo: 'Bianca, con provola affumicata: la salsiccia sgranata a mano e i friarielli ripassati in padella con aglio e peperoncino.',
    ingredienti: ['Provola affumicata', 'Salsiccia', 'Friarielli', 'Aglio e peperoncino'],
    bg: '#20402a', ink: '#eef3dc', word3d: '#c8e07a', side: '#5f7a2a',
    ingr: ['friarielli', 'aglio', 'peperoncino', 'friarielli', 'mozzarella', 'aglio'],
  },
  {
    id: 'mortadella', nome: 'Mortadella e pistacchio', word: 'MORTADELLA', stile: 'Bianca',
    frase: 'Esce bianca, si veste a freddo.',
    testo: 'Fior di latte in cottura; all’uscita dal forno mortadella tagliata sottile, burrata a cucchiaiate e granella di pistacchio.',
    ingredienti: ['Fior di latte', 'Mortadella', 'Burrata', 'Pistacchio'],
    bg: '#f3bcc3', ink: '#3b1820', word3d: '#7a2b3a', side: '#3f121b',
    ingr: ['mortadella', 'pistacchio', 'burrata', 'mortadella', 'pistacchio', 'burrata'],
  },
  {
    id: 'fiori', nome: 'Fiori e alici', word: 'FIORI', stile: 'Bianca',
    frase: 'Estate in riva al mare.',
    testo: 'Fiori di zucca aperti a raggiera, alici sotto sale, fior di latte e scorza di limone grattugiata all’ultimo.',
    ingredienti: ['Fior di latte', 'Fiori di zucca', 'Alici', 'Scorza di limone'],
    bg: '#f2a21c', ink: '#341905', word3d: '#fff1d4', side: '#b56a10',
    ingr: ['fiore', 'limone', 'mozzarella', 'fiore', 'limone', 'basilico'],
  },
];
