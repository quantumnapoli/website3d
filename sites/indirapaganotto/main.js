// Indira Paganotto — Arte Como Amante
// Apertura tutta guidata dallo scroll: macro della puntina nel solco di un vinile rosso, la camera si allontana e
// mostra il disco intero mentre il nome cresce di peso; il disco si inclina verso di noi, riempie lo schermo e i
// solchi si piegano in un caleidoscopio. Da lì il mandala (fragment shader a tutto schermo) attraversa il sito e
// cambia forma a ogni blocco: 8 spicchi, sole sull'oceano, strada stretta, anelli netti, rosone gotico, lance,
// anelli che salgono, pulsazione, 13 anelli. Nel finale si richiude in disco e la puntina si alza.
// Il disco e il mandala si "scratchano": trascinando col puntatore (o di lato col dito) e con la velocità dello scroll.
import {
  THREE, gsap, ScrollTrigger, createStage, smoothScroll, autoReveal, boot, scrubVideo,
  webglAvailable, noWebGLFallback, customCursor, isMobile, reducedMotion,
} from './_shared/engine/core.js';

// il video della navata è arrivato: con false il blocco ARTCORE resta senza video e senza richieste
const VIDEO_READY = true;

const lenis = smoothScroll();
customCursor();
autoReveal();

const M = isMobile;
const vh = () => window.innerHeight;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// palette: [fondo, testo]
const HEX = {
  black: '#0a0606', blood: '#c3121e', bone: '#efe6da', saffron: '#e89b2e',
  volcanic: '#1c1b1f', violet: '#2a0f3d', gold: '#c9a24a',
};
const FG = { black: HEX.bone, saffron: HEX.black, volcanic: HEX.bone, blood: HEX.bone, bone: HEX.black, violet: HEX.bone, gold: HEX.black };
// colori sRGB "così come sono" negli shader (niente conversione lineare: il canvas non fa tone mapping sugli shader custom)
const V3 = (hex) => new THREE.Vector3(parseInt(hex.slice(1, 3), 16) / 255, parseInt(hex.slice(3, 5), 16) / 255, parseInt(hex.slice(5, 7), 16) / 255);
const COL = Object.fromEntries(Object.entries(HEX).map(([k, v]) => [k, V3(v)]));
const GOTH = '"Grenze Gotisch", Georgia, serif';

/* ------------------------------------------------------------------ */
/* NAV: etichetta del blocco, numero, avanzamento                      */
/* ------------------------------------------------------------------ */
const nav = document.querySelector('.nav');
const navLabel = document.querySelector('.nav__label');
const navCount = document.querySelector('.nav__count b');
gsap.to('.nav__progress b', { scaleX: 1, ease: 'none', scrollTrigger: { trigger: document.body, start: 'top top', end: 'bottom bottom', scrub: 0.3 } });
document.querySelectorAll('main > section').forEach((el) => {
  ScrollTrigger.create({
    trigger: el, start: 'top 55%', end: 'bottom 55%',
    onToggle: (self) => {
      if (!self.isActive || navLabel.dataset.final === el.dataset.label) return;
      shuffle(navLabel, 0.5, el.dataset.label);
      navCount.textContent = el.dataset.n;
    },
  });
});

/* ------------------------------------------------------------------ */
/* LETTER SHUFFLE (catalogo 046)                                       */
/* ------------------------------------------------------------------ */
const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789·';
function shuffle(el, dur = 0.9, text = null) {
  const final = text || el.dataset.final || el.textContent;
  el.dataset.final = final;
  if (reducedMotion) { el.textContent = final; return; }
  const o = { p: 0 };
  gsap.to(o, {
    p: 1, duration: dur, ease: 'power2.out',
    onUpdate: () => {
      const n = Math.floor(o.p * final.length);
      let s = final.slice(0, n);
      for (let i = n; i < final.length; i++) s += final[i] === ' ' ? ' ' : GLYPHS[(Math.random() * GLYPHS.length) | 0];
      el.textContent = s;
    },
    onComplete: () => { el.textContent = final; },
  });
}
document.querySelectorAll('[data-shuffle]').forEach((el) => {
  ScrollTrigger.create({ trigger: el, start: 'top 92%', once: true, onEnter: () => shuffle(el) });
});

/* ------------------------------------------------------------------ */
/* IL GOTICO PRENDE PESO: da 100 largo a 800-900 stretto               */
/* ------------------------------------------------------------------ */
document.querySelectorAll('[data-weigh]').forEach((el) => {
  const sec = el.closest('section');
  const to = el.classList.contains('title') ? 700 : 900;
  gsap.fromTo(el, { '--g': 100, '--t': '0.06em' }, {
    '--g': to, '--t': '0em', ease: 'none',
    scrollTrigger: { trigger: sec, start: 'top 80%', end: 'top -25%', scrub: 0.4 },
  });
});

/* ------------------------------------------------------------------ */
/* ENTRATE: i testi fermi nei blocchi salgono quando il blocco arriva  */
/* ------------------------------------------------------------------ */
document.querySelectorAll('main > section').forEach((sec) => {
  const els = sec.querySelectorAll('[data-rise]');
  if (!els.length || reducedMotion) return;
  gsap.from(els, { y: 44, opacity: 0, duration: 1.1, ease: 'power3.out', stagger: 0.09, scrollTrigger: { trigger: sec, start: 'top 55%' } });
});

/* ------------------------------------------------------------------ */
/* ALBUM (catalogo 006): le parole si accendono con lo scroll          */
/* ------------------------------------------------------------------ */
document.querySelectorAll('[data-highlight]').forEach((el) => {
  el.innerHTML = el.innerHTML.split(/(\s+)/).map((w) => (/^\s+$/.test(w) ? w : `<span class="hw">${w}</span>`)).join('');
  if (reducedMotion) return;
  gsap.to(el.querySelectorAll('.hw'), {
    opacity: 1, stagger: 0.1, ease: 'none',
    scrollTrigger: { trigger: '#album', start: 'top 30%', end: 'bottom bottom', scrub: 0.4 },
  });
});
const albumCount = document.querySelector('.album__count b');
ScrollTrigger.create({
  trigger: '#album', start: 'top top', end: 'bottom bottom',
  onUpdate: (s) => { albumCount.textContent = String(clamp(Math.ceil(s.progress * 1.12 * 13), 1, 13)).padStart(2, '0'); },
});

/* ------------------------------------------------------------------ */
/* WARRIORS (catalogo 010): il gotico gigante scorre in orizzontale     */
/* ------------------------------------------------------------------ */
const giant = document.querySelector('.warriors__giant span');
gsap.to(giant, {
  x: () => -(giant.offsetWidth - window.innerWidth * 0.15), ease: 'none',
  scrollTrigger: { trigger: '#warriors', start: 'top bottom', end: 'bottom top', scrub: 0.5, invalidateOnRefresh: true },
});

/* ------------------------------------------------------------------ */
/* LA SCALATA: #97 → #49 → #26 (contatore) e premio finale              */
/* ------------------------------------------------------------------ */
const rankEl = document.querySelector('.climb__rank span');
const rankBox = document.querySelector('.climb__rank');
const steps = gsap.utils.toArray('.climb__steps li');
const award = document.querySelector('.climb__award');
const RANKS = [97, 49, 26];
let awardOn = false;
ScrollTrigger.create({
  trigger: '#climb', start: 'top top', end: 'bottom bottom',
  onUpdate: (s) => {
    const p = s.progress;
    const k1 = sm(0.18, 0.36, p), k2 = sm(0.6, 0.78, p);
    const v = Math.round(k2 > 0 ? lerp(RANKS[1], RANKS[2], k2) : lerp(RANKS[0], RANKS[1], k1));
    rankEl.textContent = v;
    rankBox.style.setProperty('--g', Math.round(lerp(300, 900, (97 - v) / 71)));
    const on = p < 0.28 ? 0 : p < 0.7 ? 1 : 2;
    steps.forEach((li, i) => li.classList.toggle('is-on', i === on));
    const a = p > 0.8;
    if (a !== awardOn) { awardOn = a; gsap.to(award, { autoAlpha: a ? 1 : 0, y: a ? 0 : 16, duration: 0.6, ease: 'power3.out' }); }
  },
});

/* ------------------------------------------------------------------ */
/* APERTURA: testi HTML scrubbati sull'avanzamento del pin             */
/* ------------------------------------------------------------------ */
const heroIns = document.querySelectorAll('[data-hero-in]');
const heroTl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom bottom', scrub: 0.3 } });
heroTl
  .to(heroIns, { autoAlpha: 0, duration: 0.05 }, 0.04)
  .fromTo('.hero__name', { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.1 }, 0.15)
  .fromTo('.hero__name', { '--g': 100, '--t': '0.04em' }, { '--g': 900, '--t': '-0.005em', duration: 0.3 }, 0.17)
  .fromTo('.hero__tag', { opacity: 0 }, { opacity: 0.9, duration: 0.05 }, 0.42)
  .to('.hero__name, .hero__tag', { opacity: 0, y: -60, duration: 0.07 }, 0.555)
  .fromTo('.hero__psy-word', { opacity: 0, '--g': 100, scale: 0.94 }, { opacity: 1, '--g': 800, scale: 1, duration: 0.08 }, 0.86)
  .fromTo('.hero__psy-cap', { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.05 }, 0.91)
  .set({}, {}, 1);

