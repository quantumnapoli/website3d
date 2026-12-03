import * as THREE from 'three';

// Lattina da 440 ml in proporzioni reali (Ø 66 mm × 157 mm): raggio 0.5, altezza 2.36 unità.
export const CAN = {
  R: 0.5,
  H: 2.36,
  printY0: 0.1, // inizio della stampa (sopra lo smusso della base)
  printY1: 2.2, // fine della stampa (sotto il collo)
};
export const PRINT_H = CAN.printY1 - CAN.printY0;

// Profilo esterno (raggio, quota) dal centro della base concava fino al collo.
const BODY_PROFILE: [number, number][] = [
  [0.0, 0.105], // cupola concava della base
  [0.12, 0.098],
  [0.24, 0.07],
  [0.32, 0.03],
  [0.352, 0.008],
  [0.372, 0.0], // anello d'appoggio
  [0.392, 0.008],
  [0.408, 0.03],
  [0.44, 0.085], // smusso
  [0.475, 0.135],
  [0.494, 0.175],
  [0.5, 0.22], // inizio del corpo cilindrico
  [0.5, 1.0],
  [0.5, 1.93], // fine del corpo, inizio spalla
  [0.497, 1.975],
  [0.484, 2.03],
  [0.458, 2.09],
  [0.432, 2.14],
  [0.412, 2.19],
  [0.402, 2.24], // collo
  [0.4, 2.275],
];

// Aggraffatura (bordo metallico superiore): sale all'esterno, gira e scende nella svasatura interna.
const SEAM_PROFILE: [number, number][] = [
  [0.4, 2.272],
  [0.406, 2.288],
  [0.415, 2.305],
  [0.4175, 2.325],
  [0.4135, 2.343],
  [0.404, 2.355],
  [0.393, 2.36],
  [0.383, 2.354],
  [0.3785, 2.338],
  [0.377, 2.315],
  [0.376, 2.298],
];

// Coperchio: gola perimetrale, pannello rialzato.
const LID_PROFILE: [number, number][] = [
  [0.376, 2.3],
  [0.37, 2.287],
  [0.357, 2.281],
  [0.343, 2.286],
  [0.331, 2.296],
  [0.318, 2.3],
  [0.2, 2.3],
  [0.0, 2.3],
];

type Sample = { r: number; y: number; nr: number; ny: number };

/** Profilo ricampionato per lunghezza d'arco: at(s) con s in 0..1. */
function arcProfile(points: [number, number][], samples = 900) {
  const curve = new THREE.CatmullRomCurve3(
    points.map(([r, y]) => new THREE.Vector3(r, y, 0)),
    false,
    'centripetal',
  );
  const pts = curve.getSpacedPoints(samples);
  const len: number[] = [0];
  for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + pts[i].distanceTo(pts[i - 1]));
  const total = len[len.length - 1];
  const at = (s: number): Sample => {
    const f = THREE.MathUtils.clamp(s, 0, 1) * samples;
    const i = Math.min(samples - 1, Math.floor(f));
    const k = f - i;
    const a = pts[i];
    const b = pts[i + 1];
    const r = Math.max(0, a.x + (b.x - a.x) * k);
    const y = a.y + (b.y - a.y) * k;
    // normale esterna = tangente ruotata di -90°
    const i0 = Math.max(0, i - 1);
    const i1 = Math.min(samples, i + 2);
    const tx = pts[i1].x - pts[i0].x;
    const ty = pts[i1].y - pts[i0].y;
    const l = Math.hypot(tx, ty) || 1;
    return { r, y, nr: ty / l, ny: -tx / l };
  };
  /** primo s in cui la quota supera y (dopo l'anello d'appoggio) */
  const sAtY = (y: number, from = 0) => {
    for (let i = Math.floor(from * samples); i <= samples; i++) if (pts[i].y >= y) return i / samples;
    return 1;
  };
  /** s del punto più basso (anello d'appoggio) */
  let low = 0;
  for (let i = 0; i <= samples; i++) if (pts[i].y < pts[low].y) low = i;
  return { at, sAtY, total, sLow: low / samples };
}

/**
 * Superficie della lattina (base concava, corpo, spalla, collo) come solido di rotazione.
 * UV: u = giro (fronte al centro, la texture ripete), v = altezza della stampa.
 */
