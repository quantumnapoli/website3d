// 6. LABORATORIO — mosaico dei lavori sotto una lente che segue il puntatore.
// Porting di docs/gsap/153_lens_distort_modes (Bagliore / Prisma / Curva in un unico shader, pesi che si mescolano)
// e di docs/gsap/149_fluid_cursor_paint (Pennello: velocità dipinta in una texture ping-pong a bassa risoluzione,
// trascinata da un rumore a ricciolo, che piega l'immagine, separa i canali e riporta il colore).
// Differenze rispetto alle demo: qui la lente è un cerchio di vetro che segue il puntatore (o il dito); fuori dalla
// lente il mosaico resta spento e desaturato, così il titolo sopra ha sempre contrasto. Se nessuno tocca, la lente
// gira da sola su un percorso morbido (anche su desktop quando il puntatore è fuori dalla sezione).
import { THREE, gsap, ScrollTrigger, isMobile, reducedMotion, sectionGL } from './util.js';

const LENTI = ['bagliore', 'prisma', 'curva', 'pennello'];
const NOMI = { bagliore: 'Bagliore', prisma: 'Prisma', curva: 'Curva', pennello: 'Pennello' };
const DESCRIZIONI = {
  bagliore: 'Le parti chiare si allungano in scie di luce che partono dal centro della lente.',
  prisma: 'Rosso, verde e blu si separano verso il bordo, come dentro un vetro spesso.',
  curva: 'Una lente a barile ingrandisce il centro e piega le fughe in archi.',
  pennello: 'Il gesto lascia una scia fluida che piega l’immagine e le restituisce il colore.',
};

// mosaico: colonne [larghezza, [[immagine, altezza, fuoco verticale], …]] in coordinate 0..1 dell'area allargata
const IMPAGINATI = {
  orizzontale: [
    [0.19, [['fold', 0.56, 0.5], ['caffe', 0.44, 0.45]]],
    [0.21, [['chroma', 0.4, 0.5], ['kinetic', 0.6, 0.45]]],
    [0.2, [['sfera', 0.53, 0.6], ['materasso', 0.47, 0.5]]],
    [0.21, [['playform', 0.58, 0.5], ['hotel', 0.42, 0.55]]],
    [0.19, [['modular', 0.45, 0.4], ['sneaker', 0.55, 0.5]]],
  ],
  verticale: [
    [0.52, [['chroma', 0.36, 0.5], ['fold', 0.3, 0.5], ['sneaker', 0.34, 0.5]]],
    [0.48, [['kinetic', 0.3, 0.5], ['sfera', 0.38, 0.6], ['caffe', 0.32, 0.5]]],
  ],
};
const ALLARGA = 1.16; // il mosaico copre un po' più dello schermo: la lente pesca anche fuori dal bordo

const VERT = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