// finale: il nome torna quando il disco è di nuovo intero
gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: '#finale', start: 'top top', end: 'bottom bottom', scrub: 0.3 } })
  .fromTo('.finale__copy', { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.08 }, 0.5)
  .fromTo('.finale__name', { '--g': 900 }, { '--g': 200, duration: 0.3 }, 0.62)
  .set({}, {}, 1);

/* ------------------------------------------------------------------ */
/* VIDEO DELLA NAVATA (ARTCORE): caricato solo quando il blocco si avvicina */
/* ------------------------------------------------------------------ */
const navVideo = document.querySelector('.bg__video');
let videoOn = false;
if (VIDEO_READY) {
  ScrollTrigger.create({
    trigger: '#artcore', start: 'top 280%', once: true,
    onEnter: () => {
      navVideo.poster = 'media/nave-poster.jpg';
      navVideo.src = M ? 'media/nave-mobile.mp4' : 'media/nave.mp4';
      navVideo.preload = 'auto';
      navVideo.load();
      videoOn = true;
      scrubVideo(navVideo, '#artcore', { start: 'top 70%', end: 'bottom 30%' });
    },
  });
}

/* ------------------------------------------------------------------ */
/* SHADER: vinile, mandala, fascio di luce, polvere                    */
/* ------------------------------------------------------------------ */
const NOISE = /* glsl */`
  float hash(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
  float vnoise(vec2 p) {
    vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3. - 2. * f);
    return mix(mix(hash(i), hash(i + vec2(1., 0.)), u.x), mix(hash(i + vec2(0., 1.)), hash(i + vec2(1., 1.)), u.x), u.y);
  }
`;

// Vinile rosso traslucido: solchi fini (visibili solo da vicino), riflesso anisotropo Kajiya-Kay lungo i solchi,
// modulazione "della musica" in coordinate locali (gira col disco), zone lisce a specchio tra le tracce.
const VINYL_VERT = /* glsl */`
  varying vec2 vP; varying vec3 vW; varying vec3 vN; varying vec3 vT;
  void main() {
    vP = position.xy;
    vec4 w = modelMatrix * vec4(position, 1.0);
    vW = w.xyz;
    vN = normalize(mat3(modelMatrix) * vec3(0., 0., 1.));
    vT = normalize(mat3(modelMatrix) * vec3(-position.y, position.x, 0.));
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;
const VINYL_FRAG = NOISE + /* glsl */`
  uniform vec3 uL1, uL2, uL3, uRed, uRedLight;
  uniform float uLight, uL3k;
  varying vec2 vP; varying vec3 vW; varying vec3 vN; varying vec3 vT;
  void main() {
    float r = length(vP);
    vec3 V = normalize(cameraPosition - vW);
    vec3 N = normalize(vN);
    vec3 T = normalize(vT);
    vec3 Rd = normalize(cross(N, T));
    // zone: musica, pause tra le tracce, lead-in e run-out lisci
    float music = smoothstep(.36, .366, r) * (1. - smoothstep(.95, .956, r));
    float gap = 0.;
    gap += 1. - smoothstep(.0015, .0045, abs(r - .47));
    gap += 1. - smoothstep(.0015, .0045, abs(r - .575));
    gap += 1. - smoothstep(.0015, .0045, abs(r - .69));
    gap += 1. - smoothstep(.0015, .0045, abs(r - .82));
    float groove = music * (1. - clamp(gap, 0., 1.));
    // solchi veri: si risolvono solo in macro, poi sfumano nel riflesso
    float gx = r * 520.;
    float fw = fwidth(gx);
    float near = 1. - smoothstep(.16, .5, fw);
    float prof = sin(6.2831853 * gx + 1.4 * sin(atan(vP.y, vP.x) * 3.));
    vec3 Np = normalize(N + Rd * prof * .6 * near * groove);
    // dinamica della musica: in coordinate del disco, quindi gira con lui
    float loud = .4 + .6 * vnoise(vP * 6. + vec2(r * 34., -r * 21.));
    loud *= .65 + .35 * vnoise(vec2(r * 110., 7.));
    // riflesso anisotropo sulle due luci
    vec3 H1 = normalize(uL1 + V), H2 = normalize(uL2 + V);
    float t1 = dot(T, H1), t2 = dot(T, H2);
    float a1 = pow(sqrt(max(0., 1. - t1 * t1)), 110.);
    float a2 = pow(sqrt(max(0., 1. - t2 * t2)), 70.);
    float d1 = max(dot(Np, uL1), 0.), d2 = max(dot(Np, uL2), 0.);
    // terza luce, solo in macro: controluce radente che accende i solchi davanti alla puntina
    vec3 H3 = normalize(uL3 + V);
    float t3 = dot(T, H3);
    float a3 = pow(sqrt(max(0., 1. - t3 * t3)), 40.) * uL3k;
    float aniso = (a1 * (.35 + .65 * d1) * 1.3 + a2 * .55 * (.4 + .6 * d2) + a3 * (.3 + .7 * max(dot(Np, uL3), 0.))) * groove * loud;
    aniso *= mix(1., .2 + 1.5 * max(prof, 0.), near);
    float iso = pow(max(dot(N, H1), 0.), 260.) * 1.6 + pow(max(dot(N, H2), 0.), 180.) * .7;
    // rosso traslucido: più chiaro di taglio e dove la luce lo attraversa
    float ndv = clamp(dot(N, V), 0., 1.);
    float fres = pow(1. - ndv, 3.);
    vec3 col = uRed * (.13 + .1 * d1 + .3 * fres);
    col += uRed * aniso * 1.7 + vec3(1., .8, .76) * pow(aniso, 2.2) * .5;
    col += mix(vec3(1.), uRed, .4) * iso * (1. - groove) * (music + (1. - music) * .8);
    col += uRedLight * a2 * groove * .25;
    // polvere e micrograffi, visibili da lontano
    col += vec3(step(.9975, hash(floor(vP * 700.))) * .22) * (1. - near);
    gl_FragColor = vec4(col * uLight, 1.);
  }
