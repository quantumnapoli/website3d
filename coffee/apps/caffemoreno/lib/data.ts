// Contenuti verificati — ogni voce ha la fonte in docs/RESEARCH.md
export const OFFICIAL = 'https://caffemoreno.it/';
export const SHOP = 'https://caffemorenoshop.it/';
export const LAB = 'https://coffee-cinematic-lab.netlify.app';
export const CATALOG_PDF = 'https://caffemoreno.it/wp-content/uploads/2025/10/Catalogo-Caffe-Moreno.pdf';

export type Line = 'bar' | 'premium' | 'casa' | 'monodose' | 'vending';
export const LINES: { id: Line; label: string; url: string; channel: string }[] = [
  { id: 'bar', label: 'Linea Bar', url: 'https://caffemoreno.it/linea-bar/', channel: 'Ho.Re.Ca.' },
  { id: 'premium', label: 'Linea Premium', url: 'https://caffemoreno.it/electus-premium-quality-coffee/', channel: 'Ho.Re.Ca.' },
  { id: 'casa', label: 'Linea Casa', url: 'https://caffemoreno.it/linea-casa/', channel: 'Casa · Moka' },
  { id: 'monodose', label: 'Monoporzionato', url: 'https://caffemoreno.it/linea-monoporzionato/', channel: 'Casa · Ufficio' },
  { id: 'vending', label: 'Linea Vending', url: 'https://caffemoreno.it/linea-vending/', channel: 'Distribuzione automatica' },
];

export type Product = {
  id: string;
  name: string;
  line: Line;
  format: string;
  desc: string;
  img: string;
  w: number;
  h: number;
  /** pagina prodotto sullo shop ufficiale, se in vendita online */
  shop?: string;
  tone: 'red' | 'navy' | 'crema' | 'green' | 'sand';
};

const S = 'https://caffemorenoshop.it/products/';

export const PRODUCTS: Product[] = [
  { id: 'top-espresso', name: 'Top Espresso', line: 'bar', format: 'Latta in banda stagnata · 3 kg', desc: 'Miscela prevalentemente Arabica. Sapore aromatico e persistente; una piccola percentuale di Robusta la rende anche molto corposa.', img: 'top-espresso', w: 529, h: 760, tone: 'red' },
  { id: 'top-espresso-extra', name: 'Top Espresso Extra', line: 'bar', format: 'Latta in banda stagnata · 3 kg', desc: 'Miscela pregiata, principalmente Arabica. Tostata scura, gusto delicato e fruttato, ottima cremosità.', img: 'top-espresso-extra', w: 529, h: 760, tone: 'red' },
  { id: 'gran-miscela-bar', name: 'Gran Miscela Bar', line: 'bar', format: 'Grani · busta con valvola 1 kg', desc: 'Alta percentuale di Arabica. Aroma compatto e vellutato, piacevole morbidezza al palato.', img: 'gran-miscela-bar', w: 299, h: 760, tone: 'navy' },
  { id: 'super-bar', name: 'Super Bar', line: 'bar', format: 'Grani · busta con valvola 1 kg', desc: 'Buona percentuale di Arabica. Molto corposa, aroma deciso.', img: 'super-bar', w: 299, h: 760, tone: 'navy' },
  { id: 'extra-bar', name: 'Extra Bar', line: 'bar', format: 'Grani · busta con valvola 1 kg', desc: 'Equilibrio di Arabica e Robusta. Gusto deciso e forte cremosità.', img: 'extra-bar', w: 299, h: 760, tone: 'navy' },
  { id: 'espresso-bar', name: 'Espresso Bar', line: 'bar', format: 'Grani · busta con valvola 1 kg', desc: 'Prevalentemente Robusta. Per un caffè dal gusto forte, intenso e corposo.', img: 'espresso-bar', w: 299, h: 760, tone: 'navy' },
  { id: 'decaffeinato-bar', name: 'Decaffeinato Bar', line: 'bar', format: 'Grani · 1 kg', desc: 'Miscela decaffeinata: la giusta combinazione di dolcezza e aroma, intensa e corposa come quella tradizionale.', img: 'decaffeinato-bar', w: 299, h: 760, tone: 'navy' },
  { id: 'electus', name: 'Electus', line: 'premium', format: 'Grani · 100% Arabica · 1 kg', desc: '“Electus”, dal latino “scelto”. Selezione dei migliori chicchi Arabica: corpo morbido, acidità bilanciata, delicate note di frutta e cacao.', img: 'electus', w: 296, h: 749, tone: 'green' },
  { id: 'aroma-di-napoli', name: 'Aroma di Napoli', line: 'casa', format: 'Macinato fresco · lattina 250 g', desc: 'Aroma intenso e perfetta corposità, nel rispetto della tradizione della moka. Confezionata in atmosfera protettiva.', img: 'aroma-di-napoli', w: 352, h: 585, shop: S + '500g-caffe-moreno-macinato-miscela-top-espresso', tone: 'navy' },
  { id: 'gran-miscela-casa', name: 'Gran Miscela', line: 'casa', format: 'Macinato fresco · sottovuoto 250 g', desc: 'Corposità equilibrata e gusto aromatico. Ottima resa con la moka.', img: 'gran-miscela-casa', w: 310, h: 600, shop: S + '500g-caffe-moreno-macinato-gran-miscela', tone: 'navy' },
  { id: 'miscela-classica-casa', name: 'Miscela Classica', line: 'casa', format: 'Macinato fresco · sottovuoto 250 g', desc: 'Cremosità piena e gusto intenso: un espresso domestico corposo.', img: 'miscela-classica-casa', w: 311, h: 600, shop: S + '500g-caffe-moreno-macinato-miscela-classica', tone: 'crema' },
  { id: 'cialde-ese', name: 'Cialde E.S.E. 44 mm', line: 'monodose', format: 'Carta filtro compostabile · 50 / 150 pz', desc: 'Cialde monodose da 7 g in atmosfera protettiva, certificate compostabili dall’ente CIC. Miscele Aroma Top, Blu, Espresso, Dek.', img: 'cialde-ese', w: 620, h: 399, shop: S + '150-cialde-caffe-moreno-ese-44-mm-miscela-top-espresso', tone: 'navy' },
  { id: 'cialde-retail', name: 'Aroma Top · 30 cialde', line: 'monodose', format: 'Linea Retail · confezione da 30', desc: 'Linea Retail: cialde in carta filtro compostabile in confezioni da 30, nelle miscele Aroma Top, Aroma Blu, Aroma Espresso e Aroma Dek.', img: 'cialde-retail', w: 578, h: 464, tone: 'red' },
  { id: 'capsule-nespresso', name: 'Capsule compatibili Nespresso®*', line: 'monodose', format: 'Confezioni da 50 o 100 pz', desc: 'Miscela Top Espresso: arabica e robusta per un aroma e una dolcezza inconfondibili. Disponibili anche in alluminio da 10.', img: 'capsule-nespresso', w: 620, h: 461, shop: S + '50-capsule-caffe-moreno-nex-miscela-top-espresso', tone: 'red' },
  { id: 'capsule-amodomio', name: 'Capsule compatibili A Modo Mio®*', line: 'monodose', format: 'Confezioni da 50 o 100 pz', desc: 'Le miscele napoletane Moreno nel formato dei sistemi A Modo Mio®*: Top Espresso, Blue Arome, Aroma Espresso Bar.', img: 'capsule-amodomio', w: 620, h: 425, shop: S + '50-capsule-caffe-moreno-mio-miscela-top-espresso', tone: 'sand' },
  { id: 'capsule-espresso-point', name: 'Capsule compatibili Espresso Point®*', line: 'monodose', format: 'Confezione da 100 pz', desc: 'Compatibili con i sistemi Lavazza®* Espresso Point®*. Miscele Top Espresso ed Espresso Bar.', img: 'capsule-espresso-point', w: 486, h: 469, shop: S + '100-capsule-caffe-moreno-fap-miscela-top-espresso', tone: 'navy' },
  { id: 'vending-classica', name: 'Vending Miscela Classica', line: 'vending', format: 'Grani · valvola salva-aroma 1 kg', desc: 'Robusta dal gusto deciso e persistente, crema densa e corposa: pensata per la distribuzione automatica.', img: 'vending-classica', w: 256, h: 650, shop: S + '1-kg-caffe-moreno-grani-vending-miscela-classica', tone: 'sand' },
  { id: 'vending-premium', name: 'Vending Premium', line: 'vending', format: 'Grani · 1 kg', desc: 'Robusta di alta qualità e una componente di Arabica che arricchisce l’aroma e bilancia il gusto.', img: 'vending-premium', w: 256, h: 650, tone: 'sand' },
];

