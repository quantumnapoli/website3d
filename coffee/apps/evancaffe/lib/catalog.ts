// Catalogo autentico: dati letti dallo shop ufficiale www.evancaffe.it il 29/11/2026
// (nome, codice, formato, composizione, prezzo). Fonte di ogni scheda: campo `url`.
// I marchi Nespresso®, Lavazza®, A Modo Mio®, Espresso Point®, Nescafé® Dolce Gusto® appartengono
// ai rispettivi titolari: sono citati solo per indicare la compatibilità, come fa il sito ufficiale.

export type Formato = 'miscele' | 'cialde' | 'capsule' | 'solubili' | 'regalo';
export type Sistema = 'grani' | 'moka' | 'espresso' | 'ese' | 'd38' | 'nespresso' | 'amodomio' | 'point' | 'dolcegusto' | 'acqua';

export type Variante = { label: string; prezzo: string; url: string; cod?: string };
export type Scheda = {
  id: string;
  nome: string;
  formato: Formato;
  sistemi: Sistema[];
  img: string;
  imgW: number;
  imgH: number;
  composizione?: string;
  nota: string;
  varianti: Variante[];
  flag?: string;
};

const S = 'https://www.evancaffe.it';

export const FORMATI: { id: Formato | 'tutti'; label: string; code: string }[] = [
  { id: 'tutti', label: 'Tutti', code: 'ALL' },
  { id: 'miscele', label: 'Grani e macinato', code: 'F-01' },
  { id: 'cialde', label: 'Cialde carta filtro', code: 'F-02' },
  { id: 'capsule', label: 'Capsule compatibili', code: 'F-03' },
  { id: 'solubili', label: 'Solubili', code: 'F-04' },
  { id: 'regalo', label: 'Regalo', code: 'F-05' },
];

export const SISTEMI: { id: Sistema | 'tutti'; label: string }[] = [
  { id: 'tutti', label: 'Ogni sistema' },
  { id: 'grani', label: 'Grani' },
  { id: 'moka', label: 'Moka' },
  { id: 'espresso', label: 'Macchina espresso' },
  { id: 'ese', label: 'Cialda E.S.E.' },
  { id: 'd38', label: 'Cialda Ø 38' },
  { id: 'nespresso', label: 'Nespresso®*' },
  { id: 'amodomio', label: 'Lavazza A Modo Mio®*' },
  { id: 'point', label: 'Lavazza Espresso Point®*' },
  { id: 'dolcegusto', label: 'Nescafé Dolce Gusto®*' },
  { id: 'acqua', label: 'In acqua o latte' },
];

const MAC: Sistema[] = ['grani', 'moka', 'espresso'];

