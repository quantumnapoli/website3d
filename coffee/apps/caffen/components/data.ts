// Contenuti autentici: ogni voce proviene da www.caffen.it (fonti in docs/RESEARCH.md).
export const OFFICIAL = 'https://www.caffen.it/';
export const SHOP = 'https://shop.caffen.it/';
export const LAB = 'https://coffee-cinematic-lab.netlify.app';
const S = 'https://shop.caffen.it';
const P = 'https://www.caffen.it';

export type Blend = { name: string; arabica: string; note: string; shop?: string };
export type Line = {
  id: string;
  family: 'grani' | 'macinato' | 'monodose' | 'monorigine';
  code: string; // codice di tavola (elemento grafico, non un dato aziendale)
  name: string;
  tag: string;
  formats: string;
  img: string;
  w: number;
  h: number;
  alt: string;
  page: string;
  blends: Blend[];
  footnote?: string;
};

export const FAMILIES = [
  { id: 'grani', label: 'Caffè in grani', short: 'Grani' },
  { id: 'macinato', label: 'Caffè macinato', short: 'Macinato' },
  { id: 'monodose', label: 'Cialde e capsule', short: 'Monodose' },
  { id: 'monorigine', label: 'Excellence Monorigine', short: 'Monorigine' },
] as const;

