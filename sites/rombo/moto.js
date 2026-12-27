// ROMBO — tre mezzi procedurali: scooter a scocca portante (Brezza), café racer (Strale), scrambler (Sterro).
// Ogni mezzo è fatto di "montaggi": gruppi rigidi con il loro centro, la direzione da cui arrivano, il giro di vite
// e i bulloni che si avvitano a fine corsa. Gli stessi montaggi servono per l'esploso, l'assemblaggio allo scroll
// e lo scambio animato fra un mezzo e l'altro in garage.
import {
  THREE, V, X, Y, Z, TAU, clamp, span, sg, QUALITY, place, qAlign, qAxis, cyl, ball, rbox, zs, mirror, hexBolt,
  sweep, spring, lathe, latheAt, extrude, smoothShape, blob, sq, sectionSweep, crescent, arcFrame, Part,
  library, paintMaterial, textGeo,
} from './geo.js';

const D2R = Math.PI / 180;
export const STEPS = ['telaio', 'motore', 'forcella', 'ruote', 'carrozzeria', 'sella', 'fanale'];

/* ───────── linee di sterzo ───────── */
function forkLine(A, rakeDeg) {
  const r = rakeDeg * D2R, d = V(-Math.sin(r), Math.cos(r), 0), pb = V(-Math.cos(r), -Math.sin(r), 0);
  return { d, pb, fw: pb.clone().negate(), at: (t, off = 0, z = 0) => V(A.x + d.x * t + pb.x * off, A.y + d.y * t + pb.y * off, z) };
}
/** Punto e normale di una superficie blob (fn sulla sfera unitaria) per appoggiarci sopra stemmi e accessori. */
function surfAt(fn, x, y, z) {
  const l = Math.hypot(x, y, z); x /= l; y /= l; z /= l;
  const p = fn(x, y, z), e = 0.01;
  const tA = V(-y, x, 0).normalize().multiplyScalar(e); if (tA.lengthSq() < 1e-8) tA.set(e, 0, 0);
  const tB = V(x, y, z).cross(tA).normalize().multiplyScalar(e);
  const pa = fn(x + tA.x, y + tA.y, z + tA.z).sub(p), pb = fn(x + tB.x, y + tB.y, z + tB.z).sub(p);
  const n = pa.cross(pb).normalize();
  const c = fn(0, 0, 0);
  if (n.dot(p.clone().sub(c)) < 0) n.negate();
  return { p, n };
}

/* ───────── ruote ───────── */
function sprocketGeo(teeth, r, holes = 5, inner = 0.45, depth = 0.005) {
  const sh = new THREE.Shape();
  const n = teeth * 4;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU, ph = i % 4;
    const rr = ph === 0 || ph === 3 ? r - 0.007 : r + 0.002;
    const aa = a + (ph === 1 ? 0.12 : ph === 2 ? -0.12 : 0) * (TAU / teeth);
    if (i === 0) sh.moveTo(Math.cos(aa) * rr, Math.sin(aa) * rr); else sh.lineTo(Math.cos(aa) * rr, Math.sin(aa) * rr);
  }
  sh.closePath();
  for (let k = 0; k < holes; k++) {
    const a0 = (k / holes) * TAU + 0.25, a1 = ((k + 1) / holes) * TAU - 0.25, ro = r - 0.022, ri = r * inner;
    if (ro <= ri + 0.01) break;
    const p = new THREE.Path();
    p.absarc(0, 0, ro, a0, a1, false);
    p.absarc(0, 0, ri, a1 - 0.08, a0 + 0.08, true);
    p.closePath();
    sh.holes.push(p);
  }
  const hp = new THREE.Path(); hp.absarc(0, 0, 0.014, 0, TAU, true); sh.holes.push(hp);
  return extrude(sh, depth, 0, 0.0008, 1, 8);
}
/** Disco freno forato (tre corone di fori sfalsati) con il suo flangia a stella e i bottoni flottanti. */
function brakeDisc(r, z, holesN = 18) {
  const P = [];
  const sh = new THREE.Shape(); sh.absarc(0, 0, r, 0, TAU, false);
  const ri = r * 0.66; const inner = new THREE.Path(); inner.absarc(0, 0, ri, 0, TAU, true); sh.holes.push(inner);
  const n = QUALITY.lite ? Math.round(holesN * 0.6) : holesN;
  for (let k = 0; k < n; k++) for (let j = 0; j < 3; j++) {
    const a = (k / n) * TAU + j * (TAU / n / 3), rr = ri + (r - ri) * (0.27 + 0.23 * j);
    const h = new THREE.Path(); h.absarc(Math.cos(a) * rr, Math.sin(a) * rr, 0.0042, 0, TAU, true); sh.holes.push(h);
  }
  P.push(['disc', extrude(sh, 0.0045, z, 0.0006, 1, 48)]);
  const star = new THREE.Shape(), arms = 6;
  for (let i = 0; i <= arms * 2; i++) {
    const a = (i / (arms * 2)) * TAU, rr = i % 2 ? ri * 0.62 : ri + 0.006;
    if (i === 0) star.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); else star.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  const hole = new THREE.Path(); hole.absarc(0, 0, 0.032, 0, TAU, true); star.holes.push(hole);
  P.push(['dark', extrude(star, 0.006, z - Math.sign(z || 1) * 0.004, 0.001, 1, 8)]);
  for (let i = 0; i < arms; i++) {
    const a = (i / arms) * TAU;
    P.push(['polish', cyl(V(Math.cos(a) * ri, Math.sin(a) * ri, z - 0.005), V(Math.cos(a) * ri, Math.sin(a) * ri, z + 0.005), 0.0065, 0.0065, 10)]);
  }
  return P;
}
/**
 * Ruota completa centrata nell'origine (asse z). o: { R, rim, tw, kind: 'spoke'|'cast', knob, disc: {r, z},
 * drum: z, sprocket: {z, teeth, r} }. Ritorna una Part con le geometrie che girano.
 */
function wheelPart(o) {
  const P = new Part();
  const th = o.R - o.rim, b = o.tw / 2, wr = b * 0.74, fl = o.rim + th * 0.17;
  // gomma: profilo ellittico con spalla piena, UV per il battistrada
  const pts = [], rc = o.rim + th * 0.52, a = th * 0.5, n = 28;
  for (let i = 0; i <= n; i++) {
    const t = -0.74 * Math.PI + (i / n) * 1.48 * Math.PI, flat = 1 - 0.07 * Math.cos(t) ** 8;
    pts.push([rc + a * Math.cos(t) * flat, b * Math.sin(t)]);
  }
  P.add(o.knob ? 'knobTyre' : 'tyre', lathe(pts, 128, true));
  if (o.knob) {
    // tasselli veri: tre file sfalsate attorno al battistrada
    const rows = QUALITY.lite ? [0, 0.55, -0.55] : [0, 0.5, -0.5, 0.88, -0.88];
    const per = QUALITY.lite ? 30 : 40;
    rows.forEach((lat, ri) => {
      for (let i = 0; i < per; i++) {
        const ang = ((i + (ri % 2) * 0.5) / per) * TAU;
        const rr = o.R - a * 0.95 * (1 - Math.cos(Math.asin(clamp(lat * 0.9, -0.99, 0.99))));
        const q = qAxis(Z, ang).multiply(qAxis(X, -lat * 0.55));
        const pos = V(Math.cos(ang) * (rr - 0.003), Math.sin(ang) * (rr - 0.003), lat * b * 0.92);
        P.add('knobTyre', rbox(0.012, 0.028, Math.abs(lat) > 0.7 ? 0.018 : 0.024, 0.003, pos, q));
      }
    });
  }
  // cerchio: profilo chiuso con le due spalle dove appoggia il tallone
  const rimProf = [[fl, wr + 0.004], [fl - 0.004, wr + 0.007], [o.rim - 0.012, wr + 0.004], [o.rim - 0.02, wr * 0.5], [o.rim - 0.024, 0], [o.rim - 0.02, -wr * 0.5],
    [o.rim - 0.012, -wr - 0.004], [fl - 0.004, -wr - 0.007], [fl, -wr - 0.004], [fl - 0.002, -wr + 0.001], [o.rim + 0.002, -wr * 0.6], [o.rim, 0], [o.rim + 0.002, wr * 0.6], [fl - 0.002, wr - 0.001], [fl, wr + 0.004]];
  P.add(o.kind === 'cast' ? 'polish' : 'polish', lathe(rimProf, 96));
  P.add('steel', cyl(V(o.rim - 0.022, 0, 0.012), V(o.rim - 0.001, 0, 0.012), 0.003, 0.003, 8));       // valvola
  if (o.kind === 'spoke') {
    const hubW = o.hubW ?? 0.05;
    P.add('polish', lathe([[0.014, -0.075], [0.03, -0.073], [0.032, -0.06], [0.05, -hubW - 0.006], [0.051, -hubW], [0.036, -hubW + 0.006], [0.032, 0], [0.036, hubW - 0.006], [0.051, hubW], [0.05, hubW + 0.006], [0.032, 0.06], [0.03, 0.073], [0.014, 0.075]], 40));
    const N = QUALITY.lite ? 28 : 36;
    for (let i = 0; i < N; i++) {
      const an = (i / N) * TAU, side = i % 2 ? 1 : -1, bn = an + (i % 4 < 2 ? 1 : -1) * 0.42;
      const h = V(Math.cos(an) * 0.046, Math.sin(an) * 0.046, side * hubW), r = V(Math.cos(bn) * (o.rim - 0.022), Math.sin(bn) * (o.rim - 0.022), side * 0.006);
      P.add('steel', cyl(h, r, 0.0016, 0.0016, 5, true));
      P.add('steel', cyl(r.clone().lerp(h, 0.05), r, 0.0028, 0.0028, 6));
    }
  } else {
    // cerchio fuso a cinque razze, con i bordi smussati
    const sh = new THREE.Shape(); sh.absarc(0, 0, o.rim - 0.015, 0, TAU, false);
    const ro = o.rim - 0.03, ri = 0.045, k = 5;
    for (let i = 0; i < k; i++) {
      const a0 = (i / k) * TAU, a1 = ((i + 1) / k) * TAU, dO = 0.018 / ro, dI = 0.022 / ri;
      const p = new THREE.Path(); p.absarc(0, 0, ro, a0 + dO, a1 - dO, false); p.absarc(0, 0, ri, a1 - dI, a0 + dI, true); p.closePath(); sh.holes.push(p);
    }
    const hp = new THREE.Path(); hp.absarc(0, 0, 0.014, 0, TAU, true); sh.holes.push(hp);
    P.add('polish', extrude(sh, 0.02, 0, 0.006, 3, 48));
    P.add('cast', lathe([[0.014, -0.06], [0.05, -0.058], [0.06, -0.04], [0.062, 0.03], [0.04, 0.05], [0.014, 0.052]], 40));
    for (let i = 0; i < 4; i++) { const a2 = (i / 4) * TAU + 0.4; P.add('steel', ...hexBolt(V(Math.cos(a2) * 0.032, Math.sin(a2) * 0.032, 0.052), Z, 0.005, 0.01)); }
  }
  if (o.drum !== undefined) {
    const zd = o.drum, sd = Math.sign(zd) || 1;
    const prof = [[0.03, zd - 0.032 * sd], [0.076, zd - 0.03 * sd], [0.082, zd - 0.004 * sd], [0.078, zd + 0.004 * sd], [0.03, zd + 0.006 * sd]];
    P.add('cast', lathe(sd > 0 ? prof : prof.reverse(), 48));
  }
  if (o.disc) for (const [m, g] of brakeDisc(o.disc.r, o.disc.z)) P.add(m, g);
  if (o.sprocket) P.add('dark', place(sprocketGeo(o.sprocket.teeth, o.sprocket.r), V(0, 0, o.sprocket.z)));
  // assale e dadi
  P.add('chrome', cyl(V(0, 0, -0.085), V(0, 0, 0.085), 0.008, 0.008, 10));
  P.add('chrome', ...mirror((s) => place(new THREE.CylinderGeometry(0.012, 0.012, 0.01, 6), V(0, 0, s * 0.086), qAlign(Y, Z))));
  return P;
}

