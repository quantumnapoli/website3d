// Two Buttons — Koi: il logo si compone lettera per lettera, poi sei carpe nuotano sopra e sotto la scritta.
// Ogni carpa è UNA sola immagine (PNG trasparente, Nano Banana 3) su un piano suddiviso: il vertex shader
// la piega a onda lungo la spina (più in coda che in testa) e la curva verso il lato in cui vira.
// Il nuoto è un "wander" con sterzata morbida; le carpe si scansano dal puntatore o dal dito.
import {
  THREE, gsap, createStage, webglAvailable, noWebGLFallback, loadTexture, isMobile, reducedMotion,
} from './_shared/engine/core.js';

const $ = (s) => document.querySelector(s);
const html = document.documentElement;

// le sei carpe: file, lunghezza relativa, piano (top = sopra la scritta), velocità relativa
const KOI = [
  { src: 'media/koi/koi-kohaku.webp', len: 1.6, top: true, speed: 0.8 }, // la protagonista, più grande,
  { src: 'media/koi/koi-black.webp', len: 0.68, top: true, speed: 1.15 },
  { src: 'media/koi/koi-red.webp', len: 0.82, top: false, speed: 0.95 },
  { src: 'media/koi/koi-gold.webp', len: 0.78, top: false, speed: 1.05 },
  { src: 'media/koi/koi-blue.webp', len: 0.74, top: false, speed: 0.9 },
  { src: 'media/koi/koi-platinum.webp', len: 0.86, top: false, speed: 0.85 },
];
// su telefono ne bastano quattro: lo schermo è stretto e le carpe restano grandi
const ACTIVE = isMobile ? [0, 1, 2, 3] : [0, 1, 2, 3, 4, 5];

/* ------------------------------------------------------------------ */
/* Composizione del logo                                               */
/* ------------------------------------------------------------------ */
function composeLogo() {
  html.classList.add('is-on');
  if (reducedMotion) return gsap.timeline();
  const letters = gsap.utils.toArray('.lg:not(.lg--dot)');
  const blue = $('.lg[data-l="o-blue"]'), red = $('.lg[data-l="o-red"]');
  // la "o" rossa parte nascosta dietro quella blu e ne esce scivolando a destra
  const shift = blue && red ? blue.getBBox().x - red.getBBox().x : 0;
  return gsap.timeline()
    .from(letters, {
      yPercent: 120, xPercent: () => gsap.utils.random(-25, 25), rotate: () => gsap.utils.random(-24, 24),
      scale: 0.6, autoAlpha: 0, duration: 1.25, ease: 'expo.out', stagger: { each: 0.06, from: 'center' },
    }, 0)
    .from(blue, { scale: 0, duration: 1.1, ease: 'elastic.out(1, 0.5)' }, 0.5)
    .from(red, { scale: 0, duration: 0.01 }, 0.5)
    .from(red, { x: shift, duration: 1.0, ease: 'back.out(2.2)' }, 0.95)
    .from('.js-tag', { autoAlpha: 0, y: 14, duration: 0.9, ease: 'power3.out' }, 1.2);
}

