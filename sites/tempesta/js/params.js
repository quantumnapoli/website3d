// TEMPESTA — i parametri del simulatore.
//
// Un solo insieme W descrive l'atmosfera. Lo scroll lo interpola tra preset (presetTrack: funzione pura di p,
// quindi reversibile); la console agisce sugli stessi sei parametri:  W = mix(parametri dello scroll, parametri
// dell'utente, console attiva). Non esistono due scene: la console e il racconto muovono le stesse manopole.
import { presetTrack, lerp, damp, clamp01 } from '../_shared/engine/vol3/index.js';

/** I sei parametri della console (gli stessi che lo scroll interpola). */
export const SIX = ['wind', 'cloud', 'precip', 'turb', 'light', 'elec'];

export const PRESETS = {
  calma: { wind: 0.08, cloud: 0.2, precip: 0, turb: 0.12, light: 0.62, elec: 0 },
  tempesta: { wind: 0.92, cloud: 0.94, precip: 0.85, turb: 0.82, light: 0.44, elec: 0.9 },
};

// posizioni fisse nel mondo (metri; la camera avanza verso −z)
export const WORLD = {
  storm: { x: 0, z: -13000, r: 6000 },    // cella temporalesca dell'hero e della battuta 2
  vortex: { x: 0, z: -22000 },             // centro del vortice (battute 3 e 4)
};

const BASE = {
  wind: 0.3,       // intensità del vento
  windDir: 0.6,    // direzione verso cui soffia (rad, 0 = verso la camera)
  cloud: 0.4,      // copertura e densità delle nubi
  precip: 0,       // precipitazioni
  turb: 0.35,      // turbolenza: bordi sfilacciati, mare incrociato, raffiche
  light: 0.58,     // luce atmosferica: 0 notte, 0.3 sole all'orizzonte, 1 sole alto
  elec: 0.3,       // attività elettrica
  sunAz: 0.62,     // azimut del sole (rad, 0 = davanti alla camera, positivo a destra)
  storm: 0.75,     // intensità della cella temporalesca
  vort: 0,         // vorticità: 0 nessun vortice, 1 vortice con occhio e bracci
  eye: 1600,       // raggio dell'occhio (m)
  dust: 0,         // polvere: il mezzo diventa ocra
  aurora: 0,
  sea: 0.32,       // altezza del mare
  surface: 0,      // 0 acqua → 1 sabbia
  base: 600,       // base dello strato di nubi (m)
  top: 5200,       // cima dello strato (m)
  tall: 0.35,      // sviluppo verticale di fondo
  thick: 1,        // moltiplicatore dell'estinzione (nubi sottili e chiare < 1)
  veil: 0,         // velo davanti alla camera (polvere fitta)
};