`;

// Il mandala: a tutto schermo, in un render target a risoluzione ridotta.
// Due stati (A = blocco corrente, B = blocco successivo); B entra dentro lo stesso cerchio del fondo HTML.
const FS_VERT = /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;
const MANDALA_FRAG = (oct) => NOISE + /* glsl */`
  uniform vec2 uRes, uScreen;
  uniform float uTime, uFade, uQuietK, uSheen, uSheen2;
  uniform vec4 uA0, uA1, uA2, uB0, uB1, uB2, uQuiet;
  uniform vec3 uAc1, uAc2, uAbg, uBc1, uBc2, uBbg, uWipe;
  uniform sampler2D uLabel;
  varying vec2 vUv;
  #define TAU 6.28318530718
  float fbm(vec2 p) { float s = 0., a = .5; for (int i = 0; i < ${oct}; i++) { s += a * vnoise(p); p = p * 2.03 + vec2(13.1, 7.7); a *= .5; } return s; }
  float stroke(float d, float w, float aa) { return 1. - smoothstep(w, w + aa, abs(d)); }
  float kfold(float a, float n) { float seg = TAU / n; return abs(mod(a, seg) - seg * .5); }
  vec2 rot2(vec2 p, float a) { float c = cos(a), s = sin(a); return vec2(c * p.x - s * p.y, s * p.x + c * p.y); }
  vec4 ink(vec3 c, float a) { a = clamp(a, 0., 1.); return vec4(c * a, a); }
  vec4 over(vec4 top, vec4 bot) { return top + bot * (1. - top.a); }

  vec4 shade(vec2 css, vec4 s0, vec4 s1, vec4 s2, vec3 c1, vec3 c2, vec3 bg) {
    float t = uTime;
    float S = s0.z;
    // pulsazione a 140 bpm (Ibiza)
    float pulse = s2.x * exp(-fract(t * 2.3333) * 5.);
    S *= 1. + pulse * .045;
    vec2 p = (css - s0.xy) / S; p.y = -p.y;
    float aa = (uScreen.x / uRes.x) / S * 1.4;
    float r = length(p);
    float a = atan(p.y, p.x);
    float rot = s0.w, mode = s1.x, n = s1.y, fold = s1.z, prog = s2.y;
    float i1 = 0., i2 = 0.;
    vec4 o = vec4(0.);

    if (mode < .5) {
      // 0 · IL DISCO che si piega in caleidoscopio (fold 0 → 1)
      float f = fold;
      float ka = kfold(a + rot, n);
      vec2 q = r * vec2(cos(ka), sin(ka));
      float nn = fbm(q * 3. + vec2(t * .05, -t * .03));
      float petal = cos(ka * n * 2.);
      float rr = r * (1. + f * (.14 * petal + .12 * (nn - .5)));
      float lr = mix(.335, .12, f);
      float inDisc = 1. - smoothstep(1. - aa, 1. + aa, r);
      float music = smoothstep(.36, .37, r) * (1. - smoothstep(.95, .956, r));
      float loud = .45 + .55 * vnoise(rot2(p, rot) * 6. + vec2(r * 34., -r * 21.));
      float sh = pow(abs(cos(a - uSheen)), 26.) + .45 * pow(abs(cos(a - uSheen2)), 18.);
      float bands = .75 + .25 * cos(TAU * r * 38.);
      vec3 vin = c1 * (.15 + .1 * bands + 1.25 * sh * loud * music) + vec3(1., .8, .76) * pow(sh * loud, 3.) * .45 * music;
      o = ink(vin, inDisc * (1. - f));
      // i solchi diventano petali
      float ring = stroke(fract(rr * 9.) - .5, .03 + .02 * f, aa * 9.);
      i1 += ring * f * smoothstep(lr, lr + .04, r) * (1. - smoothstep(1.02, 1.3, r));
      i1 += f * stroke(r - (lr + .05) * (1. + .3 * petal), .006, aa);
      i2 += f * stroke(q.y, .003, aa) * smoothstep(lr + .03, lr + .1, r) * (1. - smoothstep(.98, 1.12, r));
      i2 += f * .55 * smoothstep(.74, 1., .5 + .5 * cos(TAU * (rr * 22. + nn * 2.6 - t * .1))) * (1. - smoothstep(.9, 1.25, r));
      vec2 dc = .94 * vec2(cos(TAU / n * .5), sin(TAU / n * .5));
      i2 += f * (1. - smoothstep(.016, .016 + aa, length(q - dc)));
      o = over(ink(c2, i2 * .9), o);
      o = over(ink(c1, i1), o);
      // etichetta con il nome (la stessa texture del 3D), si stringe a gioiello centrale
      float lm = 1. - smoothstep(lr - aa, lr + aa, r);
      if (lm > 0.) {
        vec2 lp = rot2(p, rot) / (2. * lr) + .5;
        vec3 lab = pow(texture2D(uLabel, lp).rgb, vec3(1. / 2.2));
        o = over(vec4(lab * lm, lm), o);
      }
    } else if (mode < 1.5) {
      // 1 · CALEIDOSCOPIO a N spicchi (Goa a 8, Ibiza a 10 con la pulsazione)
      float ka = kfold(a + rot, n);
      vec2 q = r * vec2(cos(ka), sin(ka));
      float nn = fbm(q * 2.6 + vec2(-t * .08, t * .03));
      for (int k = 0; k < 4; k++) {
        float fk = float(k);
        float R = .2 + .2 * fk;
        float pr = R * (1. + (.17 + .04 * fk) * cos(ka * n * (k < 2 ? 1. : 2.)));
        i1 += stroke(r - pr - .03 * (nn - .5), .005 + .0025 * fk, aa);
      }
      i1 += stroke(q.y, .004, aa) * smoothstep(.12, .18, r) * (1. - smoothstep(.96, 1.02, r));
      i1 += stroke(r - .1 * (1. + .35 * cos(ka * n * 2.)), .006, aa);
      i1 += stroke(r - 1.02, .004, aa);
      float rings = .5 + .5 * cos(TAU * (r * 24. + nn * 2.4 - t * .12));
      i2 += smoothstep(.72, 1., rings) * .7 * (1. - smoothstep(.85, 1.15, r)) * smoothstep(.1, .2, r);
      vec2 dc = .9 * vec2(cos(TAU / n * .5), sin(TAU / n * .5));
      i2 += 1. - smoothstep(.022, .022 + aa, length(q - dc));
      i2 += 1. - smoothstep(.012, .012 + aa, length(q - vec2(.62, 0.)));
      i2 += pulse * stroke(r - 1.1 - pulse * .05, .01, aa) ;
      o = over(ink(c1, i1), ink(c2, i2 * .85));
    } else if (mode < 2.5) {
      // 2 · IL SOLE SULL'OCEANO (Gran Canaria): sole a righe, raggi, mare in prospettiva, riflesso
      float hz = -.66;
      if (p.y > hz) {
        float sun = 1. - smoothstep(.5 - aa, .5 + aa, r);
        float yy = (p.y + .5);
        float duty = mix(.2, .92, smoothstep(-.5, .45, p.y));
        float stripe = smoothstep(duty + aa * 12., duty, abs(fract(p.y * 12. + .5) - .5) * 2.);
        o = ink(c1, sun * stripe);
        float ka = kfold(a + rot * .3, n);
        vec2 q = r * vec2(cos(ka), sin(ka));
        float longRay = step(.5, fract((a + rot * .3) / (TAU / n) * .5 + .25));
        i1 += stroke(q.y, .0035, aa) * smoothstep(.6, .66, r) * (1. - smoothstep(mix(.9, 1.35, longRay), mix(1., 1.45, longRay), r));
        i2 += stroke(r - .58, .004, aa) + stroke(r - .64, .0025, aa) * .7;
        i1 *= smoothstep(hz, hz + .05, p.y);
        i2 *= smoothstep(hz, hz + .05, p.y);
      } else {
        float d = hz - p.y;
        float z = 1. / (d + .03);
        float w = vnoise(vec2(p.x * 3. / (d + .2), z * .8 - t * .4));
        float lines = stroke(fract(z * .5 + t * .06 + w * .35) - .5, .07, aa * z * z * .5);
        float col = 1. - smoothstep(.3 + d * .7, .4 + d * .9, abs(p.x));
        i1 += lines * col * (.5 + .5 * w) * (1. - smoothstep(.45, .7, d));
        i2 += lines * (1. - col) * .35 * (1. - smoothstep(.2, .7, d)) * (1. - smoothstep(1.2, 1.8, abs(p.x)));
        i1 += stroke(d, .003, aa) * (1. - smoothstep(1.4, 1.9, abs(p.x)));
      }
      o = over(over(ink(c2, i2), ink(c1, i1)), o);
    } else if (mode < 3.5) {
      // 3 · LA STRADA DI NOTTE (Madrid): stretta, verticale, specchiata sopra e sotto il punto di fuga
      vec2 v = p - vec2(0., .02);
      float d = max(abs(v.y), .002);
      float u = v.x / d;
      float z = 1. / d;
      float zz = z * .55 + t * .9 * sign(v.y + 1e-4) + rot * .2;
      float aaU = aa / d;
      float m = smoothstep(.03, .12, d) * (1. - smoothstep(1., 1.3, d));
      i1 += stroke(abs(u) - .95, .03, aaU) * m;
      i1 += stroke(abs(u) - .32, .02, aaU) * step(.5, fract(zz)) * m;
      i1 += stroke(abs(u) - 2.4, .02, aaU) * m * .6;
      float ph = fract(zz * .5);
      float lamp = exp(-pow((abs(u) - 1.6) * 3.2, 2.) - pow((ph - .5) * 6., 2.));
      i2 += lamp * m * 1.3;
      float win = step(.55, fract(u * 1.3)) * step(.5, fract(zz * 1.7 + floor(u * 1.3) * .37)) * step(2.6, abs(u));
      i2 += win * .25 * m;
      i2 += exp(-length(v * vec2(2.2, 7.)) * 2.6) * .9;
      float band = 1. - smoothstep(.62, .78, abs(p.x));
      i1 *= band; i2 *= band;
      o = over(ink(c2, i2), ink(c1, i1));
    } else if (mode < 4.5) {
      // 4 · ANELLI NETTI (KNTXT): pochi, precisi, con archi tratteggiati che girano
      float k = r * 20.;
      float id = floor(k);
      float h = hash(vec2(id, 3.7));
      float w = mix(.03, .2, h * h);
      float on = step(.16, r) * (1. - smoothstep(1., 1.01, r));
      i1 += stroke(fract(k) - .5, w, aa * 20.) * on * step(.25, h);
      float ang = a + rot * (h - .5) * 3. + t * (h - .5) * .2;
      float dash = step(.45, fract(ang / TAU * (6. + floor(h * 30.))));
      i2 += stroke(fract(k) - .5, .14, aa * 20.) * dash * step(.82, h) * on;
      i1 += stroke(r - 1.08, .002, aa);
      i1 += (stroke(p.y, .0015, aa) + stroke(p.x, .0015, aa)) * smoothstep(1.1, 1.14, r) * (1. - smoothstep(1.45, 1.6, r));
      i2 += 1. - smoothstep(.03, .03 + aa, r);
      o = over(ink(c2, i2), ink(c1, i1));
    } else if (mode < 5.5) {
      // 5 · IL ROSONE GOTICO (ARTCORE): trafori, archi a sesto acuto, oculi, vetri che respirano
      float ka = kfold(a + rot, n);
      vec2 q = r * vec2(cos(ka), sin(ka));
      float seg = TAU / n;
      i1 += stroke(r - 1., .014, aa) + stroke(r - .94, .006, aa) + stroke(r - .3, .008, aa);
      vec2 oc = .86 * vec2(cos(seg * .5), sin(seg * .5));
      float ocd = length(q - oc) - .05;
      i1 += stroke(ocd, .006, aa);
      // lancetta: lati dritti fino a x0, poi arco acuto (due archi di raggio 2w con centri sui lati opposti)
      float hw = .075, x0 = .62, b0 = .34;
      vec2 u = vec2(q.x, q.y);
      float side = max(abs(u.y) - hw, b0 - u.x);
      float arch = max(length(u - vec2(x0, -hw)) - 2. * hw, length(u - vec2(x0, hw)) - 2. * hw);
      float lan = u.x < x0 ? side : max(arch, b0 - u.x);
      i1 += stroke(lan, .006, aa);
      float tre = length(u - vec2(x0 + .045, 0.)) - .03;
      i1 += stroke(tre, .004, aa);
      // montanti tra gli spicchi
      vec2 e = vec2(-sin(seg * .5), cos(seg * .5));
      i1 += stroke(dot(q, e), .006, aa) * smoothstep(.3, .32, r) * (1. - smoothstep(.93, .95, r));
      // centro: rosetta a foglie
      i1 += stroke(length(q - vec2(.15, 0.)) - .1, .005, aa) * (1. - smoothstep(.29, .31, r));
      // vetro
      float glass = (1. - smoothstep(-aa, aa, lan)) + (1. - smoothstep(-aa, aa, ocd)) * .8;
      float flick = .45 + .55 * fbm(q * 7. + vec2(t * .15, 0.));
      o = ink(c2, glass * flick * .75);
      o = over(ink(c1, i1), o);
    } else if (mode < 6.5) {
      // 6 · LANCE (Warriors): raggi affilati che ruotano
      float ka = kfold(a + rot, n);
      vec2 q = r * vec2(cos(ka), sin(ka));
      float w = .045 * (1. - smoothstep(.15, 1.05, r));
      float spear = 1. - smoothstep(w, w + aa, q.y);
      float flow = .55 + .45 * vnoise(vec2(r * 5. - t * .7, floor((a + rot) / (TAU / n))));
      i1 += spear * smoothstep(.16, .26, r) * (1. - smoothstep(.98, 1.04, r)) * flow;
      i2 += stroke(r - .12, .006, aa) + stroke(r - 1.12, .003, aa) * .8;
      o = over(ink(c2, i2), ink(c1, i1));
    } else if (mode < 7.5) {
      // 7 · ANELLI CHE SALGONO (la scalata)
      float lift = t * .05 + rot * .05;
      for (int k = 0; k < 9; k++) {
        float fk = float(k);
        float ph = fract(fk / 9. + lift);
        float yk = mix(-1.05, 1.05, ph);
        float rx = mix(.95, .28, ph);
        float ry = rx * .22;
        vec2 e = vec2(p.x / rx, (p.y - yk) / ry);
        float le = length(e);
        float g = length(e / vec2(rx, ry));
        float d = (le - 1.) * le / max(g, 1e-3);
        float fade = smoothstep(0., .12, ph) * (1. - smoothstep(.85, 1., ph));
        i1 += stroke(d, .004, aa) * fade;
      }
      float yl = mix(-.75, .85, prog);
      float rxl = mix(.95, .28, (yl + 1.05) / 2.1);
      vec2 el = vec2(p.x / rxl, (p.y - yl) / (rxl * .22));
      float gl = length(el / vec2(rxl, rxl * .22));
      float dl = (length(el) - 1.) * length(el) / max(gl, 1e-3);
      i2 += stroke(dl, .01, aa);
      i1 += stroke(p.x, .0015, aa) * (1. - smoothstep(1., 1.1, abs(p.y)));
      o = over(ink(c2, i2), ink(c1, i1));
    } else {
      // 9 · TREDICI ANELLI = TREDICI TRACCE (Arte Como Amante)
      float lit = prog * 1.12 * 13.;
      for (int k = 0; k < 13; k++) {
        float fk = float(k);
        float R = .2 + fk * .064;
        float on = clamp(lit - fk, 0., 1.);
        i1 += stroke(r - R, mix(.0022, .006, on), aa) * mix(.35, 1., on);
        float ang = t * (.12 + fk * .017) * (mod(fk, 2.) < .5 ? 1. : -1.) + fk * 2.39 + rot;
        vec2 mp = R * vec2(cos(ang), sin(ang));
        i2 += (1. - smoothstep(.014, .014 + aa, length(p - mp))) * on;
      }
      i2 += 1. - smoothstep(.06, .06 + aa, r);
      o = over(ink(c2, i2), ink(c1, i1));
    }
    o *= s1.w;
    o = over(o, vec4(bg, 1.) * s2.w);
    return o;
  }

  void main() {
    vec2 css = vec2(vUv.x * uScreen.x, (1. - vUv.y) * uScreen.y);
    vec4 o;
    float dw = length(css - uWipe.xy) - uWipe.z;
    if (uWipe.z <= 0.) o = shade(css, uA0, uA1, uA2, uAc1, uAc2, uAbg);
    else if (dw < -3.) o = shade(css, uB0, uB1, uB2, uBc1, uBc2, uBbg);
    else if (dw > 3.) o = shade(css, uA0, uA1, uA2, uAc1, uAc2, uAbg);
    else o = mix(shade(css, uA0, uA1, uA2, uAc1, uAc2, uAbg), shade(css, uB0, uB1, uB2, uBc1, uBc2, uBbg), smoothstep(3., -3., dw));
    // il bordo del cerchio che si apre: una linea di luce del colore del nuovo blocco
    if (uWipe.z > 0.) o = over(ink(uBc2, stroke(dw, 1., 2.) * .7), o);
    // zona quieta sotto i testi
    vec2 qd = max(uQuiet.xy - css, css - uQuiet.zw);
    float qm = 1. - smoothstep(-40., 90., max(qd.x, qd.y));
    o *= (1. - uQuietK * qm) * uFade;
    gl_FragColor = o;
  }
