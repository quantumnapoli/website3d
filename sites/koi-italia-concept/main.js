// Koi Italia — concept. Pagina fatta di sezioni a 2–3 blocchi di colore pieno; sopra tutta la pagina nuotano
// koi fotorealistiche a strati (le stesse dell'esperimento 12 del Lab di Two Buttons): corpo piegato a onda,
// pinne ritagliate a parte che remano attorno al loro perno, quote diverse con ombre più o meno staccate.
// Le koi vivono in un canvas fisso sopra i blocchi che non intercetta clic né selezione: quando si scorre
// restano un po' indietro, come se l'acqua scorresse con la pagina, poi tornano a nuotare nello schermo.
// Clic o tocco su un punto qualsiasi: un anello sull'acqua e le koi vicine scappano verso il fondo.
// Col mouse, tenendo premuta una koi, questa sale e segue piano il puntatore.
import {
  THREE, gsap, createStage, webglAvailable, noWebGLFallback, loadTexture, isMobile, reducedMotion,
} from './_shared/engine/core.js';

const html = document.documentElement;
const DEBUG = new URLSearchParams(location.search).has('debug');

const KOI = [
  { name: 'kohaku', len: 1.3, speed: 0.85 },
  { name: 'ogon', len: 1.05, speed: 0.95 },
  { name: 'showa', len: 1.0, speed: 1.0 },
  { name: 'tancho', len: 0.92, speed: 1.05 },
  { name: 'karasu', len: 1.0, speed: 0.9 },
  { name: 'kohaku', len: 0.7, speed: 1.15 },
  { name: 'tancho', len: 0.64, speed: 1.2 },
];
const ACTIVE = isMobile ? 4 : KOI.length;
const LIGHT = new THREE.Vector2(0.55, -0.83); // ombre in basso a destra

/* ------------------------------------------------------------------ */
/* Shader (dall'esperimento 12, adattati al fondo di colori pieni)     */
/* ------------------------------------------------------------------ */
// caustiche: le reti di luce che la superficie mossa proietta sul fondo.
// p va spostato lontano dall'origine (≈ -250): vicino a zero la formula satura e si inverte
const CAUSTIC = /* glsl */`
  float caustic(vec2 p, float t) {
    vec2 i = p;
    float c = 1.0;
    for (int n = 0; n < 4; n++) {
      float tt = t * (1.0 - 3.5 / float(n + 1));
      i = p + vec2(cos(tt - i.x) + sin(tt + i.y), sin(tt - i.y) + cos(tt + i.x));
      c += 1.0 / length(vec2(p.x / (sin(i.x + tt) / 0.005), p.y / (cos(i.y + tt) / 0.005)));
    }
    c /= 4.0;
    c = 1.17 - pow(c, 1.4);
    return clamp(pow(abs(c), 8.0), 0.0, 1.5);
  }
`;

