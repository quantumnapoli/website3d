// Gli 8 prodotti dello showroom: sono quelli della presentazione (kneeskin e jammer da gara, occhialini,
// cuffie, intero da allenamento, pull buoy), ciascuno abbinato a un articolo reale di jaked.com.
// Fonte: feed pubblico https://jaked.com/products.json, letto l'8 dicembre 2026.
// Dal feed: titolo, prezzo di listino in EUR, nomi dei colori, taglie, handle (link alla scheda) e
// descrizione ufficiale (le descrizioni qui sono sintesi fedeli; l'inglese è una nostra traduzione).
// NON vengono dal feed: i codici `hex` (approssimano a schermo il nome del colore) e gli ambienti
// `env` dello showroom, scelte di regia della demo. Il catalogo completo resta su jaked.com.
// Disponibilità e prezzi possono cambiare: lo dice la nota del pannello.

export const SOURCE_DATE = '2026-12-08';
export const STORE = 'https://www.jaked.com/products/';

const RACING_ENV = (suit, accent, glow) => ({
  bg: '#05080f', bg2: '#0B1120', fg: '#F4F7FA', muted: '#87939F', accent, glow, suit, light: 'dark',
});
const SWIM_ENV = (suit, accent, bg, bg2, fg = '#0B1120') => ({
  bg, bg2, fg, muted: '#3d4a57', accent, glow: accent, suit, light: 'bright',
});

const JKOMP_HOTSPOTS = (third) => [
  { at: 'chest', k: { it: 'Compressione 3D', en: '3D compression' }, t: { it: 'Sistema di compressione differenziata: zone a media e ad alta compressione.', en: 'Differentiated compression system: medium and high compression zones.' } },
  { at: 'hip', k: { it: 'Tessuto', en: 'Fabric' }, t: { it: 'Tessuto esclusivo Jaked: smart fabric leggero con fodera tecnica.', en: 'Exclusive Jaked fabric: a light smart fabric with a technical lining.' } },
  third,
];

