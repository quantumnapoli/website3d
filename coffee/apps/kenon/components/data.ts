// Contenuti verificati su https://www.kenon.it/ (29/11/2026) — fonti in docs/RESEARCH.md
export const OFFICIAL = 'https://www.kenon.it/';
export const LINKS = {
  azienda: 'https://www.kenon.it/azienda/',
  bar: 'https://www.kenon.it/linea-bar-2/',
  casa: 'https://www.kenon.it/linea-casa-2/',
  prodotti: 'https://www.kenon.it/prodotti/',
  partner: 'https://www.kenon.it/diventa-partner-kenon/',
  fiere: 'https://www.kenon.it/fiere-ed-eventi-2/',
  news: 'https://www.kenon.it/news/',
  storia1892: 'https://www.kenon.it/la-torrefazione-napoletana-nata-in-un-bar-nel-1892-e-arrivata-fino-a-oggi/',
  fotovoltaico: 'https://www.kenon.it/arzano-sul-tetto-dello-stabilimento-kenon-un-impianto-fotovoltaico-da-165mila-kwh-allanno/',
  intervista: 'https://www.kenon.it/il-caffe-e-una-pietanza-la-filosofia-di-guglielmo-wurzburger-in-ogni-tazzina-di-kenon-caffe/',
  instagram: 'https://www.instagram.com/caffe_kenon/',
  lab: 'https://coffee-cinematic-lab.netlify.app',
};
export const CONTACT = { email: 'info@kenon.it', phone: '+39 081 731 3965', tel: '+390817313965' };

export type Chapter = { id: string; n: string; label: string; era: string };
export const CHAPTERS: Chapter[] = [
  { id: 'prologo', n: '0', label: 'Prologo', era: '1892 → oggi' },
  { id: 'origini', n: 'I', label: 'Le origini', era: '1892' },
  { id: 'cronologia', n: 'II', label: 'Cronologia', era: '1892–2026' },
  { id: 'famiglia', n: 'III', label: 'La famiglia', era: '5 generazioni' },
  { id: 'metodo', n: 'IV', label: 'Il metodo', era: 'Oggi · Arzano' },
  { id: 'presente', n: 'V', label: 'Il presente', era: 'Oggi' },
  { id: 'collezione', n: 'VI', label: 'Le miscele', era: 'Bar · Casa' },
  { id: 'partner', n: 'VII', label: 'Partner', era: 'Per i bar' },
  { id: 'finale', n: 'VIII', label: 'Epilogo', era: 'Inimitabile' },
];

export const BEATS = [
  { n: 'I', era: '····', title: 'Dal buio', text: 'Un orologio antico emerge dall’oscurità. Il viaggio comincia.' },
  { n: 'II', era: '1892', title: 'Le lancette ripartono', text: '134 anni di torrefazione, da riavvolgere con uno scroll.' },
  { n: 'III', era: '1892', title: 'Napoli, fine Ottocento', text: 'Giulio Wurzburger apre il Bar Vinicolo nel centro storico. Ricostruzione CGI.' },
  { n: 'IV', era: '1968', title: 'La storia prende colore', text: 'Via dei Tribunali, poi via Nazionale: il bar diventa torrefazione.' },
  { n: 'V', era: 'Oggi', title: 'Arzano, la produzione', text: 'Ogni origine tostata separatamente, poi miscelata. Rappresentazione CGI.' },
  { n: 'VI', era: '2026', title: 'Inimitabile', text: 'Il viaggio termina sul caffè di oggi: Karamell 100% Arabica e la Linea Bar.' },
];

export type Panel = {
  id: string; year: string; yearSmall?: string; title: string; text: string; source: string; sourceHref: string;
  img?: string; sepia?: string; w?: number; h?: number; caption?: string; kind: 'archivio' | 'cgi' | 'ufficiale' | 'testo';
  /** quanto colore resta a fine "sviluppo" (0 seppia piena, 1 colore pieno) */
  color: number;
};

