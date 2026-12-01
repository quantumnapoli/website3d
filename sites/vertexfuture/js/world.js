// Coordinate del mondo condivise tra generatori, camera e regia (unità ≈ metri in scala).
// Un unico ambiente: origine → griglia → scavo → torre → laboratorio dei materiali → città → simbolo.

export const ORIGIN = [0, 14, 0]; // la prima particella

export const PIT = {
  terraces: [24, 21, 18], // semilati (distanza di Chebyshev) dei gradoni dello scavo
  step: 4, // profondità di ogni gradone
  floor: -12,
};

export const RAFT_TOP = -9.4; // estradosso della platea di fondazione = piede della torre

// Volumi della torre: base monumentale, tre corpi sfalsati e ruotati, due giardini pensili, coronamento.
export const BLOCKS = [
  { id: 'podium', kind: 'podium', floors: 4, fh: 5.4, w: 30, d: 30, rot: 0, off: [0, 0] },
  { id: 'A', kind: 'office', floors: 9, fh: 3.4, w: 19, d: 19, rot: 0, off: [0, 0], brace: 'z' },
  { id: 'SG1', kind: 'garden', floors: 1, fh: 5.2, w: 19, d: 19, rot: 0, off: [0, 0], terrace: [1, 0] },
  { id: 'B', kind: 'office', floors: 9, fh: 3.4, w: 17, d: 16, rot: 0.105, off: [1.2, -0.8], brace: 'x' },
  { id: 'SG2', kind: 'garden', floors: 1, fh: 5.2, w: 17, d: 16, rot: 0.105, off: [1.2, -0.8], terrace: [-1, 0] },
  { id: 'C', kind: 'office', floors: 7, fh: 3.4, w: 13.5, d: 13.5, rot: 0.21, off: [-0.6, 0.6], brace: 'z' },
  { id: 'crown', kind: 'crown', floors: 3, fh: 3.4, w: 13.5, d: 13.5, rot: 0.21, off: [-0.6, 0.6] },
];

// quota di base di ogni blocco e indice globale del piano
let y = RAFT_TOP, f = 0;
for (const b of BLOCKS) { b.y0 = y; b.f0 = f; y += b.floors * b.fh; f += b.floors; b.y1 = y; }
export const TOWER_TOP = y; // sommità del coronamento
export const TOWER_FLOORS = f;
export const MAST_TOP = TOWER_TOP + 16;

export const blockById = (id) => BLOCKS.find((b) => b.id === id);

/** Da coordinate locali di un blocco (x lungo w, z lungo d) a coordinate mondo. */
export function blockToWorld(b, x, yy, z, out = [0, 0, 0]) {
  const c = Math.cos(b.rot), s = Math.sin(b.rot);
  out[0] = b.off[0] + x * c + z * s;
  out[1] = yy;
  out[2] = b.off[1] - x * s + z * c;
  return out;
}

// Ingresso nella struttura (capitolo 04): facciata +z del corpo B, quinto piano del corpo.
export const ENTRY_FLOOR = 4;
const B = blockById('B');
export const ENTRY_Y = B.y0 + ENTRY_FLOOR * B.fh + B.fh * 0.44;
export const ENTRY_U = 1.85; // tra due pilastri perimetrali
export const ENTRY = blockToWorld(B, ENTRY_U, ENTRY_Y, B.d / 2 + 0.4);
export const ENTRY_N = [Math.sin(B.rot), 0, Math.cos(B.rot)]; // normale uscente della facciata
export const ENTRY_T = [Math.cos(B.rot), 0, -Math.sin(B.rot)]; // tangente lungo la facciata
export const EXPLODE_REF = B.f0 + ENTRY_FLOOR; // piano di riferimento dell'esploso

// Laboratorio dei materiali (capitolo 05): davanti alla torre, lungo l'asse +x.
export const LAB = [14, 64, 40];
export const STATIONS = {
  steel: [37, 64.2, 33],
  concrete: [53, 63.8, 50],
  glass: [71, 64.4, 40],
};

export const CITY = { pitch: 52, street: 12, plaza: 34 };