export const LINES: Line[] = [
  {
    id: 'eic', family: 'grani', code: 'A.01', name: 'Espresso Italiano Certificato', tag: 'Linea Espresso Bar',
    formats: '1000 g · 3000 g', img: '/media/pack/espresso-italiano.webp', w: 616, h: 625,
    alt: 'Confezioni oro Caffen Linea Espresso Bar da 1000 g e 3000 g con tazzina Caffen',
    page: `${P}/espresso-italiano/`,
    blends: [{ name: 'Maxima', arabica: '100% Arabica', note: 'Certificata dall’INEI come Espresso Italiano Certificato: arabica di Brasile e America Centrale, raro equilibrio tra aroma e gusto, buona dose di crema.', shop: `${S}/grani/44-miscela-espresso-italiano-certificato-100-arabica-in-grani-1000g.html` }],
  },
  {
    id: 'golden', family: 'grani', code: 'A.02', name: 'Golden Bar', tag: 'Golden Line',
    formats: '1000 g · 3000 g', img: '/media/pack/goldenbar.webp', w: 608, h: 616,
    alt: 'Confezioni oro Caffen Golden Line da 1000 g e 3000 g con tazzina',
    page: `${P}/golden-bar/`,
    blends: [
      { name: 'Delizia', arabica: '90% Arabica', note: 'Per palati esigenti e raffinati: dolci arabici brasiliani e colombiani. Delicato, cremoso, aromatico.', shop: `${S}/grani/43-miscela-caffe-delizia-90-arabica-in-grani-1000g.html` },
      { name: 'Bar', arabica: '80% Arabica', note: 'Gusto forte e corposo da vero espresso napoletano, la miscela ideale per bar: crudi americani e indonesiani.', shop: `${S}/grani/42-miscela-caffe-bar-80-arabica-in-grani-1000g.html` },
    ],
  },
  {
    id: 'white', family: 'grani', code: 'A.03', name: 'White Bar', tag: 'White Line',
    formats: '1000 g · 3000 g', img: '/media/pack/whitebar.webp', w: 517, h: 674,
    alt: 'Confezioni bianche e rosse Caffen White Line da 1000 g e 3000 g',
    page: `${P}/white-bar/`,
    blends: [
      { name: 'Vesuvio', arabica: '70% Arabica', note: 'Per qualsiasi macchina espresso bar, manuale o automatica: un espresso forte e corposo.', shop: `${S}/grani/41-miscela-caffe-vesuvio-70-arabica-in-grani-1000g.html` },
      { name: 'Special', arabica: '65% Arabica', note: 'Arabici e robusta: equilibrio tra gusto forte e deciso e una buona cremosità.', shop: `${S}/grani/40-miscela-caffe-special-65-arabica-in-grani-1000g.html` },
      { name: 'Excelsa', arabica: '60% Arabica', note: 'Corposità, pienezza del gusto e aroma: una tazzina tipicamente “alla napoletana”.', shop: `${S}/grani/39-miscela-caffe-excelsa-60-arabica-in-grani-1000g.html` },
    ],
  },
  {
    id: 'small', family: 'grani', code: 'A.04', name: 'Small Line', tag: 'Grani · 250 g',
    formats: '250 g', img: '/media/pack/small-line.webp', w: 632, h: 559,
    alt: 'Buste Caffen Small Line nera e bianca da 250 g',
    page: `${P}/small-line/`,
    blends: [
      { name: 'Top Quality', arabica: '100% Arabica', note: 'Busta nera: pregiati arabici del Centro America, delicate note di spezie e pan tostato.', shop: `${S}/grani/52-miscela-caffe-top-quality-100-arabica-in-grani-250g.html` },
      { name: 'Napoli', arabica: '70% Arabica', note: 'Busta bianca: Santos brasiliani e robusta indiani, gusto forte, note di tostato e frutta secca.', shop: `${S}/grani/50-miscela-caffe-napoli-70-arabica-in-grani-250g.html` },
    ],
  },
  {
    id: 'bluedek', family: 'grani', code: 'A.05', name: 'Blue Bar Dek', tag: 'Decaffeinato bar',
    formats: '250 g · 1000 g', img: '/media/pack/bluebar-dek.webp', w: 643, h: 672,
    alt: 'Confezione Caffen Blue Bar decaffeinato da 1000 g con bustine',
    page: `${P}/espresso-bar-decaffeinato/`,
    blends: [{ name: 'Decaffeinato', arabica: '70% Arabica', note: 'Tutto il gusto dell’espresso bar napoletano con la leggerezza di un decaffeinato.' }],
    footnote: 'Caffeina residua non superiore allo 0,1% come da DPR 10/05/76.',
  },
  {
    id: 'vending', family: 'grani', code: 'A.06', name: 'Vending', tag: 'Distributori automatici',
    formats: '500 g', img: '/media/pack/vending.webp', w: 401, h: 592,
    alt: 'Confezione Caffen miscela per distributori automatici da 500 g',
    page: `${P}/vending/`,
    blends: [{ name: 'Miscela Vending', arabica: '20% Arabica', note: 'Arabici e robusta studiati con esperti del settore per i distributori automatici di uffici e ospedali.', shop: `${S}/grani/36-miscela-caffe-vending-20-arabica-in-grani-500g.html` }],
  },
  {
    id: 'green', family: 'grani', code: 'A.07', name: 'Green Bar', tag: 'Green Line · Horeca',
    formats: '1000 g', img: '/media/pack/green-horeca.webp', w: 282, h: 710,
    alt: 'Confezione verde Caffen Green Line Horeca da 1000 g',
    page: `${P}/green-bar/`,
    blends: [{ name: 'Horeca', arabica: '50% Arabica', note: 'Per ristoranti e grandi comunità: espresso forte e cremoso anche con macchine a basso regime di utilizzo.', shop: `${S}/grani/38-miscela-caffe-horeca-50-arabica-in-grani-1000g.html` }],
  },
  {
    id: 'assia', family: 'grani', code: 'A.08', name: 'Assia', tag: 'Red Line',
    formats: '1000 g · cialde 7 g', img: '/media/pack/assia.webp', w: 593, h: 614,
    alt: 'Confezione rossa Assia caffè da 1000 g con scatola di cialde',
    page: `${P}/assia/`,
    blends: [{ name: 'Assia', arabica: '30% Arabica', note: 'Robusta indiani e arabici brasiliani: gusto forte e deciso, retrogusto gradevole. In grani o in cialde.' }],
  },
  {
    id: 'oggi', family: 'macinato', code: 'B.01', name: 'Miscela Oggi', tag: 'House Line',
    formats: '250 g sottovuoto', img: '/media/pack/oggi.webp', w: 577, h: 547,
    alt: 'Confezione Caffen Miscela Oggi da 250 g con moka e tazzina',
    page: `${P}/miscela-oggi/`,
    blends: [{ name: 'Oggi', arabica: '70% Arabica', note: 'Per gli amanti dell’espresso alla napoletana, forte e deciso: il prodotto più venduto della House Line.', shop: `${S}/macinato/47-miscela-oggi-70-arabica-macinato-sottovuoto-250g.html` }],
    footnote: 'Granulometria universale: per ogni preparazione domestica, escluse le macchine espresso tipo bar.',
  },
  {
    id: 'eventi', family: 'macinato', code: 'B.02', name: 'Miscela Eventi', tag: 'House Line',
    formats: '250 g sottovuoto', img: '/media/pack/eventi.webp', w: 627, h: 616,
    alt: 'Confezione blu Caffen Miscela Eventi da 250 g con tazzina',
    page: `${P}/miscela-eventi/`,
    blends: [{ name: 'Eventi', arabica: '100% Arabica', note: 'Intenso ma dolce, delicato e corposo: una specialità per i palati più esigenti.', shop: `${S}/macinato/46-miscela-eventi-100-arabica-macinato-sottovuoto-250g.html` }],
  },
  {
    id: 'dek', family: 'macinato', code: 'B.03', name: 'Dek', tag: 'House Line · Decaffeinato',
    formats: '250 g sottovuoto', img: '/media/pack/dek-casa.webp', w: 639, h: 601,
    alt: 'Confezione Caffen decaffeinato macinato da 250 g con moka e tazzina',
    page: `${P}/dek/`,
    blends: [{ name: 'Decaffeinato', arabica: '60% Arabica', note: 'Crudi di alta qualità decaffeinati con un procedimento naturale: ricco e cremoso anche senza caffeina.', shop: `${S}/macinato/45-miscela-decaffeinato-60-arabica-macinato-sottovuoto-250g.html` }],
    footnote: 'Caffeina residua non superiore allo 0,1% come da D.P.R. 10/05/76.',
  },
  {
    id: 'lattina', family: 'macinato', code: 'B.04', name: 'Lattina Classica', tag: 'Atmosfera protettiva',
    formats: '250 g', img: '/media/pack/lattina.webp', w: 440, h: 548,
    alt: 'Lattina rossa e nera Caffen miscela di caffè superiore da 250 g',
    page: `${P}/lattina-classica/`,
    blends: [{ name: 'Classica', arabica: '90% Arabica', note: 'Le migliori arabiche del mondo per un espresso alla napoletana intenso e delicato.', shop: `${S}/macinato/48-lattina-classica-90-arabica-macinato-gr-250.html` }],
  },
  {
    id: 'cialde', family: 'monodose', code: 'C.01', name: 'Cialde', tag: 'Dose da 7 g',
    formats: '7 g', img: '/media/pack/prod-cialda.webp', w: 451, h: 451,
    alt: 'Cialda Caffen in carta filtro con incarto argentato',
    page: `${P}/cialde/`,
    blends: [
      { name: 'Cialda Oro', arabica: 'Arabica e robusta', note: 'Dal gusto delicato e persistente.', shop: `${S}/cialde-esa/24-43-caffe-in-cialda-oro-diametro-44-mm.html` },
      { name: 'Cialda Classica', arabica: 'Arabica e robusta', note: 'Dal gusto forte e deciso.', shop: `${S}/cialde-esa/20-40-caffe-in-cialda-classica-diametro-44-mm.html` },
      { name: 'Cialda Intensa', arabica: 'Arabica e robusta', note: 'Dal gusto intenso e persistente.', shop: `${S}/cialde-esa/25-45-caffe-in-cialda-intensa-diametro-44-mm.html` },
      { name: 'Cialda Decaffeinato', arabica: 'Arabica e robusta', note: 'Dal gusto forte ma senza caffeina.', shop: `${S}/cialde-esa/26-47-vai-all-inizio-della-galleria-di-immagini-caffe-in-cialda-decaffeinato-diametro-44-mm.html` },
    ],
  },
  {
    id: 'capsule', family: 'monodose', code: 'C.02', name: 'Capsule compatibili', tag: 'Oro · Classica · Decaffeinato',
    formats: 'Capsule', img: '/media/pack/capsule.webp', w: 556, h: 525,
    alt: 'Capsule e bicchierini Caffen per diversi sistemi',
    page: `${P}/capsule/`,
    blends: [
      { name: 'Miscela Oro', arabica: 'Arabica e robusta', note: 'Dal gusto delicato e persistente.' },
      { name: 'Miscela Classica', arabica: 'Arabica e robusta', note: 'Dal gusto forte e deciso.' },
      { name: 'Miscela Decaffeinato', arabica: 'Arabica e robusta', note: 'Dal gusto forte ma senza caffeina.' },
    ],
    footnote: 'Compatibili con Lavazza Espresso Point®, Lavazza A Modo Mio®, Nespresso® e Nescafé Dolce Gusto®: marchi non di proprietà di Caffen S.r.l. né di aziende collegate.',
  },
  {
    id: 'mono', family: 'monorigine', code: 'D.01', name: 'Excellence Monorigine', tag: 'Micro lotti a rotazione',
    formats: '250 g', img: '/media/pack/monorigine.webp', w: 650, h: 507,
    alt: 'Tre buste kraft Caffen Excellence Monorigine con tazzina',
    page: `${P}/excellence-monorigine/`,
    blends: [
      { name: 'Brasile', arabica: 'Pedra Retonda · Matas de Minas', note: 'Corposità intensa, cacao e cannella, sfumature di vaniglia e malto; lieve acidità di mela.' },
      { name: 'Guatemala', arabica: 'Chimaltenango · comunità di donne', note: 'Fragoline di bosco e pesche sciroppate, retrogusto con lievi note di cacao.' },
      { name: 'Costa Rica', arabica: 'Los Santos – Tarrazù', note: 'Delicata acidità di pesca e arancia rossa, vene di cacao, malto e noci.' },
    ],
    footnote: 'Ogni origine è disponibile per un massimo di 3–4 mesi, poi sostituita da un’altra qualità.',
  },
];

