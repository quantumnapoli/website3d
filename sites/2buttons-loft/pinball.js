// Il flipper giocabile: campo, pezzi in clay e fisica 2D sul piano inclinato.
// Coordinate del campo (gruppo pf del modello): x verso destra, z verso il giocatore, y in su; il piano è a y = 0,002.
// Tre palline a partita, lanciapalla a carica, due alette, tre bumper, due fionde, tre corsie in alto (con cambio
// corsia dalle alette), tre bersagli abbattibili, due bersagli fissi, ball save nei primi secondi. Punteggio sul display
// a punti dell'alzata. Le misure sono quelle di un flipper vero in piccolo: pallina da 27 mm, alette da 9,5 cm.
import * as THREE from 'three';
import { rbox, rcyl, cyl, sph, extrude, mk, group, canvasTex, tube } from './clay.js';
import { pixelText, pixelWidth } from './models/arcade.js';
import { t as tx } from './i18n.js';

const R = 0.0135;                 // raggio della pallina
const G = 1.75;                   // gravità lungo il piano (m/s²): un filo più del vero, per un gioco più vivo
const CX = -0.0275, HW = 0.2625;  // centro e mezza larghezza del campo (a destra c'è la corsia del lanciapalla)
const LANE_X = 0.2625, LANE_WALL = 0.235;
const FL = { len: 0.095, r0: 0.018, r1: 0.008, rest: 0.5, up: -0.45, speed: 24 };
const SAVE_T = 6;                 // secondi di ball save dopo il lancio

const pts = (arr) => arr.map(([x, z]) => ({ x, z }));
function arc(cx, cz, r, a0, a1, n = 10) {
  const out = [];
  for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * (i / n); out.push({ x: cx + Math.cos(a) * r, z: cz + Math.sin(a) * r }); }
  return out;
}

export const PRIZE = 3000; // punti che sbloccano la consulenza gratuita