/** Preset lungo lo scroll: ogni chiave eredita dalla precedente e cambia solo ciò che dichiara. */
function scrollPresets(timeline) {
  const list = [];
  let cur = { ...BASE };
  const key = (id, local, values = {}) => {
    const [a, b] = timeline.range(id);
    cur = { ...cur, ...values };
    list.push({ p: a + (b - a) * local, name: `${id} ${local}`, values: cur });
  };
  // hero: tardo pomeriggio, cielo a tratti, sole basso di lato; la cella temporalesca all'orizzonte cresce
  key('hero', 0, { cloud: 0.16, light: 0.39, sunAz: 0.36, storm: 0.9, tall: 0.12 });
  key('hero', 1, { storm: 1, wind: 0.4, sea: 0.38, cloud: 0.24, elec: 0.4, tall: 0.18 });
  // 1 · oceano: l'aria sale, le nubi crescono in altezza e si chiudono
  key('oceano', 0.5, { cloud: 0.5, tall: 0.5, wind: 0.46, sea: 0.45, elec: 0.2, light: 0.39, sunAz: 0.1 });
  key('oceano', 1, { cloud: 0.7, tall: 0.8, wind: 0.6, sea: 0.6, precip: 0.15, light: 0.38, sunAz: -0.1, elec: 0.45 });
  // 2 · temporale: sotto la base della nube, sole basso che passa sotto lo strato, pioggia, mare grosso, scariche
  key('temporale', 0.22, { cloud: 0.95, tall: 1, wind: 0.88, sea: 0.92, precip: 0.85, turb: 0.82, light: 0.36, sunAz: -0.34, elec: 0.95 });
  key('temporale', 0.8, {});
  // 3 · vortice: la cella si organizza; dall'alto, bracci a spirale e un occhio, luce radente
  key('vortice', 0.1, { precip: 0.35, elec: 0.6, storm: 0.6, vort: 0.55, top: 4900, light: 0.44 });
  key('vortice', 0.26, { precip: 0, storm: 0, vort: 1, cloud: 0.5, wind: 0.7, sea: 0.6, light: 0.52, sunAz: 0.95, elec: 0.5, top: 4600, turb: 0.6 });
  key('vortice', 0.78, { elec: 0.35 });
  key('vortice', 1, { wind: 0.16, sea: 0.14, elec: 0.1, light: 0.52, turb: 0.3 });
  // 4 · sabbia: nell'occhio il mare si ferma e diventa duna; il muro scende a terra, si fa ocra e si chiude
  key('sabbia', 0.1, { elec: 0, surface: 0.02 });
  key('sabbia', 0.34, { surface: 1, sea: 0.05, dust: 1, base: 0, top: 1500, tall: 1, light: 0.43, sunAz: 0.95, wind: 0.5, turb: 0.5 });
  key('sabbia', 0.7, { eye: 300, wind: 0.92, turb: 0.8 });
  key('sabbia', 0.9, { eye: 200, veil: 1, light: 0.36 });
  // 5 · aurora: sotto il velo la sabbia torna acqua, la luce se ne va; quando il velo si apre è notte polare
  // (thick basso: le poche nubi rimaste sono veli che lasciano passare l'aurora, non sagome nere davanti alle tende)
  key('aurora', 0.07, { veil: 1, surface: 0, dust: 0, vort: 0, light: 0, cloud: 0.16, wind: 0.12, sea: 0.1, turb: 0.2, base: 700, top: 2200, tall: 0.3, thick: 0.4, eye: 1600, sunAz: 0, aurora: 0.4 });
  key('aurora', 0.22, { veil: 0, aurora: 1 });
  key('aurora', 0.86, {});
  // console: prima luce, mare calmo; la base da cui costruire una tempesta
  key('console', 0.12, { aurora: 0, light: 0.37, cloud: 0.3, wind: 0.2, sea: 0.2, sunAz: -0.3, tall: 0.45, thick: 1, turb: 0.25 });
  key('console', 0.82, {});
  // 6 · calma: un ultimo groppo che si scioglie, poi sopra le nubi, controsole
  key('calma', 0.08, { cloud: 0.62, wind: 0.5, sea: 0.45, precip: 0.3, elec: 0.25, light: 0.38, sunAz: -0.12, tall: 0.6 });
  key('calma', 0.34, { cloud: 0.56, wind: 0.14, sea: 0.12, precip: 0, elec: 0, light: 0.39, sunAz: 0, base: 900, top: 2700, tall: 0.7, thick: 0.8, turb: 0.3 });
  key('calma', 1, { cloud: 0.6, light: 0.4 });
  return list;
}

export function createParams(timeline) {
  const presets = scrollPresets(timeline);
  const sample = presetTrack(presets);
  const scroll = {};
  const W = {};
  const user = { ...PRESETS.calma };
  const state = { active: false, mix: 0 };

  /** Altezza del mare che segue il vento quando la console comanda (lo scroll la tiene separata). */
  const seaFromWind = (w) => 0.08 + 0.86 * w;

  function update(p, dt) {
    sample(p, scroll);
    state.mix = state.active ? damp(state.mix, 1, 3.2, dt) : damp(state.mix, 0, 3.2, dt);
    if (!state.active && state.mix < 0.003) state.mix = 0;
    if (state.active && state.mix > 0.997) state.mix = 1;
    const m = state.mix;
    for (const k in scroll) W[k] = scroll[k];
    if (m > 0) {
      for (const k of SIX) W[k] = lerp(scroll[k], user[k], m);
      W.sea = lerp(scroll.sea, seaFromWind(user.wind), m);
      // con la console attiva le nubi hanno lo sviluppo che la loro densità richiede
      W.tall = lerp(scroll.tall, 0.3 + 0.7 * user.cloud, m);
    }
    return W;
  }

  /** L'utente prende i comandi: i sei valori partono da quelli dello scroll, così cambia solo ciò che tocca. */
  function take() {
    if (state.active) return;
    for (const k of SIX) user[k] = clamp01(scroll[k] ?? user[k]);
    state.active = true;
  }
  function release() { state.active = false; }

  return { W, scroll, user, state, presets, update, take, release };
}
