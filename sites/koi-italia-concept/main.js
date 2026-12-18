// Koi Italia — concept. Tre blocchi a tutto schermo di colore pieno (rosso, nero, crema); sopra tutta la pagina nuotano
// koi fotorealistiche a strati (le stesse dell'esperimento 12 del Lab di Two Buttons): corpo piegato a onda,
// pinne ritagliate a parte che remano attorno al loro perno, quote diverse con ombre più o meno staccate.
// Le koi vivono in un canvas fisso sopra i blocchi che non intercetta clic né selezione: quando si scorre
// restano un po' indietro, come se l'acqua scorresse con la pagina, poi tornano a nuotare nello schermo.
// Clic o tocco su un punto qualsiasi: un anello sull'acqua e le koi vicine scappano verso il fondo.
// Col mouse, tenendo premuta una koi, questa sale e segue piano il puntatore.
import {
  THREE, gsap, ScrollTrigger, createStage, webglAvailable, noWebGLFallback, loadTexture, isMobile, reducedMotion,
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
  { name: 'showa', len: 0.78, speed: 1.1 },
  { name: 'ogon', len: 0.72, speed: 1.15 },
];
// koi caricate (il contatore va da 1 a questo numero) e koi in acqua all'inizio
const ACTIVE = isMobile ? 6 : KOI.length;
const START = isMobile ? 4 : 7;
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
      gl_FragColor = vec4(0.02, 0.012, 0.012, a * (0.42 - 0.1 * (1.0 - uDepth)) * uAlpha * (1.0 - 0.35 * uFin));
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
    col += k * vec3(0.05, 0.045, 0.04) * (1.0 - 0.6 * uDepth);
    // più in basso, un filo più scura (fuori dallo stagno non c'è un'acqua colorata da cui farsi velare)
    col *= 1.0 - 0.08 * uDepth;
    gl_FragColor = vec4(col, a * uAlpha);
    // le texture sRGB arrivano allo shader in spazio lineare: vanno riconvertite per lo schermo,
    // altrimenti i bianchi diventano grigi e i colori si spengono
    #include <colorspace_fragment>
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
    if (e.target.closest('a, button, input, .card, .sheet')) return;
    setPtr(e); ptr.on = true;
    const f = e.pointerType === 'mouse' ? fishAt(ptr.x, ptr.y) : null; // al tocco si scorre: niente guida
    if (f) {
      held = f; f.lead = true; f.ht = 0.95;
      document.body.classList.add('is-leading');
    } else if (e.target.closest('.tiles')) {
      feed(e.clientX, e.clientY);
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

  /* ---- zone e mangime ---- */
  const zone = { repel: null, attract: null };
  const foods = [];
  const nearestFood = (f) => {
    let best = null, bd = Infinity;
    for (const p of foods) { const d = Math.hypot(p.x - f.x, p.y - f.y); if (d < bd && d < unit() * 2.4) { bd = d; best = p; } }
    return best;
  };
  const eat = (p) => {
    const i = foods.indexOf(p);
    if (i < 0) return;
    foods.splice(i, 1);
    gsap.to(p.el, { scale: 0, opacity: 0, duration: 0.25, onComplete: () => p.el.remove() });
    ring(p.cx, p.cy);
  };
  // briciole di mangime che cadono sull'acqua dove si tocca: le koi più vicine salgono a prenderle
  const feed = (cx, cy) => {
    for (let k = 0; k < 5; k++) {
      const px = cx + gsap.utils.random(-34, 34), py = cy + gsap.utils.random(-26, 26);
      const el = document.createElement('i');
      el.className = 'food';
      el.style.left = `${px}px`; el.style.top = `${py}px`;
      document.body.appendChild(el);
      gsap.from(el, { scale: 2.4, opacity: 0, duration: 0.4, delay: k * 0.05, ease: 'back.out(3)' });
      const p = { x: toWorldX(px), y: toWorldY(py), cx: px, cy: py, el };
      foods.push(p);
      gsap.delayedCall(9, () => eat(p));
    }
    fish.forEach((f) => { if (f.live) f.ht = Math.min(0.95, f.ht + 0.3); });
  };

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
    // la scheda aperta le tiene lontane; pannello sotto il mouse e mangime le attirano
    if (zone.repel) {
      const dx = f.x - zone.repel.x, dy = f.y - zone.repel.y, d = Math.hypot(dx, dy), R = zone.repel.r;
      if (d < R) { want += wrapA(Math.atan2(dy, dx) - f.th) * 2.4 * (1 - d / R); f.flee = Math.max(f.flee, 0.4 * (1 - d / R)); }
    }
    const food = nearestFood(f);
    const goal = food || zone.attract;
    if (goal && !zone.repel && (food || Math.hypot(goal.x - f.x, goal.y - f.y) > f.L * 1.2)) {
      const d = Math.hypot(goal.x - f.x, goal.y - f.y);
      want += wrapA(Math.atan2(goal.y - f.y, goal.x - f.x) - f.th) * (food ? 1.6 : 0.7) * Math.min(1, d / (f.L * 0.6));
      if (food && d < f.L * 0.32) eat(food);
    }
    if (f.kick !== undefined && f.flee > 0.3) want += wrapA(f.kick - f.th) * 2.2 * Math.min(1, f.flee);
    // una koi vera non gira su se stessa: la virata più stretta ha un raggio di circa due terzi del corpo,
    // quindi la velocità di rotazione è limitata dalla velocità di avanzamento
    const wMax = Math.max(0.12, 1.6 * f.v / f.L);
    want = THREE.MathUtils.clamp(want, -wMax, wMax);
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
    const wMax = Math.max(0.12, 1.6 * f.v / f.L);
    want = THREE.MathUtils.clamp(want, -wMax, wMax);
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

  // le koi accese adesso: quelle oltre il numero scelto escono di scena sfumando
  let count = 0;
  const setCount = (n) => {
    n = THREE.MathUtils.clamp(n, 1, fish.length);
    fish.forEach((f, i) => {
      if (i < n && !f.on) {
        f.on = true; enter(f, i); f.live = true; f.inAt = now;
        gsap.to(f.shared.uAlpha, { value: 1, duration: 0.8, overwrite: true });
      } else if (i >= n && f.on) {
        f.on = false;
        gsap.to(f.shared.uAlpha, { value: 0, duration: 0.6, overwrite: true, onComplete: () => { if (!f.on) f.live = false; } });
      }
    });
    count = n;
    return n;
  };

  return {
    // apertura: le koi escono di scatto dal centro della scritta, a raggiera, poi rallentano e tornano a nuotare
    burst(n, cx = 0, cy = 0) {
      fish.forEach((f, i) => {
        if (i >= n) return;
        const a = (i / n) * Math.PI * 2 + gsap.utils.random(-0.3, 0.3);
        f.x = toWorldX(cx) + Math.cos(a) * f.L0 * 0.15; f.y = toWorldY(cy) + Math.sin(a) * f.L0 * 0.15;
        f.th = a; f.w = 0; f.v = f.speed * 5.5;
        f.flee = 1.6; f.kick = a;
        f.h = f.ht = 0.35 + Math.random() * 0.6;
        f.on = true; f.live = true; f.inAt = now - 10;
        gsap.to(f.shared.uAlpha, { value: 1, duration: 0.35, delay: i * 0.04 });
      });
      count = n;
    },
    setCount,
    // la scheda aperta: le koi si aprono a raggiera e le restano attorno
    open(cx, cy, rpx) {
      const x = toWorldX(cx), y = toWorldY(cy), r = pxToWorld(rpx);
      scatter(x, y, r * 2.2);
    },
    close() { zone.repel = null; },
    attract(cx, cy) { zone.attract = cx == null ? null : { x: toWorldX(cx), y: toWorldY(cy) }; },
    get count() { return count; },
    max: fish.length,
    _fish: fish,
    _scatter: scatter,
  };
}

