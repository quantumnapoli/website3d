// Contenuti AUTENTICI ricavati da https://pericaff.com/ (letti il 29/11/2026).
// Ogni testo è riorganizzato mantenendone il significato; le citazioni tra «» sono fedeli.
// Fonti puntuali in docs/RESEARCH.md. Nessun prezzo riportato: prezzi e disponibilità sono sullo shop ufficiale.

export const OFFICIAL = 'https://pericaff.com/';
export const LAB = 'https://coffee-cinematic-lab.netlify.app';
export const SHOP = 'https://pericaff.com/shop/';
export const CONTACTS = 'https://pericaff.com/contatti/';
export const ABOUT = 'https://pericaff.com/chi-siamo/';

export type Blend = {
  slug: string;
  name: string;
  tag: string; // tag del sito (Miscela Bar, Gourmet, Suprema, Ho.Re.Ca, Vending)
  ratio?: string; // composizione dichiarata
  line: string; // claim sintetico dalla scheda
  notes: string; // note sensoriali dalla descrizione
  pack: string;
  url: string;
  tone: string; // colore dominante del packaging (per l'alone della locandina)
};

/** Miscele in grani — busta 1 kg con valvola di degasamento (categoria "Caffè in grani"). */
export const BLENDS: Blend[] = [
  {
    slug: 'pericaff', name: 'Pericaff', tag: 'Miscela Gourmet', ratio: 'Arabica 85% · Robusta 15%',
    line: 'Una miscela di eccellenza in cui gusto e versatilità si uniscono.',
    notes: 'Tazza morbida e avvolgente: frutta secca, mandorle tostate, noci fresche, un sentore di cacao amaro. Crema nocciola dai toni dorato-bronzei.',
    pack: 'Grani · busta con valvola', url: 'https://pericaff.com/shop/caffe-in-grani/pericaff/', tone: '#3a2a12',
  },
  {
    slug: 'espresso', name: 'Espresso', tag: 'Miscela Suprema', ratio: 'Arabica 70% · Robusta 30%',
    line: 'L’espressione in tazza del gusto romano: pieno, deciso, ma sempre profumato e raffinato.',
    notes: 'Corpo vellutato: cioccolato fondente, pane tostato e cereali, un accenno di acidità e una dolcezza nel retrogusto.',
    pack: 'Grani · 1 kg', url: 'https://pericaff.com/shop/caffe-in-grani/espresso/', tone: '#1b2a6b',
  },
  {
    slug: 'fior-di-crema', name: 'Fior di Crema', tag: 'Ho.Re.Ca · Miscela Bar', ratio: 'Arabica 30% · Robusta 70%',
    line: 'Persistenza e una crema «al bacio»: una miscela prestante e versatile.',
    notes: 'Crema densa, compatta, nocciola scuro. Note di cioccolato; il chicco brasiliano rende fluido il viaggio sul palato.',
    pack: 'Grani · 1 kg', url: 'https://pericaff.com/shop/caffe-in-grani/fior-di-crema/', tone: '#5a1420',
  },
  {
    slug: 'gusto-napoli', name: 'Gusto Napoli', tag: 'Ho.Re.Ca · Miscela Bar', ratio: 'Arabica 15% · Robusta 85%',
    line: 'Elaborata da un’antica ricetta napoletana, per chi ama il gusto forte e deciso.',
    notes: 'Crema spessa e durevole: cacao amaro, un leggero sentore di cereali, l’arabica del Brasile a stemperare la forza.',
    pack: 'Grani · 1 kg', url: 'https://pericaff.com/shop/caffe-in-grani/gusto-napoli/', tone: '#7a1616',
  },
  {
    slug: 'sambito', name: 'Sambito', tag: 'Miscela Bar', ratio: 'Arabica 50% · Robusta 50%',
    line: 'Gusto deciso, tondo e aromatico: il connubio tra carica e dolcezza in 25 ml di caffè.',
    notes: 'Crema spessa dai toni nocciola; aromi dal cioccolato ai cereali, note di noccioline.',
    pack: 'Grani · 1 kg', url: 'https://pericaff.com/shop/caffe-in-grani/sambito/', tone: '#6b5a0a',
  },
  {
    slug: 'arabica-100', name: 'Arabica 100%', tag: 'Miscela Gourmet', ratio: 'Arabica 100%',
    line: 'Anni di studio e alchimie per una tazza elegante e raffinata.',
    notes: 'Tanzania ed Etiopia per i sentori fruttati e floreali, il Guatemala per il cioccolato fondente, il Brasile per cacao e frutta secca.',
    pack: 'Grani · 1 kg', url: 'https://pericaff.com/shop/caffe-in-grani/arabica-100/', tone: '#1f2a22',
  },
  {
    slug: 'first-cup', name: 'First Cup', tag: 'Miscela Bar · Vending', ratio: 'Robusta 100%',
    line: 'Carica e audace: la robusta può raggiungere livelli di eccellenza.',
    notes: 'Chicchi indiani semi-lavati e ugandesi naturali: cacao amaro, tabacco, cereali tostati. Crema spessa e scura.',
    pack: 'Grani · 1 kg', url: 'https://pericaff.com/shop/caffe-in-grani/first-cup/', tone: '#5a1a5a',
  },
  {
    slug: 'decaffeinato', name: 'Decaffeinato', tag: 'Miscela Bar · Vending',
    line: 'Corposo e denso, sorprendente per la resa in rapporto alla decaffeinizzazione.',
    notes: 'Crema nocciola dai toni dorato-bronzei; cioccolato, cacao, vaniglia e frutta secca.',
    pack: 'Grani · 1 kg', url: 'https://pericaff.com/shop/caffe-in-grani/decaffeinato/', tone: '#1d3f6e',
  },
];

