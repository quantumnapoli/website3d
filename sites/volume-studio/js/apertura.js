// 1. APERTURA — la hero di 2Buttons: si entra dentro la foto.
// Effetti della libreria riscritti per 2Buttons:
//  - 151 vortice di carte → cilindro: le carte dei lavori arrivano a spirale dal buio e si assestano in un tunnel
//    ellittico attorno alla foto-soglia, che ruota piano;
//  - 126/139 carrellata in avanti: lo scroll è un movimento di macchina, il tunnel si apre e le carte passano ai lati;
//  - 144/154 avvicinamento alla foto: la foto cresce e si ferma all'80%, piatta (niente lente né separazione dei
//    colori); a p = 1 coincide con il riquadro del video del vetro (cornice()), che lo sostituisce nella stessa
//    finestra e si apre a tutto schermo quando il vetro si spacca;
//  - 135/161 parola tra parentesi su un rullo: "Siti che si (guardano · sfogliano · scorrono · attraversano)."
import { sectionGL, sectionProgress, imgTexture, damp } from './util.js';

const CARTE = ['fold', 'chroma', 'playform', 'modular', 'kinetic', 'caffe', 'hotel', 'materasso', 'sneaker', 'sfera', 'studio-notte'];
const PAROLE = ['si accorgeranno', 'si ricorderanno', 'parleranno'];
export const FOTO_ASP = 16 / 9; // proporzioni del video del vetro (1280×720): foto e video coincidono nel riquadro

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

// riquadro finale della foto, in px. Coincide con la finestra disegnata nel primo fotogramma del video del vetro,
// che a tutto schermo (object-fit: cover) prende il posto della hero senza che si veda il cambio:
//  - desktop: video 1280×720, finestra 1024×576 al centro (80%), raggio 12 px;
//  - telefono: video 720×1280, finestra 576×720 al centro (80% della larghezza, 4:5), raggio 20 px.
export const VIDEO_D = { w: 1280, h: 720, fw: 1024, fh: 576, r: 12 };
export const VIDEO_M = { w: 720, h: 1280, fw: 576, fh: 720, r: 20 };
export const stretto = (W, H, isMobile) => isMobile || W / H < 0.8;
export function cornice(W, H, mobile = W / H < 0.8) {
  const v = mobile ? VIDEO_M : VIDEO_D;
  const s = Math.max(W / v.w, H / v.h);
  return { w: v.fw * s, h: v.fh * s, r: v.r * s };
}
const liscio = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const morbido = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * t * (t * (t * 6 - 15) + 10); };
const mix = (a, b, t) => a + (b - a) * t;
const esce = (t) => 1 - Math.pow(1 - t, 3);

