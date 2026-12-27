// Regole nuove della gara: i due bottoni in pista, la scia, i punti stile con la combo, segni ed effetti a terra.
// Non conosce il DOM né la rete: racconta quello che succede con onEvent, main.js decide cosa mostrare e suonare.
import * as THREE from 'three';
import { pointAt, ROAD_W, WALL_LAT } from './track-data.js';
import { WORLDS } from './worlds.js';
import { DRIFT_E } from './car-sim.js';
import { surfaceUniforms } from './fx/surface.js';

export const PADS = [175, 1405];                  // due volte a giro, su tratti dove si vede arrivare
const RED = [1, 0.06, 0.12], BLUE = [0.08, 0.18, 1];
const FIRST = [['sunset', 'storm'], ['blueprint', 'winter']];
const SCORE = { button: 300, close: 150, pass: 200, air: 250, clean: 500, draft: 120 };
export const GRADES = [[14000, 'S'], [9000, 'A'], [5000, 'B'], [2000, 'C'], [0, 'D']];
export const gradeOf = (n) => GRADES.find(([k]) => n >= k)[1];

export function createGameplay(scene, T, { worlds, particles, skids, power, onEvent = () => {} }) {
  const L = T.length, p1 = {}, v = new THREE.Vector3(), wrapS = (d) => (d < -L / 2 ? d + L : d > L / 2 ? d - L : d);

  // --- portale sopra i bottoni: i nomi dei due mondi -------------------------------------------------
  const cv = document.createElement('canvas'); cv.width = 2048; cv.height = 256;
  const cx = cv.getContext('2d'), tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const panel = new THREE.MeshBasicMaterial({ map: tex }); panel.color.setScalar(1.5);
  const dark = new THREE.MeshStandardMaterial({ color: '#16181e', roughness: 0.5, metalness: 0.6 });
  const signs = PADS.map((s) => {
    pointAt(T, s, 0, p1);
    const g = new THREE.Group(); g.position.set(p1.x, 0, p1.z); g.rotation.y = Math.atan2(-p1.tz, p1.tx);
    const box = (w, h, d, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), dark); m.position.set(x, y, z); m.castShadow = true; g.add(m); };
    for (const sd of [1, -1]) box(0.5, 8.6, 0.5, 0, 4.3, sd * (WALL_LAT + 0.7));
    box(0.6, 0.35, WALL_LAT * 2 + 1.9, 0, 5.55, 0); box(0.6, 0.35, WALL_LAT * 2 + 1.9, 0, 8.35, 0); box(0.3, 2.6, WALL_LAT * 2 + 1.2, 0.1, 6.95, 0);
    const f = new THREE.Mesh(new THREE.PlaneGeometry(20, 2.5), panel); f.position.set(-0.36, 6.95, 0); f.rotation.y = -Math.PI / 2; g.add(f);
    scene.add(g);
    return g;
  });
  function drawSign(a, b) {
    [['#ff304f', a, 0, 'ROSSO'], ['#2438d9', b, 1024, 'BLU']].forEach(([c, k, x, w]) => {
      cx.fillStyle = c; cx.fillRect(x, 0, 1024, 256);
      cx.fillStyle = 'rgba(255,255,255,.16)'; cx.beginPath(); cx.arc(x + 128, 128, 104, 0, 7); cx.fill();
      cx.fillStyle = '#fff'; cx.beginPath(); cx.arc(x + 128, 128, 74, 0, 7); cx.fill();
      cx.fillStyle = c; cx.beginPath(); cx.moveTo(x + 92, 104); cx.lineTo(x + 164, 104); cx.lineTo(x + 128, 172); cx.fill();
      cx.fillStyle = '#fff'; cx.textAlign = 'left'; cx.textBaseline = 'alphabetic';
      cx.font = '700 132px Gatega, "Helvetica Neue", Arial, sans-serif'; cx.fillText(WORLDS[k].it, x + 262, 152);
      cx.font = '400 38px "Press Start 2P", monospace'; cx.fillText(`PREMI IL ${w}`, x + 266, 214);
    });
    tex.needsUpdate = true;
  }

  const S = { seen: [], pair: FIRST[0], count: 0, spot: 0, tr: 99, tb: 99, armed: true, on: false };
  function choose() {
    const n = S.count;
    if (n < FIRST.length && !FIRST[n].includes(worlds.key)) S.pair = FIRST[n];
    else {
      // i due mondi che non si vedono da più tempo
      const age = (k) => S.seen.lastIndexOf(k);
      S.pair = Object.keys(WORLDS).filter((k) => k !== worlds.key).sort((a, b) => age(a) - age(b)).slice(0, 2);
    }
    drawSign(...S.pair);
  }
  const uP = surfaceUniforms.uPads.value;

  // --- punti stile ---------------------------------------------------------------------------------
  const st = new Map();                               // pilota umano → punteggio
  const newStyle = () => ({ total: 0, combo: 1, comboT: 0, best: 1, drift: 0, driftT: 0, passes: 0, close: 0, draftT: 0, airT: 0, longest: 0, rel: new Map() });
  function award(p, label, pts, up = true) {
    const s = st.get(p); if (!s || p.finished) return;
    if (up) { s.combo = Math.min(5, s.comboT > 0 ? s.combo + 1 : Math.max(1, s.combo)); s.best = Math.max(s.best, s.combo); }
    s.comboT = 5;
    const n = Math.round(pts / 10) * 10 * s.combo; s.total += n;
    onEvent({ type: 'style', p, label, pts: n, combo: s.combo });
  }

  const api = {
    signs, state: S,
    styleOf: (p) => st.get(p),
    get pair() { return S.pair; },
    reset(field) {
      Object.assign(S, { seen: ['night'], count: 0, spot: 0, tr: 99, tb: 99, armed: true, on: true });
      st.clear(); field.forEach((p) => { if (p.kind === 'human') st.set(p, newStyle()); p.sim.draft = 0; });
      skids.clear(); choose();
    },
    /** premuto: da un pilota in pista o arrivato dalla rete */
    press(red, x, z, p = null, key = null) {
      const k = key || S.pair[red ? 0 : 1];
      S.seen.push(k); S.count++; S[red ? 'tr' : 'tb'] = 0; S.armed = false;
      worlds.press(k, x, z, red ? RED : BLUE);
      const c = red ? '#ff304f' : '#3a56ff';
      particles.burst(90, v.set(x, 0.3, z), { kind: 1, spread: 12, up: 13, size: 0.028, life: 1.1, color: c });
      for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; particles.emit(v.set(x + Math.cos(a) * 2.6, 0.3, z + Math.sin(a) * 2.6), { size: 1, grow: 1.6, life: 0.9, alpha: 0.25, color: c, vel: [Math.cos(a) * 7, 1.2, Math.sin(a) * 7] }); }
      onEvent({ type: 'button', p, red, world: k, x, z });
      if (p) { if (red) p.sim.turboT = Math.max(p.sim.turboT, 1.3); else { p.sim.charge = 1; p.sim.damage = Math.max(0, p.sim.damage - 0.35); if (p.vis) p.vis.repair(0.35); } award(p, 'Button', SCORE.button); }
    },
    /** field: piloti in gara; lead: il pilota da cui dipende quale coppia di bottoni è accesa */
    update(dt, field, lead, { racing = true, canPress = true } = {}) {
      S.tr += dt; S.tb += dt;
      // la coppia accesa è la prossima davanti a chi guida
      if (lead) {
        const ahead = PADS.map((s) => { const d = ((s - lead.sim.s) % L + L) % L; return d > L - 25 ? d - L : d; });
        const next = ahead[0] < ahead[1] ? 0 : 1;
        if (next !== S.spot) { S.spot = next; if (!S.armed) { S.armed = true; choose(); } }
      }
      uP[0] = PADS[S.spot]; uP[1] = S.tr; uP[2] = S.tb; uP[3] = S.on ? 1 : 0;
      for (const p of field) {
        const c = p.sim, sm = c.s;
        if (racing && S.on && S.armed && canPress && p.kind === 'human' && !p.finished) {
          const d = wrapS(sm - PADS[S.spot]);
          if (Math.abs(d) < 2.4 + Math.abs(c.v) * dt && Math.abs(c.lat) < ROAD_W / 2 && (c.y || 0) < 0.8) { const red = c.lat > 0; pointAt(T, PADS[S.spot], red ? 3.2 : -3.2, p1); api.press(red, p1.x, p1.z, p); }
        }
        // scia
        let dr = 0;
        for (const o of field) {
          if (o === p) continue;
          const ds = wrapS(o.sim.s - sm);
          if (ds > 3 && ds < 24 && Math.abs(o.sim.lat - c.lat) < 1.7 && o.sim.v > 22) dr = Math.max(dr, 1 - Math.max(0, ds - 12) / 12);
        }
        c.draft += (dr - c.draft) * Math.min(1, dt * (dr > c.draft ? 2.2 : 5));
        if (p.vis) fx(p, dt);
        const s = st.get(p);
        if (!s || !racing) continue;
        if (s.comboT > 0) { s.comboT -= dt; if (s.comboT <= 0) s.combo = 1; }
        if (c.draft > 0.7) s.draftT += dt; else if (c.draft < 0.2) s.draftT = 0;
        if (c.dr) { s.drift += dt; s.driftT += dt; s.longest = Math.max(s.longest, s.driftT); }
        else if (s.driftT > 0) { if (s.driftT > 0.7) award(p, s.driftT > 2.2 ? 'Epic drift' : 'Drift', 90 * s.driftT + 40); s.driftT = 0; }
        if (c.air && c.wreckT <= 0) s.airT += dt; else { if (s.airT > 0.55 && c.wreckT <= 0) award(p, 'Air time', SCORE.air * Math.min(2, s.airT)); s.airT = 0; }
        // sorpassi: l'auto che era davanti ora è dietro
        for (const o of field) {
          if (o === p) continue;
          const d = wrapS(o.sim.s - sm), was = s.rel.get(o);
          if (was > 0 && d <= 0 && was < 20 && c.v > 12) {
            const near = Math.abs(o.sim.lat - c.lat) < 2.7;
            s.passes++;
            if (s.draftT > 0.5) award(p, 'Slingshot', SCORE.pass + SCORE.draft); else if (near && c.v - o.sim.v > 2) { s.close++; award(p, 'Close pass', SCORE.pass + SCORE.close); } else award(p, 'Overtake', SCORE.pass);
          }
          s.rel.set(o, d);
        }
      }
    },
    cleanLap(p) { award(p, 'Clean lap', SCORE.clean); },
    hit(p, k) { const s = st.get(p); if (s && k > 0.3) { if (s.combo > 1) onEvent({ type: 'comboLost', p }); s.combo = 1; s.comboT = 0; s.driftT = 0; } },
  };

  // --- effetti a terra: gomma, spruzzi, neve, scintille --------------------------------------------------
  function fx(p, dt) {
    const c = p.sim, w = worlds.cur, k = Math.abs(c.v), fxv = Math.cos(c.h), fz = -Math.sin(c.h);
    const vx = fxv * c.v, vz = fz * c.v, ground = !c.air && c.wreckT <= 0;
    const contacts = p.vis.rearContactWorld();
    const slip = ground && !c.off ? Math.max(c.dr ? 0.85 : 0, c.slide > 0.35 && k > 10 ? c.slide * 0.8 : 0, c.burn > 0.2 ? c.burn : 0, c.brakeLight > 0.9 && k > 25 ? 0.35 : 0) : 0;
    contacts.forEach((q, i) => skids.add(`${p.i}-${i}`, q.x, q.z, Math.min(1, slip) * (1 - w.wet * 0.75) * (1 - w.snow * 0.5)));
    const rate = dt * 60, chance = (x) => Math.random() < x * rate;
    // acqua sollevata dalle ruote: nuvola bassa e gocce
    if (ground && w.wet > 0.3 && k > 12 && w.snow < 0.5) {
      const a = Math.min(1, (k - 12) / 40) * w.wet;
      contacts.forEach((q) => {
        if (chance(0.75 * a)) particles.emit(q, { size: 0.55, grow: 2.6, life: 0.7, alpha: 0.10 + 0.13 * a, color: '#b9c4d4', vel: [vx * 0.45, 1.5 + a * 1.4, vz * 0.45] });
        if (chance(0.6 * a)) particles.burst(3, q, { kind: 3, vel: [vx * 0.5, 0, vz * 0.5], spread: 1.6, up: 4.5, size: 0.022, life: 0.6, alpha: 0.6, color: '#cfe0ff' });
      });
    }
    if (ground && w.snow > 0.5 && k > 12) contacts.forEach((q) => { if (chance(0.5)) particles.emit(q, { size: 0.5, grow: 2.4, life: 0.9, alpha: 0.2, color: '#e8f2ff', vel: [vx * 0.4, 1.4, vz * 0.4] }); });
    if (c.off && ground && k > 10) contacts.forEach((q) => {
      if (chance(0.7)) particles.emit(q, { size: 0.7, grow: 2.4, life: 1.1, alpha: 0.24, color: w.snow > 0.5 ? '#eef5ff' : '#7a6546', vel: [vx * 0.35, 1.2, vz * 0.35] });
      if (chance(0.4)) particles.burst(2, q, { kind: 2, vel: [vx * 0.35, 1, vz * 0.35], spread: 2, up: 5, size: 0.09, life: 0.9, color: w.snow > 0.5 ? '#dfe8f5' : '#2c3a18' });
    });
    // gomme che fumano; in derapata le scintille dicono quanto turbo si è accumulato
    if (slip > 0.4) contacts.forEach((q) => { if (chance(0.55 * slip)) particles.emit(q, { size: 0.6, grow: 2.5, life: 1.5, alpha: 0.26 * (1 - w.wet * 0.5), color: '#d9dbe2', vel: [vx * 0.25, 0.7, vz * 0.25] }); });
    if (c.dr && c.drE > DRIFT_E[0]) contacts.forEach((q) => { if (chance(0.8)) particles.burst(4, q, { kind: 1, vel: [vx * 0.55, 1.5, vz * 0.55], spread: 2.2, up: 4, size: 0.035, life: 0.45, color: c.drE > DRIFT_E[1] ? '#ff304f' : '#4a6bff' }); });
    if (c.draft > 0.6 && chance(0.25)) particles.burst(1, v.set(c.x + fxv * 4 + (Math.random() - 0.5) * 2, 0.6 + Math.random(), c.z + fz * 4 + (Math.random() - 0.5) * 2), { kind: 3, vel: [vx * 0.2, 0, vz * 0.2], spread: 0.3, up: 0.2, size: 0.03, life: 0.25, alpha: 0.5 });
  }
  /** urto: scintille dal punto toccato, pezzi se è forte */
  api.impact = (p, imp) => {
    if (!p.vis) return;
    const q = p.vis.group.localToWorld(v.set(imp.x, 0.5, imp.z)).clone(), c = p.sim, f = [Math.cos(c.h) * c.v * 0.7, 1.5, -Math.sin(c.h) * c.v * 0.7];
    particles.burst(14 + imp.str * 70, q, { kind: 1, vel: f, spread: 4 + imp.str * 4, up: 5, size: 0.035, life: 0.8, color: '#ff8a2a' });
    if (imp.str > 0.3) particles.burst(imp.str * 16, q, { kind: 2, vel: f, spread: 4, up: 5, size: 0.11, life: 1.6, color: '#1a1b20' });
  };
  choose();
  return api;
}
