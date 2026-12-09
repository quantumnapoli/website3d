import { t as tx } from './i18n.js';
// Two Buttons — i due mondi paralleli: tenendo premuto su un volto della hero, il volto si scompone ed escono i ricordi.
// Massimo è la mente, il codice, tutto il resto: screenshot veri del codice del sito e della libreria di effetti.
// Guglielmo è la strategia: l'indice dei progetti, i documenti di concept e storyboard, le schermate dei progetti.
// Le immagini (media/mem/, già un po' rovinate) si sciolgono una nell'altra con un fronte liquido (morph della serie
// 087–091), mentre altre scorrono in primo piano; tutto passa per uno shader "ricordo": grana, canali sfasati,
// strappi orizzontali, sfarfallio, colori virati verso il tema. Il mondo si apre come una macchia viva che nasce dal
// punto premuto e dura finché si tiene premuto; lasciando, i ricordi rientrano nel volto.

const SETS = ['m', 'g'].map((p) => Array.from({ length: 16 }, (_, k) => `media/mem/${p}${String(k + 1).padStart(2, '0')}.webp`));
const IMG_ASPECT = 1200 / 750;
const WORLDS = [
  { k: '01', name: 'Massimo', line: tx('La mente. Il codice. Tutto il resto.') },
  { k: '02', name: 'Guglielmo', line: tx('La strategia.') },
];

const GLSL_COMMON = /* glsl */`
uniform float uTime, uOpen, uGlitch, uFade, uDpr, uSeed;
uniform vec2 uRes, uC; uniform vec3 uTint;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
// punto dello schermo in px CSS (origine in alto a sinistra)
vec2 fragPx(){ return vec2(gl_FragCoord.x, uRes.y * uDpr - gl_FragCoord.y) / uDpr; }
// macchia che si apre dal punto premuto, con il bordo vivo
float reveal(vec2 q, out float rim){
  vec2 d = q - uC; float r = length(d), a = atan(d.y, d.x);
  float R = uOpen * length(uRes) * 1.08;
  float edge = R * (1. + .07 * (noise(vec2(a * 2.5 + uSeed, uTime * 1.7)) - .5) + .04 * (noise(vec2(a * 9., uTime * 4.)) - .5));
  rim = exp(-pow((r - edge) / 2.5, 2.)) * step(.002, uOpen) * (1. - step(.999, uOpen));
  return 1. - smoothstep(edge - 1.5, edge + 1.5, r);
}
// strappi: bande orizzontali che scattano di lato
vec2 tear(vec2 uv){
  float band = floor(uv.y * 46.); float r = hash(vec2(band, floor(uTime * 13.) + uSeed));
  uv.x += step(.95 - uGlitch * .25, r) * (r - .88) * (.12 + uGlitch * .5);
  return uv;
}
vec3 chroma(sampler2D t, vec2 uv, float ca){
  return vec3(texture2D(t, uv + vec2(ca, 0.)).r, texture2D(t, uv).g, texture2D(t, uv - vec2(ca, ca * .4)).b);
}
// il "ricordo": virato verso il colore del tema, grana, sfarfallio
vec3 memo(vec3 col, vec2 q){
  float l = dot(col, vec3(.299, .587, .114));
  col = mix(col, mix(vec3(.02, .02, .05), uTint * 1.25 + .06, l), .26);
  col += (hash(q + fract(uTime * 37.) * 311.) - .5) * .13;
  col *= .9 + .1 * hash(vec2(floor(uTime * 18.), 7.));
  return col;
}`;

