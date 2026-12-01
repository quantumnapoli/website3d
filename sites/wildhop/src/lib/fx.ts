// Stato di regia condiviso.
// La timeline GSAP (pilotata da ScrollTrigger) scrive questi valori; i componenti 3D li leggono a ogni frame.
// È un oggetto mutabile e non uno stato React: nessun re-render durante lo scroll.

export const DURATION = 12; // secondi di regia = durata della registrazione dimostrativa

export const fx = {
  t: 0, // tempo di regia 0..12 (guida la camera)

  // 01 THE SPARK
  dustIn: 0, // comparsa del pulviscolo attorno alla goccia
  vortex: 0, // goccia -> vortice
  spin: 0, // fase di rotazione del vortice (radianti)
  vortexOut: 0, // il vortice si dissolve negli ingredienti

  // 02 THE INGREDIENTS
  emerge: 0, // gli ingredienti escono dal vortice
  orbit: 0, // fase orbitale degli ingredienti (radianti)
  converge: 0, // convergenza verso il centro
  metalize: 0, // ingredienti -> particelle metalliche

  // 03 THE CAN IS BORN
  toCan: 0, // il pulviscolo disegna la sagoma della lattina
  build: 0, // i frammenti si posano dal basso verso l'alto
  lid: 0, // chiusura del coperchio
  tab: 0, // linguetta
  paint: 0, // rivestimento con i colori del brand
  logo: 0, // il logo si materializza

  // 04 THE IMPACT
  canRot: 0, // rotazione della lattina (radianti)
  pulse: 0, // impulso energetico che attraversa la superficie
  crack: 0, // energia che filtra dalle giunzioni dei frammenti
  explode: 0, // separazione dei frammenti
  twist: 0, // avvitamento dei frammenti attorno all'asse (campo magnetico)
  wave: 0, // espansione dell'onda di birra
  waveOut: 0, // l'onda viene risucchiata
  immerse: 0, // la camera è dentro il liquido
  burst: 0, // gocce proiettate nello spazio
  blast: 0, // pulviscolo spinto dall'onda d'urto

  // 05 REBIRTH
  condense: 0, // condensa sul metallo
  ring: 0, // anello di particelle dorate dietro la lattina

  // 06 FINAL HERO
  beam: 0, // fascio di luce che attraversa il metallo
};

export type Fx = typeof fx;

// Puntatore normalizzato (-1..1). `x/y` è il valore grezzo, `sx/sy` quello smorzato usato dalla scena.
export const pointer = { x: 0, y: 0, sx: 0, sy: 0, active: false };

// Tempo ambientale (solo moto secondario: riflessi del liquido, scintillio). Congelabile per le catture.
export const ambient = { time: 0, frozen: false };

// Profilo di qualità deciso una volta al mount.
export type Quality = {
  mobile: boolean;
  reducedMotion: boolean;
  dust: number;
  droplets: number;
  dropletDetail: number;
  hops: number;
  malt: number;
  fragAround: number;
  fragSub: number;
  waveSegments: [number, number];
  labelWidth: number;
  condensation: number;
  bloom: boolean;
  dpr: [number, number];
};

export function detectQuality(): Quality {
  const mobile =
    typeof window !== 'undefined' &&
    (window.matchMedia('(max-width: 820px)').matches || window.matchMedia('(pointer: coarse)').matches);
  const reducedMotion =
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (mobile) {
    return {
      mobile,
      reducedMotion,
      dust: 2200,
      droplets: 220,
      dropletDetail: 1,
      hops: 22,
      malt: 70,
      fragAround: 18,
      fragSub: 4,
      waveSegments: [112, 80],
      labelWidth: 1536,
      condensation: 220,
      bloom: false,
      dpr: [1, 1.5],
    };
  }
  return {
    mobile,
    reducedMotion,
    dust: 7000,
    droplets: 700,
    dropletDetail: 2,
    hops: 54,
    malt: 190,
    fragAround: 22,
    fragSub: 5,
    waveSegments: [224, 160],
    labelWidth: 3072,
    condensation: 560,
    bloom: true,
    dpr: [1, 1.75],
  };
}
