import * as THREE from 'three';
import { rng } from './patch';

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

export type FragmentGeometry = { geometry: THREE.BufferGeometry; count: number };

/**
 * Superficie della lattina (base, corpo, spalla, collo) già suddivisa in frammenti triangolari curvi.
 * A riposo i frammenti combaciano e la superficie è liscia e continua; il vertex shader li muove
 * come corpi rigidi (assemblaggio ed esplosione) usando centro e seme del frammento.
 */
export function buildFragmentGeometry(around: number, sub: number): FragmentGeometry {
  const prof = arcProfile(BODY_PROFILE);
  const rand = rng(20261201);

  // righe più fitte dove il profilo curva (base e spalla), più larghe sul cilindro
  const sBody0 = prof.sAtY(0.22, prof.sLow);
  const sBody1 = prof.sAtY(1.93, prof.sLow);
  const rows: number[] = [];
  const push = (a: number, b: number, n: number, includeEnd: boolean) => {
    for (let i = 0; i < n + (includeEnd ? 1 : 0); i++) rows.push(a + ((b - a) * i) / n);
  };
  push(0, sBody0, 5, false);
  push(sBody0, sBody1, 11, false);
  push(sBody1, 1, 4, true);
  const NS = rows.length - 1;
  const NA = around;

  // griglia nello spazio parametrico (giro, arco) con vertici perturbati: schegge irregolari
  const ga: number[][] = [];
  const gs: number[][] = [];
  for (let i = 0; i < NA; i++) {
    ga.push([]);
    gs.push([]);
    for (let j = 0; j <= NS; j++) {
      const edge = j === 0 || j === NS;
      const gapDown = j > 0 ? rows[j] - rows[j - 1] : 0;
      const gapUp = j < NS ? rows[j + 1] - rows[j] : 0;
      const gap = Math.min(gapDown || gapUp, gapUp || gapDown);
      ga[i].push((i + (rand() - 0.5) * 0.62) / NA);
      gs[i].push(edge ? rows[j] : rows[j] + (rand() - 0.5) * 0.6 * gap);
    }
  }
  const A = (i: number, j: number) => (i < NA ? ga[i][j] : ga[i - NA][j] + 1);
  const S = (i: number, j: number) => gs[i % NA][j];

  const pos: number[] = [];
  const nor: number[] = [];
  const uv: number[] = [];
  const center: number[] = [];
  const seed: number[] = [];
  const frag: number[] = [];
  const bary: number[] = [];

  const surface = (a: number, s: number, outP: THREE.Vector3, outN: THREE.Vector3) => {
    const p = prof.at(s);
    const phi = a * Math.PI * 2;
    const sx = Math.sin(phi);
    const cz = Math.cos(phi);
    outP.set(p.r * sx, p.y - CAN.H / 2, p.r * cz);
    outN.set(p.nr * sx, p.ny, p.nr * cz).normalize();
    return p;
  };

  const P = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const N = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const Y = [0, 0, 0];
  const C = new THREE.Vector3();
  const CN = new THREE.Vector3();
  const e1 = new THREE.Vector3();
  const e2 = new THREE.Vector3();
  const fn = new THREE.Vector3();
  let count = 0;

  const addFragment = (tri: [number, number][]) => {
    const ca = (tri[0][0] + tri[1][0] + tri[2][0]) / 3;
    const cs = (tri[0][1] + tri[1][1] + tri[2][1]) / 3;
    const cp = surface(ca, cs, C, CN);
    const sd = [rand(), rand(), rand(), rand()];
    const hNorm = cp.y / CAN.H;
    const param = (u: number, v: number): [number, number, number, number, number] => {
      const w = 1 - u - v;
      return [
        tri[0][0] * w + tri[1][0] * u + tri[2][0] * v,
        tri[0][1] * w + tri[1][1] * u + tri[2][1] * v,
        w,
        u,
        v,
      ];
    };
    const emit = (q: [number, number, number, number, number][]) => {
      for (let k = 0; k < 3; k++) Y[k] = surface(q[k][0], q[k][1], P[k], N[k]).y;
      // verso coerente con la normale esterna
      e1.subVectors(P[1], P[0]);
      e2.subVectors(P[2], P[0]);
      fn.crossVectors(e1, e2);
      const flip = fn.dot(N[0]) + fn.dot(N[1]) + fn.dot(N[2]) < 0;
      const order = flip ? [0, 2, 1] : [0, 1, 2];
      for (const k of order) {
        pos.push(P[k].x, P[k].y, P[k].z);
        nor.push(N[k].x, N[k].y, N[k].z);
        // u: giro (non riavvolto, la texture ripete) con il fronte al centro; v: altezza della stampa
        uv.push(q[k][0] + 0.5, (Y[k] - CAN.printY0) / PRINT_H);
        center.push(C.x, C.y, C.z);
        seed.push(sd[0], sd[1], sd[2], sd[3]);
        frag.push(hNorm, count);
        bary.push(q[k][2], q[k][3], q[k][4]);
      }
    };
    for (let i = 0; i < sub; i++) {
      for (let j = 0; j < sub - i; j++) {
        const u0 = i / sub;
        const v0 = j / sub;
        const u1 = (i + 1) / sub;
        const v1 = (j + 1) / sub;
        emit([param(u0, v0), param(u1, v0), param(u0, v1)]);
        if (j < sub - i - 1) emit([param(u1, v0), param(u1, v1), param(u0, v1)]);
      }
    }
    count++;
  };

  for (let i = 0; i < NA; i++) {
    for (let j = 0; j < NS; j++) {
      const p00: [number, number] = [A(i, j), S(i, j)];
      const p10: [number, number] = [A(i + 1, j), S(i + 1, j)];
      const p01: [number, number] = [A(i, j + 1), S(i, j + 1)];
      const p11: [number, number] = [A(i + 1, j + 1), S(i + 1, j + 1)];
      if (rand() > 0.5) {
        addFragment([p00, p10, p11]);
        addFragment([p00, p11, p01]);
      } else {
        addFragment([p00, p10, p01]);
        addFragment([p10, p11, p01]);
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setAttribute('aCenter', new THREE.Float32BufferAttribute(center, 3));
  geometry.setAttribute('aSeed', new THREE.Float32BufferAttribute(seed, 4));
  geometry.setAttribute('aFrag', new THREE.Float32BufferAttribute(frag, 2));
  geometry.setAttribute('aBary', new THREE.Float32BufferAttribute(bary, 3));
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 12);
  return { geometry, count };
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

/** Punto casuale sulla superficie stampata del corpo (per pulviscolo e condensa). */
export function sampleCanSurface(rand: () => number, yMin = 0.03, yMax = 2.34) {
  const prof = getBodyProfile();
  let p: Sample;
  let guard = 0;
  do {
    p = prof.at(prof.sLow + rand() * (1 - prof.sLow));
    guard++;
  } while ((p.y < yMin || p.y > yMax) && guard < 20);
  const phi = rand() * Math.PI * 2;
  return {
    position: new THREE.Vector3(Math.sin(phi) * p.r, p.y - CAN.H / 2, Math.cos(phi) * p.r),
    normal: new THREE.Vector3(Math.sin(phi) * p.nr, p.ny, Math.cos(phi) * p.nr).normalize(),
  };
}

let cachedProfile: ReturnType<typeof arcProfile> | null = null;
function getBodyProfile() {
  if (!cachedProfile) cachedProfile = arcProfile(BODY_PROFILE);
  return cachedProfile;
}
