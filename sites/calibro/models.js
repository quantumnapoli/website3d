// CALIBRO — i sei modelli. Brand e dati di fantasia (concept dimostrativo): misure plausibili, nessun prezzo.
// I nomi sono le ore canoniche, il modo in cui i monasteri dividevano il giorno con le campane:
// Laudi all'alba, Prima, Terza, Sesta a mezzogiorno, Nona, Vespro al tramonto.
// Misure in centimetri per il 3D (R = raggio della cassa, H = spessore, l2l = da ansa ad ansa, lugW = larghezza tra le anse).

export const MODELS = [
  {
    id: 'laudi', name: 'LAUDI', hour: 5, type: 'Subacqueo', line: 'Lunetta girevole, 300 metri',
    phrase: 'Per chi entra in acqua prima che sorga il sole.',
    theme: { bg: '#0f6b6e', letter: '#2f8f8c', line: '#b8efe7', ink: '#f2fbfa', shade: '#06393b', dark: '#0a1f21' },
    R: 2.1, H: 1.32, l2l: 5.0, lugW: 2.2, metal: 'steel', hz: 4, auto: true,
    bezel: { type: 'dive', color: '#14181c', ink: '#e9ece8' },
    dial: { style: 'dive', finish: 'sunburst' },
    dials: [
      { name: 'Petrolio', base: '#0d4d55', ink: '#f2f4ef', accent: '#f08a4b', lume: '#e8f0dc', sw: '#0d4d55' },
      { name: 'Lavagna', base: '#17191c', ink: '#f2f4ef', accent: '#f08a4b', lume: '#e8f0dc', sw: '#17191c', finish: 'matte' },
      { name: 'Ghiaccio', base: '#d9e2e6', ink: '#14181c', accent: '#d2542b', lume: '#f4f6ee', sw: '#d9e2e6' },
    ],
    hands: { h: 'sword', m: 'sword', s: 'lollipop', metal: 'steel', lume: '#e8f0dc', wh: 0.085, wm: 0.065 },
    indices: { type: 'baton', metal: 'steel', lume: true, len: 0.2, w: 0.07, double: true, r: 0.84 },
    crown: { r: 0.33, l: 0.34, guards: true, teeth: 22 },
    strap: { type: 'rubber', taper: 0.86, colors: [
      { name: 'Nero', color: '#18191b' }, { name: 'Oceano', color: '#1d3d5c' }, { name: 'Sabbia', color: '#b8a88a' },
    ] },
    data: { d: '42', thick: '13,2', l2l: '50', wr: '300 m', cal: 'C.05', mov: 'Automatico', freq: '28.800 alt/h · 4 Hz', reserve: '70 h', jewels: '25', glass: 'Zaffiro bombato', ansa: '22 mm' },
    big: { n: '42', unit: 'mm', label: 'Diametro', sub: 'Spessore 13,2 mm' },
  },
  {
    id: 'prima', name: 'PRIMA', hour: 6, type: 'Pilota', line: 'Numeri grandi, carica manuale',
    phrase: 'Si legge al primo sguardo, anche con i guanti.',
    theme: { bg: '#d6a01e', letter: '#e3b445', line: '#fff3cc', ink: '#1d1606', shade: '#7a5507', dark: '#211a0a' },
    R: 2.05, H: 1.18, l2l: 4.9, lugW: 2.0, metal: 'steel', hz: 3, auto: false,
    bezel: { type: 'smooth' },
    dial: { style: 'pilot', finish: 'matte' },
    dials: [
      { name: 'Nero', base: '#151617', ink: '#f1f0ea', accent: '#f1f0ea', lume: '#f3ecd6', sw: '#151617' },
      { name: 'Oliva', base: '#3b4430', ink: '#f1f0ea', accent: '#f1f0ea', lume: '#f3ecd6', sw: '#3b4430' },
      { name: 'Sabbia', base: '#cbbb98', ink: '#1a1915', accent: '#1a1915', lume: '#fffaf0', sw: '#cbbb98' },
    ],
    hands: { h: 'pilot', m: 'pilot', s: 'needle', metal: 'blue', sMetal: 'steel', lume: '#f3ecd6', wh: 0.1, wm: 0.075 },
    indices: { type: 'none' },
    crown: { r: 0.36, l: 0.42, onion: true },
    strap: { type: 'leather', taper: 0.84, colors: [
      { name: 'Cuoio', color: '#8a4a22', stitch: '#efe3cc' }, { name: 'Testa di moro', color: '#3a2418', stitch: '#d9c9a8' }, { name: 'Grigio', color: '#6d6b66', stitch: '#efe3cc' },
    ] },
    data: { d: '41', thick: '11,8', l2l: '49', wr: '100 m', cal: 'C.06', mov: 'Carica manuale', freq: '21.600 alt/h · 3 Hz', reserve: '60 h', jewels: '21', glass: 'Zaffiro piatto', ansa: '20 mm' },
    big: { n: '60', unit: 'h', label: 'Riserva di carica', sub: 'Carica manuale' },
  },
  {
    id: 'terza', name: 'TERZA', hour: 9, type: 'Cronografo', line: 'Due contatori, scala tachimetrica',
    phrase: 'Misura un giro di pista, un caffè, una prova.',
    theme: { bg: '#c0381f', letter: '#d2563b', line: '#ffcbbd', ink: '#fff5f1', shade: '#5e1608', dark: '#1f0d0a' },
    R: 2.0, H: 1.39, l2l: 4.7, lugW: 2.0, metal: 'steel', hz: 4, auto: true, chrono: true,
    bezel: { type: 'smooth' },
    dial: { style: 'chrono', finish: 'grain' },
    dials: [
      { name: 'Panda', base: '#e9e8e3', ink: '#141414', accent: '#c4321c', sub: '#1b1c1e', lume: '#f4f1e6', sw: '#e9e8e3' },
      { name: 'Inverso', base: '#18191b', ink: '#efeeea', accent: '#e0553a', sub: '#e3e1db', lume: '#f4f1e6', sw: '#18191b' },
      { name: 'Salmone', base: '#e6b49a', ink: '#2a1a14', accent: '#2a1a14', sub: '#c58f74', lume: '#f4f1e6', sw: '#e6b49a' },
    ],
    hands: { h: 'baton', m: 'baton', s: 'needle', metal: 'steel', sMetal: 'steel', lume: '#f4f1e6', wh: 0.05, wm: 0.04 },
    indices: { type: 'baton', metal: 'steel', lume: false, len: 0.13, w: 0.04, skip: [3, 9], r: 0.75 },
    crown: { r: 0.27, l: 0.3, teeth: 30 },
    strap: { type: 'leather', taper: 0.84, colors: [
      { name: 'Nero', color: '#191716', stitch: '#c4321c' }, { name: 'Tabacco', color: '#6b3d1e', stitch: '#efe3cc' }, { name: 'Blu', color: '#22304e', stitch: '#efe3cc' },
    ] },
    data: { d: '40', thick: '13,9', l2l: '47', wr: '50 m', cal: 'C.09', mov: 'Cronografo automatico a ruota a colonne', freq: '28.800 alt/h · 4 Hz', reserve: '58 h', jewels: '27', glass: 'Zaffiro bombato', ansa: '20 mm' },
    big: { n: '30', unit: 'min', label: 'Contatore', sub: 'Scala tachimetrica fino a 400' },
  },
  {
    id: 'sesta', name: 'SESTA', hour: 12, type: 'Solo tempo', line: 'Oro rosa, 7,6 millimetri',
    phrase: 'Due lancette e niente altro, a mezzogiorno come a mezzanotte.',
    theme: { bg: '#ebe2d0', letter: '#dccfb3', line: '#9f8a68', ink: '#2b2117', shade: '#8c7650', dark: '#1d1814' },
    R: 1.9, H: 0.76, l2l: 4.5, lugW: 1.9, lugT: 0.22, metal: 'rose', hz: 3, auto: false,
    bezel: { type: 'stepped' },
    dial: { style: 'dress', finish: 'clous' },
    dials: [
      { name: 'Argento', base: '#e7e4dd', ink: '#2c2520', accent: '#2c2520', lume: '#fff', sw: '#e7e4dd' },
      { name: 'Smalto blu', base: '#1d2c54', ink: '#efe4cf', accent: '#efe4cf', lume: '#fff', sw: '#1d2c54', finish: 'enamel' },
      { name: 'Crema', base: '#efe3c8', ink: '#4a2e1f', accent: '#4a2e1f', lume: '#fff', sw: '#efe3c8', finish: 'enamel' },
    ],
    hands: { h: 'dauphine', m: 'dauphine', s: null, metal: 'rose', wh: 0.06, wm: 0.05 },
    indices: { type: 'faceted', metal: 'rose', lume: false, len: 0.16, w: 0.045, r: 0.86, double: true },
    crown: { r: 0.25, l: 0.26, teeth: 34 },
    strap: { type: 'croc', taper: 0.84, colors: [
      { name: 'Nero', color: '#141214', stitch: '#1c1a1c' }, { name: 'Bordeaux', color: '#4e1420', stitch: '#4e1420' }, { name: 'Cognac', color: '#8c4a24', stitch: '#8c4a24' },
    ] },
    data: { d: '38', thick: '7,6', l2l: '45', wr: '30 m', cal: 'C.12', mov: 'Carica manuale ultrapiatto', freq: '21.600 alt/h · 3 Hz', reserve: '45 h', jewels: '18', glass: 'Zaffiro bombato', ansa: '19 mm' },
    big: { n: '7,6', unit: 'mm', label: 'Spessore', sub: 'Movimento da 2,9 mm' },
  },
  {
    id: 'nona', name: 'NONA', hour: 15, type: 'GMT', line: 'Secondo fuso orario, data',
    phrase: 'Un\u2019ora qui e una lontano, sullo stesso quadrante.',
    theme: { bg: '#2b47c4', letter: '#4862d6', line: '#ccd6ff', ink: '#f4f6ff', shade: '#101d63', dark: '#0d1230' },
    R: 2.0, H: 1.2, l2l: 4.8, lugW: 2.0, metal: 'steel', hz: 4, auto: true, gmt: '#f0602c',
    bezel: { type: 'gmt', color: '#3a3f47', ink: '#eceef0', metallic: true },
    dial: { style: 'gmt', finish: 'sunburst' },
    dials: [
      { name: 'Ardesia', base: '#2e3b4a', ink: '#f1f2ef', accent: '#f0602c', sub: '#263240', lume: '#e8f0dc', sw: '#2e3b4a' },
      { name: 'Nero', base: '#141518', ink: '#f1f2ef', accent: '#f0602c', sub: '#1d1f23', lume: '#e8f0dc', sw: '#141518' },
      { name: 'Bianco', base: '#e9eaea', ink: '#16181c', accent: '#d64a1e', sub: '#d8dadb', lume: '#e8f0dc', sw: '#e9eaea', finish: 'matte' },
    ],
    hands: { h: 'baton', m: 'baton', s: 'lollipop', metal: 'steel', lume: '#e8f0dc', wh: 0.065, wm: 0.05 },
    indices: { type: 'baton', metal: 'steel', lume: true, len: 0.17, w: 0.06, skip: [3], double: true, r: 0.8 },
    crown: { r: 0.3, l: 0.32, teeth: 24 },
    strap: { type: 'bracelet', colors: [
      { name: 'Acciaio', color: '#d4d7dc' }, { name: 'Bicolore', color: '#d4d7dc', center: '#f2c98a' }, { name: 'Titanio', color: '#9b9fa5' },
    ] },
    data: { d: '40', thick: '12', l2l: '48', wr: '100 m', cal: 'C.15', mov: 'Automatico GMT', freq: '28.800 alt/h · 4 Hz', reserve: '65 h', jewels: '25', glass: 'Zaffiro piatto', ansa: '20 mm' },
    big: { n: '24', unit: 'h', label: 'Lancetta GMT', sub: 'Un giro al giorno' },
  },
  {
    id: 'vespro', name: 'VESPRO', hour: 18, type: 'Scheletrato', line: 'Movimento traforato a vista',
    phrase: 'Al tramonto si accende la luce e si vede tutto il meccanismo.',
    theme: { bg: '#4a1c3d', letter: '#6e3360', line: '#e2b3d3', ink: '#fbf0f7', shade: '#1c0716', dark: '#140a12' },
    R: 2.05, H: 1.1, l2l: 4.8, lugW: 2.1, metal: 'steel', hz: 3, auto: false,
    bezel: { type: 'smooth' },
    dial: { style: 'skeleton', finish: 'matte' },
    dials: [
      { name: 'Rodio', base: '#d9dbde', ink: '#1a1b1e', accent: '#1a1b1e', lume: '#fff', sw: '#d9dbde', plate: '#4a4c52' },
      { name: 'Oro', base: '#e8d3a6', ink: '#2c2014', accent: '#2c2014', lume: '#fff', sw: '#e8d3a6', plate: '#b8955a' },
      { name: 'Antracite', base: '#2c2d31', ink: '#ecebe7', accent: '#ecebe7', lume: '#fff', sw: '#2c2d31', plate: '#2a2b2f' },
    ],
    hands: { h: 'skeleton', m: 'skeleton', s: null, metal: 'steel', wh: 0.08, wm: 0.065 },
    indices: { type: 'none' },
    crown: { r: 0.3, l: 0.32, teeth: 28 },
    strap: { type: 'leather', taper: 0.84, colors: [
      { name: 'Prugna', color: '#3c1530', stitch: '#e2b3d3' }, { name: 'Nero', color: '#161415', stitch: '#efe3cc' }, { name: 'Grigio', color: '#55524f', stitch: '#efe3cc' },
    ] },
    data: { d: '41', thick: '11', l2l: '48', wr: '50 m', cal: 'C.18', mov: 'Carica manuale scheletrato', freq: '21.600 alt/h · 3 Hz', reserve: '52 h', jewels: '19', glass: 'Zaffiro su due lati', ansa: '21 mm' },
    big: { n: '19', unit: 'rubini', label: 'Movimento traforato', sub: '138 componenti a vista' },
  },
];
for (const m of MODELS) { m.cal = m.data.cal; m.wr = m.data.wr.toUpperCase(); }