/* ───────── catena: percorso attorno a pignone e corona (da sites/piega) ───────── */
function beltPath(circles) {
  const n = circles.length, nrm = [];
  for (let i = 0; i < n; i++) {
    const A = circles[i], Bc = circles[(i + 1) % n];
    const dx = Bc.x - A.x, dy = Bc.y - A.y, L = Math.hypot(dx, dy), base = Math.atan2(dy, dx), off = Math.acos(clamp((A.r - Bc.r) / L, -1, 1));
    let best = base + off;
    for (const s of [1, -1]) {
      const a = base + s * off, nx = Math.cos(a), ny = Math.sin(a);
      const ux = Bc.x + nx * Bc.r - (A.x + nx * A.r), uy = Bc.y + ny * Bc.r - (A.y + ny * A.r);
      if (ux * -ny + uy * nx > 0) best = a;
    }
    nrm.push(best);
  }
  const segs = []; let total = 0;
  for (let i = 0; i < n; i++) {
    const C = circles[i], sgn = Math.sign(C.r), ar = Math.abs(C.r);
    const aIn = nrm[(i - 1 + n) % n] + (sgn < 0 ? Math.PI : 0), aOut = nrm[i] + (sgn < 0 ? Math.PI : 0);
    let sw = sgn > 0 ? aOut - aIn : aIn - aOut; sw = ((sw % TAU) + TAU) % TAU;
    segs.push({ arc: true, C, a0: aIn, dir: sgn, len: sw * ar, s0: total }); total += sw * ar;
    const Bc = circles[(i + 1) % n], a = nrm[i];
    const x0 = C.x + Math.cos(a) * C.r, y0 = C.y + Math.sin(a) * C.r, x1 = Bc.x + Math.cos(a) * Bc.r, y1 = Bc.y + Math.sin(a) * Bc.r;
    const len = Math.hypot(x1 - x0, y1 - y0);
    segs.push({ arc: false, x0, y0, dx: (x1 - x0) / len, dy: (y1 - y0) / len, len, s0: total }); total += len;
  }
  return {
    total,
    at(s, out) {
      s = ((s % total) + total) % total;
      let k = 0; while (k < segs.length - 1 && s > segs[k].s0 + segs[k].len) k++;
      const g = segs[k], d = s - g.s0;
      if (g.arc) { const ar = Math.abs(g.C.r), a = g.a0 + g.dir * (d / ar); out.x = g.C.x + Math.cos(a) * ar; out.y = g.C.y + Math.sin(a) * ar; out.ang = a + g.dir * (Math.PI / 2); }
      else { out.x = g.x0 + g.dx * d; out.y = g.y0 + g.dy * d; out.ang = Math.atan2(g.dy, g.dx); }
      return out;
    },
  };
}
let LINK = null;
function chainLink() {
  if (LINK) return LINK;
  const P = new Part(), pitch = 0.0159;
  P.add('l', mirror((s) => rbox(pitch + 0.009, 0.014, 0.0016, 0.0007, V(pitch / 2, 0, s * 0.006))));
  P.add('l', cyl(V(0, 0, -0.0072), V(0, 0, 0.0072), 0.0052, 0.0052, 8));
  LINK = new THREE.BufferGeometry().copy(P.b.l.length ? (P.build({ l: library().steel }).children[0].geometry) : new THREE.BoxGeometry());
  return LINK;
}

/* ───────── pezzi ricorrenti ───────── */
function gripGeo(len = 0.12) {
  const pts = [[0.0, 0.0], [0.019, 0.0], [0.0205, 0.005], [0.0175, 0.01]];
  for (let i = 0; i <= 18; i++) { const t = i / 18; pts.push([0.0178 + 0.0014 * Math.sin(t * Math.PI * 12) ** 2, 0.01 + t * (len - 0.016)]); }
  pts.push([0.0195, len - 0.004], [0.0205, len], [0.0, len]);
  return lathe(pts, 22);
}
/** Manubrio da una curva: tubo, manopola alla fine, leva sotto. Le coordinate sono per il lato destro (s = 1). */
function barSide(P, pts, s, { lever = true, mat = 'chrome' } = {}) {
  const m = (p) => V(p.x, p.y, p.z * s);
  const mp = pts.map(m);
  P.add(mat, sweep(mp, { r: 0.011, rad: 12, caps: true, segs: 20 }));
  const end = mp[mp.length - 1], prev = mp[mp.length - 2];
  const dir = end.clone().sub(prev).normalize();
  P.add('rubber', place(gripGeo(), end.clone().addScaledVector(dir, 0.006), qAlign(Z, dir.clone().negate())));
  if (lever) {
    const c = end.clone().addScaledVector(dir, -0.135);
    P.add('dark', place(new THREE.CylinderGeometry(0.017, 0.017, 0.024, sg(14)), c, qAlign(Y, dir)));
    P.add('polish', sweep([c.clone().add(V(0.012, 0.004, 0)), c.clone().add(V(0.05, -0.002, 0)).addScaledVector(dir, 0.015), c.clone().add(V(0.06, -0.014, 0)).addScaledVector(dir, 0.07), c.clone().add(V(0.052, -0.02, 0)).addScaledVector(dir, 0.115)], { r: 0.0048, ky: 1.7, rad: 8, caps: true, segs: 10 }));
    if (s > 0) P.add('black', rbox(0.036, 0.03, 0.026, 0.006, c.clone().add(V(0.006, 0.03, 0)).addScaledVector(dir, 0.03)));   // pompa freno
  }
  return { end, dir };
}
/** Fanale tondo: tazza cromata, cornice, parabola, lampadina, vetro bombato. Asse lungo dir, retro in p. */
function headlamp(P, p, dir, R = 0.09, depth = 0.1, { grille = false } = {}) {
  const k = R / 0.09;
  P.add('chrome', latheAt([[0.0, 0], [0.04 * k, 0.0], [0.068 * k, 0.022], [0.084 * k, 0.05], [0.089 * k, depth - 0.022], [0.091 * k, depth - 0.018]], p, dir, 48));
  P.add('chrome', latheAt([[0.091 * k, depth - 0.02], [0.096 * k, depth - 0.016], [0.095 * k, depth - 0.008], [0.087 * k, depth - 0.004], [0.083 * k, depth - 0.006]], p, dir, 48));
  P.add('chrome', latheAt([[0.011 * k, 0.03], [0.04 * k, 0.04], [0.066 * k, 0.058], [0.083 * k, depth - 0.008]], p, dir, 48));
  P.add('bulb', place(new THREE.SphereGeometry(0.012 * k, 14, 10), p.clone().addScaledVector(dir, 0.048)));
  P.add('glass', latheAt([[0.084 * k, depth - 0.006], [0.07 * k, depth + 0.004], [0.04 * k, depth + 0.01], [0.0, depth + 0.012]], p, dir, 48));
  if (grille) {
    const c = p.clone().addScaledVector(dir, depth + 0.016), up = Y.clone(), side = dir.clone().cross(up).normalize();
    P.add('chrome', cyl(c.clone().addScaledVector(up, -0.085 * k), c.clone().addScaledVector(up, 0.085 * k), 0.0028, 0.0028, 6));
    P.add('chrome', cyl(c.clone().addScaledVector(side, -0.085 * k), c.clone().addScaledVector(side, 0.085 * k), 0.0028, 0.0028, 6));
  }
  return p.clone().addScaledVector(dir, depth);
}
/** Strumento tondo: tazza, quadrante, tacche, lancetta, vetro. */
function gauge(P, p, dir, R = 0.042) {
  P.add('chrome', latheAt([[0, 0], [R * 0.8, 0], [R, 0.018], [R, 0.04], [R * 0.93, 0.042]], p, dir, 36));
  P.add('dial', latheAt([[R * 0.92, 0.036], [0.0, 0.036]], p, dir, 36));
  const up = Math.abs(dir.y) > 0.9 ? X.clone() : Y.clone(), u = up.clone().sub(dir.clone().multiplyScalar(up.dot(dir))).normalize(), w = dir.clone().cross(u);
  for (let i = 0; i < 11; i++) {
    const a = -2.3 + (i / 10) * 4.6, c = p.clone().addScaledVector(dir, 0.0372);
    const r0 = R * (i % 5 === 0 ? 0.6 : 0.7), r1 = R * 0.82;
    P.add('dialMark', cyl(c.clone().addScaledVector(u, Math.cos(a) * r0).addScaledVector(w, Math.sin(a) * r0), c.clone().addScaledVector(u, Math.cos(a) * r1).addScaledVector(w, Math.sin(a) * r1), 0.0014, 0.0014, 4));
  }
  const c = p.clone().addScaledVector(dir, 0.0385);
  P.add('accent', cyl(c, c.clone().addScaledVector(u, Math.cos(-1.4) * R * 0.75).addScaledVector(w, Math.sin(-1.4) * R * 0.75), 0.0018, 0.0012, 4));
  P.add('glass', latheAt([[R * 0.94, 0.04], [R * 0.5, 0.046], [0, 0.047]], p, dir, 36));
}
/** Specchietto tondo su stelo. */
function mirrorHead(P, base, tip, face, R = 0.042) {
  P.add('chrome', sweep([base, base.clone().lerp(tip, 0.5).add(V(0, 0.02, 0)), tip], { r: 0.005, rad: 8, caps: true, segs: 10 }));
  P.add('chrome', latheAt([[0, -0.012], [R * 0.7, -0.01], [R, 0.0], [R, 0.006]], tip, face, 32));
  P.add('chrome', latheAt([[R * 0.95, 0.005], [0, 0.006]], tip, face, 32));
}
/** Fanalino posteriore: lente rossa bombata e ghiera. */
function tailLamp(P, p, dir, R = 0.04, { square = false } = {}) {
  if (square) {
    P.add('lensRed', rbox(0.02, R * 1.1, R * 2.2, 0.008, p, qAlign(X, dir)));
    P.add('chrome', rbox(0.012, R * 1.3, R * 2.4, 0.005, p.clone().addScaledVector(dir, -0.008), qAlign(X, dir)));
    return;
  }
  P.add('chrome', latheAt([[0, 0], [R * 1.05, 0], [R * 1.12, 0.008], [R * 1.05, 0.014]], p, dir, 32));
  P.add('lensRed', latheAt([[R, 0.012], [R * 0.8, 0.026], [R * 0.4, 0.034], [0, 0.036]], p, dir, 32));
}
/** Ammortizzatore: corpo, stelo, molla cromata, occhielli. */
function shock(P, a, b, { springMat = 'chrome', R = 0.026 } = {}) {
  const d = b.clone().sub(a), len = d.length(), u = d.clone().normalize();
  P.add('black', cyl(a.clone().addScaledVector(u, 0.015), a.clone().addScaledVector(u, len * 0.55), 0.017, 0.017, 16));
  P.add('chrome', cyl(a.clone().addScaledVector(u, len * 0.5), b.clone().addScaledVector(u, -0.03), 0.007, 0.007, 10));
  P.add(springMat, spring(a.clone().addScaledVector(u, 0.05), b.clone().addScaledVector(u, -0.045), R, 0.0045, 8));
  P.add('chrome', cyl(b.clone().addScaledVector(u, -0.05), b.clone().addScaledVector(u, -0.02), 0.031, 0.031, 18), cyl(a.clone().addScaledVector(u, 0.04), a.clone().addScaledVector(u, 0.055), 0.03, 0.03, 18));
  P.add('dark', cyl(V(a.x, a.y, a.z - 0.012), V(a.x, a.y, a.z + 0.012), 0.013, 0.013, 12), cyl(V(b.x, b.y, b.z - 0.012), V(b.x, b.y, b.z + 0.012), 0.013, 0.013, 12));
}