`;

// fascio di luce: cono additivo che sfuma sui bordi e verso il basso
const BEAM_VERT = /* glsl */`
  varying float vH; varying vec3 vN; varying vec3 vV;
  void main() {
    vH = uv.y;
    vec4 w = modelMatrix * vec4(position, 1.0);
    vN = normalize(mat3(modelMatrix) * normal);
    vV = normalize(cameraPosition - w.xyz);
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;
const BEAM_FRAG = /* glsl */`
  uniform float uA; uniform vec3 uC;
  varying float vH; varying vec3 vN; varying vec3 vV;
  void main() {
    float edge = pow(abs(dot(normalize(vN), normalize(vV))), 1.6);
    float a = edge * smoothstep(0., .35, vH) * (1. - smoothstep(.75, 1., vH)) * uA;
    gl_FragColor = vec4(uC * a, a);
  }
`;
const DUST_VERT = /* glsl */`
  attribute vec4 aRnd;
  uniform float uTime, uPR, uSize;
  varying float vA;
  void main() {
    vec3 p = position;
    p.y += sin(uTime * (.12 + aRnd.x * .2) + aRnd.y * 6.28) * .06;
    p.x += sin(uTime * (.1 + aRnd.z * .15) + aRnd.w * 6.28) * .08;
    p.z += cos(uTime * (.08 + aRnd.y * .1) + aRnd.x * 6.28) * .06;
    vec4 mv = modelViewMatrix * vec4(p, 1.);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = uSize * uPR * (.5 + aRnd.w) * (3. / -mv.z);
    vA = (.35 + .65 * aRnd.z) * (.6 + .4 * sin(uTime * (1. + aRnd.x * 2.) + aRnd.y * 20.));
  }
`;
const DUST_FRAG = /* glsl */`
  uniform float uA; uniform vec3 uC;
  varying float vA;
  void main() {
    float d = length(gl_PointCoord - .5);
    if (d > .5) discard;
    float a = smoothstep(.5, .05, d) * vA * uA;
    gl_FragColor = vec4(uC * a, a);
  }
`;

/* ------------------------------------------------------------------ */
/* ETICHETTA: nero, anelli d'oro, il nome in gotico sull'arco          */
/* ------------------------------------------------------------------ */
function labelCanvas() {
  const S = 1024, C = S / 2, TAU = Math.PI * 2;
  const cv = document.createElement('canvas'); cv.width = cv.height = S;
  const x = cv.getContext('2d');
  const g = x.createRadialGradient(C, C, 40, C, C, C);
  g.addColorStop(0, '#1d0e10'); g.addColorStop(1, '#0d0708');
  x.fillStyle = g; x.beginPath(); x.arc(C, C, C, 0, TAU); x.fill();
  const ring = (r, w, a = 0.85) => { x.lineWidth = w; x.strokeStyle = `rgba(201,162,74,${a})`; x.beginPath(); x.arc(C, C, r, 0, TAU); x.stroke(); };
  ring(492, 4); ring(476, 1.5); ring(300, 2, 0.7); ring(140, 1.5, 0.6);
  // stella a 8 punte (gli 8 spicchi di Goa) attorno al foro
  x.fillStyle = 'rgba(201,162,74,.9)';
  x.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU - Math.PI / 2, rr = i % 2 ? 46 : 112;
    x.lineTo(C + Math.cos(a) * rr, C + Math.sin(a) * rr);
  }
  x.closePath(); x.fill();
  x.fillStyle = '#0d0708'; x.beginPath(); x.arc(C, C, 30, 0, TAU); x.fill();
  // testo su arco: in alto il nome, in basso "Psymama"
  const arcText = (str, R, size, top) => {
    x.font = `700 ${size}px ${GOTH}`;
    x.fillStyle = '#d9b45c'; x.textAlign = 'center'; x.textBaseline = 'middle';
    const chars = [...str];
    const ws = chars.map((ch) => x.measureText(ch).width);
    const total = ws.reduce((s, w) => s + w, 0);
    let acc = -total / 2;
    chars.forEach((ch, i) => {
      const mid = (acc + ws[i] / 2) / R;
      acc += ws[i];
      const th = top ? -Math.PI / 2 + mid : Math.PI / 2 - mid;
      x.save();
      x.translate(C + Math.cos(th) * R, C + Math.sin(th) * R);
      x.rotate(top ? th + Math.PI / 2 : th - Math.PI / 2);
      x.fillText(ch, 0, 0);
      x.restore();
    });
  };
  arcText('Indira Paganotto', 392, 92, true);
  arcText('Psymama', 400, 58, false);
  return cv;
}