/* ------------------------------------------------------------------ */
/* Shader della carpa                                                  */
/* ------------------------------------------------------------------ */
const VERT = /* glsl */`
  uniform vec2 uSize;     // lunghezza e larghezza della carpa (mondo)
  uniform float uPhase;   // fase dell'onda, avanza con il nuoto
  uniform float uAmp;     // ampiezza dell'onda, in frazioni di lunghezza
  uniform float uTurn;    // curvatura di virata
  uniform float uTime;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    float L = uSize.x;
    float x = position.x * L;              // testa verso +x
    float y = position.y * uSize.y;
    float tail = 1.0 - uv.x;               // 0 in testa, 1 in coda
    // l'onda cresce verso la coda: la testa quasi ferma, la coda frusta
    float a = uAmp * L * (0.035 + 0.965 * pow(tail, 1.7));
    float k = 1.15 * 6.28318;
    float ph = k * tail - uPhase;
    float s = a * sin(ph);
    float dtail = -1.0 / L;
    float da = uAmp * L * 0.965 * 1.7 * pow(max(tail, 1e-3), 0.7) * dtail;
    float ds = da * sin(ph) + a * cos(ph) * k * dtail;
    // virata: il corpo si curva a C verso l'interno della curva
    s += uTurn * x * x / L;
    ds += uTurn * 2.0 * x / L;
    // pinne: un leggero battito ai bordi, sfasato lungo il corpo
    float edge = smoothstep(0.18, 0.5, abs(position.y));
    y *= 1.0 + 0.07 * edge * sin(uTime * 3.2 + uv.x * 9.0);
    vec2 n = normalize(vec2(-ds, 1.0));
    vec2 p = vec2(x, s) + n * y;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 0.0, 1.0);
  }
`;
const FRAG = /* glsl */`
  uniform sampler2D uMap;
  uniform float uShadow;  // 1 = ombra morbida sul fondo
  uniform float uAlpha;
  varying vec2 vUv;
  void main() {
    if (uShadow > 0.5) {
      float a = texture2D(uMap, vUv, 3.5).a;   // mip alto = ombra sfocata
      gl_FragColor = vec4(0.07, 0.08, 0.12, a * 0.13 * uAlpha);
    } else {
      vec4 c = texture2D(uMap, vUv);
      gl_FragColor = vec4(c.rgb, c.a * uAlpha);
    }
    if (gl_FragColor.a < 0.004) discard;
  }
`;