export type Origin = {
  slug: string; name: string; farm: string; altitude: string; region: string; variety: string; process: string; cup: string; url: string; weight: string;
};

/** Altogradimento — Specialty Coffee (monorigini, dati tecnici dalle schede prodotto, in inglese come sul sito). */
export const ORIGINS: Origin[] = [
  { slug: 'colombia-barrique', name: 'Colombia Barrique', farm: 'San José', altitude: '1350–1470 m', region: 'Caldas', variety: 'Castillo', process: 'Washed, fermented in barrique', cup: 'Rum, cherry liqueur', weight: '250 g', url: 'https://pericaff.com/shop/specialty-altogradimento/colombia-barrique/' },
  { slug: 'colombia-caturra-el-silencio', name: 'Colombia Caturra El Silencio', farm: 'Sara Gutierrez (farmer)', altitude: '1600 m', region: 'Quindío Department', variety: 'Caturra', process: 'Jamaica Natural', cup: 'Liqueur, plum, chocolate truffle', weight: '250 g', url: 'https://pericaff.com/shop/specialty-altogradimento/colombia-caturra-el-silencio/' },
  { slug: 'ethiopia-sidamo', name: 'Ethiopia Sidamo', farm: 'Bensa Coop.', altitude: '1600–2000 m', region: 'Sidamo', variety: 'Typica', process: 'Washed, fermented (36/48h)', cup: 'Citrus fruits, pineapple, grapefruit', weight: '250 g', url: 'https://pericaff.com/shop/specialty-altogradimento/ethiopia-sidamo/' },
  { slug: 'etiopia-sakicha', name: 'Etiopia Sakicha', farm: 'Sakicha, Kilenso', altitude: '200–2100 m', region: 'Bulehora', variety: 'Guji gr. 1', process: 'Natural', cup: 'Orange, cinnamon, floral aftertaste', weight: '250 g', url: 'https://pericaff.com/shop/specialty-altogradimento/etiopia-sakicha/' },
  { slug: 'guatemala-washed-maragogype', name: 'Guatemala Washed Maragogype', farm: 'Group of farmers', altitude: '1600 m', region: 'Huehuetenango', variety: 'Maragogype', process: 'Washed', cup: 'Dark chocolate, apple, candied citrus', weight: '250 g', url: 'https://pericaff.com/shop/specialty-altogradimento/guatemala-washed-maragogype/' },
  { slug: 'rwanda-kabaya', name: 'Rwanda Kabaya', farm: 'Group of farmers', altitude: '2230–2290 m', region: 'Nyabihu District', variety: 'Red Bourbon', process: 'Washed', cup: 'Raspberry, blackcurrant, lime', weight: '250 g', url: 'https://pericaff.com/shop/specialty-altogradimento/rwanda-kabaya/' },
  { slug: 'tanzania-aa-top-quality', name: 'Tanzania AA Top Quality', farm: 'Group of farmers', altitude: '950–1900 m', region: 'Ngorongoro', variety: 'Bourbon, Kent', process: 'Washed', cup: 'Floral, fruits, caramel', weight: '250 g', url: 'https://pericaff.com/shop/specialty-altogradimento/tanzania-aa-top-quality/' },
  { slug: 'india-kaapy-royal', name: 'India Kaapy Royal', farm: 'Coltivato sotto gli alberi della giungla, tra piante di spezie', altitude: '1000–1200 m', region: 'Karnataka', variety: 'Robusta («Fine Robusta»)', process: 'Washed, essiccato al sole', cup: 'Cioccolato fondente, noce, liquirizia', weight: '500 g', url: 'https://pericaff.com/shop/specialty-altogradimento/india-kaapy-royal/' },
  { slug: 'india-plantation-mysore', name: 'India Plantation Mysore', farm: 'Extra Bold Nuggets · crivello 19 selezionato a mano', altitude: '1100–1300 m', region: 'Mysore', variety: 'Arabica', process: 'Tostatura media, espresso e filtro', cup: 'Frutta, fiori, cioccolato, cereali', weight: '250 g', url: 'https://pericaff.com/shop/specialty-altogradimento/india-plantation-mysore/' },
];

export type Item = { slug: string; name: string; kind: string; detail: string; url: string; note?: string };

