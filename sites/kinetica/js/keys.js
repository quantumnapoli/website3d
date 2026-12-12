// KINETICA — chiavi della camera, battuta per battuta.
// at: [battuta, progresso locale]; room: sala nelle cui coordinate sono scritte pos e target;
// up: verticale (default quello della sala; 'a+b' = media di due sale, [x, y, z] = vettore locale);
// m: variante per il formato verticale; par: parallasse del puntatore; shift: decentramento verticale del quadro
// (formato verticale); ox: decentramento orizzontale (formato largo: il soggetto lascia spazio alla didascalia).
// I varchi sono al centro delle chiavi di confine (progresso 1 di una battuta = metà del passaggio).
export const KEYS = [
  // ——— 00 Ingresso: campo lungo, orbita verso destra, uscita dal varco di fondo ———
  { at: ['hero', 0], room: 'hall', pos: [-4.5, 4.4, 27], target: [-7.4, 6.6, 0], fov: 36, hold: true,
    m: { pos: [0, 9.5, 31], target: [0, 4.2, 0], fov: 40 } },
  { at: ['hero', 0.3], room: 'hall', pos: [8, 5.6, 20], target: [0, 6.6, 0], fov: 38, ox: 0.12,
    m: { pos: [5, 8.5, 25], target: [0, 5, 0], fov: 40 } },
  { at: ['hero', 0.56], room: 'hall', pos: [15, 8, 8], target: [0, 6.6, 0], fov: 40, ox: 0.14,
    m: { pos: [15, 9, 7], target: [0, 5.2, 0], fov: 42 } },
  { at: ['hero', 0.78], room: 'hall', pos: [12, 5.6, -9.5], target: [0, 6.2, -2.5], fov: 42, ox: 0.1 },
  { at: ['hero', 0.92], room: 'hall', pos: [1.8, 3.7, -13.5], target: [0, 3.5, -26], fov: 44 },
  { at: ['hero', 1], room: 'hall', pos: [0, 3.5, -24], target: [0, 3.5, -36], fov: 46, up: 'hall+infinity' },

  // ——— 01 Infinity: ingresso frontale, quarto d'orbita, discesa nel foro del pavimento ———
  { at: ['infinity', 0.13], room: 'infinity', pos: [0, 3.7, 8.2], target: [0, 5.7, 0], fov: 44 },
  { at: ['infinity', 0.45], room: 'infinity', pos: [7.6, 5.2, 4.4], target: [0, 6, 0], fov: 42, ox: 0.13,
    m: { pos: [8.6, 6, 6.4], target: [0, 5, 0], fov: 44 } },
  { at: ['infinity', 0.7], room: 'infinity', pos: [6.4, 8.6, -4.6], target: [0, 4.6, -2.5], fov: 44, ox: 0.1 },
  { at: ['infinity', 0.88], room: 'infinity', pos: [0.6, 8.2, -6.2], target: [0, 0, -6.4], fov: 48, up: [0, 0, -1] },
  { at: ['infinity', 1], room: 'infinity', pos: [0, -4.5, -6.4], target: [0, -14, -6.4], fov: 48, up: [0, 0, -1] },

  // ——— 02 Gravity: tre quarti d'orbita attorno alla nuvola, uscita dal varco di destra ———
  { at: ['gravity', 0.12], room: 'gravity', pos: [0, 3.5, 9], target: [0, 5.6, 0], fov: 44 },
  { at: ['gravity', 0.32], room: 'gravity', pos: [-7.6, 5.2, 5.6], target: [0, 6, 0], fov: 44, ox: 0.13,
    m: { pos: [-8.6, 6, 7.4], target: [0, 5, 0], fov: 46 } },
  { at: ['gravity', 0.52], room: 'gravity', pos: [-7.8, 6.6, -5.6], target: [0, 6, 0], fov: 44, ox: 0.13 },
  { at: ['gravity', 0.72], room: 'gravity', pos: [1.6, 5.4, -8.8], target: [0, 6, 0], fov: 44, ox: 0.12 },
  { at: ['gravity', 0.87], room: 'gravity', pos: [6.6, 4, -4.6], target: [12, 3.3, -0.4], fov: 44 },
  { at: ['gravity', 0.94], room: 'gravity', pos: [8.4, 3.2, -0.5], target: [18, 3, 0], fov: 46 },
  { at: ['gravity', 1], room: 'gravity', pos: [14.5, 3, 0], target: [24, 3, 0], fov: 46 },

  // ——— 03 Reflection: sguardo radente negli specchi, poi lo specchio convesso, uscita in fondo ———
  { at: ['reflection', 0.13], room: 'reflection', pos: [0, 3.5, 8.6], target: [0, 4.6, 0], fov: 46 },
  { at: ['reflection', 0.36], room: 'reflection', pos: [4.9, 4.4, 5.6], target: [-8, 4.6, -1.6], fov: 46, ox: 0.08,
    m: { pos: [5.2, 4.8, 7], target: [-8, 4, -1], fov: 48 } },
  { at: ['reflection', 0.6], room: 'reflection', pos: [5.3, 5, -1.4], target: [-9, 4.4, 1.6], fov: 46, ox: 0.08 },
  { at: ['reflection', 0.8], room: 'reflection', pos: [-1.6, 4.7, -4.4], target: [-5.9, 5.4, -11], fov: 44 },
  { at: ['reflection', 0.93], room: 'reflection', pos: [0, 3.2, -8.4], target: [0, 3, -20], fov: 46 },
  { at: ['reflection', 1], room: 'reflection', pos: [0, 3, -17], target: [0, 3, -27], fov: 46, up: 'reflection+impossible' },

  // ——— 04 Impossible Space: vista di lato (frammenti sparsi), punto esatto, poi il verticale ruota ———
  { at: ['impossible', 0.12], room: 'impossible', pos: [0, 4.2, 11.2], target: [0, 5.6, 0], fov: 44 },
  { at: ['impossible', 0.3], room: 'impossible', pos: [-2.7, 4.6, 8.8], target: [0.8, 6, -2], fov: 44 },
  { at: ['impossible', 0.47], room: 'impossible', pos: [0, 6, 5], target: [0, 6, -10], fov: 42, hold: true, par: 1.6 },
  { at: ['impossible', 0.53], room: 'impossible', pos: [0, 6, 5], target: [0, 6, -10], fov: 42, hold: true, par: 1.6 },
  { at: ['impossible', 0.65], room: 'impossible', pos: [0, 5.8, -0.6], target: [0.8, 5.4, -9], fov: 46, up: 'impossible+trace' },
  { at: ['impossible', 0.79], room: 'impossible', pos: [1.6, 4.4, -6.4], target: [9, 3.2, -8.5], fov: 46, up: 'trace' },
  { at: ['impossible', 0.91], room: 'impossible', pos: [5.4, 3.1, -8.5], target: [14, 3, -8.5], fov: 46, up: 'trace' },
  { at: ['impossible', 1], room: 'impossible', pos: [14, 3, -8.5], target: [24, 3, -8.5], fov: 46, up: 'trace' },

  // ——— 05 The Human Trace: frontale, fermo mentre si disegna, uscita a destra ———
  { at: ['trace', 0.13], room: 'trace', pos: [0, 3.7, 8.4], target: [0, 5.4, 0], fov: 44 },
  { at: ['trace', 0.36], room: 'trace', pos: [0, 5.6, 9.6], target: [0, 5.6, 0], fov: 44, hold: true, par: 0.4, ox: 0.13,
    m: { pos: [0, 5, 12], target: [0, 4.4, 0], fov: 44 } },
  { at: ['trace', 0.66], room: 'trace', pos: [0.6, 5.6, 9.4], target: [0, 5.6, 0], fov: 44, hold: true, par: 0.4, ox: 0.13,
    m: { pos: [0.4, 5, 12], target: [0, 4.4, 0], fov: 44 } },
  { at: ['trace', 0.84], room: 'trace', pos: [6, 4.6, 6.4], target: [3, 5, 0], fov: 44 },
  { at: ['trace', 0.94], room: 'trace', pos: [8.2, 3.3, 1.4], target: [18, 3, 0], fov: 46 },
  { at: ['trace', 1], room: 'trace', pos: [15.5, 3, 0], target: [25, 3, 0], fov: 46 },

  // ——— 06 Atelier: dall'ingresso laterale al fronte; la scultura resta a sinistra del pannello ———
  { at: ['create', 0.07], room: 'atelier', pos: [-8.4, 3.6, 1.6], target: [0, 5.2, 0], fov: 44 },
  { at: ['create', 0.2], room: 'atelier', pos: [-0.6, 5.4, 13.2], target: [0, 5.5, 0], fov: 40, hold: true, par: 0.5, ox: -0.13,
    m: { pos: [0, 5.2, 14.4], target: [0, 5.4, 0], fov: 40, shift: 0.11 } },
  { at: ['create', 0.84], room: 'atelier', pos: [0.8, 5.8, 13.2], target: [0, 5.5, 0], fov: 40, hold: true, par: 0.5, ox: -0.13,
    m: { pos: [0.6, 5.6, 14.4], target: [0, 5.4, 0], fov: 40, shift: 0.11 } },
  { at: ['create', 0.92], room: 'atelier', pos: [8.6, 8.4, 1.5], target: [0, 4, -3], fov: 44 },
  { at: ['create', 0.97], room: 'atelier', pos: [1.6, 9, -6], target: [0, 0, -6.4], fov: 48, up: [0, 0, -1] },
  { at: ['create', 1], room: 'atelier', pos: [0, -3.5, -6.4], target: [0, -13, -6.4], fov: 48, up: [0, 0, -1] },

  // ——— 07 Navata: discesa dal soffitto, il logo, poi la camera arretra fino allo spaccato ———
  { at: ['finale', 0.13], room: 'nave', pos: [12, 15.5, 11], target: [5, 9, -10], fov: 46 },
  { at: ['finale', 0.34], room: 'nave', pos: [0, 9.3, 15.5], target: [0, 9.6, -10], fov: 40, hold: true, par: 0.6,
    m: { pos: [0, 9.3, 44], target: [0, 9.6, -10], fov: 40 } },
  { at: ['finale', 0.5], room: 'nave', pos: [0, 9.5, 19], target: [0, 9.6, -10], fov: 40,
    m: { pos: [0, 9.5, 52], target: [0, 9.6, -10], fov: 40 } },
  { at: ['finale', 0.72], room: 'nave', pos: [9, 13, 64], target: [0, 6, -4], fov: 38, near: 1, par: 2, ox: 0.1,
    m: { pos: [9, 13, 100], target: [0, 6, -4], fov: 38, near: 1 } },
  { at: ['finale', 1], room: 'nave', pos: [118, 30, 210], target: [-22, -3, 14], fov: 33, near: 5, par: 6, hold: true, ox: 0.18,
    m: { pos: [83, 19, 167], target: [0, -7, 14], fov: 32, near: 5, shift: 0.15 } },
];