/* ───────── motore bicilindrico ad aria (café e scrambler) ───────── */
function twinEngine(P, o) {
  const fin = o.fin, core = o.core;
  const crank = smoothShape([[0.20, 0.40], [0.215, 0.30], [0.16, 0.205], [0.02, 0.185], [-0.14, 0.195], [-0.215, 0.255], [-0.22, 0.37], [-0.14, 0.45], [0.02, 0.48], [0.15, 0.47]]);
  P.add(o.case, extrude(crank, 0.13, 0, 0.012, 3, 40));
  P.add('polish', latheAt([[0, 0.034], [0.05, 0.032], [0.085, 0.022], [0.098, 0.009], [0.101, 0]], V(-0.04, 0.315, 0.072), Z, 48));
  P.add('polish', latheAt([[0, 0.03], [0.045, 0.028], [0.074, 0.018], [0.084, 0.008], [0.086, 0]], V(0.07, 0.325, -0.072), Z.clone().negate(), 48));
  P.add('polish', rbox(0.12, 0.10, 0.03, 0.03, V(-0.14, 0.34, -0.075)));
  for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; P.add('steel', ...hexBolt(V(-0.04 + Math.cos(a) * 0.085, 0.315 + Math.sin(a) * 0.085, 0.09), Z, 0.0045, 0.01)); }
  for (let i = 0; i < 2; i++) P.add(o.case, rbox(0.24, 0.006, 0.12, 0.002, V(0.0, 0.18 - i * 0.011, 0)));
  // gruppo termico inclinato di 12° in avanti: cilindri, testa, coperchio valvole
  const tilt = -12 * D2R, q = qAxis(Z, tilt), a = V(Math.sin(12 * D2R), Math.cos(12 * D2R), 0), B = V(0.06, 0.47, 0);
  const at = (t, f = 0) => B.clone().addScaledVector(a, t).add(V(Math.cos(12 * D2R) * f, -Math.sin(12 * D2R) * f, 0));
  P.add(core, rbox(0.10, 0.17, 0.17, 0.02, at(0.085), q));
  for (let i = 0; i < 11; i++) P.add(fin, rbox(0.15 + (i > 8 ? 0.008 : 0), 0.0046, 0.215, 0.002, at(0.014 + i * 0.0145), q));
  P.add(core, rbox(0.12, 0.085, 0.19, 0.02, at(0.215), q));
  for (let i = 0; i < 5; i++) P.add(fin, rbox(0.168, 0.0046, 0.228, 0.002, at(0.178 + i * 0.0145), q));
  P.add(o.cover, rbox(0.13, 0.042, 0.2, 0.016, at(0.272), q));
  P.add(o.cover, mirror((s) => rbox(0.05, 0.02, 0.06, 0.008, at(0.296, 0.02).add(V(0, 0, s * 0.05)), q)));
  P.add('steel', ...mirror((s) => [0.04, -0.04].map((f) => hexBolt(at(0.293, f).add(V(0, 0, s * 0.085)), a, 0.004, 0.01))));
  // candele e cavi
  P.add('black', ...mirror((s) => [cyl(at(0.262, 0.065).add(V(0, 0, s * 0.045)), at(0.262, 0.095).add(V(0, 0.02, s * 0.045)), 0.008, 0.008, 8)]));
  // carburatori con cornetti cromati
  P.add('rubber', ...mirror((s) => [cyl(at(0.215, -0.062).add(V(0, 0, s * 0.048)), V(-0.01, 0.70, s * 0.05), 0.021, 0.021, 14)]));
  P.add(o.case, ...mirror((s) => [cyl(V(-0.01, 0.70, s * 0.05), V(-0.075, 0.703, s * 0.052), 0.026, 0.026, 16), rbox(0.04, 0.05, 0.03, 0.008, V(-0.04, 0.67, s * 0.052))]));
  P.add('chrome', ...mirror((s) => [latheAt([[0.024, 0], [0.027, 0.025], [0.034, 0.042], [0.04, 0.05], [0.036, 0.052]], V(-0.075, 0.703, s * 0.052), X.clone().negate(), 24)]));
  // tubi dell'olio
  P.add('rubber', sweep([V(-0.18, 0.43, 0.03), V(-0.12, 0.6, 0.02), at(0.24, -0.06).add(V(0, 0, 0.0))], { r: 0.006, rad: 8, segs: 14 }));
  P.add('black', rbox(0.08, 0.07, 0.022, 0.01, V(-0.12, 0.33, 0.09)));     // carter pignone
  return { port: (s) => at(0.215, 0.064).add(V(0, 0, s * 0.045)) };
}

/* ───────── i tre mezzi ───────── */
/**
 * Ogni costruttore ritorna { spec, mounts: [{ step, name, part: Part | Group, off, spin, bolts: [[p, dir]], wheel?: 'F'|'R' }] }.
 * spec: assi, raggi, punti di luce, sprocket.
 */
