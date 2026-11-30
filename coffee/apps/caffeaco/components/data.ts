// Contenuti verificati sul sito ufficiale https://www.caffeaco.it (rilevati il 29/11/2026).
// Fonti puntuali in docs/RESEARCH.md. Nessun dato inventato: testi riorganizzati, citazioni fedeli.

export const OFFICIAL = 'https://www.caffeaco.it';
export const SHOP = `${OFFICIAL}/category/all-products`;
export const LAB = 'https://coffee-cinematic-lab.netlify.app';
export const product = (slug: string) => `${OFFICIAL}/product-page/${encodeURIComponent(slug)}`;

export const WAYPOINTS = [
  { id: 'partenza', n: '00', label: 'Partenza', coord: '44°24′N 08°55′E' },
  { id: 'diario', n: '01', label: 'Diario di bordo', coord: 'Genova ↔ Ovada' },
  { id: 'torrefazione', n: '02', label: 'Torrefazione', coord: '44°38′N 08°39′E' },
  { id: 'carico', n: '03', label: 'Manifesto di carico', coord: 'Shop' },
  { id: 'bar', n: '04', label: 'Mondo Bar', coord: 'Horeca' },
  { id: 'marchio', n: '05', label: 'Con il tuo logo', coord: 'Private label' },
  { id: 'approdo', n: '06', label: 'Approdo', coord: 'Via Rebba 59' },
] as const;

/** I 6 beat della sequenza: ogni didascalia cita la storia pubblicata da ACO (post "La nostra storia"). */
export const BEATS = [
  { t: 'Alba sul porto', coord: '44°24′N 08°55′E', quote: 'Il mare, la città e il suo porto…' },
  { t: 'Una nave attraversa', coord: 'Ponente · nebbia', quote: '…l’arrivo delle navi da mondi lontani…' },
  { t: 'Il sacco di iuta', coord: 'Banchina · carico', quote: '…che portavano, impilati per bene, i sacchi di iuta con dentro il caffè a chicchi…' },
  { t: 'Verso la lavorazione', coord: 'Luce 5600K → 3200K', quote: '…i chicchi duri e verdi, tramite il calore e il costante movimento…' },
  { t: 'Macro dei chicchi', coord: 'Raffreddamento', quote: '…diventassero più grandi, marroni, leggeri, friabili.' },
  { t: 'L’espresso', coord: 'Tazzina', quote: 'Si emozionava ogni volta che il caffè scendeva dalla macchina espresso.' },
] as const;

export type Blend = {
  key: 'bar' | 'extrabar' | 'arabica' | 'decaf';
  name: string;
  sig: string;
  slug: string;
  from: string;
  formats: string[];
  notes: string;
  extra?: string;
  cut?: { src: string; w: number; h: number };
  photo: string;
};

