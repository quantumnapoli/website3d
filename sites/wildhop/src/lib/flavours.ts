// La collezione "Core Four": quattro lattine della stessa famiglia.
// WILD HOP è un marchio immaginario: nomi, stili e gradazioni sono inventati per la demo.

export const INK = '#101010';
export const ICE = '#F5F5F0';
export const ALU = '#D9DBDD';

export type Flavour = {
  id: 'haze' | 'blaze' | 'pine' | 'dusk';
  num: string;
  name: string;
  style: string;
  abv: string;
  notes: [string, string, string];
  /** colore piatto dello sfondo, del corpo della lattina e del coperchio */
  color: string;
  /** secondo colore della grafica */
  accent: string;
};

export const FLAVOURS: Flavour[] = [
  {
    id: 'haze',
    num: '01',
    name: 'HAZE',
    style: 'Hazy IPA',
    abv: '6.2',
    notes: ['Mango', 'Citrus peel', 'Soft haze'],
    color: '#FFD600',
    accent: '#FF6A00',
  },
  {
    id: 'blaze',
    num: '02',
    name: 'BLAZE',
    style: 'Blood Orange Sour',
    abv: '4.8',
    notes: ['Blood orange', 'Sea salt', 'Sharp finish'],
    color: '#FF6A00',
    accent: '#FFD600',
  },
  {
    id: 'pine',
    num: '03',
    name: 'PINE',
    style: 'West Coast Pils',
    abv: '5.0',
    notes: ['Pine resin', 'Grapefruit', 'Bone dry'],
    color: '#22CF8C',
    accent: '#F5F5F0',
  },
  {
    id: 'dusk',
    num: '04',
    name: 'DUSK',
    style: 'Oatmeal Stout',
    abv: '7.4',
    notes: ['Cocoa', 'Roasted oat', 'Velvet dark'],
    color: '#A78BFF',
    accent: '#FFD600',
  },
];

export const COUNT = FLAVOURS.length;