function* cafe(mats) {
  const S = { name: 'strale', AF: V(0.70, 0.315), AR: V(-0.70, 0.315), RF: 0.315, RR: 0.315, rake: 25, forkZ: 0.092 };
  const F = forkLine(S.AF, S.rake), { d } = F;
  yield S;
  /* 1. telaio */
  {
    const P = new Part();
    const H0 = F.at(0.58, 0.05), H1 = F.at(0.77, 0.05);
    P.add('frame', cyl(H0.clone().addScaledVector(d, -0.015), H1.clone().addScaledVector(d, 0.012), 0.028, 0.028, 20));
    P.add('frame', sweep([H1.clone().add(V(-0.01, -0.025, 0)), V(0.15, 0.912, 0), V(-0.16, 0.862, 0)], { r: 0.02, caps: true }));
    P.add('frame', ...mirror((s) => [
      sweep([V(H0.x - 0.004, H0.y + 0.03, s * 0.022), V(0.37, 0.66, s * 0.06), V(0.31, 0.40, s * 0.083), V(0.25, 0.22, s * 0.086), V(0.12, 0.165, s * 0.086), V(-0.12, 0.17, s * 0.086), V(-0.24, 0.22, s * 0.086), V(-0.28, 0.34, s * 0.086), V(-0.25, 0.56, s * 0.086), V(-0.17, 0.85, s * 0.086)], { r: 0.0155, segs: 60 }),
      sweep([V(H1.x - 0.012, H1.y - 0.035, s * 0.03), V(0.12, 0.905, s * 0.07), V(-0.17, 0.855, s * 0.086), V(-0.55, 0.845, s * 0.086), V(-0.76, 0.842, s * 0.07), V(-0.81, 0.84, 0.0)], { r: 0.014, segs: 50 }),
      sweep([V(-0.28, 0.36, s * 0.086), V(-0.565, 0.845, s * 0.086)], { r: 0.013 }),
      cyl(V(-0.535, 0.79, s * 0.086), V(-0.535, 0.79, s * 0.13), 0.011, 0.011, 10),
    ]));
    // forcellone con il tubo del perno e la traversa
    P.add('dark', cyl(V(-0.25, 0.36, -0.125), V(-0.25, 0.36, 0.125), 0.017, 0.017, 16));
    P.add('frame', ...mirror((s) => [sweep([V(-0.25, 0.36, s * 0.112), V(-0.48, 0.342, s * 0.112), V(-0.70, 0.318, s * 0.112)], { r: 0.019, ky: 1.3, sq: 3, planar: true, rad: 16 }),
      rbox(0.05, 0.034, 0.008, 0.003, V(-0.70, 0.316, s * 0.118)), cyl(V(-0.60, 0.352, s * 0.112), V(-0.60, 0.352, s * 0.135), 0.01, 0.01, 10)]));
    P.add('frame', cyl(V(-0.33, 0.35, -0.112), V(-0.33, 0.35, 0.112), 0.012, 0.012, 12));
    // pedane e piastre del motore
    P.add('dark', ...mirror((s) => [rbox(0.07, 0.05, 0.007, 0.004, V(-0.24, 0.31, s * 0.095)), rbox(0.05, 0.06, 0.007, 0.004, V(0.25, 0.27, s * 0.093))]));
    P.add('rubber', ...mirror((s) => [cyl(V(-0.24, 0.315, s * 0.1), V(-0.24, 0.315, s * 0.18), 0.012, 0.012, 12)]));
    P.add('plastic', rbox(0.2, 0.16, 0.13, 0.02, V(-0.35, 0.62, 0)));
    yield ({ step: 0, name: 'telaio', part: P, off: V(0, 0.05, 0), spin: 0, bolts: [[V(-0.25, 0.36, 0.13), Z], [V(-0.25, 0.36, -0.13), Z.clone().negate()]] });
  }
  /* 2. motore e scarichi */
  {
    const P = new Part();
    const e = twinEngine(P, { case: 'cast', fin: 'polish', core: 'cast', cover: 'polish' });
    P.add('chrome', ...mirror((s) => {
      const pts = [e.port(s), V(0.235, 0.64, s * 0.06), V(0.288, 0.53, s * 0.088), V(0.29, 0.37, s * 0.125), V(0.22, 0.235, s * 0.142), V(0.08, 0.205, s * 0.15), V(-0.15, 0.215, s * 0.16), V(-0.30, 0.24, s * 0.168)];
      return [sweep(pts, { r: 0.019, segs: 50 }), latheAt([[0, 0], [0.02, 0], [0.022, 0.03], [0.04, 0.12], [0.051, 0.45], [0.052, 0.555], [0.046, 0.58], [0.03, 0.586], [0, 0.586]], V(-0.30, 0.24, s * 0.168), V(-0.58, 0.105, 0).normalize(), 32)];
    }));
    P.add('black', ...mirror((s) => [place(new THREE.TorusGeometry(0.021, 0.004, 6, 16), e.port(s).add(V(0.008, -0.002, 0)), qAlign(Z, V(0.9, -0.4, 0)))]));
    yield ({ step: 1, name: 'motore', part: P, off: V(0, -0.5, 0.6), spin: 0.5, bolts: [[V(0.25, 0.27, 0.1), Z], [V(0.25, 0.27, -0.1), Z.clone().negate()]] });
  }
  /* 3. forcella, piastre, semimanubri, parafango, pinza */
  {
    const P = new Part(), z = S.forkZ;
    P.add('alu', ...mirror((s) => [cyl(F.at(-0.035, 0, s * z), F.at(0.34, 0, s * z), 0.027, 0.025, 20), rbox(0.05, 0.05, 0.044, 0.01, F.at(0.0, 0, s * z), qAlign(Y, d))]));
    P.add('chrome', ...mirror((s) => [cyl(F.at(0.32, 0, s * z), F.at(0.79, 0, s * z), 0.0185, 0.0185, 20)]));
    P.add('rubber', ...mirror((s) => [cyl(F.at(0.335, 0, s * z), F.at(0.355, 0, s * z), 0.0265, 0.021, 18)]));
    P.add('dark', rbox(0.095, 0.03, 0.26, 0.008, F.at(0.60, 0.022), qAlign(Y, d)));
    P.add('polish', rbox(0.095, 0.022, 0.26, 0.008, F.at(0.765, 0.022), qAlign(Y, d)));
    P.add('chrome', place(new THREE.CylinderGeometry(0.014, 0.014, 0.012, 6), F.at(0.785, 0.045), qAlign(Y, d)));
    P.add('chrome', ...mirror((s) => [place(new THREE.CylinderGeometry(0.019, 0.019, 0.01, 18), F.at(0.795, 0, s * z), qAlign(Y, d))]));
    const bars = [];
    for (const s of [1, -1]) {
      P.add('dark', cyl(F.at(0.69, 0, s * z), F.at(0.735, 0, s * z), 0.026, 0.026, 16));
      bars.push(barSide(P, [F.at(0.712, 0, z).add(V(0, 0, 0.02)), V(0.37, 0.956, 0.2), V(0.315, 0.932, 0.325)], s));
    }
    // cavo del freno fino alla pinza
    const cal = S.AF.clone().addScaledVector(F.pb, 0.09).addScaledVector(d, 0.1);
    P.add('rubber', sweep([bars[0].end.clone().add(V(0.05, 0.02, -0.17)), V(0.45, 0.99, 0.12), V(0.5, 0.75, 0.115), F.at(0.25, 0.04, 0.1), V(cal.x, cal.y + 0.03, 0.09)], { r: 0.0045, rad: 6, segs: 30 }));
    P.add('caliper', rbox(0.072, 0.04, 0.042, 0.01, V(cal.x, cal.y, 0.058), qAxis(Z, Math.atan2(cal.y - S.AF.y, cal.x - S.AF.x) + Math.PI / 2)));
    P.add('alu', sweep([F.at(0.05, 0, 0.092), V(cal.x + 0.01, cal.y - 0.02, 0.08)], { r: 0.008 }));
    // parafango corto in tinta con i suoi steli
    P.add('paint', sectionSweep(crescent(0.135, 0.003, 0.028), arcFrame(S.AF, S.RF + 0.028, 42 * D2R, 126 * D2R), 36));
    P.add('chrome', ...mirror((s) => [cyl(F.at(0.08, 0, s * 0.085), V(S.AF.x + Math.cos(50 * D2R) * 0.345, S.AF.y + Math.sin(50 * D2R) * 0.345, s * 0.058), 0.004, 0.004, 6), cyl(F.at(0.12, 0, s * 0.085), V(S.AF.x + Math.cos(110 * D2R) * 0.345, S.AF.y + Math.sin(110 * D2R) * 0.345, s * 0.058), 0.004, 0.004, 6)]));
    yield ({ step: 2, name: 'forcella', part: P, off: V(0.6, 0.38, 0), spin: 0.9, bolts: [[F.at(0.8, 0.045), d]], ends: bars });
    S.bars = bars;
  }
  /* 4. ruote, ammortizzatori, catena */
  {
    const front = wheelPart({ R: S.RF, rim: 0.2286, tw: 0.1, kind: 'spoke', disc: { r: 0.15, z: 0.056 } });
    const rear = wheelPart({ R: S.RR, rim: 0.2286, tw: 0.125, kind: 'spoke', drum: -0.06, sprocket: { z: 0.082, teeth: 40, r: 0.1 } });
    yield ({ step: 3, name: 'ruota anteriore', part: front, wheel: 'F', at: S.AF, off: V(0.8, 0.0, 0.45), spin: 0, bolts: [[S.AF.clone().setZ(0.095), Z]] });
    yield ({ step: 3, name: 'ruota posteriore', part: rear, wheel: 'R', at: S.AR, off: V(-0.8, 0.0, 0.45), spin: 0, bolts: [[S.AR.clone().setZ(0.125), Z]], delay: 0.15 });
    const P = new Part();
    for (const s of [1, -1]) shock(P, V(-0.60, 0.352, s * 0.134), V(-0.535, 0.79, s * 0.134));
    P.add('dark', place(sprocketGeo(15, 0.042, 0), V(-0.13, 0.33, 0.082)));
    yield ({ step: 3, name: 'ammortizzatori', part: P, off: V(-0.2, 0.35, 0.5), spin: 0.6, bolts: [[V(-0.535, 0.79, 0.15), Z]], delay: 0.3, chain: { F: V(-0.13, 0.33), rF: 0.042, rR: 0.1, z: 0.082 } });
  }
  /* 5. serbatoio, fianchetti, stemma */
  {
    const P = new Part();
    const TC = V(0.03, 0.945, 0), L = 0.27, W = 0.158;
    const tank = (x, y, z) => {
      const sx = sq(x, 2.4), sy = sq(y, 2.6), sz = sq(z, 2.4);
      const top = 0.105 - (sx < 0 ? 0.075 * sx * sx : 0.04 * sx * sx), bot = 0.085;
      const knee = 1 - 0.16 * Math.exp(-((sx + 0.5) ** 2) / 0.08) * Math.exp(-(sy * sy) / 0.4);
      const hw = W * (1 - 0.22 * Math.max(0, -sx) ** 1.6 - 0.1 * Math.max(0, sx) ** 2) * knee * (sy > 0 ? 1 - 0.35 * sy ** 4 : 1);
      let Y0 = sy > 0 ? sy * top : sy * bot;
      if (sy < 0) Y0 += 0.062 * -sy * (1 - sz * sz) ** 2;
      return V(TC.x + L * sx, TC.y + Y0, hw * sz);
    };
    P.add('paint', blob(tank, 26));
    const cap = surfAt(tank, 0.42, 0.9, 0);
    P.add('chrome', latheAt([[0, 0], [0.038, 0], [0.04, 0.008], [0.036, 0.016], [0.02, 0.02], [0, 0.021]], cap.p.clone().addScaledVector(cap.n, -0.004), cap.n, 32));
    P.add('steel', ...hexBolt(cap.p.clone().addScaledVector(cap.n, 0.016).add(V(0.022, 0, 0)), cap.n, 0.004, 0.006));
    for (const s of [1, -1]) {
      const kp = surfAt(tank, -0.5, -0.05, s);
      P.add('rubber', place(new THREE.SphereGeometry(1, sg(20), sg(12)), kp.p.clone().addScaledVector(kp.n, -0.004), qAlign(Z, kp.n), V(0.07, 0.045, 0.008)));
      const bd = surfAt(tank, 0.25, 0.12, s);
      const g = textGeo('ROMBO', 0.026, 0.0035, { bevel: 0.05 });
      const right = s > 0 ? X.clone() : X.clone().negate();
      // assi del badge: x lungo la direzione di lettura, z lungo la normale
      const zA = bd.n.clone(), xA = right.clone().sub(zA.clone().multiplyScalar(right.dot(zA))).normalize(), yA = zA.clone().cross(xA);
      const m = new THREE.Matrix4().makeBasis(xA, yA, zA).setPosition(bd.p.clone().addScaledVector(zA, -0.0005));
      g.applyMatrix4(m);
      P.add('chrome', g);
    }
    const panel = (s) => (x, y, z) => {
      const sx = sq(x, 3), sy = sq(y, 3), sz = sq(z, 2.2);
      const top = 0.832, bot = 0.6 + 0.1 * (1 - (sx + 1) / 2);
      return V(-0.33 + 0.12 * sx, (top + bot) / 2 + ((top - bot) / 2) * sy, s * (0.112 + 0.012 * sz));
    };
    P.add('paint', ...mirror((s) => [blob(panel(s), 14)]));
    yield ({ step: 4, name: 'serbatoio', part: P, off: V(0, 0.6, 0.15), spin: 0.4, bolts: [[V(-0.2, 0.93, 0), Y]] });
  }
  /* 6. sella monoposto con codino */
  {
    const P = new Part();
    const seat = (x, y, z) => {
      const sx = sq(x, 2.6), sy = sq(y, 3), sz = sq(z, 3);
      const hw = 0.105 + 0.025 * (1 - sx) / 2;
      const pleat = sy > 0 ? -0.0035 * Math.abs(Math.sin(sx * Math.PI * 3)) ** 0.5 * (1 - sz * sz) : 0;
      return V(-0.425 + 0.18 * sx, 0.852 + (sy + 1) / 2 * (0.092 + 0.008 * (1 - sx) / 2) + pleat * (sy + 1) / 2, hw * sz);
    };
    P.add('leather', blob(seat, 26));
    // cuciture: anello sul bordo e righe trasversali nelle pieghe
    const stitches = [];
    const N = QUALITY.lite ? 60 : 110;
    for (let i = 0; i < N; i++) {
      const a = (i / N) * TAU, b = ((i + 0.5) / N) * TAU, y0 = 0.45, rr = Math.sqrt(1 - y0 * y0);
      const p0 = seat(Math.cos(a) * rr, y0, Math.sin(a) * rr), p1 = seat(Math.cos(b) * rr, y0, Math.sin(b) * rr);
      const c = V(-0.425, 0.9, 0); stitches.push(cyl(p0.sub(c).multiplyScalar(1.012).add(c), p1.sub(c).multiplyScalar(1.012).add(c), 0.0011, 0.0011, 4));
    }
    for (const kx of [-0.66, -0.33, 0, 0.33, 0.66]) {
      const xs = Math.sign(kx) * Math.abs(kx) ** (1 / 1.3);
      for (let j = -6; j < 6; j++) {
        const z0 = j / 8, z1 = (j + 0.55) / 8;
        const p0 = seat(xs, Math.sqrt(Math.max(0, 1 - xs * xs - z0 * z0)), z0), p1 = seat(xs, Math.sqrt(Math.max(0, 1 - xs * xs - z1 * z1)), z1);
        stitches.push(cyl(p0.add(V(0, 0.0012, 0)), p1.add(V(0, 0.0012, 0)), 0.001, 0.001, 4));
      }
    }
    P.add('stitch', stitches);
    const hump = (x, y, z) => {
      const sx = sq(x, 2.4), sy = sq(y, 2.8), sz = sq(z, 2.6);
      const hw = 0.13 - 0.04 * (1 - sx) / 2;
      const top = 0.975 + 0.05 * Math.sin((sx + 1) / 2 * Math.PI) - 0.025 * (1 - sx) / 2;
      return V(-0.73 + 0.17 * sx, 0.835 + (sy + 1) / 2 * (top - 0.835), hw * sz * (sy > 0 ? 1 - 0.2 * sy ** 4 : 1));
    };
    P.add('paint', blob(hump, 20));
    yield ({ step: 5, name: 'sella', part: P, off: V(-0.45, 0.55, 0), spin: 0.5, bolts: [[V(-0.62, 0.955, 0), Y]] });
  }
  /* 7. fanale, strumenti, specchietti, fanalino */
  {
    const P = new Part();
    const HLb = V(0.485, 0.885, 0);
    S.light = headlamp(P, HLb, X.clone(), 0.09, 0.098);
    P.add('chrome', ...mirror((s) => [cyl(F.at(0.62, 0, s * 0.092), V(0.53, 0.885, s * 0.086), 0.006, 0.006, 8), place(new THREE.CylinderGeometry(0.011, 0.011, 0.012, 12), V(0.53, 0.885, s * 0.084), qAlign(Y, Z))]));
    const top = F.at(0.79, 0.0);
    for (const s of [1, -1]) gauge(P, top.clone().add(V(-0.03, 0.03, s * 0.052)), V(-0.42, 0.9, 0).normalize(), 0.04);
    P.add('dark', rbox(0.05, 0.012, 0.15, 0.004, top.clone().add(V(-0.02, 0.012, 0)), qAlign(Y, V(-0.42, 0.9, 0))));
    for (const s of [1, -1]) {
      const g = S.bars[s > 0 ? 0 : 1];
      const tip = g.end.clone().add(V(-0.01, -0.03, s * 0.05));
      mirrorHead(P, g.end.clone().addScaledVector(g.dir, 0.008), tip, V(-1, 0.1, s * 0.15).normalize(), 0.038);
    }
    tailLamp(P, V(-0.895, 0.93, 0), X.clone().negate(), 0.034);
    S.tail = V(-0.92, 0.915, 0);
    yield ({ step: 6, name: 'fanale', part: P, off: V(0.55, 0.4, 0.2), spin: 1.1, bolts: [[V(0.53, 0.885, 0.095), Z]] });
  }
}