export function createPinball({ pb, M, gsap, sfx, reducedMotion = false, onEvent = () => {} }) {
  const U = pb.userData, pf = U.pf;
  const lit = (c, on = 0.15) => new THREE.MeshStandardMaterial({ color: 0x1a1a1a, emissive: c, emissiveIntensity: on, roughness: 0.35 });

  /* ---------------- disposizione ---------------- */
  const top = [
    ...pts([[-0.29, 0.61], [-0.29, -0.44]]),
    ...arc(-0.14, -0.44, 0.15, Math.PI, Math.PI * 1.5),
    ...arc(0.10, -0.40, 0.19, Math.PI * 1.5, Math.PI * 2, 12),
    ...pts([[0.29, 0.61]]),
  ];
  const segs = []; // { a, b, r, e, kind }
  const poly = (p, r = 0.004, e = 0.45, kind = 'wall') => { for (let i = 0; i < p.length - 1; i++) segs.push({ a: p[i], b: p[i + 1], r, e, kind }); };
  poly(top);
  // corsia del lanciapalla
  poly(pts([[LANE_WALL, 0.61], [LANE_WALL, -0.30]]), 0.004);
  const posts = []; // cerchi fissi: { x, z, r, e }
  posts.push({ x: LANE_WALL, z: -0.30, r: 0.007, e: 0.5 });
  // guide delle corsie interne/esterne e fionde, a specchio
  const slings = [];
  for (const s of [-1, 1]) {
    const gx = (dx) => CX + s * dx;
    const guide = pts([[gx(0.225), 0.19], [gx(0.225), 0.26], [gx(0.118), 0.465]]);
    poly(guide, 0.004, 0.35);
    posts.push({ x: gx(0.225), z: 0.19, r: 0.006, e: 0.5 });
    const T = { x: gx(0.14), z: 0.22 }, B = { x: gx(0.14), z: 0.33 }, I = { x: gx(0.088), z: 0.382 };
    segs.push({ a: T, b: B, r: 0.006, e: 0.4, kind: 'wall' });
    segs.push({ a: B, b: I, r: 0.006, e: 0.4, kind: 'wall' });
    const kick = { a: T, b: I, r: 0.006, e: 0.5, kind: 'sling', side: s };
    segs.push(kick); slings.push(kick);
    posts.push({ x: T.x, z: T.z, r: 0.008, e: 0.5 }, { x: I.x, z: I.z, r: 0.008, e: 0.5 }, { x: B.x, z: B.z, r: 0.007, e: 0.4 });
    // muretto sotto l'aletta: chiude la corsia esterna verso lo scarico
    poly(pts([[gx(HW), 0.40], [gx(HW), 0.61]]), 0.004);
  }
  // corsie in alto: quattro paletti, tre corsie
  const laneX = [-0.07, 0, 0.07].map((d) => CX + d);
  for (const d of [-0.105, -0.035, 0.035, 0.105]) {
    segs.push({ a: { x: CX + d, z: -0.53 }, b: { x: CX + d, z: -0.465 }, r: 0.005, e: 0.4, kind: 'wall' });
    posts.push({ x: CX + d, z: -0.53, r: 0.006, e: 0.4 });
  }
  const bumpers = [[-0.08, -0.30], [0.08, -0.30], [0, -0.17]].map(([dx, z]) => ({ x: CX + dx, z, r: 0.036 }));
  // bersagli abbattibili a sinistra, guardano a destra
  const drops = [-0.06, -0.015, 0.03].map((z) => ({ x: CX - 0.236, z, up: true, mesh: null, seg: { a: { x: CX - 0.236, z: z - 0.018 }, b: { x: CX - 0.236, z: z + 0.018 }, r: 0.005, e: 0.3, kind: 'drop' } }));
  // bersagli fissi sul muro della corsia, guardano a sinistra
  const stands = [-0.10, 0.02].map((z) => ({ x: LANE_WALL - 0.008, z, mesh: null, seg: { a: { x: LANE_WALL - 0.008, z: z - 0.015 }, b: { x: LANE_WALL - 0.008, z: z + 0.015 }, r: 0.004, e: 0.35, kind: 'stand' } }));
  // alette
  const flips = [-1, 1].map((s) => ({ s, x: CX + s * 0.115, z: 0.47, a: FL.rest, w: 0, on: false, piv: null }));

  /* ---------------- grafica del campo ---------------- */
  const toPx = (x, z) => [((x + 0.29) / 0.58) * 512, ((z + 0.61) / 1.22) * 1024];
  const pfTex = canvasTex(512, 1024, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#16206e'); g.addColorStop(0.45, '#331a6e'); g.addColorStop(1, '#8c1028');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    // raggiera dietro i bumper
    const [bx, by] = toPx(CX, -0.25);
    ctx.save(); ctx.translate(bx, by);
    for (let i = 0; i < 28; i++) { ctx.rotate(Math.PI / 14); ctx.fillStyle = i % 2 ? '#ffcf3a' : '#ff5a1f'; ctx.globalAlpha = 0.28; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(16, -300); ctx.lineTo(-16, -300); ctx.fill(); }
    ctx.restore(); ctx.globalAlpha = 1;
    // corsia del lanciapalla
    const [lx0] = toPx(LANE_WALL, 0), [lx1] = toPx(0.29, 0);
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(lx0, toPx(0, -0.30)[1], lx1 - lx0, h);
    // frecce verso le corsie, la rampa e le fionde
    const arrow = (x, z, rot, c) => { const [px, py] = toPx(x, z); ctx.save(); ctx.translate(px, py); ctx.rotate(rot); ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(0, -22); ctx.lineTo(16, 10); ctx.lineTo(-16, 10); ctx.fill(); ctx.restore(); };
    for (let i = 0; i < 4; i++) arrow(CX, 0.08 + i * 0.045, 0, ['#ff3b47', '#ffcf3a', '#3be0ff', '#ff3b47'][i]);
    arrow(CX - 0.17, 0.02, -0.5, '#3be0ff'); arrow(CX + 0.17, 0.0, 0.5, '#ffcf3a');
    // il fulmine Two Buttons tra le alette
    ctx.fillStyle = '#fff6c2';
    const [fx, fy] = toPx(CX, 0.25);
    ctx.save(); ctx.translate(fx, fy); ctx.scale(0.55, 0.55);
    ctx.beginPath(); ctx.moveTo(40, -150); ctx.lineTo(-55, 40); ctx.lineTo(2, 40); ctx.lineTo(-60, 220); ctx.lineTo(70, -10); ctx.lineTo(8, -10); ctx.lineTo(70, -150); ctx.closePath(); ctx.fill();
    ctx.restore();
    const t2 = 'TWO BUTTONS', px = 4;
    pixelText(ctx, t2, toPx(CX, 0)[0] - pixelWidth(t2, px) / 2, toPx(0, 0.555)[1], px, '#ffffff');
    // corsie in alto
    ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 3;
    for (const x of laneX) { const [a, b] = toPx(x, -0.535), [, c] = toPx(x, -0.44); ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(a, c); ctx.stroke(); }
  });
  if (M.playfield) { M.playfield.map = pfTex; M.playfield.emissiveMap = pfTex; M.playfield.needsUpdate = true; }

  /* ---------------- pezzi in clay ---------------- */
  const Y = 0.002;
  const box = (a, b, h, t, mat, y = Y) => {
    const dx = b.x - a.x, dz = b.z - a.z, len = Math.hypot(dx, dz);
    return mk(rbox(len + t, h, t, Math.min(t, h) * 0.45, 2), mat, { parent: pf, pos: [(a.x + b.x) / 2, y + h / 2, (a.z + b.z) / 2], rot: [0, -Math.atan2(dz, dx), 0], dynamic: true });
  };
  // archi in alto: binario cromato
  mk(tube(top.slice(1, -1).map((p) => new THREE.Vector3(p.x, 0.016, p.z)), 0.007, { seg: 80, radial: 10, tension: 0.2 }), M.chrome, { parent: pf, dynamic: true });
  box({ x: LANE_WALL, z: 0.61 }, { x: LANE_WALL, z: -0.30 }, 0.03, 0.008, M.chrome);
  for (const s of segs) {
    if (s.kind === 'sling') continue;
    if (s.a.x === LANE_WALL || top.includes(s.a)) continue;
    box(s.a, s.b, 0.026, 0.008, M.white);
  }
  for (const p of posts) mk(cyl(p.r, p.r, 0.03, 16), M.red, { parent: pf, pos: [p.x, Y + 0.015, p.z], dynamic: true });
  // fionde: triangolo bianco con l'elastico rosso sulla faccia che calcia
  const slingMats = [];
  for (const k of slings) {
    const s = k.side, T = k.a, I = k.b, B = { x: T.x, z: 0.33 };
    const sh = new THREE.Shape(); sh.moveTo(T.x, -T.z); sh.lineTo(B.x, -B.z); sh.lineTo(I.x, -I.z); sh.closePath();
    const geo = extrude(sh, 0.024, { bevel: 0.003, bevelSeg: 2, curveSeg: 2 }); geo.rotateX(-Math.PI / 2);
    mk(geo, M.white, { parent: pf, pos: [0, Y, 0], dynamic: true });
    const mat = lit('#ff3b47', 0.6); slingMats.push(mat);
    k.mesh = box(T, I, 0.018, 0.007, mat, Y + 0.004);
    void s;
  }
  // bumper: base, cappello illuminato, gonna rossa
  bumpers.forEach((b) => {
    const g = group(pf, [b.x, Y, b.z]);
    mk(rcyl(b.r + 0.006, 0.012, 0.004, 28), M.white, { parent: g });
    b.mat = lit('#ffd34a', 1.2);
    b.cap = mk(cyl(b.r * 0.8, b.r * 0.86, 0.028, 24), b.mat, { parent: g, pos: [0, 0.026, 0] });
    b.skirt = mk(rcyl(b.r, 0.008, 0.003, 28), M.red, { parent: g, pos: [0, 0.012, 0] });
    mk(rcyl(b.r * 0.9, 0.006, 0.003, 28), M.white, { parent: g, pos: [0, 0.04, 0] });
    b.g = g; g.userData.dynamic = true;
  });
  drops.forEach((d, i) => {
    d.mat = lit(['#3be0ff', '#ffcf3a', '#ff3b47'][i], 0.9);
    d.mesh = mk(rbox(0.008, 0.03, 0.036, 0.003, 2), d.mat, { parent: pf, pos: [d.x, Y + 0.015, d.z], dynamic: true });
  });
  stands.forEach((t) => {
    t.mat = lit('#ffcf3a', 0.6);
    t.mesh = mk(rbox(0.006, 0.026, 0.03, 0.003, 2), t.mat, { parent: pf, pos: [t.x, Y + 0.013, t.z], dynamic: true });
  });
  // luci delle corsie in alto e del moltiplicatore
  const laneLamps = laneX.map((x) => { const mat = lit('#3be0ff'); mk(cyl(0.011, 0.011, 0.002, 18), mat, { parent: pf, pos: [x, Y + 0.001, -0.47], dynamic: true }); return mat; });
  const multLamps = [2, 3, 4, 5].map((n, i) => { const mat = lit('#ff8a1e'); mk(cyl(0.012, 0.012, 0.002, 18), mat, { parent: pf, pos: [CX - 0.06 + i * 0.04, Y + 0.001, 0.0], dynamic: true }); return mat; });
  // alette
  const fs = new THREE.Shape();
  fs.absarc(0, 0, FL.r0, Math.PI / 2, Math.PI * 1.5, false); fs.lineTo(FL.len, -FL.r1); fs.absarc(FL.len, 0, FL.r1, -Math.PI / 2, Math.PI / 2, false); fs.closePath();
  const fgeo = extrude(fs, 0.018, { bevel: 0.003, bevelSeg: 2, curveSeg: 12 }); fgeo.rotateX(-Math.PI / 2);
  flips.forEach((f) => {
    f.piv = group(pf, [f.x, Y + 0.004, f.z]);
    mk(fgeo, M.white, { parent: f.piv });
    mk(rbox(FL.len * 0.9, 0.012, 0.004, 0.002, 2), M.red, { parent: f.piv, pos: [FL.len * 0.5, 0.012, FL.r0 * 0.55], rot: [0, 0.09, 0] });
    mk(cyl(0.006, 0.006, 0.03, 10), M.red, { parent: f.piv, pos: [0, 0.012, 0] });
    if (f.s > 0) f.piv.scale.x = -1;
    f.piv.userData = { side: f.s, rest: f.s > 0 ? FL.rest : -FL.rest, dynamic: true };
  });
  const ballMesh = mk(sph(R, 24, 18), M.chrome, { parent: pf, pos: [LANE_X, Y + R, 0.56], dynamic: true });
  U.plunger.position.x = LANE_X;
  const plungerZ = U.plunger.position.z;
  U.flippers = flips.map((f) => f.piv); U.ball = ballMesh; U.bumpers = bumpers.map((b) => b.g);

  /* ---------------- display a punti sull'alzata ---------------- */
  const dmdCv = document.createElement('canvas'); dmdCv.width = 512; dmdCv.height = 112;
  const dctx = dmdCv.getContext('2d');
  const dmdTex = new THREE.CanvasTexture(dmdCv); dmdTex.colorSpace = THREE.SRGBColorSpace;
  const dmdMat = new THREE.MeshBasicMaterial({ map: dmdTex, toneMapped: false });
  mk(rbox(0.38, 0.09, 0.012, 0.004, 2), M.black, { parent: U.backGroup, pos: [0, 0.235, 0.104], dynamic: true });
  mk(new THREE.PlaneGeometry(0.36, 0.079), dmdMat, { parent: U.backGroup, pos: [0, 0.235, 0.111], cast: false, dynamic: true });
  const dmdDots = (() => { // trama dei punti, disegnata una volta
    const c = document.createElement('canvas'); c.width = 512; c.height = 112; const x = c.getContext('2d');
    x.fillStyle = '#140904'; x.fillRect(0, 0, 512, 112); x.fillStyle = '#2a1407';
    for (let i = 2; i < 512; i += 4) for (let j = 2; j < 112; j += 4) x.fillRect(i, j, 2.4, 2.4);
    return c;
  })();
  let dmdKey = '';
  function dmd(l1, l2 = '') {
    const key = l1 + '|' + l2;
    if (key === dmdKey) return;
    dmdKey = key;
    dctx.drawImage(dmdDots, 0, 0);
    const p1 = Math.min(8, Math.floor(480 / (Math.max(1, l1.length) * 6)));
    pixelText(dctx, l1, 256 - pixelWidth(l1, p1) / 2, l2 ? 10 : 56 - p1 * 3.5, p1, '#ff9a2e');
    if (l2) pixelText(dctx, l2, 256 - pixelWidth(l2, 3.5) / 2, 82, 3.5, '#ffb866');
    dmdTex.needsUpdate = true;
  }
  const fmt = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

  /* ---------------- stato della partita ---------------- */
  const best = (() => { try { return Number(localStorage.getItem('2b-pinball-best')) || 0; } catch { return 0; } })();
  const st = {
    active: false, playing: false, over: false, ball: 1, balls: 3, score: 0, best, mult: 1,
    lanes: [false, false, false], laneIn: [false, false, false], inLane: true, launchedAt: -99, saved: false,
    pull: 0, pulling: false, still: 0, msg: '', msgUntil: 0, t: 0, lost: false, attract: 0, prize: false, idle: 0,
  };
  const ball = { x: LANE_X, z: 0.56, vx: 0, vz: 0 };
  let plSnd = null, rollSnd = null, railT = 0;
  const pan = (x) => Math.max(-1, Math.min(1, (x - CX) / HW));

  // azioni a tempo sull'orologio del gioco (non su setTimeout): si fermano se il gioco si ferma
  const timers = [];
  const later = (dt, fn) => timers.push({ at: st.t + dt, fn });
  function runTimers() { for (let i = timers.length - 1; i >= 0; i--) if (st.t >= timers[i].at) { const f = timers[i].fn; timers.splice(i, 1); f(); } }
  function say(text, dur = 1.6) { st.msg = text; st.msgUntil = st.t + dur; }
  function add(n, quiet = false) {
    const before = st.score;
    st.score += n * st.mult;
    if (before < PRIZE && st.score >= PRIZE) { st.prize = true; say(tx('CONSULENZA'), 2.6); backFlash(8); sfx.cheer && sfx.cheer(); onEvent('prize', st.score); }
    if (!quiet) sfx.score && sfx.score(Math.floor(st.score / 100));
  }
  function lampFlash(mat, hi = 4, lo = mat.emissiveIntensity) {
    if (reducedMotion) return;
    gsap.killTweensOf(mat);
    gsap.fromTo(mat, { emissiveIntensity: hi }, { emissiveIntensity: lo, duration: 0.35, ease: 'power2.out' });
  }
  function backFlash(n = 3) {
    const m = U.backbox.material;
    if (reducedMotion || !m) return;
    gsap.killTweensOf(m, 'emissiveIntensity');
    gsap.fromTo(m, { emissiveIntensity: 3 }, { emissiveIntensity: 1.3, duration: 0.08, repeat: n, yoyo: true, onComplete: () => { m.emissiveIntensity = 1.3; } });
  }
  function resetDrops() { drops.forEach((d) => { d.up = true; if (!reducedMotion) gsap.to(d.mesh.position, { y: Y + 0.015, duration: 0.25, ease: 'back.out(2)' }); else d.mesh.position.y = Y + 0.015; d.mat.emissiveIntensity = 0.9; }); }
  function setLaneLamps() { st.lanes.forEach((on, i) => { laneLamps[i].emissiveIntensity = on ? 2.6 : 0.15; }); }
  function setMultLamps() { multLamps.forEach((m, i) => { m.emissiveIntensity = st.mult >= i + 2 ? 2.4 : 0.15; }); }
  function serve() {
    ball.x = LANE_X; ball.z = 0.56; ball.vx = 0; ball.vz = 0;
    st.inLane = true; st.lost = false; st.saved = false;
  }
  function start() {
    st.playing = true; st.over = false; st.ball = 1; st.score = 0; st.mult = 1;
    st.lanes = [false, false, false]; setLaneLamps(); setMultLamps(); resetDrops();
    serve(); say('BALL 1', 1.4);
    sfx.replay && sfx.replay();
    onEvent('start');
  }
  function gameOver() {
    st.playing = false; st.over = true;
    if (st.score > st.best) {
      st.best = st.score; try { localStorage.setItem('2b-pinball-best', String(st.best)); } catch { /* niente */ }
      say('HIGH SCORE', 3.5); sfx.replay && sfx.replay(); backFlash(9);
    } else { say('GAME OVER', 3.5); }
    onEvent('over', st.score);
  }
  function drained() {
    st.lost = true;
    if (st.t - st.launchedAt < SAVE_T && !st.saved) {
      say(tx('PALLA SALVA'), 1.6); sfx.target && sfx.target(0); backFlash(3);
      later(0.7, () => { serve(); st.saved = true; });
      return;
    }
    sfx.drain && sfx.drain();
    onEvent('drain');
    if (st.ball >= st.balls) { later(0.9, gameOver); return; }
    st.ball++; st.mult = 1; setMultLamps();
    later(1.3, () => { serve(); say(tx('PALLA {n}', { n: st.ball }), 1.4); });
  }

  /* ---------------- comandi ---------------- */
  function setFlipper(side, on) {
    const f = flips[side > 0 ? 1 : 0];
    if (f.on === on) return;
    f.on = on;
    if (!st.active) return;
    if (on) {
      sfx.flipperUp && sfx.flipperUp(f.s * 0.6);
      // cambio corsia: le luci accese scorrono di una corsia
      if (st.playing) { const L = st.lanes; st.lanes = f.s < 0 ? [L[1], L[2], L[0]] : [L[2], L[0], L[1]]; setLaneLamps(); }
    } else sfx.flipperDown && sfx.flipperDown(f.s * 0.6);
  }
  function plunge(on) {
    if (!st.active) return;
    if (!st.playing) { if (!on) return; start(); }
    if (on && st.inLane && !st.pulling && Math.abs(ball.vz) < 0.05 && ball.z > 0.5) {
      st.pulling = true; st.pull = 0;
      plSnd = sfx.plunger ? sfx.plunger() : null;
    } else if (!on && st.pulling) {
      st.pulling = false;
      if (plSnd) { plSnd.stop(); plSnd = null; }
      const v = 1.25 + st.pull * 2.35;
      ball.vz = -v; ball.vx = 0;
      st.launchedAt = st.t;
      sfx.launch && sfx.launch(st.pull);
      if (!reducedMotion) gsap.fromTo(U.plunger.position, { z: plungerZ + st.pull * 0.05 }, { z: plungerZ, duration: 0.18, ease: 'back.out(3)' });
      st.pull = 0;
    }
  }

  /* ---------------- fisica ---------------- */
  function hitSeg(s, sub) {
    const ax = s.a.x, az = s.a.z, dx = s.b.x - ax, dz = s.b.z - az;
    let t = ((ball.x - ax) * dx + (ball.z - az) * dz) / (dx * dx + dz * dz); t = Math.max(0, Math.min(1, t));
    const px = ax + dx * t, pz = az + dz * t;
    let nx = ball.x - px, nz = ball.z - pz; const d = Math.hypot(nx, nz), min = s.r + R;
    if (d >= min || d < 1e-9) return 0;
    nx /= d; nz /= d;
    ball.x = px + nx * min; ball.z = pz + nz * min;
    const vn = ball.vx * nx + ball.vz * nz;
    if (vn >= 0) return 0;
    ball.vx -= (1 + s.e) * vn * nx; ball.vz -= (1 + s.e) * vn * nz;
    if (s.kind === 'sling' && -vn > 0.12) {
      // la fionda calcia: spinta lungo la normale, elastico che lampeggia
      ball.vx += nx * 0.95; ball.vz += nz * 0.95;
      add(10); sfx.sling && sfx.sling(pan(ball.x)); lampFlash(slingMats[s.side > 0 ? 1 : 0], 5, 0.6);
      if (!reducedMotion) gsap.fromTo(s.mesh.scale, { z: 2.2 }, { z: 1, duration: 0.25, ease: 'elastic.out(1, 0.4)' });
    } else if (s.kind === 'wall' && -vn > 0.35 && sub.railT <= 0) { sfx.rail && sfx.rail(-vn / 2, pan(ball.x)); sub.railT = 0.08; }
    return -vn;
  }
  function hitCircle(c, e, onHit) {
    let nx = ball.x - c.x, nz = ball.z - c.z; const d = Math.hypot(nx, nz), min = c.r + R;
    if (d >= min || d < 1e-9) return false;
    nx /= d; nz /= d;
    ball.x = c.x + nx * min; ball.z = c.z + nz * min;
    const vn = ball.vx * nx + ball.vz * nz;
    if (vn >= 0) return false;
    ball.vx -= (1 + e) * vn * nx; ball.vz -= (1 + e) * vn * nz;
    if (onHit) onHit(nx, nz, -vn);
    return true;
  }
  function flipDir(f, a) { return f.s < 0 ? [Math.cos(a), Math.sin(a)] : [-Math.cos(a), Math.sin(a)]; }
  function hitFlipper(f) {
    const [dx, dz] = flipDir(f, f.a);
    let t = ((ball.x - f.x) * dx + (ball.z - f.z) * dz) / FL.len; t = Math.max(0, Math.min(1, t));
    const s = t * FL.len, px = f.x + dx * s, pz = f.z + dz * s, rr = FL.r0 + (FL.r1 - FL.r0) * t;
    let nx = ball.x - px, nz = ball.z - pz; const d = Math.hypot(nx, nz), min = rr + R;
    if (d >= min || d < 1e-9) return;
    nx /= d; nz /= d;
    ball.x = px + nx * min; ball.z = pz + nz * min;
    // velocità della superficie dell'aletta nel punto di contatto
    const sa = Math.sin(f.a), ca = Math.cos(f.a);
    const svx = f.s < 0 ? -sa * f.w * s : sa * f.w * s, svz = ca * f.w * s;
    const rvx = ball.vx - svx, rvz = ball.vz - svz, vn = rvx * nx + rvz * nz;
    if (vn >= 0) return;
    const e = 0.3;
    ball.vx = rvx - (1 + e) * vn * nx + svx; ball.vz = rvz - (1 + e) * vn * nz + svz;
  }
  const sub = { railT: 0 };
  function physics(dt) {
    // alette: si muovono a velocità costante verso su o giù
    for (const f of flips) {
      const target = f.on ? FL.up : FL.rest, prev = f.a;
      const step = FL.speed * dt;
      f.a = Math.abs(target - f.a) <= step ? target : f.a + Math.sign(target - f.a) * step;
      f.w = (f.a - prev) / dt;
    }
    if (st.lost) return;
    if (st.inLane && st.pulling) { ball.vx = 0; ball.vz = 0; return; }
    ball.vz += G * dt;
    ball.x += ball.vx * dt; ball.z += ball.vz * dt;
    for (const s of segs) hitSeg(s, sub);
    for (const p of posts) hitCircle(p, p.e);
    bumpers.forEach((b, i) => hitCircle(b, 0.4, (nx, nz) => {
      ball.vx += nx * 1.15; ball.vz += nz * 1.15;
      add(100); sfx.bumper && sfx.bumper(pan(b.x), i); lampFlash(b.mat, 6, 1.2); backFlash(1);
      if (!reducedMotion) gsap.fromTo(b.cap.scale, { x: 1.15, z: 1.15, y: 0.8 }, { x: 1, z: 1, y: 1, duration: 0.3, ease: 'elastic.out(1, 0.4)' });
    }));
    drops.forEach((d) => {
      if (!d.up) return;
      if (hitSeg(d.seg, sub) > 0.12) {
        d.up = false; add(750); sfx.target && sfx.target(pan(d.x));
        if (!reducedMotion) gsap.to(d.mesh.position, { y: Y - 0.02, duration: 0.12 }); else d.mesh.position.y = Y - 0.02;
        d.mat.emissiveIntensity = 0.1;
        if (drops.every((x) => !x.up)) { add(5000); say(tx('BERSAGLI 5 000'), 1.8); backFlash(6); sfx.cheer && sfx.cheer(); later(1.2, resetDrops); }
      }
    });
    stands.forEach((t) => {
      if (hitSeg(t.seg, sub) > 0.12) {
        add(250); sfx.target && sfx.target(pan(t.x)); lampFlash(t.mat, 5, 0.6);
      }
    });
    for (const f of flips) hitFlipper(f);
    // corsie in alto
    laneX.forEach((x, i) => {
      const inside = Math.abs(ball.x - x) < 0.03 && Math.abs(ball.z + 0.50) < 0.02;
      if (inside && !st.laneIn[i]) {
        add(500, true); sfx.score && sfx.score(i);
        st.lanes[i] = true; setLaneLamps();
        if (st.lanes.every(Boolean)) {
          st.mult = Math.min(5, st.mult + 1); setMultLamps(); add(1000);
          say(tx('CORSIE X{n}', { n: st.mult }), 1.6); backFlash(4); sfx.cheer && sfx.cheer();
          later(0.6, () => { st.lanes = [false, false, false]; setLaneLamps(); });
        }
      }
      st.laneIn[i] = inside;
    });
    // uscita dalla corsia del lanciapalla
    if (st.inLane && ball.z < -0.32) st.inLane = false;
    if (!st.inLane && ball.x > LANE_WALL && ball.z > 0.4) st.inLane = true; // tiro debole: torna al lanciapalla
    // contro le pareti esterne non si esce mai
    ball.x = Math.max(-0.29 + R, Math.min(0.29 - R, ball.x));
    ball.z = Math.max(-0.61 + R, ball.z);
    // il lanciapalla tiene la pallina
    if (st.inLane && ball.x > LANE_WALL && ball.z > 0.56) { ball.z = 0.56; if (ball.vz > 0) ball.vz = 0; ball.vx = 0; }
    // scarico
    if (ball.z > 0.6) drained();
    // "ball search" come nei flipper veri: se la pallina resta incastrata, una spintarella
    if (!st.inLane && Math.abs(ball.vx) + Math.abs(ball.vz) < 0.02) { st.still += dt; if (st.still > 2.5) { ball.vz = -0.6; ball.vx = (Math.random() - 0.5) * 0.8; st.still = 0; sfx.sling && sfx.sling(pan(ball.x)); } } else st.still = 0;
    const sp = Math.hypot(ball.vx, ball.vz);
    if (sp > 5) { ball.vx *= 5 / sp; ball.vz *= 5 / sp; }
  }

  /* ---------------- per frame ---------------- */
  let shownMsg = '', attractT = 0;
  function update(dt) {
    dt = Math.min(dt, 0.05);
    st.t += dt;
    runTimers();
    if (st.active) {
      if (st.playing && st.inLane && !st.pulling && !st.lost && Math.abs(ball.vz) < 0.05 && ball.z > 0.5) { st.idle += dt; if (st.idle > 4.5) { st.idle = 0; ball.vz = -(1.25 + 0.72 * 2.35); ball.vx = 0; st.launchedAt = st.t; sfx.launch && sfx.launch(0.72); } } else st.idle = 0;
      if (st.pulling) { st.pull = Math.min(1, st.pull + dt * 0.9); if (plSnd) plSnd.set(st.pull); U.plunger.position.z = plungerZ + st.pull * 0.05; }
      const sp = Math.hypot(ball.vx, ball.vz);
      const n = Math.min(40, Math.max(6, Math.ceil((sp + FL.speed * FL.len) * dt / 0.0025)));
      sub.railT -= dt;
      for (let i = 0; i < n; i++) physics(dt / n);
      if (rollSnd) rollSnd.set(st.lost ? 0 : Math.min(1, sp / 2.5));
    }
    // posa dei pezzi
    ballMesh.position.set(ball.x, Y + R, ball.z);
    ballMesh.visible = !st.lost || st.inLane;
    ballMesh.rotation.x += ball.vz * dt / R; ballMesh.rotation.z -= ball.vx * dt / R;
    for (const f of flips) f.piv.rotation.y = f.s < 0 ? -f.a : f.a;
    // display
    if (st.msg && st.t > st.msgUntil) st.msg = '';
    if (st.active && st.playing) {
      dmd(st.msg || fmt(st.score), st.msg ? fmt(st.score) : tx('PALLA {n}   X{x}', { n: st.ball, x: st.mult }));
    } else if (st.active) {
      dmd(st.msg || (st.over ? fmt(st.score) : tx('PREMI START')), st.over ? tx('RECORD {x}', { x: fmt(st.best) }) : tx('TIENI SPAZIO O TOCCA'));
    } else {
      // attesa: il display alterna i messaggi e le luci girano
      attractT += dt;
      const k = Math.floor(attractT / 2.2) % 3;
      dmd(['TWO BUTTONS', 'PINBALL', tx('RECORD {x}', { x: fmt(st.best) })][k], k === 1 ? tx('CLICCA E GIOCA') : '');
      if (!reducedMotion) {
        const c = Math.floor(attractT * 6);
        laneLamps.forEach((m, i) => { m.emissiveIntensity = (c % 3) === i ? 2.4 : 0.15; });
        multLamps.forEach((m, i) => { m.emissiveIntensity = (c % 4) === i ? 2.2 : 0.15; });
      }
    }
    if (st.msg !== shownMsg) shownMsg = st.msg;
  }
  function setActive(on) {
    if (st.active === on) return;
    st.active = on;
    flips.forEach((f) => { f.on = false; });
    // il vetro, visto radente dal posto del giocatore, riflette troppo: mentre si gioca si toglie
    if (U.glass) U.glass.visible = !on;
    if (on) {
      setLaneLamps(); setMultLamps();
      rollSnd = sfx.roll ? sfx.roll() : null;
      if (!st.playing) start();
    } else {
      if (plSnd) { plSnd.stop(); plSnd = null; }
      if (rollSnd) { rollSnd.stop(); rollSnd = null; }
      st.pulling = false;
    }
  }
  // la posa della camera del giocatore, davanti al campo
  // dall'alto e un po' dietro, come chi gioca in piedi: tutto il campo e il display in vista (in verticale un filo più vicino)
  function playerPose(o = {}) {
    const portrait = innerWidth < innerHeight;
    const { y = portrait ? 1.25 : 1.3, back = portrait ? 0.55 : 0.6, lookZ = portrait ? 0.05 : 0, lookY = 0, fov = 60 } = o;
    pf.updateWorldMatrix(true, false);
    const pos = pf.localToWorld(new THREE.Vector3(CX, y, back));
    const look = pf.localToWorld(new THREE.Vector3(CX, lookY, lookZ));
    return { pos, look, fov };
  }
  dmd('TWO BUTTONS');
  return { update, setFlipper, plunge, start, setActive, playerPose, st, ball, flips, award: add, get inLane() { return st.inLane; } };
}