export function init(ctx) {
  const { THREE, gsap, isMobile, reducedMotion, webgl } = ctx;
  const sezione = document.getElementById('apertura');
  if (!sezione) return null;
  const q = (s) => sezione.querySelector(s);
  const sticky = q('.apertura__sticky');
  const canvas = q('.apertura__gl');
  const fallback = q('.apertura__fallback');
  const occhiello = q('.apertura__copy .eyebrow');
  const titolo = q('.apertura__title');
  const sotto = q('.apertura__sub');
  const invito = q('.apertura__hint');

  // tre modi: scena 3D, ripiego piano (senza WebGL: foto in CSS che si apre) e statico (movimento ridotto)
  const modo = reducedMotion ? 'statica' : (webgl ? '3d' : 'piana');
  sezione.classList.add(`apertura--${modo}`);
  const T = costruisciTitolo(titolo);

  if (modo === 'statica') {
    T.em.classList.add('is-fermo');
    titolo.classList.add('is-pronto');
    return { ready: [] };
  }

  /* ---------- stato condiviso ---------- */
  const scroll = sectionProgress(sezione);
  // apri: la fessura della foto; dolly: la camera si assesta; occ/sotto/inv: comparsa dei testi di contorno
  const S = { apri: 0, dolly: 1, iniziata: false, occ: 0, sotto: 0, inv: 0 };
  const puntatore = { x: 0, y: 0, tx: 0, ty: 0, mouse: false };
  const conMouse = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (conMouse) {
    window.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      puntatore.tx = (e.clientX / window.innerWidth) * 2 - 1;
      puntatore.ty = (e.clientY / window.innerHeight) * 2 - 1;
      puntatore.mouse = true;
    }, { passive: true });
  }

  /* ---------- titolo che si disperde (la camera ci passa attraverso) ---------- */
  const pezzi = T.pezzi.map((el, i) => ({ el, dx: 0, dy: 0, rit: 0, r1: rnd(i, 1), r2: rnd(i, 2), r3: rnd(i, 3) }));
  let misurato = false;
  function misuraPezzi() {
    pezzi.forEach((o) => { o.el.style.transform = ''; });
    const r0 = sticky.getBoundingClientRect();
    const cx = r0.left + r0.width / 2, cy = r0.top + r0.height / 2;
    let max = 1;
    pezzi.forEach((o) => {
      const r = o.el.getBoundingClientRect();
      o.dx = r.left + r.width / 2 - cx;
      o.dy = r.top + r.height / 2 - cy;
      max = Math.max(max, Math.hypot(o.dx, o.dy));
    });
    // le lettere al centro restano un attimo di più: la camera le attraversa per ultime
    pezzi.forEach((o) => { o.rit = (1 - Math.hypot(o.dx, o.dy) / max) * 0.1; });
    misurato = true;
    ultimaP = -1;
  }
  let ultimaP = -1;
  function aggiornaDom(p) {
    const chiave = p + S.occ * 3 + S.sotto * 7 + S.inv * 11;
    if (Math.abs(chiave - ultimaP) < 0.0004) return;
    ultimaP = chiave;
    const via = liscio(0.0, 0.13, p);
    occhiello.style.opacity = ((1 - via) * S.occ).toFixed(3);
    occhiello.style.transform = `translate3d(0, ${(-26 * via + (1 - S.occ) * 14).toFixed(1)}px, 0)`;
    sotto.style.opacity = ((1 - via) * S.sotto).toFixed(3);
    sotto.style.transform = `translate3d(0, ${(18 * via + (1 - S.sotto) * 16).toFixed(1)}px, 0)`;
    invito.style.opacity = ((1 - liscio(0, 0.05, p)) * S.inv).toFixed(3);
    sticky.style.setProperty('--vign', ((1 - liscio(0.02, 0.3, p)) * S.occ).toFixed(3));
    if (!misurato) return;
    titolo.style.visibility = p > 0.5 ? 'hidden' : '';
    for (let i = 0; i < pezzi.length; i++) {
      const o = pezzi[i];
      const k = liscio(0.012 + o.rit, 0.33 + o.rit, p);
      if (k <= 0) { o.el.style.transform = ''; o.el.style.opacity = ''; continue; }
      const tx = o.dx * k * 1.5 + o.r1 * 70 * k;
      const ty = o.dy * k * 1.5 + o.r2 * 60 * k;
      const s = 1 + k * 2.1;
      o.el.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) rotate(${(o.r3 * 40 * k).toFixed(2)}deg) scale(${s.toFixed(3)})`;
      o.el.style.opacity = Math.pow(1 - k, 1.8).toFixed(3);
    }
  }
  window.addEventListener('resize', () => { if (misurato && scroll.p < 0.01) misuraPezzi(); });

  /* ---------- ingresso (all'evento volume:ready, mentre il sipario si alza) ---------- */
  gsap.set(T.interni, { yPercent: 118, rotate: 7 });
  const passo = () => T.voci[0].offsetHeight + parseFloat(getComputedStyle(titolo).fontSize) * 0.8;
  gsap.set(T.nastro, { y: passo() });
  function avviaIntro() {
    if (S.iniziata) return;
    S.iniziata = true;
    const larghe = T.voci.map((v) => v.offsetWidth);
    gsap.set(T.nastro, { y: passo() });
    gsap.set(T.em, { width: larghe[0] });
    const tl = gsap.timeline({ delay: 0.15 });
    tl.to(S, { apri: 1, duration: 1.7, ease: 'expo.inOut' }, 0.15)
      .to(S, { dolly: 0, duration: 2.8, ease: 'expo.out' }, 0.25)
      .to(T.interni, { yPercent: 0, rotate: 0, duration: 1.2, ease: 'expo.out', stagger: 0.035 }, 0.55)
      .to(T.nastro, { y: 0, duration: 1, ease: 'expo.out' }, 0.85)
      .to(S, { occ: 1, duration: 1, ease: 'power2.out' }, 0.5);
    // il rullo: si accorgeranno → si ricorderanno → parleranno
    for (let k = 1; k < PAROLE.length; k++) {
      const at = 1.35 + (k - 1) * 0.62;
      const ultimo = k === PAROLE.length - 1;
      tl.to(T.nastro, { y: () => -k * passo(), duration: ultimo ? 0.95 : 0.55, ease: ultimo ? 'back.out(1.5)' : 'expo.inOut' }, at)
        .to(T.em, { width: larghe[k], duration: ultimo ? 0.7 : 0.55, ease: 'expo.inOut' }, at);
    }
    tl.add(() => {
      T.em.classList.add('is-fermo');
      gsap.set(T.nastro, { clearProps: 'transform' });
      T.em.style.width = '';
      titolo.classList.add('is-pronto');
      misuraPezzi();
      aggiornaDom(scroll.p);
    })
      .to(S, { sotto: 1, duration: 1, ease: 'power2.out' }, 2.1)
      .to(S, { inv: 1, duration: 1, ease: 'power2.out' }, 2.3);
  }
  document.addEventListener('volume:ready', () => setTimeout(avviaIntro, 120), { once: true });
  setTimeout(avviaIntro, 9000); // salvagente se il loader non arriva

  // DOM a ogni frame (indipendente dal WebGL)
  gsap.ticker.add(() => aggiornaDom(scroll.p));

  if (modo === 'piana') {
    avviaPiana();
    return { ready: [] };
  }
  return { ready: avviaScena() };

  /* =====================================================================================
     RIPIEGO SENZA WEBGL: la foto in CSS si apre da una fessura e cresce a tutto schermo
     ===================================================================================== */
  function avviaPiana() {
    const velo = fallback;
    let ultima = -1;
    gsap.ticker.add(() => {
      const p = scroll.p;
      const key = p + S.apri * 10;
      if (key === ultima) return;
      ultima = key;
      const W = sticky.clientWidth, H = sticky.clientHeight;
      const e = morbido(0.03, 0.97, p);
      const w0 = W >= H ? Math.min(W * 0.46, H * 0.5 * FOTO_ASP) : W * 0.8;
      const h0 = W >= H ? w0 / FOTO_ASP : Math.min(w0 / 0.78, H * 0.5);
      const fin = cornice(W, H, isMobile || W / H < 0.8);
      const w = mix(w0, fin.w, e), h = mix(h0, fin.h, e) * Math.max(S.apri, liscio(0.2, 0.6, p));
      const r = mix(18, fin.r, liscio(0.55, 0.92, p));
      velo.style.clipPath = `inset(${((H - h) / 2).toFixed(1)}px ${((W - w) / 2).toFixed(1)}px round ${r.toFixed(1)}px)`;
      velo.style.setProperty('--velo', (0.7 * (1 - liscio(0.08, 0.6, p))).toFixed(3));
    });
  }

  /* =====================================================================================
     SCENA 3D
     ===================================================================================== */
  function avviaScena() {
    const gl = sectionGL({ canvas, section: sezione });
    const renderer = gl.renderer;
    const scena = new THREE.Scene();
    const FOV = 40;
    const TAN = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    const D0 = 4.6; // distanza camera-foto all'inizio
    const DF = 2.0; // distanza finale: la foto coincide con lo schermo
    const camera = new THREE.PerspectiveCamera(FOV, 1, 0.05, 90);
    camera.position.set(0, 0, D0);

    const NOTTE = new THREE.Color('#0B0B0D');
    const ORO = new THREE.Color('#E9B872');

    /* ---------- impaginazione per formato ---------- */
    const L = { asp: 1, w0: 1, h0: 1, Rx: 1, Ry: 1, mobile: isMobile, wPx: 1, hPx: 1 };
    function impagina(w, h) {
      L.wPx = w; L.hPx = h;
      L.asp = w / h;
      camera.aspect = L.asp;
      camera.updateProjectionMatrix();
      L.mobile = isMobile || L.asp < 0.8;
      // frazione dello schermo occupata dalla foto all'inizio
      if (!L.mobile) {
        L.a0 = Math.min(0.46, (0.5 * FOTO_ASP) / L.asp); // larghezza
        L.b0 = (L.a0 * L.asp) / FOTO_ASP; // altezza: la foto intera, 16:9
      } else {
        L.a0 = 0.8;
        L.b0 = Math.min((0.8 * L.asp) / 0.78, 0.5); // finestra verticale, circa 4:5
      }
      const vh = 2 * D0 * TAN, vw = vh * L.asp;
      const hw = (L.a0 * vw) / 2, hh = (L.b0 * vh) / 2;
      if (!L.mobile) {
        L.Rx = hw * 1.42 + 0.16;
        L.Ry = hh * 1.9 + 0.16;
      } else {
        // tunnel stretto: le carte di lato restano a cavallo del bordo dello schermo
        L.Rx = Math.min(hw * 1.25 + 0.12, (vw / 2) * 0.98);
        L.Ry = hh * 1.42 + 0.16;
      }
      // frazione dello schermo occupata dalla foto a fine corsa (90%)
      const fin = cornice(w, h, L.mobile);
      L.aF = fin.w / w; L.bF = fin.h / h; L.rF = fin.r;
    }

    /* ---------- foto-soglia: piano suddiviso con lente a barile ---------- */
    let fotoAsp = FOTO_ASP; // proporzioni reali della foto caricata (16:9 su desktop, verticale sul telefono)
    const fotoU = {
      uMap: { value: null },
      uScala: { value: new THREE.Vector2(1, 1) },
      uFuoco: { value: new THREE.Vector2(0.5, 0.5) },
      uDimPx: { value: new THREE.Vector2(1, 1) },
      uRaggio: { value: 18 },
      uApri: { value: 0 },
      uCurva: { value: 0 },
      uScuro: { value: 0.7 },
      uOro: { value: ORO },
    };
    const fotoMat = new THREE.ShaderMaterial({
      uniforms: fotoU,
      transparent: true,
      depthWrite: true,
      vertexShader: /* glsl */ `
        uniform float uCurva;
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec3 p = position;
          vec2 q = uv - 0.5;
          // il centro si gonfia verso la camera, gli angoli restano fermi (154)
          p.z += uCurva * 0.32 * max(0.0, 1.0 - dot(q, q) * 2.0);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        uniform sampler2D uMap;
        uniform vec2 uScala;
        uniform vec2 uFuoco;
        uniform vec2 uDimPx;
        uniform float uRaggio;
        uniform float uApri;
        uniform float uCurva;
        uniform float uScuro;
        uniform vec3 uOro;
        varying vec2 vUv;
        float scatola(vec2 p, vec2 b, float r) {
          vec2 d = abs(p) - b + r;
          return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - r;
        }
        vec3 foto(vec2 uv) { return texture2D(uMap, clamp(uv, 0.0005, 0.9995)).rgb; }
        void main() {
          vec2 q = vUv - 0.5;
          // apertura a fessura (ingresso): resta visibile una banda alta uApri
          vec2 px = q * uDimPx;
          vec2 meta = uDimPx * 0.5 * vec2(1.0, max(uApri, 0.0005));
          float d = scatola(px, meta, min(uRaggio, meta.y));
          float aa = max(fwidth(d), 0.0001);
          float a = 1.0 - smoothstep(-aa, aa, d);
          if (a < 0.002) discard;
          // lente a barile: il centro si ingrandisce, gli angoli restano fermi
          float r2 = dot(q, q) * 2.0;
          vec2 qb = q * (1.0 - uCurva * 0.3 * (1.0 - r2));
          vec2 uv = uFuoco + qb * uScala;
          vec2 ab = q * uCurva * 0.045 * r2 * uScala;
          vec3 c = vec3(foto(uv + ab).r, foto(uv).g, foto(uv - ab).b);
          // bordo che si scurisce come in un grandangolo
          c *= 1.0 - uCurva * 0.55 * smoothstep(0.2, 0.72, length(q) * 1.41);
          // luce calda dall'apertura nel cemento mentre ci si entra
          vec2 img = uv;
          float sole = smoothstep(0.42, 0.0, distance(img * vec2(1.6, 1.0), vec2(0.66 * 1.6, 0.52)));
          c += uOro * uCurva * 0.32 * sole;
          // velo scuro per leggere il titolo (più denso al centro), che a fine corsa sparisce
          float centro = smoothstep(0.62, 0.0, length(q * vec2(1.0, 1.35)));
          c *= 1.0 - uScuro * (0.82 + 0.18 * centro);
          // la fessura d'ingresso è una lama di luce dorata
          float lama = pow(1.0 - clamp(uApri, 0.0, 1.0), 1.4);
          float filo = exp(-abs(px.y) / max(2.0, meta.y * 0.35));
          c = mix(c, uOro * (0.9 + 1.4 * filo), lama * (0.35 + 0.65 * filo));
          gl_FragColor = vec4(c, a);
          #include <colorspace_fragment>
        }`,
    });
    const foto = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, L.mobile ? 32 : 56, L.mobile ? 24 : 32), fotoMat);
    foto.renderOrder = 2;
    scena.add(foto);

    /* ---------- alone dorato dietro la foto ---------- */
    const aloneMat = new THREE.ShaderMaterial({
      uniforms: { uOro: { value: ORO }, uA: { value: 0 } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: /* glsl */ `
        uniform vec3 uOro; uniform float uA; varying vec2 vUv;
        void main() {
          float d = length((vUv - 0.5) * 2.0);
          float a = pow(max(0.0, 1.0 - d), 2.2) * uA;
          gl_FragColor = vec4(uOro, a);
          #include <colorspace_fragment>
        }`,
    });
    const alone = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), aloneMat);
    alone.position.z = -0.6;
    alone.renderOrder = 1;
    scena.add(alone);

    /* ---------- carte: una geometria istanziata, un atlas con gli 11 lavori ---------- */
    const N = L.mobile ? 8 : 26;
    const COL = 4, RIG = 3, CW = 300, CH = 400, M = 10;
    const AW = COL * (CW + 2 * M), AH = RIG * (CH + 2 * M);
    const ALT = L.mobile ? 0.52 : 0.6; // altezza della carta in unità di scena
    const geo = new THREE.PlaneGeometry(0.75, 1);
    const aCella = new THREE.InstancedBufferAttribute(new Float32Array(N * 2), 2);
    const aFx = new THREE.InstancedBufferAttribute(new Float32Array(N * 2), 2);
    aCella.setUsage(THREE.DynamicDrawUsage);
    aFx.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('aCella', aCella);
    geo.setAttribute('aFx', aFx);
    const carteMat = new THREE.ShaderMaterial({
      uniforms: {
        uAtlas: { value: null },
        uCella: { value: new THREE.Vector2(CW / AW, CH / AH) },
        uNotte: { value: NOTTE },
        uOro: { value: ORO },
        uNebbia: { value: new THREE.Vector2(4.6, 15) },
      },
      transparent: true,
      depthWrite: true,
      side: THREE.DoubleSide,
      vertexShader: /* glsl */ `
        attribute vec2 aCella;
        attribute vec2 aFx;
        varying vec2 vUv;
        varying vec2 vCella;
        varying vec2 vFx;
        varying float vProf;
        varying float vCaldo;
        void main() {
          vUv = uv;
          vCella = aCella;
          vFx = aFx;
          vec4 mondo = modelMatrix * instanceMatrix * vec4(position, 1.0);
          vec4 mv = viewMatrix * mondo;
          vProf = -mv.z;
          // luce calda della soglia: le carte vicine alla foto si scaldano
          vec3 c = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
          vCaldo = smoothstep(3.2, 0.9, length(c.xy) + abs(c.z) * 0.35);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `
        uniform sampler2D uAtlas;
        uniform vec2 uCella;
        uniform vec3 uNotte;
        uniform vec3 uOro;
        uniform vec2 uNebbia;
        varying vec2 vUv;
        varying vec2 vCella;
        varying vec2 vFx; // x separazione dei colori, y luce in più
        varying float vProf;
        varying float vCaldo;
        float bordo(vec2 uv) {
          vec2 p = (uv - 0.5) * vec2(0.75, 1.0);
          vec2 q = abs(p) - vec2(0.375, 0.5) + 0.04;
          return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.04;
        }
        vec3 foto(vec2 uv) { return texture2D(uAtlas, vCella + clamp(uv, 0.003, 0.997) * uCella).rgb; }
        void main() {
          vec2 uv = vUv;
          if (!gl_FrontFacing) uv.x = 1.0 - uv.x;
          float d = bordo(uv);
          float aa = max(fwidth(d), 0.0001);
          float a = 1.0 - smoothstep(-aa, aa, d);
          if (a < 0.02) discard;
          vec2 o = vec2(vFx.x, vFx.x * 0.35);
          vec3 c = vec3(foto(uv + o).r, foto(uv).g, foto(uv - o).b);
          // filo chiaro lungo il bordo
          c = mix(c, vec3(1.0), (1.0 - smoothstep(0.0, 0.007, -d)) * 0.28);
          if (!gl_FrontFacing) c *= 0.3;
          c += uOro * (vCaldo * 0.09 + vFx.y);
          // profondità: le carte lontane si spengono nella notte
          c = mix(c, uNotte, smoothstep(uNebbia.x, uNebbia.y, vProf) * 0.96);
          gl_FragColor = vec4(c, a);
          #include <colorspace_fragment>
        }`,
    });
    const carteMesh = new THREE.InstancedMesh(geo, carteMat, N);
    carteMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    carteMesh.frustumCulled = false;
    carteMesh.renderOrder = 0;
    carteMesh.visible = false;
    scena.add(carteMesh);

    const ORO_ANG = 2.399963; // angolo aureo: carte distribuite a spirale nel tunnel
    const carte = [];
    const zDietro = L.mobile ? -2.4 : -2.8, zDavanti = L.mobile ? 1.7 : 2.25;
    for (let i = 0; i < N; i++) {
      const f = i / Math.max(1, N - 1);
      carte.push({
        foto: (i * 5) % CARTE.length,
        // sul telefono le poche carte si dividono il giro in parti uguali; sul desktop spirale ad angolo aureo
        th: L.mobile ? (i / N) * Math.PI * 2 + 0.35 + rnd(i, 4) * 0.12 : i * ORO_ANG + rnd(i, 4) * 0.3,
        z: mix(zDietro, zDavanti, Math.pow(f, 0.9)),
        rr: 1 + rnd(i, 5) * 0.12,
        rit: 0.05 + Math.abs(rnd(i, 6)) * 0.9 + (1 - f) * 0.35,
        giri: 3.6 + Math.abs(rnd(i, 7)) * 2.4,
        lontano: -26 - Math.abs(rnd(i, 8)) * 10,
        rollio: rnd(i, 9) * 5,
        bob: Math.abs(rnd(i, 10)) * 6.28,
        sc: ALT * (0.92 + Math.abs(rnd(i, 11)) * 0.22),
      });
    }
    const celle = new Float32Array(N * 2);
    carte.forEach((c, i) => {
      const cx = c.foto % COL, cy = Math.floor(c.foto / COL);
      celle[i * 2] = (cx * (CW + 2 * M) + M) / AW;
      celle[i * 2 + 1] = 1 - (cy * (CH + 2 * M) + M + CH) / AH;
    });

    /* ---------- polvere dorata sospesa davanti alla soglia ---------- */
    const NP = L.mobile ? 70 : 220;
    const semi = new Float32Array(NP * 4);
    for (let i = 0; i < NP; i++) {
      semi[i * 4] = rnd(i, 21) * 3.4;
      semi[i * 4 + 1] = rnd(i, 22) * 2.2;
      semi[i * 4 + 2] = mix(-1.5, 3.4, Math.abs(rnd(i, 23)));
      semi[i * 4 + 3] = Math.abs(rnd(i, 24));
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NP * 3), 3));
    pGeo.setAttribute('aSeme', new THREE.BufferAttribute(semi, 4));
    const pMat = new THREE.ShaderMaterial({
      uniforms: { uT: { value: 0 }, uA: { value: 0 }, uPx: { value: 1 }, uOro: { value: ORO } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */ `
        attribute vec4 aSeme;
        uniform float uT;
        uniform float uPx;
        varying float vA;
        void main() {
          vec3 p = aSeme.xyz;
          p.y = mod(p.y + uT * (0.03 + aSeme.w * 0.05) + 1.1, 2.2) - 1.1;
          p.x += sin(uT * 0.4 + aSeme.w * 30.0) * 0.08;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = uPx * (0.5 + aSeme.w * 1.3) / max(0.3, -mv.z);
          vA = 0.35 + 0.65 * sin(uT * (0.8 + aSeme.w) + aSeme.w * 40.0) * 0.5 + 0.3;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uOro; uniform float uA; varying float vA;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          float a = smoothstep(0.5, 0.0, d);
          gl_FragColor = vec4(uOro, a * a * vA * uA);
          #include <colorspace_fragment>
        }`,
    });
    const polvere = new THREE.Points(pGeo, pMat);
    polvere.frustumCulled = false;
    polvere.renderOrder = 3;
    scena.add(polvere);

    /* ---------- caricamento: foto-soglia (sempre piena risoluzione: a fine corsa copre lo schermo) + atlas ---------- */
    // la foto-soglia è il primo fotogramma del video del vetro (media/vetro.mp4) (stessa immagine di media/img/hero-soglia, ma con i
    // toni della codifica video): a fine corsa il passaggio al video non ha scarti di colore. Se manca, si usa la webp.
    const pFoto = new Promise((ok) => {
      // telefono: il primo fotogramma del video verticale (media/vetro-m.mp4), stesso ritaglio del riquadro
      const src = stretto(window.innerWidth, window.innerHeight, isMobile) ? 'media/vetro-primo-m.jpg' : 'media/vetro-poster.jpg';
      new THREE.TextureLoader().load(src, ok, undefined, () => imgTexture('media/img/hero-soglia', { small: false }).then(ok));
    }).then((tex) => {
      if (tex) {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
        fotoU.uMap.value = tex;
        if (tex.image && tex.image.width) fotoAsp = tex.image.width / tex.image.height;
      }
      return tex;
    });
    const pAtlas = Promise.all(CARTE.map((n) => imgTexture(`media/img/${n}`, { small: true }))).then((texs) => {
      const c = document.createElement('canvas');
      c.width = AW; c.height = AH;
      const g = c.getContext('2d');
      g.fillStyle = '#141417';
      g.fillRect(0, 0, AW, AH);
      texs.forEach((t, i) => {
        if (!t || !t.image) return;
        const im = t.image;
        const x = (i % COL) * (CW + 2 * M), y = Math.floor(i / COL) * (CH + 2 * M);
        // ritaglio "cover" a 3:4 (studio-notte è 16:9) con margine ripetuto per i mipmap
        const iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height;
        const s = Math.max(CW / iw, CH / ih);
        const sw = CW / s, sh = CH / s;
        const sx = (iw - sw) / 2, sy = (ih - sh) / 2;
        g.drawImage(im, sx, sy, sw, sh, x, y, CW + 2 * M, CH + 2 * M);
        g.drawImage(im, sx, sy, sw, sh, x + M, y + M, CW, CH);
        t.dispose();
      });
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
      tex.generateMipmaps = true;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      carteMat.uniforms.uAtlas.value = tex;
      carteMesh.visible = true;
      return tex;
    });
    Promise.all([pFoto, pAtlas]).then(() => { try { renderer.compile(scena, camera); } catch (e) { /* niente */ } });

    /* ---------- ciclo ---------- */
    const mat = new THREE.Matrix4();
    const rot = new THREE.Matrix4();
    const pos = new THREE.Vector3();
    const nrm = new THREE.Vector3();
    const zero = new THREE.Vector3();
    const SU = new THREE.Vector3(0, 1, 0);
    const ASSE_Z = new THREE.Vector3(0, 0, 1);
    const quat = new THREE.Quaternion();
    const qRoll = new THREE.Quaternion();
    const scala = new THREE.Vector3();
    const prof = new Float32Array(N);
    const ordine = new Uint8Array(N);
    const stato = new Float32Array(N * 8); // x y z nx ny nz roll scala
    let tempo = 0, tIntro = 0, giro = 0, velS = 0, ultimaChiave = '';

    gl.onResize((w, h) => { impagina(w, h); ultimaChiave = ''; });

    gl.onFrame((t, dt) => {
      const p = scroll.p;
      tempo += dt;
      if (S.iniziata) tIntro += dt;
      // a fine corsa la scena è ferma: un solo disegno e poi niente (sopra c'è il video del Viaggio)
      const fermo = p >= 0.999;
      const chiave = fermo ? `f${L.wPx}x${L.hPx}` : '';
      if (fermo && chiave === ultimaChiave) return;
      ultimaChiave = chiave;

      // velocità di scroll (px/s) smorzata: il vortice accelera
      velS = damp(velS, Math.min(1, Math.abs(scroll.v) / 2600), 6, dt);
      giro += dt * (0.07 + velS * 0.9);

      /* camera: carrellata in avanti, inclinazione dal puntatore (che sparisce a fine corsa) */
      const eCam = morbido(0.0, 0.97, p);
      const eFoto = morbido(0.03, 0.97, p);
      const libero = 1 - liscio(0.5, 0.93, p);
      if (puntatore.mouse) {
        puntatore.x = damp(puntatore.x, puntatore.tx, 3.5, dt);
        puntatore.y = damp(puntatore.y, puntatore.ty, 3.5, dt);
      } else {
        // touch: un respiro automatico, lieve (sul telefono uno spostamento piccolo vale molto schermo)
        const amp = L.mobile ? 0.14 : 0.35;
        puntatore.x = Math.sin(tempo * 0.33) * amp;
        puntatore.y = Math.sin(tempo * 0.27 + 1.3) * amp;
      }
      const camZ = mix(D0, DF, eCam) + S.dolly * 1.6 + Math.sin(tempo * 0.5) * 0.04 * libero;
      camera.position.set(puntatore.x * 0.16 * libero, -puntatore.y * 0.1 * libero, camZ);
      camera.rotation.set(-puntatore.y * 0.045 * libero, -puntatore.x * 0.07 * libero, 0);
      if (p >= 0.97) { camera.position.set(0, 0, DF); camera.rotation.set(0, 0, 0); }

      /* foto-soglia: a p = 1 coincide con il tronco di vista a distanza DF (cover esatto) */
      const dist = camera.position.z;
      const vh = 2 * dist * TAN, vw = vh * L.asp;
      const fw = mix(L.a0, L.aF, eFoto) * vw;
      const fh = mix(L.b0, L.bF, eFoto) * vh;
      foto.scale.set(fw, fh, 1);
      const pa = fw / fh;
      if (pa > fotoAsp) fotoU.uScala.value.set(1, fotoAsp / pa); else fotoU.uScala.value.set(pa / fotoAsp, 1);
      const sx = fotoU.uScala.value.x, sy = fotoU.uScala.value.y;
      const fuocoX = mix(L.mobile ? 0.64 : 0.5, 0.5, liscio(0.15, 0.9, p));
      fotoU.uFuoco.value.set(clamp(fuocoX, sx / 2, 1 - sx / 2), clamp(0.5, sy / 2, 1 - sy / 2));
      fotoU.uDimPx.value.set((fw / vw) * L.wPx, (fh / vh) * L.hPx);
      fotoU.uRaggio.value = mix(18, L.rF, liscio(0.55, 0.92, p));
      fotoU.uApri.value = Math.max(S.apri, liscio(0.2, 0.6, p));
      fotoU.uCurva.value = 0; // la foto resta piatta: niente lente a barile
      fotoU.uScuro.value = 0.7 * (1 - liscio(0.06, 0.62, p));
      if (p >= 0.97) {
        fotoU.uScuro.value = 0;
      }
      alone.scale.set(fw * 1.9, fh * 2.6, 1);
      aloneMat.uniforms.uA.value = 0.26 * S.apri * (1 - liscio(0.6, 0.9, p)) * (0.85 + 0.15 * Math.sin(tempo * 1.3));

      /* polvere */
      pMat.uniforms.uT.value = tempo;
      pMat.uniforms.uPx.value = L.hPx * renderer.getPixelRatio() * 0.006;
      pMat.uniforms.uA.value = 0.75 * S.apri * (1 - liscio(0.55, 0.85, p));
      polvere.visible = pMat.uniforms.uA.value > 0.002;

      /* carte: vortice d'ingresso → tunnel che ruota → il tunnel si apre e le carte passano ai lati */
      if (carteMesh.visible) {
        const apri = 1 + 1.7 * Math.pow(liscio(0.04, 0.95, p), 1.5);
        for (let i = 0; i < N; i++) {
          const c = carte[i];
          const k = esce(clamp((tIntro - c.rit) / 2.1));
          const e = 1 - k;
          const th = c.th + giro + e * e * c.giri + p * 1.1;
          const allarga = c.rr * apri * (1 + e * 2.2);
          const x = Math.cos(th) * L.Rx * allarga;
          const y = Math.sin(th) * L.Ry * allarga;
          const z = mix(c.lontano, c.z, k) + Math.sin(tempo * 0.7 + c.bob) * 0.05;
          // la carta guarda verso la camera e verso l'asse del tunnel
          nrm.set(-Math.cos(th) * 0.55, -Math.sin(th) * 0.42, 1).normalize();
          const o = i * 8;
          stato[o] = x; stato[o + 1] = y; stato[o + 2] = z;
          stato[o + 3] = nrm.x; stato[o + 4] = nrm.y; stato[o + 5] = nrm.z;
          stato[o + 6] = e * c.rollio + Math.sin(tempo * 0.4 + c.bob) * 0.05 + p * c.rollio * 0.12;
          stato[o + 7] = c.sc * (0.35 + 0.65 * k);
          prof[i] = camZ - z;
          ordine[i] = i;
        }
        // dal fondo verso la camera (bordi morbidi delle carte)
        for (let a = 1; a < N; a++) {
          const v = ordine[a];
          let b = a - 1;
          while (b >= 0 && prof[ordine[b]] < prof[v]) { ordine[b + 1] = ordine[b]; b--; }
          ordine[b + 1] = v;
        }
        const arr = carteMesh.instanceMatrix.array;
        for (let s = 0; s < N; s++) {
          const i = ordine[s];
          const o = i * 8;
          const c = carte[i];
          pos.set(stato[o], stato[o + 1], stato[o + 2]);
          nrm.set(stato[o + 3], stato[o + 4], stato[o + 5]);
          rot.lookAt(nrm, zero, SU);
          quat.setFromRotationMatrix(rot);
          qRoll.setFromAxisAngle(ASSE_Z, stato[o + 6]);
          quat.multiply(qRoll);
          const sc = stato[o + 7];
          scala.set(sc, sc, sc);
          mat.compose(pos, quat, scala);
          mat.toArray(arr, s * 16);
          const k = esce(clamp((tIntro - c.rit) / 2.1));
          aFx.array[s * 2] = Math.min(0.035, 0.03 * 4 * k * (1 - k) + velS * 0.02);
          aFx.array[s * 2 + 1] = 0.05 * velS;
          aCella.array[s * 2] = celle[i * 2];
          aCella.array[s * 2 + 1] = celle[i * 2 + 1];
        }
        carteMesh.instanceMatrix.needsUpdate = true;
        aFx.needsUpdate = true;
        aCella.needsUpdate = true;
        carteMat.uniforms.uNebbia.value.set(camZ - 0.6, camZ + 7.5);
      }

      renderer.render(scena, camera);
    });

    return [pFoto, pAtlas];
  }
}

