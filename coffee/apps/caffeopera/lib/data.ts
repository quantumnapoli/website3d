// Contenuti verificati su https://www.caffeopera.com/ (rilevazione del 29/11/2026).
// Ogni voce ha la fonte in docs/RESEARCH.md. Nessun dato inventato: prezzi, nomi e formati come da shop ufficiale.

export const OFFICIAL = 'https://www.caffeopera.com/';
export const SHOP = 'https://www.caffeopera.com/shop';
export const LAB = 'https://coffee-cinematic-lab.netlify.app';
export const WHATSAPP = 'https://wa.me/393762812707';
export const pp = (slug: string) => `https://www.caffeopera.com/product-page/${slug}`;
export const cat = (path: string) => `https://www.caffeopera.com/${path}`;

export type Room = { id: string; n: string; name: string; short: string };
// Pianta della galleria: ordine di visita (= ordine delle sezioni nella pagina)
export const ROOMS: Room[] = [
  { id: 'ingresso', n: 'I', name: 'Scultura liquida', short: 'Ingresso' },
  { id: 'manifesto', n: 'II', name: 'Il manifesto', short: 'Manifesto' },
  { id: 'maestri', n: 'III', name: 'I Maestri', short: 'Maestri' },
  { id: 'materia', n: 'IV', name: 'La materia', short: 'Materia' },
  { id: 'collezione', n: 'V', name: 'Inventario', short: 'Collezione' },
  { id: 'family', n: 'VI', name: 'Opera Family Box', short: 'Family Box' },
  { id: 'visita', n: 'VII', name: 'Informazioni per la visita', short: 'Visita' },
  { id: 'uscita', n: 'VIII', name: 'Uscita', short: 'Uscita' },
];

// Pianta della galleria: rettangoli delle sale (viewBox 0 0 120 80), usata dalla navigazione e dal loading
export const PLAN: Record<string, [number, number, number, number]> = {
  ingresso: [0, 42, 40, 38],
  manifesto: [0, 0, 40, 40],
  maestri: [42, 0, 78, 22],
  materia: [42, 24, 36, 26],
  collezione: [80, 24, 40, 26],
  family: [42, 52, 36, 28],
  visita: [80, 52, 22, 28],
  uscita: [104, 52, 16, 28],
};

// Le cinque "opere": miscele e monorigine (pagine /le-nostre-miscele, /specialty-coffee, /box-degustazione)
export type Blend = {
  key: string;
  name: string;
  subtitle: string;
  color: string;
  ink: string;
  robusta?: number;
  arabica?: number;
  composition: string;
  text: string;
  note: string;
  img: string;
  w: number;
  h: number;
  imgAlt: string;
  href: string;
};