// passaggio finale: lenti + pennello sul mosaico
const FRAG = /* glsl */ `
precision highp float;
uniform sampler2D uMosaico;
uniform sampler2D uFluido;
uniform vec2 uRis;
uniform float uAllarga;
uniform float uZoom;
uniform vec2 uOffset;
uniform vec2 uCentro;
uniform float uRaggio;
uniform vec4 uPesi;      // bagliore, prisma, curva, pennello
uniform float uTempo;
uniform float uLuce;     // luminosità del mosaico fuori dalla lente
uniform float uFluidoOk;
uniform float uPassi;
varying vec2 vUv;

vec3 mosaico(vec2 uv) {
  vec2 m = 0.5 + (uv - 0.5) / (uAllarga * uZoom) + uOffset;
  return texture2D(uMosaico, clamp(m, 0.001, 0.999)).rgb;
}
float luma(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }

void main() {
  vec2 asp = vec2(uRis.x / uRis.y, 1.0);
  vec2 p = (vUv - uCentro) * asp;
  float d = length(p);
  float R = uRaggio;
  float rn = d / R;
  float rr = min(rn, 1.0);
  float wB = uPesi.x, wP = uPesi.y, wC = uPesi.z, wF = uPesi.w;
  float wL = clamp(1.0 - wF, 0.0, 1.0);
  float dentro = 1.0 - smoothstep(R * 0.965, R, d);

  // Curva: lente d'ingrandimento a barile (al centro 2x, continua sul bordo). Le altre lenti ingrandiscono appena.
  float f = 1.0 - (wC * 0.5 + (wB + wP) * 0.1) * (1.0 - rr * rr);
  vec2 uv = uCentro + (p * f) / asp;

  // Pennello: la scia sposta le UV
  vec4 fl = texture2D(uFluido, vUv);
  vec2 v = fl.xy / asp;
  float vel = length(fl.xy);
  uv -= v * 0.85 * wF * uFluidoOk;

  // Prisma: campioni a scale diverse attorno al centro della lente, pesati sullo spettro (rosso fuori, blu dentro)
  vec3 col;
  float forza = wP * dentro * (0.012 + 0.11 * rr * rr);
  if (forza > 0.0005) {
    vec3 somma = vec3(0.0);
    vec3 pesi = vec3(0.0);
    for (int i = 0; i < 9; i++) {
      float x = float(i) / 8.0;
      vec3 w = max(vec3(0.0), 1.0 - abs(vec3(x) - vec3(1.0, 0.5, 0.0)) * 2.1);
      float s = 1.0 + (x - 0.5) * 2.0 * forza;
      somma += mosaico(uCentro + (uv - uCentro) * s) * w;
      pesi += w;
    }
    col = somma / pesi;
    col = mix(col, col * col * 1.3, 0.14 * wP);
  } else {
    col = mosaico(uv);
  }
  // Pennello: separazione dei canali lungo la direzione del gesto, solo dove è veloce
  if (wF * uFluidoOk > 0.001 && vel > 1e-5) {
    vec2 dir = v / max(length(v), 1e-5);
    float sep = min(vel * 0.22, 0.02) * wF;
    col.r = mosaico(uv + dir * sep).r;
    col.b = mosaico(uv - dir * sep).b;
  }

  // fuori dalla lente: mosaico spento e desaturato; dentro (o dove passa il pennello) torna il colore pieno
  float scia = uFluidoOk > 0.5 ? clamp(fl.z * 1.5, 0.0, 1.0) : dentro;
  float svela = clamp(dentro * wL + scia * wF, 0.0, 1.0);
  vec3 spento = mix(vec3(luma(col)), col, 0.4) * uLuce;
  vec3 c = mix(spento, col * (1.0 + 0.05 * wC), svela);

  // Bagliore: la luce delle parti chiare viene trascinata lungo il raggio, verso l'esterno, oltre il bordo della lente
  if (wB > 0.001) {
    vec3 luce = vec3(0.0);
    float lung = 0.62;
    vec2 dd = uv - uCentro;
    float peso = 1.0;
    float totale = 0.0;
    float sfasa = fract(sin(dot(gl_FragCoord.xy, vec2(41.31, 289.17))) * 15731.743);
    for (int i = 0; i < 28; i++) {
      if (float(i) >= uPassi) break;
      float t = (float(i) + sfasa) / uPassi;
      vec3 s = mosaico(uCentro + dd * (1.0 - t * lung));
      luce += s * smoothstep(0.5, 0.95, luma(s)) * peso;
      totale += peso;
      peso *= 0.94;
    }
    luce /= totale;
    float a = atan(p.y, p.x);
    float raggi = 0.35
      + 0.9 * pow(0.5 + 0.5 * sin(a * 11.0 + 0.8 * sin(a * 3.0 + uTempo * 0.21)), 5.0)
      + 0.7 * pow(0.5 + 0.5 * sin(a * 27.0 - uTempo * 0.13 + 1.7), 9.0)
      + 0.4 * pow(0.5 + 0.5 * sin(a * 5.0 + uTempo * 0.08), 3.0);
    float portata = exp(-pow(d / (R * 2.4), 2.0));
    vec3 fascio = luce * vec3(1.0, 0.86, 0.68) * raggi * portata * wB * 1.9;
    fascio += vec3(1.0, 0.8, 0.6) * exp(-rn * rn * 2.5) * wB * 0.16;
    c = 1.0 - (1.0 - c) * (1.0 - clamp(fascio, 0.0, 1.0));
  }

  // vetro: filo sul bordo, ombra appena fuori, riflesso in alto a sinistra
  float filo = 1.0 - smoothstep(0.0, 0.0032, abs(d - R));
  float ombra = smoothstep(R + 0.07, R, d) * step(R, d);
  c *= 1.0 - ombra * 0.4 * wL;
  float riflesso = smoothstep(0.72, 0.97, rn) * (1.0 - smoothstep(0.97, 1.0, rn))
    * max(0.0, dot(p / max(d, 1e-4), normalize(vec2(-0.55, 0.85))));
  c += vec3(1.0, 0.96, 0.92) * riflesso * 0.16 * wL;
  c = mix(c, vec3(0.95, 0.93, 0.9), filo * 0.6 * wL);

  // vignetta e grana
  vec2 q = (vUv - 0.5) * asp;
  c *= 1.0 - smoothstep(0.45, 1.25, length(q)) * 0.5;
  float g = fract(sin(dot(gl_FragCoord.xy + fract(uTempo) * 91.7, vec2(12.9898, 78.233))) * 43758.5453);
  c += (g - 0.5) * 0.028;
  gl_FragColor = vec4(c, 1.0);
}`;

