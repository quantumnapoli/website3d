// KINETIC — attrezzature con cinematica coerente: bilanciere con dischi su manicotti, macchina a cavi in cui
// il pacco pesi sale esattamente quanto scende la maniglia (rinvio 1:1, pulegge che girano di d/r),
// cyclette con volano a rapporto fisso, rig funzionale con regolazioni su binari.
import * as THREE from 'three';
import { roundedBox, tube } from '../_shared/engine/immersive/index.js';

export const C = { graphite: '#1b1c1e', orange: '#ff5a1f', steel: '#b9bec4', white: '#f2f2f0', acid: '#b6ff3b', black: '#0d0d0e' };

export function shade(m, cast = true, recv = true) { m.castShadow = cast; m.receiveShadow = recv; return m; }
export function add(parent, geo, mat, pos = [0, 0, 0], rot = [0, 0, 0]) {
  const m = shade(new THREE.Mesh(geo, mat)); m.position.set(...pos); m.rotation.set(...rot); parent.add(m); return m;
}
/** Tubolare a sezione quadrata con raccordi (telai). */
export const tubeBox = (w, h, d, r = 0.012) => roundedBox(w, h, d, r, 2);

/* ---------------- bilanciere e rack ---------------- */
export function barbellStation(M) {
  const g = new THREE.Group();
  // rack: due montanti con J-hook e pioli porta-dischi
  [-0.62, 0.62].forEach((x) => {
    add(g, tubeBox(0.075, 1.9, 0.075), M.frame, [x, 0.95, 0]);
    add(g, tubeBox(0.5, 0.06, 0.075), M.frame, [x, 0.03, 0]);
    add(g, tubeBox(0.075, 0.06, 0.55), M.frame, [x, 0.03, 0]);
    add(g, tubeBox(0.09, 0.05, 0.12), M.steelDark, [x, 1.28, 0.05]);
    add(g, new THREE.CylinderGeometry(0.025, 0.025, 0.28, 16), M.steel, [x + Math.sign(x) * 0.18, 0.34, 0], [0, 0, Math.PI / 2]);
  });
  // bilanciere: fusto zigrinato, manicotti, battute
  const bar = new THREE.Group();
  add(bar, new THREE.CylinderGeometry(0.014, 0.014, 1.31, 24), M.knurl, [0, 0, 0], [0, 0, Math.PI / 2]);
  [-1, 1].forEach((s) => {
    add(bar, new THREE.CylinderGeometry(0.025, 0.025, 0.415, 32), M.steel, [s * (0.655 + 0.2075 + 0.02), 0, 0], [0, 0, Math.PI / 2]);
    add(bar, new THREE.CylinderGeometry(0.038, 0.038, 0.025, 32), M.steel, [s * (0.655 + 0.012), 0, 0], [0, 0, Math.PI / 2]);
  });
  bar.position.set(0, 1.33, 0.05);
  g.add(bar);
  // dischi in gomma: due per lato (grande e medio) + fermi arancioni
  const plateGeo = (r, t) => {
    const pts = [[0.026, -t / 2], [r - 0.012, -t / 2], [r, -t / 2 + 0.012], [r, t / 2 - 0.012], [r - 0.012, t / 2], [0.026, t / 2]].map(([x, y]) => new THREE.Vector2(x, y));
    const geo = new THREE.LatheGeometry(pts, 64); geo.rotateZ(Math.PI / 2); return geo;
  };
  const plates = [];
  const defs = [[0.225, 0.07, M.rubber, 0.02], [0.225, 0.07, M.rubber, 0.095], [0.17, 0.045, M.rubberGreen, 0.16]];
  [-1, 1].forEach((s) => defs.forEach(([r, t, mat, off], k) => {
    const p = new THREE.Group();
    add(p, plateGeo(r, t), mat);
    add(p, new THREE.CylinderGeometry(0.06, 0.06, t + 0.004, 40, 1, true), M.steel, [0, 0, 0], [0, 0, Math.PI / 2]);
    add(p, new THREE.TorusGeometry(r - 0.035, 0.006, 8, 64), M.orangeGloss, [s * (t / 2 + 0.001), 0, 0], [0, Math.PI / 2, 0]);
    // posizione finale sul manicotto e posizione di partenza sul piolo porta-dischi
    p.userData = {
      target: new THREE.Vector3(s * (0.68 + off + t / 2), 1.33, 0.05),
      start: new THREE.Vector3(s * (0.8 + k * 0.08), 0.34 + (r - 0.025) * 0, -0.0),
      r, k, s,
    };
    p.userData.start.set(s * (0.8 + 0.09 * k), r + 0.06, 0.25);
    g.add(p); plates.push(p);
  }));
  const collars = [-1, 1].map((s) => {
    const c = new THREE.Group();
    add(c, new THREE.CylinderGeometry(0.04, 0.04, 0.05, 32), M.orangeGloss, [0, 0, 0], [0, 0, Math.PI / 2]);
    add(c, tubeBox(0.03, 0.06, 0.016, 0.006), M.orangeGloss, [0, 0.045, 0]);
    c.userData = { target: new THREE.Vector3(s * 0.93, 1.33, 0.05), s };
    g.add(c); return c;
  });
  // pedana con superficie antiscivolo e inserto in legno
  add(g, roundedBox(2.4, 0.04, 2.4, 0.01, 2), M.tread, [0, 0.02, 0.2]);
  return { group: g, bar, plates, collars };
}