/* ------------------------------------------------------------------ */
/* Avvio                                                               */
/* ------------------------------------------------------------------ */
// testi: entrano dal basso, riga per riga, quando la sezione arriva nello schermo
// contatore « − 7 KOI + »: aggiunge o toglie koi dall'acqua
function counter(scene) {
  const box = document.querySelector('.count');
  if (!box) return;
  const out = box.querySelector('.count__n');
  const show = (n) => { out.textContent = n; box.querySelector('[data-d="-1"]').disabled = n <= 1; box.querySelector('[data-d="1"]').disabled = n >= scene.max; };
  show(START);
  box.hidden = false;
  box.addEventListener('click', (e) => {
    const b = e.target.closest('[data-d]');
    if (!b) return;
    const n = scene.setCount(scene.count + Number(b.dataset.d));
    show(n);
    gsap.fromTo(out, { yPercent: b.dataset.d > 0 ? 60 : -60, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.35, ease: 'power3.out' });
  });
}

// schede delle varietà: solo informazioni note e verificabili sulle varietà, nessun dato del negozio
const VARIETA = {
  kohaku: { lead: 'La varietà da cui tutto comincia: bianco puro e rosso deciso.', facts: [['Fondo', 'Bianco'], ['Disegno', 'Macchie rosse sul dorso'], ['Gruppo', 'Gosanke, con Sanke e Showa']], sw: ['#f4f1ea', '#d4261c'] },
  showa: { lead: 'Il nero avvolge il corpo e incornicia rosso e bianco.', facts: [['Fondo', 'Nero'], ['Disegno', 'Rosso e bianco sul nero'], ['Gruppo', 'Gosanke'], ['Nome', 'Dall\u2019era Showa']], sw: ['#151515', '#d4261c', '#f4f1ea'] },
  tancho: { lead: 'Un solo cerchio rosso sulla testa, nient\u2019altro.', facts: [['Fondo', 'Bianco'], ['Disegno', 'Una macchia rossa tonda sulla testa'], ['Nome', 'Dalla gru giapponese tanch\u014D']], sw: ['#f4f1ea', '#d4261c'] },
  ogon: { lead: 'Un solo colore, con la pelle che riflette la luce come metallo.', facts: [['Fondo', 'Metallico, tinta unita'], ['Esempio', 'Yamabuki Ogon, giallo oro'], ['Nome', 'Ogon significa \u00aboro\u00bb']], sw: ['#e3a72a', '#f6d77a'] },
  karasu: { lead: 'Interamente nera, dalla testa alla coda.', facts: [['Fondo', 'Nero'], ['Disegno', 'Nessuno: tinta unita'], ['Nome', 'Karasu significa \u00abcorvo\u00bb']], sw: ['#151515', '#3a3a3a'] },
};

