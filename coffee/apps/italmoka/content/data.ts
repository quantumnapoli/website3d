// Contenuti verificati — ogni voce ha la fonte in docs/RESEARCH.md.
// Il sito ufficiale (italmoka.com) è stato letto tramite i risultati del motore di ricerca:
// il server HTTPS presenta un certificato scaduto e non è raggiungibile da questo ambiente.

export const OFFICIAL = 'http://www.italmoka.com/';
export const LAB = 'https://coffee-cinematic-lab.netlify.app';

export const PAGES = {
  home: 'http://www.italmoka.com/',
  bar: 'http://www.italmoka.com/miscele-caffe-da-bar',
  prodotti: 'http://www.italmoka.com/prodotti-italmoka',
  cialde: 'http://www.italmoka.com/cialde-italmoka',
  qualita: 'http://www.italmoka.com/produzione-caffe-di-alta-qualita',
  personalizzate: 'http://www.italmoka.com/2018/07/20/miscele-caffe-personalizzate.html',
  legna: 'http://www.italmoka.com/2024/07/17/tostare-il-caffe-a-legna-e-arte-antica.html',
  contatti: 'http://www.italmoka.com/contatti',
};

export const CONTACT = {
  phone: '081 239 47 00',
  phoneHref: 'tel:+390812394700',
  email: 'info@italmoka.com',
  address: 'Via Tiberio 75/A',
  city: '80124 Napoli',
  maps: 'https://www.google.com/maps/search/?api=1&query=Italmoka+Via+Tiberio+75A+Napoli',
};

/** Cinque legni citati nel post ufficiale del 17/07/2024 "Tostare il caffè a legna è arte antica". */
export const WOODS = [
  { name: 'Frassino', latin: 'Fraxinus', note: 'Brucia a lungo e lentamente; la corteccia dona al chicco una nota affumicata.' },
  { name: 'Quercia', latin: 'Quercus', note: 'Come il frassino, brucia a lungo e lentamente; anche la sua corteccia aggiunge un sentore affumicato.' },
  { name: 'Olmo', latin: 'Ulmus', note: 'Sprigiona un calore intenso che dà al caffè un gusto deciso.' },
  { name: 'Leccio', latin: 'Quercus ilex', note: 'Come l’olmo, sprigiona un calore forte che rende deciso il gusto del caffè.' },
  { name: 'Faggio', latin: 'Fagus', note: 'Da sempre impiegato nella tostatura a legna.' },
];

export type Blend = { name: string; arabica: number; robusta: number; origins: string[] };

/** Miscele bar — pagina ufficiale "Miscele caffè da Bar - Arabica e Robusta". Confezioni da 1 e 3 kg. */
export const BAR_BLENDS: Blend[] = [
  { name: 'Super Bar', arabica: 80, robusta: 20, origins: ['Costa Rica', 'Colombia', 'Guatemala', 'India', 'Brasile'] },
  { name: 'Delizia Bar', arabica: 70, robusta: 30, origins: ['Costa Rica', 'Colombia', 'Guatemala', 'India', 'Brasile'] },
  { name: 'Special Bar', arabica: 60, robusta: 40, origins: ['Costa Rica', 'Colombia', 'Guatemala', 'India', 'Brasile'] },
  { name: 'Martin Bar', arabica: 50, robusta: 50, origins: ['India', 'Brasile'] },
  { name: 'Mokabon', arabica: 0, robusta: 100, origins: ['India', 'Brasile'] },
];

export const ORIGINS = ['Guatemala', 'Colombia', 'Costa Rica', 'Brasile', 'India'];

/** Sequenza hero: 6 beat del committente, sincronizzati con la timeline (0..1). */
export const BEATS = [
  { at: 0.0, k: 'I', t: 'Prima, il buio.' },
  { at: 0.1, k: 'II', t: 'Poi una scintilla.' },
  { at: 0.22, k: 'III', t: 'Le braci svegliano il chicco verde.' },
  { at: 0.4, k: 'IV', t: 'Dentro la tostatura.' },
  { at: 0.61, k: 'V', t: 'Il chicco scurisce, lentamente.' },
  { at: 0.8, k: 'VI', t: 'E il caffè emerge dalla luce.' },
];

export const ROAST_STAGES = [
  { name: 'Crudo', hue: '#8a9a5e' },
  { name: 'Giallo', hue: '#c9a54a' },
  { name: 'Cannella', hue: '#b0703a' },
  { name: 'Bruno', hue: '#7a4424' },
  { name: 'Scuro', hue: '#3d2114' },
];