/* ---------------- macchina a cavi ---------------- */
export function cableMachine(M) {
  const g = new THREE.Group();
  const H = 2.3, top = 2.12, R = 0.075;
  add(g, tubeBox(0.08, H, 0.08), M.frame, [-0.32, H / 2, 0]);
  add(g, tubeBox(0.08, H, 0.08), M.frame, [0.32, H / 2, 0]);
  add(g, tubeBox(0.08, H, 0.08), M.frame, [-0.32, H / 2, -0.5]);
  add(g, tubeBox(0.08, H, 0.08), M.frame, [0.32, H / 2, -0.5]);
  add(g, tubeBox(0.72, 0.08, 0.08), M.frame, [0, H, 0]);
  add(g, tubeBox(0.72, 0.08, 0.08), M.frame, [0, H, -0.5]);
  add(g, tubeBox(0.08, 0.08, 1.4), M.frame, [0, H, 0.3]);
  add(g, tubeBox(0.8, 0.05, 0.7), M.frame, [0, 0.025, -0.25]);
  // carter laterale in lamiera forata con il titolo
  // pacco pesi: 12 piastre su due guide
  [-0.12, 0.12].forEach((x) => add(g, new THREE.CylinderGeometry(0.012, 0.012, 1.9, 12), M.steel, [x, 1.0, -0.25]));
  const stack = new THREE.Group();
  const plates = [];
  for (let i = 0; i < 12; i++) plates.push(add(stack, roundedBox(0.36, 0.046, 0.22, 0.01, 2), i % 4 === 0 ? M.orangeGloss : M.stackPlate, [0, 0.1 + i * 0.05, 0]));
  const pin = add(stack, new THREE.CylinderGeometry(0.008, 0.008, 0.18, 12), M.steel, [0, 0.1 + 5 * 0.05, 0.1], [Math.PI / 2, 0, 0]);
  add(stack, new THREE.SphereGeometry(0.02, 16, 12), M.orangeGloss, [0, 0.1 + 5 * 0.05, 0.19]);
  const lift = new THREE.Group();
  stack.add(lift);
  stack.position.set(0, 0, -0.25);
  g.add(stack);
  // pulegge: una sopra il pacco, una in testa al braccio
  const pulley = () => {
    const p = new THREE.Group();
    add(p, new THREE.TorusGeometry(R, 0.012, 12, 48), M.steel, [0, 0, 0], [0, Math.PI / 2, 0]);
    add(p, new THREE.CylinderGeometry(R - 0.01, R - 0.01, 0.03, 48), M.graphite, [0, 0, 0], [0, 0, Math.PI / 2]);
    for (let k = 0; k < 4; k++) add(p, tubeBox(0.034, 0.012, R * 1.7, 0.004), M.orangeGloss, [0, 0, 0], [k * Math.PI / 4, 0, 0]);
    g.add(p); return p;
  };
  const p1 = pulley(); p1.position.set(0, top, -0.25);
  const p2 = pulley(); p2.position.set(0, top, 0.95);
  // segmenti di cavo (cilindri sottili aggiornati a ogni frame)
  const cableM = M.cable;
  const segs = [0, 1, 2].map(() => add(g, new THREE.CylinderGeometry(0.0055, 0.0055, 1, 8), cableM));
  const handle = new THREE.Group();
  add(handle, new THREE.TorusGeometry(0.09, 0.012, 10, 32, Math.PI * 1.2), M.steel, [0, -0.1, 0], [0, 0, Math.PI * 0.9]);
  add(handle, new THREE.CylinderGeometry(0.02, 0.02, 0.16, 16), M.rubber, [0, -0.17, 0], [0, 0, Math.PI / 2]);
  handle.userData.isHandle = true;
  stack.userData.isStack = true;
  g.add(handle);
  // traiettoria della maniglia (evidenziata, non altera la struttura)
  const trail = add(g, new THREE.CylinderGeometry(0.004, 0.004, 1, 6), M.glowAcid);
  trail.castShadow = false;
  const set = (d) => {
    // d: metri di cavo tirati. La maniglia scende di d, il pacco sale di d (rinvio 1:1), le pulegge girano di d/R
    const handleY = 1.55 - d, stackY = d;
    lift.position.y = 0;
    stack.position.y = stackY * 1;
    // solo le piastre sopra il perno salgono; le altre restano
    plates.forEach((pl, i) => { pl.position.y = 0.1 + i * 0.05 + (i >= 5 ? 0 : -stackY); });
    p1.rotation.x = -d / R; p2.rotation.x = d / R;
    handle.position.set(0, handleY, 0.95 + R);
    const topStack = new THREE.Vector3(0, 0.1 + 11 * 0.05 + 0.03 + stackY, -0.25);
    const a = new THREE.Vector3(0, top - R, -0.25), b = new THREE.Vector3(0, top + R, -0.25), c = new THREE.Vector3(0, top + R, 0.95), e = new THREE.Vector3(0, top, 0.95 + R), f = new THREE.Vector3(0, handleY, 0.95 + R);
    const place = (m, from, to) => { const mid = from.clone().add(to).multiplyScalar(0.5); m.position.copy(mid); const dir = to.clone().sub(from); m.scale.set(1, Math.max(0.001, dir.length()), 1); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize()); };
    place(segs[0], topStack, a);
    place(segs[1], b, c);
    place(segs[2], e, f);
    place(trail, new THREE.Vector3(0.06, 1.55, 0.95 + R), new THREE.Vector3(0.06, 1.55 - 0.62, 0.95 + R));
  };
  set(0);
  return { group: g, set, stack, p1, p2, handle };
}