function* scrambler(mats) {
  const S = { name: 'sterro', AF: V(0.74, 0.345), AR: V(-0.70, 0.33), RF: 0.345, RR: 0.33, rake: 26, forkZ: 0.094 };
  const F = forkLine(S.AF, S.rake), { d } = F;
  yield S;
  {
    const P = new Part();
    const H0 = F.at(0.585, 0.05), H1 = F.at(0.775, 0.05);
    P.add('frame', cyl(H0.clone().addScaledVector(d, -0.015), H1.clone().addScaledVector(d, 0.012), 0.028, 0.028, 20));
    P.add('frame', sweep([H1.clone().add(V(-0.01, -0.025, 0)), V(0.16, 0.93, 0), V(-0.14, 0.88, 0)], { r: 0.02, caps: true }));
    P.add('frame', ...mirror((s) => [
      sweep([V(H0.x - 0.004, H0.y + 0.03, s * 0.022), V(0.38, 0.66, s * 0.06), V(0.31, 0.40, s * 0.083), V(0.25, 0.22, s * 0.086), V(0.12, 0.165, s * 0.086), V(-0.12, 0.17, s * 0.086), V(-0.24, 0.22, s * 0.086), V(-0.28, 0.34, s * 0.086), V(-0.25, 0.56, s * 0.086), V(-0.15, 0.87, s * 0.086)], { r: 0.0155, segs: 60 }),
      sweep([V(H1.x - 0.012, H1.y - 0.035, s * 0.03), V(0.13, 0.92, s * 0.07), V(-0.15, 0.875, s * 0.086), V(-0.60, 0.86, s * 0.086), V(-0.80, 0.858, s * 0.07), V(-0.85, 0.856, 0.0)], { r: 0.014, segs: 50 }),
      sweep([V(-0.28, 0.36, s * 0.086), V(-0.58, 0.86, s * 0.086)], { r: 0.013 }),
      cyl(V(-0.545, 0.80, s * 0.086), V(-0.545, 0.80, s * 0.13), 0.011, 0.011, 10),
    ]));
    P.add('dark', cyl(V(-0.25, 0.36, -0.125), V(-0.25, 0.36, 0.125), 0.017, 0.017, 16));
    P.add('frame', ...mirror((s) => [sweep([V(-0.25, 0.36, s * 0.112), V(-0.48, 0.345, s * 0.112), V(-0.70, 0.333, s * 0.112)], { r: 0.019, ky: 1.3, sq: 3, planar: true, rad: 16 }),
      rbox(0.05, 0.034, 0.008, 0.003, V(-0.70, 0.331, s * 0.118)), cyl(V(-0.61, 0.36, s * 0.112), V(-0.61, 0.36, s * 0.135), 0.01, 0.01, 10)]));
    P.add('frame', cyl(V(-0.32, 0.352, -0.112), V(-0.32, 0.352, 0.112), 0.012, 0.012, 12));
    P.add('dark', ...mirror((s) => [rbox(0.07, 0.05, 0.007, 0.004, V(-0.22, 0.32, s * 0.095)), rbox(0.05, 0.06, 0.007, 0.004, V(0.25, 0.27, s * 0.093))]));
    P.add('steel', ...mirror((s) => [rbox(0.05, 0.014, 0.08, 0.004, V(-0.22, 0.325, s * 0.14))]));
    P.add('plastic', rbox(0.2, 0.16, 0.13, 0.02, V(-0.35, 0.63, 0)));
    yield ({ step: 0, name: 'telaio', part: P, off: V(0, 0.05, 0), spin: 0, bolts: [[V(-0.25, 0.36, 0.13), Z]] });
  }
  {
    const P = new Part();
    const e = twinEngine(P, { case: 'black', fin: 'black', core: 'black', cover: 'polish' });
    // paramotore in alluminio
    P.add('alu', sectionSweep([[-0.08, 0], [0.08, 0], [0.08, 0.005], [-0.08, 0.005]], (t) => { const x = 0.27 - t * 0.48; const y = 0.15 + 0.06 * Math.max(0, (x - 0.12) / 0.15) ** 2; return { p: V(x, y, 0), n: Y.clone(), b: Z.clone() }; }, 24));
    // 2 in 1 alto a destra con paracalore
    const hdr = [e.port(1), V(0.24, 0.62, 0.07), V(0.275, 0.48, 0.115), V(0.19, 0.36, 0.17), V(0.0, 0.37, 0.19), V(-0.2, 0.45, 0.205), V(-0.36, 0.56, 0.215)];
    P.add('chrome', sweep(hdr, { r: 0.02, segs: 50 }));
    P.add('chrome', sweep([e.port(-1), V(0.24, 0.62, -0.07), V(0.29, 0.47, -0.07), V(0.27, 0.33, -0.01), V(0.2, 0.31, 0.11), V(0.1, 0.35, 0.18)], { r: 0.019, segs: 50 }));
    const mdir = V(-0.49, 0.15, 0).normalize();
    P.add('black', latheAt([[0, 0], [0.024, 0], [0.05, 0.04], [0.052, 0.4], [0.05, 0.43], [0, 0.432]], V(-0.36, 0.56, 0.218), mdir, 32));
    P.add('chrome', latheAt([[0.02, 0.43], [0.024, 0.47], [0.02, 0.48]], V(-0.36, 0.56, 0.218), mdir, 16));
    P.add('dark', sectionSweep(crescent(0.075, 0.003, 0.012).map(([a, b]) => [a, b + 0.054]), (t) => { const p = V(-0.4, 0.572, 0.218).addScaledVector(mdir, t * 0.3); return { p, n: V(0, 0, 1), b: V(-mdir.y, mdir.x, 0) }; }, 12));
    P.add('black', ...mirror((s) => [place(new THREE.TorusGeometry(0.021, 0.004, 6, 16), e.port(s).add(V(0.008, -0.002, 0)), qAlign(Z, V(0.9, -0.4, 0)))]));
    yield ({ step: 1, name: 'motore', part: P, off: V(0, -0.5, 0.6), spin: 0.5, bolts: [[V(0.25, 0.27, 0.1), Z]] });
  }
  {
    const P = new Part(), z = S.forkZ;
    P.add('alu', ...mirror((s) => [cyl(F.at(-0.035, 0, s * z), F.at(0.3, 0, s * z), 0.027, 0.025, 20), rbox(0.05, 0.05, 0.044, 0.01, F.at(0.0, 0, s * z), qAlign(Y, d))]));
    P.add('chrome', ...mirror((s) => [cyl(F.at(0.28, 0, s * z), F.at(0.8, 0, s * z), 0.0185, 0.0185, 20)]));
    // soffietti in gomma sugli steli
    const bell = []; for (let i = 0; i <= 18; i++) bell.push([i % 2 ? 0.029 : 0.024, i * 0.012]);
    P.add('rubber', ...mirror((s) => [latheAt(bell, F.at(0.3, 0, s * z), d, 20)]));
    P.add('dark', rbox(0.095, 0.03, 0.26, 0.008, F.at(0.60, 0.022), qAlign(Y, d)));
    P.add('polish', rbox(0.095, 0.022, 0.26, 0.008, F.at(0.775, 0.022), qAlign(Y, d)));
    P.add('dark', ...mirror((s) => [cyl(F.at(0.785, 0.02, s * 0.04), F.at(0.785, 0.02, s * 0.04).add(V(-0.01, 0.06, 0)), 0.013, 0.013, 12)]));
    const top = F.at(0.785, 0.02).add(V(-0.012, 0.068, 0));
    const bars = [];
    for (const s of [1, -1]) bars.push(barSide(P, [top.clone().add(V(0, 0, 0)), top.clone().add(V(-0.01, 0.005, 0.13)), top.clone().add(V(-0.07, 0.045, 0.27)), top.clone().add(V(-0.13, 0.055, 0.385))], s));
    P.add('chrome', cyl(top.clone().add(V(-0.012, 0.03, -0.13)), top.clone().add(V(-0.012, 0.03, 0.13)), 0.008, 0.008, 10));
    P.add('dark', rbox(0.03, 0.03, 0.09, 0.006, top));
    const cal = S.AF.clone().addScaledVector(F.pb, 0.09).addScaledVector(d, 0.1);
    P.add('rubber', sweep([bars[0].end.clone().add(V(0.05, 0.02, -0.2)), V(0.47, 1.05, 0.12), V(0.55, 0.78, 0.115), F.at(0.25, 0.04, 0.1), V(cal.x, cal.y + 0.03, 0.09)], { r: 0.0045, rad: 6, segs: 30 }));
    P.add('gold', rbox(0.072, 0.04, 0.042, 0.01, V(cal.x, cal.y, 0.058), qAxis(Z, Math.atan2(cal.y - S.AF.y, cal.x - S.AF.x) + Math.PI / 2)));
    P.add('paint', sectionSweep(crescent(0.14, 0.003, 0.03), arcFrame(S.AF, S.RF + 0.03, 40 * D2R, 118 * D2R), 36));
    P.add('chrome', ...mirror((s) => [cyl(F.at(0.08, 0, s * 0.085), V(S.AF.x + Math.cos(48 * D2R) * 0.378, S.AF.y + Math.sin(48 * D2R) * 0.378, s * 0.06), 0.004, 0.004, 6), cyl(F.at(0.12, 0, s * 0.085), V(S.AF.x + Math.cos(105 * D2R) * 0.378, S.AF.y + Math.sin(105 * D2R) * 0.378, s * 0.06), 0.004, 0.004, 6)]));
    yield ({ step: 2, name: 'forcella', part: P, off: V(0.6, 0.38, 0), spin: 0.9, bolts: [[top.clone().add(V(0, 0.02, 0)), Y]] });
    S.bars = bars;
  }
  {
    const front = wheelPart({ R: S.RF, rim: 0.2413, tw: 0.1, kind: 'spoke', knob: true, disc: { r: 0.15, z: 0.056 } });
    const rear = wheelPart({ R: S.RR, rim: 0.2159, tw: 0.13, kind: 'spoke', knob: true, drum: -0.06, sprocket: { z: 0.082, teeth: 42, r: 0.105 } });
    yield ({ step: 3, name: 'ruota anteriore', part: front, wheel: 'F', at: S.AF, off: V(0.8, 0, 0.45), spin: 0, bolts: [[S.AF.clone().setZ(0.095), Z]] });
    yield ({ step: 3, name: 'ruota posteriore', part: rear, wheel: 'R', at: S.AR, off: V(-0.8, 0, 0.45), spin: 0, bolts: [[S.AR.clone().setZ(0.125), Z]], delay: 0.15 });
    const P = new Part();
    for (const s of [1, -1]) shock(P, V(-0.61, 0.36, s * 0.134), V(-0.545, 0.80, s * 0.134), { springMat: 'caliper' });
    P.add('dark', place(sprocketGeo(15, 0.042, 0), V(-0.13, 0.33, 0.082)));
    yield ({ step: 3, name: 'ammortizzatori', part: P, off: V(-0.2, 0.35, 0.5), spin: 0.6, bolts: [[V(-0.545, 0.80, 0.15), Z]], delay: 0.3, chain: { F: V(-0.13, 0.33), rF: 0.042, rR: 0.105, z: 0.082 } });
  }
  {
    const P = new Part();
    const TC = V(0.05, 0.965, 0), L = 0.255, W = 0.172;
    const tank = (x, y, z) => {
      const sx = sq(x, 2.2), sy = sq(y, 2.4), sz = sq(z, 2.3);
      const top = 0.11 - (sx < 0 ? 0.06 * sx * sx : 0.03 * sx * sx), bot = 0.085;
      const hw = W * (1 - 0.3 * Math.max(0, -sx) ** 1.4 - 0.06 * Math.max(0, sx) ** 2) * (sy > 0 ? 1 - 0.3 * sy ** 4 : 1);
      let Y0 = sy > 0 ? sy * top : sy * bot;
      if (sy < 0) Y0 += 0.065 * -sy * (1 - sz * sz) ** 2;
      return V(TC.x + L * sx, TC.y + Y0, hw * sz);
    };
    P.add('paint', blob(tank, 24));
    const cap = surfAt(tank, 0.3, 0.92, 0);
    P.add('chrome', latheAt([[0, 0], [0.036, 0], [0.038, 0.01], [0.03, 0.016], [0, 0.018]], cap.p.clone().addScaledVector(cap.n, -0.004), cap.n, 32));
    for (const s of [1, -1]) {
      const kp = surfAt(tank, -0.45, -0.1, s);
      for (let i = 0; i < 5; i++) P.add('rubber', place(new THREE.CylinderGeometry(0.006, 0.006, 0.08, 8), kp.p.clone().addScaledVector(kp.n, 0.002).add(V(-0.03 + i * 0.016, 0, 0)), qAlign(Y, Y)));
      const bd = surfAt(tank, 0.2, 0.15, s);
      const g = textGeo('ROMBO', 0.024, 0.0035, { bevel: 0.05 });
      const right = s > 0 ? X.clone() : X.clone().negate();
      const zA = bd.n.clone(), xA = right.clone().sub(zA.clone().multiplyScalar(right.dot(zA))).normalize(), yA = zA.clone().cross(xA);
      g.applyMatrix4(new THREE.Matrix4().makeBasis(xA, yA, zA).setPosition(bd.p.clone().addScaledVector(zA, -0.0005)));
      P.add('chrome', g);
    }
    const panel = (s) => (x, y, z) => {
      const sx = sq(x, 2.2), sy = sq(y, 2.2), sz = sq(z, 2.2);
      return V(-0.31 + 0.1 * sx, 0.72 + 0.1 * sy, s * (0.112 + 0.013 * sz));
    };
    P.add('paint', ...mirror((s) => [blob(panel(s), 14)]));
    yield ({ step: 4, name: 'serbatoio', part: P, off: V(0, 0.6, 0.15), spin: 0.4, bolts: [[V(-0.15, 0.95, 0), Y]] });
  }
  {
    const P = new Part();
    const seat = (x, y, z) => {
      const sx = sq(x, 3), sy = sq(y, 3.2), sz = sq(z, 3);
      const hw = 0.12 - 0.01 * (1 - sx) / 2;
      const rib = sy > 0 ? -0.003 * Math.abs(Math.sin(sx * Math.PI * 9)) ** 0.6 * (1 - sz * sz) : 0;
      return V(-0.47 + 0.33 * sx, 0.875 + (sy + 1) / 2 * 0.075 + rib * (sy + 1) / 2, hw * sz);
    };
    P.add('leatherBlack', blob(seat, 30));
    const stitches = [];
    const N = QUALITY.lite ? 70 : 130;
    for (let i = 0; i < N; i++) {
      const a = (i / N) * TAU, b = ((i + 0.5) / N) * TAU, y0 = 0.5, rr = Math.sqrt(1 - y0 * y0);
      const c = V(-0.47, 0.91, 0);
      stitches.push(cyl(seat(Math.cos(a) * rr, y0, Math.sin(a) * rr).sub(c).multiplyScalar(1.01).add(c), seat(Math.cos(b) * rr, y0, Math.sin(b) * rr).sub(c).multiplyScalar(1.01).add(c), 0.0011, 0.0011, 4));
    }
    P.add('stitch', stitches);
    // parafango posteriore corto in tinta e portatarga
    P.add('paint', sectionSweep(crescent(0.15, 0.003, 0.03), arcFrame(S.AR, S.RR + 0.04, 60 * D2R, 128 * D2R), 30));
    P.add('dark', ...mirror((s) => [cyl(V(-0.75, 0.86, s * 0.086), V(S.AR.x + Math.cos(110 * D2R) * 0.37, S.AR.y + Math.sin(110 * D2R) * 0.37, s * 0.07), 0.007, 0.007, 8)]));
    yield ({ step: 5, name: 'sella', part: P, off: V(-0.45, 0.55, 0), spin: 0.5, bolts: [[V(-0.77, 0.95, 0), Y]] });
  }
  {
    const P = new Part();
    S.light = headlamp(P, V(0.51, 0.91, 0), X.clone(), 0.08, 0.09, { grille: true });
    P.add('dark', ...mirror((s) => [cyl(F.at(0.62, 0, s * 0.094), V(0.55, 0.91, s * 0.078), 0.006, 0.006, 8)]));
    gauge(P, F.at(0.79, 0.0).add(V(-0.035, 0.1, 0)), V(-0.45, 0.9, 0).normalize(), 0.044);
    for (const s of [1, -1]) {
      const g = S.bars[s > 0 ? 0 : 1];
      const base = g.end.clone().addScaledVector(g.dir, -0.15).add(V(0.0, 0.015, 0));
      mirrorHead(P, base, base.clone().add(V(-0.02, 0.16, s * 0.05)), V(-1, 0.15, s * 0.1).normalize(), 0.036);
    }
    tailLamp(P, V(S.AR.x + Math.cos(118 * D2R) * 0.40, S.AR.y + Math.sin(118 * D2R) * 0.40, 0), V(-0.5, 0.86, 0).normalize(), 0.024);
    S.tail = V(-0.93, 0.7, 0);
    yield ({ step: 6, name: 'fanale', part: P, off: V(0.55, 0.4, 0.2), spin: 1.1, bolts: [[V(0.55, 0.91, 0.085), Z]] });
  }
}