export const TIMELINE: { y: string; t: string }[] = [
  { y: '1955', t: 'In un piccolo locale dei Quartieri Spagnoli di Napoli il fondatore Luigi Percuoco crea, da solo, la prima miscela.' },
  { y: '1961', t: 'Trasferimento in un sito più grande, con nuovi macchinari per il confezionamento del caffè in grani.' },
  { y: '1968', t: 'Inizia la produzione del macinato sottovuoto, in sacchetto e in lattina.' },
  { y: '1970', t: 'Le miscele conquistano i baristi di Napoli e della Campania.' },
  { y: '1985', t: 'Entra in azienda il figlio del fondatore, con idee innovative.' },
  { y: '1987', t: 'Anche la figlia del fondatore inizia a lavorare al fianco del padre.' },
  { y: '1991', t: 'Nuovo impianto di torrefazione Probat: standard qualitativi più alti, artigianalità intatta.' },
  { y: '1996', t: 'La linea di caffè macinato arriva nella grande distribuzione.' },
  { y: '1998', t: 'Una nuova macchina, più moderna e veloce, per il macinato sottovuoto.' },
  { y: '2002', t: 'Inizia l’export, anche grazie al genero del fondatore che entra nello staff.' },
  { y: '2006', t: 'International Coffee Tasting: medaglia d’oro a tre miscele, Maxima, Bar ed Eventi.' },
  { y: '2007', t: 'Caffen diventa socio dell’Istituto Nazionale Espresso Italiano.' },
  { y: '2009', t: 'La produzione cresce: trasferimento in un sito produttivo più grande.' },
  { y: '2010', t: 'Un’altra medaglia d’oro: la qualità premiata.' },
  { y: '2013', t: 'Stefano, nipote del fondatore, porta in azienda la terza generazione.' },
  { y: '2015', t: 'Il successo in Italia e all’estero spinge un’espansione costante.' },
  { y: '2016', t: 'Nuova medaglia d’oro dall’International Coffee Tasting organizzato a Taiwan.' },
  { y: '2017', t: 'Una confezionatrice di cialde rende Caffen più competitiva nel vending.' },
  { y: '2019', t: 'Nasce Caffen Accademy: corsi e seminari sull’analisi sensoriale dell’espresso.' },
];

