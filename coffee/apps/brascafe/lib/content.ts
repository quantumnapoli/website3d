// Contenuti verificati — ogni voce ha la fonte in docs/RESEARCH.md (sigle tra parentesi).
export const OFFICIAL = 'https://brascafe.it';
export const LAB = 'https://coffee-cinematic-lab.netlify.app';
export const url = (p = '/') => `${OFFICIAL}${p}`;

export const STAGES = [
  { id: 'pianta', label: 'Pianta' },
  { id: 'ciliegia', label: 'Ciliegia' },
  { id: 'chicco', label: 'Chicco' },
  { id: 'tostatura', label: 'Tostatura' },
  { id: 'tazzina', label: 'Tazzina' },
  { id: 'brascafe', label: 'BrasCafè' },
] as const;

/** 6 beat della sequenza CGI (storyboard del committente) — p = inizio nel progresso dello scroll */
export const BEATS = [
  { n: '01', at: 0.0, title: 'Alba sulla piantagione', note: 'Coffea — arbusto sempreverde delle fasce tropicali', body: 'Ogni caffè comincia lontano: su colline tropicali, tra filari di arbusti dalle foglie lucide.' },
  { n: '02', at: 0.2, title: 'La pianta', note: 'foglie opposte, coriacee · frutti in grappoli lungo i rami', body: 'Sui rami maturano in grappoli le drupe: prima verdi, poi rosso ciliegia.' },
  { n: '03', at: 0.31, title: 'La ciliegia', note: 'drupa · buccia, polpa zuccherina, mucillagine', body: 'Sotto la buccia rossa, una polpa dolce protegge ciò che diventerà caffè.' },
  { n: '04', at: 0.4, title: 'Il chicco', note: 'di norma due semi per frutto · avvolti nel pergamino', body: 'Due semi affiancati, ancora chiari e senza profumo: il chicco verde.' },
  { n: '05', at: 0.57, title: 'La tostatura', note: 'dal verde al bruno · l’aroma nasce dal calore', body: 'Il calore trasforma il seme: perde acqua, scurisce, sviluppa gli aromi.' },
  { n: '06', at: 0.79, title: 'La tazzina', note: '7,5 g di caffè per ogni espresso — dato BrasCafè', body: 'A Napoli, l’ultimo passo: un espresso. È qui che entra in scena BrasCafè.' },
] as const;