export const BLENDS: Blend[] = [
  {
    key: 'leonardo',
    name: 'Leonardo',
    subtitle: 'Qualità Oro',
    color: '#2b2a28',
    ink: '#d9cfc0',
    robusta: 90,
    arabica: 10,
    composition: '90% Robusta · 10% Arabica',
    text: 'Intensa e corposa, è la prima miscela nata in casa Caffè OPERA. Un aroma intenso e raffinato, note di gusto pregiato: la giusta carica di energia al mattino.',
    note: 'Per chi cerca un caffè deciso, intenso e carico di energia.',
    img: '/media/pod-leonardo.webp',
    w: 853,
    h: 882,
    imgAlt: 'Cialda Caffè OPERA miscela Leonardo, Qualità Oro: confezione nera e argento (foto di prodotto ufficiale)',
    href: pp('100-cialde-ese-44-dm-miscela-leonardo'),
  },
  {
    key: 'raffaello',
    name: 'Raffaello',
    subtitle: 'Classica',
    color: '#6a241d',
    ink: '#f0d9d2',
    robusta: 70,
    arabica: 30,
    composition: '70% Robusta · 30% Arabica',
    text: 'La miscela più equilibrata e delicata: colore quasi ambrato, dolce retrogusto di nocciola e, piccolo particolare, una crema irresistibile.',
    note: 'Equilibrio tra robustezza e morbidezza, per un gusto ricco, pieno e avvolgente.',
    img: '/media/pod-raffaello.webp',
    w: 853,
    h: 844,
    imgAlt: 'Cialda Caffè OPERA miscela Raffaello, Classica: confezione bordeaux e argento (foto di prodotto ufficiale)',
    href: pp('100-cialde-ese-44-dm-miscela-raffaello'),
  },
  {
    key: 'michelangelo',
    name: 'Michelangelo',
    subtitle: 'Arabica · Gran Riserva',
    color: '#1e7fc4',
    ink: '#d7ecfa',
    robusta: 30,
    arabica: 70,
    composition: '70% Arabica · 30% Robusta',
    text: 'Per chi apprezza i sapori raffinati e inconfondibilmente aromatici: un capolavoro pensato per i palati più esigenti, prodotto in tiratura limitata.',
    note: 'Aroma delicato e gusto morbido: ogni sorso un piacere senza fine.',
    img: '/media/pod-michelangelo.webp',
    w: 853,
    h: 882,
    imgAlt: 'Cialda Caffè OPERA miscela Michelangelo, Arabica: confezione azzurra e argento (foto di prodotto ufficiale)',
    href: pp('100-cialde-ese-44-dm-miscela-michelangelo'),
  },
  {
    key: 'donatello',
    name: 'Donatello',
    subtitle: 'Decaffeinato',
    color: '#5f9e2a',
    ink: '#e3f2d3',
    composition: 'Solo 0,01% di caffeina',
    text: 'Per chi non vuole rinunciare al sapore del vero espresso: ottenuta da una tostatura a fiamma diretta, conserva le caratteristiche del classico espresso napoletano.',
    note: 'Il gusto, senza l’effetto della caffeina.',
    img: '/media/pod-donatello.webp',
    w: 853,
    h: 882,
    imgAlt: 'Cialda Caffè OPERA miscela Donatello, Decaffeinato: confezione verde e argento (foto di prodotto ufficiale)',
    href: pp('100-cialde-ese-44-dm-miscela-donatello'),
  },
  {
    key: 'india',
    name: 'Monorigine India',
    subtitle: 'Specialty coffee',
    color: '#8c2a5f',
    ink: '#f6dbe8',
    composition: 'Monorigine · Robusta',
    text: 'Dalle migliori piantagioni di Robusta: aroma intenso e deciso con note di cioccolato e spezie, corpo pieno, finale persistente di nocciole tostate.',
    note: 'In cialda ESE 44 mm e capsule compatibili Dolce Gusto®, Nespresso®, A Modo Mio® e Bialetti® alluminio.',
    img: '/media/box-india.webp',
    w: 798,
    h: 679,
    imgAlt: 'Confezione Caffè OPERA Monorigine India, 100 cialde: astuccio magenta con decori oro (foto di prodotto ufficiale)',
    href: pp('100-cialde-ese-44-mm-miscela-monorigine-india'),
  },
];

export type Item = {
  inv: string;
  group: 'cialde' | 'capsule' | 'grani' | 'box' | 'dolce' | 'altro';
  title: string;
  technique: string;
  price: string;
  img: string;
  alt: string;
  href: string;
};

export const GROUPS: { key: Item['group'] | 'all'; label: string }[] = [
  { key: 'all', label: 'Tutte le opere' },
  { key: 'cialde', label: 'Cialde ESE 44 mm' },
  { key: 'capsule', label: 'Capsule compatibili' },
  { key: 'grani', label: 'Grani e macinato' },
  { key: 'box', label: 'Box' },
  { key: 'dolce', label: 'Collezione dolce' },
  { key: 'altro', label: 'Infusi, bevande, accessori' },
];

