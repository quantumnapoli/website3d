// Catalogo dimostrativo dello showroom.
// Il catalogo reale (nomi commerciali, prezzi, taglie) va importato da jaked.com: qui i nomi sono
// descrittivi di categoria e il prezzo è `null` (mostrato come "Prezzo su jaked.com").
// Ogni variante colore definisce anche l'ambiente: sfondo, luci, tipografia, grafica.

const RACING_ENV = (suit, accent, glow) => ({
  bg: '#05080f', bg2: '#0B1120', fg: '#F4F7FA', muted: '#87939F', accent, glow, suit, light: 'dark',
});
const SWIM_ENV = (suit, accent, bg, bg2, fg = '#0B1120') => ({
  bg, bg2, fg, muted: '#3d4a57', accent, glow: accent, suit, light: 'bright',
});

export const products = [
  {
    id: 'kneeskin-racing', universe: 'racing', model: 'kneeskin', giant: 'KNEESKIN',
    cat: { it: 'Costume agonistico · Donna', en: 'Racing suit · Women' },
    name: { it: 'Kneeskin da gara', en: 'Racing kneeskin' },
    desc: {
      it: 'Costume tecnico da competizione: eccellenza tecnica, materiali evoluti, design innovativo.',
      en: 'Technical competition suit: technical excellence, advanced materials, innovative design.',
    },
    sizes: ['XXS', 'XS', 'S', 'M', 'L', 'XL'],
    textures: ['solid', 'geo', 'flow'],
    colors: [
      { id: 'navy', name: 'Deep Navy / Orange', hex: '#16213a', env: RACING_ENV('#16213a', '#F36B10', '#008CFF') },
      { id: 'blue', name: 'Electric Blue', hex: '#0a5cc4', env: RACING_ENV('#0a5cc4', '#35D9FF', '#008CFF') },
      { id: 'black', name: 'Abyss Black / Lime', hex: '#0b0d10', env: RACING_ENV('#0b0d10', '#c7f000', '#c7f000') },
    ],
    hotspots: [
      { at: 'chest', k: { it: 'Struttura', en: 'Structure' }, t: { it: 'Massima vestibilità: il costume segue l’anatomia dell’atleta.', en: 'Maximum fit: the suit follows the athlete’s anatomy.' } },
      { at: 'hip', k: { it: 'Materiale', en: 'Material' }, t: { it: 'Tecno tessuti bi-elastici sviluppati con J-LAB.', en: 'Bi-elastic techno fabrics developed with J-LAB.' } },
      { at: 'knee', k: { it: 'Durata', en: 'Durability' }, t: { it: 'Pensato per durare nel tempo, gara dopo gara.', en: 'Built to last, race after race.' } },
    ],
  },
  {
    id: 'jammer-racing', universe: 'racing', model: 'jammer', giant: 'JAMMER',
    cat: { it: 'Costume agonistico · Uomo', en: 'Racing suit · Men' },
    name: { it: 'Jammer da gara', en: 'Racing jammer' },
    desc: {
      it: 'Dalla vita al ginocchio, per la gara: continua sperimentazione e sviluppo tecnologico.',
      en: 'Waist to knee, made for racing: continuous experimentation and technological development.',
    },
    sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
    textures: ['solid', 'geo', 'flow'],
    colors: [
      { id: 'black', name: 'Abyss Black / Orange', hex: '#0b0d10', env: RACING_ENV('#0b0d10', '#F36B10', '#F36B10') },
      { id: 'navy', name: 'Deep Navy / Cyan', hex: '#16213a', env: RACING_ENV('#16213a', '#35D9FF', '#008CFF') },
      { id: 'red', name: 'Race Red', hex: '#8f1420', env: RACING_ENV('#8f1420', '#ff9a5c', '#ff4b2b') },
    ],
    hotspots: [
      { at: 'hip', k: { it: 'Vestibilità', en: 'Fit' }, t: { it: 'Vita e cosce avvolte senza pieghe.', en: 'Waist and thighs wrapped without folds.' } },
      { at: 'knee', k: { it: 'Materiale', en: 'Material' }, t: { it: 'Tessuto tecnico bi-elastico.', en: 'Bi-elastic technical fabric.' } },
    ],
  },
  {
    id: 'goggles-racing', universe: 'racing', model: 'goggles', giant: 'GOGGLES', explode: true,
    cat: { it: 'Occhialini · Racing', en: 'Goggles · Racing' },
    name: { it: 'Occhialini da gara', en: 'Racing goggles' },
    desc: {
      it: 'Lenti, guarnizioni, ponte nasale e cinghia: apri la exploded view per vederne le componenti.',
      en: 'Lenses, gaskets, nose bridge and strap: open the exploded view to see each component.',
    },
    sizes: ['Unica'],
    textures: ['mirror', 'clear', 'smoke'],
    colors: [
      { id: 'blue', name: 'Mirror Blue', hex: '#1d7be0', env: RACING_ENV('#1d7be0', '#35D9FF', '#008CFF') },
      { id: 'orange', name: 'Mirror Orange', hex: '#F36B10', env: RACING_ENV('#F36B10', '#F36B10', '#ff8a3d') },
      { id: 'silver', name: 'Titanium', hex: '#87939F', env: RACING_ENV('#87939F', '#F4F7FA', '#9fb4c8') },
    ],
    hotspots: [
      { at: 'lens', k: { it: 'Lente', en: 'Lens' }, t: { it: 'Lente con trattamento a specchio (variante mirror).', en: 'Mirror-coated lens (mirror variant).' } },
      { at: 'gasket', k: { it: 'Guarnizione', en: 'Gasket' }, t: { it: 'Guarnizione morbida a contatto con il viso.', en: 'Soft gasket in contact with the face.' } },
      { at: 'strap', k: { it: 'Cinghia', en: 'Strap' }, t: { it: 'Cinghia doppia regolabile.', en: 'Adjustable double strap.' } },
    ],
  },
  {
    id: 'cap-silicone', universe: 'racing', model: 'cap', giant: 'CAP',
    cat: { it: 'Cuffia · Silicone', en: 'Cap · Silicone' },
    name: { it: 'Cuffia in silicone', en: 'Silicone cap' },
    desc: {
      it: 'La cuffia con il logo Jaked, la più riconoscibile in vasca.',
      en: 'The cap with the Jaked logo, the most recognisable in the pool.',
    },
    sizes: ['Unica'],
    textures: ['solid', 'geo'],
    colors: [
      { id: 'black', name: 'Black', hex: '#101317', env: RACING_ENV('#101317', '#F36B10', '#008CFF') },
      { id: 'white', name: 'Ice White', hex: '#e9eef3', env: RACING_ENV('#e9eef3', '#008CFF', '#35D9FF') },
      { id: 'orange', name: 'Jaked Orange', hex: '#F36B10', env: RACING_ENV('#F36B10', '#F36B10', '#ff8a3d') },
    ],
    hotspots: [
      { at: 'logo', k: { it: 'Logo', en: 'Logo' }, t: { it: 'Logo Jaked stampato sul lato.', en: 'Jaked logo printed on the side.' } },
    ],
  },
  {
    id: 'onepiece-training', universe: 'swimming', model: 'training', giant: 'TRAINING',
    cat: { it: 'Costume da allenamento · Donna', en: 'Training suit · Women' },
    name: { it: 'Intero da allenamento', en: 'Training one-piece' },
    desc: {
      it: 'Per piscine, palestre e centri sportivi: massima vestibilità e durata nel tempo.',
      en: 'For pools, gyms and sports centres: maximum fit and long-lasting wear.',
    },
    sizes: ['38', '40', '42', '44', '46', '48'],
    textures: ['solid', 'geo', 'flow'],
    colors: [
      { id: 'orange', name: 'Jaked Orange', hex: '#F36B10', env: SWIM_ENV('#F36B10', '#F36B10', '#fbe3cf', '#f7c9a3') },
      { id: 'navy', name: 'Navy Geometric', hex: '#1b2a48', env: SWIM_ENV('#1b2a48', '#c99a2e', '#e8edf3', '#cdd8e4') },
      { id: 'aqua', name: 'Aqua', hex: '#1fb6d8', env: SWIM_ENV('#1fb6d8', '#0b6f88', '#dcf6fb', '#a9e7f2') },
    ],
    hotspots: [
      { at: 'chest', k: { it: 'Spalline', en: 'Straps' }, t: { it: 'Spalline sottili, schiena libera.', en: 'Thin straps, open back.' } },
      { at: 'hip', k: { it: 'Uso', en: 'Use' }, t: { it: 'Pensato per l’allenamento quotidiano.', en: 'Made for daily training.' } },
    ],
  },
  {
    id: 'goggles-training', universe: 'swimming', model: 'goggles', giant: 'GOGGLES', explode: true,
    cat: { it: 'Occhialini · Allenamento', en: 'Goggles · Training' },
    name: { it: 'Occhialini da allenamento', en: 'Training goggles' },
    desc: {
      it: 'Comfort per le sessioni lunghe. Apri la exploded view per vederne le componenti.',
      en: 'Comfort for long sessions. Open the exploded view to see each component.',
    },
    sizes: ['Unica'],
    textures: ['clear', 'smoke', 'mirror'],
    colors: [
      { id: 'aqua', name: 'Aqua', hex: '#1fb6d8', env: SWIM_ENV('#1fb6d8', '#0b6f88', '#dcf6fb', '#a9e7f2') },
      { id: 'pink', name: 'Coral', hex: '#ff6f61', env: SWIM_ENV('#ff6f61', '#c2362a', '#ffe4df', '#ffc2b8') },
      { id: 'white', name: 'Ice White', hex: '#e9eef3', env: SWIM_ENV('#e9eef3', '#008CFF', '#eef3f8', '#d3dde8') },
    ],
    hotspots: [
      { at: 'lens', k: { it: 'Lente', en: 'Lens' }, t: { it: 'Lente trasparente o fumé, a seconda della variante.', en: 'Clear or smoke lens, depending on variant.' } },
      { at: 'strap', k: { it: 'Cinghia', en: 'Strap' }, t: { it: 'Cinghia regolabile.', en: 'Adjustable strap.' } },
    ],
  },
  {
    id: 'cap-swim', universe: 'swimming', model: 'cap', giant: 'CAP',
    cat: { it: 'Cuffia · Swimming', en: 'Cap · Swimming' },
    name: { it: 'Cuffia da piscina', en: 'Pool cap' },
    desc: { it: 'Colori pieni per riconoscersi in corsia.', en: 'Bold colours to stand out in the lane.' },
    sizes: ['Unica'],
    textures: ['solid', 'geo'],
    colors: [
      { id: 'aqua', name: 'Aqua', hex: '#1fb6d8', env: SWIM_ENV('#1fb6d8', '#0b6f88', '#dcf6fb', '#a9e7f2') },
      { id: 'orange', name: 'Jaked Orange', hex: '#F36B10', env: SWIM_ENV('#F36B10', '#b44a05', '#fbe3cf', '#f7c9a3') },
      { id: 'lilac', name: 'Lilac', hex: '#9c7be8', env: SWIM_ENV('#9c7be8', '#5b3fb0', '#efe9fd', '#d9cdf8') },
    ],
    hotspots: [
      { at: 'logo', k: { it: 'Logo', en: 'Logo' }, t: { it: 'Logo Jaked stampato sul lato.', en: 'Jaked logo printed on the side.' } },
    ],
  },
  {
    id: 'pullbuoy', universe: 'swimming', model: 'pullbuoy', giant: 'PULL BUOY',
    cat: { it: 'Accessori · Allenamento', en: 'Accessories · Training' },
    name: { it: 'Pull buoy', en: 'Pull buoy' },
    desc: {
      it: 'Accessorio da allenamento per isolare il lavoro di braccia.',
      en: 'Training accessory to isolate arm work.',
    },
    sizes: ['Unica'],
    textures: ['solid'],
    colors: [
      { id: 'navy', name: 'Navy / Orange', hex: '#1b2a48', env: SWIM_ENV('#1b2a48', '#F36B10', '#e8edf3', '#cdd8e4') },
      { id: 'orange', name: 'Orange / Navy', hex: '#F36B10', env: SWIM_ENV('#F36B10', '#0B1120', '#fbe3cf', '#f7c9a3') },
    ],
    hotspots: [
      { at: 'body', k: { it: 'Forma', en: 'Shape' }, t: { it: 'Due lobi uniti da una sezione centrale.', en: 'Two lobes joined by a central section.' } },
    ],
  },
];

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