// simulazione del pennello (da 149): trasporto lungo la propria velocità + rumore a ricciolo, dissolvenza, pennello
const SIM = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform sampler2D uPrec;
uniform float uAspect;
uniform vec2 uA;
uniform vec2 uB;
uniform vec2 uVel;
uniform float uRaggio;
uniform float uAttivo;
uniform float uTempo;
uniform float uDt;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
float rumore(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash12(i), hash12(i + vec2(1, 0)), u.x), mix(hash12(i + vec2(0, 1)), hash12(i + vec2(1, 1)), u.x), u.y);
}
float potenziale(vec2 p) { return rumore(p) * 0.65 + rumore(p * 2.1 + 3.7) * 0.35; }
vec2 ricciolo(vec2 p) {
  float e = 0.01;
  float n1 = potenziale(p + vec2(0.0, e)), n2 = potenziale(p - vec2(0.0, e));
  float n3 = potenziale(p + vec2(e, 0.0)), n4 = potenziale(p - vec2(e, 0.0));
  return vec2(n1 - n2, -(n3 - n4)) / (2.0 * e);
}
float distSegmento(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-8), 0.0, 1.0);
  return length(pa - ba * h);
}
void main() {
  vec2 uv = vUv;
  vec4 s0 = texture2D(uPrec, uv);
  vec2 asp = vec2(uAspect, 1.0);
  vec2 c = ricciolo(uv * asp * 3.2 + vec2(0.0, uTempo * 0.06));
  vec2 indietro = uv - (s0.xy * 0.55 + c * 0.0009 * (0.3 + s0.z)) * (uDt * 60.0) / asp;
  vec4 s = texture2D(uPrec, indietro);
  s.xy *= pow(0.972, uDt * 60.0);
  s.z *= pow(0.984, uDt * 60.0);
  float d = distSegmento(uv * asp, uA * asp, uB * asp);
  float pen = exp(-d * d / (uRaggio * uRaggio)) * uAttivo;
  s.xy += uVel * asp * pen * 0.9 * (uDt * 60.0);
  s.z += pen * min(1.0, length(uVel) * 45.0) * min(1.0, uDt * 60.0);
  s.xy = clamp(s.xy, vec2(-0.25), vec2(0.25));
  s.z = min(s.z, 1.2);
  gl_FragColor = s;
}`;

export function init(ctx) {
  const section = document.querySelector('#laboratorio');
  if (!section) return null;
  const sticky = section.querySelector('.laboratorio__sticky');
  const canvas = section.querySelector('.laboratorio__gl');
  const gruppo = section.querySelector('.laboratorio__lenti');
  const bottoni = [...section.querySelectorAll('[data-lente]')];
  const desc = section.querySelector('.laboratorio__desc');
  const copy = section.querySelector('.laboratorio__copy');
  const riduci = reducedMotion;
  const LAVORI = ctx.LAVORI || [];

  // ---------------------------------------------------------------- ripiego senza WebGL: mosaico statico in CSS
  const fallback = document.createElement('div');
  fallback.className = 'laboratorio__mosaico';
  fallback.setAttribute('aria-hidden', 'true');
  fallback.innerHTML = LAVORI.slice(0, isMobile ? 6 : 8).map((l) => `<img src="${l.img}-s.webp" alt="" loading="lazy" decoding="async">`).join('');
  sticky.insertBefore(fallback, sticky.firstChild);

  // ---------------------------------------------------------------- selettore delle lenti (radiogroup)
  const stato = { modo: 0, pesi: [1, 0, 0, 0], impulso: { v: 1 } };
  const ind = document.createElement('span');
  ind.className = 'laboratorio__ind';
  ind.setAttribute('aria-hidden', 'true');
  gruppo.insertBefore(ind, gruppo.firstChild);
  const tag = document.createElement('span');
  tag.className = 'laboratorio__tag';
  tag.setAttribute('aria-hidden', 'true');
  tag.innerHTML = '<i></i><b></b>';
  sticky.appendChild(tag);
  const tagTxt = tag.querySelector('b');

  function posaIndicatore() {
    const b = bottoni[stato.modo];
    if (!b || !b.offsetWidth) return;
    ind.style.width = `${b.offsetWidth}px`;
    ind.style.transform = `translate3d(${b.offsetLeft}px, 0, 0)`;
  }
  function scegli(i, { fuoco = false, primo = false } = {}) {
    stato.modo = i;
    bottoni.forEach((b, j) => {
      b.setAttribute('aria-checked', String(j === i));
      b.tabIndex = j === i ? 0 : -1;
    });
    if (fuoco) bottoni[i].focus();
    posaIndicatore();
    const nome = LENTI[i];
    tagTxt.textContent = NOMI[nome];
    tagW = tag.offsetWidth || 110;
    if (desc) desc.textContent = DESCRIZIONI[nome];
    if (!primo && !riduci) gsap.fromTo(stato.impulso, { v: 0.78 }, { v: 1, duration: 1.1, ease: 'elastic.out(1, 0.55)', overwrite: true });
    if (nome === 'pennello') svuotaScia = true;
  }
  let svuotaScia = false;
  let tagW = 110;
  const iniziale = Math.max(0, bottoni.findIndex((b) => b.getAttribute('aria-checked') === 'true'));
  bottoni.forEach((b, i) => {
    b.setAttribute('data-hover', '');
    b.addEventListener('click', () => scegli(i));
  });
  gruppo.addEventListener('keydown', (e) => {
    const n = bottoni.length;
    let j = -1;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') j = (stato.modo + 1) % n;
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') j = (stato.modo - 1 + n) % n;
    else if (e.key === 'Home') j = 0;
    else if (e.key === 'End') j = n - 1;
    if (j >= 0) { e.preventDefault(); scegli(j, { fuoco: true }); }
  });
  scegli(iniziale, { primo: true });
  stato.pesi = LENTI.map((_, i) => (i === iniziale ? 1 : 0));
  window.addEventListener('resize', posaIndicatore);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { posaIndicatore(); tagW = tag.offsetWidth || tagW; });

  // ---------------------------------------------------------------- ingresso: il testo sale mentre la sezione arriva
  if (!riduci && copy) {
    gsap.fromTo([...copy.children, gruppo, desc].filter(Boolean), { y: 70, opacity: 0 }, {
      y: 0, opacity: 1, ease: 'power3.out', stagger: 0.06,
      scrollTrigger: { trigger: section, start: 'top 75%', end: 'top 5%', scrub: 0.6 },
    });
  }

  if (!ctx.webgl || !canvas) {
    tag.remove();
    return null;
  }

  // ---------------------------------------------------------------- mosaico in un canvas 2D
  const piano = document.createElement('canvas');
  const g2 = piano.getContext('2d');
  const immagini = {};
  let caricate = false;
  const nomiImg = [...new Set(Object.values(IMPAGINATI).flatMap((cols) => cols.flatMap(([, celle]) => celle.map((c) => c[0]))))];
  const percorso = (nome) => {
    const l = LAVORI.find((x) => x.id === nome);
    const base = l ? l.img : `media/img/${nome}`;
    return `${base}${isMobile ? '-s' : ''}.webp`;
  };
  function carica() {
    return Promise.all(nomiImg.map((nome) => new Promise((ok) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => { immagini[nome] = img; ok(); };
      img.onerror = () => ok();
      img.src = percorso(nome);
    })));
  }

  function disegnaMosaico(w, h) {
    const scala = Math.min(1.5, Math.max(1, window.devicePixelRatio || 1));
    let W = Math.round(w * ALLARGA * scala);
    let H = Math.round(h * ALLARGA * scala);
    const tetto = 2400 / Math.max(W, H);
    if (tetto < 1) { W = Math.round(W * tetto); H = Math.round(H * tetto); }
    piano.width = W;
    piano.height = H;
    g2.fillStyle = '#0B0B0D';
    g2.fillRect(0, 0, W, H);
    const fuga = Math.max(6, Math.round(Math.min(W, H) * 0.009));
    const raggio = Math.round(fuga * 0.8);
    const cols = w / h >= 0.95 ? IMPAGINATI.orizzontale : IMPAGINATI.verticale;
    let x = 0;
    for (const [cw, celle] of cols) {
      let y = 0;
      for (const [nome, ch, fy] of celle) {
        const dx = Math.round(x * W + fuga / 2);
        const dy = Math.round(y * H + fuga / 2);
        const dw = Math.round(cw * W - fuga);
        const dh = Math.round(ch * H - fuga);
        const img = immagini[nome];
        g2.save();
        g2.beginPath();
        if (g2.roundRect) g2.roundRect(dx, dy, dw, dh, raggio); else g2.rect(dx, dy, dw, dh);
        g2.clip();
        if (img) {
          const s = Math.max(dw / img.naturalWidth, dh / img.naturalHeight);
          const sw = dw / s;
          const sh = dh / s;
          g2.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) * fy, sw, sh, dx, dy, dw, dh);
        } else {
          g2.fillStyle = '#141417';
          g2.fillRect(dx, dy, dw, dh);
        }
        g2.restore();
        y += ch;
      }
      x += cw;
    }
  }

  // ---------------------------------------------------------------- WebGL
  const gl = sectionGL({ canvas, section, clearColor: 0x0B0B0D, clearAlpha: 1, antialias: false });
  const { renderer } = gl;
  const camera = new THREE.Camera();
  const geo = new THREE.PlaneGeometry(2, 2);
  const trama = new THREE.CanvasTexture(piano);
  trama.minFilter = THREE.LinearFilter;
  trama.magFilter = THREE.LinearFilter;
  trama.generateMipmaps = false;

  // la scia del pennello vuole render target in mezza precisione: se mancano, il pennello diventa una lente morbida
  const ext = renderer.extensions;
  const fluidoOk = !!(ext && (ext.has('EXT_color_buffer_float') || ext.has('EXT_color_buffer_half_float')));
  const opzRT = {
    type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter,
    depthBuffer: false, stencilBuffer: false, wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping,
  };
  let rtA = fluidoOk ? new THREE.WebGLRenderTarget(4, 4, opzRT) : null;
  let rtB = fluidoOk ? new THREE.WebGLRenderTarget(4, 4, opzRT) : null;
  const vuota = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1);
  vuota.needsUpdate = true;

  const sim = new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: SIM, depthTest: false, depthWrite: false,
    uniforms: {
      uPrec: { value: null }, uAspect: { value: 1 }, uA: { value: new THREE.Vector2(0.5, 0.5) },
      uB: { value: new THREE.Vector2(0.5, 0.5) }, uVel: { value: new THREE.Vector2() }, uRaggio: { value: 0.06 },
      uAttivo: { value: 0 }, uTempo: { value: 0 }, uDt: { value: 1 / 60 },
    },
  });
  const scenaSim = new THREE.Scene();
  scenaSim.add(new THREE.Mesh(geo, sim));

  const passiMax = isMobile ? 18 : 26;
  const mat = new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG, depthTest: false, depthWrite: false,
    uniforms: {
      uMosaico: { value: trama }, uFluido: { value: fluidoOk ? rtA.texture : vuota }, uRis: { value: new THREE.Vector2(1, 1) },
      uAllarga: { value: ALLARGA }, uZoom: { value: 1 }, uOffset: { value: new THREE.Vector2(0, 0) },
      uCentro: { value: new THREE.Vector2(0.62, 0.55) }, uRaggio: { value: 0.2 }, uPesi: { value: new THREE.Vector4(1, 0, 0, 0) },
      uTempo: { value: 0 }, uLuce: { value: 0.4 }, uFluidoOk: { value: fluidoOk ? 1 : 0 }, uPassi: { value: passiMax },
    },
  });
  const scena = new THREE.Scene();
  scena.add(new THREE.Mesh(geo, mat));

  function svuota() {
    if (!fluidoOk) return;
    renderer.setClearColor(0x000000, 0);
    [rtA, rtB].forEach((rt) => { renderer.setRenderTarget(rt); renderer.clear(); });
    renderer.setRenderTarget(null);
    renderer.setClearColor(0x0B0B0D, 1);
  }

  let W = 1;
  let H = 1;
  gl.onResize((w, h) => {
    W = w; H = h;
    mat.uniforms.uRis.value.set(w, h);
    sim.uniforms.uAspect.value = w / h;
    if (caricate) { disegnaMosaico(w, h); trama.needsUpdate = true; }
    if (fluidoOk) {
      const sw = Math.max(64, Math.round(w / 5));
      const sh = Math.max(64, Math.round(h / 5));
      rtA.setSize(sw, sh);
      rtB.setSize(sw, sh);
      svuota();
    }
    posaIndicatore();
  });

  // le immagini si caricano quando la sezione si avvicina (non competono con la hero)
  const vicino = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    vicino.disconnect();
    carica().then(() => {
      caricate = true;
      disegnaMosaico(W, H);
      trama.needsUpdate = true;
    });
  }, { rootMargin: '150% 0px' });
  vicino.observe(section);

  // ---------------------------------------------------------------- scroll: ingresso e parallasse del mosaico
  const scroll = { zoom: riduci ? 1 : 1.24, luce: riduci ? 0.4 : 0.12, off: 0 };
  if (!riduci) {
    gsap.to(scroll, {
      zoom: 1, luce: 0.4, ease: 'none',
      scrollTrigger: { trigger: section, start: 'top bottom', end: 'top top', scrub: true },
    });
    ScrollTrigger.create({
      trigger: section, start: 'top bottom', end: 'bottom top',
      onUpdate: (self) => { scroll.off = (self.progress - 0.5) * 0.09; },
    });
  }

  // ---------------------------------------------------------------- puntatore, dito e percorso automatico
  const centro = { x: 0.62, y: 0.55, tx: 0.62, ty: 0.55, vx: 0, vy: 0 };
  let ultimoInput = -1e9;
  let fuori = true;
  const daClient = (cx, cy) => {
    const r = sticky.getBoundingClientRect();
    centro.tx = Math.min(1, Math.max(0, (cx - r.left) / r.width));
    centro.ty = Math.min(1, Math.max(0, 1 - (cy - r.top) / r.height));
    ultimoInput = performance.now();
    fuori = false;
  };
  sticky.addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch') daClient(e.clientX, e.clientY); });
  sticky.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch') fuori = true; });
  // touch: si leggono le dita senza bloccare lo scroll della pagina
  const daTocco = (e) => { const t = e.touches && e.touches[0]; if (t) daClient(t.clientX, t.clientY); };
  sticky.addEventListener('touchstart', daTocco, { passive: true });
  sticky.addEventListener('touchmove', daTocco, { passive: true });
  sticky.addEventListener('touchend', () => { ultimoInput = performance.now(); }, { passive: true });

  // ---------------------------------------------------------------- ciclo di disegno
  let tempo = 0;
  let tAuto = 0;
  const prec = { x: centro.x, y: centro.y };
  const raggioBase = isMobile ? 0.12 : 0.2;
  let misure = 0;
  let somma = 0;
  let qualita = 1;
  let daRidurre = false;
  const dprBase = renderer.getPixelRatio();

  gl.onFrame((t, dt) => {
    tempo += dt;
    const ora = performance.now();
    const fermo = fuori ? ora - ultimoInput > 400 : ora - ultimoInput > 2600;
    if (fermo && !riduci) {
      // percorso automatico: una curva di Lissajous lenta che attraversa il mosaico
      tAuto += dt;
      // (resta lontana dal titolo: in basso a sinistra su desktop, in alto su mobile)
      if (isMobile) {
        centro.tx = 0.5 + Math.sin(tAuto * 0.42) * 0.26 + Math.sin(tAuto * 0.17) * 0.04;
        centro.ty = 0.44 + Math.sin(tAuto * 0.61 + 1.1) * 0.12;
      } else {
        centro.tx = 0.61 + Math.sin(tAuto * 0.42) * 0.22 + Math.sin(tAuto * 0.17) * 0.04;
        centro.ty = 0.58 + Math.sin(tAuto * 0.61 + 1.1) * 0.19;
      }
    }
    // molla a passo fisso (ω = 2π/0,5 s, ζ = 0,72): la lente insegue con un filo di inerzia
    const om = (2 * Math.PI) / 0.5;
    const ze = 0.72;
    if (riduci) { centro.x = centro.tx; centro.y = centro.ty; } else {
      let resto = dt;
      while (resto > 0) {
        const h = Math.min(resto, 1 / 240);
        centro.vx += (om * om * (centro.tx - centro.x) - 2 * ze * om * centro.vx) * h;
        centro.vy += (om * om * (centro.ty - centro.y) - 2 * ze * om * centro.vy) * h;
        centro.x += centro.vx * h;
        centro.y += centro.vy * h;
        resto -= h;
      }
    }

    // pesi delle lenti: dissolvenze, mai scatti
    const k = riduci ? 1 : 1 - Math.exp(-dt * 5);
    for (let i = 0; i < 4; i++) stato.pesi[i] += ((stato.modo === i ? 1 : 0) - stato.pesi[i]) * k;

    const u = mat.uniforms;
    // pennello: simulazione solo quando serve
    if (fluidoOk && stato.pesi[3] > 0.004) {
      if (svuotaScia) { svuotaScia = false; svuota(); }
      const s = sim.uniforms;
      s.uPrec.value = rtA.texture;
      s.uA.value.set(prec.x, prec.y);
      s.uB.value.set(centro.x, centro.y);
      const f60 = 1 / (Math.max(dt, 0.001) * 60);
      let vx = (centro.x - prec.x) * f60;
      let vy = (centro.y - prec.y) * f60;
      const vl = Math.hypot(vx, vy);
      if (vl > 0.06) { vx *= 0.06 / vl; vy *= 0.06 / vl; }
      s.uVel.value.set(vx, vy);
      s.uAttivo.value = 1;
      s.uRaggio.value = isMobile ? 0.075 : 0.065;
      s.uTempo.value = tempo;
      s.uDt.value = dt;
      renderer.setRenderTarget(rtB);
      renderer.render(scenaSim, camera);
      renderer.setRenderTarget(null);
      const tmp = rtA; rtA = rtB; rtB = tmp;
      u.uFluido.value = rtA.texture;
    }
    prec.x = centro.x;
    prec.y = centro.y;

    u.uPesi.value.set(stato.pesi[0], stato.pesi[1], stato.pesi[2], stato.pesi[3]);
    u.uCentro.value.set(centro.x, centro.y);
    u.uRaggio.value = raggioBase * stato.impulso.v;
    u.uZoom.value = scroll.zoom;
    u.uLuce.value = scroll.luce;
    u.uOffset.value.set(0, scroll.off);
    u.uTempo.value = riduci ? 0 : tempo;
    if (daRidurre) {
      // il cambio di risoluzione svuota il canvas: si fa subito prima di disegnare, mai dopo
      daRidurre = false;
      qualita -= 0.15;
      u.uPassi.value = Math.max(12, Math.round(u.uPassi.value * 0.75));
      renderer.setPixelRatio(dprBase * qualita);
      renderer.setSize(W, H, false);
    }
    renderer.render(scena, camera);

    // etichetta della lente, agganciata al bordo in basso a destra
    const r = raggioBase * stato.impulso.v * H;
    const destra = centro.x < 0.62;
    let px = centro.x * W + (destra ? r * 0.72 : -r * 0.72 - tagW);
    let py = (1 - centro.y) * H + r * 0.72;
    px = Math.min(W - tagW - 10, Math.max(10, px));
    py = Math.min(H - 40, Math.max(10, py));
    tag.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0)`;

    // qualità adattiva: fotogrammi lenti (GPU debole o WebGL software) → meno pixel e meno passi
    somma += dt;
    misure += 1;
    if (misure >= 45) {
      const media = somma / misure;
      somma = 0;
      misure = 0;
      if (media > 0.045 && qualita > 0.55) daRidurre = true;
    }
  });

  return null;
}