const C = '/media/cat/';
export const ITEMS: Item[] = [
  { inv: '01', group: 'cialde', title: '100 cialde ESE 44 mm — Miscela Leonardo', technique: 'Cialde in carta, ESE 44 mm', price: '17,90 €', img: C + 'cialde-100-leonardo.webp', alt: 'Astuccio da 100 cialde Caffè OPERA', href: pp('100-cialde-ese-44-dm-miscela-leonardo') },
  { inv: '02', group: 'cialde', title: '150 cialde ESE 44 mm — Miscela Michelangelo', technique: 'Cialde in carta, ESE 44 mm', price: '29,90 €', img: C + 'cialde-150-michelangelo.webp', alt: 'Astuccio da 150 cialde Caffè OPERA', href: pp('150-cialde-ese-44-dm-miscela-michelangelo') },
  { inv: '03', group: 'cialde', title: '100 cialde ESE 44 mm — Monorigine India', technique: 'Cialde in carta, ESE 44 mm', price: '24,90 €', img: C + 'cialde-100-india.webp', alt: 'Astuccio magenta Monorigine India, 100 cialde', href: pp('100-cialde-ese-44-mm-miscela-monorigine-india') },
  { inv: '04', group: 'capsule', title: '100 capsule compatibili Nespresso®* — Leonardo', technique: 'Capsule compatibili', price: '24,80 €', img: C + 'caps-nespresso-100-leonardo.webp', alt: 'Astuccio da 100 capsule compatibili Nespresso Caffè OPERA', href: pp('100-capsule-nespresso-miscela-leonardo') },
  { inv: '05', group: 'capsule', title: 'Box 10 astucci (100 capsule) Nespresso®* alluminio — Michelangelo', technique: 'Capsule in alluminio compatibili', price: '37,00 €', img: C + 'caps-nespresso-alu-michelangelo.webp', alt: 'Astuccio azzurro da 10 capsule in alluminio, miscela Michelangelo', href: pp('box-10-astucci-da-10-capsule-nespresso-alluminio-miscela-michelangelo') },
  { inv: '06', group: 'capsule', title: '100 capsule compatibili A Modo Mio®* — Raffaello', technique: 'Capsule compatibili', price: '24,80 €', img: C + 'caps-amodomio-100-raffaello.webp', alt: 'Astuccio da 100 capsule compatibili A Modo Mio Caffè OPERA', href: pp('100-capsule-a-modo-mio-miscela-raffaello') },
  { inv: '07', group: 'capsule', title: '100 capsule compatibili Dolce Gusto®* — Leonardo', technique: 'Capsule compatibili', price: '30,40 €', img: C + 'caps-dolcegusto-100-leonardo.webp', alt: 'Astuccio da 100 capsule compatibili Dolce Gusto Caffè OPERA', href: pp('100-capsule-dolce-gusto-miscela-leonardo') },
  { inv: '08', group: 'capsule', title: '100 capsule compatibili Espresso Point®* — Leonardo', technique: 'Capsule compatibili', price: '24,80 €', img: C + 'caps-espressopoint-100-leonardo.webp', alt: 'Astuccio da 100 capsule compatibili Espresso Point Caffè OPERA', href: pp('100-capsule-espresso-point-miscela-leonardo') },
  { inv: '09', group: 'capsule', title: '100 capsule Bialetti®* alluminio — Leonardo', technique: 'Capsule in alluminio compatibili', price: '27,80 €', img: C + 'caps-bialetti-100-leonardo.webp', alt: 'Astuccio da 100 capsule compatibili Bialetti Caffè OPERA', href: pp('100-capsule-bialetti-alluminio-miscela-leonardo') },
  { inv: '10', group: 'capsule', title: '100 capsule compatibili Uno System®* — Leonardo', technique: 'Capsule compatibili', price: '24,70 €', img: C + 'caps-unosystem-100-leonardo.webp', alt: 'Astuccio da 100 capsule compatibili Uno System Caffè OPERA', href: pp('100-capsule-uno-system-miscela-leonardo') },
  { inv: '11', group: 'grani', title: 'Caffè in grani Bar — Miscela Leonardo, 1 kg', technique: 'Grani tostati', price: '23,50 €', img: C + 'grani-bar-leonardo.webp', alt: 'Busta nera da 1 kg di caffè in grani Caffè OPERA', href: pp('caffe-in-grani-bar-miscela-leonardo-1-kg') },
  { inv: '12', group: 'grani', title: 'Caffè in grani Vending — Miscela Raffaello, 1 kg', technique: 'Grani tostati', price: '16,90 €', img: C + 'grani-vending-raffaello.webp', alt: 'Busta da 1 kg di caffè in grani Vending Caffè OPERA', href: pp('caffe-in-grani-vending-miscela-raffaello-1-kg') },
  { inv: '13', group: 'grani', title: 'Macinato fresco, 250 g', technique: 'Caffè macinato', price: '4,50 €', img: C + 'macinato-250.webp', alt: 'Confezione da 250 g di caffè macinato fresco Caffè OPERA', href: pp('macinato-fresco-250-gr') },
  { inv: '14', group: 'box', title: 'Opera Family Box — 270 cialde miscele assortite + bicchierino in vetro', technique: 'Box di cialde ESE 44 mm', price: '49,90 €', img: C + 'familybox-cialde-assortite.webp', alt: 'Scatola Caffè OPERA con cialde delle cinque miscele', href: pp('opera-family-box-270-cialde-miscele-assortite-bicchierino-in-vetro') },
  { inv: '15', group: 'box', title: 'Family Box — 180 capsule Nespresso®* miscele assortite + bicchierino in vetro', technique: 'Box di capsule compatibili', price: '39,90 €', img: C + 'familybox-nespresso-assortite.webp', alt: 'Scatola Caffè OPERA con capsule assortite', href: pp('family-box-180-capsule-nespresso-miscele-assortite-bicchierino-in-vetro') },
  { inv: '16', group: 'box', title: 'Box Degustazione — 40 cialde ESE 44 mm + bicchierino in vetro', technique: 'Selezione di cialde', price: '11,00 € · esaurito al 29/11/2026', img: C + 'box-degustazione.webp', alt: 'Box degustazione aperto con cialde colorate', href: cat('box-degustazione') },
  { inv: '17', group: 'dolce', title: 'Crema Noir — spalmabile al caffè, 220 g', technique: 'Collezione dolce', price: '6,63 € (scontato da 7,80 €)', img: C + 'crema-noir.webp', alt: 'Vasetto di Crema Noir spalmabile al caffè', href: pp('crema-noir-spalmabile-al-caffe') },
  { inv: '18', group: 'dolce', title: 'Babà napoletano in crema di caffè', technique: 'Collezione dolce', price: '12,50 €', img: C + 'baba-crema-caffe.webp', alt: 'Barattolo di babà napoletano in crema di caffè', href: pp('baba-napoletano-in-crema-di-caffe') },
  { inv: '19', group: 'dolce', title: 'Panettone artigianale “Incanto Noir”, 1 kg + Crema Noir', technique: 'Collezione dolce', price: '43,90 €', img: C + 'panettone-incanto-noir.webp', alt: 'Panettone Incanto Noir', href: pp('panettone-artigianale') },
  { inv: '20', group: 'altro', title: '15 cialde ESE 44 mm — Infuso Camomilla', technique: 'Infusi in cialda', price: '3,70 €', img: C + 'infuso-camomilla.webp', alt: 'Astuccio di infuso camomilla in cialde', href: pp('15-cialde-ese-44-mm-gusto-camomilla') },
  { inv: '21', group: 'altro', title: '10 capsule Dolce Gusto®* — Cappuccino cremoso', technique: 'Bevande in capsula', price: '3,90 €', img: C + 'dg-cappuccino.webp', alt: 'Astuccio di capsule cappuccino compatibili Dolce Gusto', href: pp('10-capsule-dolce-gusto-gusto-cappuccino-cremoso') },
  { inv: '22', group: 'altro', title: 'Tazzone porta accessori', technique: 'Accessori', price: '25,00 €', img: C + 'tazzone.webp', alt: 'Grande tazza porta accessori con logo Caffè OPERA', href: pp('tazzone-porta-accessori') },
  { inv: '23', group: 'altro', title: 'Macchina da caffè a cialde Slot Inox', technique: 'Macchine da caffè · 15 bar', price: 'Vedi scheda sullo shop', img: C + 'slot-inox.webp', alt: 'Macchina da caffè a cialde Slot Inox bianca con marchio Caffè OPERA', href: cat('macchine-da-caffè') },
];