/* ------------------------------------------------------------------ */
/* STATI DEL MANDALA PER BLOCCO                                        */
/* ------------------------------------------------------------------ */
// mode: 0 disco/piega · 1 caleidoscopio · 2 sole/oceano · 3 strada · 4 anelli · 5 rosone · 6 lance · 7 scalata · 9 tredici anelli
// d / m: desktop / mobile → centro (frazioni dello schermo), s = raggio in unità (metà altezza desktop, metà larghezza mobile),
// q = zona quieta sotto i testi [x0, y0, x1, y1] in frazioni, qk = quanto si spegne lì
const ST = {
  goa:      { mode: 1, n: 8, alpha: 0.9, rk: 0.6, c1: 'blood', c2: 'black', bg: 'saffron',
              d: { cx: 0.7, cy: 0.5, s: 0.96, q: [0, 0.05, 0.47, 0.95], qk: 0.7 }, m: { cx: 0.5, cy: 0.26, s: 0.98, q: [0, 0.42, 1, 1], qk: 0.78 } },
  canaria:  { mode: 2, n: 28, alpha: 0.95, rk: 0.4, c1: 'saffron', c2: 'blood', bg: 'volcanic',
              d: { cx: 0.5, cy: 0.36, s: 0.62, q: [0.66, 0.5, 1, 1], qk: 0.75 }, m: { cx: 0.5, cy: 0.24, s: 0.7, q: [0, 0.56, 1, 1], qk: 0.8 } },
  madrid:   { mode: 3, n: 1, alpha: 0.85, rk: 0.6, c1: 'bone', c2: 'saffron', bg: 'blood',
              d: { cx: 0.5, cy: 0.5, s: 1.0, q: [0.67, 0.1, 1, 0.9], qk: 0.6 }, m: { cx: 0.5, cy: 0.3, s: 0.62, q: [0, 0.4, 1, 1], qk: 0.82 } },
  kntxt:    { mode: 4, n: 1, alpha: 0.85, rk: 0.6, c1: 'black', c2: 'blood', bg: 'bone',
              d: { cx: 0.3, cy: 0.5, s: 0.86, q: [0.53, 0.05, 1, 0.95], qk: 0.75 }, m: { cx: 0.5, cy: 0.25, s: 0.85, q: [0, 0.4, 1, 1], qk: 0.85 } },
  artcore:  { mode: 5, n: 12, alpha: 0.95, rk: 0.25, c1: 'gold', c2: 'blood', bg: 'violet', grow: 0.25,
              d: { cx: 0.5, cy: 0.31, s: 0.42, q: [0, 0.62, 1, 1], qk: 0.55 }, m: { cx: 0.5, cy: 0.17, s: 0.62, q: [0, 0.3, 1, 1], qk: 0.7 } },
  warriors: { mode: 6, n: 18, alpha: 0.7, rk: 0.8, c1: 'blood', c2: 'bone', bg: 'black',
              d: { cx: 0.5, cy: 0.46, s: 1.15, q: [0, 0.7, 0.42, 1], qk: 0.6 }, m: { cx: 0.5, cy: 0.38, s: 1.5, q: [0, 0.68, 1, 1], qk: 0.8 } },
  climb:    { mode: 7, n: 1, alpha: 0.9, rk: 0.4, c1: 'black', c2: 'blood', bg: 'gold',
              d: { cx: 0.72, cy: 0.5, s: 0.95, q: [0, 0.04, 0.5, 0.96], qk: 0.75 }, m: { cx: 0.5, cy: 0.28, s: 0.8, q: [0, 0.4, 1, 1], qk: 0.85 } },
  ibiza:    { mode: 1, n: 10, alpha: 0.6, rk: 0.6, c1: 'bone', c2: 'saffron', bg: 'blood', beat: 1,
              d: { cx: 0.74, cy: 0.5, s: 0.86, q: [0, 0.04, 0.52, 0.96], qk: 0.7 }, m: { cx: 0.5, cy: 0.22, s: 0.8, q: [0, 0.34, 1, 1], qk: 0.85 } },
  album:    { mode: 9, n: 1, alpha: 0.9, rk: 0.6, c1: 'blood', c2: 'black', bg: 'bone',
              d: { cx: 0.72, cy: 0.5, s: 0.95, q: [0, 0.04, 0.52, 0.96], qk: 0.7 }, m: { cx: 0.5, cy: 0.25, s: 0.86, q: [0, 0.38, 1, 1], qk: 0.85 } },
};