export const products = [
  {
    id: 'kneeskin-racing', universe: 'racing', model: 'kneeskin', giant: 'FULLKNEE',
    handle: 'fullknee-close-back-jkomp-jkompfws', price: 429,
    cat: { it: 'Costume da gara · Donna', en: 'Racing suit · Women' },
    name: { it: 'FULLKNEE CLOSE BACK JKOMP', en: 'FULLKNEE CLOSE BACK JKOMP' },
    desc: {
      it: 'Sistema di compressione 3D: secondo Jaked le zone ad alta compressione hanno una resistenza meccanica superiore del 25% rispetto a quelle a media compressione.',
      en: '3D compression system: according to Jaked, high-compression zones have 25% higher mechanical resistance than medium-compression zones.',
    },
    sizes: ['18', '20', '22', '24', '26', '28', '30'],
    textures: ['solid'],
    colors: [
      { id: 'nero-royal', name: 'NERO/ROYAL', hex: '#0b0d10', hex2: '#2f6bff', env: RACING_ENV('#0b0d10', '#2f6bff', '#008CFF') },
      { id: 'nero', name: 'NERO', hex: '#101317', env: RACING_ENV('#101317', '#F36B10', '#F36B10') },
    ],
    hotspots: JKOMP_HOTSPOTS({ at: 'knee', k: { it: 'Senza cuciture', en: 'Seamless' }, t: { it: 'Compressione differenziata con assenza di cuciture.', en: 'Differentiated compression with no seams.' } }),
  },
  {
    id: 'jammer-racing', universe: 'racing', model: 'jammer', giant: 'JAMMER',
    handle: 'jammer-competizione-jkomp-jkomppsm', price: 299,
    cat: { it: 'Costume da gara · Uomo', en: 'Racing suit · Men' },
    name: { it: 'JAMMER COMPETIZIONE JKOMP', en: 'JAMMER COMPETIZIONE JKOMP' },
    desc: {
      it: 'Dalla vita al ginocchio, per la gara: compressione 3D che alterna zone a media e ad alta compressione, senza cuciture.',
      en: 'Waist to knee, made for racing: 3D compression alternating medium and high compression zones, with no seams.',
    },
    sizes: ['18', '20', '22', '24', '26', '28', '30', '32'],
    textures: ['solid'],
    colors: [
      { id: 'nero-arancio', name: 'NERO/ARANCIO', hex: '#0b0d10', hex2: '#F36B10', env: RACING_ENV('#0b0d10', '#F36B10', '#F36B10') },
      { id: 'nero', name: 'NERO', hex: '#101317', env: RACING_ENV('#101317', '#35D9FF', '#008CFF') },
    ],
    hotspots: JKOMP_HOTSPOTS({ at: 'knee', k: { it: 'Fibre muscolari', en: 'Muscle fibres' }, t: { it: 'Comprime le fibre muscolari con un sistema variabile di forze.', en: 'Compresses muscle fibres with a variable system of forces.' } }).slice(1),
  },
  {
    id: 'goggles-racing', universe: 'racing', model: 'goggles', giant: 'NRJ', explode: true,
    handle: 'occhialini-nrj-jkoi6ko01x', price: 39.9,
    cat: { it: 'Occhialini · Allenamento e gara', en: 'Goggles · Training and racing' },
    name: { it: 'OCCHIALINI NRJ', en: 'NRJ GOGGLES' },
    desc: {
      it: 'Lenti antiappannamento e struttura ergonomica, per allenamenti e gare. Apri la exploded view per vederne le componenti.',
      en: 'Anti-fog lenses and an ergonomic structure, for training and racing. Open the exploded view to see each component.',
    },
    sizes: ['TU'],
    textures: ['mirror'],
    colors: [
      { id: 'azzurro', name: 'AZZURRO', hex: '#3fb6e8', env: RACING_ENV('#3fb6e8', '#35D9FF', '#008CFF') },
      { id: 'viola', name: 'VIOLA', hex: '#7a4bc9', env: RACING_ENV('#7a4bc9', '#b49bff', '#7a4bc9') },
      { id: 'oro', name: 'ORO', hex: '#c9a43a', env: RACING_ENV('#c9a43a', '#e8c766', '#c9a43a') },
      { id: 'blu', name: 'BLU', hex: '#1d4fb8', env: RACING_ENV('#1d4fb8', '#5c8dff', '#008CFF') },
      { id: 'rosso', name: 'ROSSO', hex: '#d0312d', env: RACING_ENV('#d0312d', '#ff7a5c', '#ff4b2b') },
    ],
    hotspots: [
      { at: 'lens', k: { it: 'Lente', en: 'Lens' }, t: { it: 'Lenti antiappannamento per una visione chiara.', en: 'Anti-fog lenses for clear vision.' } },
      { at: 'gasket', k: { it: 'Vestibilità', en: 'Fit' }, t: { it: 'Struttura ergonomica per una vestibilità precisa.', en: 'Ergonomic structure for a precise fit.' } },
      { at: 'strap', k: { it: 'Cinghia', en: 'Strap' }, t: { it: 'Cinghia regolabile.', en: 'Adjustable strap.' } },
    ],
  },
  {
    id: 'cap-silicone', universe: 'racing', model: 'cap', giant: 'JKD',
    handle: 'cuffia-stampata-jkd-special-edition-jkcf7ez01x', price: 14.9,
    cat: { it: 'Cuffia · Silicone', en: 'Cap · Silicone' },
    name: { it: 'CUFFIA STAMPATA JKD SPECIAL EDITION', en: 'JKD SPECIAL EDITION PRINTED CAP' },
    desc: {
      it: 'In silicone, resistente all’acqua e al cloro, con grafica JKD. Pensata per allenamenti intensi e gare.',
      en: 'Silicone, resistant to water and chlorine, with JKD graphics. Made for hard training and racing.',
    },
    sizes: ['UNICA'],
    textures: ['solid'],
    colors: [
      { id: 'arancio', name: 'ARANCIO', hex: '#F36B10', env: RACING_ENV('#F36B10', '#F36B10', '#ff8a3d') },
      { id: 'navy', name: 'NAVY', hex: '#16213a', env: RACING_ENV('#16213a', '#35D9FF', '#008CFF') },
      { id: 'nero', name: 'NERO', hex: '#101317', env: RACING_ENV('#101317', '#F36B10', '#008CFF') },
    ],
    hotspots: [
      { at: 'logo', k: { it: 'Silicone', en: 'Silicone' }, t: { it: 'Resistente all’acqua e al cloro, struttura ergonomica.', en: 'Resistant to water and chlorine, ergonomic structure.' } },
    ],
  },
  {
    id: 'onepiece-training', universe: 'swimming', model: 'training', giant: 'MOOD',
    handle: 'intero-mood-more-than-skin-jkcm88401d', price: 69,
    cat: { it: 'Costume da piscina · Donna', en: 'Pool swimsuit · Women' },
    name: { it: 'INTERO MOOD MORE THAN SKIN', en: 'MOOD MORE THAN SKIN ONE-PIECE' },
    desc: {
      it: 'Tessuti tecnici resistenti al cloro, vestibilità idrodinamica e struttura compressiva: pensato per gli allenamenti intensivi.',
      en: 'Chlorine-resistant technical fabrics, hydrodynamic fit and a compressive structure: made for intensive training.',
    },
    sizes: ['38', '40', '42', '44', '46', '48', '50'],
    textures: ['solid'],
    colors: [
      { id: 'blu', name: 'BLU', hex: '#1d3f8f', env: SWIM_ENV('#1d3f8f', '#1d3f8f', '#e3eaf6', '#c3d1ea') },
      { id: 'nero', name: 'NERO', hex: '#111418', env: SWIM_ENV('#111418', '#b04400', '#eef1f4', '#d6dce3') },
      { id: 'rosso', name: 'ROSSO', hex: '#c8202f', env: SWIM_ENV('#c8202f', '#a3172a', '#fbe4e4', '#f5c4c4') },
    ],
    hotspots: [
      { at: 'chest', k: { it: 'Struttura', en: 'Structure' }, t: { it: 'Struttura compressiva: supporto e libertà di movimento.', en: 'Compressive structure: support and freedom of movement.' } },
      { at: 'hip', k: { it: 'Tessuto', en: 'Fabric' }, t: { it: 'Tessuti tecnici resistenti al cloro.', en: 'Chlorine-resistant technical fabrics.' } },
    ],
  },
  {
    id: 'goggles-training', universe: 'swimming', model: 'goggles', giant: 'DROP', explode: true,
    handle: 'occhialini-drop-jkoia0s01s', price: 29.9,
    cat: { it: 'Occhialini · Piscina', en: 'Goggles · Pool' },
    name: { it: 'OCCHIALINI DROP', en: 'DROP GOGGLES' },
    desc: {
      it: 'Struttura leggera e regolabile, lenti pensate per la chiarezza sott’acqua. Apri la exploded view per vederne le componenti.',
      en: 'Light, adjustable structure and lenses designed for underwater clarity. Open the exploded view to see each component.',
    },
    sizes: ['TU'],
    textures: ['clear'],
    colors: [
      { id: 'blu', name: 'BLU', hex: '#1d4fb8', env: SWIM_ENV('#1d4fb8', '#1d4fb8', '#e3eaf6', '#c3d1ea') },
      { id: 'rosso', name: 'ROSSO', hex: '#d0312d', env: SWIM_ENV('#d0312d', '#a3172a', '#fbe4e4', '#f5c4c4') },
      { id: 'fumo', name: 'FUMO', hex: '#5b6470', env: SWIM_ENV('#5b6470', '#3d4a57', '#eef1f4', '#d6dce3') },
      { id: 'verde', name: 'VERDE', hex: '#2a9d5c', env: SWIM_ENV('#2a9d5c', '#1d6e41', '#e1f4e8', '#bfe6cc') },
      { id: 'sky', name: 'SKY', hex: '#7cc8ee', env: SWIM_ENV('#7cc8ee', '#0b6f88', '#dcf6fb', '#a9e7f2') },
    ],
    hotspots: [
      { at: 'lens', k: { it: 'Lente', en: 'Lens' }, t: { it: 'Lenti progettate per una visione chiara sott’acqua.', en: 'Lenses designed for clear underwater vision.' } },
      { at: 'strap', k: { it: 'Regolazione', en: 'Adjustment' }, t: { it: 'Struttura leggera e regolabile.', en: 'Light, adjustable structure.' } },
    ],
  },
  {
    id: 'cap-swim', universe: 'swimming', model: 'cap', giant: 'CLUB',
    handle: 'cuffia-club-jwcus05003', price: 7.9,
    cat: { it: 'Cuffia · Silicone', en: 'Cap · Silicone' },
    name: { it: 'CUFFIA CLUB', en: 'CLUB CAP' },
    desc: {
      it: 'In silicone, resistente a cloro e usura. Per gare, allenamenti o sessioni in acque libere.',
      en: 'Silicone, resistant to chlorine and wear. For racing, training or open-water sessions.',
    },
    sizes: ['TU'],
    textures: ['solid'],
    colors: [
      { id: 'rosa', name: 'ROSA', hex: '#f28bb5', env: SWIM_ENV('#f28bb5', '#b0306a', '#fde7f0', '#f8c8dc') },
      { id: 'azzurro', name: 'AZZURRO', hex: '#4cbfe6', env: SWIM_ENV('#4cbfe6', '#0b6f88', '#dcf6fb', '#a9e7f2') },
      { id: 'argento', name: 'ARGENTO', hex: '#b8c0c8', env: SWIM_ENV('#b8c0c8', '#3d4a57', '#eef1f4', '#d6dce3') },
      { id: 'rosso', name: 'ROSSO', hex: '#d0312d', env: SWIM_ENV('#d0312d', '#a3172a', '#fbe4e4', '#f5c4c4') },
      { id: 'nero', name: 'NERO', hex: '#111418', env: SWIM_ENV('#111418', '#b04400', '#eef1f4', '#d6dce3') },
    ],
    hotspots: [
      { at: 'logo', k: { it: 'Silicone', en: 'Silicone' }, t: { it: 'Struttura ergonomica che riduce l’attrito in acqua.', en: 'Ergonomic structure that reduces drag in the water.' } },
    ],
  },
  {
    id: 'pullbuoy', universe: 'swimming', model: 'pullbuoy', giant: 'PULL PRO',
    handle: 'galleggianti-pull-pro-jkan8bf01x', price: 28,
    cat: { it: 'Accessori nuoto · Allenamento', en: 'Swim accessories · Training' },
    name: { it: 'GALLEGGIANTI PULL PRO', en: 'PULL PRO PULL BUOY' },
    desc: {
      it: 'Accessorio da allenamento per lavorare sulla tecnica di nuoto: ergonomico e facile da usare.',
      en: 'Training accessory to work on swimming technique: ergonomic and easy to use.',
    },
    sizes: ['TU'],
    textures: ['solid'],
    colors: [
      { id: 'nero-rosa', name: 'NERO/ROSA', hex: '#111418', hex2: '#e0468a', env: SWIM_ENV('#111418', '#e0468a', '#fde7f0', '#f8c8dc') },
      { id: 'nero-arancio', name: 'NERO/ARANCIO', hex: '#111418', hex2: '#F36B10', env: SWIM_ENV('#111418', '#F36B10', '#fbe3cf', '#f7c9a3') },
      { id: 'nero-giallo', name: 'NERO/GIALLO', hex: '#111418', hex2: '#e3b800', env: SWIM_ENV('#111418', '#e3b800', '#fdf6d6', '#f6e7a1') },
    ],
    hotspots: [
      { at: 'body', k: { it: 'Tecnica', en: 'Technique' }, t: { it: 'Si tiene tra le gambe per concentrare il lavoro sulle braccia.', en: 'Held between the legs to focus the work on the arms.' } },
    ],
  },
].map((p) => ({ ...p, url: STORE + p.handle }));