export function buildBodyGeometry(around: number): THREE.BufferGeometry {
  const prof = arcProfile(BODY_PROFILE);
  const sBody0 = prof.sAtY(0.22, prof.sLow);
  const sBody1 = prof.sAtY(1.93, prof.sLow);
  // righe fitte dove il profilo curva (base e spalla), poche sul cilindro
  const rows: number[] = [];
  const push = (a: number, b: number, n: number, includeEnd: boolean) => {
    for (let i = 0; i < n + (includeEnd ? 1 : 0); i++) rows.push(a + ((b - a) * i) / n);
  };
  push(0, sBody0, 26, false);
  push(sBody0, sBody1, 4, false);
  push(sBody1, 1, 22, true);

  const pos: number[] = [];
  const nor: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (let j = 0; j < rows.length; j++) {
    const p = prof.at(rows[j]);
    for (let i = 0; i <= around; i++) {
      const a = i / around;
      const phi = a * Math.PI * 2;
      const sx = Math.sin(phi);
      const cz = Math.cos(phi);
      pos.push(p.r * sx, p.y - CAN.H / 2, p.r * cz);
      const l = Math.hypot(p.nr, p.ny) || 1;
      nor.push((p.nr / l) * sx, p.ny / l, (p.nr / l) * cz);
      uv.push(a + 0.5, (p.y - CAN.printY0) / PRINT_H);
    }
  }
  const w = around + 1;
  for (let j = 0; j < rows.length - 1; j++) {
    for (let i = 0; i < around; i++) {
      const a = j * w + i;
      const b = a + 1;
      const c = a + w;
      const d = c + 1;
      idx.push(a, b, c, b, d, c);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(idx);
  geometry.computeBoundingSphere();
  return geometry;
}

const lathe = (profile: [number, number][], segments: number, samples: number) => {
  const prof = arcProfile(profile, samples);
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= samples; i++) {
    const p = prof.at(i / samples);
    pts.push(new THREE.Vector2(p.r, p.y - CAN.H / 2));
  }
  return new THREE.LatheGeometry(pts, segments);
};

/** Bordo aggraffato, coperchio, incisione dell'apertura, linguetta e rivetto. */
export function buildLidGeometries(segments: number) {
  const seam = lathe(SEAM_PROFILE, segments, 44);
  const lid = lathe(LID_PROFILE, segments, 40);
  const top = 2.3 - CAN.H / 2;

  // incisione dell'apertura: ovale leggermente a goccia verso il fronte
  const scorePts: THREE.Vector3[] = [];
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    const k = 1 + 0.16 * Math.cos(a); // più larga verso il bordo
    scorePts.push(new THREE.Vector3(Math.sin(a) * 0.118 * k, top + 0.0015, 0.135 + Math.cos(a) * 0.118));
  }
  const score = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(scorePts, true), 96, 0.0038, 6, true);

  // linguetta: anello allungato con foro per il dito, estruso e smussato
  const stadium = (hw: number, z0: number, z1: number, path: THREE.Shape | THREE.Path) => {
    path.moveTo(-hw, z0 + hw);
    path.lineTo(-hw, z1 - hw);
    path.absarc(0, z1 - hw, hw, Math.PI, 0, true);
    path.lineTo(hw, z0 + hw);
    path.absarc(0, z0 + hw, hw, 0, Math.PI, true);
  };
  const shape = new THREE.Shape();
  stadium(0.082, -0.215, 0.075, shape);
  const hole = new THREE.Path();
  stadium(0.047, -0.182, -0.07, hole);
  shape.holes.push(hole);
  const tab = new THREE.ExtrudeGeometry(shape, {
    depth: 0.009,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.005,
    bevelSegments: 3,
    curveSegments: 20,
  });
  // dal piano XY al piano del coperchio: l'asse lungo guarda verso il retro, l'apertura verso il fronte
  tab.rotateX(Math.PI / 2);
  tab.rotateX(-0.045); // l'estremità col foro è leggermente sollevata
  tab.translate(0, top + 0.02, 0.03);

  const rivet = new THREE.SphereGeometry(0.031, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2);
  rivet.scale(1, 0.5, 1);
  rivet.translate(0, top + 0.014, 0.062);

  return { seam, lid, score, tab, rivet, top };
}

export type CanGeometry = ReturnType<typeof buildLidGeometries> & { body: THREE.BufferGeometry };

// Una sola geometria per livello di dettaglio, condivisa da tutte le lattine della pagina.
const geometries = new Map<number, CanGeometry>();

export function getCanGeometry(segments: number): CanGeometry {
  let g = geometries.get(segments);
  if (!g) {
    g = { body: buildBodyGeometry(segments), ...buildLidGeometries(segments) };
    geometries.set(segments, g);
  }
  return g;
}