/* ---------------- cyclette ---------------- */
export function bike(M) {
  const g = new THREE.Group();
  const frame = [[-0.55, 0.05, 0], [-0.25, 0.42, 0], [0.05, 0.38, 0], [0.42, 0.95, 0]];
  add(g, tube([[-0.55, 0.08, 0], [-0.1, 0.36, 0], [0.38, 0.92, 0]], 0.045, { segments: 40, radial: 16 }), M.frame);
  add(g, tube([[-0.45, 0.06, 0], [-0.2, 0.5, 0], [-0.32, 0.86, 0]], 0.04, { segments: 30, radial: 16 }), M.frame);
  add(g, tube([[0.38, 0.92, 0], [0.42, 1.12, 0]], 0.03, { segments: 8 }), M.steel);
  add(g, tubeBox(0.08, 0.05, 0.55), M.frame, [-0.55, 0.03, 0]);
  add(g, tubeBox(0.08, 0.05, 0.55), M.frame, [0.55, 0.03, 0]);
  add(g, tube([[0.55, 0.05, 0], [0.48, 0.35, 0], [0.4, 0.6, 0]], 0.04, { segments: 24 }), M.frame);
  // sella e manubrio
  add(g, roundedBox(0.26, 0.07, 0.17, 0.03, 3), M.padding, [-0.33, 0.92, 0]);
  add(g, tube([[0.42, 1.12, -0.24], [0.52, 1.14, -0.2], [0.56, 1.16, 0], [0.52, 1.14, 0.2], [0.42, 1.12, 0.24]], 0.016, { segments: 40 }), M.rubber);
  // volano anteriore con raggi e copertura
  const fly = new THREE.Group();
  add(fly, new THREE.CylinderGeometry(0.25, 0.25, 0.05, 64), M.steel, [0, 0, 0], [Math.PI / 2, 0, 0]);
  add(fly, new THREE.TorusGeometry(0.25, 0.012, 10, 64), M.orangeGloss);
  for (let k = 0; k < 6; k++) add(fly, tubeBox(0.44, 0.03, 0.052, 0.006), M.graphite, [0, 0, 0], [0, 0, k * Math.PI / 6]);
  fly.position.set(0.32, 0.38, 0);
  g.add(fly);
  // pedivelle e pedali
  const crank = new THREE.Group();
  add(crank, new THREE.CylinderGeometry(0.1, 0.1, 0.02, 48), M.steelDark, [0, 0, 0.06], [Math.PI / 2, 0, 0]);
  const pedals = [];
  [-1, 1].forEach((s) => {
    const arm = new THREE.Group();
    add(arm, tubeBox(0.03, 0.17, 0.02, 0.008), M.steel, [0, -0.085, 0]);
    const pedal = new THREE.Group();
    add(pedal, roundedBox(0.1, 0.025, 0.07, 0.008, 2), M.rubber);
    pedal.position.set(0, -0.17, s * 0.06);
    arm.add(pedal);
    arm.position.z = s * 0.11;
    arm.rotation.z = s > 0 ? 0 : Math.PI;
    crank.add(arm); pedals.push(pedal);
  });
  crank.position.set(-0.05, 0.36, 0);
  g.add(crank);
  // cinghia: anello che collega corona e mozzo del volano
  add(g, tube([[-0.05, 0.46, 0.08], [0.32, 0.425, 0.08], [0.36, 0.38, 0.08], [0.32, 0.335, 0.08], [-0.05, 0.26, 0.08], [-0.15, 0.36, 0.08]], 0.008, { segments: 60, closed: true }), M.rubber);
  // traiettorie: cerchio dei pedali (acido) e arco del volano (arancio)
  const ring = (r, mat) => { const m = new THREE.Mesh(new THREE.TorusGeometry(r, 0.004, 6, 96), mat); m.castShadow = false; return m; };
  const pedalPath = ring(0.17, M.glowAcid); pedalPath.position.set(-0.05, 0.36, 0.2); g.add(pedalPath);
  const pedalPath2 = ring(0.17, M.glowAcid); pedalPath2.position.set(-0.05, 0.36, -0.2); g.add(pedalPath2);
  const flyPath = ring(0.29, M.glowOrange); flyPath.position.set(0.32, 0.38, 0); g.add(flyPath);
  const set = (theta) => {
    crank.rotation.z = -theta;
    pedals.forEach((p) => { p.rotation.z = theta; });
    fly.rotation.z = -theta * 3.2; // rapporto fisso corona/mozzo
  };
  return { group: g, set, paths: [pedalPath, pedalPath2, flyPath] };
}