// scheda della carpa: la carta del mazzo si allarga con continuità fino a quasi tutto lo schermo, poi le
// informazioni si compongono una dopo l'altra; alla chiusura il pannello torna esattamente nella carta di partenza.
function sheet(scene) {
  const box = document.querySelector('.sheet');
  if (!box) return;
  const panel = box.querySelector('.sheet__panel'), veil = box.querySelector('.sheet__veil');
  const koi = box.querySelector('.sheet__koi'), name = box.querySelector('.sheet__name');
  const facts = box.querySelector('.sheet__facts'), sw = box.querySelector('.sheet__sw');
  const pic = box.querySelector('.sheet__src'), cv = box.querySelector('.sheet__swim'), cx = cv.getContext('2d');
  let src = null, tl = null, float = null, busy = false, swimT = 0;
  // nuoto: la foto è tagliata in strisce verticali; ogni striscia scende o sale su un'onda che corre dalla testa
  // (a destra) alla coda e si allarga verso la coda. Poco movimento, ma continuo, come una carpa che sta ferma in acqua.
  const swim = (time, dt) => {
    if (box.hidden || !pic.complete || !pic.naturalWidth) return;
    const r = cv.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
    const W = Math.round(r.width * dpr), H = Math.round(r.height * dpr);
    if (!W || !H) return;
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    swimT += reducedMotion ? 0 : (dt || 16) / 1000;
    cx.clearRect(0, 0, W, H);
    const iw = pic.naturalWidth, ih = pic.naturalHeight;
    const dw = W / 1.08, dh = dw * ih / iw, x0 = (W - dw) / 2, y0 = (H - dh) / 2;
    const N = 96, sw = iw / N, dsw = dw / N;
    const amp = dh * 0.075, w = swimT * 4.2;
    for (let i = 0; i < N; i++) {
      const tail = 1 - (i + 0.5) / N;                          // 0 alla testa, 1 alla coda
      const off = amp * Math.pow(tail, 1.7) * Math.sin(w - tail * 4.6) + amp * 0.12 * Math.sin(w * 0.5);
      cx.drawImage(pic, i * sw, 0, sw + 1, ih, x0 + i * dsw, y0 + off, dsw + 1, dh);
    }
  };
  gsap.ticker.add(swim);
  const tilt = (e) => {
    gsap.to(koi, { rotateY: (e.clientX / innerWidth - 0.5) * 30, rotateX: -(e.clientY / innerHeight - 0.5) * 22, duration: 0.9, ease: 'power3.out', overwrite: 'auto' });
  };
  // trasformazione che porta il pannello (alle sue misure finali) sopra la carta
  const toCard = () => {
    const c = src.getBoundingClientRect(), pr = panel.getBoundingClientRect();
    const cs = gsap.getProperty(panel, 'x'), cy = gsap.getProperty(panel, 'y');
    const bx = pr.left - cs, by = pr.top - cy;
    const w = panel.offsetWidth, h = panel.offsetHeight;
    return { x: c.left - bx, y: c.top - by, scaleX: c.width / w, scaleY: c.height / h };
  };
  const fill = () => {
    const k = src.dataset.k, d = VARIETA[k];
    panel.className = `sheet__panel ${src.classList.contains('card--r') ? 'is-r' : 'is-c'}`;
    box.querySelector('.sheet__n').textContent = src.querySelector('.card__n').textContent;
    pic.src = src.querySelector('.card__koi').src;
    name.innerHTML = [...src.querySelector('.card__name').textContent].map((ch) => `<span class="c">${ch}</span>`).join('');
    name.setAttribute('aria-label', src.querySelector('.card__name').textContent);
    box.querySelector('.sheet__lead').textContent = d.lead;
    facts.innerHTML = d.facts.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
    sw.innerHTML = d.sw.map((c) => `<i style="background:${c}"></i>`).join('');
  };
  const open = (card) => {
    if (busy || !box.hidden) return;
    busy = true; src = card;
    fill();
    box.hidden = false;
    gsap.set(panel, { x: 0, y: 0, scaleX: 1, scaleY: 1, borderRadius: 28 });
    const from = toCard();
    scene?.open(innerWidth / 2, innerHeight / 2, Math.min(innerWidth, innerHeight) * 0.45);
    const kids = box.querySelectorAll('.sheet__stage, .sheet__info, .sheet__x');
    tl = gsap.timeline({ defaults: { ease: 'expo.out' }, onComplete: () => { busy = false; } });
    tl.set(src, { autoAlpha: 0 })
      .set(kids, { autoAlpha: 0 })
      .fromTo(veil, { opacity: 0 }, { opacity: 1, duration: 0.6, ease: 'power2.out' }, 0)
      .fromTo(panel, { ...from, borderRadius: 16 / from.scaleX }, { x: 0, y: 0, scaleX: 1, scaleY: 1, borderRadius: 28, duration: 1.05, ease: 'expo.inOut' }, 0)
      .set(kids, { autoAlpha: 1 }, 0.75)
      .from(koi, { xPercent: -60, rotate: -28, scale: 0.6, opacity: 0, duration: 1.4 }, 0.75)
      .from('.sheet__ring', { scale: 0.2, opacity: 0, duration: 1.4 }, 0.8)
      .from('.sheet__n', { y: 14, opacity: 0, duration: 0.8 }, 0.9)
      .from(name.querySelectorAll('.c'), { yPercent: 110, rotate: 8, duration: 1, stagger: 0.04 }, 0.9)
      .from('.sheet__lead', { y: 20, opacity: 0, duration: 1 }, 1.15)
      .fromTo(facts.querySelectorAll('div'), { '--line': 0 }, { '--line': 1, duration: 0.9, stagger: 0.1, ease: 'power3.inOut' }, 1.2)
      .from(facts.querySelectorAll('dt, dd'), { yPercent: 100, opacity: 0, duration: 0.8, stagger: 0.05 }, 1.3)
      .from(sw.children, { scale: 0, duration: 0.6, stagger: 0.08, ease: 'back.out(3)' }, 1.5)
      .from('.sheet__x', { opacity: 0, y: -10, duration: 0.6 }, 1.2);
    if (reducedMotion) tl.progress(1);
    else {
      float = gsap.timeline({ repeat: -1, yoyo: true, delay: 1.6, defaults: { ease: 'sine.inOut' } })
        .to(koi, { y: -18, duration: 2.6 }, 0).to('.sheet__shadow', { scaleX: 0.82, opacity: 0.6, duration: 2.6 }, 0);
      window.addEventListener('pointermove', tilt);
    }
    box.querySelector('.sheet__x').focus({ preventScroll: true });
  };
  const close = () => {
    if (box.hidden || busy) return;
    busy = true;
    window.removeEventListener('pointermove', tilt);
    if (float) { float.kill(); float = null; }
    tl.kill();
    const kids = box.querySelectorAll('.sheet__stage, .sheet__info, .sheet__x');
    const to = toCard();
    gsap.timeline({
      onComplete: () => {
        box.hidden = true; busy = false;
        gsap.set(src, { autoAlpha: 1 });
        gsap.set([kids, koi, '.sheet__shadow'], { clearProps: 'all' });
        scene?.close();
        src.focus({ preventScroll: true, focusVisible: false });
      },
    })
      .to(kids, { autoAlpha: 0, duration: 0.3, ease: 'power2.in' }, 0)
      .to(panel, { ...to, borderRadius: 16 / to.scaleX, duration: reducedMotion ? 0.01 : 0.85, ease: 'expo.inOut' }, 0.15)
      .to(veil, { opacity: 0, duration: 0.6 }, 0.3);
  };
  document.querySelectorAll('.card').forEach((c) => {
    c.addEventListener('click', () => open(c));
    c.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(c); } });
  });
  veil.addEventListener('click', close);
  box.querySelector('.sheet__x').addEventListener('click', close);
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
}

