// Contenuti autentici: ogni testo è tratto (o fedelmente riorganizzato) dal sito ufficiale mokaextra.it.
// Le fonti puntuali sono in docs/RESEARCH.md.

export const OFFICIAL = 'https://mokaextra.it/';
export const SHOP = 'https://mokaextra.it/shop';
export const CONDIZIONI = 'https://mokaextra.it/condizioni-di-vendita';
export const CONTATTI = 'https://mokaextra.it/contatti';
export const CHI_SIAMO = 'https://mokaextra.it/chi-siamo';
export const EXPERIENCE = 'https://mokaextra.it/coffee-experience';
export const INSTAGRAM = 'https://www.instagram.com/moka_extra/';
export const FACEBOOK = 'https://www.facebook.com/Caffe%CC%80-Moka-Extra-105265138090825';
export const LAB = 'https://coffee-cinematic-lab.netlify.app';

export const product = (slug: string) => `https://mokaextra.it/shop/product/${slug}`;

export type Blend = {
  n: string;
  name: string;
  italic: string;
  kind: string;
  lines: string[];
  img: string;
  drape: string;
  formats: { label: string; slug: string }[];
};

/** Le cinque miscele dello shop ufficiale (descrizioni come da schede prodotto). */
export const BLENDS: Blend[] = [
  {
    n: 'I',
    name: '100% ',
    italic: 'Arabica',
    kind: "Miscela caffè 100% Arabica",
    lines: [
      'Sapiente miscela delle migliori varietà Arabica.',
      'Gusto morbido e vellutato, ampio spettro aromatico e avvolgente cremosità frutto di un perfetto livello di delicata tostatura.',
    ],
    img: 'pack-arabica',
    drape: 'still-velluto',
    formats: [
      { label: '250 g', slug: '1-100-arabica-250' },
      { label: '500 g', slug: '55-100-arabica-500' },
      { label: '1 kg', slug: '59-100-arabica-1kg' },
    ],
  },
  {
    n: 'II',
    name: 'Super ',
    italic: 'Bar',
    kind: 'Miscela caffè varietà prevalentemente Arabica',
    lines: [
      'Miscela sapientemente abbinata di caffè Arabica e Robusta selezionati pregiati.',
      'Gusto morbido e vellutato, con una cremosità pronunciata esaltata da una perfetta tostatura.',
    ],
    img: 'pack-superbar',
    drape: 'look-l4',
    formats: [
      { label: '250 g', slug: '63-miscela-super-bar-250g' },
      { label: '500 g', slug: '67-miscela-super-bar-500g' },
      { label: '1 kg', slug: '68-miscela-super-bar-1kg' },
    ],
  },
  {
    n: 'III',
    name: 'Miscela ',
    italic: 'Oro',
    kind: "Miscela caffè varietà Arabica e Robusta",
    lines: ['Miscela sapientemente abbinata di pregiati caffè Arabica e Robusta.', 'Gusto pieno e corposo accompagnato da intenso aroma.'],
    img: 'pack-oro',
    drape: 'look-l3',
    formats: [
      { label: '250 g', slug: '69-miscela-oro-250g' },
      { label: '500 g', slug: '70-miscela-oro-500g' },
      { label: '1 kg', slug: '71-miscela-oro-1kg' },
    ],
  },
  {
    n: 'IV',
    name: 'Fami',
    italic: 'glia',
    kind: 'Monorigine selezionato',
    lines: ['Monorigine selezionato tostato con cura.', 'Caffè denso, cremoso, compatto e equilibrato.'],
    img: 'pack-famiglia',
    drape: 'look-l1',
    formats: [
      { label: '250 g', slug: '74-famiglia-250g' },
      { label: '500 g', slug: '78-famiglia-500g' },
      { label: '1 kg', slug: '82-famiglia-1kg' },
    ],
  },
  {
    n: 'V',
    name: 'Decaf',
    italic: 'feinato',
    kind: 'Monorigine Arabica decaffeinato',
    lines: ['Monorigine 100% Arabica decaffeinato in acqua.', 'Morbido ed equilibrato, con un tasso di caffeina non superiore allo 0,1%.'],
    img: 'pack-deca',
    drape: 'still-liquido',
    formats: [
      { label: '250 g', slug: '86-deca-250g' },
      { label: '500 g', slug: '90-deca-500g' },
      { label: '1 kg', slug: '94-deca-1kg' },
    ],
  },
];

export const GRINDS = ['Macinato per Moka', 'Macinato per macchina espresso', 'In grani'];

/** Linea in buste presentata nella sezione «Il nostro caffè» della home ufficiale. */
export const TRIO = [
  { key: 'bio', name: 'Bio', note: 'Dolce e bilanciato', line: 'Miscela di caffè biologico macinato', img: 'pack-bio', tone: 'bio' },
  { key: 'velvet', name: 'Velvet', note: 'Morbido e vellutato', line: 'Miscela di caffè torrefatto macinato', img: 'pack-velvet', tone: 'velvet' },
  { key: 'extra', name: 'Extra Blend', note: 'Intenso e raffinato', line: 'Miscela di caffè torrefatto macinato', img: 'pack-extrablend', tone: 'extra' },
];

export const ACCESSORI = [
  { name: 'Orzo', sub: 'Confezione da 30 cialde', text: 'Cialde monodose in cartafiltro compostabile. Alternativa al caffè naturalmente priva di caffeina.', img: 'pack-orzo', slug: '113-orzo-cialde', w: 800, h: 481 },
  { name: 'Monodose decaffeinato', sub: 'Confezione da 72 bustine', text: 'Morbido ed equilibrato, perfetto sostituto di un normale caffè.', img: 'pack-monodose', slug: '117-bustine-monodose-decaffeinato', w: 731, h: 800 },
  { name: 'Moka', sub: 'Caffettiera in alluminio, da 1', text: 'Colore antracite, adatta per piani a gas ed elettrici. Made in Italy.', img: 'pack-moka', slug: '120-moka', w: 695, h: 800 },
  { name: 'Tazzina caffè', sub: 'Porcellana bianca con piattino', text: 'Con logo Moka Extra.', img: 'pack-tazzina', slug: '118-tazzina-caffe', w: 800, h: 470 },
  { name: 'Tazza cappuccino', sub: 'Porcellana bianca con piattino', text: 'Con logo Moka Extra.', img: 'pack-cappuccino', slug: '119-tazzina-cappuccino', w: 800, h: 450 },
  { name: 'Bicchierino caffè', sub: 'Vetro trasparente', text: 'Con logo Moka Extra.', img: 'pack-bicchierino', slug: '121-bicchierino-caffe', w: 523, h: 699 },
];

/** I sei beat della sequenza CGI (storyboard del committente). */
export const BEATS = [
  { n: 'I', t: 'Una superficie di velluto', s: 'riempie lo sguardo.' },
  { n: 'II', t: 'Il tessuto respira,', s: 'lentamente.' },
  { n: 'III', t: 'Una goccia di espresso', s: 'attraversa la trama.' },
  { n: 'IV', t: 'La trama diventa', s: 'materia liquida.' },
  { n: 'V', t: 'Lo sguardo segue', s: 'il movimento.' },
  { n: 'VI', t: 'Velvet.', s: 'Morbido e vellutato.' },
];