/* ------------------------------------------------------------------ */
/* Scena                                                               */
/* ------------------------------------------------------------------ */
async function build() {
  const opts = { fov: 35, cameraPosition: [0, 0, 10], toneMapping: THREE.NoToneMapping, dprMax: 1.5 };
  const back = createStage({ ...opts, canvas: $('#gl') });
  const front = createStage({ ...opts, canvas: $('#gl-top') });

  const view = { w: 1, h: 1 };
  const measure = () => {
    view.h = 2 * 10 * Math.tan(THREE.MathUtils.degToRad(35 / 2));
    view.w = view.h * (window.innerWidth / window.innerHeight);
  };
  measure();
  // unità di misura delle carpe: segue il lato utile dello schermo
  const unit = () => (view.w > view.h ? Math.min(view.w * 0.42, view.h * 0.78) : Math.min(view.w * 0.9, view.h * 0.42));

  const texs = await Promise.all(ACTIVE.map((i) => loadTexture(KOI[i].src)));
  if (texs.some((t) => !t)) throw new Error('koi texture missing');

  const geo = new THREE.PlaneGeometry(1, 1, 64, 8);
  const fish = ACTIVE.map((idx, n) => {
    const k = KOI[idx], tex = texs[n];
    tex.anisotropy = 8;
    const aspect = tex.image.width / tex.image.height;
    const u = {
      uMap: { value: tex }, uSize: { value: new THREE.Vector2(1, 1 / aspect) }, uPhase: { value: Math.random() * 6 },
      uAmp: { value: 0.05 }, uTurn: { value: 0 }, uTime: { value: 0 }, uAlpha: { value: 0 }, uShadow: { value: 0 },
    };
    const mat = new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, depthTest: false });
    const smat = new THREE.ShaderMaterial({ uniforms: { ...u, uShadow: { value: 1 } }, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, depthTest: false });
    const body = new THREE.Mesh(geo, mat);
    const shadow = new THREE.Mesh(geo, smat);
    body.frustumCulled = shadow.frustumCulled = false; // il vertex shader sposta i vertici fuori dal piano
    // le ombre cadono sul fondo: stanno nella scena di sotto anche per le carpe di sopra
    shadow.renderOrder = -10 + n; body.renderOrder = n;
    back.scene.add(shadow);
    (k.top ? front.scene : back.scene).add(body);
    return {
      k, u, body, shadow, aspect,
      x: 0, y: 0, th: 0, v: 0, w: 0, turn: 0, seed: Math.random() * 100, flee: 0, inAt: 0, live: false,
    };
  });

  const sizeFish = () => fish.forEach((f) => {
    const L = unit() * f.k.len;
    f.L = L;
    f.u.uSize.value.set(L, L / f.aspect);
    f.speed = L * 0.16 * f.k.speed * (reducedMotion ? 0.35 : 1);
  });
  sizeFish();

  // ingresso: ogni carpa parte fuori dallo schermo e punta verso un punto vicino alla scritta
  const enter = (f, i) => {
    const side = i % 4;
    const mx = view.w / 2 + f.L * 0.7, my = view.h / 2 + f.L * 0.7;
    const r = Math.random() * 0.8 - 0.4;
    if (side === 0) { f.x = -mx; f.y = r * view.h; }
    else if (side === 1) { f.x = mx; f.y = r * view.h; }
    else if (side === 2) { f.x = r * view.w; f.y = my; }
    else { f.x = r * view.w; f.y = -my; }
    const tx = gsap.utils.random(-0.25, 0.25) * view.w, ty = gsap.utils.random(-0.2, 0.2) * view.h;
    f.th = Math.atan2(ty - f.y, tx - f.x);
    f.v = f.speed * 1.6;
  };
  // movimento ridotto: le carpe sono già in scena, ferme in una composizione, e si spostano appena
  const place = (f, i) => {
    const spots = [[0.18, 0.2, -0.5], [-0.3, -0.28, 0.3], [-0.28, 0.26, 2.7], [0.3, -0.3, 2.3], [0.05, -0.4, 0.1], [-0.05, 0.38, 3.0]];
    const [sx, sy, a] = spots[i % spots.length];
    f.x = sx * view.w; f.y = sy * view.h; f.th = a; f.v = f.speed;
  };

  // puntatore e dito in coordinate del mondo
  const ptr = { x: 0, y: 0, on: false, at: 0 };
  const toWorld = (e) => { ptr.x = (e.clientX / window.innerWidth - 0.5) * view.w; ptr.y = -(e.clientY / window.innerHeight - 0.5) * view.h; };
  window.addEventListener('pointermove', (e) => { toWorld(e); ptr.on = true; }, { passive: true });
  window.addEventListener('pointerleave', () => { ptr.on = false; });
  document.addEventListener('pointerout', (e) => { if (!e.relatedTarget) ptr.on = false; });
  window.addEventListener('pointerup', (e) => { if (e.pointerType === 'touch') ptr.on = false; });

  // tocco o click: un'onda sull'acqua e le carpe vicine scattano via
  const ringGeo = new THREE.RingGeometry(0.96, 1, 96);
  const ripple = (x, y) => {
    for (let r = 0; r < 2; r++) {
      const m = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: 0x9aa0b4, transparent: true, opacity: 0.35, depthWrite: false }));
      m.position.set(x, y, 0); m.scale.setScalar(0.05); m.renderOrder = -20;
      back.scene.add(m);
      gsap.to(m.scale, { x: 2.6, y: 2.6, duration: 2.2, delay: r * 0.28, ease: 'power2.out' });
      gsap.to(m.material, { opacity: 0, duration: 2.2, delay: r * 0.28, ease: 'power1.out', onComplete: () => { back.scene.remove(m); m.material.dispose(); } });
    }
    fish.forEach((f) => {
      const d = Math.hypot(f.x - x, f.y - y);
      if (d < unit() * 1.1) f.flee = Math.max(f.flee, 1 - d / (unit() * 1.1));
    });
  };
  window.addEventListener('pointerdown', (e) => { toWorld(e); ptr.on = true; if (!reducedMotion) ripple(ptr.x, ptr.y); }, { passive: true });

  window.addEventListener('resize', () => { measure(); sizeFish(); });

  // nuoto: virata morbida guidata da due sinusoidi lente, richiamo verso lo schermo, fuga dal puntatore
  const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  let now = 0;
  const tick = (t, dt) => {
    now = t;
    for (let i = 0; i < fish.length; i++) {
      const f = fish[i];
      if (!f.live) continue;
      const lt = t + f.seed;
      let want = 0.38 * Math.sin(lt * 0.23) + 0.22 * Math.sin(lt * 0.61 + 1.7); // vagare
      // richiamo: oltre i bordi (con margine) la carpa gira verso un punto interno
      const bx = view.w * 0.5 + f.L * 0.15, by = view.h * 0.5 + f.L * 0.15;
      if (Math.abs(f.x) > bx || Math.abs(f.y) > by || t - f.inAt < 4) {
        const tx = Math.sin(lt * 0.17) * view.w * 0.2, ty = Math.cos(lt * 0.13) * view.h * 0.18;
        want += wrapA(Math.atan2(ty - f.y, tx - f.x) - f.th) * 1.1;
      }
      // separazione: due carpe dello stesso piano non si sovrappongono a lungo
      for (let j = 0; j < fish.length; j++) {
        if (j === i || fish[j].k.top !== f.k.top || !fish[j].live) continue;
        const dx = f.x - fish[j].x, dy = f.y - fish[j].y, d = Math.hypot(dx, dy), lim = (f.L + fish[j].L) * 0.38;
        if (d < lim && d > 1e-4) want += wrapA(Math.atan2(dy, dx) - f.th) * 0.6 * (1 - d / lim);
      }
      // puntatore: dentro il raggio la carpa vira via e accelera
      if (ptr.on) {
        const dx = f.x - ptr.x, dy = f.y - ptr.y, d = Math.hypot(dx, dy), R = unit() * 0.75;
        if (d < R) { want += wrapA(Math.atan2(dy, dx) - f.th) * 2.4 * (1 - d / R); f.flee = Math.max(f.flee, 0.6 * (1 - d / R)); }
      }
      want = THREE.MathUtils.clamp(want, -1.6, 1.6);
      f.w += (want - f.w) * Math.min(1, dt * 1.8);
      f.th += f.w * dt;
      f.flee = Math.max(0, f.flee - dt * 0.6);
      const target = f.speed * (1 + f.flee * 2.2);
      f.v += (target - f.v) * Math.min(1, dt * 1.4);
      f.x += Math.cos(f.th) * f.v * dt;
      f.y += Math.sin(f.th) * f.v * dt;
      // onda più rapida e ampia quando la carpa spinge
      const push = f.v / f.speed;
      f.u.uPhase.value += dt * (2.2 + push * 2.6) * (reducedMotion ? 0.4 : 1);
      f.u.uAmp.value += ((0.045 + 0.03 * Math.min(push - 1, 1.5)) * (reducedMotion ? 0.5 : 1) - f.u.uAmp.value) * Math.min(1, dt * 3);
      f.turn += (THREE.MathUtils.clamp(f.w * 0.16, -0.22, 0.22) - f.turn) * Math.min(1, dt * 4);
      f.u.uTurn.value = f.turn;
      f.u.uTime.value = t;
      f.body.position.set(f.x, f.y, 0);
      f.body.rotation.z = f.th;
      // l'ombra cade in basso a destra, un po' più lontana per le carpe che passano sopra la scritta
      const off = f.k.top ? 0.11 : 0.06;
      f.shadow.position.set(f.x + f.L * off * 0.6, f.y - f.L * off, 0);
      f.shadow.rotation.z = f.th;
    }
  };
  back.onFrame(tick);

  return {
    swimIn(delay = 0) {
      fish.forEach((f, i) => {
        if (reducedMotion) place(f, i); else enter(f, i);
        gsap.to(f.u.uAlpha, { value: 1, duration: reducedMotion ? 1.2 : 0.6, delay: reducedMotion ? 0 : delay + i * 0.45 });
        gsap.delayedCall(reducedMotion ? 0 : delay + i * 0.45, () => { f.live = true; f.inAt = now; });
      });
    },
  };
}

/* ------------------------------------------------------------------ */
/* Avvio                                                               */
/* ------------------------------------------------------------------ */
async function start() {
  const fonts = document.fonts ? Promise.race([document.fonts.load('700 1em Gatega'), new Promise((r) => setTimeout(r, 2500))]) : Promise.resolve();
  let scene = null;
  if (webglAvailable()) {
    try { scene = await build(); } catch (e) { console.warn(e); scene = null; }
  }
  if (!scene) { noWebGLFallback(); const top = $('#gl-top'); if (top) top.style.display = 'none'; }
  await fonts;
  composeLogo();
  if (scene) scene.swimIn(reducedMotion ? 0 : 0.9);
  if (new URLSearchParams(location.search).has('debug')) window.__koi = scene;
}

start();