export const AWARDS: { y: string; what: string; who: string }[] = [
  { y: '2006', what: 'Medaglia d’oro · Maxima, Bar, Eventi', who: 'International Coffee Tasting, Brescia (IIAC)' },
  { y: '2006', what: 'Espresso Specialist', who: 'AD e direttore commerciale soci IIAC' },
  { y: '2010', what: 'Medaglia d’oro · Miscela Bar', who: 'International Coffee Tasting, Brescia (IIAC)' },
  { y: '2011', what: 'Premio di Nicchia · Miscela Bar', who: 'Tuttofood 2011, concorso “Prodotto di Nicchia”' },
  { y: '2014', what: 'Gran Premio Isola Sensoriale · Maxima', who: 'Coffee Experience, Vinitaly, Verona' },
  { y: '2015', what: 'Gold Medal · Delizia', who: 'International Coffee Tasting 2015 Asia, Taipei' },
  { y: '2016', what: 'Gold Medal · Delizia', who: 'International Coffee Tasting 2016' },
  { y: '2020', what: 'Gold Medal · Maxima', who: 'International Coffee Tasting 2020' },
  { y: '2020', what: 'Premio ITCE', who: 'International Tea and Coffee Evaluation, Taiwan' },
];

export const COUNTRIES = 'Albania · Austria · Belgio · Bulgaria · Canada · Corea del Sud · Danimarca · Emirati Arabi Uniti · Estonia · Filippine · Finlandia · Francia · Germania · Giappone · Grecia · Irlanda · Kenia · Libano · Libia · Malta · Norvegia · Polonia · Repubblica Ceca · Russia · Serbia · Singapore · Slovacchia · Slovenia · Spagna · Svezia · Sud Africa · Svizzera · Taiwan · Ungheria · UK · USA'.split(' · ');

export const SECTIONS = [
  { id: 'hero', n: '00', label: 'Trasformazione' },
  { id: 'manifesto', n: '01', label: 'Caffè Napoletano' },
  { id: 'fondamenta', n: '02', label: 'Fondamenta' },
  { id: 'materia', n: '03', label: 'La materia' },
  { id: 'pianta', n: '04', label: 'Pianta delle linee' },
  { id: 'catalogo', n: '05', label: 'Catalogo' },
  { id: 'qualita', n: '06', label: 'Qualità premiata' },
  { id: 'mondo', n: '07', label: 'Nel mondo' },
  { id: 'cantiere', n: '08', label: 'Lavora con Caffen' },
  { id: 'finale', n: '09', label: 'Espresso' },
] as const;