export const PANELS: Panel[] = [
  {
    id: 't1892', year: '1892', title: 'Il Bar Vinicolo',
    text: 'Giulio Wurzburger, arrivato dalla Germania «per seguire l’amore», apre il primo locale di famiglia nel centro storico di Napoli: un unico salone con le antiche macchine per espresso e, dietro un paravento, l’angolo per l’acquisto domestico.',
    source: 'kenon.it · Azienda / Gambero Rosso', sourceHref: LINKS.storia1892,
    img: '/media/a-bar-vinicolo.webp', w: 1400, h: 1032, kind: 'archivio', color: 0,
    caption: 'Fotografia d’archivio pubblicata da Caffè Kenon. Didascalia originale: «Caffè wurzburger dal 1892 · Bar Belle Arti unica sede».',
  },
  {
    id: 't1950', year: '1950', yearSmall: 'fine anni', title: 'Giovanni e le caffetterie',
    text: 'Verso la fine degli anni Cinquanta Giovanni raccoglie l’eredità e comincia a fornire il proprio caffè alle caffetterie della città.',
    source: 'kenon.it · Azienda', sourceHref: LINKS.azienda, kind: 'testo', color: 0.25,
  },
  {
    id: 't1960', year: '1960', yearSmall: 'anni', title: 'Max Bar, via dei Tribunali',
    text: 'Vittorio apre il Max Bar in via dei Tribunali. Da qui nasce il marchio «Kenon tostato a legna», un nome di fantasia; una delle miscele più amate, Max BAR, ne porta ancora il nome.',
    source: 'kenon.it · Azienda / Gambero Rosso', sourceHref: LINKS.azienda,
    img: '/media/r-1960.webp', sepia: '/media/r-1960-sepia.webp', w: 720, h: 900, kind: 'cgi', color: 0.55,
    caption: 'Ricostruzione CGI · non è una fotografia del Max Bar.',
  },
  {
    id: 't1968', year: '1968', title: 'Café Centro Brasil',
    text: 'Vittorio trasferisce la torrefazione al Café Centro Brasil, in via Nazionale, sotto un’insegna che racconta un’epoca: «Il caffè di tutti», tostato a legna.',
    source: 'kenon.it · Azienda', sourceHref: LINKS.azienda,
    img: '/media/r-1968.webp', w: 720, h: 900, kind: 'cgi', color: 0.4,
    caption: 'Ricostruzione CGI di una tostatura a legna · rappresentazione, non documento storico.',
  },
  {
    id: 't2014', year: '2014', title: 'Eccellenze Campane',
    text: 'Il polo di qualità Eccellenze Campane sceglie Kenon come unico caffè capace di rappresentare ed esaltare la vera tradizione del caffè di Napoli.',
    source: 'kenon.it · Azienda', sourceHref: LINKS.azienda, kind: 'testo', color: 0.85,
  },
  {
    id: 'tarzano', year: 'Arzano', title: 'Lo stabilimento',
    text: '«Molti decenni dopo» arriva lo stabilimento di Arzano: 21 silos per il crudo, 21 per il tostato, micro-tostature di prova in laboratorio prima di ogni acquisto.',
    source: 'kenon.it · News (Gambero Rosso)', sourceHref: LINKS.storia1892,
    img: '/media/f-produzione.webp', sepia: '/media/f-produzione-sepia.webp', w: 1600, h: 1068, kind: 'ufficiale', color: 1,
    caption: 'Foto ufficiale Caffè Kenon, servizio 2026.',
  },
  {
    id: 't2026', year: '2026', title: 'Origini in cialda',
    text: 'Brasile, Guatemala, Costa Rica, Colombia: quattro origini, 90% Arabica di cui il 70% dal Paese che dà il nome. E dal 15 ottobre 2026 un impianto fotovoltaico da 129,27 kWp sul tetto di Arzano.',
    source: 'kenon.it · Linea Bar / News', sourceHref: LINKS.fotovoltaico,
    img: '/media/o-brasile.webp', sepia: '/media/o-brasile-sepia.webp', w: 576, h: 720, kind: 'ufficiale', color: 1,
    caption: 'Visual ufficiale della linea Origini.',
  },
];

