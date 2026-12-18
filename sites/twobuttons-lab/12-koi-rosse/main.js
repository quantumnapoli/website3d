// Two Buttons Lab, 12 Koi rosse: koi fotorealistiche che nuotano in uno stagno dal fondo rosso pieno, sopra il testo.
// Ogni koi è UNA immagine (Nano Banana 3, PNG trasparente, vista di tre quarti dall'alto) scomposta in strati:
// il corpo (con coda) piegato a onda lungo la spina, più le pinne ritagliate a parte (pettorali, dorsale, ventrali,
// anale), ognuna col suo perno all'attacco: le pettorali remano, si chiudono quando la koi accelera e si aprono
// dal lato interno della virata. La pettorale lontana sta sotto il corpo, quella vicina sopra.
// Profondità: ogni koi nuota a un'altezza che cambia piano piano. In basso è più piccola, velata dal rosso
// dell'acqua e con l'ombra stretta; vicino alla superficie è più grande, nitida, con l'ombra larga e sfocata.
// Le koi si sfiorano solo se sono alla stessa quota, e tendono a nuotare in piccoli branchi.
// Il testo è disegnato sul fondo: la luce dell'acqua (caustiche) lo attraversa e lo fa tremare appena.
import {
  THREE, gsap, createStage, webglAvailable, noWebGLFallback, loadTexture, isMobile, reducedMotion,
} from '../_shared/engine/core.js';
import { initLab } from '../lab/lab.js';

const DEBUG = new URLSearchParams(location.search).has('debug'); // letto prima che il Lab riscriva l'indirizzo
const lab = initLab({
  id: '12', dark: true, font: 'shoulders',
  hint: 'Tieni premuta una koi: ti segue. Tocca l’acqua: le koi scappano e poi tornano.',
});
const html = document.documentElement;

// varietà, lunghezza relativa, velocità relativa
const KOI = [
  { name: 'kohaku', len: 1.3, speed: 0.85 },
  { name: 'ogon', len: 1.08, speed: 0.95 },
  { name: 'showa', len: 1.0, speed: 1.0 },
  { name: 'tancho', len: 0.94, speed: 1.05 },
  { name: 'karasu', len: 1.05, speed: 0.9 },
  { name: 'kohaku', len: 0.72, speed: 1.15 },
  { name: 'showa', len: 0.66, speed: 1.2 },
  { name: 'ogon', len: 0.62, speed: 1.2 },
];
const ACTIVE = isMobile ? 5 : KOI.length;
const MAX_RIPPLES = 10;
const LIGHT = new THREE.Vector2(0.55, -0.83); // la luce viene dall'alto a sinistra: le ombre cadono in basso a destra

/* ------------------------------------------------------------------ */
/* Shader                                                              */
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