const VERT = /* glsl */`varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;

// sfondo: due immagini che si sciolgono una nell'altra
const BG_FRAG = GLSL_COMMON + /* glsl */`
uniform sampler2D uA, uB; uniform float uMix, uZoom; uniform vec2 uS;
varying vec2 vUv;
vec2 cov(vec2 uv, float z){ return (uv - .5) * uS / z + .5; }
void main(){
  vec2 q = fragPx();
  vec2 uv = tear(vUv);
  vec2 dn = vec2(noise(uv * 3. + uTime * .25), noise(uv * 3. - uTime * .25 + 9.)) - .5;
  float n = noise(uv * 2.4 + uSeed);
  float m = smoothstep(n - .18, n + .18, uMix * 1.36 - .18);
  float ca = .0025 + uGlitch * .012;
  vec3 a = chroma(uA, cov(uv + dn * .16 * uMix, uZoom), ca);
  vec3 b = chroma(uB, cov(uv - dn * .16 * (1. - uMix), 1. + (uZoom - 1.) * .25), ca);
  vec3 col = mix(a, b, m) * .8;
  col = memo(col, q);
  col *= 1. - .6 * smoothstep(.3, .95, length(vUv - .5) * 1.3);
  float rim; float mk = reveal(q, rim);
  col = mix(col, vec3(1.), rim * .9);
  gl_FragColor = vec4(col, max(mk, rim) * uFade);
  #ifdef LINEAR_OUT
  gl_FragColor.rgb = pow(max(gl_FragColor.rgb, 0.), vec3(2.2));
  #endif
}`;

// immagini che scorrono in primo piano
const CARD_FRAG = GLSL_COMMON + /* glsl */`
uniform sampler2D uT; uniform float uAlpha;
varying vec2 vUv;
void main(){
  vec2 q = fragPx();
  vec2 uv = tear(vUv);
  vec3 col = memo(chroma(uT, uv, .002 + uGlitch * .01), q);
  float e = smoothstep(0., .015, vUv.x) * smoothstep(0., .015, 1. - vUv.x) * smoothstep(0., .025, vUv.y) * smoothstep(0., .025, 1. - vUv.y);
  float rim; float mk = reveal(q, rim);
  gl_FragColor = vec4(col, uAlpha * e * mk * uFade);
  #ifdef LINEAR_OUT
  gl_FragColor.rgb = pow(max(gl_FragColor.rgb, 0.), vec3(2.2));
  #endif
}`;

// sotto i ricordi, dentro lo schermo: quello che lo schermo mostrava prima (il codice, lo storyboard)
const BASE_FRAG = /* glsl */`
uniform sampler2D uBase; uniform float uGlitch, uTime;
varying vec2 vUv;
void main(){
  vec2 uv = vUv;
  uv.x += (fract(sin(floor(uv.y * 40.) * 91.7 + floor(uTime * 12.)) * 4375.85) - .5) * uGlitch * .03;
  gl_FragColor = vec4(texture2D(uBase, uv).rgb, 1.);
}`;

// Con "renderer" (quello del loft) i ricordi non aprono più una finestra a tutto schermo: si disegnano in una texture
// (target) che il loft mette sullo schermo premuto. Senza, resta il comportamento originale a tutto schermo.
export function createWorlds({ THREE, gsap, sfx, isMobile, reducedMotion, getTheme, onCover, onClose, webgl = true, music = null, renderer: shared = null }) {
  const $ = (s, r = document) => r.querySelector(s);
  const root = $('.world'), cv = $('.world__cv'), ui = $('.world__ui');
  let W = 0, H = 0, dpr = 1;
  let renderer = null, scene, cam, bg, cards = [], target = null, base = null;
  const inScreen = !!shared;
  const defines = inScreen ? { LINEAR_OUT: 1 } : {};
  const tex = [[], []], ready = [new Set(), new Set()];
  let open = -1, closing = false, raf = 0, last = 0, T = 0, snd = null, covered = false, deck = null;
  const st = { open: 0, emerge: 0, glitch: 0, mix: 0, punch: 0, cx: 0, cy: 0, mx: 0.5, my: 0.5, pmx: 0.5, pmy: 0.5 };
  let cur = 0, nxt = 1, nextCut = 0, morphing = false;
  const fallback = !webgl;

  const hex = (h) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16) / 255);

  /* ---------- caricamento (in anticipo, appena la hero è pronta) ---------- */
  let loader = null;
  function preload(i) {
    if (fallback) { SETS[i].forEach((u) => { const im = new Image(); im.src = u; }); return; }
    init();
    if (tex[i].length) return;
    loader = loader || new THREE.TextureLoader();
    SETS[i].forEach((u, k) => {
      tex[i][k] = loader.load(u, () => ready[i].add(k));
      tex[i][k].minFilter = THREE.LinearFilter; tex[i][k].generateMipmaps = false;
    });
  }
  const pick = (i, not = -1) => {
    const ok = [...ready[i]].filter((k) => k !== not);
    return ok.length ? ok[(Math.random() * ok.length) | 0] : 0;
  };

  /* ---------- scena ---------- */
  function uniformsCommon() {
    return {
      uTime: { value: 0 }, uOpen: { value: 0 }, uGlitch: { value: 0 }, uFade: { value: 1 }, uDpr: { value: 1 }, uSeed: { value: Math.random() * 10 },
      uRes: { value: new THREE.Vector2(1, 1) }, uC: { value: new THREE.Vector2() }, uTint: { value: new THREE.Vector3(0.3, 0.4, 1) },
    };
  }
  function init() {
    if (renderer || fallback) return;
    if (inScreen) {
      renderer = shared;
      target = new THREE.WebGLRenderTarget(1280, 800, { type: THREE.HalfFloatType, depthBuffer: false });
    } else {
      renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: false, alpha: true, premultipliedAlpha: false, powerPreference: 'high-performance' });
      renderer.setClearColor(0x000000, 0);
    }
    scene = new THREE.Scene();
    if (inScreen) {
      base = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: BASE_FRAG, depthTest: false, depthWrite: false, uniforms: { uBase: { value: null }, uGlitch: { value: 0 }, uTime: { value: 0 } } }));
      base.renderOrder = -1;
      scene.add(base);
    }
    cam = new THREE.OrthographicCamera(-1, 1, 1, -1, -10, 10);
    bg = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: BG_FRAG, transparent: true, depthTest: false, depthWrite: false, defines,
      uniforms: { ...uniformsCommon(), uA: { value: null }, uB: { value: null }, uMix: { value: 0 }, uZoom: { value: 1 }, uS: { value: new THREE.Vector2(1, 1) } },
    }));
    bg.renderOrder = 0;
    scene.add(bg);
    const n = isMobile ? 3 : 5;
    for (let k = 0; k < n; k++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
        vertexShader: VERT, fragmentShader: CARD_FRAG, transparent: true, depthTest: false, depthWrite: false, defines,
        uniforms: { ...uniformsCommon(), uT: { value: null }, uAlpha: { value: 0 } },
      }));
      m.renderOrder = 1 + k;
      scene.add(m);
      cards.push({ m, x: 0, y: 0, w: 0, v: 0, d: 0, img: 0, born: 0 });
    }
    resize();
  }
  function resize() {
    if (inScreen) { if (!target) return; W = target.width; H = target.height; dpr = 1; }
    else {
      W = window.innerWidth; H = window.innerHeight;
      if (fallback || !renderer) return;
      dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 1.75);
      renderer.setPixelRatio(dpr); renderer.setSize(W, H, false);
    }
    cam.left = -W / 2; cam.right = W / 2; cam.top = H / 2; cam.bottom = -H / 2; cam.updateProjectionMatrix();
    bg.scale.set(W, H, 1);
    if (base) base.scale.set(W, H, 1);
    const as = W / H;
    bg.material.uniforms.uS.value.set(as > IMG_ASPECT ? 1 : as / IMG_ASPECT, as > IMG_ASPECT ? IMG_ASPECT / as : 1);
  }
  // una scheda nasce sotto lo schermo (o, all'apertura, già sparsa) e sale a velocità diverse secondo la profondità
  function spawn(c, k, first) {
    c.d = Math.random();
    c.w = W * (isMobile ? 0.5 + c.d * 0.3 : 0.17 + c.d * 0.17);
    const h = c.w / IMG_ASPECT;
    const lane = (k + 0.5) / cards.length;
    c.x = (lane - 0.5) * W * 0.9 + (Math.random() - 0.5) * W * 0.12;
    c.y = first ? (Math.random() - 0.5) * H * 1.1 : -H / 2 - h / 2 - Math.random() * H * 0.3;
    c.v = (reducedMotion ? 12 : 70) + c.d * (reducedMotion ? 10 : 170);
    c.img = pick(open, cur);
    c.m.material.uniforms.uT.value = tex[open][c.img];
    c.born = T;
  }

  function cut(beat = 0, scratch = true) {
    // nuova immagine: il fronte liquido scioglie quella attuale nella successiva, con uno strappo e uno scratch.
    // Con la musica il taglio cade sul battito e il morph dura meno del battito
    nxt = pick(open, cur);
    const u = bg.material.uniforms;
    u.uB.value = tex[open][nxt];
    morphing = true;
    gsap.killTweensOf(st, 'mix');
    gsap.fromTo(st, { mix: 0 }, { mix: 1, duration: reducedMotion ? 0.8 : beat ? Math.min(0.42, beat * 0.75) : 0.42, ease: 'power2.inOut', onComplete: () => {
      cur = nxt; u.uA.value = tex[open][cur]; st.mix = 0; morphing = false;
    } });
    if (!reducedMotion) gsap.fromTo(st, { glitch: 1 }, { glitch: 0, duration: 0.35, ease: 'power2.out' });
    if (beat && !reducedMotion) gsap.fromTo(st, { punch: scratch ? 1 : 0.55 }, { punch: 0, duration: beat * 0.9, ease: 'power3.out' });
    if (snd && scratch) snd.cut();
  }
  // un battito del deck dei ricordi: un taglio per battito, lo scratch sul primo di ogni battuta
  function onBeat(k, beatDur) {
    if (open < 0 || closing || fallback || T < 0.5 || ready[open].size < 2) return;
    if (morphing && beatDur < 0.45 && k % 2) return;
    cut(beatDur, k % 4 === 0);
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
    draw(dt);
  }
  const prevClear = new THREE.Color();
  function draw(dt) {
    T += dt;
    st.pmx += (st.mx - st.pmx) * (1 - Math.exp(-dt * 3)); st.pmy += (st.my - st.pmy) * (1 - Math.exp(-dt * 3));
    if ((!deck || reducedMotion) && !closing && T >= nextCut && ready[open].size > 1) { nextCut = T + (reducedMotion ? 2.2 : 0.62 + Math.random() * 0.3); cut(); }
    const tint = hex(getTheme().c1);
    const setCommon = (u) => {
      u.uTime.value = T; u.uOpen.value = st.open; u.uGlitch.value = st.glitch; u.uDpr.value = dpr;
      u.uRes.value.set(W, H); u.uC.value.set(st.cx, st.cy); u.uTint.value.set(...tint);
    };
    const bu = bg.material.uniforms;
    setCommon(bu);
    bu.uMix.value = st.mix;
    bu.uZoom.value = 1.04 + ((T * 0.03) % 0.12) - st.punch * 0.035;
    bg.position.set((st.pmx - 0.5) * -16, (st.pmy - 0.5) * 12, 0);
    const e = st.emerge;
    cards.forEach((c, k) => {
      c.y += c.v * dt;
      const h = c.w / IMG_ASPECT;
      if (c.y - h / 2 > H / 2 + 20) spawn(c, k, false);
      const u = c.m.material.uniforms;
      setCommon(u);
      // nascono dal punto premuto e si allargano al loro posto; parallasse col puntatore
      const px = c.x + (st.pmx - 0.5) * -60 * (0.3 + c.d), py = c.y + (st.pmy - 0.5) * 40 * (0.3 + c.d);
      const fx = st.cx - W / 2, fy = H / 2 - st.cy;
      c.m.position.set(fx + (px - fx) * e, fy + (py - fy) * e, 0);
      const sc = (0.15 + 0.85 * e) * (1 + st.punch * 0.04 * c.d);
      c.m.scale.set(c.w * sc, h * sc, 1);
      const age = T - c.born;
      u.uAlpha.value = Math.min(1, age / 0.25) * (0.72 + c.d * 0.28);
    });
    if (base) { base.material.uniforms.uGlitch.value = st.glitch; base.material.uniforms.uTime.value = T; }
    if (!inScreen) { renderer.render(scene, cam); return; }
    // dentro lo schermo: si disegna nel target col renderer del loft, poi si rimette tutto com'era
    const prevT = renderer.getRenderTarget(), prevA = renderer.getClearAlpha(), prevAuto = renderer.autoClear;
    renderer.getClearColor(prevClear);
    renderer.setRenderTarget(target); renderer.setClearColor(0x000000, 1); renderer.autoClear = true;
    renderer.render(scene, cam);
    renderer.setRenderTarget(prevT); renderer.setClearColor(prevClear, prevA); renderer.autoClear = prevAuto;
  }

  /* ---------- fallback senza WebGL: le immagini in sequenza, in scala di grigi ---------- */
  let fbImg = null, fbTimer = 0;
  function fallbackOpen(i) {
    if (!fbImg) { fbImg = document.createElement('img'); fbImg.className = 'world__img'; fbImg.alt = ''; root.prepend(fbImg); }
    let k = 0;
    const show = () => { fbImg.src = SETS[i][k++ % SETS[i].length]; if (snd) snd.cut(); };
    show(); fbTimer = setInterval(show, reducedMotion ? 2200 : 700);
  }

  const onMove = (e) => { st.mx = e.clientX / window.innerWidth; st.my = e.clientY / window.innerHeight; };

  // opts (dentro lo schermo): { base: texture dello schermo, aspect: larghezza/altezza, u, v: punto premuto sullo schermo }
  function openWorld(i, x, y, opts = {}) {
    if (open >= 0) return;
    open = i; closing = false; covered = false;
    preload(i);
    if (inScreen) {
      const a = opts.aspect || 1.6, w = 1280, h = Math.round(w / a);
      if (target.width !== w || target.height !== h) target.setSize(w, h);
      base.material.uniforms.uBase.value = opts.base || null;
      base.visible = !!opts.base;
      x = (opts.u ?? 0.5) * w; y = (1 - (opts.v ?? 0.5)) * h;
    }
    resize();
    const w = WORLDS[i];
    $('.js-world-k', root).textContent = w.k;
    $('.js-world-t', root).textContent = w.name;
    $('.js-world-s', root).textContent = w.line;
    root.setAttribute('aria-label', `${w.name}: ${w.line}`);
    // dentro lo schermo resta solo la didascalia, piccola e senza sfondo: niente finestra sopra il sito
    root.classList.toggle('world--screen', inScreen);
    root.hidden = false; document.body.classList.add('world-open');
    // la musica dei ricordi: Massimo rock, Guglielmo house (music.js); se il suono è spento non parte niente.
    // Con la musica restano fruscio e scratch dei ricordi, senza le loro note (non stonano col pezzo)
    deck = music ? music.memory(i, reducedMotion ? null : onBeat) : null;
    if (deck && !deck.bpm) deck = null;
    snd = sfx.memOpen ? sfx.memOpen(getTheme().key, !!deck) : null;
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('resize', resize);
    gsap.fromTo(ui.children, { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.7, ease: 'power3.out', stagger: 0.07, delay: reducedMotion ? 0 : 0.7, overwrite: true });
    if (fallback) {
      gsap.fromTo(root, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.4 });
      fallbackOpen(i);
      return;
    }
    st.cx = x; st.cy = y; st.mx = st.pmx = x / W; st.my = st.pmy = y / H;
    cur = pick(i); nxt = pick(i, cur);
    bg.material.uniforms.uA.value = tex[i][cur]; bg.material.uniforms.uB.value = tex[i][nxt];
    st.mix = 0; T = 0; nextCut = 0.7; last = 0;
    cards.forEach((c, k) => spawn(c, k, true));
    gsap.killTweensOf(st, 'open,emerge');
    gsap.fromTo(st, { open: 0 }, { open: 1, duration: reducedMotion ? 0.2 : 1.15, ease: 'expo.inOut', onComplete: () => { covered = true; onCover && onCover(true); } });
    gsap.fromTo(st, { emerge: 0 }, { emerge: 1, duration: reducedMotion ? 0.2 : 1.3, ease: 'expo.out', delay: reducedMotion ? 0 : 0.15 });
    gsap.fromTo(st, { glitch: 1 }, { glitch: 0.15, duration: 1.2 });
    cancelAnimationFrame(raf);
    if (!inScreen) raf = requestAnimationFrame(frame);
  }

  function close() {
    if (open < 0 || closing) return;
    closing = true;
    if (snd) { snd.stop(); snd = null; }
    if (deck) { deck.stop(); deck = null; }
    if (covered && onCover) onCover(false);
    gsap.to(ui.children, { autoAlpha: 0, duration: 0.25, overwrite: true });
    const end = () => {
      cancelAnimationFrame(raf); clearInterval(fbTimer);
      root.hidden = true;
      closing = false;
      document.body.classList.remove('world-open');
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('resize', resize);
      const was = open; open = -1;
      onClose && onClose(was);
    };
    if (fallback) { gsap.to(root, { autoAlpha: 0, duration: 0.35, onComplete: end }); return; }
    // i ricordi rientrano nel volto
    gsap.killTweensOf(st, 'open,emerge');
    gsap.to(st, { emerge: 0, duration: reducedMotion ? 0.2 : 0.8, ease: 'power3.in' });
    gsap.to(st, { open: 0, duration: reducedMotion ? 0.2 : 0.85, ease: 'expo.inOut', onComplete: end });
    gsap.fromTo(st, { glitch: 0.8 }, { glitch: 0, duration: 0.6 });
  }

  return {
    preload, open: openWorld, close, isOpen: () => open >= 0,
    // dentro lo schermo: il loft chiama step a ogni frame finché i ricordi sono aperti (o si stanno chiudendo)
    step: (dt) => { if (open >= 0 && renderer && !fallback) draw(Math.min(0.05, dt)); },
    get texture() { return target ? target.texture : null; },
  };
}