export type Product = { name: string; tag?: string; desc: string; format: string; img: string; w: number; h: number; line: 'bar' | 'casa' | 'cialde' | 'altro' };

export const BAR: Product[] = [
  { name: 'Karamell', tag: '100% Arabica', desc: 'Miscela 100% Arabica con 5% di Jamaica Blue Mountain, dal gusto pieno e aromatico, con eleganti note di caramello, cioccolato e frutta.', format: 'Grani · 3 Kg', img: '/media/p-karamell.webp', w: 506, h: 490, line: 'bar' },
  { name: 'SuperMax BAR', desc: 'Miscela 90% Arabica e 10% Robusta selezionate: crema densa e delicata, aroma persistente, gusto pieno e basso tenore di caffeina.', format: 'Grani · 1 Kg / 3 Kg', img: '/media/p-bar-oro.webp', w: 374, h: 591, line: 'bar' },
  { name: 'Napoletano DOK', desc: 'Miscela pregiata a prevalenza di caffè Arabica brasiliani, dal gusto delicato e armonioso, con note di cioccolato e frutta secca.', format: 'Grani · 1 Kg / 3 Kg', img: '/media/p-bar-oro.webp', w: 374, h: 591, line: 'bar' },
  { name: 'Max BAR', desc: 'Miscela dall’anima napoletana, intensa, cremosa e priva di acidità, con note di cioccolato e una tostatura scura dal gusto pieno.', format: 'Grani · 1 Kg / 3 Kg', img: '/media/p-bar-rosso.webp', w: 374, h: 595, line: 'bar' },
  { name: 'Crema BAR', desc: 'Arabica e Robusta selezionati: gusto intenso e corposo, crema ricca e persistente. Ideale per cappuccino e latte macchiato.', format: 'Grani · 1 Kg / 3 Kg', img: '/media/p-bar-rosso.webp', w: 374, h: 595, line: 'bar' },
  { name: 'Crema MOKA', desc: 'Alta percentuale di Arabica, gusto intenso con note di cioccolato fondente e frutta secca tostata.', format: 'Grani · 1 Kg / 3 Kg', img: '/media/p-bar-rosso.webp', w: 374, h: 595, line: 'bar' },
  { name: 'Italy BAR', desc: 'Miscela ricca di caffè Robusta, cremosa e intensa, con note di nocciola, cedro e cioccolato fondente.', format: 'Grani · 1 Kg / 3 Kg', img: '/media/p-bar-rosso.webp', w: 374, h: 595, line: 'bar' },
  { name: 'Baby BAR', desc: 'Le migliori selezioni di Arabica e Robusta: in tazza un caffè forte, deciso, intenso ed energico.', format: 'Grani · 1 Kg / 3 Kg', img: '/media/p-bar-rosso.webp', w: 374, h: 595, line: 'bar' },
  { name: 'Decaffeinato', desc: 'Miscela pregiata di Arabica e Robusta per non rinunciare all’aroma intenso e al gusto corposo in qualunque momento.', format: 'Grani 1 Kg · Latta 250 g · Bustine 80 pz', img: '/media/p-deka.webp', w: 530, h: 292, line: 'bar' },
  { name: 'Kremino', desc: 'Composto per crema di caffè, semplice da preparare, cremoso e senza grassi idrogenati.', format: '1 Kg', img: '/media/p-kremino.webp', w: 310, h: 453, line: 'altro' },
  { name: 'Ginseng, Orzo, Cioccolata', desc: 'Ginseng Premium e Ginseng amaro (500 g), Orzo solubile (300 g), Cioccolata calda (1 Kg).', format: 'Solubili per il bar', img: '/media/p-solubili.webp', w: 379, h: 536, line: 'altro' },
  { name: 'Crema di Nocciola', desc: 'Nocciole selezionate e tostate, per caffè speciali e per aromatizzare crema, panna, cappuccino e orzo.', format: '1 Kg', img: '/media/p-nocciola.webp', w: 296, h: 435, line: 'altro' },
  { name: 'Zucchero & dolcificante', desc: 'Zucchero bianco finissimo e di canna in bustine monodose; dolcificante senza aspartame.', format: '10 Kg · 5 Kg · 150 pz', img: '/media/p-zucchero.webp', w: 584, h: 236, line: 'altro' },
  { name: 'Kenon Art Collection 2026', desc: 'Set di tazzine da collezione e 2 latte di caffè macinato fresco da 250 g.', format: 'Accessori & regali', img: '/media/p-art-collection.webp', w: 615, h: 615, line: 'altro' },
];