/* ------------------------------------------------------------------ */
/* SCENA                                                               */
/* ------------------------------------------------------------------ */
function buildScene(labelCv) {
  const FOV = 32;
  const stage = createStage({ fov: FOV, near: 0.004, far: 80, cameraPosition: [0, 3, 3], toneMapping: THREE.ACESFilmicToneMapping, exposure: 1.1 });
  const { scene, camera, renderer } = stage;
  const TAU = Math.PI * 2;

  // ambiente per i metalli: stanza nera con un softbox bianco in alto a sinistra, una luce rossa a destra, una striscia calda
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  const panel = (w, h, hex, k, pos) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(hex).multiplyScalar(k), side: THREE.DoubleSide }));
    m.position.set(...pos); m.lookAt(0, 0, 0); envScene.add(m);
  };
  panel(7, 3, 0xffffff, 4, [-4, 6, -3]);
  panel(4, 3, 0xff1a22, 3, [6, 2, 1]);
  panel(9, 0.5, 0xffe2c8, 1.4, [0, 2.5, 6]);
  panel(3, 3, 0x551018, 1, [0, -5, 0]);
  const envRT = pmrem.fromScene(envScene, 0.03);
  scene.environment = envRT.texture;
  scene.environmentIntensity = 0;
  pmrem.dispose();

  const L1 = new THREE.Vector3(-3, 5, -2).normalize();
  const L2 = new THREE.Vector3(5, 1.5, 1).normalize();
  const key = new THREE.DirectionalLight(0xfff1e6, 0);
  key.position.copy(L1).multiplyScalar(6);
  const rim = new THREE.DirectionalLight(0xff2030, 0);
  rim.position.copy(L2).multiplyScalar(6);
  scene.add(key, rim);

  /* --- il giradischi: disco, etichetta, piatto, braccio ------------- */
  const deck = new THREE.Group();
  deck.rotation.x = -Math.PI / 2;
  scene.add(deck);
  const spinG = new THREE.Group();
  deck.add(spinG);

  const vinylU = {
    uL1: { value: L1 }, uL2: { value: L2 }, uRed: { value: COL.blood.clone() }, uRedLight: { value: new THREE.Vector3(1, 0.15, 0.18) },
    uLight: { value: 0 }, uL3: { value: new THREE.Vector3(0, 1, 0) }, uL3k: { value: 0 },
  };
  const vinyl = new THREE.Mesh(new THREE.RingGeometry(0.335, 1, M ? 180 : 288, 1), new THREE.ShaderMaterial({ vertexShader: VINYL_VERT, fragmentShader: VINYL_FRAG, uniforms: vinylU }));
  spinG.add(vinyl);
  const redEdge = new THREE.MeshStandardMaterial({ color: 0x7a0610, roughness: 0.25, metalness: 0, emissive: 0x3a0207 });
  const edge = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.012, 160, 1, true), redEdge);
  edge.rotation.x = Math.PI / 2; edge.position.z = -0.006;
  spinG.add(edge);
  const labelTex = new THREE.CanvasTexture(labelCv);
  labelTex.colorSpace = THREE.SRGBColorSpace;
  labelTex.anisotropy = 4;
  const label = new THREE.Mesh(new THREE.CircleGeometry(0.335, 96), new THREE.MeshStandardMaterial({ map: labelTex, roughness: 0.55, metalness: 0.05 }));
  label.position.z = 0.0008;
  spinG.add(label);

  const chrome = new THREE.MeshStandardMaterial({ color: 0xdadada, metalness: 1, roughness: 0.2 });
  const blackM = new THREE.MeshStandardMaterial({ color: 0x0c0b0b, metalness: 0.35, roughness: 0.4 });
  const goldM = new THREE.MeshStandardMaterial({ color: 0xc9a24a, metalness: 1, roughness: 0.28 });
  const spindle = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.05, 20), chrome);
  spindle.rotation.x = Math.PI / 2; spindle.position.z = 0.02;
  deck.add(spindle);
  const platter = new THREE.Mesh(new THREE.CylinderGeometry(1.04, 1.04, 0.05, 128), new THREE.MeshStandardMaterial({ color: 0x0d0b0b, roughness: 0.85, metalness: 0.1 }));
  platter.rotation.x = Math.PI / 2; platter.position.z = -0.037;
  deck.add(platter);
  const rimRing = new THREE.Mesh(new THREE.CylinderGeometry(1.046, 1.046, 0.052, 128, 1, true), chrome);
  rimRing.rotation.x = Math.PI / 2; rimRing.position.z = -0.037;
  deck.add(rimRing);
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.95, 2.4, 0.14), new THREE.MeshStandardMaterial({ color: 0x0b0808, roughness: 0.34, metalness: 0.45 }));
  plinth.position.set(0.3, 0.05, -0.132);
  deck.add(plinth);

  // braccio: perno in alto a destra, puntina a r = 0.72
  const P = new THREE.Vector2(1.22, 0.78);
  const tipR = 0.72, tipA = -0.245;
  const tip = new THREE.Vector2(Math.cos(tipA) * tipR, Math.sin(tipA) * tipR);
  const L = tip.clone().sub(P).length();
  const swingPlay = Math.atan2(tip.y - P.y, tip.x - P.x);
  const swingRest = -Math.PI / 2 + 0.02;
  const armRoot = new THREE.Group();
  armRoot.position.set(P.x, P.y, 0);
  deck.add(armRoot);
  const add = (geo, mat, pos, rot, parent) => { const m = new THREE.Mesh(geo, mat); m.position.set(...pos); if (rot) m.rotation.set(...rot); parent.add(m); return m; };
  // base fissa
  add(new THREE.CylinderGeometry(0.13, 0.14, 0.03, 48), blackM, [0, 0, -0.047], [Math.PI / 2, 0, 0], armRoot);
  add(new THREE.CylinderGeometry(0.1, 0.1, 0.012, 48), chrome, [0, 0, -0.028], [Math.PI / 2, 0, 0], armRoot);
  add(new THREE.CylinderGeometry(0.022, 0.026, 0.1, 20), chrome, [0, 0, 0.02], [Math.PI / 2, 0, 0], armRoot);
  // poggiabraccio
  add(new THREE.CylinderGeometry(0.012, 0.012, 0.085, 12), chrome, [0.02, -0.33, 0.0], [Math.PI / 2, 0, 0], armRoot);
  add(new THREE.BoxGeometry(0.05, 0.02, 0.012), blackM, [0.02, -0.33, 0.045], null, armRoot);
  const armSwing = new THREE.Group();
  armRoot.add(armSwing);
  const armLift = new THREE.Group();
  armLift.position.z = 0.075;
  armSwing.add(armLift);
  add(new THREE.SphereGeometry(0.034, 24, 16), chrome, [0, 0, 0], null, armLift);
  add(new THREE.CylinderGeometry(0.04, 0.04, 0.012, 32), goldM, [0, 0, -0.004], [Math.PI / 2, 0, 0], armLift);
  const tubeLen = L - 0.13;
  add(new THREE.CylinderGeometry(0.0125, 0.0125, tubeLen, 16), chrome, [tubeLen / 2, 0, 0], [0, 0, -Math.PI / 2], armLift);
  add(new THREE.CylinderGeometry(0.0095, 0.0095, 0.2, 12), chrome, [-0.1, 0, 0], [0, 0, -Math.PI / 2], armLift);
  add(new THREE.CylinderGeometry(0.044, 0.044, 0.075, 32), blackM, [-0.2, 0, 0], [0, 0, -Math.PI / 2], armLift);
  add(new THREE.CylinderGeometry(0.046, 0.046, 0.008, 32), goldM, [-0.165, 0, 0], [0, 0, -Math.PI / 2], armLift);
  // conchiglia, testina, cantilever, puntina
  const shell = new THREE.Group();
  shell.position.set(L - 0.035, 0, 0);
  armLift.add(shell);
  add(new THREE.BoxGeometry(0.15, 0.052, 0.01), blackM, [0, 0, -0.008], null, shell);
  add(new THREE.BoxGeometry(0.15, 0.004, 0.012), goldM, [0, 0.027, -0.008], null, shell);
  add(new THREE.CylinderGeometry(0.0045, 0.0045, 0.06, 10), chrome, [-0.01, 0.05, -0.004], [0, 0, 0.5], shell);
  add(new THREE.BoxGeometry(0.062, 0.036, 0.034), blackM, [0.02, 0, -0.03], null, shell);
  add(new THREE.BoxGeometry(0.062, 0.037, 0.005), new THREE.MeshStandardMaterial({ color: 0xc3121e, roughness: 0.35, metalness: 0.2 }), [0.02, 0, -0.042], null, shell);
  // cantilever: dal fondo della testina alla punta (L, 0, -0.073)
  const cantA = new THREE.Vector3(L - 0.009, 0, -0.047), cantB = new THREE.Vector3(L, 0, -0.0728);
  const cant = add(new THREE.CylinderGeometry(0.0016, 0.0022, cantA.distanceTo(cantB), 8), goldM, [0, 0, 0], null, armLift);
  cant.position.copy(cantA).add(cantB).multiplyScalar(0.5);
  cant.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), cantB.clone().sub(cantA).normalize());
  add(new THREE.ConeGeometry(0.0022, 0.004, 8), chrome, [L, 0, -0.0728], [-Math.PI / 2, 0, 0], armLift);

  const armPose = (play, lift) => {
    armSwing.rotation.z = lerp(swingRest, swingPlay, play);
    armLift.rotation.y = -0.13 * lift;
  };
  armPose(1, 0);

  /* --- fascio di luce e polvere ------------------------------------- */
  const lampPos = new THREE.Vector3(-2.6, 4.6, -1.8);
  const beamLen = lampPos.length();
  const beamU = { uA: { value: 0 }, uC: { value: new THREE.Vector3(1, 0.86, 0.8) } };
  const additive = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
  const beamGeo = new THREE.CylinderGeometry(0.06, 1.25, beamLen, 48, 1, true);
  beamGeo.translate(0, -beamLen / 2, 0);
  const beam = new THREE.Mesh(beamGeo, new THREE.ShaderMaterial({ vertexShader: BEAM_VERT, fragmentShader: BEAM_FRAG, uniforms: beamU, side: THREE.DoubleSide, ...additive }));
  beam.position.copy(lampPos);
  beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), lampPos.clone().negate().normalize());
  beam.renderOrder = 3;
  scene.add(beam);

  const DN = M ? 450 : 1300;
  const dpos = new Float32Array(DN * 3), drnd = new Float32Array(DN * 4);
  const axis = lampPos.clone().negate().normalize();
  const ortho1 = new THREE.Vector3(1, 0, 0).cross(axis).normalize(), ortho2 = axis.clone().cross(ortho1).normalize();
  for (let i = 0; i < DN; i++) {
    const h = 0.25 + Math.random() * 0.75;
    const rad = 1.25 * h * Math.sqrt(Math.random()) * 0.95;
    const th = Math.random() * TAU;
    const pt = lampPos.clone().addScaledVector(axis, h * beamLen).addScaledVector(ortho1, Math.cos(th) * rad).addScaledVector(ortho2, Math.sin(th) * rad);
    dpos.set([pt.x, pt.y, pt.z], i * 3);
    for (let k = 0; k < 4; k++) drnd[i * 4 + k] = Math.random();
  }
  const dGeo = new THREE.BufferGeometry();
  dGeo.setAttribute('position', new THREE.BufferAttribute(dpos, 3));
  dGeo.setAttribute('aRnd', new THREE.BufferAttribute(drnd, 4));
  const dustU = { uTime: { value: 0 }, uPR: { value: renderer.getPixelRatio() }, uSize: { value: M ? 5 : 6 }, uA: { value: 0 }, uC: { value: new THREE.Vector3(1, 0.9, 0.85) } };
  const dust = new THREE.Points(dGeo, new THREE.ShaderMaterial({ vertexShader: DUST_VERT, fragmentShader: DUST_FRAG, uniforms: dustU, ...additive }));
  dust.frustumCulled = false;
  dust.renderOrder = 4;
  scene.add(dust);

  /* --- mandala: render target ridotto + quad a tutto schermo ------- */
  // qualità adattiva: il mandala parte a 0.72 (0.5 su mobile) della risoluzione e scende se i frame rallentano
  const mqMax = M ? 0.5 : 0.72;
  let mq = mqMax, qAcc = 0, qN = 0, prK = 1;
  const prBase = renderer.getPixelRatio();
  const rt = new THREE.WebGLRenderTarget(2, 2, { depthBuffer: false, stencilBuffer: false });
  const mScene = new THREE.Scene();
  const mCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const v4 = () => ({ value: new THREE.Vector4() });
  const v3 = () => ({ value: new THREE.Vector3() });
  const mU = {
    uRes: { value: new THREE.Vector2(2, 2) }, uScreen: { value: new THREE.Vector2(1, 1) }, uTime: { value: 0 }, uFade: { value: 0 },
    uQuietK: { value: 0 }, uQuiet: v4(), uSheen: { value: 2.2 }, uSheen2: { value: 0.3 },
    uA0: v4(), uA1: v4(), uA2: v4(), uB0: v4(), uB1: v4(), uB2: v4(),
    uAc1: v3(), uAc2: v3(), uAbg: v3(), uBc1: v3(), uBc2: v3(), uBbg: v3(), uWipe: v3(),
    uLabel: { value: labelTex },
  };
  const mMat = new THREE.ShaderMaterial({ vertexShader: FS_VERT, fragmentShader: MANDALA_FRAG(M ? 2 : 3), uniforms: mU, depthTest: false, depthWrite: false });
  const mQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mMat);
  mQuad.frustumCulled = false;
  mScene.add(mQuad);
  const show = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    vertexShader: FS_VERT,
    fragmentShader: 'uniform sampler2D uTex; varying vec2 vUv; void main() { gl_FragColor = texture2D(uTex, vUv); }',
    uniforms: { uTex: { value: rt.texture } }, depthTest: false, depthWrite: false, ...additive,
  }));
  show.frustumCulled = false;
  show.renderOrder = 10;
  scene.add(show);

  let W = window.innerWidth, H = window.innerHeight;
  const sizeRT = () => {
    W = window.innerWidth; H = window.innerHeight;
    const pr = renderer.getPixelRatio();
    rt.setSize(Math.max(2, Math.round(W * pr * mq)), Math.max(2, Math.round(H * pr * mq)));
    mU.uRes.value.set(rt.width, rt.height);
    mU.uScreen.value.set(W, H);
    dustU.uPR.value = pr;
  };
  sizeRT();
  stage.onResize(sizeRT);

  /* --- camera dell'apertura (s: 0 macro → 0.42 disco intero → 0.8 di fronte e vicinissimo) --- */
  const tipWorld = new THREE.Vector3(tip.x, 0.003, -tip.y);
  const dirMacro = new THREE.Vector3(-0.78, 0.2, 0.6).normalize();
  const dirOver = new THREE.Vector3(0, 0.72, 0.69).normalize();
  const tiltAngle = Math.acos(dirOver.y);
  const camTarget = new THREE.Vector3();
  const tmpDir = new THREE.Vector3();
  const fitK = () => Math.max(1, (M ? 1.3 : 1.62) / camera.aspect);
  const fillDist = () => (H / 2) / (0.64 * Math.hypot(W, H) * Math.tan(THREE.MathUtils.degToRad(FOV / 2)));
  const fillPx = () => 0.64 * Math.hypot(W, H);
  function camState(s) {
    const k = fitK();
    const dMacro = M ? 0.24 : 0.17, dOver = 4.5 * k;
    const over = new THREE.Vector3(0, (M ? 0.36 : 0.31) * k, 0.04);
    let tilt = 0;
    if (s <= 0.42) {
      const e = sm(0, 0.42, s);
      const eT = sm(0.02, 0.36, s);
      camTarget.lerpVectors(tipWorld, over, eT);
      tmpDir.lerpVectors(dirMacro, dirOver, e).normalize();
      const dist = Math.exp(lerp(Math.log(dMacro), Math.log(dOver), Math.pow(e, 1.15)));
      camera.position.copy(camTarget).addScaledVector(tmpDir, dist);
    } else {
      const tt = sm(0.55, 0.68, s);
      tilt = tt;
      camTarget.copy(over).multiplyScalar(1 - sm(0.53, 0.66, s));
      const drift = 1 + 0.035 * sm(0.42, 0.55, s);
      const dist = Math.exp(lerp(Math.log(dOver * drift), Math.log(fillDist()), sm(0.6, 0.8, s)));
      camera.position.copy(camTarget).addScaledVector(dirOver, dist);
    }
    camera.lookAt(camTarget);
    deck.rotation.x = -Math.PI / 2 + tilt * tiltAngle;
  }

  /* --- piano di sezioni → stati del mandala ------------------------ */
  const plan = ['hero', 'goa', 'canaria', 'madrid', 'kntxt', 'artcore', 'warriors', 'climb', 'ibiza', 'album', 'finale'].map((id) => {
    const el = document.getElementById(id);
    const th = el.dataset.theme;
    return { id, el, bgCss: HEX[th], fgCss: FG[th], st: ST[id] || null };
  });
  let marks = [], heroSpan = 1;
  function measure() {
    const y0 = window.scrollY;
    marks = plan.map((p) => {
      const r = p.el.getBoundingClientRect();
      const top = r.top + y0, bottom = r.bottom + y0;
      let a = top - vh() * 0.3, b = bottom - vh() * 1.0;
      if (b < a) b = a;
      return { a, b, p, top, h: p.el.offsetHeight };
    });
    marks[0].a = -1e9;
    heroSpan = Math.max(1, plan[0].el.offsetHeight - vh());
  }
  measure();
  ScrollTrigger.addEventListener('refresh', measure);
  function stateAt(y) {
    for (let i = 0; i < marks.length - 1; i++) {
      const m = marks[i], n = marks[i + 1];
      if (y <= m.b) return [m, m, 0];
      if (y < n.a) return [m, n, (y - m.b) / Math.max(1, n.a - m.b)];
    }
    const l = marks[marks.length - 1];
    return [l, l, 0];
  }
  const progOf = (m, y) => clamp((y - m.top) / Math.max(1, m.h - vh()), 0, 1);

  // uniform di uno stato: centro e raggio in px, rotazione, modo, spicchi, piega, alpha, colori, zona quieta
  const scratch = { cx: 0, cy: 0, S: 0, q: [0, 0, 0, 0], qk: 0 };
  let mRot = 0, discPx = 0;
  function writeState(slot, m, y, hp, fp) {
    const id = m.p.id;
    const U = M ? W * 0.5 : H * 0.5;
    let mode, n, fold, alpha, c1, c2, bg, opaque = 0, beat = 0, prog = progOf(m, y);
    let cx, cy, S, q = [0, 0, 0, 0], qk = 0;
    if (id === 'hero' || id === 'finale') {
      mode = 0; n = 12; alpha = 1; c1 = COL.blood; c2 = COL.gold; bg = COL.black; opaque = 1;
      cx = W / 2; cy = H / 2;
      if (id === 'hero') {
        fold = sm(0.79, 0.95, hp);
        S = lerp(discPx || fillPx(), (M ? 1.08 : 1.02) * U, sm(0.78, 0.96, hp));
        if (hp > 0.84) { q = M ? [0, 0.36, 1, 0.66] : [0.22, 0.34, 0.78, 0.66]; qk = 0.5 * sm(0.84, 0.9, hp); }
      } else { fold = 0; S = discPx || fillPx(); }
    } else {
      const st = m.p.st, L = M ? st.m : st.d;
      mode = st.mode; n = st.n; fold = 1; alpha = st.alpha; c1 = COL[st.c1]; c2 = COL[st.c2]; bg = COL[st.bg]; beat = st.beat || 0;
      cx = L.cx * W; cy = L.cy * H; S = L.s * U * (1 + (st.grow || 0) * prog);
      q = L.q; qk = L.qk;
    }
    const u = slot === 'A' ? ['uA0', 'uA1', 'uA2', 'uAc1', 'uAc2', 'uAbg'] : ['uB0', 'uB1', 'uB2', 'uBc1', 'uBc2', 'uBbg'];
    // il disco (modo 0) gira esattamente come il vinile 3D, così il passaggio tra i due combacia
    mU[u[0]].value.set(cx, cy, S, mode === 0 ? spin : mRot);
    mU[u[1]].value.set(mode, n, fold, alpha);
    mU[u[2]].value.set(beat, prog, 0, opaque);
    mU[u[3]].value.copy(c1); mU[u[4]].value.copy(c2); mU[u[5]].value.copy(bg);
    if (slot === 'B') { scratch.cx = cx; scratch.cy = cy; }
    return { cx, cy, S, q, qk, rk: m.p.st ? m.p.st.rk : 1 };
  }

  /* --- scratch: trascinando si gira il disco e il mandala ------------ */
  const drag = { on: false, delta: 0, lastA: 0, x: 0, y: 0, touch: false };
  let spinCenter = [0, 0], spinR = 300;
  const angAt = (x, y) => Math.atan2(-(y - spinCenter[1]), x - spinCenter[0]);
  window.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    if (e.target.closest('a, button, p, li, h2, footer')) return;
    e.preventDefault();
    drag.on = true; drag.lastA = angAt(e.clientX, e.clientY);
    document.documentElement.classList.add('is-scratching');
  });
  window.addEventListener('pointermove', (e) => {
    if (!drag.on || e.pointerType !== 'mouse') return;
    const a = angAt(e.clientX, e.clientY);
    let d = a - drag.lastA;
    if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU;
    drag.delta += -d;
    drag.lastA = a;
  }, { passive: true });
  const endDrag = () => { drag.on = false; document.documentElement.classList.remove('is-scratching'); };
  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);
  // touch: lo spostamento orizzontale del dito scratcha, quello verticale resta lo scroll
  window.addEventListener('touchstart', (e) => { const t = e.touches[0]; drag.x = t.clientX; drag.y = t.clientY; drag.touch = true; }, { passive: true });
  window.addEventListener('touchmove', (e) => {
    const t = e.touches[0]; if (!t) return;
    const dx = t.clientX - drag.x, dy = t.clientY - drag.y;
    drag.x = t.clientX; drag.y = t.clientY;
    if (Math.abs(dx) > Math.abs(dy) * 1.2) {
      const side = t.clientY < spinCenter[1] ? 1 : -1;
      drag.delta += (dx / Math.max(120, spinR)) * side;
      drag.touchT = performance.now();
    }
  }, { passive: true });
  window.addEventListener('touchend', () => { drag.touch = false; }, { passive: true });

  /* --- fondo, nav, video -------------------------------------------- */
  const bgBase = document.querySelector('.bg__base');
  const bgWipe = document.querySelector('.bg__wipe');
  let lastBase = '', lastWipe = '', lastClip = '', lastNav = '', lastVid = '', lastVidO = -1;
  let fadedEl = null;

  const light = { v: reducedMotion ? 1 : 0 };
  let spin = 0, spinVel = 0, lastY = window.scrollY, velS = 0;
  const tScale = reducedMotion ? 0 : 1;
  let tt = 0;
  const hProj = new THREE.Vector3(), ax = new THREE.Vector3(), ay = new THREE.Vector3(), vTmp = new THREE.Vector3();

  stage.onFrame((t, dt) => {
    tt += dt * tScale;
    qAcc += dt; qN++;
    if (qAcc > 1.2) {
      const avg = qAcc / qN;
      // prima scende il mandala, poi la densità di pixel di tutto il canvas; risale nell'ordine inverso
      if (avg > 1 / 42) {
        if (mq > 0.34) mq = Math.max(0.34, mq - 0.12);
        else if (prK > 0.6) { prK = Math.max(0.6, prK - 0.15); renderer.setPixelRatio(prBase * prK); }
        sizeRT();
      } else if (avg < 1 / 57) {
        if (prK < 1) { prK = Math.min(1, prK + 0.1); renderer.setPixelRatio(prBase * prK); sizeRT(); }
        else if (mq < mqMax) { mq = Math.min(mqMax, mq + 0.06); sizeRT(); }
      }
      qAcc = 0; qN = 0;
    }
    const y = lenis ? lenis.scroll : window.scrollY;
    const vy = (y - lastY) / Math.max(dt, 1 / 120); lastY = y;
    velS += (clamp(vy, -6000, 6000) - velS) * 0.18;
    const [pa, pb, f] = stateAt(y);
    const e = f * f * (3 - 2 * f);
    const hp = clamp(y / heroSpan, 0, 1);
    const fm = marks[marks.length - 1];
    const fp = progOf(fm, y);
    const inFinale = pa.p.id === 'finale';

    // --- giro: base + velocità dello scroll + scratch
    let base = 0.3;
    if (pa.p.id === 'hero') base = lerp(1.15, 0.3, sm(0.78, 0.9, hp));
    if (inFinale) base = lerp(1.5, 0, sm(0.8, 0.96, fp));
    if (reducedMotion) base *= 0.3;
    const target = base + clamp(velS * 0.0032, -11, 11) * (reducedMotion ? 0.25 : 1) * (inFinale && fp > 0.8 ? 1 - sm(0.8, 0.95, fp) : 1);
    if (drag.on || (drag.touchT && performance.now() - drag.touchT < 90)) {
      const v = drag.delta / Math.max(dt, 1 / 120);
      spinVel += (v - spinVel) * 0.5;
      spin += drag.delta;
    } else {
      spinVel += (target - spinVel) * (1 - Math.exp(-dt * 3.2));
      spin += spinVel * dt;
    }
    drag.delta = 0;
    spinG.rotation.z = -spin;

    // --- 3D: visibile nell'apertura (fino al caleidoscopio) e nel finale
    const deckOn = (pa.p.id === 'hero' && pb.p.id === 'hero' && hp < 0.8) || (inFinale && fp > 0.03);
    deck.visible = deckOn;
    if (deckOn) {
      const s = inFinale ? 0.8 - 0.38 * sm(0.14, 0.5, fp) : Math.min(hp, 0.8);
      camState(s);
      discPx = (H / 2) / (camera.position.length() * Math.tan(THREE.MathUtils.degToRad(FOV / 2)));
      // controluce macro: specchio della camera rispetto alla verticale, sparisce mentre la camera si allontana
      vTmp.copy(camera.position).sub(camTarget).normalize();
      vinylU.uL3.value.set(-vTmp.x, Math.max(0.25, vTmp.y) * 0.7, -vTmp.z).normalize();
      vinylU.uL3k.value = inFinale ? 0 : 1.4 * (1 - sm(0.06, 0.3, s));
      if (inFinale) {
        const swing = sm(0.47, 0.57, fp);
        const lift = Math.max(sm(0.44, 0.48, fp) * (1 - sm(0.58, 0.63, fp)), sm(0.76, 0.81, fp));
        armPose(swing, lift);
      } else {
        armPose(1 - sm(0.5, 0.58, hp), sm(0.46, 0.5, hp) * (1 - sm(0.6, 0.64, hp)));
      }
      const lv = light.v;
      vinylU.uLight.value = lv * (0.55 + 0.45 * sm(0, 0.25, inFinale ? 1 : hp));
      scene.environmentIntensity = lv * 0.9;
      key.intensity = lv * 2.2; rim.intensity = lv * 1.4;
      const beamA = (inFinale ? sm(0.2, 0.45, fp) : 0.35 + 0.65 * sm(0.05, 0.35, hp) * (1 - sm(0.56, 0.7, hp))) * lv;
      beamU.uA.value = 0.085 * beamA;
      dustU.uA.value = beamA * (M ? 0.9 : 0.75);
      beam.visible = dust.visible = beamA > 0.003;
      dustU.uTime.value = tt;
      // la banda di luce del disco vista di fronte: angolo di H proiettato sul piano del disco (per il mandala)
      deck.updateMatrixWorld();
      ax.set(1, 0, 0).applyQuaternion(deck.quaternion);
      ay.set(0, 1, 0).applyQuaternion(deck.quaternion);
      vTmp.copy(camera.position).normalize();
      hProj.copy(L1).add(vTmp).normalize();
      mU.uSheen.value = Math.atan2(hProj.dot(ay), hProj.dot(ax));
      hProj.copy(L2).add(vTmp).normalize();
      mU.uSheen2.value = Math.atan2(hProj.dot(ay), hProj.dot(ax));
    } else {
      beam.visible = dust.visible = false;
    }

    // --- mandala
    const A = writeState('A', pa, y, hp, fp);
    const B = writeState('B', pb, y, hp, fp);
    mRot += spinVel * dt * lerp(A.rk, B.rk, e);
    let wr = 0;
    if (pa !== pb && f > 0) {
      const R = Math.hypot(Math.max(B.cx, W - B.cx), Math.max(B.cy, H - B.cy));
      wr = e * R;
    }
    mU.uWipe.value.set(B.cx, B.cy, wr);
    const qa = A.q, qb = B.q;
    mU.uQuiet.value.set(lerp(qa[0], qb[0], e) * W, lerp(qa[1], qb[1], e) * H, lerp(qa[2], qb[2], e) * W, lerp(qa[3], qb[3], e) * H);
    mU.uQuietK.value = lerp(A.qk, B.qk, e);
    let fade = 1;
    if (pa.p.id === 'hero' && pb.p.id === 'hero') fade = sm(0.7, 0.785, hp);
    if (inFinale) fade = 1 - sm(0.05, 0.16, fp);
    mU.uFade.value = fade * Math.max(light.v, pa.p.id === 'hero' ? 0 : 1);
    mU.uTime.value = tt;
    show.visible = mU.uFade.value > 0.002;
    if (show.visible) {
      renderer.setRenderTarget(rt);
      renderer.render(mScene, mCam);
      renderer.setRenderTarget(null);
    }
    // centro dello scratch: il disco o il mandala
    const cA = [A.cx, A.cy], cB = [B.cx, B.cy];
    spinCenter = e < 0.5 ? cA : cB;
    spinR = lerp(A.S, B.S, e) * 0.6;
    if (deckOn && fade < 0.5) {
      vTmp.set(0, 0, 0).project(camera);
      spinCenter = [(vTmp.x * 0.5 + 0.5) * W, (-vTmp.y * 0.5 + 0.5) * H];
      spinR = Math.min(W, H) * 0.3;
    }

    // --- fondo: colore del blocco + cerchio del blocco successivo che si apre dal centro del mandala
    if (lastBase !== pa.p.bgCss) { bgBase.style.background = pa.p.bgCss; lastBase = pa.p.bgCss; }
    let clip = 'circle(0px at 50% 50%)';
    if (pa.p.bgCss !== pb.p.bgCss && f > 0) {
      if (lastWipe !== pb.p.bgCss) { bgWipe.style.background = pb.p.bgCss; lastWipe = pb.p.bgCss; }
      clip = `circle(${wr.toFixed(1)}px at ${B.cx.toFixed(0)}px ${B.cy.toFixed(0)}px)`;
    }
    if (clip !== lastClip) { bgWipe.style.clipPath = clip; lastClip = clip; }
    // il testo del blocco che esce svanisce mentre si apre il cerchio del successivo (niente testo sopra il cerchio)
    const outEl = pa !== pb && f > 0 ? pa.p.el : null;
    if (fadedEl && fadedEl !== outEl) fadedEl.style.opacity = '';
    if (outEl) outEl.style.opacity = (1 - sm(0.04, 0.32, f)).toFixed(3);
    fadedEl = outEl;
    const navFg = e < 0.5 ? pa.p.fgCss : pb.p.fgCss;
    if (navFg !== lastNav) { nav.style.setProperty('--nav-fg', navFg); lastNav = navFg; }

    // --- video della navata: entra nel cerchio, esce sotto il cerchio successivo
    if (videoOn) {
      let o = 0, vClip = 'none', z = '1';
      if (pa.p.id === 'artcore' && pb.p.id === 'artcore') o = 0.85;
      else if (pb.p.id === 'artcore') { o = 0.85; vClip = clip; z = '3'; }
      else if (pa.p.id === 'artcore') { o = 0.85; }
      const key2 = `${vClip}|${z}`;
      if (o !== lastVidO) { navVideo.style.opacity = o; lastVidO = o; }
      if (key2 !== lastVid) { navVideo.style.clipPath = vClip; navVideo.style.zIndex = z; lastVid = key2; }
    }
  });

  return {
    intro() {
      if (reducedMotion) { light.v = 1; return; }
      gsap.to(light, { v: 1, duration: 2.2, ease: 'power2.out', delay: 0.1 });
    },
  };
}