function reveals() {
  gsap.registerPlugin(ScrollTrigger);
  document.querySelectorAll('.hw').forEach((w) => { w.innerHTML = [...w.textContent].map((c) => `<span class="c">${c}</span>`).join(''); });
  tiles();
  if (reducedMotion) return;

  // 1 · la parola sale lettera per lettera, poi si apre un poco mentre la pagina scorre via
  gsap.from('.hw .c', { yPercent: 105, rotate: 6, duration: 1.3, ease: 'expo.out', stagger: 0.05, delay: 0.1 });
  gsap.from('.top, .tag, .down', { autoAlpha: 0, duration: 1, delay: 0.7, stagger: 0.08 });
  gsap.to('.hw', { letterSpacing: '0.02em', yPercent: 18, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });

  // 2 · il mazzo: le schede partono impilate e storte, scorrendo si distribuiscono (a ventaglio su schermo largo,
  //     una dopo l'altra su telefono, dove le precedenti volano via)
  const cards = gsap.utils.toArray('.card');
  const n = cards.length;
  cards.forEach((c, i) => gsap.set(c, { xPercent: -50, yPercent: -50, x: 0, y: (n - i) * -3, rotate: gsap.utils.random(-9, 9), zIndex: n - i }));
  const tl = gsap.timeline({ scrollTrigger: { trigger: '.shop', start: 'top top', end: 'bottom bottom', scrub: 0.8 } });
  const mm = gsap.matchMedia();
  mm.add('(min-width: 761px)', () => {
    const gap = () => Math.min(innerWidth * 0.175, 300);
    cards.forEach((c, i) => {
      const k = i - (n - 1) / 2;
      tl.to(c, { x: () => k * gap(), y: () => Math.abs(k) * 26, rotate: k * 5, rotateY: 0, duration: 1, ease: 'power3.inOut' }, i * 0.18);
    });
  });
  mm.add('(max-width: 760px)', () => {
    cards.slice(0, -1).forEach((c, i) => {
      const dir = i % 2 ? 1 : -1;
      tl.to(c, { x: () => dir * innerWidth * 0.95, y: -60, rotate: dir * 24, duration: 1, ease: 'power2.in' }, i * 0.9);
    });
    tl.to({}, { duration: 0.4 });
  });

  // inclinazione 3D della scheda sotto il mouse
  if (matchMedia('(hover: hover)').matches) cards.forEach((c) => {
    const rx = gsap.quickTo(c, 'rotateX', { duration: 0.5, ease: 'power3' }), ry = gsap.quickTo(c, 'rotateY', { duration: 0.5, ease: 'power3' });
    c.addEventListener('pointermove', (e) => {
      const r = c.getBoundingClientRect();
      ry(((e.clientX - r.left) / r.width - 0.5) * 22); rx(-((e.clientY - r.top) / r.height - 0.5) * 22);
    });
    c.addEventListener('pointerleave', () => { rx(0); ry(0); });
  });
  gsap.from('.shop__title', { y: 40, autoAlpha: 0, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: '.shop', start: 'top 70%' } });

  // finale · l'ensō si traccia mentre si arriva in fondo, poi il logo sale dall'acqua
  gsap.to('.enso__p', { strokeDashoffset: 0, ease: 'none', scrollTrigger: { trigger: '.fin', start: 'top 85%', end: 'top 5%', scrub: 0.6 } });
  gsap.from('.fin__logo', { y: 60, scale: 0.85, autoAlpha: 0, filter: 'blur(10px)', duration: 1.6, ease: 'expo.out', scrollTrigger: { trigger: '.fin', start: 'top 25%' } });
  gsap.from('.fin__up', { y: 20, autoAlpha: 0, duration: 1, delay: 0.4, scrollTrigger: { trigger: '.fin', start: 'top 25%' } });

  // 3 · i pannelli salgono uno dopo l'altro, le parole li seguono
  gsap.from('.tile', { yPercent: 100, duration: 1.2, ease: 'expo.out', stagger: 0.12, scrollTrigger: { trigger: '.tiles', start: 'top 75%' } });
  gsap.from('.tile__w', { yPercent: 60, autoAlpha: 0, duration: 1.2, ease: 'expo.out', stagger: 0.12, delay: 0.25, scrollTrigger: { trigger: '.tiles', start: 'top 75%' } });
}