/* ---------------- rig funzionale ---------------- */
export function rig(M) {
  const g = new THREE.Group();
  const W = 3.0, D = 1.2, H = 2.7;
  const posts = [[-W / 2, -D / 2], [W / 2, -D / 2], [-W / 2, D / 2], [W / 2, D / 2], [0, -D / 2], [0, D / 2]];
  posts.forEach(([x, z]) => {
    add(g, tubeBox(0.08, H, 0.08), M.frame, [x, H / 2, z]);
    for (let k = 0; k < 18; k++) add(g, new THREE.CircleGeometry(0.008, 8), M.black, [x, 0.4 + k * 0.12, z + 0.041]);
  });
  [-D / 2, D / 2].forEach((z) => add(g, tubeBox(W + 0.08, 0.08, 0.08), M.frame, [0, H, z]));
  [-W / 2, 0, W / 2].forEach((x) => add(g, tubeBox(0.08, 0.08, D), M.frame, [x, H, 0]));
  // elementi regolabili
  const hooks = [[-W / 2, D / 2], [0, D / 2]].map(([x, z]) => {
    const h = new THREE.Group();
    add(h, tubeBox(0.1, 0.14, 0.1, 0.01), M.steelDark);
    add(h, tubeBox(0.05, 0.05, 0.16, 0.01), M.orangeGloss, [0, 0.02, 0.1]);
    h.position.set(x, 1.2, z); g.add(h); return h;
  });
  const pull = add(g, new THREE.CylinderGeometry(0.016, 0.016, 1.5, 16), M.knurl, [-0.75, 2.2, D / 2 + 0.12], [0, 0, Math.PI / 2]);
  const dip = [-1, 1].map((s) => {
    const p = new THREE.Group();
    add(p, tubeBox(0.6, 0.05, 0.05), M.steel, [0.3, 0, 0]);
    add(p, new THREE.CylinderGeometry(0.03, 0.03, 0.22, 16), M.rubber, [0.52, 0, 0], [0, 0, Math.PI / 2]);
    p.position.set(W / 2 + 0.04, 1.3, s * 0.2);
    g.add(p); return p;
  });
  const boxes = [0, 1, 2].map((i) => {
    const b = add(g, roundedBox(0.6, 0.3 + i * 0.15, 0.5, 0.04, 3), i === 1 ? M.orangeGloss : M.padding);
    b.userData = { a: new THREE.Vector3(-0.8 + i * 0.75, (0.3 + i * 0.15) / 2, 0), b: new THREE.Vector3(-0.6 + i * 0.62, (0.3 + i * 0.15) / 2, 1.5) };
    return b;
  });
  const set = (s) => {
    // configurazione A → B: ganci a quote diverse, sbarra più alta, parallele aperte, box in fila davanti
    const k = (a, b) => Math.min(1, Math.max(0, (s - a) / (b - a)));
    const e = (x) => x * x * (3 - 2 * x);
    hooks[0].position.y = 1.2 + e(k(0, 0.3)) * 0.36;
    hooks[1].position.y = 1.2 - e(k(0.1, 0.4)) * 0.24;
    pull.position.y = 2.2 + e(k(0.25, 0.55)) * 0.24;
    dip.forEach((d, i) => { d.rotation.y = (i ? 1 : -1) * (1 - e(k(0.4, 0.75))) * Math.PI / 2 + (i ? -0.0 : 0); });
    boxes.forEach((b, i) => { const t = e(k(0.55 + i * 0.1, 0.85 + i * 0.05)); b.position.set(b.userData.a.x + (b.userData.b.x - b.userData.a.x) * Math.min(1, t * 2), b.userData.a.y, b.userData.a.z + (b.userData.b.z - b.userData.a.z) * Math.max(0, t * 2 - 1)); });
  };
  set(0);
  return { group: g, set };
}