function* scooter(mats) {
  const S = { name: 'brezza', AF: V(0.62, 0.205), AR: V(-0.58, 0.205), RF: 0.205, RR: 0.205, rake: 0 };
  yield S;
  const colTop = V(0.30, 1.0), colBot = V(0.335, 0.40), colDir = colBot.clone().sub(colTop).normalize();
  /* 1. telaio: spina in acciaio, pianale, cavalletto */
  {
    const P = new Part();
    P.add('frame', cyl(V(0.302, 0.96), V(0.33, 0.5), 0.03, 0.03, 18));
    P.add('frame', sweep([V(0.33, 0.52, 0), V(0.3, 0.36, 0), V(0.18, 0.27, 0), V(-0.1, 0.26, 0), V(-0.22, 0.36, 0), V(-0.34, 0.58, 0), V(-0.76, 0.66, 0)], { r: 0.024, segs: 50 }));
    P.add('frame', ...mirror((s) => [sweep([V(0.3, 0.27, s * 0.13), V(-0.14, 0.265, s * 0.13), V(-0.24, 0.33, s * 0.08)], { r: 0.012 })]));
    P.add('steel', ...mirror((s) => [sweep([V(-0.1, 0.25, s * 0.1), V(-0.2, 0.17, s * 0.13), V(-0.32, 0.12, s * 0.15)], { r: 0.009 })]), cyl(V(-0.32, 0.12, -0.15), V(-0.32, 0.12, 0.15), 0.009, 0.009, 8));
    yield ({ step: 0, name: 'telaio', part: P, off: V(0, 0.05, 0), spin: 0, bolts: [[V(-0.1, 0.27, 0.14), Z]] });
  }
  /* 2. motore oscillante a sinistra con il variatore, marmitta a destra */
  {
    const P = new Part();
    const caseS = smoothShape([[0.02, 0.34], [0.05, 0.25], [0.0, 0.17], [-0.3, 0.15], [-0.56, 0.14], [-0.64, 0.2], [-0.6, 0.27], [-0.36, 0.3], [-0.12, 0.36]]);
    P.add('cast', extrude(caseS, 0.06, -0.11, 0.01, 3, 40));
    P.add('polish', latheAt([[0, 0.02], [0.05, 0.018], [0.07, 0.008], [0.072, 0]], V(-0.58, 0.205, -0.142), Z.clone().negate(), 40));
    P.add('polish', rbox(0.26, 0.09, 0.02, 0.03, V(-0.25, 0.22, -0.143)));
    P.add('black', rbox(0.18, 0.12, 0.13, 0.03, V(-0.06, 0.29, -0.02)));                 // cilindro con convogliatore
    for (let i = 0; i < 6; i++) P.add('cast', rbox(0.006, 0.1, 0.12, 0.002, V(0.04 + i * 0.012, 0.29, -0.02)));
    P.add('plastic', rbox(0.2, 0.08, 0.1, 0.03, V(-0.25, 0.37, -0.09)));                 // filtro aria
    P.add('chrome', sweep([V(0.05, 0.25, 0.0), V(0.0, 0.14, 0.06), V(-0.22, 0.14, 0.1), V(-0.34, 0.18, 0.125)], { r: 0.017, segs: 30 }));
    const md = V(-0.42, 0.03, 0).normalize();
    P.add('black', latheAt([[0, 0], [0.02, 0], [0.055, 0.04], [0.058, 0.38], [0.04, 0.42], [0, 0.42]], V(-0.34, 0.18, 0.125), md, 32));
    P.add('chrome', sectionSweep(crescent(0.09, 0.003, 0.014).map(([a, b]) => [a, b + 0.062]), (t) => { const p = V(-0.38, 0.188, 0.125).addScaledVector(md, t * 0.3); return { p, n: V(0, 0.4, 1).normalize(), b: V(-md.y, md.x, 0) }; }, 12));
    P.add('chrome', latheAt([[0.012, 0.42], [0.014, 0.47], [0.011, 0.48]], V(-0.34, 0.18, 0.125), md, 12));
    shock(P, V(-0.6, 0.28, -0.115), V(-0.5, 0.56, -0.115), { R: 0.022 });
    yield ({ step: 1, name: 'motore', part: P, off: V(0, -0.45, -0.6), spin: 0.5, bolts: [[V(-0.04, 0.32, -0.14), Z.clone().negate()]] });
  }
  /* 3. sterzo a braccio singolo, manubrio, parafango anteriore */
  {
    const P = new Part();
    P.add('chrome', cyl(V(0.296, 1.06), colBot, 0.016, 0.016, 12));
    const arm = [colBot, V(0.38, 0.33, -0.04), V(0.48, 0.3, -0.085), V(0.6, 0.29, -0.09), V(0.67, 0.27, -0.09)];
    P.add('frame', sweep(arm, { r: 0.022, segs: 30 }));
    P.add('cast', sweep([V(0.67, 0.27, -0.09), V(0.62, 0.205, -0.09)], { r: 0.016, caps: true }));
    P.add('chrome', spring(V(0.55, 0.3, -0.09), V(0.64, 0.24, -0.09), 0.018, 0.004, 6));
    P.add('dark', cyl(V(0.62, 0.205, -0.11), V(0.62, 0.205, -0.07), 0.04, 0.04, 24));     // tamburo anteriore
    const top = V(0.3, 1.04, 0);
    const bars = [];
    for (const s of [1, -1]) bars.push(barSide(P, [top.clone(), top.clone().add(V(-0.02, 0.005, 0.12)), top.clone().add(V(-0.05, 0.01, 0.25)), top.clone().add(V(-0.065, 0.008, 0.33))], s, { mat: 'chrome' }));
    P.add('paint', sectionSweep(crescent(0.17, 0.003, 0.045), arcFrame(S.AF, S.RF + 0.035, 5 * D2R, 160 * D2R), 40));
    P.add('chrome', sectionSweep([[-0.006, 0], [0.006, 0], [0.006, 0.006], [-0.006, 0.006]], arcFrame(S.AF, S.RF + 0.035 + 0.045 + 0.002, 5 * D2R, 160 * D2R), 40));
    yield ({ step: 2, name: 'forcella', part: P, off: V(0.6, 0.35, 0), spin: 0.9, bolts: [[top.clone().add(V(0, 0.03, 0)), Y]] });
    S.bars = bars;
  }
  /* 4. ruote da 10 pollici a cinque razze */
  {
    const front = wheelPart({ R: S.RF, rim: 0.127, tw: 0.1, kind: 'cast' });
    const rear = wheelPart({ R: S.RR, rim: 0.127, tw: 0.11, kind: 'cast' });
    yield ({ step: 3, name: 'ruota anteriore', part: front, wheel: 'F', at: S.AF, off: V(0.75, 0, 0.45), spin: 0, bolts: [[S.AF.clone().setZ(0.06), Z]] });
    yield ({ step: 3, name: 'ruota posteriore', part: rear, wheel: 'R', at: S.AR, off: V(-0.75, 0, 0.45), spin: 0, bolts: [[S.AR.clone().setZ(0.06), Z]], delay: 0.15 });
  }
  /* 5. scocca: scudo, pedana, fianchi bombati, stemma */
  {
    const P = new Part();
    const shield = (x, y, z) => {
      const sy = sq(y, 3), sz = sq(z, 3.2), sx = sq(x, 2.4);
      const yy = 0.64 + 0.31 * sy, hn = (yy - 0.33) / 0.62;
      const hw = 0.235 - 0.075 * clamp(hn) ** 1.4;
      const zz = hw * sz;
      const xf = 0.405 - 0.075 * hn - 0.07 * (zz / 0.235) ** 2;
      return V(xf - 0.016 + 0.016 * sx, yy, zz);
    };
    P.add('paint', blob(shield, 24));
    P.add('chrome', sweep([shield(0.4, -0.2, -1), shield(0.4, 0.5, -1), shield(0.4, 0.98, -0.6), shield(0.4, 1, 0), shield(0.4, 0.98, 0.6), shield(0.4, 0.5, 1), shield(0.4, -0.2, 1)], { r: 0.006, rad: 8, segs: 50 }));
    P.add('paint', rbox(0.52, 0.035, 0.38, 0.014, V(0.09, 0.302, 0)));
    for (let i = 0; i < 6; i++) P.add('rubber', rbox(0.44, 0.008, 0.016, 0.004, V(0.1, 0.322, -0.14 + i * 0.056)));
    P.add('chrome', ...mirror((s) => [cyl(V(-0.15, 0.322, s * 0.19), V(0.35, 0.322, s * 0.19), 0.006, 0.006, 8)]));
    // corpo sotto la sella: davanti scende fino al pianale, dietro si alza sopra la ruota
    const core = (x, y, z) => {
      const sx = sq(x, 2.6), sy = sq(y, 2.4), sz = sq(z, 2.4);
      const xx = -0.37 + 0.31 * sx;
      const k = span(xx, -0.26, -0.42), b = 0.3 + 0.2 * k * k * (3 - 2 * k);
      const top = 0.772;
      return V(xx, (b + top) / 2 + sy * (top - b) / 2, 0.122 * sz);
    };
    P.add('paint', blob(core, 20));
    // fianchi bombati (a goccia, vista di lato), faccia interna piatta
    const cowl = (s) => (x, y, z) => {
      const sx = sq(x, 2.3), sy = sq(y, 2.1), sz = sq(z, 2.2);
      const xx = -0.5 + 0.29 * sx;
      const top = 0.768 - 0.035 * Math.max(0, sx) ** 2;
      const bot = 0.285 + 0.08 * sx * sx + 0.14 * Math.max(0, -sx) ** 2.2;
      const yy = (top + bot) / 2 + sy * (top - bot) / 2;
      const inner = 0.068 * (1 - span(yy, 0.44, 0.62));
      const outer = 0.2 - 0.045 * sx * sx - 0.05 * sy * sy;
      return V(xx, yy, s * (inner + (outer - inner) * (sz + 1) / 2));
    };
    for (const s of [1, -1]) {
      const fn = cowl(s);
      P.add('paint', blob(fn, 22));
      if (s > 0) for (let i = 0; i < 5; i++) { const q = surfAt(fn, -0.05 + i * 0.075, 0.38, 0.92); P.add('black', place(new THREE.CapsuleGeometry(0.006, 0.075, 3, 8), q.p.addScaledVector(q.n, -0.002), qAlign(Z, q.n))); }
    }
    const bd = surfAt(shield, 1, 0.45, 0);
    const g = textGeo('ROMBO', 0.028, 0.004, { bevel: 0.05 });
    const zA = V(1, 0.1, 0).normalize(), xA = V(0, 0, -1), yA = zA.clone().cross(xA);
    g.applyMatrix4(new THREE.Matrix4().makeBasis(xA, yA, zA).setPosition(bd.p.clone().addScaledVector(zA, 0.0005)));
    P.add('chrome', g);
    yield ({ step: 4, name: 'scocca', part: P, off: V(0.1, 0.55, 0.35), spin: 0.35, bolts: [[V(-0.12, 0.78, 0), Y]] });
  }
  /* 6. sella lunga bicolore, portapacchi */
  {
    const P = new Part();
    const seat = (x, y, z) => {
      const sx = sq(x, 2.8), sy = sq(y, 2.6), sz = sq(z, 2.8);
      const hw = 0.13 + 0.02 * Math.exp(-((sx + 0.3) ** 2) / 0.3);
      const hump = 0.012 * Math.exp(-((sx + 0.15) ** 2) / 0.05);
      return V(-0.39 + 0.29 * sx, 0.775 + (sy + 1) / 2 * (0.085 + hump), hw * sz);
    };
    P.add('leatherCream', blob(seat, 26));
    const pipe = []; for (let i = 0; i <= 64; i++) { const a = (i / 64) * TAU; pipe.push(seat(Math.cos(a) * 0.97, 0.05, Math.sin(a) * 0.97).multiply(V(1, 1, 1.02))); }
    P.add('leather', sweep(pipe.slice(0, 64), { r: 0.006, rad: 8, segs: 80, closed: true }));
    P.add('chrome', ...mirror((s) => [sweep([V(-0.6, 0.83, s * 0.12), V(-0.72, 0.84, s * 0.13), V(-0.84, 0.82, s * 0.11)], { r: 0.008, caps: true })]), cyl(V(-0.84, 0.82, -0.11), V(-0.84, 0.82, 0.11), 0.008, 0.008, 10), cyl(V(-0.72, 0.84, -0.13), V(-0.72, 0.84, 0.13), 0.006, 0.006, 8));
    yield ({ step: 5, name: 'sella', part: P, off: V(-0.4, 0.55, 0), spin: 0.5, bolts: [[V(-0.6, 0.84, 0.13), Z]] });
  }
  /* 7. coprimanubrio col fanale, tachimetro, specchietti, fanalino, grembialina */
  {
    const P = new Part();
    const head = (x, y, z) => {
      const sx = sq(x, 2.6), sy = sq(y, 2.4), sz = sq(z, 2.8);
      return V(0.31 + 0.1 * sx - 0.02 * sy, 1.04 + 0.055 * sy - 0.012 * sx, 0.11 * sz * (1 - 0.25 * (sx + 1) / 2));
    };
    P.add('paint', blob(head, 18));
    S.light = headlamp(P, V(0.37, 1.045, 0), V(1, 0.05, 0).normalize(), 0.058, 0.07);
    gauge(P, V(0.25, 1.095, 0), V(-0.35, 0.94, 0).normalize(), 0.034);
    for (const s of [1, -1]) {
      const g = S.bars[s > 0 ? 0 : 1];
      const base = g.end.clone().addScaledVector(g.dir, -0.14).add(V(0, 0.012, 0));
      mirrorHead(P, base, base.clone().add(V(-0.03, 0.2, s * 0.06)), V(-1, 0.05, s * 0.12).normalize(), 0.045);
    }
    P.add('chrome', rbox(0.02, 0.07, 0.11, 0.008, V(0.405, 0.74, 0), qAxis(Z, 0.12)));
    for (let i = 0; i < 4; i++) P.add('black', rbox(0.022, 0.006, 0.09, 0.002, V(0.408, 0.718 + i * 0.015, 0), qAxis(Z, 0.12)));
    tailLamp(P, V(-0.676, 0.67, 0), V(-1, 0.1, 0).normalize(), 0.034);
    S.tail = V(-0.72, 0.67, 0);
    yield ({ step: 6, name: 'fanale', part: P, off: V(0.5, 0.45, 0.2), spin: 1.1, bolts: [[V(0.3, 1.1, 0), Y]] });
  }
}