/** Capitolo a doppio binario: filiera generale (sinistra) vs pratiche documentate BrasCafè (destra) */
export const TRACKS = [
  {
    step: 'I',
    general: {
      title: 'Il fiore e la ciliegia',
      text: 'La pianta di caffè fiorisce con piccoli fiori bianchi; dal fiore nasce una drupa che matura dal verde al rosso. Dentro, di norma, due semi.',
      note: 'Coffea arabica · Coffea canephora (Robusta)',
      img: '/media/gen-flower.webp', w: 880, h: 1100, alt: 'Fiori bianchi di caffè su un ramo, immagine generata',
    },
    brand: {
      title: 'Scegliere all’origine',
      text: 'Il sito BrasCafè non parla di piantagioni proprie: il suo lavoro comincia dalla selezione del caffè verde nei paesi produttori, «in oltre 30 paesi».',
      src: 'Filiera del caffè', href: '/filiera-del-caffe/',
      img: '/media/mani-verde.webp', w: 1200, h: 675, alt: 'Mani che mostrano caffè verde, foto ufficiale BrasCafè',
    },
  },
  {
    step: 'II',
    general: {
      title: 'Raccolta e lavorazione',
      text: 'Raccolte le ciliegie, nei paesi produttori buccia e polpa vengono separate dal seme; il caffè viene essiccato fino a diventare caffè verde, pronto a viaggiare.',
      note: 'essiccazione al sole · su letti rialzati o aie',
      img: '/media/gen-drying.webp', w: 880, h: 1100, alt: 'Ciliegie di caffè stese a essiccare, immagine generata',
    },
    brand: {
      title: 'Import diretto, dal 1936',
      text: '«Compriamo crudo dai Paesi produttori, senza intermediari che rivendono e rietichettano.» Il verde arriva a Napoli in sacchi di juta, come ai tempi di Alfredo Resi.',
      src: 'Home · Chi siamo', href: '/chi-siamo/',
      img: '/media/sacchi-verde.webp', w: 1400, h: 1120, alt: 'Sacchi di caffè verde con il marchio Resibras, foto ufficiale',
    },
  },
  {
    step: 'III',
    general: {
      title: 'Il chicco verde',
      text: 'Liberato dal pergamino, il seme è un chicco verde: duro, chiaro, quasi senza profumo. L’aroma del caffè non c’è ancora.',
      note: 'pergamino · pellicola argentea · endosperma',
      img: '/media/gen-parchment.webp', w: 880, h: 1100, alt: 'Caffè in pergamino e chicchi verdi da un sacco di juta, immagine generata',
    },
    brand: {
      title: 'Controllo in laboratorio',
      text: 'Ogni partita di verde viene assaggiata e analizzata in laboratorio prima della tostatura. I lotti che non superano lo standard non entrano in produzione.',
      src: 'Filiera del caffè · FAQ', href: '/filiera-del-caffe/',
      img: '/media/verde-tramoggia.webp', w: 1400, h: 1120, alt: 'Caffè verde in una tramoggia Resibras, foto ufficiale',
    },
  },
  {
    step: 'IV',
    general: {
      title: 'La tostatura',
      text: 'Con il calore il chicco perde acqua, cambia colore dal verde al bruno e sviluppa centinaia di composti aromatici: qui il seme diventa caffè.',
      note: 'reazioni di Maillard · caramellizzazione',
      img: '/media/gen-roast.webp', w: 880, h: 1100, alt: 'Chicchi verdi e tostati a confronto, immagine generata',
    },
    brand: {
      title: 'A tamburo, a Napoli',
      text: 'Tostatura in proprio nello stabilimento di Napoli: cicli di circa 15 minuti, una curva dedicata a ogni miscela e origine. Poi macinatura e confezionamento in sede.',
      src: 'Filiera · Miscele', href: '/miscele-caffe-napoletano/',
      img: '/media/reparto-tostatura.webp', w: 1200, h: 675, alt: 'Reparto tostatura dello stabilimento di Via Carlo di Tocco, foto ufficiale',
    },
  },
] as const;

export const TIMELINE = [
  { y: '1936', t: 'Il porto di Napoli', d: 'Alfredo Resi aspetta i sacchi di juta dal Brasile: importa caffè verde e rifornisce le prime torrefazioni italiane.' },
  { y: '1946', t: 'Brazil Company', d: 'L’attività diventa impresa e prende il nome dalla rotta brasiliana da cui tutto era partito.' },
  { y: '1978', t: 'Resi Bras', d: 'La seconda generazione fonda Resi Bras: il controllo si allarga dal chicco alla lavorazione.' },
  { y: 'Anni ’80', t: 'Nasce BrasCafè', d: 'La famiglia comincia a tostare in proprio, nello stabilimento di Napoli.' },
  { y: 'Oggi', t: 'Quarta generazione', d: 'Alla guida c’è Paolo Resi. Il caffè arriva in Italia, Europa e Stati Uniti, tostato nello stesso stabilimento.' },
] as const;

export const ORIGINS = [
  { name: 'Brasile', detail: 'La rotta da cui parte tutto nel 1936: corpo e dolcezza pieni.' },
  { name: 'Centro e Sud America', detail: 'Colombia, Honduras, Guatemala: acidità pulita, profilo equilibrato.' },
  { name: 'Africa', detail: 'Uganda è tra le origini principali indicate dal brand.' },
  { name: 'India', detail: 'Corpo e cremosità, la spinta che tiene lungo l’espresso napoletano.' },
] as const;

export const NUMBERS = [
  { v: 800, unit: 'kg', label: 'di caffè tostati ogni ora (capacità)' },
  { v: 15, unit: 'min', label: 'per ogni ciclo di tostatura' },
  { v: 10200, unit: 'cialde', label: 'confezionate ogni ora' },
  { v: 7.5, unit: 'g', label: 'di caffè per ogni espresso' },
] as const;