/* ---------- titolo: lettere separate, parola tra parentesi su un rullo ---------- */
function costruisciTitolo(h1) {
  const crea = (tag, cls, txt) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt != null) e.textContent = txt;
    return e;
  };
  h1.setAttribute('aria-label', 'Crea qualcosa di cui parleranno.');
  h1.textContent = '';
  const pezzi = [];
  const interni = [];
  const lettera = (ch, dove) => {
    const c = crea('span', 'ap-c');
    const i = crea('span', 'ap-i', ch);
    c.appendChild(i);
    dove.appendChild(c);
    pezzi.push(c);
    interni.push(i);
  };
  const riga1 = crea('span', 'ap-riga');
  const R1 = ['Crea', 'qualcosa', 'di\u00a0cui']; // "di cui" non si separa andando a capo
  R1.forEach((p, k) => {
    const w = crea('span', 'ap-w');
    [...p].forEach((ch) => lettera(ch, w));
    riga1.appendChild(w);
    if (k < R1.length - 1) riga1.appendChild(document.createTextNode(' '));
  });
  const riga2 = crea('span', 'ap-riga');
  const paren = crea('span', 'paren ap-paren');
  lettera('(', paren);
  const em = crea('em', 'ap-rullo');
  const misura = crea('span', 'ap-rullo__misura', PAROLE[PAROLE.length - 1]);
  const nastro = crea('span', 'ap-rullo__nastro');
  const voci = PAROLE.map((p, k) => {
    const v = crea('span', 'ap-rullo__voce');
    if (k === PAROLE.length - 1) {
      [...p].forEach((ch) => { const c = crea('span', 'ap-c', ch); v.appendChild(c); pezzi.push(c); });
    } else {
      v.textContent = p;
    }
    nastro.appendChild(v);
    return v;
  });
  em.append(misura, nastro);
  paren.appendChild(em);
  lettera(')', paren);
  riga2.appendChild(paren);
  lettera('.', riga2);
  [riga1, riga2].forEach((r) => r.setAttribute('aria-hidden', 'true'));
  h1.append(riga1, riga2);
  return { pezzi, interni, em, nastro, voci, misura };
}

/** Numero pseudo-casuale stabile in -1..1 (stesso risultato a ogni caricamento). */
function rnd(i, k) {
  const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return (s - Math.floor(s)) * 2 - 1;
}