export const TIMELINE = [
  { year: 'Anni ’60', title: 'Casoria, alle porte di Napoli', text: 'Il giovanissimo Ferdinando Percuoco apre una piccola torrefazione artigianale per alleggerire i bar, che allora tostavano il caffè in proprio. Due dipendenti, una tostatrice da 60 kg.' },
  { year: '1972', title: 'Gran Caffè Gambrinus', text: 'Dopo dieci anni l’azienda è affermata in Campania. Inizia la fornitura al Gran Caffè Gambrinus, che ancora oggi serve le miscele Moreno. Arriva una tostatrice quattro volte più grande; i dipendenti si moltiplicano per dieci.' },
  { year: 'Anni ’80', title: 'La seconda generazione', text: 'Con il coinvolgimento dei quattro figli, Caffè Moreno cresce nel settore Ho.Re.Ca.' },
  { year: '1996', title: 'Le prime cialde', text: 'Il consumo domestico cambia: oltre al macinato partono le prime produzioni di cialde. Moreno è tra le prime torrefazioni campane a dedicare linee al monoporzionato.' },
  { year: '2010', title: 'Roma, Antico Caffè Greco', text: 'L’acquisizione del marchio Caffè Teichner apre il primo deposito a Roma e porta alla fornitura dell’Antico Caffè Greco di via Condotti.' },
  { year: 'Oggi', title: 'Terza generazione', text: 'Uno stabilimento di 16.000 mq, sette depositi (Lombardia, Lazio, Calabria, Puglia, Sicilia, Piemonte, Molise) e distribuzione in 60 nazioni su 4 continenti.' },
];

export const BEATS = [
  { n: '01', t: 'Una goccia nel buio', s: 'Tutto comincia da un’unica goccia di espresso.' },
  { n: '02', t: 'L’onda', s: 'L’impatto libera energia: il liquido si solleva.' },
  { n: '03', t: 'Il vortice', s: 'L’onda gira su se stessa e prende quota.' },
  { n: '04', t: 'Vesuvio', s: 'Il vortice assume il profilo della montagna di Napoli.' },
  { n: '05', t: 'Dentro il caffè', s: 'La camera attraversa la materia.' },
  { n: '06', t: 'Top Espresso', s: 'Il vero espresso napoletano. Latta da 3 kg, Linea Bar.' },
];