export const PHASES = [
  { t: 'Selezione del verde', d: 'Lotto per lotto, il crudo importato da Sud America, Africa e India. Quello che non convince non entra.', img: '/media/magazzino-verde.webp', w: 1400, h: 1120, alt: 'Magazzino del caffè verde, foto ufficiale' },
  { t: 'Controllo prima di tostare', d: 'Ogni partita è verificata e tracciata all’ingresso: origine, contenuto, lotto.', img: '/media/controllo-tostatura.webp', w: 1200, h: 675, alt: 'Controllo della tostatura nell’impianto, foto ufficiale' },
  { t: 'Tostatura in proprio', d: 'Nel proprio impianto, senza terzi. Il profilo di ogni miscela nasce e si ripete qui.', img: '/media/stabilimento.webp', w: 1400, h: 1120, alt: 'Tostatrice nello stabilimento BrasCafè, foto ufficiale' },
  { t: 'Confezionamento interno', d: 'Grani, cialde ESE e capsule compatibili escono confezionati dallo stesso stabilimento.', img: '/media/confezionamento.webp', w: 1080, h: 1350, alt: 'Linea di confezionamento, foto ufficiale' },
] as const;

export const CERTS = [
  { t: 'ISO 9001', d: 'Qualità di processo verificata da ente terzo, dal 2009.' },
  { t: 'BRC Food', d: 'Sicurezza alimentare, dal 2016 (grado AA secondo la pagina Filiera).' },
  { t: 'FDA', d: 'Stabilimento registrato: abilita l’export negli Stati Uniti.' },
  { t: 'Biologico CCPB', d: 'Referenze bio certificate. Non tutta la gamma è biologica.' },
] as const;

export type Product = {
  id: string; cat: 'grani' | 'cialde' | 'capsule' | 'accessori';
  name: string; kind: string; format: string; notes: string; blend?: string;
  price: string; out?: boolean; href: string; img: string; w: number; h: number; tone: string; cut: boolean;
};

