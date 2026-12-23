// Pila · la scena: una sola camera ferma nell'origine, le schede si muovono intorno a lei.
// Ogni sezione della pagina è una "figura" (nuvola, volo, muro, spirale, mazzo, corona) che calcola dove sta ogni scheda;
// lo scroll fonde una figura nella successiva, scheda per scheda, quindi non esistono stacchi.
import * as THREE from 'three';
import { makeCard, makeBackdrop, makeChips, CARD_W, PHONE_W, PHONE_H } from './cards.js';

const TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const span = (v, a, b) => clamp((v - a) / (b - a));
const smooth = (t) => t * t * (3 - 2 * t);
const outCubic = (t) => 1 - Math.pow(1 - t, 3);
const inOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const wrapA = (a) => a - TAU * Math.round(a / TAU);
const lerpA = (a, b, t) => a + wrapA(b - a) * t;
const hash = (i, k) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
const color = (hex) => new THREE.Color().setStyle(hex, THREE.LinearSRGBColorSpace);

export function createScene(canvas, { projects, flight, method, mobile, pointer }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  const dprMax = mobile ? 1.25 : 1.5;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, dprMax));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.12, 40);
  const TAN = Math.tan((40 * Math.PI) / 360);
  let W = 1, H = 1, asp = 1.7;

  const shared = { fog: { value: color('#FFB300') }, time: { value: 0 }, shadowInk: { value: color('#4a1002') } };
  const backdrop = makeBackdrop(shared); scene.add(backdrop.mesh);
  const chips = makeChips(mobile ? 14 : 34, ['#fff6e6', '#ffe08a', '#ff7a45', '#fff6e6', '#ffb27a'], shared);
  scene.add(chips.mesh);

  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const texLoader = new THREE.TextureLoader();
  const load = (url) => new Promise((res) => texLoader.load(url, (t) => {
    t.anisotropy = Math.min(8, maxAniso); t.minFilter = THREE.LinearMipmapLinearFilter; t.colorSpace = THREE.NoColorSpace; res(t);
  }, undefined, () => res(null)));
  const canvasTex = (cv) => { const t = new THREE.CanvasTexture(cv); t.anisotropy = 4; t.colorSpace = THREE.NoColorSpace; return t; };

  // ---------------------------------------------------------------- schede
  const N = projects.length;
  const mk = () => ({ x: 0, y: 0, z: -8, rx: 0, ry: 0, rz: 0, s: 1, b: 0, sh: 1, a: 1, bend: 0 });
  const cards = projects.map((p, i) => {
    const isM = p.slug === method;
    const c = makeCard({ edge: p.edge || '#fff4e4', live: !!p.loop, steps: isM, shared });
    scene.add(c.shadow, c.root);
    return { ...c, i, p, cur: null, open: 0, pick: 0, spin: 0, video: null, vid: 0, rate: 7 + hash(i, 3) * 5, ph: null, view: mk(), hover: 0 };
  });
  const phones = projects.map((p, i) => {
    const c = makeCard({ kind: 'phone', edge: '#2b2230', shared });
    c.root.visible = c.shadow.visible = false; scene.add(c.shadow, c.root);
    return { ...c, i, cur: null, rate: 8, asked: false, amt: 0 };
  });
  const askPhone = (i) => { const f = phones[i]; if (f.asked) return f.asked; return (f.asked = load(`media/siti/${projects[i].slug}-tel.webp`).then((t) => { if (t) { f.u.tMap.value = t; renderer.initTexture(t); } f.ready = true; })); };

  function backTexture(p) {
    const cv = document.createElement('canvas'); cv.width = 800; cv.height = 500;
    const g = cv.getContext('2d');
    g.fillStyle = p.color; g.fillRect(0, 0, 800, 500);
    g.fillStyle = p.on;
    let fs = 190; g.font = `800 ${fs}px "Funnel Display", sans-serif`;
    while (g.measureText(p.name).width > 690 && fs > 40) { fs -= 4; g.font = `800 ${fs}px "Funnel Display", sans-serif`; }
    g.textBaseline = 'alphabetic'; g.fillText(p.name, 50, 440);
    g.font = '500 34px "Funnel Sans", sans-serif'; g.fillText(p.what, 54, 86);
    [0, 1, 2].forEach((k) => { g.globalAlpha = 1 - k * 0.28; g.beginPath(); g.roundRect(668, 88 - k * 18, 78, 12, 5); g.fill(); });
    return canvasTex(cv);
  }

  // ---------------------------------------------------------------- posizioni relative allo schermo
  const halfH = (d) => d * TAN, halfW = (d) => d * TAN * asp;
  /** Mette la scheda nel punto (nx, ny) dello schermo, a distanza d, larga `w` volte lo schermo. */
  const at = (o, nx, ny, d, w) => { o.x = nx * halfW(d); o.y = ny * halfH(d); o.z = -d; if (w) o.s = (w * halfW(d) * 2) / CARD_W; return o; };

  const S = { stage: 0, hero: 0, fly: 0, wall: 0, wallV: 0, helix: 0, svc: 0, step: 0, crown: 0, intro: 0, t: 0, veil: 0 };
  const state = S;

  // 0 · NUVOLA (hero). nx, ny, distanza, imbardata, rollio
  const HERO_D = [
    [0.47, -0.03, 4.15, -0.28, 0.05], [0.95, -0.66, 3.9, -0.42, -0.10], [0.22, -0.94, 4.9, -0.10, 0.10], [0.90, 0.58, 5.6, -0.34, 0.12],
    [0.37, 0.60, 6.6, -0.12, -0.08], [-0.86, -1.36, 3.4, 0.40, 0.12], [-0.26, -1.04, 6.6, 0.2, -0.12], [-0.30, 1.06, 5.6, 0.30, -0.10],
    [1.12, -0.02, 8.6, -0.5, 0.05], [0.62, -0.60, 9.5, -0.2, 0.2], [0.66, 0.50, 11.0, 0.1, 0.15], [-1.12, 0.16, 8.0, 0.5, 0.08],
  ];
  const HERO_M = [
    [0.12, -0.31, 5.7, -0.26, 0.05], [0.86, -0.66, 6.2, -0.40, -0.12], [-0.70, -0.60, 5.7, 0.30, 0.10], [0.20, -0.92, 4.9, -0.12, -0.06],
    [1.0, 0.02, 9.5, -0.3, 0.14], [-1.12, -0.12, 8.6, 0.4, -0.1], [-0.92, -1.0, 9.0, 0.2, 0.1], [0.75, 0.97, 8.4, -0.3, 0.12],
    [-0.8, 1.02, 9.4, 0.3, -0.12], [1.1, -1.0, 9.6, -0.2, 0.2], [0.1, 1.08, 12.0, 0.1, 0.1], [-0.2, -0.62, 12.5, 0.2, 0.0],
  ];
  const heroPose = (o, i, t) => {
    const L = (mobile ? HERO_M : HERO_D)[i % 12];
    at(o, L[0], L[1], L[2]);
    const f = 0.5 + hash(i, 1) * 0.5, k = hash(i, 2) * TAU;
    o.y += Math.sin(t * f * 0.9 + k) * 0.075; o.x += Math.cos(t * f * 0.6 + k) * 0.04;
    o.rx = Math.sin(t * f * 0.7 + k) * 0.06 - 0.04; o.ry = L[3] + Math.cos(t * f * 0.5 + k) * 0.08; o.rz = L[4] + Math.sin(t * f * 0.4 + k) * 0.03;
    o.s = 1; o.focus = mobile ? 5.6 : 4.5; o.range = mobile ? 5.5 : 5; o.sh = 1; o.a = 1; o.bend = 0;
    // uscendo dalla hero la nuvola avanza verso la camera
    const e = S.hero * S.hero; o.z += e * 2.2; o.x *= 1 + e * 0.5; o.y *= 1 + e * 0.35;
    return o;
  };

  // 1 · VOLO: le schede scelte arrivano una alla volta, le altre scorrono sullo sfondo
  const rank = new Map(flight.map((s, k) => [projects.findIndex((p) => p.slug === s), k]));
  const others = projects.map((_, i) => i).filter((i) => !rank.has(i));
  const stepF = (f) => { const b = Math.floor(f), r = f - b; return b + smooth(span(r, 0.22, 0.78)); };
  const flyPose = (o, i, t) => {
    const f = stepF(S.fly);
    if (rank.has(i)) {
      const k = rank.get(i), rel = k - f, side = mobile ? 0 : (k % 2 ? -1 : 1);
      const D0 = mobile ? 5.0 : 3.1;
      if (rel >= 0) {
        const d = D0 + rel * 3.6;
        at(o, mobile ? 0 : side * 0.40, mobile ? 0.30 : 0.02, D0, mobile ? 0.86 : 0.52);
        const e = Math.min(rel, 1);
        o.x = lerp(o.x, -side * 1.15 * Math.cos(Math.PI * Math.max(0, rel - 1)) + Math.sin(k * 2.1) * 0.2, smooth(e)) + 0;
        o.y = lerp(o.y, (k % 3 === 1 ? (mobile ? 1.7 : -1.45) : 1.2), smooth(e)) + (rel > 1 ? Math.cos(k * 2.3) * (rel - 1) * 0.5 : 0);
        o.z = -d; o.s = lerp(o.s, 1.15, smooth(e));
        o.ry = lerp(-side * 0.24, side * 0.7 + Math.sin(k) * 0.5, smooth(e)); o.rz = lerp(side * 0.02, Math.sin(k * 3.3) * 0.28, smooth(e)); o.rx = lerp(0.02, 0.25, smooth(e));
      } else { // passa accanto alla camera
        const e = Math.min(-rel, 1.6), sd = mobile ? (k % 2 ? -1 : 1) : side;
        at(o, mobile ? 0 : side * 0.40, mobile ? 0.30 : 0.02, D0, mobile ? 0.86 : 0.52);
        o.x += sd * e * (mobile ? 2.2 : 2.6); o.y += e * (mobile ? 0.9 : 0.35); o.z += e * (D0 + 0.4);
        o.ry = -side * 0.24 - sd * e * 0.9; o.rz = sd * e * 0.22; o.rx = 0.02;
      }
      o.y += Math.sin(t * 0.8 + k) * 0.025;
      o.focus = D0; o.range = 6.5;
    } else {
      const j = others.indexOf(i), z = ((j * 2.9 + 40 - f * 2.4) % (others.length * 2.9));
      const d = 8 + z * 0.55, a = j * 2.4;
      at(o, Math.cos(a) * 0.9, (mobile ? 0.66 : Math.sin(a) >= 0 ? 0.56 : -0.80) + Math.sin(a) * 0.14, d);
      o.s = 1; o.rx = Math.sin(t * 0.3 + j) * 0.2; o.ry = Math.cos(a) * -0.5; o.rz = Math.sin(a * 2 + t * 0.12) * 0.3; o.focus = 3.1; o.range = 6;
    }
    o.sh = 0.7; o.a = 1; o.bend = 0; return o;
  };

  // 2 · MURO curvo: anello attorno a chi guarda, con le schede filtrate in fila davanti
  let order = projects.map((_, i) => i), shown = order.length;
  const wallSlot = (i) => order.indexOf(i);
  const wallPose = (o, i, t) => {
    let slot = wallSlot(i);
    if (slot < shown) {
      let rel = slot - S.wall;
      if (shown === N) rel -= N * Math.round(rel / N);
      const R = mobile ? 4.6 : 4.5, st = mobile ? 0.33 : 0.41, a = rel * st;
      const near = Math.exp(-rel * rel * 2.2);
      o.x = Math.sin(a) * R; o.z = -Math.cos(a) * R + near * (mobile ? 0.25 : 1.12); o.y = (mobile ? 0.30 : -0.02 + (1 - near) * 0.06) + Math.sin(t * 0.7 + i) * 0.015;
      o.ry = -a; o.rx = 0; o.rz = 0; o.s = mobile ? 0.80 : 1.0; o.sh = 0.9;
      if (Math.abs(rel) > 3.6) o.s *= 0.98;
      o.focus = 4.2; o.range = 9; o.bend = 0.05; o.a = 1;
    } else { // escluse dal filtro: mazzo lontano, in alto
      const k = slot - shown, m = N - shown;
      at(o, lerp(-0.95, 0.95, m > 1 ? k / (m - 1) : 0.5), (mobile ? 0.28 : 0.02) + (k % 2 ? 0.13 : -0.13), mobile ? 14 : 11 + (k % 3));
      o.rx = 0.2; o.ry = Math.sin(t * 0.4 + k) * 0.3; o.rz = (k % 2 ? 1 : -1) * 0.1; o.s = 1; o.focus = 3.8; o.range = 11; o.sh = 0.4; o.a = 0.9; o.bend = 0;
    }
    return o;
  };

  // 3 · SPIRALE, con la scheda dell'esempio in primo piano
  let svcCards = [0, 1, 2, 3];
  const helixPose = (o, i, t) => {
    const k = S.svc;
    const lead = svcCards[k];
    if (i === lead) {
      at(o, mobile ? 0.0 : 0.44, mobile ? 0.42 : 0.03, mobile ? 4.6 : 3.7, mobile ? 0.80 : 0.46);
      o.ry = mobile ? -0.1 : -0.26; o.rx = 0.03; o.rz = 0.02; o.y += Math.sin(t * 0.8) * 0.02; o.sh = 1.2;
    } else {
      const a = i * 0.72 + S.helix * 5.2 + t * 0.06, R = mobile ? 1.5 : 2.3;
      const cx = (mobile ? 0.0 : 0.46) * halfW(8.2);
      o.x = cx + Math.sin(a) * R; o.z = -8.2 + Math.cos(a) * R; o.y = (((i * 0.72 + S.helix * 4) % (N * 0.72)) - N * 0.36) * (mobile ? 0.28 : 0.6) + (mobile ? 1.35 : -0.1);
      o.ry = a; o.rx = 0.05; o.rz = 0.10; o.s = 0.92; o.sh = 0.6;
    }
    o.focus = mobile ? 4.6 : 4.0; o.range = 7; o.a = 1; o.bend = 0; return o;
  };

  // 4 · MAZZO: la scheda del metodo davanti, le altre impilate dietro
  const mIdx = projects.findIndex((p) => p.slug === method);
  const deckPose = (o, i, t) => {
    const D = mobile ? 4.8 : 3.9;
    at(o, mobile ? 0 : 0.36, mobile ? 0.36 : -0.06, D, mobile ? 0.86 : 0.54);
    o.ry = mobile ? -0.06 : -0.2 + Math.sin(t * 0.4) * 0.02; o.rx = 0.05; o.rz = 0.0;
    if (i !== mIdx) {
      const k = 1 + ((i - mIdx + N) % N);
      o.y += k * 0.078 + 0.03; o.z -= k * 0.23; o.x += k * 0.012; o.s *= 1; o.rx = 0.05 - 0.012 * k; o.rz = (hash(i, 7) - 0.5) * 0.05;
      o.a = 1;
    }
    o.sh = 0.8; o.focus = D; o.range = 5.5; o.bend = 0; return o;
  };

  // 5 · CORONA: tutte in orbita attorno alla domanda finale
  const crownPose = (o, i, t) => {
    const a = (i / N) * TAU + t * 0.09 + S.crown * 1.2;
    const d = (mobile ? 12 : 7.6) + Math.sin(a) * 2.4;
    at(o, mobile ? Math.cos(a) * 1.0 : 0.62 + Math.cos(a) * 0.46, mobile ? 0.64 + Math.sin(a) * 0.19 : -0.10 + Math.sin(a) * 0.72, d);
    o.ry = Math.cos(a) * -0.5; o.rx = Math.sin(a) * 0.18; o.rz = Math.cos(a) * 0.16; o.s = 1.05; o.sh = 0.8; o.focus = 5; o.range = 7; o.a = 1; o.bend = 0;
    return o;
  };
  const pickPose = (o, t) => {
    at(o, mobile ? 0 : 0.45, mobile ? 0.56 : 0.04, mobile ? 4.6 : 3.4, mobile ? 0.76 : 0.47);
    o.ry = mobile ? -0.08 : -0.24; o.rx = 0.03; o.rz = 0.02; o.y += Math.sin(t * 0.8) * 0.02; o.focus = 3.4; o.range = 7; o.sh = 1.2; o.a = 1; o.bend = 0; return o;
  };

  const FIG = [heroPose, flyPose, wallPose, helixPose, deckPose, crownPose];

  // scheda aperta: posizione letta dagli spazi HTML, così testo e 3D sono sempre allineati
  let openSlot = null, phoneSlot = null;
  const slotPose = (o, r, d) => { at(o, ((r.x + r.w / 2) / W) * 2 - 1, 1 - ((r.y + r.h / 2) / H) * 2, d, r.w / W); return o; };

  const A = mk(), B = mk(), O = mk(), Pp = mk();
  const keys = ['x', 'y', 'z', 's', 'b', 'sh', 'a', 'bend'];
  const mix = (o, a, b, t) => { for (const k of keys) o[k] = lerp(a[k], b[k], t); o.rx = lerpA(a.rx, b.rx, t); o.ry = lerpA(a.ry, b.ry, t); o.rz = lerpA(a.rz, b.rz, t); return o; };
  const blurOf = (o) => clamp((Math.abs(-o.z - o.focus) - 0.5) / o.range);

  // ---------------------------------------------------------------- mazzo di partenza (ingresso)
  const introPose = (o, i) => {
    at(o, mobile ? 0 : 0.18, mobile ? -0.62 : -0.62, 5.2);
    o.y += i * 0.05; o.rx = -1.12; o.ry = 0; o.rz = (hash(i, 9) - 0.5) * 0.16; o.s = mobile ? 0.8 : 1; return o;
  };

  let pickI = -1, openI = -1, t0 = 0, first = true;
  const pal = { a: color('#FFC21A'), b: color('#FF8A1F'), ta: color('#FFC21A'), tb: color('#FF8A1F') };
  const openPal = { a: color('#fff'), b: color('#fff') };
  const tmpC = new THREE.Color(), tmpD = new THREE.Color();

  function compose(c, i, t, dt) {
    const st = S.stage, base = Math.min(FIG.length - 1, Math.floor(st)), fr = st - base;
    FIG[base](A, i, t); A.b = blurOf(A);
    let o = A;
    if (fr > 0.0005 && base + 1 < FIG.length) {
      const e = inOut(span(fr, hash(i, 5) * 0.28, 0.72 + hash(i, 5) * 0.28));
      FIG[base + 1](B, i, t); B.b = blurOf(B);
      mix(c.view, A, B, e); o = c.view;
      const arc = Math.sin(e * Math.PI);
      o.y += arc * (hash(i, 11) - 0.35) * 0.9; o.z -= arc * 1.1 * hash(i, 12); o.rx += arc * (hash(i, 13) - 0.5) * 0.9; o.rz += arc * (hash(i, 14) - 0.5) * 0.8;
    } else { Object.assign(c.view, A); o = c.view; }
    if (c.pick > 0.001) { pickPose(B, t); B.b = 0; mix(o, { ...o }, B, inOut(c.pick)); }
    // ingresso: lancio del mazzo in aria
    if (S.intro < 1) {
      const e0 = span(S.intro, (i / N) * 0.36, (i / N) * 0.36 + 0.64), e = outCubic(e0);
      introPose(B, i); B.b = 0.05; B.sh = 0.3; B.a = 1; B.bend = 0;
      const h = { ...o }; mix(o, B, h, e);
      const arc = Math.sin(Math.min(1, e0 * 1.05) * Math.PI);
      o.y += arc * (0.8 + hash(i, 15) * 0.9); o.z += arc * 0.7; c.spin = (1 - e) * (hash(i, 16) > 0.5 ? 1 : -1) * TAU * 0.75; c.tw = (1 - e) * (hash(i, 17) - 0.5) * 3;
    } else { c.spin = 0; c.tw = 0; }
    // smorzamento: ogni scheda ha il suo peso
    const cur = c.cur;
    if (!cur || first || S.intro < 1) { c.cur = Object.assign(cur || mk(), o); } else {
      const k = 1 - Math.exp(-dt * c.rate * (S.snap || 1));
      for (const q of keys) cur[q] += (o[q] - cur[q]) * k;
      cur.rx += wrapA(o.rx - cur.rx) * k; cur.ry += wrapA(o.ry - cur.ry) * k; cur.rz += wrapA(o.rz - cur.rz) * k;
    }
  }

  const px = { x: 0, y: 0 };
  function place(c, o, spinY, twist) {
    const r = c.root, d = -o.z, par = clamp(6 / Math.max(d, 1.5), 0.25, 2.2) * (mobile ? 0.03 : 0.055);
    r.position.set(o.x - px.x * par, o.y + px.y * par, o.z);
    r.rotation.set(o.rx + px.y * 0.07 + (twist || 0), o.ry + px.x * 0.11 + spinY, o.rz);
    r.scale.setScalar(o.s);
    r.visible = o.z < -0.15 && o.a > 0.01;
  }

  function frame(dt) {
    dt = Math.min(dt, 0.1);
    S.t += dt; const t = S.t; shared.time.value = t;
    px.x += (pointer.x - px.x) * (1 - Math.exp(-dt * 5)); px.y += (pointer.y - px.y) * (1 - Math.exp(-dt * 5));
    // colori
    pal.a.lerp(pal.ta, 1 - Math.exp(-dt * 4)); pal.b.lerp(pal.tb, 1 - Math.exp(-dt * 4));
    const ov = Math.max(...cards.map((c) => c.open));
    tmpC.copy(pal.a).lerp(openPal.a, smooth(ov)); tmpD.copy(pal.b).lerp(openPal.b, smooth(ov));
    backdrop.u.uA.value.copy(tmpC); backdrop.u.uB.value.copy(tmpD);
    shared.fog.value.copy(tmpC).lerp(tmpD, 0.5);
    backdrop.u.uL.value.set((mobile ? 0.0 : 0.35) + px.x * 0.25, 0.15 - px.y * 0.2); backdrop.u.uGlow.value = 0.42 * (1 - ov * 0.7);
    chips.u.uTravel.value += (S.stage * 5 + S.fly * 1.6 - chips.u.uTravel.value) * (1 - Math.exp(-dt * 6));
    chips.u.uBurst.value = S.intro; chips.u.uOp.value = 1 - ov;

    for (let i = 0; i < N; i++) {
      const c = cards[i];
      c.pick += ((i === pickI ? 1 : 0) - c.pick) * (1 - Math.exp(-dt * 5));
      compose(c, i, t, dt);
      let o = c.cur, spin = c.spin, blur, dim = 0;
      if (c.open > 0.0005 && openSlot) {
        const e = inOut(c.open);
        slotPose(B, openSlot, 3.4); B.b = 0; B.sh = 1; B.a = 1; B.bend = 0; B.rx = 0.0; B.ry = mobile ? 0 : 0.10; B.rz = 0;
        mix(O, o, B, e); O.z += Math.sin(e * Math.PI) * 0.35; spin += (e < 1 ? e * TAU : 0); o = O;
        blur = o.b;
      } else { blur = clamp(o.b + ov * 0.55); dim = ov * 0.35; }
      place(c, o, spin, c.tw);
      const d = -o.z, near = clamp((1.5 - d) / 1.2);
      blur = Math.max(blur, near * 0.9);
      const fog = clamp((d - 6) / 13) * 0.75 * (1 - c.open);
      c.set(blur, fog, dim, o.a * (1 - ov * (i === openI || c.open > 0.02 ? 0 : 0.92)) * (1 - span(1.05 - d, 0, 0.6)), o.bend);
      c.setShadow(0.42, 0.12 + blur * 0.3, 0.30 * o.sh * (1 - fog) * (1 - near) * (1 - ov * (c.open > 0.5 ? 0.35 : 1)) * o.a);
      // la scheda viva: il filmato parte solo quando è a fuoco e grande
      if (c.p.loop) {
        const want = c.root.visible && blur < 0.16 && d * 1 < 5.6 && Math.abs(o.x) < halfW(d) * 0.98 && (S.stage < 1.6 || Math.abs(o.x) < halfW(d) * 0.4 || c.open > 0.5) && !S.still;
        live(c, want, dt);
      }
      if (c.p.slug === method) c.u.uStep.value = S.stage > 3.02 && S.stage < 4.98 && c.open < 0.01 ? S.step : 3;
    }
    // telefoni
    for (let i = 0; i < N; i++) {
      const f = phones[i], c = cards[i];
      const hk = heroPhones.indexOf(i);
      let vis = false;
      if (c.open > 0.02 && phoneSlot && f.ready) {
        const e = smooth(span(c.open, 0.55, 1));
        slotPose(Pp, phoneSlot, 3.0); const s = (phoneSlot.w / W) * halfW(3.0) * 2 / PHONE_W; Pp.s = s * lerp(0.6, 1, e);
        const k = 1 - e; f.root.position.set(lerp(Pp.x, c.root.position.x, k), lerp(Pp.y, c.root.position.y, k), lerp(-3.0, c.root.position.z - 0.12, k));
        f.root.rotation.set(px.y * 0.07, -0.14 + px.x * 0.12 - k * 1.2, 0.02); f.root.scale.setScalar(Pp.s);
        f.set(0, 0, 0, e > 0.01 ? 1 : 0, 0); vis = e > 0.01; f.root.visible = vis; f.setShadow(0.2, 0.08, 0.4 * e);
      } else if (hk >= 0 && f.ready && S.stage < 0.98) {
        const L = (mobile ? PH_M : PH_D)[hk];
        const e = outCubic(span(S.intro, 0.35 + hk * 0.06, 1)), out = S.stage;
        at(Pp, L[0], L[1], L[2]);
        const z = Pp.z + out * out * 5.5;
        f.root.position.set(Pp.x * (1 + out * 1.2) - px.x * 0.09, lerp(-3.2, Pp.y, e) + Math.sin(t * 0.7 + hk * 2) * 0.07 + px.y * 0.09, z);
        f.root.rotation.set(-0.05 + px.y * 0.1, L[3] + px.x * 0.16 + (1 - e) * 5 + Math.sin(t * 0.5 + hk) * 0.08, L[4]); f.root.scale.setScalar(1.12);
        const b = clamp((Math.abs(-z - (mobile ? 5.4 : 4.4)) - 0.6) / 5) + ov * 0.5; f.set(b, clamp((-z - 6) / 13) * 0.7, ov * 0.35, z < -0.9 ? 1 : 0, 0);
        vis = z < -0.6 && e > 0; f.root.visible = vis; f.setShadow(0.4, 0.12 + b * 0.3, 0.28 * (1 - ov));
      }
      if (!vis && i === svcCards[3] && S.stage > 2.6 && S.stage < 3.7 && f.ready) {
        f.amt += ((S.svc === 3 && c.open < 0.01 ? 1 : 0) - f.amt) * (1 - Math.exp(-dt * 5));
        if (f.amt > 0.02) {
          const e = f.amt, D = mobile ? 3.9 : 3.1; at(Pp, mobile ? 0.62 : 0.86, mobile ? 0.30 : -0.22, D);
          f.root.position.set(lerp(c.root.position.x, Pp.x, e) - px.x * 0.08, lerp(c.root.position.y, Pp.y, e) + Math.sin(t) * 0.02 + px.y * 0.08, lerp(c.root.position.z - 0.2, -D, e));
          f.root.rotation.set(0.02, (mobile ? -0.2 : -0.36) + px.x * 0.14 - (1 - e) * 1.4, 0.03); f.root.scale.setScalar(mobile ? 0.86 : 1.12);
          f.set(0, 0, 0, smooth(span(e, 0.05, 0.4)), 0); vis = f.root.visible = true; f.setShadow(0.3, 0.1, 0.36 * e);
        }
      }
      if (!vis) { f.root.visible = false; f.shadow.visible = false; }
    }
    first = false;
    renderer.render(scene, camera);
  }

  const PH_D = [[0.15, 0.13, 3.75, 0.32, 0.10], [1.03, 0.20, 4.6, -0.5, -0.12], [0.60, -1.02, 4.6, 0.3, -0.14]];
  const PH_M = [[-0.72, -0.37, 5.0, 0.38, 0.12], [0.80, -0.92, 5.4, -0.4, 0.12]];
  let heroPhones = [];

  function live(c, want, dt) {
    if (want && !c.video) {
      const v = document.createElement('video');
      v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'auto'; v.setAttribute('aria-hidden', 'true');
      v.src = `media/loop/${c.p.slug}.mp4`; c.video = v;
      const tx = new THREE.VideoTexture(v); tx.colorSpace = THREE.NoColorSpace; c.u.tVid.value = tx;
    }
    if (!c.video) return;
    if (want && c.video.paused && !c.starting) { c.starting = true; c.video.play().catch(() => {}).finally(() => { c.starting = false; }); }
    const on = want && c.video.readyState >= 2 && c.video.currentTime > 0.03;
    c.vid = clamp(c.vid + (on ? 1 : -1) * dt * 2.6); c.u.uVid.value = smooth(c.vid);
    if (!want && c.vid === 0 && !c.video.paused) c.video.pause();
  }

  function resize(w, h) {
    W = w; H = h; asp = w / h; camera.aspect = asp; camera.updateProjectionMatrix(); renderer.setSize(w, h, false);
    backdrop.u.uAsp.value = asp; chips.u.uAsp.value = asp;
  }

  // ---------------------------------------------------------------- puntamento
  const inv = new THREE.Matrix4(), ro = new THREE.Vector3(), rd = new THREE.Vector3();
  function hit(cx, cy) {
    let best = -1, bz = -1e9;
    for (const c of cards) {
      if (!c.root.visible || c.cur.b > 0.5) continue;
      c.root.updateMatrixWorld(); inv.copy(c.root.matrixWorld).invert();
      ro.set(0, 0, 0).applyMatrix4(inv); rd.set(((cx / W) * 2 - 1) * halfW(1), (1 - (cy / H) * 2) * halfH(1), -1).applyMatrix4(inv).sub(ro);
      const k = -ro.z / rd.z; if (k < 0) continue;
      if (Math.abs(ro.x + rd.x * k) < c.w / 2 && Math.abs(ro.y + rd.y * k) < c.h / 2 && c.root.position.z > bz) { bz = c.root.position.z; best = c.i; }
    }
    return best;
  }

  // adatta la densità se il computer fatica
  let slow = 0, dpr = Math.min(devicePixelRatio || 1, dprMax);
  function adapt(dt) {
    slow = dt > 0.028 ? slow + 1 : Math.max(0, slow - 2);
    if (slow > 50 && dpr > 0.8) { dpr = Math.max(0.8, dpr - 0.25); renderer.setPixelRatio(dpr); renderer.setSize(W, H, false); slow = 0; }
  }

  return {
    S: state, cards, frame, resize, hit, adapt, askPhone, renderer,
    async loadAll(onStep) {
      const jobs = projects.map(async (p, i) => {
        const t = await load(`media/siti/${p.slug}.webp`);
        if (t) { cards[i].u.tMap.value = t; renderer.initTexture(t); }
        cards[i].uBack.tMap.value = backTexture(p); onStep && onStep();
      });
      await Promise.all(jobs);
    },
    setHeroPhones(slugs) { heroPhones = slugs.slice(0, mobile ? 2 : 3).map((s) => projects.findIndex((p) => p.slug === s)); return Promise.all(heroPhones.map(askPhone)); },
    async loadSteps(urls) { const [a, b, c] = await Promise.all(urls.map(load)); const u = cards[mIdx].u; if (a) u.tNote.value = a; if (b) u.tSketch.value = b; if (c) u.tWire.value = c; },
    setPalette(a, b) { pal.ta.copy(color(a)); pal.tb.copy(color(b)); },
    setOrder(list, n) { order = list; shown = n; },
    get shown() { return shown; }, get order() { return order; },
    setServices(slugs) { svcCards = slugs.map((s) => projects.findIndex((p) => p.slug === s)); },
    pick(i) { pickI = i; },
    open(i, slot, phone, a, b) { openI = i; openSlot = slot; phoneSlot = phone; if (a) { openPal.a.copy(color(a)); openPal.b.copy(color(b)); } askPhone(i); },
    setSlots(slot, phone) { openSlot = slot; phoneSlot = phone; },
    jump() { first = true; },
  };
}