// al tocco i pannelli si aprono uno alla volta (col mouse basta passarci sopra)
function tiles() {
  const all = [...document.querySelectorAll('.tile')];
  all.forEach((t) => t.addEventListener('click', () => all.forEach((o) => o.classList.toggle('is-open', o === t && !o.classList.contains('is-open')))));
}

async function start() {
  reveals();
  if (reducedMotion) { html.classList.add('koi-still'); sheet(null); return; }
  let scene = null;
  if (webglAvailable()) {
    try { scene = await build(); } catch (e) { console.warn(e); scene = null; }
  }
  if (!scene) { noWebGLFallback(); sheet(null); return; }
  html.classList.add('is-on');
  // scoppio dal centro della parola gigante
  const word = document.querySelector('.hero__word');
  const r = word ? word.getBoundingClientRect() : { left: innerWidth / 2, top: innerHeight / 2, width: 0, height: 0 };
  gsap.delayedCall(0.55, () => scene.burst(START, r.left + r.width / 2, r.top + r.height / 2));
  counter(scene);
  sheet(scene);
  // pannelli dei contatti: le koi si raccolgono sotto quello su cui sta il mouse
  document.querySelectorAll('.tile').forEach((t) => {
    t.addEventListener('pointerenter', () => { const r = t.getBoundingClientRect(); scene.attract(r.left + r.width / 2, Math.max(0, r.top) + Math.min(r.height, innerHeight) / 2); });
    t.addEventListener('pointerleave', () => scene.attract(null));
  });
  if (DEBUG) window.__exp = scene;
}

start();