/* ------------------------------------------------------------------ */
/* AVVIO                                                               */
/* ------------------------------------------------------------------ */
if (!reducedMotion) gsap.set(heroIns, { opacity: 0, y: 14 });
const fontReady = document.fonts
  ? Promise.all([document.fonts.load(`700 92px ${GOTH}`), document.fonts.load('400 17px Sora')]).catch(() => {})
  : Promise.resolve();

let scene3d = null;
// senza WebGL: niente apertura scrubbata, il nome resta pieno sopra il disco in CSS
function fallback() {
  noWebGLFallback();
  heroTl.scrollTrigger.kill(); heroTl.kill();
  gsap.set('.hero__name', { opacity: 1, y: 0, '--g': 800, '--t': '0em' });
  gsap.set('.hero__tag', { opacity: 0.9, y: 0 });
  ScrollTrigger.refresh();
}
const sceneReady = fontReady.then(() => {
  if (!webglAvailable()) { fallback(); return; }
  try { scene3d = buildScene(labelCanvas()); } catch (err) { console.warn('WebGL non disponibile', err); fallback(); }
});

boot([sceneReady], {
  onReady: () => {
    if (scene3d) scene3d.intro();
    if (!reducedMotion) gsap.to(heroIns, { opacity: 1, y: 0, duration: 1, ease: 'power3.out', stagger: 0.12, delay: 0.6 });
  },
});