export const textureNames = {
  solid: { it: 'Tinta unita', en: 'Solid' },
  geo: { it: 'Geometrico', en: 'Geometric' },
  flow: { it: 'Flow lines', en: 'Flow lines' },
  mirror: { it: 'Mirror', en: 'Mirror' },
  clear: { it: 'Trasparente', en: 'Clear' },
  smoke: { it: 'Fumé', en: 'Smoke' },
};

export const universes = {
  racing: { claim: { it: 'Cuore competitivo del brand.', en: 'The competitive heart of the brand.' } },
  swimming: { claim: { it: 'Anima commerciale del brand.', en: 'The commercial soul of the brand.' } },
};

// Prezzo di listino formattato nella lingua corrente.
export const formatPrice = (v, lang) =>
  new Intl.NumberFormat(lang === 'en' ? 'en-IE' : 'it-IT', { style: 'currency', currency: 'EUR' }).format(v);

// Riga della borsa per il prodotto configurato. La texture compare solo se il prodotto ne ha più d'una
// (gli articoli reali qui non ne hanno: è una scelta di resa del modello 3D, non una variante in vendita).
export const cartItem = (S, lang) => ({
  id: S.product.id, name: S.product.name[lang], color: S.variant.name, colorHex: S.variant.hex, colorHex2: S.variant.hex2 || S.variant.hex,
  texture: S.product.textures.length > 1 ? textureNames[S.texture][lang] : null,
  size: S.size, price: S.product.price, url: S.product.url,
});
