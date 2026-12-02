// Panchine a bordo campo: due panchine coperte a guscio (telaio scuro, policarbonato trasparente, seggiolini
// avvolgenti con poggiatesta) e il tavolo del quarto uomo sulla linea di metà campo, con le aree tecniche
// tratteggiate sul prato. Lato tribuna [V: le panchine stanno davanti alla tribuna]; misure e numero di posti [S].
import * as THREE from 'three';

const LEN = 13, DEPTH = 2.1, H = 2.25, SEATS = 16;

function shellShape() {
  // profilo laterale: schiena verticale che si piega in tetto verso il campo (-z locale)
  const s = new THREE.Shape();
  const t = 0.05;
  s.moveTo(0, 0);
  s.lineTo(0, H - 0.5);
  s.quadraticCurveTo(0, H, -0.6, H);
  s.lineTo(-DEPTH, H - 0.18);
  s.lineTo(-DEPTH, H - 0.18 - t);
  s.lineTo(-0.6, H - t);
  s.quadraticCurveTo(-t, H - t, -t, H - 0.5);
  s.lineTo(-t, 0);
  s.closePath();
  return s;
}

function bench(mats) {
  const g = new THREE.Group();
  // pedana
  const floor = new THREE.Mesh(new THREE.BoxGeometry(LEN + 0.4, 0.12, DEPTH + 0.2), mats.floor);
  floor.position.set(0, 0.06, -DEPTH / 2);
  g.add(floor);
  // guscio trasparente estruso lungo x
  const sg = new THREE.ExtrudeGeometry(shellShape(), { depth: LEN, bevelEnabled: false, curveSegments: 16 });
  sg.rotateY(-Math.PI / 2); sg.translate(LEN / 2, 0.12, 0);
  // dopo la rotazione il profilo (x locale della forma) va lungo -z: il tetto sporge verso il campo
  const shell = new THREE.Mesh(sg, mats.glass);
  shell.renderOrder = 2;
  g.add(shell);
  // telaio: montanti e fianchi
  for (const x of [-LEN / 2, -LEN / 6, LEN / 6, LEN / 2]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, H, 0.08), mats.frame);
    post.position.set(x, H / 2 + 0.12, -0.04);
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, DEPTH), mats.frame);
    beam.position.set(x, H + 0.05, -DEPTH / 2 + 0.05); beam.rotation.x = -0.09;
    g.add(post, beam);
  }
  const side = new THREE.Mesh(new THREE.ShapeGeometry(shellShape()), mats.glassSide);
  for (const sx of [-1, 1]) {
    const s = side.clone(); s.rotation.y = -Math.PI / 2; s.position.set(sx * LEN / 2, 0.12, 0); g.add(s);
  }
  // seggiolini avvolgenti con poggiatesta, in un solo InstancedMesh
  const parts = [];
  const seat = new THREE.BoxGeometry(0.5, 0.1, 0.5); seat.translate(0, 0.5, -0.45); parts.push(seat);
  const back = new THREE.BoxGeometry(0.5, 0.85, 0.12); back.translate(0, 0.95, -0.22); parts.push(back);
  const wing = new THREE.BoxGeometry(0.06, 0.5, 0.45);
  for (const sx of [-1, 1]) { const w = wing.clone(); w.translate(sx * 0.27, 0.78, -0.4); parts.push(w); }
  const merged = new THREE.BufferGeometry();
  const pos = [], nor = [];
  for (const p0 of parts) { const p = p0.toNonIndexed(); pos.push(...p.attributes.position.array); nor.push(...p.attributes.normal.array); }
  merged.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  merged.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  const seats = new THREE.InstancedMesh(merged, mats.seat, SEATS);
  const m = new THREE.Matrix4();
  const step = (LEN - 0.6) / SEATS;
  for (let i = 0; i < SEATS; i++) { m.makeTranslation(-LEN / 2 + 0.3 + step * (i + 0.5), 0.12, 0); seats.setMatrixAt(i, m); }
  g.add(seats);
  return g;
}

/**
 * @param side +1 o -1: lato del campo dove sta la tribuna (segno di z)
 * @param pitchHalfW metà larghezza del campo (linea laterale)
 * @param trackIn distanza dal centro del bordo interno della pista
 */
export function createBenches({ side = 1, pitchHalfW = 34, trackIn = 36.5 } = {}) {
  const grp = new THREE.Group();
  const mats = {
    floor: new THREE.MeshStandardMaterial({ color: '#1d2430', roughness: 0.8 }),
    frame: new THREE.MeshStandardMaterial({ color: '#2a2f36', roughness: 0.4, metalness: 0.7 }),
    glass: new THREE.MeshPhysicalMaterial({ color: '#cfe8f5', roughness: 0.08, metalness: 0, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false }),
    glassSide: new THREE.MeshPhysicalMaterial({ color: '#cfe8f5', roughness: 0.08, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false }),
    seat: new THREE.MeshStandardMaterial({ color: '#1f3b63', roughness: 0.45, metalness: 0.1 }),
    line: new THREE.MeshBasicMaterial({ color: '#ffffff' }),
    table: new THREE.MeshStandardMaterial({ color: '#e9edf2', roughness: 0.5 }),
  };
  // la schiena della panchina guarda la tribuna: z locale +, ruotata sul lato giusto
  const zBack = side * (trackIn + DEPTH * 0.15);
  for (const x of [-10.5, 10.5]) {
    const b = bench(mats);
    b.position.set(x, 0, zBack);
    if (side < 0) b.rotation.y = Math.PI;
    grp.add(b);
    // area tecnica: rettangolo tratteggiato dal fronte panchina verso la linea laterale [S: 1 m oltre la panchina]
    const z0 = side * (zBack * side - DEPTH), z1 = side * (pitchHalfW + 1);
    const x0 = x - LEN / 2 - 1, x1 = x + LEN / 2 + 1;
    const dash = (ax, az, bx, bz) => {
      const L = Math.hypot(bx - ax, bz - az), n = Math.floor(L / 0.6);
      for (let i = 0; i < n; i += 2) {
        const k0 = i / n, k1 = (i + 1) / n;
        const seg = new THREE.Mesh(new THREE.PlaneGeometry(Math.max(Math.abs(bx - ax) * (k1 - k0), 0.1), Math.max(Math.abs(bz - az) * (k1 - k0), 0.1)), mats.line);
        seg.rotation.x = -Math.PI / 2;
        seg.position.set(ax + (bx - ax) * (k0 + k1) / 2, 0.03, az + (bz - az) * (k0 + k1) / 2);
        grp.add(seg);
      }
    };
    dash(x0, z1, x1, z1); dash(x0, z0, x0, z1); dash(x1, z0, x1, z1);
  }
  // tavolo del quarto uomo con due sedie
  const table = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.75, 0.8), mats.table);
  table.position.set(0, 0.375, side * (trackIn - 0.2));
  grp.add(table);
  for (const x of [-0.5, 0.5]) {
    const ch = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.9, 0.48), mats.seat);
    ch.position.set(x, 0.45, side * (trackIn + 0.5));
    grp.add(ch);
  }
  return grp;
}