export const BLENDS: Blend[] = [
  {
    key: 'bar',
    name: 'Miscela Bar',
    sig: 'var(--sig-bar)',
    slug: 'miscela-bar-3-kg',
    from: 'da 7,90 €',
    formats: ['250 g macinato', '500 g in grani', '1 kg in grani', '3 kg in grani'],
    notes: 'L’equilibrio perfetto tra l’Arabica e la Robusta, intensa ed aromatica con sentori di fave di tonka, zucchero caramellato, malto e gianduia.',
    extra: 'Sottovuoto in atmosfera protetta.',
    cut: { src: '/media/cut-bar.webp', w: 197, h: 468 },
    photo: '/media/p/bar.webp',
  },
  {
    key: 'extrabar',
    name: 'Miscela Extrabar',
    sig: 'var(--sig-extrabar)',
    slug: 'miscela-extrabar-3kg',
    from: 'da 8,40 €',
    formats: ['250 g macinato', '1 kg in grani', '3 kg in grani'],
    notes: 'Bilanciata tra l’Arabica ed una piccola percentuale di Robusta, dolce e amabile con le note avvolgenti della nocciola, miele, caramello e datteri appassiti.',
    extra: 'Gold Medal 2020 — International Coffee Tasting, come indicato dal brand.',
    cut: { src: '/media/cut-extrabar.webp', w: 329, h: 700 },
    photo: '/media/p/extrabar.webp',
  },
  {
    key: 'arabica',
    name: 'Miscela 100% Arabica',
    sig: 'var(--sig-arabica)',
    slug: 'miscela-100-arabica',
    from: '28,90 €',
    formats: ['1 kg in grani'],
    notes: 'Il gusto dolce e morbido del caffè di maggior pregio, accompagnato dalle note aromatiche e avvolgenti di agrumi caldi e fiori dolci.',
    extra: 'Selezionata perché mantenga le note caratteristiche dell’arabica, esaltandone le sfumature dolci e aromatiche.',
    cut: { src: '/media/cut-arabica.webp', w: 237, h: 562 },
    photo: '/media/p/arabica-jute.webp',
  },
  {
    key: 'decaf',
    name: 'Miscela Decaffeinato',
    sig: 'var(--sig-decaf)',
    slug: 'miscela-decaffeinato-scegli-il-formato',
    from: 'da 9,50 €',
    formats: ['250 g macinato', '500 g in grani'],
    notes: 'Realizzata con pregiati chicchi di caffè Arabica e Robusta, accuratamente selezionati e tostati per garantire un aroma intenso e persistente.',
    extra: 'Per gustare un espresso senza rinunciare al piacere della degustazione.',
    photo: '/media/p/decaf.webp',
  },
];

export type Item = { cat: 'monodose' | 'regali' | 'accessori'; name: string; detail: string; price: string; slug: string; img: string };

export const MANIFEST: Item[] = [
  { cat: 'monodose', name: 'Cialde E.S.E. compatibili compostabili', detail: 'Confezione 20 pz o scatola 150 pz', price: 'da 8,90 €', slug: 'cialde-e-s-e-compatibili-compostabili-150-pz', img: 'cialde' },
  { cat: 'monodose', name: 'Capsule compatibili “A Modo Mio”', detail: '192 pz, confezionate singolarmente', price: '57,90 €', slug: 'capsule-compatibili-a-modo-mio', img: 'amodomio' },
  { cat: 'monodose', name: 'Capsule FAP compatibili Lavazza', detail: '100 pz', price: '40,90 €', slug: 'capsule-fap-lavazza-compatibili-100-pz', img: 'fap' },
  { cat: 'monodose', name: 'Bustine monodose Decaffeinato', detail: '160 pz, una bustina per tazza', price: '50,90 €', slug: 'bustine-monodose-decaffeinato-pz-160', img: 'bustine-decaf' },
  { cat: 'regali', name: 'Kit degustazione macinato', detail: 'Bar, Extrabar, 100% Arabica · 3 × 250 g', price: '24,00 €', slug: 'bundle-degustazione-miscela-bar-extrabar-100-arabica-macinato-3-conf-250-g', img: 'kit-250' },
  { cat: 'regali', name: 'Kit degustazione 3 kg in grani', detail: 'Bar, Extrabar, 100% Arabica · 3 × 1 kg', price: '81,90 €', slug: 'bundle-kg-3-degustazione-miscela-bar-extrabar-100-arabica-in-grani-kg-1', img: 'kit-3kg' },
  { cat: 'regali', name: 'Barattolo regalo 100% Arabica', detail: 'Macinato 250 g, scatola in metallo a chiusura ermetica', price: '9,50 €', slug: 'barattolo-regalo-miscela-100-arabica-macinato-250g', img: 'barattolo-arabica' },
  { cat: 'regali', name: 'Miscela Bar in latta', detail: 'Macinato 500 g, latta a chiusura ermetica', price: '16,90 €', slug: 'barattolo-regalo-miscela-bar-macinato-500g', img: 'latta-bar' },
  { cat: 'regali', name: 'Extrabar confezione regalo avana', detail: '2 × 250 g macinato', price: '14,90 €', slug: 'miscela-extrabar-2-x-250g-macinato-confezione-regalo-avana', img: 'avana-extrabar' },
  { cat: 'regali', name: '100% Arabica 1 kg + 2 tazzine ACO', detail: 'Tazzine con piattino in ceramica artigianale italiana', price: '41,90 €', slug: 'bundle-miscela-100-arabica-1kg-set-2-tazzine-ceramica-aco', img: 'regalo-arabica-tazzine' },
  { cat: 'regali', name: 'Extrabar 1 kg + 2 tazzine ACO', detail: 'Tazzine con piattino in ceramica artigianale italiana', price: '39,90 €', slug: 'bundle-miscela-extrabar-1kg-set-2-tazzine-ceramica-aco', img: 'regalo-extrabar-tazzine' },
  { cat: 'regali', name: '100% Arabica 1 kg + Ovada DOCG La Piria', detail: 'Con l’Ovada DOCG della cantina La Piria di Rocca Grimalda (AL)', price: '44,00 €', slug: 'bundle-miscela-100-arabica-1kg-ovada-docg', img: 'regalo-arabica-piria' },
  { cat: 'regali', name: 'Extrabar 1 kg + Ovada DOCG La Piria', detail: 'Con l’Ovada DOCG della cantina La Piria di Rocca Grimalda (AL)', price: '41,90 €', slug: 'bundle-miscela-extrabar-1kg-ovada-docg', img: 'regalo-extrabar-piria' },
  { cat: 'regali', name: '100% Arabica 1 kg + KAFA', detail: 'Con la grappa artigianale al caffè KAFA 0,70 l', price: '54,00 €', slug: 'bundle-miscela-100-arabica-1kg-grappa-al-caffè-0-75-lt', img: 'regalo-arabica-kafa' },
  { cat: 'regali', name: 'Extrabar 1 kg + KAFA', detail: 'Con il liquore a base di grappa KAFA 0,70 l', price: '51,90 €', slug: 'bundle-miscela-extrabar-1kg-grappa-al-caffè-0-75-lt', img: 'regalo-extrabar-kafa' },
  { cat: 'accessori', name: 'KAFA — grappa al caffè', detail: '0,70 l · dalla torrefazione ACO e dall’arte della distillazione', price: '30,00 €', slug: 'kafa-grappa-al-caffè-0-70-lt', img: 'kafa' },
  { cat: 'accessori', name: 'Grembiule ACO', detail: 'Cotone, logo ricamato in rilievo, misura unica con tasca', price: '15,90 €', slug: 'grembiule-aco', img: 'grembiule' },
];

