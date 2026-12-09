// Contenuti verificati (presentazione Jaked) e indice di ricerca.

// ll: posizione indicativa del comune (centro città, geografia pubblica), non l'indirizzo del negozio.
// Valdichiana Village si trova a Foiano della Chiana (AR).
export const stores = [
  { city: 'Milano', addr: 'Corso Vercelli', type: 'diretto', ll: [45.464, 9.190] },
  { city: 'Napoli', addr: 'Via Scarlatti', type: 'diretto', ll: [40.852, 14.268] },
  { city: 'San Giuliano Milanese', addr: '', type: 'diretto', ll: [45.395, 9.291] },
  { city: 'Bologna', addr: '', type: 'diretto', ll: [44.495, 11.343] },
  { city: 'Ferrara', addr: '', type: 'diretto', ll: [44.838, 11.620] },
  { city: 'Bolzano', addr: '', type: 'diretto', ll: [46.498, 11.355] },
  { city: 'Roma', addr: '', type: 'affiliato', ll: [41.903, 12.496] },
  { city: 'Ostia', addr: '', type: 'affiliato', ll: [41.732, 12.281] },
  { city: 'Camaiore', addr: '', type: 'affiliato', ll: [43.941, 10.304] },
  { city: 'Genova', addr: '', type: 'affiliato', ll: [44.406, 8.946] },
  { city: 'Livigno', addr: '', type: 'affiliato', ll: [46.539, 10.136] },
  { city: 'Valdichiana Village', addr: 'Land of Fashion', type: 'outlet', ll: [43.260, 11.820] },
  { city: 'Corridonia', addr: 'Corner Jaked in negozio Miriade', type: 'corner', ll: [43.249, 13.509] },
  { city: 'Vibo Valentia', addr: 'Corner Jaked in negozio Miriade', type: 'corner', ll: [38.676, 16.100] },
];

export const worlds = {
  openwater: {
    k: 'OPEN WATER',
    t: {
      it: 'Acque libere: il primo terreno oltre il bordo vasca. Mute e costumi tecnici per nuotare senza corsie.',
      en: 'Open water: the first ground beyond the pool edge. Wetsuits and technical suits to swim without lanes.',
    },
  },
  triathlon: {
    k: 'TRIATHLON',
    t: {
      it: 'Il triathlon rappresenta un’espansione strategica naturale delle competenze Jaked: nuoto, bici e corsa in un’unica gara.',
      en: 'Triathlon is a natural strategic expansion of Jaked’s expertise: swim, bike and run in a single race.',
    },
  },
  endurance: {
    k: 'ENDURANCE',
    t: {
      it: 'Jaked presidia il mondo endurance con tecnologie, ambassador e prodotti specialistici, in un segmento internazionale in continua espansione.',
      en: 'Jaked covers the endurance world with technology, ambassadors and specialist products, in a growing international segment.',
    },
  },
};

// indice di ricerca: sezioni, prodotti (aggiunti a runtime), negozi
export const searchIndex = [
  { t: 'More Than Skin', s: 'Break the surface · video', href: '#skin', k: 'more than skin hero tuffo piscina dive' },
  { t: 'J-LAB', s: 'Engineering the second skin · 3D', href: '#jlab', k: 'jlab j-lab tessuto fibre ricerca tecnologia materiali bi-elastici idrodinamici' },
  { t: 'Racing', s: 'Showroom 3D', href: '#showroom', universe: 'racing', k: 'racing gara agonistico competizione' },
  { t: 'Swimming', s: 'Showroom 3D', href: '#showroom', universe: 'swimming', k: 'swimming allenamento piscina training' },
  { t: 'Beyond The Pool', s: 'Triathlon · Open water', href: '#endurance', k: 'endurance triathlon open water acque libere mare bici corsa' },
  { t: 'ICON Team', s: 'Marcialis · Acerenza · Molinari · Scozzoli', href: '#icon', k: 'icon atleti carolina marcialis domenico acerenza giulio molinari fabio scozzoli' },
  { t: 'Jaked Experience', s: 'Community · formazione · eventi', href: '#experience', k: 'experience nuotopiu camp community formazione eventi giovani' },
  { t: 'Store Locator', s: '13 punti vendita in Italia', href: '#stores', k: 'negozi store locator milano napoli roma bologna' },
  { t: 'Contatti', s: 'Canali ufficiali', href: '#contacts', k: 'contatti assistenza wholesale contacts' },
];