export const CATALOGO: Scheda[] = [
  // ——— F-01 MISCELE: busta 250 g / 1000 g, in grani o macinata (Moka · Macchina Espresso)
  { id: 'strong', nome: 'Miscela Strong', formato: 'miscele', sistemi: MAC, img: '/prod/p1.webp', imgW: 223, imgH: 560,
    composizione: '30% arabica · 70% robusta',
    nota: 'Classica miscela ispirata all’Espresso Italiano. Per chi ama i sapori corposi, pieni e dolci, senza acidità. Un caffè forte, da mattina.',
    varianti: [ { label: 'Busta 250 g', prezzo: '4,50', url: `${S}/dp/1/miscela-strong---busta-250g`, cod: '193' }, { label: 'Busta 1000 g', prezzo: '18,00', url: `${S}/dp/3/miscela-strong---busta-1000-g`, cod: '086' } ] },
  { id: 'espresso', nome: 'Miscela Espresso', formato: 'miscele', sistemi: MAC, img: '/prod/p4.webp', imgW: 223, imgH: 560,
    composizione: '50% arabica · 50% robusta',
    nota: 'Massima resa con la macchina espresso di casa.',
    varianti: [ { label: 'Busta 250 g', prezzo: '4,50', url: `${S}/dp/4/miscela-espresso---busta-250g`, cod: '156' }, { label: 'Busta 1000 g', prezzo: '18,00', url: `${S}/dp/20/miscela-espresso-busta-1000-g`, cod: '363' } ] },
  { id: 'negar', nome: 'Miscela E Cafè Nègar', formato: 'miscele', sistemi: MAC, img: '/prod/p36.webp', imgW: 223, imgH: 560,
    composizione: 'vecchie qualità di arabica e robuste africane pregiate',
    nota: 'Nasce dalla ricerca delle origini di caffè verde usate nei primi anni del dopoguerra, quando per avere un caffè puro, non tagliato con cicoria o surrogati, si chiedeva espressamente “e cafè negar”.',
    varianti: [ { label: 'Busta 250 g', prezzo: '6,50', url: `${S}/dp/36/miscela-cafe--negar---busta-250-g`, cod: '584' }, { label: 'Busta 1000 g', prezzo: '26,00', url: `${S}/dp/45/miscela-cafe--negar---busta-1000-g`, cod: '443' } ] },
  { id: 'dek', nome: 'Miscela Dek', formato: 'miscele', sistemi: MAC, img: '/prod/p37.webp', imgW: 223, imgH: 560,
    composizione: '50% arabica · 50% robusta, decaffeinata',
    nota: 'Decaffeinata a vapore acqueo e con sostanze naturali, per mantenere inalterati sapori e aromi.',
    varianti: [ { label: 'Busta 250 g', prezzo: '7,00', url: `${S}/dp/37/miscela-dek---busta-da-250-g`, cod: '160' }, { label: 'Busta 1000 g (4 × 250 g)', prezzo: '28,00', url: `${S}/dp/41/miscela-dek---busta-1000-g`, cod: '017' } ] },
  { id: 'arabica', nome: 'Miscela Arabica', formato: 'miscele', sistemi: MAC, img: '/prod/p38.webp', imgW: 223, imgH: 560,
    composizione: '100% arabiche asiatiche e centroamericane',
    nota: 'Gusto forte, dolce e lievemente acido, con un basso tenore di caffeina: si può gustare anche la sera. Massima resa con la moka.',
    varianti: [ { label: 'Busta 250 g', prezzo: '7,50', url: `${S}/dp/38/miscela-arabica---busta-250-g`, cod: '159' }, { label: 'Busta 1000 g (4 × 250 g)', prezzo: '30,00', url: `${S}/dp/44/miscela-arabica---busta-1000-g`, cod: '024' } ] },
  { id: 'cicoria-moka', nome: 'Bevanda di Cicoria', formato: 'miscele', sistemi: ['moka'], img: '/prod/p55.webp', imgW: 266, imgH: 560,
    composizione: 'radice di cicoria essiccata, tostata e macinata',
    nota: 'Senza caffeina, glutine e lattosio; da agricoltura biologica secondo la scheda ufficiale. Pura o miscelata con caffè, in moka o per bollitura.',
    varianti: [ { label: 'Sacchetto 250 g · macinatura moka', prezzo: '8,00', url: `${S}/dp/55/bevanda-di-cicoria---sacchetto-g250`, cod: '589' } ] },

  // ——— F-02 CIALDE in carta filtro compostabile
  { id: 'c-oro', nome: 'Cialda Oro', formato: 'cialde', sistemi: ['ese'], img: '/prod/p13.webp', imgW: 258, imgH: 240,
    composizione: '50% arabica · 50% robusta',
    nota: 'Classica miscela ispirata all’Espresso Italiano: corposa, piena e dolce, poca acidità. Un caffè forte, non amaro.',
    varianti: [ { label: 'Cartone 150 cialde E.S.E.', prezzo: '30,00', url: `${S}/dp/13/cialda-oro---1-cartone-da-150-cialde`, cod: '023' } ] },
  { id: 'c-oro38', nome: 'Cialda Oro Ø 38', formato: 'cialde', sistemi: ['d38'], img: '/prod/p51.webp', imgW: 389, imgH: 361,
    composizione: '50% arabica · 50% robusta',
    nota: 'La stessa miscela Oro nel formato cialda diametro 38.',
    varianti: [ { label: 'Cartone 150 cialde Ø 38', prezzo: '28,00', url: `${S}/dp/51/cialda-oro-diam38---1-cartone-da-150-cialde`, cod: '545' } ] },
  { id: 'c-espresso', nome: 'Cialda Espresso Italiano', formato: 'cialde', sistemi: ['ese'], img: '/prod/p47.webp', imgW: 395, imgH: 366,
    composizione: '100% robusta africana',
    nota: 'Particolarmente cremosa, per chi ama i sapori dei caffè robusta.',
    varianti: [ { label: 'Cartone 150 cialde E.S.E.', prezzo: '17,00', url: `${S}/dp/47/cialda-espresso-italiano---1-cartone-da-150-cialde`, cod: '213' } ], flag: 'Promo sul sito' },
  { id: 'c-negar', nome: 'Cialda E Cafè Nègar', formato: 'cialde', sistemi: ['ese'], img: '/prod/p48.webp', imgW: 384, imgH: 358,
    composizione: 'vecchie qualità di arabica e robuste africane pregiate',
    nota: 'I sapori antichi della tradizione, con miscele rivedute e corrette per essere apprezzate anche oggi.',
    varianti: [ { label: 'Cartone 150 cialde E.S.E.', prezzo: '32,00', url: `${S}/dp/48/cialda-cafe--negar---1-cartone-da-150-cialde`, cod: '449' } ] },
  { id: 'c-arabica', nome: 'Cialda 100% Arabica', formato: 'cialde', sistemi: ['ese'], img: '/prod/p50.webp', imgW: 394, imgH: 379,
    composizione: '100% arabiche centroamericane',
    nota: 'Sapore molto corposo, gusto dolce, media acidità.',
    varianti: [ { label: 'Cartone 150 cialde E.S.E.', prezzo: '34,00', url: `${S}/dp/50/cialda-100--arabica---1-cartone-da-150-cialde`, cod: '201' } ] },
  { id: 'c-dek', nome: 'Cialda Dek', formato: 'cialde', sistemi: ['ese'], img: '/prod/p52.webp', imgW: 396, imgH: 374,
    composizione: '50% arabica · 50% robusta, decaffeinata',
    nota: 'Retrogusto dolce. Decaffeinizzata a vapore con sostanze naturali prodotte dalla frutta in maturazione.',
    varianti: [ { label: 'Cartone 150 cialde E.S.E.', prezzo: '34,00', url: `${S}/dp/52/cialda-dek---1-cartone-da-150-cialde`, cod: '008' } ] },
  { id: 'c-orzo', nome: 'Cialda Orzo', formato: 'cialde', sistemi: ['ese', 'd38'], img: '/prod/p57.webp', imgW: 520, imgH: 501,
    composizione: 'orzo mondo · senza caffeina',
    nota: 'Una delle cialde che rendono Evan Caffè tra le poche torrefazioni in Italia a confezionare orzo e cicoria in cialda.',
    varianti: [ { label: 'Cartone 75 cialde E.S.E. / Ø 38', prezzo: '18,00', url: `${S}/dp/57/cialda-orzo---1-cartone-contiene-75-cialde`, cod: '392' } ] },
  { id: 'c-cicoria', nome: 'Cialda Cicoria', formato: 'cialde', sistemi: ['ese', 'd38'], img: '/prod/p56.webp', imgW: 520, imgH: 507,
    composizione: 'estratto di radice di cicoria tostata e macinata',
    nota: 'Valido sostituto del caffè, adatto a tutti. Senza caffeina, glutine e lattosio secondo la scheda ufficiale.',
    varianti: [ { label: 'Cartone 75 cialde E.S.E. / Ø 38', prezzo: '25,00', url: `${S}/dp/56/cialda-cicoria---1-cartone-da-75-cialde`, cod: '461' } ] },
  { id: 'c-campionatura', nome: 'Campionatura misto cialde', formato: 'cialde', sistemi: ['ese'], img: '/prod/p59.webp', imgW: 520, imgH: 390,
    nota: '35 cialde per decidere: 5 Oro, 5 Cafè Nègar, 5 Espresso Italiano, 5 Arabica 100%, 5 Decaffeinato, 5 Cicoria, 5 Orzo.',
    varianti: [ { label: 'Cartone 35 cialde', prezzo: '16,00', url: `${S}/dp/59/campionatura-misto-cialde-caffe-`, cod: 'CAMPIONATURA' } ] },

  // ——— F-03 CAPSULE COMPATIBILI
  { id: 'k-nespresso', nome: 'Capsule compatibili Nespresso®*', formato: 'capsule', sistemi: ['nespresso'], img: '/prod/p26.webp', imgW: 384, imgH: 462,
    composizione: '50% arabica · 50% robusta',
    nota: 'Corpo pieno e dolce, poca acidità. Un caffè forte, non amaro.',
    varianti: [ { label: 'Cartone 100 capsule', prezzo: '25,00', url: `${S}/dp/26/capsule-compatibili-nespresso---1-cartone-da-100-capsule`, cod: '411' } ] },
  { id: 'k-negar', nome: 'Capsule Cafè Nègar', formato: 'capsule', sistemi: ['nespresso', 'point'], img: '/prod/p87.webp', imgW: 486, imgH: 560,
    composizione: '70% arabica · 30% robusta',
    nota: 'Miscela molto ricca di vecchie qualità di arabica e di robuste africane pregiate. In vendita nelle categorie Nespresso®* e Lavazza Espresso Point®* dello shop.',
    varianti: [ { label: 'Cartone 100 capsule (cat. Nespresso®*)', prezzo: '27,00', url: `${S}/dp/87/capsule-compatibili-cafe-negar`, cod: 'NEGAR NESP' }, { label: 'Cartone 100 capsule (cat. Espresso Point®*)', prezzo: '27,00', url: `${S}/dp/6/capsule-compatibili-lavazza-cafe-negar---1-cartone-da-100-capsule`, cod: '560' } ] },
  { id: 'k-point-oro', nome: 'Capsule compatibili Lavazza Espresso Point®* Oro', formato: 'capsule', sistemi: ['point'], img: '/prod/p5.webp', imgW: 143, imgH: 150,
    composizione: '50% arabica · 50% robusta',
    nota: 'Corpo pieno e dolce, poca acidità. Un caffè forte, non amaro.',
    varianti: [ { label: 'Cartone 100 capsule', prezzo: '25,00', url: `${S}/dp/5/capsula-compatibili-lavazza-oro---1-cartone-da-100-capsule`, cod: '271' } ] },
  { id: 'k-amm-oro', nome: 'Capsule compatibili Lavazza A Modo Mio®* Oro', formato: 'capsule', sistemi: ['amodomio'], img: '/prod/p11.webp', imgW: 387, imgH: 449,
    composizione: '50% arabica · 50% robusta',
    nota: 'Corpo pieno e dolce, poca acidità. Un caffè forte, non amaro.',
    varianti: [ { label: 'Cartone 100 capsule', prezzo: '26,00', url: `${S}/dp/11/capsule-compatibili-lavazza-a-modo-mio-oro---1-cartone-da-100-capsule`, cod: '473' } ] },
  { id: 'k-dg', nome: 'Capsule compatibili Nescafé Dolce Gusto®*', formato: 'capsule', sistemi: ['dolcegusto'], img: '/prod/p34.webp', imgW: 398, imgH: 560,
    composizione: '50% arabica · 50% robusta',
    nota: 'Sapori corposi, pieni e dolci, poca acidità. Un caffè forte, non amaro.',
    varianti: [ { label: 'Sacchetto 16 capsule', prezzo: '4,79', url: `${S}/dp/34/capsule-compatibili-nescafe-dolce-gusto---1-sacchetto-da-16-capsule`, cod: '554' }, { label: 'Cartone 96 capsule (6 × 16)', prezzo: '28,00', url: `${S}/dp/35/capsule-compatibili-nescafe-dolce-gusto---1-cartone-da-96-capsule`, cod: '588' } ] },
  { id: 'k-orzo', nome: 'Capsule compatibili Orzo', formato: 'capsule', sistemi: ['nespresso', 'point', 'amodomio'], img: '/prod/p28.webp', imgW: 520, imgH: 390,
    nota: 'Orzo in capsula per tre sistemi. A Modo Mio®*: acquisto solo su richiesta.',
    varianti: [ { label: 'Nespresso®* · 50 capsule', prezzo: '12,00', url: `${S}/dp/28/capsule-compatibili-nespresso-orzo--1-cartone-50-capsule`, cod: '286' }, { label: 'Espresso Point®* · 50 capsule', prezzo: '12,00', url: `${S}/dp/7/capsule-compatibili-lavazza-orzo---1-cartone-da-50-capsule`, cod: '493' }, { label: 'A Modo Mio®* · 50 capsule', prezzo: '12,00', url: `${S}/dp/32/capsule-compatibili-lavazza-a-modo-mio-orzo---1-cartone-da-50-capsule`, cod: '493' } ] },
  { id: 'k-ginseng', nome: 'Capsule compatibili Ginseng', formato: 'capsule', sistemi: ['nespresso', 'point', 'amodomio'], img: '/prod/p29.webp', imgW: 520, imgH: 390,
    nota: 'Ginseng in capsula per tre sistemi. A Modo Mio®*: acquisto solo su richiesta.',
    varianti: [ { label: 'Nespresso®* · 50 capsule', prezzo: '13,00', url: `${S}/dp/29/capsule-compatibili-nespresso-ginseng---1-cartone-da-50-capsule`, cod: '468' }, { label: 'Espresso Point®* · 50 capsule', prezzo: '13,00', url: `${S}/dp/24/capsule-compatibili-lavazza-ginseng---1-cartone-50-capsule`, cod: '287' }, { label: 'A Modo Mio®* · 50 capsule', prezzo: '13,00', url: `${S}/dp/33/capsule-compatibili-ginseng-lavazza-a-modo-mio--1-cartone-da-50-capsule`, cod: '581' } ] },

  // ——— F-04 SOLUBILI (solo su ordinazione)
  { id: 's-ginseng', nome: 'Caffè al Ginseng solubile', formato: 'solubili', sistemi: ['acqua'], img: '/prod/p23.webp', imgW: 368, imgH: 390,
    nota: 'Monodose solubile già zuccherato: in acqua o latte caldo. Solo su ordinazione.',
    varianti: [ { label: 'Confezione 20 buste', prezzo: '12,50', url: `${S}/dp/23/caffe--al-ginseng---buste-20-pz`, cod: '267' } ] },
  { id: 's-cioccolata', nome: 'Cioccolata solubile', formato: 'solubili', sistemi: ['acqua'], img: '/prod/p15.webp', imgW: 300, imgH: 63,
    nota: 'Preparato monodose già zuccherato, con acqua calda o latte. Solo su ordinazione.',
    varianti: [ { label: 'Cartone 50 buste', prezzo: '12,50', url: `${S}/dp/15/liofilizzati-cioccolata---1-cartone-50-buste`, cod: '223' } ] },
  { id: 's-cappuccino', nome: 'Cappuccino solubile', formato: 'solubili', sistemi: ['acqua'], img: '/prod/p14.webp', imgW: 300, imgH: 65,
    nota: 'Preparato monodose già zuccherato, con acqua o latte. Solo su ordinazione.',
    varianti: [ { label: 'Cartone 50 buste', prezzo: '12,50', url: `${S}/dp/14/liofilizzati-cappuccino---1-cartone-da-50-buste`, cod: 'cap1' } ] },

  // ——— F-05 REGALO
  { id: 'r-kit', nome: 'Kit regalo cialde caffè', formato: 'regalo', sistemi: ['ese'], img: '/prod/p60.webp', imgW: 420, imgH: 560,
    nota: '15 cialde delle miscele migliori: 3 Oro, 3 Nègar, 3 Espresso, 3 Arabica, 3 Deca. Composizione modificabile scrivendo a info@evancaffe.it.',
    varianti: [ { label: 'Kit 15 cialde', prezzo: '10,00', url: `${S}/dp/60/kit-regalo-cialde-caffe-`, cod: '600' } ] },
  { id: 'r-cicoria', nome: 'Scatola regalo Cicoria', formato: 'regalo', sistemi: ['ese', 'd38'], img: '/prod/p62.webp', imgW: 464, imgH: 560,
    nota: 'Scatola color avana, robusta ed elegante, con 25 cialde di Cicoria.',
    varianti: [ { label: 'Scatola 25 cialde', prezzo: '8,50', url: `${S}/dp/62/scatola-regalo-cicoria`, cod: '602' } ] },
  { id: 'r-tazze', nome: 'Kit tazze da tè o cappuccino', formato: 'regalo', sistemi: [], img: '/prod/p63.webp', imgW: 420, imgH: 560,
    nota: '6 tazze in ceramica con piattini, bianche con scritta “Caffè Evan” oro.',
    varianti: [ { label: 'Kit 6 tazze', prezzo: '20,00', url: `${S}/dp/63/kit-tazze-da-the-o-cappuccino-x-6`, cod: '603' } ] },
];
