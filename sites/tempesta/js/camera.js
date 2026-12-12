// TEMPESTA — regia della camera. Il mondo è in metri e la camera avanza verso −z: sul mare, dentro il temporale,
// sopra il vortice (con rollio), giù nell'occhio, rasoterra sulle dune, ferma sotto l'aurora, sopra le nubi
// all'alba. L'orizzonte resta sempre leggibile: è il riferimento che tiene chiaro lo spazio.
// Le chiavi a bassa quota hanno `hold` (tangente nulla): la spline non può scendere sotto la quota dichiarata.
// Le chiavi `m` sono la regia per il telefono in verticale: più cielo, orizzonte più basso, campo più largo.
import { CameraRig } from '../_shared/engine/vol3/index.js';

export function createCamera(camera, timeline) {
  const at = (id, local) => { const [a, b] = timeline.range(id); return a + (b - a) * local; };
  const keys = [
    // hero: a pelo d'acqua, la cella temporalesca in fondo; si avanza piano
    { p: at('hero', 0), hold: true, pos: [0, 7, 0], target: [40, 60, -800], fov: 40, m: { target: [10, 150, -800], fov: 44 } },
    { p: at('hero', 1), hold: true, pos: [0, 13, -650], target: [40, 78, -1500], fov: 40, m: { target: [10, 175, -1500], fov: 44 } },
    // 1 · si sale: le nubi crescono sopra e davanti
    { p: at('oceano', 0.5), pos: [40, 150, -2300], target: [0, 430, -6000], fov: 42, m: { target: [0, 800, -6000], fov: 46 } },
    { p: at('oceano', 1), pos: [0, 300, -4600], target: [0, 560, -9000], fov: 42, m: { target: [0, 900, -9000], fov: 46 } },
    // 2 · sotto la base della nube temporalesca: mare grosso sotto, scariche davanti
    { p: at('temporale', 0.22), pos: [0, 190, -7200], target: [-200, 330, -11000], fov: 44, m: { target: [-100, 620, -11000], fov: 48 } },
    { p: at('temporale', 0.55), pos: [-150, 150, -9300], target: [200, 300, -13000], fov: 44, m: { target: [100, 600, -13000], fov: 48 } },
    { p: at('temporale', 0.82), pos: [0, 260, -10800], target: [0, 520, -14500], fov: 44, m: { target: [0, 820, -14500], fov: 48 } },
    // 3 · si sale dentro la nube e si esce sopra: il vortice dall'alto, con rollio nella virata
    { p: at('vortice', 0), pos: [200, 1300, -11600], target: [0, 2600, -15500], fov: 44 },
    { p: at('vortice', 0.12), pos: [900, 3800, -12300], target: [0, 3600, -18000], fov: 42 },
    { p: at('vortice', 0.28), pos: [2600, 9200, -13200], target: [0, 1800, -22000], fov: 40, roll: -0.05, m: { pos: [1800, 12500, -12200], target: [0, 1800, -22000], fov: 44 } },
    { p: at('vortice', 0.52), pos: [5200, 11200, -16800], target: [0, 1500, -22000], fov: 40, roll: -0.2, m: { pos: [5200, 14000, -15800], target: [0, 1500, -22000], fov: 44 } },
    { p: at('vortice', 0.74), pos: [3600, 7200, -19200], target: [0, 800, -22400], fov: 42, roll: -0.12 },
    { p: at('vortice', 0.9), pos: [700, 4300, -21500], target: [-100, 500, -23000], fov: 44, roll: -0.03 },
    // nell'occhio, quasi sul mare: davanti il muro di nubi
    { p: at('vortice', 1), hold: true, pos: [0, 600, -21700], target: [0, 560, -24000], fov: 46, m: { target: [0, 1100, -24000], fov: 50 } },
    // 4 · rasoterra: il mare diventa duna, il muro si chiude
    { p: at('sabbia', 0.1), hold: true, pos: [0, 70, -21850], target: [0, 90, -24000], fov: 46, m: { target: [0, 420, -24000], fov: 50 } },
    { p: at('sabbia', 0.34), hold: true, pos: [0, 28, -21950], target: [0, 70, -24000], fov: 44, m: { target: [0, 330, -24000], fov: 48 } },
    { p: at('sabbia', 0.7), hold: true, pos: [0, 26, -22080], target: [0, 44, -24000], fov: 44, m: { target: [0, 240, -24000], fov: 48 } },
    { p: at('sabbia', 0.9), hold: true, pos: [0, 26, -22150], target: [0, 34, -24000], fov: 44, m: { target: [0, 200, -24000], fov: 48 } },
    // 5 · notte polare: camera ferma sull'acqua, lo sguardo sale verso le tende di luce
    { p: at('aurora', 0.07), hold: true, pos: [0, 9, -22300], target: [0, 150, -24000], fov: 44, m: { target: [0, 420, -24000], fov: 48 } },
    { p: at('aurora', 0.22), hold: true, pos: [0, 6, -22400], target: [0, 330, -24000], fov: 46, m: { target: [0, 620, -24000], fov: 50 } },
    { p: at('aurora', 0.86), hold: true, pos: [0, 8, -23000], target: [60, 640, -25000], fov: 48, m: { target: [40, 1000, -25000], fov: 52 } },
    // console: mare calmo, orizzonte a metà: metà quadro al cielo, metà all'acqua
    { p: at('console', 0.12), hold: true, pos: [0, 11, -23300], target: [0, 105, -25300], fov: 42, m: { target: [0, 330, -25300], fov: 46 } },
    { p: at('console', 0.82), hold: true, pos: [0, 11, -23700], target: [0, 105, -25700], fov: 42, m: { target: [0, 330, -25700], fov: 46 } },
    // 6 · si sale attraverso lo strato e sopra: mare di nubi, sole basso di fronte
    { p: at('calma', 0.08), hold: true, pos: [0, 14, -23900], target: [0, 130, -26000], fov: 42, m: { target: [0, 360, -26000], fov: 46 } },
    { p: at('calma', 0.32), pos: [0, 760, -24500], target: [0, 1300, -28000], fov: 42 },
    { p: at('calma', 0.46), pos: [0, 2900, -24900], target: [0, 2900, -30000], fov: 42, m: { target: [0, 3300, -30000], fov: 46 } },
    { p: at('calma', 0.66), pos: [0, 3350, -25500], target: [0, 2750, -32000], fov: 42, m: { target: [0, 3250, -32000], fov: 46 } },
    { p: 1, pos: [0, 3500, -26300], target: [0, 3050, -34000], fov: 44, m: { target: [0, 3700, -34000], fov: 48 } },
  ];
  const rig = new CameraRig(camera, keys, { parallax: [0, 0], parallaxTarget: 0, fitAmount: 0.26, maxFov: 64 });
  return { rig, keys };
}
