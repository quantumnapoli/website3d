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
  /** scheda prodotto (sezione "The range"): tutto inventato, come il resto del marchio */
  blurb: string;
  ibu: string;
  hops: string;
  serve: string;
  pairing: string;
  /** profilo di gusto, da 1 a 5 */
  profile: { bitter: number; fruit: number; sour: number; roast: number; body: number };
  /** cereali in ricetta (allergeni) */
  contains: string;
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
    blurb: 'Soft, loud and juicy. Oats and wheat for the haze, a double dry hop for everything else.',
    ibu: '35',
    hops: 'Citra, Mosaic',
    serve: '6–8 °C',
    pairing: 'Fried chicken, mango salsa',
    profile: { bitter: 3, fruit: 5, sour: 1, roast: 1, body: 4 },
    contains: 'Barley, oats, wheat',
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
    blurb: 'Soured in the kettle, then hit with blood orange and a pinch of sea salt. Sharp in, clean out.',
    ibu: '8',
    hops: 'Hallertau Blanc',
    serve: '4–6 °C',
    pairing: 'Oysters, tacos al pastor',
    profile: { bitter: 1, fruit: 4, sour: 5, roast: 1, body: 2 },
    contains: 'Barley, wheat',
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
    blurb: 'A lager with a West Coast temper: resinous, bitter where it counts and dry as a bone.',
    ibu: '38',
    hops: 'Simcoe, Chinook',
    serve: '4–6 °C',
    pairing: 'Smash burgers, anything salt and vinegar',
    profile: { bitter: 5, fruit: 2, sour: 1, roast: 1, body: 2 },
    contains: 'Barley',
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
    blurb: 'Roasted barley, a heap of oats and nothing sweet to hide behind. Pour it slowly.',
    ibu: '30',
    hops: 'East Kent Goldings',
    serve: '10–12 °C',
    pairing: 'Blue cheese, dark chocolate',
    profile: { bitter: 3, fruit: 1, sour: 1, roast: 5, body: 5 },
    contains: 'Barley, oats',
    color: '#A78BFF',
    accent: '#FFD600',
  },
];

export const COUNT = FLAVOURS.length;