export const SINGLE: Item[] = [
  { slug: 'pericaff-cialde', name: 'Pericaff', kind: 'Cialde ESE', detail: 'Dolce e sofisticato, toni di frutta secca · cartone da 150 cialde', url: 'https://pericaff.com/shop/caffe-monodose/cialde/pericaff-cialde/' },
  { slug: 'fior-di-crema-cialde', name: 'Fior di Crema', kind: 'Cialde ESE', detail: 'Corposo, finezza aromatica di cioccolato · cartone da 150 cialde', url: 'https://pericaff.com/shop/caffe-monodose/cialde/fior-di-crema-cialde/' },
  { slug: 'gusto-napoli-cialde', name: 'Gusto Napoli', kind: 'Cialde ESE', detail: 'Particolarmente corposo ed energico · cartone da 150 cialde', url: 'https://pericaff.com/shop/caffe-monodose/cialde/gusto-napoli-cialde/' },
  { slug: 'decaffeinato-cialde', name: 'Decaffeinato', kind: 'Cialde ESE', detail: 'Cacao e cereali, ridotto contenuto di caffeina · cartone da 50 cialde', url: 'https://pericaff.com/shop/caffe-monodose/cialde/decaffeinato-cialde/' },
  { slug: 'arabica-capsule', name: 'Arabica', kind: 'Capsule compatibili Nespresso®*', detail: 'Pieno aroma dolce e delicato · cartone da 50 capsule', url: 'https://pericaff.com/shop/caffe-monodose/capsule/arabica-capsule/' },
  { slug: 'fior-di-crema-capsule', name: 'Fior di Crema', kind: 'Capsule compatibili Nespresso®*', detail: 'Forte e corposo, finezza di cioccolato · cartone da 50 capsule', url: 'https://pericaff.com/shop/caffe-monodose/capsule/fior-di-crema-capsule/' },
  { slug: 'decaffeinato-capsule', name: 'Decaffeinato', kind: 'Capsule compatibili Nespresso®*', detail: 'Cacao e cereali · scatola da 25 capsule', url: 'https://pericaff.com/shop/caffe-monodose/capsule/decaffeinato-capsule/' },
  { slug: 'ginseng', name: 'Ginseng', kind: 'Monodose', detail: 'Dalla linea monodose: formato e dettagli sulla scheda ufficiale', url: 'https://pericaff.com/shop/caffe-monodose/ginseng/' },
  { slug: 'orzo', name: 'Orzo', kind: 'Monodose', detail: 'Dalla linea monodose: formato e dettagli sulla scheda ufficiale', url: 'https://pericaff.com/shop/caffe-monodose/orzo/' },
];

export const GROUND: Item[] = [
  { slug: 'afc-arabica-filter-coffee', name: 'Arabica Filter Coffee', kind: 'Macinato · 500 g', detail: '100% Arabica macinata solo dopo l’ordine, per filtro e Bunn.', url: 'https://pericaff.com/shop/caffe-macinato/afc-arabica-filter-coffee/' },
  { slug: 'miscela-in-barattolo', name: 'Miscela in barattolo', kind: 'Macinato per moka · 250 g', detail: 'Collezione «Roma»: barattolo in metallo stampato con tappo salvaroma, Miscela Pericaff ad alta componente Arabica.', url: 'https://pericaff.com/shop/caffe-macinato/miscela-in-barattolo/' },
];

export const GIFTS: Item[] = [
  { slug: 'bauletto-pericaff', name: 'Bauletto Pericaff', kind: 'Idea regalo', detail: 'Due tazzine in porcellana con piattini e un barattolo «dedicato a Roma» da 250 g di Miscela Pericaff. Illustrazioni di Filippo Sassoli.', url: 'https://pericaff.com/shop/merchandising-regali/bauletto-pericaff/' },
  { slug: 'tazzina-pericaff', name: 'Tazzina Pericaff', kind: 'Porcellana', detail: 'Decorata con un disegno originale di Filippo Sassoli: le illustrazioni ritraggono Roma.', url: 'https://pericaff.com/shop/merchandising-regali/tazzine-pericaff/' },
  { slug: 'orologio-pericaff', name: 'Orologio Pericaff', kind: 'Da muro · Ø 40 cm', detail: 'Riproduzione del disegno originale «Dedicato a Roma» di Filippo Sassoli.', url: 'https://pericaff.com/shop/merchandising-regali/orologio-pericaff/' },
];

export const SCENES = [
  { id: 'sc1', n: 1, title: 'Titoli di testa' },
  { id: 'sc2', n: 2, title: 'La bottega' },
  { id: 'sc3', n: 3, title: 'Il cast' },
  { id: 'sc4', n: 4, title: 'Il metodo' },
  { id: 'sc5', n: 5, title: 'Il cartellone' },
  { id: 'sc6', n: 6, title: 'Altogradimento' },
  { id: 'sc7', n: 7, title: 'Monodose & dispensa' },
  { id: 'sc8', n: 8, title: 'Al bar' },
  { id: 'sc9', n: 9, title: 'Titoli di coda' },
] as const;