const BUILDERS = { strale: cafe, sterro: scrambler, brezza: scooter };
export const MODELS = ['brezza', 'strale', 'sterro'];

/* ───────── il mezzo: montaggi animabili ───────── */
const ease3 = (t) => 1 - (1 - t) ** 3;
/** Arrivo con assestamento elastico: supera di poco il punto e si ferma (normalizzato a 1 in q = 1). */
const settle = (q) => (1 - Math.exp(-6 * q) * Math.cos(9 * q)) / (1 - Math.exp(-6) * Math.cos(9));

export class Vehicle {
  constructor(type, paint) {
    const L = library();
    this.type = type;
    this.paint = paint;
    this.mats = { ...L, paint };
    this.root = new THREE.Group();
    this.root.name = type;
    this.body = new THREE.Group();          // parti sospese (si muovono con le sospensioni)
    this.root.add(this.body);
    this.mounts = [];
    this.paintMeshes = [];
    this.roll = 0;
    this.gen = BUILDERS[type](this.mats);
    this.spec = this.gen.next().value;
  }
  /** Costruisce il prossimo montaggio; ritorna false quando ha finito. */
  step() {
    const r = this.gen.next();
    if (r.done) { this.done = true; return false; }
    this.addMount(r.value);
    return true;
  }
  buildAll() { while (this.step()); return this; }
  /** Costruzione a pezzi, un fotogramma per pezzo: onPart(mount, indice) a ogni pezzo pronto. */
  async buildAsync(onPart) {
    const frame = () => new Promise((r) => requestAnimationFrame(() => r()));
    while (this.step()) { onPart?.(this.mounts[this.mounts.length - 1], this.mounts.length - 1); await frame(); }
    return this;
  }
  addMount(m) {
    const boltPart = (dir) => { const P = new Part(); P.add('chrome', hexBolt(V(0, 0, 0), dir, 0.0075, 0.03)); return P.build(this.mats); };
    let group = m.part.isObject3D ? m.part : m.part.build(this.mats);
    let spinG = null;
    if (m.wheel) {
      spinG = group;
      group = new THREE.Group();
      group.add(spinG);
      group.position.copy(m.at);
    }
    const box = new THREE.Box3().setFromObject(group);
    const center = box.getCenter(V());
    const holder = new THREE.Group(), inner = new THREE.Group();
    holder.add(inner);
    inner.add(group);
    if (m.wheel) group.position.sub(center); else inner.position.copy(center).negate();
    holder.position.copy(center);
    (m.wheel ? this.root : this.body).add(holder);
    const bolts = (m.bolts || []).map(([p, dir]) => {
      const g = boltPart(dir);
      const b = new THREE.Group(); b.add(g); b.position.copy(p).sub(center);
      holder.add(b);
      return { g: b, dir: dir.clone().normalize(), base: p.clone().sub(center) };
    });
    const mt = {
      step: m.step, name: m.name, holder, center, off: m.off.clone(), axis: m.off.clone().normalize(), spin: m.spin || 0,
      bolts, delay: m.delay || 0, wheel: m.wheel, spinG, q: -1, arrive: 1, seed: Math.random() * 10,
    };
    this.mounts.push(mt);
    if (m.wheel === 'F') this.spinF = spinG;
    if (m.wheel === 'R') this.spinR = spinG;
    if (m.chain) this.addChain(m.chain, holder, center);
    holder.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = true; o.receiveShadow = true;
      if (o.material === this.paint) this.paintMeshes.push(o);
    });
    this.setMount(mt, 1);
  }
  addChain(c, holder, center) {
    const AR = this.spec.AR;
    this.belt = beltPath([{ x: AR.x, y: AR.y, r: c.rR }, { x: c.F.x, y: c.F.y, r: c.rF }]);
    const pitch = 0.0159, n = Math.floor(this.belt.total / pitch);
    this.chainPitch = this.belt.total / n;
    this.chain = new THREE.InstancedMesh(chainLink(), library().steel, n);
    this.chain.castShadow = true;
    this.chain.userData.z = c.z;
    this.chain.position.set(-center.x, -center.y, -center.z);
    holder.add(this.chain);
    this.updateChain();
  }
  updateChain() {
    if (!this.chain) return;
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = V(), s = V(1, 1, 1), o = {};
    const shift = this.roll * 0.1;
    for (let i = 0; i < this.chain.count; i++) {
      this.belt.at(i * this.chainPitch - shift, o);
      p.set(o.x, o.y, this.chain.userData.z);
      q.setFromAxisAngle(Z, o.ang + Math.PI);
      this.chain.setMatrixAt(i, m.compose(p, q, s));
    }
    this.chain.instanceMatrix.needsUpdate = true;
  }
  /** Rotazione delle ruote (radianti percorsi dalla ruota posteriore). */
  setRoll(a) {
    this.roll = a;
    if (this.spinR) this.spinR.rotation.z = -a;
    if (this.spinF) this.spinF.rotation.z = -a * (this.spec.RR / this.spec.RF);
    this.updateChain();
  }
  /** q per montaggio: 0 = esploso, 1 = montato. o.scatter allontana di più, o.scale fa sparire (scambio fra mezzi). */
  setMount(mt, q, o = {}) {
    q = clamp(q);
    const mul = o.scatter ?? 1;
    const e = settle(q);
    const h = mt.holder;
    h.position.copy(mt.center).addScaledVector(mt.off, (1 - e) * mul);
    if (o.bob) h.position.y += Math.sin(o.bob + mt.seed) * 0.012 * (1 - q);
    if (mt.arrive < 1) {
      const a = ease3(mt.arrive);
      h.position.addScaledVector(mt.axis, (1 - a) * 4.5).add(V(0, (1 - a) * 0.6 * Math.sin(mt.seed), 0));
    }
    const ang = (1 - q) ** 1.5 * mt.spin * mul;
    h.quaternion.setFromAxisAngle(mt.axis, ang);
    if (o.bob) h.quaternion.multiply(qAxis(Y, Math.sin(o.bob * 0.7 + mt.seed) * 0.05 * (1 - q)));
    const sc = (o.scale ? span(q, 0, 0.4) : 1) * (mt.arrive < 1 ? Math.max(0.001, ease3(mt.arrive)) : 1);
    h.scale.setScalar(Math.max(0.001, sc));
    h.visible = sc > 0.002;
    for (const b of mt.bolts) {
      const k = span(q, 0.55, 0.97);
      b.g.visible = q > 0.4;
      b.g.position.copy(b.base).addScaledVector(b.dir, 0.07 * (1 - ease3(k)));
      b.g.quaternion.setFromAxisAngle(b.dir, k * TAU * 3);
    }
    mt.q = q;
  }
  setAll(q, o) { for (const mt of this.mounts) this.setMount(mt, q, o); }
  /** Punto e direzione del fanale (coordinate del mezzo). */
  lightPoint() { return this.spec.light.clone(); }
}

/** Precalcolo dei punti d'ancoraggio per le etichette dell'esploso: centro di ogni passo. */
export function stepAnchors(v) {
  const out = STEPS.map(() => ({ p: V(), n: 0 }));
  for (const mt of v.mounts) { const a = out[mt.step]; a.p.add(mt.center.clone().add(mt.off)); a.n++; }
  return out.map((a) => a.p.multiplyScalar(1 / Math.max(1, a.n)));
}