// "Il nostro caffè nei vari sistemi" (pagina /caffè). *Marchi dei rispettivi titolari, non di FRABAR SRL.
export const SYSTEMS = [
  { name: 'Cialde ESE 44 mm', href: cat('cialde-in-carta-ese-44-mm') },
  { name: 'Nespresso®*', href: cat('compatibili-nespresso') },
  { name: 'Nescafé Dolce Gusto®*', href: cat('compatibili-dolce-gusto') },
  { name: 'Lavazza A Modo Mio®*', href: cat('compatibili-lavazza-a-modo-mio') },
  { name: 'Lavazza Espresso Point®*', href: cat('compatibili-espresso-point') },
  { name: 'Bialetti®* alluminio', href: cat('compatibili-bialetti') },
  { name: 'Lavazza Firma®*', href: cat('compatibili-lavazza-firma') },
  { name: 'Uno System®*', href: cat('compatibili-unosystem') },
  { name: 'Essse®*', href: cat('compatibili-essse') },
  { name: 'Lui / Fior Fiore / Mitaca / Aroma Vero®*', href: cat('compatibili-lui-fior-fiore-mitaca-aroma-vero') },
  { name: 'Grani e macinato fresco', href: cat('caffè-in-grani-e-macinato') },
];

// Opera Family Box assortita (scheda prodotto): composizione delle 270 cialde
export const FAMILY = [
  { key: 'leonardo', name: 'Leonardo', n: 80, color: '#2b2a28' },
  { key: 'raffaello', name: 'Raffaello', n: 80, color: '#6a241d' },
  { key: 'michelangelo', name: 'Michelangelo', n: 50, color: '#1e7fc4' },
  { key: 'donatello', name: 'Donatello', n: 30, color: '#5f9e2a' },
  { key: 'india', name: 'Monorigine India', n: 30, color: '#8c2a5f' },
];

export const CONTACTS = {
  whatsapp: '+39 376 281 2707',
  tel: '+39 0823 412161',
  telHref: 'tel:+390823412161',
  mobile: '+39 348 424 7187',
  mobileHref: 'tel:+393484247187',
  emails: ['info@grancaffeopera.it', 'ordini@grancaffeopera.it', 'shop@caffeopera.com'],
  company: 'FRABAR SRL · P.IVA 04399690611',
};