/* ---------------- panca e manubri (materiali e configuratore) ---------------- */
export function bench(M) {
  const g = new THREE.Group();
  const pad = add(g, roundedBox(1.2, 0.1, 0.3, 0.045, 4), M.padding, [0, 0.47, 0]);
  // cuciture: filetti sottili lungo il bordo
  [-0.14, 0.14].forEach((z) => add(g, new THREE.BoxGeometry(1.12, 0.004, 0.004), M.seam, [0, 0.522, z]));
  add(g, tubeBox(1.0, 0.07, 0.07), M.frame, [0, 0.38, 0]);
  [-0.42, 0.42].forEach((x) => {
    add(g, tubeBox(0.07, 0.35, 0.07), M.frame, [x, 0.2, 0]);
    add(g, tubeBox(0.07, 0.06, 0.5), M.frame, [x, 0.03, 0]);
    [-0.22, 0.22].forEach((z) => add(g, new THREE.CylinderGeometry(0.03, 0.03, 0.02, 16), M.rubber, [x, 0.01, z]));
  });
  return { group: g, pad };
}
export function dumbbell(M, r = 0.07) {
  const g = new THREE.Group();
  add(g, new THREE.CylinderGeometry(0.016, 0.016, 0.16, 16), M.knurl, [0, 0, 0], [0, 0, Math.PI / 2]);
  [-1, 1].forEach((s) => add(g, new THREE.CylinderGeometry(r, r, 0.09, 6), M.rubber, [s * 0.125, 0, 0], [0, 0, Math.PI / 2]));
  [-1, 1].forEach((s) => add(g, new THREE.CylinderGeometry(0.03, 0.03, 0.01, 24), M.steel, [s * 0.172, 0, 0], [0, 0, Math.PI / 2]));
  return g;
}