export const CASA: Product[] = [
  { name: '100% Arabica', desc: 'Caffè di qualità 100% Arabica di origine brasiliana, dal gusto morbido e a basso contenuto di caffeina.', format: 'Macinato · 250 g busta / latta', img: '/media/p-arabica-casa.webp', w: 720, h: 657, line: 'casa' },
  { name: 'Special Quality', desc: 'Prevalentemente Arabica di origine brasiliana: aromatica, dal gusto morbido e a basso contenuto di caffeina.', format: 'Macinato · 250 g busta / latta', img: '/media/p-special-quality.webp', w: 720, h: 658, line: 'casa' },
  { name: 'Kenon Special Gift', desc: 'Confezione regalo con 4 latte da 250 g di caffè macinato fresco.', format: 'Confezione regalo', img: '/media/p-gift.webp', w: 573, h: 370, line: 'casa' },
];

export const CIALDE: Product[] = [
  { name: 'Origine Brasile', tag: 'Linea Bar', desc: '90% Arabica, di cui il 70% dal Brasile. Corpo pieno, note di cioccolato e frutta secca. Corposo e avvolgente.', format: '100 cialde × 7,4 g', img: '/media/o-brasile.webp', w: 576, h: 720, line: 'cialde' },
  { name: 'Origine Guatemala', tag: 'Linea Bar', desc: '90% Arabica, di cui il 70% dal Guatemala. Aroma intenso, sentori di cacao e spezie. Elegante e vellutato.', format: '100 cialde × 7,4 g', img: '/media/o-guatemala.webp', w: 576, h: 720, line: 'cialde' },
  { name: 'Origine Costa Rica', tag: 'Linea Bar', desc: '90% Arabica, di cui il 70% dalla Costa Rica. Acidità elegante, note agrumate e floreali. Fresco e raffinato.', format: '100 cialde × 7,4 g', img: '/media/o-costarica.webp', w: 576, h: 720, line: 'cialde' },
  { name: 'Origine Colombia', tag: 'Linea Bar', desc: '90% Arabica, di cui il 70% dalla Colombia. Grande equilibrio, note di caramello e frutta rossa. Armonioso e aromatico.', format: '100 cialde × 7,4 g', img: '/media/o-colombia.webp', w: 576, h: 720, line: 'cialde' },
  { name: 'Espresso in cialde', tag: 'Linea Casa', desc: 'Aroma intenso e gusto equilibrato, pratico da preparare e sempre come appena macinato.', format: '7 g · da 18 a 200 pz (anche decaffeinato)', img: '/media/p-cialde.webp', w: 555, h: 428, line: 'cialde' },
  { name: 'Espresso in capsule', tag: 'Linea Casa', desc: 'Formato single-serve dal gusto intenso e deciso, aroma avvolgente e crema ricca.', format: '50 pz · compatibili Nespresso e A Modo Mio', img: '/media/p-capsule.webp', w: 413, h: 506, line: 'cialde' },
];