export const PRODUCTS: Product[] = [
  { id: 'full-arabica', cat: 'grani', name: 'Full Arabica Bar', kind: 'Caffè in grani', format: '1 kg', blend: '100% Arabica', notes: 'Tostatura scura, profilo burroso e fresco: espresso rotondo e pulito, finale dolce.', price: '22,00 €', href: '/prodotto/caffe-in-grani-100-arabica/', img: '/media/pack/full-arabica.webp', w: 376, h: 753, tone: '#E9D3D2', cut: true },
  { id: 'crema-bar', cat: 'grani', name: 'Crema Bar', kind: 'Caffè in grani per cappuccino', format: '1 kg', blend: '80% Arabica · 20% Robusta', notes: 'Crema densa e persistente, note floreali e fruttate; regge bene nel latte.', price: '21,00 €', href: '/prodotto/caffe-in-grani-per-cappuccino/', img: '/media/pack/crema-bar.webp', w: 376, h: 752, tone: '#D6DEE4', cut: true },
  { id: 'espresso-bar', cat: 'grani', name: 'Espresso Bar', kind: 'Caffè in grani per espresso', format: '1 kg', blend: '50% Arabica · 50% Robusta', notes: 'Corposo e avvolgente, note di vaniglia e frutta secca, crema compatta.', price: '19,00 €', href: '/prodotto/caffe-in-grani-per-espresso/', img: '/media/pack/espresso-bar.webp', w: 375, h: 752, tone: '#D7E1D2', cut: true },
  { id: 'moka-bar', cat: 'grani', name: 'Moka Bar', kind: 'Caffè in grani per moka', format: '1 kg', blend: '30% Arabica · 70% Robusta', notes: 'Speziato e morbido: tazza rotonda e aromatica con finale dolce.', price: '18,00 €', href: '/prodotto/caffe-in-grani-per-moka/', img: '/media/pack/moka-bar.webp', w: 376, h: 752, tone: '#DEDCD8', cut: true },
  { id: 'forte', cat: 'grani', name: 'Forte', kind: 'Caffè in grani', format: '1 kg', blend: '100% Robusta', notes: 'Deciso e corposo con richiami speziati, crema abbondante e lunga persistenza.', price: '15,00 €', href: '/prodotto/caffe-in-grani-100-robusta/', img: '/media/pack/forte.webp', w: 351, h: 676, tone: '#E5CFCB', cut: true },
  { id: 'classico', cat: 'grani', name: 'Classico', kind: 'Caffè in grani', format: '1 kg', blend: 'Arabica e Robusta', notes: 'Speziato e corposo: crema densa e il ricordo del caffè del bar.', price: '15,00 €', out: true, href: '/prodotto/caffe-in-grani-classico/', img: '/media/pack/classico.webp', w: 350, h: 676, tone: '#DAD6D3', cut: true },
  { id: 'fantasia', cat: 'cialde', name: 'Fantasia', kind: 'Cialde ESE 44 mm', format: '50 pz · 14,00 € — 150 pz · 26,00 €', blend: 'Arabica e Robusta', notes: 'Note fruttate e di arachidi tostate, corpo equilibrato. In carta filtro.', price: 'da 14,00 €', href: '/prodotto/cialde-ese-fruttato-50-pezzi/', img: '/media/pack/fantasia.webp', w: 648, h: 593, tone: '#EBDBBE', cut: true },
  { id: 'talento', cat: 'cialde', name: 'Talento', kind: 'Cialde ESE 44 mm', format: '50 pz · 8,00 € — 150 pz · 25,00 €', blend: '100% Robusta', notes: 'Profilo speziato e corposo, crema abbondante. In carta filtro.', price: 'da 8,00 €', href: '/prodotto/cialde-ese-100-robusta-50-pezzi/', img: '/media/pack/talento.webp', w: 647, h: 593, tone: '#D6E2D7', cut: true },
  { id: 'equilibrio', cat: 'capsule', name: 'Equilibrio', kind: 'Capsule compatibili Nespresso®*', format: '50 capsule', blend: 'Arabica e Robusta', notes: 'Note speziate e morbide, corpo e dolcezza in armonia.', price: '13,00 €', href: '/prodotto/capsule-compatibili-nespresso/', img: '/media/pack/equilibrio.webp', w: 565, h: 484, tone: '#DDCFC6', cut: true },
  { id: 'espresso-point', cat: 'capsule', name: 'Espresso Point', kind: 'Capsule compatibili Lavazza Espresso Point®*', format: '100 capsule', blend: 'Arabica e Robusta', notes: 'Espresso corposo e cremoso, sempre uguale: la scorta per l’ufficio.', price: '25,00 €', href: '/prodotto/capsule-compatibili-lavazza-espresso/', img: '/media/pack/espresso-point.webp', w: 619, h: 398, tone: '#D3E2EC', cut: true },
  { id: 'tazzine', cat: 'accessori', name: 'Set 6 tazzine', kind: 'Accessori', format: '6 tazzine per espresso', notes: 'La forma raccoglie l’aroma e mantiene la temperatura.', price: '15,00 €', href: '/prodotto/set-6-tazzine-da-caffe/', img: '/media/pack/tazzine.webp', w: 608, h: 700, tone: '#FFFFFF', cut: false },
  { id: 'tazzone', cat: 'accessori', name: 'Tazzone porta zucchero', kind: 'Accessori', format: 'da tavola', notes: 'Tiene lo zucchero a portata di mano durante la pausa caffè.', price: '19,00 €', href: '/prodotto/tazzone-porta-zucchero/', img: '/media/pack/tazzone.webp', w: 390, h: 320, tone: '#FFFFFF', cut: false },
];

/** scala Arabica → Robusta delle miscele bar (composizione da «Miscele caffè napoletano» + scheda Forte) */
export const SCALE = [
  { id: 'full-arabica', name: 'Full Arabica Bar', arabica: 100 },
  { id: 'crema-bar', name: 'Crema Bar', arabica: 80 },
  { id: 'espresso-bar', name: 'Espresso Bar', arabica: 50 },
  { id: 'moka-bar', name: 'Moka Bar', arabica: 30 },
  { id: 'forte', name: 'Forte', arabica: 0 },
] as const;

export const CONTACT = {
  address: 'Via Carlo di Tocco 27, 80142 Napoli (NA)',
  maps: 'https://www.google.com/maps/place/Resibras+SRL/@40.851191,14.2865764,16z',
  phone: '+39 081 734 9555',
  tel: 'tel:+390817349555',
  email: 'info@brascafe.it',
  hours: 'Lunedì–venerdì, 9:00–18:00',
};

