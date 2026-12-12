// KINETICA — dati della galleria: palette, sale, varchi e disposizione nello spazio.
// Ogni sala è una scatola in coordinate locali (pavimento a y = 0, centro in x = z = 0). I varchi collegano
// due sale: la seconda viene orientata in modo che le due aperture coincidano, con una torsione attorno all'asse
// del passaggio. È questa torsione a rendere la galleria "impossibile": il pavimento di una sala è la parete
// della successiva, e la camera segue il verticale della sala in cui si trova.
import * as THREE from 'three';

// Colori in lineare (il target di scena è HDR lineare; la conversione in sRGB la fa la passata finale).
export const C = {
  ivory: new THREE.Color().setRGB(0.905, 0.88, 0.823),
  floor: new THREE.Color().setRGB(0.47, 0.458, 0.435),
  graphite: new THREE.Color().setRGB(0.0106, 0.0116, 0.013),
  vermilion: new THREE.Color().setRGB(0.791, 0.0423, 0.013),
  steel: new THREE.Color().setRGB(0.6, 0.625, 0.655),
};
export const HEX = { ivory: '#f4f1ea', graphite: '#1b1c1e', vermilion: '#e63a1e', steel: '#b9bec4' };

// size: larghezza (x), altezza (y), profondità (z). beat: id della battuta in cui la sala è protagonista.
export const ROOMS = [
  { id: 'hall', beat: 'hero', no: '00', size: [34, 15, 34] },
  { id: 'infinity', beat: 'infinity', no: '01', size: [20, 12, 20] },
  { id: 'gravity', beat: 'gravity', no: '02', size: [22, 12, 22] },
  // openings: finestre nelle pareti laterali, chiuse dai due specchi affacciati
  { id: 'reflection', beat: 'reflection', no: '03', size: [18, 10, 22], openings: [
    { wall: 'left', center: [-9, 4.6, 0], w: 14, h: 7 },
    { wall: 'right', center: [9, 4.6, 0], w: 14, h: 7 },
  ] },
  { id: 'impossible', beat: 'impossible', no: '04', size: [18, 12, 26] },
  { id: 'trace', beat: 'trace', no: '05', size: [22, 12, 20] },
  { id: 'atelier', beat: 'create', no: '06', size: [22, 12, 22] },
  { id: 'nave', beat: 'finale', no: '07', size: [50, 21, 36] },
];

// Varchi: a/b sale, aw/bw parete (back, front, left, right, floor, ceil), au/bu posizione dell'apertura sulla
// parete (uno scostamento per le pareti verticali, [x, z] per pavimento e soffitto), door lato del varco quadrato,
// gap lunghezza del passaggio, twist torsione in gradi attorno all'asse del passaggio.
export const LINKS = [
  { a: 'hall', aw: 'back', au: 0, b: 'infinity', bw: 'front', bu: 0, door: 7, gap: 14, twist: -90 },
  { a: 'infinity', aw: 'floor', au: [0, -6.4], b: 'gravity', bw: 'front', bu: 0, door: 6, gap: 9, twist: 0 },
  { a: 'gravity', aw: 'right', au: 0, b: 'reflection', bw: 'front', bu: 0, door: 6, gap: 7, twist: 0 },
  { a: 'reflection', aw: 'back', au: 0, b: 'impossible', bw: 'front', bu: 0, door: 6, gap: 12, twist: 90 },
  { a: 'impossible', aw: 'right', au: -8.5, b: 'trace', bw: 'front', bu: 0, door: 6, gap: 10, twist: -90 },
  { a: 'trace', aw: 'right', au: 0, b: 'atelier', bw: 'left', bu: 0, door: 6, gap: 9, twist: 0 },
  { a: 'atelier', aw: 'floor', au: [0, -6.4], b: 'nave', bw: 'ceil', bu: [14, 9], door: 7, gap: 7, twist: 0 },
];

const V = (x, y, z) => new THREE.Vector3(x, y, z);

/** Sistema di riferimento di un varco in coordinate della sala: origine al centro, z verso l'esterno, y "alto". */
export function doorFrame(room, wall, u, s) {
  const [w, h, d] = room.size;
  let o, out, up;
  if (wall === 'back') { o = V(u, s / 2, -d / 2); out = V(0, 0, -1); up = V(0, 1, 0); }
  else if (wall === 'front') { o = V(u, s / 2, d / 2); out = V(0, 0, 1); up = V(0, 1, 0); }
  else if (wall === 'left') { o = V(-w / 2, s / 2, u); out = V(-1, 0, 0); up = V(0, 1, 0); }
  else if (wall === 'right') { o = V(w / 2, s / 2, u); out = V(1, 0, 0); up = V(0, 1, 0); }
  else if (wall === 'floor') { o = V(u[0], 0, u[1]); out = V(0, -1, 0); up = V(0, 0, -1); }
  else { o = V(u[0], h, u[1]); out = V(0, 1, 0); up = V(0, 0, -1); }
  const x = new THREE.Vector3().crossVectors(up, out);
  const m = new THREE.Matrix4().makeBasis(x, up, out).setPosition(o);
  return { origin: o, out, up, matrix: m, wall, size: s };
}

/** Calcola la matrice mondo di ogni sala a partire dalla prima (identità) seguendo i varchi. */
export function layout() {
  const rooms = ROOMS.map((r, index) => ({
    ...r, index, matrix: new THREE.Matrix4(), doors: [], up: V(0, 1, 0), quat: new THREE.Quaternion(),
    openings: (r.openings || []).map((o) => ({ ...o, center: V(...o.center) })),
  }));
  const byId = Object.fromEntries(rooms.map((r) => [r.id, r]));
  const flip = new THREE.Matrix4().makeRotationY(Math.PI);
  const links = LINKS.map((l, index) => {
    const A = byId[l.a], B = byId[l.b];
    const da = doorFrame(A, l.aw, l.au, l.door), db = doorFrame(B, l.bw, l.bu, l.door);
    const tw = THREE.MathUtils.degToRad(l.twist);
    // M_B = M_A · D_A · T(0, 0, gap) · Rz(twist) · Ry(π) · D_B⁻¹
    B.matrix.copy(A.matrix).multiply(da.matrix)
      .multiply(new THREE.Matrix4().makeTranslation(0, 0, l.gap))
      .multiply(new THREE.Matrix4().makeRotationZ(tw))
      .multiply(flip)
      .multiply(db.matrix.clone().invert());
    A.doors.push(da); B.doors.push(db);
    // il passaggio vive nel riferimento del varco di A
    const frame = new THREE.Matrix4().copy(A.matrix).multiply(da.matrix);
    return { ...l, index, A, B, da, db, twist: tw, frame };
  });
  rooms.forEach((r) => {
    r.quat.setFromRotationMatrix(r.matrix);
    r.up.set(0, 1, 0).applyQuaternion(r.quat).normalize();
    r.center = V(0, r.size[1] / 2, 0).applyMatrix4(r.matrix);
  });
  return { rooms, links, byId };
}