const FLOOR_VERT = /* glsl */`
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy * 2.0, 0.0, 1.0); }
`;
const FLOOR_FRAG = /* glsl */`
  uniform sampler2D uText;
  uniform vec4 uRect;      // rettangolo del testo, in uv dello schermo (x, y in basso a sinistra, w, h)
  uniform float uTextA;
  uniform vec2 uRes;       // px CSS
  uniform float uTime;
  uniform vec4 uRip[${MAX_RIPPLES}];
  varying vec2 vUv;
  ${CAUSTIC}
  void main() {
    vec2 px = vUv * uRes;
    // onde dei tocchi: anelli che si allargano e spostano appena il fondo
    vec2 disp = vec2(0.0);
    float glint = 0.0;
    for (int k = 0; k < ${MAX_RIPPLES}; k++) {
      vec4 r = uRip[k];
      float age = uTime - r.z;
      if (age < 0.0 || age > 3.2) continue;
      vec2 d = px - r.xy;
      float dist = length(d) + 1e-3;
      float front = age * 190.0;
      float band = 16.0 + age * 34.0;
      float w = exp(-pow((dist - front) / band, 2.0)) * exp(-age * 1.3) * r.w;
      float wave = sin((dist - front) * 0.11);
      disp += d / dist * w * wave * 7.0;
      glint += w * wave;
    }
    float asp = uRes.x / uRes.y;
    vec2 p = vec2(vUv.x * asp, vUv.y);
    // il fondo trema appena sotto l'acqua
    float t = uTime;
    vec2 wob = vec2(sin(p.y * 9.0 + t * 0.9) + sin(p.x * 5.0 - t * 0.7), cos(p.x * 8.0 - t * 0.8) + cos(p.y * 6.0 + t * 0.6)) * 0.0011;
    vec2 uv = vUv + wob + disp / uRes;
    // rosso pieno, un filo più chiaro al centro
    float vig = smoothstep(1.25, 0.15, length((vUv - 0.5) * vec2(asp, 1.0) * 1.05));
    vec3 col = mix(vec3(0.30, 0.012, 0.03), vec3(0.56, 0.035, 0.06), vig);
    // il testo sul fondo
    vec2 tuv = (uv - uRect.xy) / uRect.zw;
    float ta = 0.0;
    if (tuv.x > 0.0 && tuv.x < 1.0 && tuv.y > 0.0 && tuv.y < 1.0) ta = texture2D(uText, tuv).a * uTextA;
    vec3 ink = vec3(0.93, 0.85, 0.78);
    col = mix(col, ink * mix(vec3(1.0), vec3(1.0, 0.72, 0.7), 0.35), ta);
    // caustiche, più leggere fuori dal testo
    float c = caustic(p * 6.2831 * 1.6 - 250.0, t * 0.42 + 23.0);
    col += c * mix(vec3(0.42, 0.11, 0.08), vec3(0.3, 0.2, 0.15), ta) * (0.6 + 0.4 * vig);
    col += glint * vec3(0.12, 0.05, 0.04);
    gl_FragColor = vec4(col, 1.0);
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
      gl_FragColor = vec4(0.09, 0.0, 0.012, a * (0.52 - 0.12 * (1.0 - uDepth)) * uAlpha * (1.0 - 0.35 * uFin));
      return;
    }
    vec4 c = texture2D(uMap, vUv);
    vec3 col = c.rgb;
    float a = c.a;
    if (uFin > 0.5) {
      // pinne sottili: lasciano passare un po' di rosso dell'acqua
      a *= 0.86;
      col = mix(col, col * vec3(1.0, 0.62, 0.6) + vec3(0.06, 0.0, 0.0), 0.3);
    }
    // la luce dell'acqua corre anche sul dorso
    float k = caustic(vW * 1.4 - 250.0, uTime * 0.42 + 23.0);
    col += k * vec3(0.3, 0.22, 0.18) * (1.0 - 0.6 * uDepth);
    // l'acqua rossa vela le koi che nuotano in basso
    vec3 water = vec3(0.5, 0.04, 0.06);
    col = mix(col, water, uDepth * 0.42) * (1.0 - 0.18 * uDepth);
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
  const { renderer, scene, camera } = stage;

  const view = { w: 1, h: 1 };
  const measure = () => {
    view.h = 2 * 10 * Math.tan(THREE.MathUtils.degToRad(35 / 2));
    view.w = view.h * (window.innerWidth / window.innerHeight);
  };
  measure();
  const unit = () => (view.w > view.h ? Math.min(view.w * 0.3, view.h * 0.58) : Math.min(view.w * 0.62, view.h * 0.3));
  const toWorldX = (px) => (px / window.innerWidth - 0.5) * view.w;
  const toWorldY = (py) => -(py / window.innerHeight - 0.5) * view.h;

  /* ---- fondo e testo ---- */
  const rip = Array.from({ length: MAX_RIPPLES }, () => new THREE.Vector4(0, 0, -99, 0));
  const floorU = {
    uText: { value: null }, uRect: { value: new THREE.Vector4(0, 0, 1, 1) }, uTextA: { value: 0 },
    uRes: { value: new THREE.Vector2(window.innerWidth, window.innerHeight) }, uTime: { value: 0 }, uRip: { value: rip },
  };
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
    uniforms: floorU, vertexShader: FLOOR_VERT, fragmentShader: FLOOR_FRAG, depthTest: false, depthWrite: false,
  }));
  floor.frustumCulled = false;
  floor.renderOrder = -1000;
  scene.add(floor);

  let ripI = 0;
  const ripple = (px, py, force = 1, age = 0) => {
    rip[ripI].set(px, window.innerHeight - py, floorU.uTime.value - age, force * (reducedMotion ? 0.5 : 1));
    ripI = (ripI + 1) % MAX_RIPPLES;
  };

  const setText = async (reveal) => {
    await lab.ready();
    const res = lab.textCanvas({
      color: '#ffffff',
      maxW: window.innerWidth * (window.innerWidth < 760 ? 0.9 : 0.84),
      maxH: window.innerHeight * (window.innerWidth < 760 ? 0.5 : 0.62),
      scale: Math.min(2.5, (window.devicePixelRatio || 1) * 1.25),
    });
    const tex = new THREE.CanvasTexture(res.canvas);
    tex.anisotropy = 4;
    const old = floorU.uText.value;
    const r = res.rect, W = window.innerWidth, H = window.innerHeight;
    const apply = () => {
      if (old) old.dispose();
      floorU.uText.value = tex;
      floorU.uRect.value.set(r.left / W, 1 - (r.top + r.height) / H, r.width / W, r.height / H);
    };
    if (!reveal || reducedMotion) { apply(); floorU.uTextA.value = 1; return; }
    // il testo vecchio si scioglie nell'acqua, quello nuovo affiora con un'onda
    gsap.to(floorU.uTextA, {
      value: 0, duration: old ? 0.45 : 0.01, ease: 'power2.in', onComplete: () => {
        apply();
        ripple(r.left + r.width / 2, r.top + r.height / 2, 1.3);
        gsap.to(floorU.uTextA, { value: 1, duration: 1.4, ease: 'power2.out' });
      },
    });
  };

  /* ---- koi a strati ---- */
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

  const fish = KOI.slice(0, ACTIVE).map((k, idx) => {
    const m = meta[k.name], tx = texs[k.name];
    // uniformi comuni a corpo e pinne della stessa koi
    const shared = {
      uSize: { value: new THREE.Vector2(1, 1 / m.aspect) }, uPhase: { value: Math.random() * 6 }, uAmp: { value: 0.05 },
      uTurn: { value: 0 }, uTime: { value: 0 }, uAlpha: { value: 0 }, uDepth: { value: 0.5 }, uSoft: { value: 3 }, uShadow: { value: 0 },
    };
    const group = new THREE.Group();
    const sgroup = new THREE.Group();
    const bu = { ...shared, uMap: { value: tx.body }, uFin: { value: 0 } };
    const body = new THREE.Mesh(bodyGeo, mk(BODY_VERT, bu, false));
    const sbody = new THREE.Mesh(bodyGeo, mk(BODY_VERT, bu, true));
    const fins = m.parts.map((p) => {
      // direzione a riposo della pinna nel riferimento della koi (+x testa, +y lato in alto nell'immagine)
      const cx = ((p.rect[0] + p.rect[2]) / 2 - p.pivot[0]) * m.aspect, cy = -((p.rect[1] + p.rect[3]) / 2 - p.pivot[1]);
      const dl = Math.hypot(cx, cy) || 1;
      const fu = {
        ...shared, uMap: { value: tx.fins }, uFin: { value: 1 },
        uRect: { value: new THREE.Vector4(...p.rect) }, uPivot: { value: new THREE.Vector2(...p.pivot) },
        uAtlas: { value: new THREE.Vector4(...p.atlas) }, uDir: { value: new THREE.Vector2(cx / dl, cy / dl) },
        uAng: { value: 0 }, uScl: { value: 1 },
      };
      const mesh = new THREE.Mesh(finGeo, mk(FIN_VERT, fu, false));
      const smesh = new THREE.Mesh(finGeo, mk(FIN_VERT, fu, true));
      return { kind: p.kind, u: fu, mesh, smesh, side: Math.sign(cy) || 1, ph: Math.random() * 6 };
    });
    // ordine: pettorale lontana sotto il corpo, tutte le altre sopra
    const back = fins.filter((f) => f.kind === 'pecF');
    const front = fins.filter((f) => f.kind !== 'pecF');
    [...back.map((f) => f.mesh), body, ...front.map((f) => f.mesh)].forEach((o, j) => { o.renderOrder = j * 0.01; group.add(o); });
    [sbody, ...fins.map((f) => f.smesh)].forEach((o) => sgroup.add(o));
    [body, sbody, ...fins.flatMap((f) => [f.mesh, f.smesh])].forEach((o) => { o.frustumCulled = false; });
    scene.add(sgroup, group);
    return {
      k, shared, group, sgroup, fins, aspect: m.aspect, idx,
      x: 0, y: 0, th: 0, v: 0, w: 0, turn: 0, h: 0.5, ht: 0.5, seed: Math.random() * 100,
      flee: 0, inAt: 0, live: false, lead: false, scl: 1,
    };
  });

  const sizeFish = () => fish.forEach((f) => {
    f.L0 = unit() * f.k.len;
    f.speed = f.L0 * 0.15 * f.k.speed * (reducedMotion ? 0.35 : 1);
  });
  sizeFish();

  // ingresso dai bordi, verso un punto vicino al testo
  const enter = (f, i) => {
    const side = i % 4;
    const mx = view.w / 2 + f.L0 * 0.8, my = view.h / 2 + f.L0 * 0.8;
    const r = Math.random() * 0.8 - 0.4;
    if (side === 0) { f.x = -mx; f.y = r * view.h; } else if (side === 1) { f.x = mx; f.y = r * view.h; } else if (side === 2) { f.x = r * view.w; f.y = my; } else { f.x = r * view.w; f.y = -my; }
    const tx = gsap.utils.random(-0.25, 0.25) * view.w, ty = gsap.utils.random(-0.2, 0.2) * view.h;
    f.th = Math.atan2(ty - f.y, tx - f.x);
    f.v = f.speed * 1.4;
    f.h = f.ht = 0.25 + Math.random() * 0.6;
  };
  const place = (f, i) => {
    const spots = [[0.2, 0.22, -0.4], [-0.3, -0.26, 0.3], [-0.26, 0.28, 2.7], [0.3, -0.3, 2.4], [0.02, -0.38, 0.1], [-0.04, 0.4, 3.0], [0.4, 0.05, 1.8], [-0.42, 0.02, -1.4]];
    const [sx, sy, a] = spots[i % spots.length];
    f.x = sx * view.w; f.y = sy * view.h; f.th = a; f.v = f.speed; f.h = f.ht = 0.3 + (i % 3) * 0.25;
  };

  /* ---- puntatore ---- */
  const ptr = { x: 0, y: 0, on: false };
  let held = null;
  const setPtr = (e) => { ptr.x = toWorldX(e.clientX); ptr.y = toWorldY(e.clientY); };
  // la koi sotto il dito: la più vicina alla superficie fra quelle il cui corpo (ellisse) contiene il punto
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
      if (d < R) {
        f.flee = Math.max(f.flee, 1.2 * (1 - d / R) + 0.2);
        f.kick = Math.atan2(f.y - y, f.x - x);
        f.ht = Math.max(0.05, f.ht - 0.35); // scappando scende verso il fondo
      }
    }
  };
  window.addEventListener('pointerdown', (e) => {
    setPtr(e); ptr.on = true;
    const f = fishAt(ptr.x, ptr.y);
    if (f) {
      held = f; f.lead = true; f.ht = 0.95; // guidata, sale verso la superficie
      ripple(e.clientX, e.clientY, 0.35);
      document.body.classList.add('is-leading');
    } else {
      ripple(e.clientX, e.clientY, 1);
      scatter(ptr.x, ptr.y, unit() * 1.1);
    }
  }, { passive: true });
  window.addEventListener('pointermove', (e) => {
    setPtr(e); ptr.on = true;
    if (!held && e.pointerType === 'mouse') document.body.classList.toggle('on-koi', !!fishAt(ptr.x, ptr.y));
  }, { passive: true });
  const release = (e) => {
    if (e && e.pointerType === 'touch') ptr.on = false;
    if (!held) return;
    held.lead = false; held.inAt = now - 3; held = null;
    document.body.classList.remove('is-leading');
  };
  window.addEventListener('pointerup', release);
  window.addEventListener('pointercancel', release);
  document.addEventListener('pointerout', (e) => { if (!e.relatedTarget) ptr.on = false; });

  window.addEventListener('resize', () => {
    measure(); sizeFish();
    floorU.uRes.value.set(window.innerWidth, window.innerHeight);
    setText(false);
  });

  /* ---- nuoto ---- */
  const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  let now = 0;
  const swim = (f, i, t, dt) => {
    const lt = t + f.seed;
    let want = 0.34 * Math.sin(lt * 0.21) + 0.2 * Math.sin(lt * 0.57 + 1.7);
    const bx = view.w * 0.5 + f.L * 0.1, by = view.h * 0.5 + f.L * 0.1;
    if (Math.abs(f.x) > bx || Math.abs(f.y) > by || t - f.inAt < 4) {
      const tx = Math.sin(lt * 0.17) * view.w * 0.22, ty = Math.cos(lt * 0.13) * view.h * 0.2;
      want += wrapA(Math.atan2(ty - f.y, tx - f.x) - f.th) * 1.1;
    }
    // branco: chi nuota vicino e alla stessa quota si allinea; troppo vicino, si scansa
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
    // spavento da un tocco: punta via dal punto
    if (f.kick !== undefined && f.flee > 0.3) want += wrapA(f.kick - f.th) * 2.2 * Math.min(1, f.flee);
    want = THREE.MathUtils.clamp(want, -1.7, 1.7);
    f.w += (want - f.w) * Math.min(1, dt * 1.8);
    f.th += f.w * dt;
    f.flee = Math.max(0, f.flee - dt * 0.45);
    f.v += (f.speed * (1 + f.flee * 2.4) - f.v) * Math.min(1, dt * (f.flee > 0.3 ? 3 : 1.3));
    f.x += Math.cos(f.th) * f.v * dt;
    f.y += Math.sin(f.th) * f.v * dt;
    // quota: sale e scende lentamente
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

  // pinne: le pettorali remano piano quando la koi va adagio e si chiudono quando spinge;
  // in virata quella interna si apre (frena), quella esterna si chiude
  const finsAnim = (f, t, push) => {
    const fold = THREE.MathUtils.clamp((push - 0.9) * 0.45, 0, 0.75);
    const row = (0.06 + 0.2 * THREE.MathUtils.clamp(1.25 - push, 0, 1)) * (reducedMotion ? 0.5 : 1);
    const turn = THREE.MathUtils.clamp(f.w, -1.5, 1.5);
    for (const p of f.fins) {
      const s = p.side;
      let ang = 0, scl = 1;
      if (p.kind === 'pecF' || p.kind === 'pecN') {
        // f.w > 0: vira verso il lato in alto dell'immagine, che è quello della pettorale lontana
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
    floorU.uTime.value = reducedMotion ? t * 0.3 : t;
    const lx = LIGHT.x, ly = LIGHT.y;
    for (let i = 0; i < fish.length; i++) {
      const f = fish[i];
      // la quota cambia piano: la koi diventa più grande e nitida salendo
      f.h += (f.ht - f.h) * Math.min(1, dt * 0.35);
      f.scl = 0.74 + 0.36 * f.h;
      f.L = f.L0 * f.scl;
      f.shared.uSize.value.set(f.L, f.L / f.aspect);
      f.shared.uDepth.value = 1 - f.h;
      f.shared.uTime.value = floorU.uTime.value;
      if (!f.live) continue;
      if (f.lead) follow(f, i, t, dt); else swim(f, i, t, dt);
      const push = f.v / f.speed;
      f.shared.uPhase.value += dt * (2.0 + push * 2.4) * (reducedMotion ? 0.4 : 1);
      f.shared.uAmp.value += ((0.045 + 0.03 * Math.min(push - 1, 2.2)) * (reducedMotion ? 0.5 : 1) - f.shared.uAmp.value) * Math.min(1, dt * 3);
      f.turn += (THREE.MathUtils.clamp(f.w * 0.15, -0.22, 0.22) - f.turn) * Math.min(1, dt * 4);
      f.shared.uTurn.value = f.turn;
      finsAnim(f, t, push);
      f.group.position.set(f.x, f.y, 0);
      f.group.rotation.z = f.th;
      // ombra sul fondo: più lontana e sfocata quanto più la koi è alta
      const off = f.L0 * (0.035 + 0.17 * f.h);
      f.sgroup.position.set(f.x + lx * off, f.y + ly * off, 0);
      f.sgroup.rotation.z = f.th;
      f.shared.uSoft.value = 1.2 + 2.6 * f.h;
    }
    // le koi più alte si disegnano sopra quelle più in basso
    const sorted = fish.slice().sort((a, b) => a.h - b.h);
    sorted.forEach((f, j) => {
      f.group.children.forEach((o, n) => { o.renderOrder = j + n * 0.01; });
      f.sgroup.children.forEach((o) => { o.renderOrder = -500 + j; });
    });
  });

  return {
    setText,
    ripple,
    swimIn(delay = 0) {
      fish.forEach((f, i) => {
        if (reducedMotion) place(f, i); else enter(f, i);
        gsap.to(f.shared.uAlpha, { value: 1, duration: reducedMotion ? 1.2 : 0.8, delay: reducedMotion ? 0 : delay + i * 0.35 });
        gsap.delayedCall(reducedMotion ? 0 : delay + i * 0.35, () => { f.live = true; f.inAt = now; });
      });
    },
    _fish: fish,
    _scatter: scatter,
  };
}

/* ------------------------------------------------------------------ */
/* Avvio                                                               */
/* ------------------------------------------------------------------ */
async function start() {
  let scene = null;
  if (webglAvailable()) {
    try { scene = await build(); } catch (e) { console.warn(e); scene = null; }
  }
  if (!scene) {
    noWebGLFallback();
    const t = document.querySelector('.js-still');
    if (t) t.textContent = lab.text;
    lab.onChange(() => { if (t) t.textContent = lab.text; });
    return;
  }
  html.classList.add('is-on');
  await scene.setText(true);
  lab.onChange(() => {
    scene.setText(true);
    // al testo nuovo le koi si spostano per lasciarlo vedere, poi tornano
    scene._scatter(0, 0, 99);
  });
  scene.swimIn(reducedMotion ? 0 : 0.4);
  if (DEBUG) window.__exp = scene;
}

start();