export const TIMES = [
  { t: 'Il tempo della ricerca', b: 'Ogni miscela nasce da un lavoro di selezione e prova: assaggi, confronti e piccoli aggiustamenti, perché una buona miscela deve essere riconoscibile, equilibrata e costante nel tempo.' },
  { t: 'Il tempo della torrefazione', b: 'Il chicco cambia colore, struttura e profumo. Il calore lo trasforma, ma è il tempo a guidare questa trasformazione: ogni tostatura richiede controllo, sensibilità e conoscenza.' },
  { t: 'Il tempo della tazzina', b: 'Per un espresso, il tempo perfetto di estrazione è di circa 24 secondi, dalla prima goccia all’ultima. Troppo veloce è debole; troppo lento diventa amaro e pesante.' },
  { t: 'Il tempo della pausa', b: 'La pausa caffè è un piccolo rito quotidiano: un momento per rallentare, parlare, ripartire. Un buon caffè non nasce dalla fretta, ma dalla cura.' },
];

export const POSTS = [
  { t: 'Quanto conta il tempo nel mondo del caffè?', href: `${OFFICIAL}/post/quanto-conta-il-tempo-nel-mondo-del-caff%C3%A8` },
  { t: 'Cosa significa davvero “miscela”?', href: `${OFFICIAL}/post/cosa-significa-davvero-miscela-e-perch%C3%A9-%C3%A8-il-vero-segreto-del-caff%C3%A8` },
  { t: 'La nostra storia', href: `${OFFICIAL}/post/la-nostra-storia` },
  { t: 'Torrefazione', href: `${OFFICIAL}/post/torrefazione` },
];
