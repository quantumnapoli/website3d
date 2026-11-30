// La gamma Salamini Beretta — dati per il carosello (#gamma).
// Fonte: pagine prodotto del sito ufficiale fratelliberetta.com, lette tramite i risultati della ricerca web
// (il sito è protetto da captcha e non si scarica). Qui c'è solo ciò che le pagine dichiarano.
// img  = illustrazione generata per questo concept (media/gamma/), NON è la confezione.
// orig = foto della confezione vera (media/gamma/orig/): Classico dall'etichetta ufficiale, gli altri da Open Food Facts (CC-BY-SA).
//        La scheda mostra orig; al passaggio del mouse (o al tocco) compare l'illustrazione. Senza orig: solo illustrazione.
// Per aggiungere un prodotto: una riga qui + una foto in media/gamma/ (4:5, ~720×900) — il carosello si adatta da solo.

const SG = ['Senza glutine', 'Senza lattosio'];

export const PRODUCTS = [
  {
    id: 'classici', orig: 'media/gamma/orig/classici.jpg',
    name: 'Salamini Classici', format: '85 g · 2 vaschette da 42,5 g', short: '85 g',
    text: 'Il salame senza budello nella versione di sempre. Si conserva senza refrigerazione fino a +22 °C in confezione integra.',
    tags: SG, img: 'media/gamma/classici.jpg', alt: 'Quattro salamini classici, senza budello, su ardesia',
    url: 'https://www.fratelliberetta.com/en/prodotto/salamini-classici/',
  },
  {
    id: 'piccanti', orig: 'media/gamma/orig/piccanti.jpg',
    name: 'Salamini Piccanti', format: '85 g', short: '85 g',
    text: 'La versione piccante dei Salamini, in vaschetta da 85 g.',
    tags: [], img: 'media/gamma/piccanti.jpg', alt: 'Salamini piccanti con peperoncino',
    url: 'https://www.fratelliberetta.com/en/prodotto/salamini-piccanti/',
  },
  {
    id: 'affumicati', orig: 'media/gamma/orig/affumicati.jpg',
    name: 'Salamini Affumicati', format: '85 g', short: '85 g',
    text: 'Salame senza budello affumicato, pronto da mangiare, in due vaschette che si conservano fuori dal frigo.',
    tags: [], img: 'media/gamma/affumicati.jpg', alt: 'Salamini affumicati, più scuri, con un filo di fumo',
    url: 'https://www.fratelliberetta.com/wps/wcm/connect/www.fratelliberetta.com-26416/beretta_it/home/prodotti/snack/Salamini+Affumicati/Salamini+Affumicati',
  },
  {
    id: 'stick-piccanti', name: 'Stick Piccanti', format: '60 g', short: '60 g',
    text: 'Lunghi e sottili, con il retrogusto fresco del peperoncino.',
    tags: [], img: 'media/gamma/stick-piccanti.jpg', alt: 'Stick piccanti lunghi e sottili con peperoncino',
    url: 'https://www.fratelliberetta.com/en/prodotto/salamini-stick-piccanti-60g/',
  },
  {
    id: 'long-stick', name: 'Long Stick Classici', format: '90 g · 212 mm', short: '90 g',
    text: 'Il Classico in versione lunga e sottile: 212 mm da sgranocchiare.',
    tags: SG, img: 'media/gamma/long-stick.jpg', alt: 'Tre Long Stick classici, lunghi e sottili',
    url: 'https://www.fratelliberetta.com/en/prodotto/salamini-long-stick-classici-90g/',
  },
  {
    id: 'pocket', name: 'Pocket Classici', format: '27 g', short: '27 g',
    text: 'Il formato tascabile dei Salamini Classici.',
    tags: [], img: 'media/gamma/pocket.jpg', alt: 'Cinque piccoli salamini classici a ventaglio',
    url: 'https://www.fratelliberetta.com/prodotto/salamini-pocket-classici/',
  },
  {
    id: 'aperibag', name: 'Aperibag Classico', format: '112 g · busta richiudibile', short: '112 g',
    text: 'Una busta richiudibile pensata per l’aperitivo: i Salamini Classici da dividere.',
    tags: SG, img: 'media/gamma/aperibag.jpg', alt: 'Una ciotola di salamini classici sul tavolo dell’aperitivo',
    url: 'https://www.fratelliberetta.com/en/prodotto/salamini-aperibag-classico/',
  },
  {
    id: 'aperibag-piccante', name: 'Aperibag Piccante', format: 'busta richiudibile', short: 'Piccante',
    text: 'La busta richiudibile dell’aperitivo nella versione piccante.',
    tags: [], img: 'media/gamma/aperibag-piccante.jpg', alt: 'Una ciotola di salamini piccanti con peperoncino',
    url: 'https://www.fratelliberetta.com/en/prodotto/salamini-piccante-aperibag/',
  },
  {
    id: 'aperibag-pizza', name: 'Aperibag gusto Pizza', format: 'busta richiudibile', short: 'Pizza',
    text: 'Salamini al gusto pizza, nella busta richiudibile.',
    tags: [], img: 'media/gamma/aperibag-pizza.jpg', alt: 'Una ciotola di salamini con pomodorini, origano e basilico',
    url: 'https://www.fratelliberetta.com/en/prodotto/salamini-aperibag-gusto-pizza/',
  },
  {
    id: 'aperimix', name: 'Aperimix', format: 'tre gusti in un’unica confezione', short: 'Mix',
    text: 'I Salamini Beretta originali in versione mix: classici, piccanti e affumicati insieme.',
    tags: [], img: 'media/gamma/aperimix.jpg', alt: 'Tre ciotole di salamini: classici, piccanti, affumicati',
    url: 'https://www.fratelliberetta.com/wps/wcm/connect/www.fratelliberetta.com-26416/beretta_it/home/prodotti/snack/Salamini+Classici+e+Crostini/Aperimix',
  },
  {
    id: 'taralli', orig: 'media/gamma/orig/taralli.jpg',
    name: 'Salamini & Taralli', format: '60 g', short: '60 g',
    text: 'Salamini Classici (o Piccanti) con taralli croccanti. I taralli contengono frumento: questa confezione non è senza glutine.',
    tags: [], img: 'media/gamma/taralli.jpg', alt: 'Salamini accanto a taralli dorati',
    url: 'https://www.fratelliberetta.com/en/prodotto/salamini-classici-taralli/',
  },
  {
    id: 'bovino', name: 'Salamini Bovino', format: '75 g · 2 × 37,5 g', short: '75 g',
    text: 'Salamini di carne bovina, ricchi di proteine: 37 g ogni 100 g.',
    tags: SG, img: 'media/gamma/bovino.jpg', alt: 'Due salamini di carne bovina, più scuri',
    url: 'https://www.fratelliberetta.com/prodotto/salamini-bresaola/',
  },
];
