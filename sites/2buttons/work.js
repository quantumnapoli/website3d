// 2Buttons — galleria dei lavori a scroll continuo.
// Ogni immagine è un piano WebGL incollato al suo riquadro nella pagina, con gli effetti delle gallerie di Locomotive e
// Immersive Garden: si scopre dall'alto come un sipario con il bordo ad arco mentre sale nello schermo (dentro,
// l'immagine parte ingrandita e si posa), s'inclina, s'inarca e si allunga con la velocità dello scroll, ha un
// parallasse interno; al passaggio del mouse tutta la foto si muove dentro il riquadro
// (morph liquido che segue il puntatore) senza che il bordo si deformi, e con lo scroll veloce il piano si piega. Al click il piano si apre a tutto schermo partendo dal punto
// toccato (ogni vertice parte un poco dopo, in base alla distanza: si "srotola") e diventa la scheda del progetto;
// da lì si passa al lavoro precedente o successivo con una dissolvenza a rumore e un bordo blu e rosso.
import * as THREE from 'three';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const hexRGB = (h) => { const n = parseInt(h.slice(1), 16); return new THREE.Vector3((n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255); };

const VERT = /* glsl */`
uniform vec4 uFrom, uTo;
uniform vec2 uRes, uClick;
uniform float uProg, uVel, uKey;
varying vec2 vUv;
varying float vWave, vP;
void main() {
  vUv = uv;
  // ogni vertice parte in ritardo in base alla distanza dal punto toccato: il piano si srotola da lì
  float d = distance(uv, uClick);
  float p = clamp(uProg * 1.55 - d * 0.42, 0., 1.);
  p = p * p * (3. - 2. * p);
  vec4 r = mix(uFrom, uTo, p);
  vec2 px = r.xy + vec2(uv.x, 1. - uv.y) * r.zw;
  // un'onda che si allarga dal punto toccato mentre si apre
  float w = sin(3.14159265 * p);
  vec2 c = r.xy + vec2(uClick.x, 1. - uClick.y) * r.zw;
  vec2 dir = px - c;
  float L = length(dir) + 1e-3;
  px += dir / L * sin(L * 0.016 - uProg * 8.) * w * 16.;
  // scroll (come nelle gallerie di Locomotive e Immersive Garden): il piano s'inclina nel verso della corsa, si inarca
  // come un telo (i bordi restano indietro) e si allunga un poco in verticale; fermo torna dritto
  // più si corre, più si piega (crescita non lineare): a scroll veloce il piano si curva come un foglio
  float fr = 1. - p;
  float bv = uVel * (1. + abs(uVel) * .022);
  float arch = 1. - sin(uv.x * 3.14159265);
  px.y += (uv.x - .5) * bv * .5 * fr;
  px.y -= arch * bv * .85 * fr;
  px.y += (1. - uv.y - .5) * abs(bv) * .3 * fr;
  px.x += (uv.x - .5) * -abs(bv) * .25 * (1. - arch * .5) * fr;
  // spazio 3D: il piano è girato verso la direzione di marcia, il lato lontano è più basso (trapezio prospettico)
  float cyk = r.y + r.w * .5;
  px.y = cyk + (px.y - cyk) * (1. - uKey * (1. - uv.x) * fr);
  vWave = w; vP = p;
  gl_Position = vec4(px.x / uRes.x * 2. - 1., 1. - px.y / uRes.y * 2., 0., 1.);
}`;

const FRAG = /* glsl */`
uniform sampler2D uTex, uTex2;
uniform vec2 uImg, uImg2, uPlane, uMouse, uClick;
uniform float uReveal, uMix, uMixDir, uHover, uVel, uTime, uPar, uPan, uAlpha, uRad, uDepth, uFade;
uniform vec2 uMV;
uniform vec3 uA, uB;
varying vec2 vUv;
varying float vWave, vP;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + vec2(1., 1.)), f.x), f.y);
}
float fbm(vec2 p) { return noise(p) * .6 + noise(p * 2.1) * .3 + noise(p * 4.3) * .1; }
// "cover" come object-fit, con zoom e spostamento entro il margine che resta fuori
vec2 cover(vec2 uv, vec2 img, float zoom, vec2 off) {
  float pr = uPlane.x / uPlane.y, ir = img.x / img.y;
  vec2 s = pr > ir ? vec2(1., ir / pr) : vec2(pr / ir, 1.);
  s /= zoom;
  return (uv - .5) * s + .5 + off * (1. - s) * .5;
}
vec3 tex3(sampler2D t, vec2 uv, vec2 sh) {
  uv = clamp(uv, .001, .999);
  return vec3(texture2D(t, uv + sh).r, texture2D(t, uv).g, texture2D(t, uv - sh).b);
}
void main() {
  vec2 uv = vUv;
  // si scopre dall'alto come un sipario, con il bordo ad arco (il centro scende prima) e appena ondulato;
  // dentro, l'immagine parte ingrandita e si posa mentre si scopre
  float rv = clamp(uReveal, 0., 1.);
  float re = rv * rv * (3. - 2. * rv);
  float arc = sin(uv.x * 3.14159265) * .16 * (1. - re) + sin(uv.x * 9. + uTime * 1.3) * .012 * (1. - re);
  float edge = re * 1.2 - (1. - uv.y) + arc;
  float a = smoothstep(0., .006, edge);
  float band = 0.;
  vec3 tint = uA;

  // morph al passaggio del mouse: si muove TUTTA la foto dentro il riquadro, il bordo resta dritto (la geometria non
  // cambia). L'immagine segue il puntatore, il movimento la trascina come un liquido (più vicino al puntatore, di più)
  // e un campo di rumore lento la fa respirare; ingrandita quanto basta perché non si veda mai il fondo.
  vec2 asp = vec2(uPlane.x / uPlane.y, 1.);
  vec2 dm = uv - uMouse;
  float dl = length(dm * asp);
  float hv = uHover * (1. - vP);
  float infl = exp(-dl * dl * 5.);
  vec2 pan = (uMouse - .5) * hv * .07;
  vec2 drag = -clamp(uMV, vec2(-3.), vec2(3.)) * (.05 + .09 * infl) * hv;
  vec2 flow = (vec2(fbm(uv * 2.2 + vec2(uTime * .22, 0.)), fbm(uv * 2.2 + vec2(7.3, -uTime * .19))) - .5) * hv * .07;
  vec2 u1 = uv + pan + drag + flow;

  float zoom = mix(mix(1.3, 1.06, re) + .16 * uHover, 1.02, vP);
  vec2 off = vec2(uPan, clamp(uPar, -1., 1.));
  vec2 sh = vec2(0., clamp(uVel, -50., 50.) * .00045) + (uv - uClick) * vWave * .025;

  // passaggio al lavoro accanto: la scena attuale scivola e si spegne, la nuova entra da un bordo di rumore
  float t = uMixDir > 0. ? 1. - uv.x : uv.x;
  float nm = fbm(uv * vec2(3., 6.) + 3.7) * .34;
  float e2 = uMix * 1.42 - t - nm;
  float k = smoothstep(0., .015, e2);
  float band2 = (1. - smoothstep(0., .12, e2)) * k * step(.001, uMix) * step(uMix, .999);
  vec2 slide = vec2(uMixDir * uMix * .08, 0.);
  vec3 c1 = tex3(uTex, cover(u1 + slide, uImg, zoom + uMix * .12, off), sh + vec2(uMix * .01, 0.));
  c1 *= 1. - uMix * .55;
  vec3 col = c1;
  if (uMix > .001) {
    vec2 slide2 = vec2(-uMixDir * (1. - uMix) * .1, 0.);
    vec3 c2 = tex3(uTex2, cover(uv + slide2, uImg2, 1.02 + (1. - uMix) * .14, off), vec2((1. - uMix) * .012, 0.));
    col = mix(col, c2, k);
    col += band2 * mix(uA, uB, uv.y) * 1.4;
  }
  // un filo di colore in meno a riposo, pieno sotto il puntatore e a tutto schermo
  float g = dot(col, vec3(.299, .587, .114));
  col = mix(vec3(g), col, .82 + .18 * max(uHover, vP));
  col += band * tint * 1.5;
  col = mix(col, tint, band * .35);
  // angoli arrotondati come i riquadri della pagina
  vec2 q = abs(uv - .5) * uPlane - (uPlane * .5 - uRad);
  float sd = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - uRad; // negativa dentro: piena anche con raggio zero
  a *= 1. - smoothstep(-1., 1., sd);
  // lontano nello spazio: più scuro e meno saturo, come visto attraverso la polvere
  float dp = uDepth * (1. - vP);
  col = mix(col, vec3(dot(col, vec3(.299, .587, .114))) * .55, dp * .6) * (1. - dp * .35);
  gl_FragColor = vec4(col, a * uAlpha * mix(uFade, 1., vP));
}`;

export function createWork({ gsap, sfx, getLenis, isMobile, onActive, space } = {}) {
  const root = $('.pf');
  const cv = $('.wk__gl');
  const pv = $('.pv');
  if (!root || !cv || !pv) return null;
  const items = $$('.pfi', root).map((li, k) => ({
    k, li, a: $('.pfc', li), media: $('.pfc__media', li), img: $('img', li),
    name: $('.pfm__name', li).textContent, n: $('.pfm__n', li).textContent,
    cat: $('.pfm__cat', li).textContent, line: $('.pfm__line', li).textContent, tag: $('.pfm__tag', li).textContent,
    href: $('.pfc', li).href, url: ($('.pfm__url', li) || {}).textContent || '',
    area: li.dataset.cat === 'portfolio' ? 'Portfolio' : 'Experiment',
  }));
  const N = items.length;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // chiudendo la scheda si torna indietro nella cronologia: il browser non deve rimettere la vecchia posizione
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: true, premultipliedAlpha: false, powerPreference: 'high-performance' });
  } catch (e) { return null; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 1.75));
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // i colori delle immagini passano così come sono
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  const camera = new THREE.Camera(); // i vertici sono già in coordinate dello schermo
  const geo = new THREE.PlaneGeometry(1, 1, isMobile ? 32 : 48, isMobile ? 22 : 32);
  const res = new THREE.Vector2(window.innerWidth, window.innerHeight);
  const blue = hexRGB('#4f7dff'), red = hexRGB('#ff525c');
  const blank = new THREE.DataTexture(new Uint8Array([10, 10, 12, 255]), 1, 1);
  blank.needsUpdate = true;
  const loader = new THREE.TextureLoader();

  items.forEach((it) => {
    const u = {
      uTex: { value: blank }, uTex2: { value: blank }, uImg: { value: new THREE.Vector2(16, 10) }, uImg2: { value: new THREE.Vector2(16, 10) },
      uFrom: { value: new THREE.Vector4() }, uTo: { value: new THREE.Vector4() }, uRes: { value: res },
      uPlane: { value: new THREE.Vector2(1, 1) }, uClick: { value: new THREE.Vector2(0.5, 0.5) }, uMouse: { value: new THREE.Vector2(0.5, 0.5) }, uMV: { value: new THREE.Vector2(0, 0) },
      uProg: { value: 0 }, uVel: { value: 0 }, uReveal: { value: 0 }, uMix: { value: 0 }, uMixDir: { value: 1 }, uHover: { value: 0 },
      uTime: { value: 0 }, uPar: { value: 0 }, uPan: { value: 0 }, uAlpha: { value: 1 }, uRad: { value: 6 }, uKey: { value: 0 }, uDepth: { value: 0 }, uFade: { value: 1 },
      uA: { value: blue }, uB: { value: red },
    };
    const mat = new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthTest: false, depthWrite: false });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    mesh.visible = false;
    scene.add(mesh);
    Object.assign(it, { u, mesh, tex: null, rev: 0, hov: 0, rect: null });
    loader.load(it.img.currentSrc || it.img.src, (tex) => {
      tex.minFilter = THREE.LinearFilter;
      tex.generateMipmaps = false;
      tex.colorSpace = THREE.NoColorSpace;
      it.tex = tex;
      u.uTex.value = tex;
      u.uImg.value.set(tex.image.width, tex.image.height);
      it.a.classList.add('is-gl'); // da qui l'immagine la disegna il piano: quella della pagina si nasconde
    });
    // video del lavoro (data-video sull'immagine): la registrazione dello scroll del sito diventa la texture del piano.
    // Si scarica solo quando la card si avvicina allo schermo e gira solo finché è in vista (o aperta nella scheda);
    // fino al primo fotogramma resta la copertina. Con movimento ridotto resta la copertina ferma.
    const src = it.img.dataset.video;
    if (src && !reduced) {
      const v = document.createElement('video');
      v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'none';
      v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
      it.video = v; it.vsrc = src;
      v.addEventListener('loadeddata', () => {
        const vt = new THREE.VideoTexture(v);
        vt.minFilter = THREE.LinearFilter; vt.magFilter = THREE.LinearFilter;
        vt.generateMipmaps = false; vt.colorSpace = THREE.NoColorSpace;
        it.tex = vt;
        u.uTex.value = vt;
        u.uImg.value.set(v.videoWidth, v.videoHeight);
        it.a.classList.add('is-gl');
      }, { once: true });
    }
  });
  const near = new Set();
  const syncVideos = () => items.forEach((it) => {
    if (!it.video) return;
    const want = (space ? Math.abs(it.d ?? 9) < 1.5 : near.has(it.k)) || it.k === st.open;
    if (want) {
      if (!it.video.src) it.video.src = it.vsrc;
      if (it.video.paused) it.video.play().catch(() => {});
    } else if (!it.video.paused) it.video.pause();
  });
  if (!space && items.some((it) => it.video) && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => { const k = +e.target.dataset.vk; if (e.isIntersecting) near.add(k); else near.delete(k); });
      syncVideos();
    }, { rootMargin: '40% 0px' });
    items.forEach((it) => { if (it.video) { it.media.dataset.vk = it.k; io.observe(it.media); } });
  }

  // ---- stato della pagina: velocità dello scroll, puntatore, lavoro più vicino al centro ----
  const touchUI = window.matchMedia('(hover: none)').matches;
  const st = { y: 0, guard: 0, vel: 0, hover: -1, mx: 0, my: 0, active: -1, open: -1, busy: false, on: false, drawn: false, t0: performance.now() };
  const toRect = () => {
    const w = window.innerWidth, h = window.innerHeight;
    // su telefono l'immagine aperta occupa la parte alta, sotto restano i testi
    return w <= 760 ? [0, 0, w, Math.round(h * 0.56)] : [0, 0, w, h];
  };

  const wkc = $('.wkc');
  const qx = wkc ? gsap.quickTo(wkc, 'x', { duration: 0.35, ease: 'power3.out' }) : null;
  const qy = wkc ? gsap.quickTo(wkc, 'y', { duration: 0.35, ease: 'power3.out' }) : null;
  window.addEventListener('pointermove', (e) => {
    st.mx = e.clientX; st.my = e.clientY;
    if (e.pointerType === 'touch') return;
    const c = st.open < 0 && e.target.closest ? e.target.closest('.pfc') : null;
    st.hover = c ? Number(c.dataset.k) : -1;
    if (wkc) {
      wkc.classList.toggle('is-on', !!c);
      qx(e.clientX); qy(e.clientY);
    }
  }, { passive: true });
  document.addEventListener('pointerleave', () => { st.hover = -1; wkc && wkc.classList.remove('is-on'); });

  // ---- spazio 3D (revisione del committente): niente scroll verticale. I lavori sono in fila nella profondità, lungo
  // una retta che arriva da lontano a sinistra e passa accanto alla camera a destra. Lo scroll fa avanzare il viaggio:
  // ogni lavoro nasce piccolo dal punto di fuga, cresce, si ferma un momento a fuoco, poi esce verso destra ingrandendosi.
  // La posizione si scrive come transform sul riquadro della pagina: il piano WebGL lo segue, e click, focus e apertura
  // a tutto schermo continuano a funzionare come prima.
  const hud = space ? {
    area: $('.js-pfh-area', root), n: $('.js-pfh-n', root), name: $('.js-pfh-name', root), cat: $('.js-pfh-cat', root), url: $('.js-pfh-url', root),
    bar: $('.js-pfh-bar', root), info: $('.pfh__info', root), end: $('.pf__end', root), k: -2,
  } : null;
  const two2 = (v) => String(v).padStart(2, '0');
  function hudSet(k) {
    if (!hud || hud.k === k) return;
    hud.k = k;
    const it = items[k];
    if (!it) return;
    gsap.timeline({ overwrite: true })
      .to(hud.info, { autoAlpha: 0, x: 14, duration: 0.18, ease: 'power2.in' })
      .add(() => {
        hud.n.textContent = `${two2(k + 1)} / ${two2(N)}`;
        hud.name.textContent = it.name;
        hud.cat.textContent = [it.cat, it.line].filter(Boolean).join(' · ');
        hud.url.textContent = it.url;
        hud.area.textContent = it.area;
      })
      .fromTo(hud.info, { autoAlpha: 0, x: -14 }, { autoAlpha: 1, x: 0, duration: 0.45, ease: 'power3.out' });
  }
  function layout3d(vw, vh) {
    const p = space.get();
    const mob = vw <= 760;
    const W = mob ? vw * 0.8 : Math.min(vw * 0.5, vh * 0.58 * 1.6), H = W / 1.6;
    const cx = vw * (mob ? 0.5 : 0.57), cy = vh * (mob ? 0.42 : 0.5);   // dove sta il lavoro a fuoco
    const vx = vw * (mob ? 0.14 : 0.17), vy = vh * (mob ? 0.2 : 0.34);   // punto di fuga, lontano a sinistra
    const DZ = mob ? 0.95 : 1.1;
    for (const it of items) {
      // sosta: vicino al fuoco il viaggio rallenta, tra un lavoro e l'altro accelera
      let d = it.k - p;
      d -= 0.72 * Math.sin(2 * Math.PI * d) / (2 * Math.PI);
      it.d = d;
      const s = 1 / Math.max(0.2, 1 + d * DZ);
      // la fila non è dritta: ogni lavoro lontano sta un poco sopra o sotto, come corpi sospesi
      const oy = (it.k % 2 ? 1 : -1) * vh * 0.2 * clamp(d, 0, 1.4);
      const ox = -vw * (mob ? 0.1 : 0.2) * clamp(d, 0, 1.5);
      const x = vx + (cx - vx + ox) * s, y = vy + (cy - vy + oy) * s;
      const fade = d >= 0 ? clamp(1 - (d - 3.1) / 1.1, 0, 1) : clamp(1 + d / 0.36, 0, 1);
      it.fade = fade;
      const on = fade > 0.01 || it.k === st.open;
      it.li.style.visibility = on ? 'visible' : 'hidden';
      it.li.style.width = `${W}px`;
      it.li.style.transform = `translate3d(${(x - W * s / 2).toFixed(1)}px, ${(y - H * s / 2).toFixed(1)}px, 0) scale(${s.toFixed(4)})`;
      it.li.style.zIndex = String(Math.round(60 - d * 10));
      it.li.style.pointerEvents = Math.abs(d) < 0.45 ? 'auto' : 'none';
      it.u.uKey.value = (mob ? 0.05 : 0.09) + clamp(-d, 0, 0.6) * 0.3;
      it.u.uDepth.value = clamp(d / 2.6, 0, 1);
      it.u.uFade.value = fade;
      if (st.open < 0) it.mesh.renderOrder = 5 - d;
    }
    if (hud) {
      hud.bar.style.transform = `scaleX(${clamp((p + 0.5) / N, 0, 1).toFixed(4)})`;
      if (hud.end) { const e = clamp((p - (N - 1)) / 0.35, 0, 1); hud.end.style.opacity = e.toFixed(3); hud.end.style.pointerEvents = e > 0.5 ? 'auto' : 'none'; }
      hudSet(clamp(Math.round(p), 0, N - 1));
    }
    const kk = Math.round(p);
    if (kk !== st.vk) { st.vk = kk; syncVideos(); }
  }

  function frame() {
    const now = performance.now(), time = (now - st.t0) / 1000;
    const dtw = Math.min(0.05, (now - (st.last || now)) / 1000) || 0.016; st.last = now;
    const vh = window.innerHeight;
    const rr = root.getBoundingClientRect();
    const inView = rr.top < vh && rr.bottom > 0;
    if (!inView && st.open < 0 && !st.busy) {
      if (st.drawn) { renderer.clear(); st.drawn = false; }
      st.active = -1;
      return;
    }
    const lenis = getLenis && getLenis();
    const v = lenis && st.open < 0 ? lenis.velocity || 0 : 0;
    st.vel += (clamp(v, -70, 70) - st.vel) * 0.12;
    let best = -1, bd = Infinity;
    const [tx, ty, tw, th] = toRect();
    if (space) layout3d(window.innerWidth, vh);
    for (const it of items) {
      const r = it.media.getBoundingClientRect();
      it.rect = r;
      const u = it.u;
      u.uFrom.value.set(r.left, r.top, r.width, r.height);
      u.uTo.value.set(tx, ty, tw, th);
      // apertura legata alla posizione: il sipario si alza mentre il riquadro sale dal fondo dello schermo, e si richiude scendendo
      const goal = clamp((vh - r.top) / (vh * 0.85), 0, 1);
      it.rev += (goal - it.rev) * 0.14;
      if (space) u.uReveal.value = 1;
      else if (st.open < 0 || it.k !== st.open) u.uReveal.value = it.rev;
      else u.uReveal.value = 1;
      const hovGoal = st.hover === it.k ? 1 : touchUI && it.k === st.active ? 0.6 : 0;
      it.hov += (hovGoal - it.hov) * 0.1;
      u.uHover.value = it.hov;
      // puntatore smorzato e sua velocità (in unità del riquadro al secondo) per il morph; su touch, la card al centro
      // si muove da sola con un percorso lento mentre si scorre (variante senza mouse)
      let mxT, myT;
      if (st.hover === it.k) { mxT = (st.mx - r.left) / r.width; myT = 1 - (st.my - r.top) / r.height; }
      else if (touchUI && it.k === st.active) { mxT = 0.5 + Math.sin(time * 0.7) * 0.3; myT = 0.5 + Math.cos(time * 0.53) * 0.25 + clamp(st.vel * 0.006, -0.3, 0.3); }
      if (mxT !== undefined) {
        const pmx = u.uMouse.value.x, pmy = u.uMouse.value.y, k = 1 - Math.exp(-dtw * 9);
        u.uMouse.value.set(pmx + (mxT - pmx) * k, pmy + (myT - pmy) * k);
        const vx = (u.uMouse.value.x - pmx) / Math.max(dtw, 1e-3), vy = (u.uMouse.value.y - pmy) / Math.max(dtw, 1e-3);
        u.uMV.value.set(u.uMV.value.x + (vx - u.uMV.value.x) * 0.25, u.uMV.value.y + (vy - u.uMV.value.y) * 0.25);
      } else u.uMV.value.multiplyScalar(0.9);
      u.uPar.value = space ? clamp(it.d, -1, 1) * 0.5 : ((r.top + r.height / 2) - vh / 2) / vh * 1.6;
      u.uVel.value = st.vel * (space ? 0.14 : 0.55);
      u.uTime.value = time;
      // misura del piano per la copertura e gli angoli: quella del riquadro, poi quella dello schermo
      const p = u.uProg.value, e = p * p * (3 - 2 * p);
      u.uPlane.value.set(r.width + (tw - r.width) * e, r.height + (th - r.height) * e);
      u.uRad.value = 6 * (1 - e);
      const vis = space ? it.fade > 0.01 : r.bottom > -60 && r.top < vh + 60;
      it.mesh.visible = !!it.tex && (vis || it.k === st.open || p > 0.001) && u.uAlpha.value > 0.002;
      const d = space ? Math.abs(it.d) : Math.abs(r.top + r.height / 2 - vh / 2);
      if (vis && d < bd) { bd = d; best = it.k; }
    }
    if (best !== st.active && st.open < 0) {
      const prev = st.active;
      st.active = best;
      if (onActive) onActive(best, prev);
    }
    renderer.render(scene, camera);
    st.drawn = true;
  }
  gsap.ticker.add(frame);

  window.addEventListener('resize', () => {
    res.set(window.innerWidth, window.innerHeight);
    renderer.setSize(window.innerWidth, window.innerHeight, false);
  });
  renderer.setSize(window.innerWidth, window.innerHeight, false);

  // ---- scheda del progetto ----
  const el = {
    n: $('.js-pv-n', pv), name: $('.js-pv-name', pv), cat: $('.js-pv-cat', pv), line: $('.js-pv-line', pv), tag: $('.js-pv-tag', pv),
    visit: $('.js-pv-visit', pv), idx: $('.js-pv-idx', pv), close: $('.js-pv-close', pv), prev: $('.js-pv-prev', pv), next: $('.js-pv-next', pv),
    shade: $('.pv__shade', pv), hint: $('.pv__hint', pv), info: $('.pv__info', pv), nav: $('.pv__nav', pv),
  };
  const two = (v) => String(v + 1).padStart(2, '0');
  function fill(it) {
    el.n.textContent = it.n;
    el.name.textContent = '';
    el.name.setAttribute('aria-label', it.name);
    [...it.name].forEach((ch) => {
      const s = document.createElement('span');
      s.className = 'pv__ch';
      s.setAttribute('aria-hidden', 'true');
      s.textContent = ch === ' ' ? ' ' : ch;
      el.name.appendChild(s);
    });
    el.cat.textContent = it.cat;
    el.line.textContent = it.line;
    el.tag.textContent = it.tag;
    el.visit.href = it.href;
    el.visit.setAttribute('aria-label', `Visit the ${it.name} site (opens in a new tab)`);
    el.idx.textContent = `${two(it.k)} / ${String(N).padStart(2, '0')}`;
  }
  const textIn = (delay = 0) => gsap.timeline({ delay })
    .fromTo($$('.pv__ch', el.name), { yPercent: 110, rotate: 6 }, { yPercent: 0, rotate: 0, duration: 1.1, ease: 'expo.out', stagger: 0.035 }, 0)
    .fromTo([el.n, el.cat, el.line, el.tag, el.visit], { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: 0.8, ease: 'power3.out', stagger: 0.06 }, 0.15);
  const textOut = () => gsap.timeline()
    .to($$('.pv__ch', el.name), { yPercent: -110, duration: 0.45, ease: 'power3.in', stagger: 0.015 }, 0)
    .to([el.n, el.cat, el.line, el.tag, el.visit], { autoAlpha: 0, y: -12, duration: 0.35, ease: 'power2.in', stagger: 0.03 }, 0);

  let panTw = null, lastFocus = null, fromHistory = false;
  function setTop(it) {
    items.forEach((o) => { o.mesh.renderOrder = o === it ? 10 : 0; });
  }
  function startPan(it) {
    if (panTw) panTw.kill();
    it.u.uPan.value = 0;
    // a tutto schermo l'immagine scorre piano da un lato all'altro: su telefono se ne vede tutta la larghezza
    panTw = gsap.timeline({ repeat: -1, yoyo: true }).to(it.u.uPan, { value: -1, duration: 7, ease: 'sine.inOut' }).to(it.u.uPan, { value: 1, duration: 14, ease: 'sine.inOut' });
  }

  function holdY() {
    if (performance.now() > st.guard || Math.abs(window.scrollY - st.y) <= 1) return;
    const lenis = getLenis && getLenis();
    if (lenis) lenis.scrollTo(st.y, { immediate: true, force: true });
    window.scrollTo(0, st.y);
  }
  window.addEventListener('scroll', holdY, { passive: true });

  function open(k, cx, cy) {
    const it = items[k];
    if (st.open >= 0 || st.busy || !it || !it.tex) return false;
    st.busy = true; st.open = k; st.hover = -1; st.y = Math.round(window.scrollY);
    syncVideos();
    lastFocus = document.activeElement;
    wkc && wkc.classList.remove('is-on');
    const lenis = getLenis && getLenis();
    if (lenis) lenis.stop();
    document.body.classList.add('pv-open');
    cv.classList.add('is-top');
    setTop(it);
    const r = it.media.getBoundingClientRect();
    const ux = cx === undefined ? 0.5 : clamp((cx - r.left) / r.width, 0, 1);
    const uy = cy === undefined ? 0.5 : clamp(1 - (cy - r.top) / r.height, 0, 1);
    it.u.uClick.value.set(ux, uy);
    fill(it);
    pv.hidden = false;
    gsap.set([el.n, el.cat, el.line, el.tag, el.visit], { autoAlpha: 0 });
    gsap.set($$('.pv__ch', el.name), { yPercent: 110 });
    gsap.set([el.close, el.nav, el.hint], { autoAlpha: 0 });
    sfx && sfx.whoosh(-0.5, 0.5, 0.1, 1.3);
    sfx && sfx.open && sfx.open();
    items.forEach((o) => { if (o !== it) gsap.to(o.u.uAlpha, { value: 0, duration: 0.6, ease: 'power2.out', overwrite: true }); });
    gsap.to(root, { '--pf-dim': 1, duration: 0.6, ease: 'power2.out' });
    gsap.timeline({ onComplete: () => { st.busy = false; } })
      .to(it.u.uProg, { value: 1, duration: 1.7, ease: 'power3.inOut' }, 0)
      .to(el.shade, { autoAlpha: 1, duration: 0.9, ease: 'power2.out' }, 0.8)
      .add(textIn(), 1.05)
      .to([el.close, el.nav, el.hint], { autoAlpha: 1, duration: 0.7, ease: 'power2.out', stagger: 0.08 }, 1.25)
      .add(() => startPan(it), 1.7);
    gsap.delayedCall(0.05, () => el.close.focus({ preventScroll: true }));
    if (!fromHistory) history.pushState({ pv: k }, '');
    fromHistory = false;
    return true;
  }

  function close(viaHistory = false) {
    if (st.open < 0 || st.busy) return;
    const it = items[st.open];
    st.busy = true;
    st.guard = performance.now() + 900;
    holdY();
    if (panTw) { panTw.kill(); panTw = null; }
    sfx && sfx.whoosh(0.5, -0.5, 0.08, 1.1);
    // si richiude al centro del riquadro se si è arrivati scorrendo tra i lavori
    const tl = gsap.timeline({ onComplete: () => {
      pv.hidden = true;
      cv.classList.remove('is-top');
      document.body.classList.remove('pv-open');
      st.open = -1; st.busy = false;
      syncVideos();
      it.u.uPan.value = 0;
      const lenis = getLenis && getLenis();
      if (lenis) lenis.start();
      (it.a || lastFocus) && (it.a || lastFocus).focus({ preventScroll: true });
    } });
    tl.add(textOut(), 0)
      .to([el.close, el.nav, el.hint, el.shade], { autoAlpha: 0, duration: 0.45, ease: 'power2.in' }, 0)
      .to(it.u.uPan, { value: 0, duration: 0.8, ease: 'power2.inOut' }, 0)
      .to(it.u.uProg, { value: 0, duration: 1.35, ease: 'power3.inOut' }, 0.3)
      .add(() => items.forEach((o) => { if (o !== it) gsap.to(o.u.uAlpha, { value: 1, duration: 0.8, ease: 'power2.out', overwrite: true }); }), 1.0)
      .to(root, { '--pf-dim': 0, duration: 0.8, ease: 'power2.out' }, 1.0);
    if (!viaHistory && history.state && history.state.pv !== undefined) { ignorePop = true; history.back(); }
  }

  function go(dir) {
    if (st.open < 0 || st.busy) return;
    const a = items[st.open], b = items[(st.open + dir + N) % N];
    if (!b.tex) return;
    st.busy = true;
    if (panTw) { panTw.kill(); panTw = null; }
    sfx && sfx.stretch && sfx.stretch(b.k);
    sfx && sfx.whoosh(dir > 0 ? 0.6 : -0.6, dir > 0 ? -0.6 : 0.6, 0.07, 0.9);
    a.u.uTex2.value = b.tex;
    a.u.uImg2.value.copy(b.u.uImg.value);
    a.u.uMixDir.value = dir;
    a.u.uMix.value = 0;
    const lenis = getLenis && getLenis();
    gsap.timeline({ onComplete: () => {
      // il piano del nuovo lavoro prende il posto di quello attuale, già aperto
      b.u.uProg.value = 1; b.u.uAlpha.value = 1; b.u.uClick.value.set(0.5, 0.5); b.u.uPan.value = a.u.uPan.value;
      setTop(b);
      a.u.uProg.value = 0; a.u.uMix.value = 0; a.u.uAlpha.value = 0; a.u.uPan.value = 0;
      st.open = b.k;
      syncVideos();
      // sotto, la pagina si sposta sul lavoro nuovo: chiudendo si torna lì
      if (lenis) {
        const r = b.media.getBoundingClientRect();
        const y = space ? Math.round(space.yOf(b.k)) : Math.round(window.scrollY + r.top + r.height / 2 - window.innerHeight / 2);
        lenis.scrollTo(y, { immediate: true, force: true });
        window.scrollTo(0, y);
        st.y = y;
      }
      history.replaceState({ pv: b.k }, '');
      st.busy = false;
      startPan(b);
    } })
      .add(textOut(), 0)
      .to(a.u.uPan, { value: 0, duration: 0.6, ease: 'power2.inOut' }, 0)
      .to(a.u.uMix, { value: 1, duration: 1.25, ease: 'power3.inOut' }, 0.1)
      .add(() => fill(b), 0.55)
      .add(() => { textIn(); }, 0.62);
  }

  // comandi della scheda: chiudi, precedente, successivo; rotella o dito: un gesto, un lavoro; Esc e frecce
  el.close.addEventListener('click', () => close());
  el.prev.addEventListener('click', () => go(-1));
  el.next.addEventListener('click', () => go(1));
  let ignorePop = false;
  window.addEventListener('popstate', () => {
    st.guard = Math.max(st.guard, performance.now() + 900);
    holdY();
    if (ignorePop) { ignorePop = false; return; }
    if (st.open >= 0) close(true);
  });
  let wAcc = 0, wLast = 0, wLock = 0;
  pv.addEventListener('wheel', (e) => {
    e.preventDefault();
    const now = performance.now();
    if (now - wLast > 220) wAcc = 0;
    wLast = now;
    if (now < wLock || st.busy) return;
    wAcc += e.deltaY + e.deltaX;
    if (Math.abs(wAcc) > 30) { go(Math.sign(wAcc)); wAcc = 0; wLock = now + 1400; }
  }, { passive: false });
  let tx0 = null, ty0 = 0;
  pv.addEventListener('touchstart', (e) => { tx0 = e.touches[0].clientX; ty0 = e.touches[0].clientY; }, { passive: true });
  pv.addEventListener('touchmove', (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false });
  pv.addEventListener('touchend', (e) => {
    if (tx0 === null) return;
    const t = e.changedTouches[0], dx = tx0 - t.clientX, dy = ty0 - t.clientY;
    tx0 = null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 40) return;
    go(Math.sign(Math.abs(dx) > Math.abs(dy) ? dx : dy));
  });
  window.addEventListener('keydown', (e) => {
    if (st.open < 0) return;
    if (e.key === 'Escape') { e.preventDefault(); close(); }
    else if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === 'PageDown') { e.preventDefault(); go(1); }
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp' || e.key === 'PageUp') { e.preventDefault(); go(-1); }
    else if (e.key === 'Tab') {
      // il focus resta dentro la scheda
      const f = $$('button, a', pv).filter((x) => x.offsetParent !== null);
      const i = f.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
    }
  });

  // click sul lavoro: invece di uscire dal sito, il lavoro si apre qui (con Ctrl o Cmd resta il link vero)
  items.forEach((it) => it.a.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button > 0 || !it.tex) return;
    e.preventDefault();
    const kb = e.detail === 0; // da tastiera: si apre dal centro
    open(it.k, kb ? undefined : e.clientX, kb ? undefined : e.clientY);
  }));

  return {
    isOpen: () => st.open >= 0,
    active: () => st.active,
    open, close,
  };
}