// onda del corpo: la testa quasi ferma, la coda frusta; più la curva a C della virata
const BEND = /* glsl */`
  uniform vec2 uSize;     // lunghezza e larghezza della koi (mondo)
  uniform float uPhase;
  uniform float uAmp;
  uniform float uTurn;
  // restituisce (spostamento laterale, pendenza) nel punto x del corpo (x da -L/2 coda a +L/2 testa)
  vec2 bend(float x) {
    float L = uSize.x;
    float tail = clamp(0.5 - x / L, 0.0, 1.0);
    float a = uAmp * L * (0.03 + 0.97 * pow(tail, 1.8));
    float k = 1.1 * 6.28318;
    float ph = k * tail - uPhase;
    float s = a * sin(ph);
    float dtail = -1.0 / L;
    float da = uAmp * L * 0.97 * 1.8 * pow(max(tail, 1e-3), 0.8) * dtail;
    float ds = da * sin(ph) + a * cos(ph) * k * dtail;
    s += uTurn * x * x / L;
    ds += uTurn * 2.0 * x / L;
    return vec2(s, ds);
  }
`;
const BODY_VERT = /* glsl */`
  ${BEND}
  varying vec2 vUv;
  varying vec2 vW;
  varying vec2 vQ;
  void main() {
    vUv = uv;
    vQ = uv;
    float x = position.x * uSize.x, y = position.y * uSize.y;
    vec2 b = bend(x);
    vec2 n = normalize(vec2(-b.y, 1.0));
    vec2 p = vec2(x, b.x) + n * y;
    vec4 w = modelMatrix * vec4(p, 0.0, 1.0);
    vW = w.xy;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;
// pinna: un ritaglio dell'atlante, rimesso al suo posto sul corpo, ruotato e accorciato attorno al perno,
// poi trascinato dall'onda del corpo nel punto in cui è attaccata
const FIN_VERT = /* glsl */`
  ${BEND}
  uniform vec4 uRect;   // dove sta la pinna nell'immagine intera (u0, v0, u1, v1; v dall'alto)
  uniform vec2 uPivot;  // perno (u, v; v dall'alto)
  uniform vec4 uAtlas;  // dove sta nell'atlante (u0, v0, u1, v1; v dall'alto)
  uniform vec2 uDir;    // direzione a riposo, dal perno verso la pinna
  uniform float uAng;
  uniform float uScl;
  varying vec2 vUv;
  varying vec2 vW;
  varying vec2 vQ;
  void main() {
    float fx = position.x + 0.5, fy = 0.5 - position.y;
    vQ = vec2(fx, fy);
    vUv = vec2(mix(uAtlas.x, uAtlas.z, fx), 1.0 - mix(uAtlas.y, uAtlas.w, fy));
    vec2 bu = vec2(mix(uRect.x, uRect.z, fx), mix(uRect.y, uRect.w, fy));
    vec2 q = vec2((bu.x - 0.5) * uSize.x, (0.5 - bu.y) * uSize.y);
    vec2 P = vec2((uPivot.x - 0.5) * uSize.x, (0.5 - uPivot.y) * uSize.y);
    vec2 r = q - P;
    float c = cos(uAng), s = sin(uAng);
    r = vec2(c * r.x - s * r.y, s * r.x + c * r.y);
    vec2 d = vec2(c * uDir.x - s * uDir.y, s * uDir.x + c * uDir.y);
    r += d * dot(r, d) * (uScl - 1.0);
    vec2 b = bend(P.x);
    vec2 n = normalize(vec2(-b.y, 1.0));
    vec2 tg = vec2(n.y, -n.x);
    vec2 p = vec2(P.x, b.x) + n * P.y + tg * r.x + n * r.y;
    vec4 w = modelMatrix * vec4(p, 0.0, 1.0);
    vW = w.xy;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;
const KOI_FRAG = /* glsl */`
  uniform sampler2D uMap;
  uniform float uShadow;
  uniform float uSoft;
  uniform float uAlpha;
  uniform float uDepth;   // 0 vicino alla superficie, 1 in fondo
  uniform float uFin;     // 1 = pinna (traslucida)
  uniform float uTime;
  varying vec2 vUv;
  varying vec2 vW;
  varying vec2 vQ;
  ${CAUSTIC}
  void main() {
    if (uShadow > 0.5) {
      // le pinne stanno in un atlante: sfocate troppo pescherebbero le vicine, quindi meno sfocatura
      // e bordi del ritaglio sfumati
      float a = texture2D(uMap, vUv, uFin > 0.5 ? min(uSoft * 0.5, 1.6) : min(uSoft, 3.8)).a;
      a *= smoothstep(0.0, 0.16, min(min(vQ.x, 1.0 - vQ.x), min(vQ.y, 1.0 - vQ.y)));
      gl_FragColor = vec4(0.03, 0.02, 0.02, a * (0.42 - 0.1 * (1.0 - uDepth)) * uAlpha * (1.0 - 0.35 * uFin));
      return;
    }
    vec4 c = texture2D(uMap, vUv);
    vec3 col = c.rgb;
    float a = c.a;
    if (uFin > 0.5) {
      // pinne sottili: lasciano passare un po' di rosso dell'acqua
      a *= 0.86;
      a *= 0.94;
    }
    // la luce dell'acqua corre anche sul dorso
    float k = caustic(vW * 1.4 - 250.0, uTime * 0.42 + 23.0);
    col += k * vec3(0.16, 0.14, 0.12) * (1.0 - 0.6 * uDepth);
    // più in basso, un filo più scura (fuori dallo stagno non c'è un'acqua colorata da cui farsi velare)
    col *= 1.0 - 0.16 * uDepth;
    gl_FragColor = vec4(col, a * uAlpha);
  }
`;

/* ------------------------------------------------------------------ */
/* Scena                                                               */
/* ------------------------------------------------------------------ */
async function build() {
  const stage = createStage({ fov: 35, cameraPosition: [0, 0, 10], toneMapping: THREE.NoToneMapping, dprMax: 1.5 });
  const { scene } = stage;

  const view = { w: 1, h: 1 };
  const measure = () => {
    view.h = 2 * 10 * Math.tan(THREE.MathUtils.degToRad(35 / 2));
    view.w = view.h * (window.innerWidth / window.innerHeight);
  };
  measure();
  const unit = () => (view.w > view.h ? Math.min(view.w * 0.27, view.h * 0.52) : Math.min(view.w * 0.6, view.h * 0.28));
  const toWorldX = (px) => (px / window.innerWidth - 0.5) * view.w;
  const toWorldY = (py) => -(py / window.innerHeight - 0.5) * view.h;
  const pxToWorld = (px) => px / window.innerHeight * view.h;

  const meta = await (await fetch('media/koi/koi.json')).json();
  const names = [...new Set(KOI.slice(0, ACTIVE).map((k) => k.name))];
  const texs = {};
  await Promise.all(names.map(async (n) => {
    const [b, f] = await Promise.all([loadTexture(`media/koi/${meta[n].body}`), loadTexture(`media/koi/${meta[n].fins}`)]);
    if (!b || !f) throw new Error('koi texture missing');
    b.anisotropy = f.anisotropy = 8;
    texs[n] = { body: b, fins: f };
  }));

  const bodyGeo = new THREE.PlaneGeometry(1, 1, 72, 10);
  const finGeo = new THREE.PlaneGeometry(1, 1, 2, 2);
  const mk = (vert, uniforms, shadow) => new THREE.ShaderMaterial({
    uniforms: shadow ? { ...uniforms, uShadow: { value: 1 } } : uniforms,
    vertexShader: vert, fragmentShader: KOI_FRAG, transparent: true, depthTest: false, depthWrite: false,
  });

  const fish = KOI.slice(0, ACTIVE).map((k) => {
    const m = meta[k.name], tx = texs[k.name];
    const shared = {
      uSize: { value: new THREE.Vector2(1, 1 / m.aspect) }, uPhase: { value: Math.random() * 6 }, uAmp: { value: 0.05 },
      uTurn: { value: 0 }, uTime: { value: 0 }, uAlpha: { value: 0 }, uDepth: { value: 0.5 }, uSoft: { value: 3 }, uShadow: { value: 0 },
    };
    const group = new THREE.Group(), sgroup = new THREE.Group();
    const bu = { ...shared, uMap: { value: tx.body }, uFin: { value: 0 } };
    const body = new THREE.Mesh(bodyGeo, mk(BODY_VERT, bu, false));
    const sbody = new THREE.Mesh(bodyGeo, mk(BODY_VERT, bu, true));
    const fins = m.parts.map((p) => {
      const cx = ((p.rect[0] + p.rect[2]) / 2 - p.pivot[0]) * m.aspect, cy = -((p.rect[1] + p.rect[3]) / 2 - p.pivot[1]);
      const dl = Math.hypot(cx, cy) || 1;
      const fu = {
        ...shared, uMap: { value: tx.fins }, uFin: { value: 1 },
        uRect: { value: new THREE.Vector4(...p.rect) }, uPivot: { value: new THREE.Vector2(...p.pivot) },
        uAtlas: { value: new THREE.Vector4(...p.atlas) }, uDir: { value: new THREE.Vector2(cx / dl, cy / dl) },
        uAng: { value: 0 }, uScl: { value: 1 },
      };
      return { kind: p.kind, u: fu, mesh: new THREE.Mesh(finGeo, mk(FIN_VERT, fu, false)), smesh: new THREE.Mesh(finGeo, mk(FIN_VERT, fu, true)), side: Math.sign(cy) || 1, ph: Math.random() * 6 };
    });
    // la pettorale lontana sotto il corpo, le altre pinne sopra
    [...fins.filter((f) => f.kind === 'pecF').map((f) => f.mesh), body, ...fins.filter((f) => f.kind !== 'pecF').map((f) => f.mesh)].forEach((o) => group.add(o));
    [sbody, ...fins.map((f) => f.smesh)].forEach((o) => sgroup.add(o));
    [body, sbody, ...fins.flatMap((f) => [f.mesh, f.smesh])].forEach((o) => { o.frustumCulled = false; });
    scene.add(sgroup, group);
    return { k, shared, group, sgroup, fins, aspect: m.aspect, x: 0, y: 0, th: 0, v: 0, w: 0, turn: 0, h: 0.5, ht: 0.5, seed: Math.random() * 100, flee: 0, inAt: 0, live: false, lead: false, L: 1 };
  });

  const sizeFish = () => fish.forEach((f) => {
    f.L0 = unit() * f.k.len;
    f.speed = f.L0 * 0.15 * f.k.speed * (reducedMotion ? 0.35 : 1);
  });
  sizeFish();

  const enter = (f, i) => {
    const side = i % 4, mx = view.w / 2 + f.L0 * 0.8, my = view.h / 2 + f.L0 * 0.8, r = Math.random() * 0.8 - 0.4;
    if (side === 0) { f.x = -mx; f.y = r * view.h; } else if (side === 1) { f.x = mx; f.y = r * view.h; } else if (side === 2) { f.x = r * view.w; f.y = my; } else { f.x = r * view.w; f.y = -my; }
    f.th = Math.atan2(gsap.utils.random(-0.2, 0.2) * view.h - f.y, gsap.utils.random(-0.25, 0.25) * view.w - f.x);
    f.v = f.speed * 1.4;
    f.h = f.ht = 0.25 + Math.random() * 0.6;
  };

  /* ---- puntatore ---- */
  const ptr = { x: 0, y: 0, on: false };
  let held = null;
  const setPtr = (e) => { ptr.x = toWorldX(e.clientX); ptr.y = toWorldY(e.clientY); };
  const fishAt = (x, y) => {
    let best = null;
    for (const f of fish) {
      if (!f.live) continue;
      const dx = x - f.x, dy = y - f.y, c = Math.cos(-f.th), s = Math.sin(-f.th);
      const lx = (dx * c - dy * s) / (f.L * 0.46), ly = (dx * s + dy * c) / (f.L / f.aspect * 0.42);
      if (lx * lx + ly * ly < 1 && (!best || f.h > best.h)) best = f;
    }
    return best;
  };
  const scatter = (x, y, R) => {
    for (const f of fish) {
      if (!f.live || f.lead) continue;
      const d = Math.hypot(f.x - x, f.y - y);
      if (d < R) { f.flee = Math.max(f.flee, 1.2 * (1 - d / R) + 0.2); f.kick = Math.atan2(f.y - y, f.x - x); f.ht = Math.max(0.05, f.ht - 0.35); }
    }
  };
  // anello sull'acqua dove si tocca
  const ring = (x, y) => {
    if (reducedMotion) return;
    const el = document.createElement('i');
    el.className = 'ring';
    el.style.left = `${x}px`; el.style.top = `${y}px`;
    document.body.appendChild(el);
    gsap.fromTo(el, { scale: 0.4, opacity: 0.9 }, { scale: 7, opacity: 0, duration: 1.3, ease: 'power2.out', onComplete: () => el.remove() });
  };
  window.addEventListener('pointerdown', (e) => {
    if (e.target.closest('a, button, input')) return;
    setPtr(e); ptr.on = true;
    const f = e.pointerType === 'mouse' ? fishAt(ptr.x, ptr.y) : null; // al tocco si scorre: niente guida
    if (f) {
      held = f; f.lead = true; f.ht = 0.95;
      document.body.classList.add('is-leading');
    } else {
      ring(e.clientX, e.clientY);
      scatter(ptr.x, ptr.y, unit() * 1.1);
    }
  }, { passive: true });
  window.addEventListener('pointermove', (e) => {
    setPtr(e); ptr.on = true;
    if (!held && e.pointerType === 'mouse') document.body.classList.toggle('on-koi', !!fishAt(ptr.x, ptr.y));
  }, { passive: true });
  const release = (e) => {
    if (e && e.pointerType !== 'mouse') ptr.on = false;
    if (!held) return;
    held.lead = false; held.inAt = now - 3; held = null;
    document.body.classList.remove('is-leading');
  };
  window.addEventListener('pointerup', release);
  window.addEventListener('pointercancel', release);
  document.addEventListener('pointerout', (e) => { if (!e.relatedTarget) ptr.on = false; });
  window.addEventListener('resize', () => { measure(); sizeFish(); });

  // scorrendo, l'acqua va con la pagina: le koi restano un po' indietro (di più quelle vicine alla superficie)
  let lastScroll = window.scrollY, scrollV = 0;

  /* ---- nuoto ---- */
  const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  let now = 0;
  const swim = (f, i, t, dt) => {
    const lt = t + f.seed;
    let want = 0.34 * Math.sin(lt * 0.21) + 0.2 * Math.sin(lt * 0.57 + 1.7);
    const bx = view.w * 0.5 + f.L * 0.1, by = view.h * 0.5 + f.L * 0.1;
    if (Math.abs(f.x) > bx || Math.abs(f.y) > by || t - f.inAt < 4) {
      const tx = Math.sin(lt * 0.17) * view.w * 0.24, ty = Math.cos(lt * 0.13) * view.h * 0.22;
      want += wrapA(Math.atan2(ty - f.y, tx - f.x) - f.th) * 1.1;
    }
    for (let j = 0; j < fish.length; j++) {
      const o = fish[j];
      if (j === i || !o.live) continue;
      const dx = f.x - o.x, dy = f.y - o.y, d = Math.hypot(dx, dy), dh = Math.abs(f.h - o.h);
      const R = (f.L + o.L) * 0.9;
      if (d < R && dh < 0.4) want += wrapA(o.th - f.th) * 0.28 * (1 - d / R);
      const lim = (f.L + o.L) * 0.32;
      if (d < lim && d > 1e-4 && dh < 0.3) want += wrapA(Math.atan2(dy, dx) - f.th) * 0.7 * (1 - d / lim);
    }
    if (ptr.on && !held) {
      const dx = f.x - ptr.x, dy = f.y - ptr.y, d = Math.hypot(dx, dy), R = unit() * 0.55;
      if (d < R) { want += wrapA(Math.atan2(dy, dx) - f.th) * 2.0 * (1 - d / R); f.flee = Math.max(f.flee, 0.5 * (1 - d / R)); }
    }
    if (f.kick !== undefined && f.flee > 0.3) want += wrapA(f.kick - f.th) * 2.2 * Math.min(1, f.flee);
    want = THREE.MathUtils.clamp(want, -1.7, 1.7);
    f.w += (want - f.w) * Math.min(1, dt * 1.8);
    f.th += f.w * dt;
    f.flee = Math.max(0, f.flee - dt * 0.45);
    f.v += (f.speed * (1 + f.flee * 2.4) - f.v) * Math.min(1, dt * (f.flee > 0.3 ? 3 : 1.3));
    f.x += Math.cos(f.th) * f.v * dt;
    f.y += Math.sin(f.th) * f.v * dt;
    if (Math.random() < dt * 0.06) f.ht = 0.1 + Math.random() * 0.85;
  };
  const follow = (f, i, t, dt) => {
    const dx = ptr.x - f.x, dy = ptr.y - f.y, d = Math.hypot(dx, dy);
    let want = wrapA(Math.atan2(dy, dx) - f.th) * 1.3;
    const near = THREE.MathUtils.clamp(1 - d / (f.L * 0.5), 0, 1);
    want = want * (1 - near) + (f.w >= 0 ? 0.55 : -0.55) * near;
    want += 0.18 * Math.sin((t + f.seed) * 0.9);
    want = THREE.MathUtils.clamp(want, -1.1, 1.1);
    f.w += (want - f.w) * Math.min(1, dt * 1.4);
    f.th += f.w * dt;
    f.v += (f.speed * THREE.MathUtils.clamp(0.55 + d / (f.L * 1.6), 0.55, 1.6) - f.v) * Math.min(1, dt * 0.9);
    f.x += Math.cos(f.th) * f.v * dt;
    f.y += Math.sin(f.th) * f.v * dt;
  };
  // pinne: le pettorali remano adagio e si chiudono quando la koi spinge; in virata si apre quella interna
  const finsAnim = (f, t, push) => {
    const fold = THREE.MathUtils.clamp((push - 0.9) * 0.45, 0, 0.75);
    const row = (0.06 + 0.2 * THREE.MathUtils.clamp(1.25 - push, 0, 1)) * (reducedMotion ? 0.5 : 1);
    const turn = THREE.MathUtils.clamp(f.w, -1.5, 1.5);
    for (const p of f.fins) {
      const s = p.side;
      let ang = 0, scl = 1;
      if (p.kind === 'pecF' || p.kind === 'pecN') {
        const inner = (p.kind === 'pecF' ? 1 : -1) * turn;
        const fd = THREE.MathUtils.clamp(fold - inner * 0.28, -0.15, 0.85);
        const osc = Math.sin(t * (2.2 + push * 1.4) + p.ph + (p.kind === 'pecF' ? 0.9 : 0));
        ang = s * (fd * 0.85 + row * osc);
        scl = 1 - Math.max(0, fd) * 0.38 + row * 0.35 * osc;
      } else if (p.kind === 'dorsal') {
        ang = s * fold * 0.25;
        scl = 1 - fold * 0.25 + 0.05 * Math.sin(t * 2.4 + p.ph);
      } else {
        ang = s * (fold * 0.4 + 0.07 * Math.sin(t * 3.1 + p.ph));
        scl = 1 - fold * 0.2;
      }
      p.u.uAng.value = ang;
      p.u.uScl.value = scl;
    }
  };

  stage.onFrame((t, dt) => {
    now = t;
    const sy = window.scrollY, ds = sy - lastScroll;
    lastScroll = sy;
    scrollV += (ds - scrollV) * 0.3;
    for (let i = 0; i < fish.length; i++) {
      const f = fish[i];
      f.h += (f.ht - f.h) * Math.min(1, dt * 0.35);
      f.L = f.L0 * (0.74 + 0.36 * f.h);
      f.shared.uSize.value.set(f.L, f.L / f.aspect);
      f.shared.uDepth.value = 1 - f.h;
      f.shared.uTime.value = t;
      if (!f.live) continue;
      if (f.lead) follow(f, i, t, dt); else swim(f, i, t, dt);
      // la pagina sale: le koi salgono con lei solo in parte
      // (spinta limitata: uno scatto lungo della rotella non le butta fuori dallo schermo)
      if (!f.lead && !reducedMotion) f.y += THREE.MathUtils.clamp(pxToWorld(ds) * (0.25 + 0.45 * f.h), -0.05, 0.05);
      const push = f.v / f.speed + Math.min(1.2, Math.abs(scrollV) * 0.03);
      f.shared.uPhase.value += dt * (2.0 + push * 2.4) * (reducedMotion ? 0.4 : 1);
      f.shared.uAmp.value += ((0.045 + 0.03 * Math.min(push - 1, 2.2)) * (reducedMotion ? 0.5 : 1) - f.shared.uAmp.value) * Math.min(1, dt * 3);
      f.turn += (THREE.MathUtils.clamp(f.w * 0.15, -0.22, 0.22) - f.turn) * Math.min(1, dt * 4);
      f.shared.uTurn.value = f.turn;
      finsAnim(f, t, push);
      f.group.position.set(f.x, f.y, 0);
      f.group.rotation.z = f.th;
      const off = f.L0 * (0.035 + 0.17 * f.h);
      f.sgroup.position.set(f.x + LIGHT.x * off, f.y + LIGHT.y * off, 0);
      f.sgroup.rotation.z = f.th;
      f.shared.uSoft.value = 1.2 + 2.6 * f.h;
    }
    fish.slice().sort((a, b) => a.h - b.h).forEach((f, j) => {
      f.group.children.forEach((o, n) => { o.renderOrder = j + n * 0.01; });
      f.sgroup.children.forEach((o) => { o.renderOrder = -500 + j; });
    });
  });

  return {
    swimIn(delay = 0) {
      fish.forEach((f, i) => {
        enter(f, i);
        gsap.to(f.shared.uAlpha, { value: 1, duration: 0.8, delay: delay + i * 0.35 });
        gsap.delayedCall(delay + i * 0.35, () => { f.live = true; f.inAt = now; });
      });
    },
    _fish: fish,
    _scatter: scatter,
  };
}

/* ------------------------------------------------------------------ */
/* Avvio                                                               */
/* ------------------------------------------------------------------ */
// testi: entrano dal basso, riga per riga, quando la sezione arriva nello schermo
function reveals() {
  if (reducedMotion || !window.gsap) return;
  gsap.registerPlugin(ScrollTrigger);
  gsap.from('.sec--hero .display .line, .sec--hero .lead, .sec--hero .logo', { yPercent: 40, autoAlpha: 0, duration: 1.2, ease: 'expo.out', stagger: 0.08, delay: 0.15 });
  gsap.from('.vlist li', { xPercent: 30, autoAlpha: 0, duration: 1, ease: 'expo.out', stagger: 0.06, delay: 0.4 });
  gsap.utils.toArray('.sec:not(.sec--hero)').forEach((sec) => {
    const els = sec.querySelectorAll('.kicker, .display .line, .display:not(:has(.line)), .body, .var, .placeholder, .logo--small, .credit');
    gsap.from(els, { yPercent: 30, autoAlpha: 0, duration: 1.1, ease: 'expo.out', stagger: 0.07, scrollTrigger: { trigger: sec, start: 'top 75%' } });
    // i blocchi di colore entrano come pannelli: si aprono dal basso
    gsap.from(sec.querySelectorAll('.blk'), { clipPath: 'inset(100% 0 0 0)', duration: 1.1, ease: 'power3.inOut', stagger: 0.12, scrollTrigger: { trigger: sec, start: 'top 85%' } });
  });
}

async function start() {
  reveals();
  if (reducedMotion) { html.classList.add('koi-still'); return; }
  let scene = null;
  if (webglAvailable()) {
    try { scene = await build(); } catch (e) { console.warn(e); scene = null; }
  }
  if (!scene) { noWebGLFallback(); return; }
  html.classList.add('is-on');
  scene.swimIn(0.3);
  if (DEBUG) window.__exp = scene;
}

start();
