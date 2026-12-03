// Smash Tag — SINCE 1920s
// Regia: lo scroll è il proiettore. Un unico shader "pellicola" (seppia → two-strip → colore, gate 4:3,
// bruciatura, iride, grana/graffi/polvere/flicker) filtra i video Higgsfield e la scena Three.js del diner
// al neon. Sulle sezioni DOM la grana è una tessera di rumore statica spostata a scatti (solo transform).
// Fluidità: shader a risoluzione ridotta, texture video aggiornate solo quando il fotogramma cambia,
// nessuna lettura del layout a ogni frame (geometria delle sezioni in cache al refresh di ScrollTrigger).
import {
  THREE, gsap, ScrollTrigger, createStage, smoothScroll, autoReveal, boot, mediaReady, loadTexture,
  webglAvailable, noWebGLFallback, customCursor, reducedMotion, isMobile, dotTexture,
} from './_shared/engine/core.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const range = (p, a, b) => clamp((p - a) / (b - a));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (x) => x * x * (3 - 2 * x);
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

const hasGL = webglAvailable();
const root = document.documentElement;
if (reducedMotion) root.classList.add('reduced');
if (hasGL) root.classList.add('has-gl'); else noWebGLFallback();

/* =========================================================================
   SCROLL
   ========================================================================= */
const lenis = smoothScroll();

// geometria delle sezioni (o del loro pin-spacer) misurata solo al refresh: a ogni frame basta scrollY
const GEO = new Map();
function measureGeo() {
  const sy = window.scrollY;
  $$('main > section, main > .pin-spacer > section').forEach((s) => {
    const el = s.closest('.pin-spacer') || s;
    const r = el.getBoundingClientRect();
    GEO.set(s, { top: r.top + sy, h: r.height });
  });
}
const secTop = (s) => { const g = GEO.get(s); return g ? g.top - window.scrollY : 0; };
// .sticky (top:0, 100vh) dentro la sua sezione
const stickyTop = (s) => { const g = GEO.get(s); if (!g) return 0; const T = g.top - window.scrollY; return Math.min(Math.max(T, 0), T + g.h - window.innerHeight); };

// Reel 02: pellicola orizzontale pinnata (creata per prima: cambia l'altezza della pagina)
const strip = $('.strip');
const frames = $$('.frame');
frames.forEach((f) => f.style.setProperty('--tone', f.dataset.tone));
const stripDist = () => {
  const last = strip.lastElementChild;
  const pr = parseFloat(getComputedStyle(strip).paddingRight) || 0;
  const w = last.offsetLeft + last.offsetWidth + pr;
  return Math.max(0, w - window.innerWidth);
};
const years = ["anni '20", 'anni 2000', '→', '2021', '2023', '2024', '2026', '2026', 'oggi'];
let frameC = [], stripLeft = 0, stripD = 0;
const tlEl = $('#timeline'), tlKick = $('.timeline .kicker'), tlKickS = $('.timeline .kicker span'), tlYear = $('.timeline__year'), tlBar = $('.timeline__bar'), tlBarI = $('.timeline__bar i');
let tlDark = null, tlBg = '';
function measureStrip() {
  const x0 = gsap.getProperty(strip, 'x') || 0;
  stripLeft = strip.getBoundingClientRect().left - x0;
  frameC = frames.map((f) => f.offsetLeft + f.offsetWidth / 2);
  stripD = stripDist();
}
const yearEl = $('.js-year');
const tlState = { p: 0, idx: -1 };
const paper = new THREE.Color('#efe4cc');
const dusk = new THREE.Color('#15110c');
const tmpC = new THREE.Color();
// movimento ridotto: niente pin, la pellicola si scorre a mano in orizzontale
if (reducedMotion) {
  const track = $('.timeline__track');
  track.addEventListener('scroll', () => updateTimeline(track.scrollLeft / Math.max(1, track.scrollWidth - track.clientWidth)), { passive: true });
  requestAnimationFrame(() => updateTimeline(0));
} else gsap.to(strip, {
  x: () => -stripDist(), ease: 'none',
  scrollTrigger: {
    trigger: '#timeline', start: 'top top', end: () => '+=' + Math.round(stripDist() * 1.15), pin: true, scrub: 0.6,
    invalidateOnRefresh: true, refreshPriority: 1,
    onUpdate: (st) => updateTimeline(st.progress),
    onRefresh: (st) => { measureStrip(); updateTimeline(st.progress); },
  },
});
ScrollTrigger.addEventListener('refresh', () => { measureGeo(); measureStrip(); });
measureGeo();
function updateTimeline(p) {
  tlState.p = p;
  const dark = smooth(range(p, 0.28, 0.8));
  tmpC.copy(paper).lerp(dusk, dark);
  const bg = '#' + tmpC.getHexString();
  if (bg !== tlBg) { tlBg = bg; tlEl.style.background = bg; }
  const dk = dark > 0.5;
  if (dk !== tlDark) {
    tlDark = dk;
    tlEl.style.color = dk ? '#efe4cc' : '#111111';
    const ink = dk ? '#efe4cc' : '#6b4a2b';
    tlKick.style.color = ink;
    tlKickS.style.color = dk ? '#fbce2a' : ink;
    tlYear.style.webkitTextStroke = `1.5px ${dk ? '#fbce2a' : '#6b4a2b'}`;
    tlBar.style.background = dk ? 'rgba(239,228,204,.18)' : 'rgba(107,74,43,.25)';
    tlBarI.style.background = dk ? '#fbce2a' : '#6b4a2b';
  }
  tlBarI.style.transform = `scaleX(${p})`;
  // fotogramma più vicino al centro (dalle posizioni in cache, senza leggere il layout)
  const cx = window.innerWidth * 0.38;
  let best = 0, bd = 1e9;
  if (reducedMotion || !frameC.length) {
    frames.forEach((f, i) => {
      const r = f.getBoundingClientRect();
      const d = Math.abs(r.left + r.width / 2 - cx);
      if (d < bd) { bd = d; best = i; }
    });
  } else {
    const x = stripLeft - p * stripD;
    frameC.forEach((fc, i) => { const d = Math.abs(x + fc - cx); if (d < bd) { bd = d; best = i; } });
  }
  if (best !== tlState.idx) {
    tlState.idx = best;
    yearEl.textContent = years[best];
    if (!reducedMotion) gsap.fromTo(yearEl, { yPercent: 30, opacity: 0.2 }, { yPercent: 0, opacity: 1, duration: 0.5, ease: 'steps(4)' });
  }
  const x = $('.frame__x');
  if (x) x.style.transform = `scaleX(${smooth(range(p, 0.1, 0.2))})`;
}

customCursor();
autoReveal();

// progress delle sezioni sticky
const prog = { reel1: 0, smash: 0, diner: 0, finale: 0, better: 0, stores: 0 };
['reel1', 'smash', 'diner', 'finale'].forEach((id) => {
  ScrollTrigger.create({
    trigger: '#' + id, start: 'top top', end: 'bottom bottom', refreshPriority: -1,
    onUpdate: (st) => { prog[id] = st.progress; }, onRefresh: (st) => { prog[id] = st.progress; },
  });
});
['better', 'stores'].forEach((id) => {
  ScrollTrigger.create({
    trigger: '#' + id, start: 'top bottom', end: 'bottom top', refreshPriority: -1,
    onUpdate: (st) => { prog[id] = st.progress; }, onRefresh: (st) => { prog[id] = st.progress; },
  });
});

/* =========================================================================
   NAV: reel corrente + contatore piedi di pellicola
   ========================================================================= */
const reelSecs = $$('main section[data-reel]');
const navNum = $('.nav__num'), navName = $('.nav__name'), navFt = $('.nav__ft b');
let curReel = '';
let lastFt = '';
function updateNav() {
  const mid = window.innerHeight * 0.5;
  let cur = reelSecs[0];
  reelSecs.forEach((s) => { if (secTop(s) <= mid) cur = s; });
  if (cur.dataset.reel !== curReel) {
    curReel = cur.dataset.reel;
    navNum.textContent = curReel;
    navName.textContent = cur.dataset.name;
    if (!reducedMotion) gsap.fromTo([navNum, navName], { opacity: 0 }, { opacity: 1, duration: 0.4, ease: 'steps(3)' });
  }
  const ft = String(Math.floor(window.scrollY / 9)).padStart(4, '0');
  if (ft !== lastFt) { lastFt = ft; navFt.textContent = ft; }
}

/* =========================================================================
   DOM: titoli, intertitoli, tipografia cinetica (tutto guidato dal progress)
   ========================================================================= */
// titolo Reel 01: lettere separate per l'ingresso "a scatti" da proiettore
$$('.reel1__word').forEach((w) => {
  const t = w.textContent; w.textContent = '';
  [...t].forEach((ch) => { const c = document.createElement('span'); c.className = 'c'; c.textContent = ch; w.appendChild(c); });
});
const titleChars = $$('.reel1__word .c');
const flashEl = $('.flash');
function flash(a = 0.7, d = 0.45) {
  if (reducedMotion) return;
  gsap.fromTo(flashEl, { opacity: a }, { opacity: 0, duration: d, ease: 'power2.out', overwrite: true });
}
function intro() {
  if (reducedMotion) return;
  const tl = gsap.timeline({ delay: 0.15 });
  tl.from('.reel1__badge', { scale: 0.6, rotate: -40, opacity: 0, duration: 0.9, ease: 'back.out(1.6)' }, 0)
    .from(titleChars, { yPercent: () => gsap.utils.random(-30, 30), opacity: 0, duration: 0.06, stagger: { each: 0.07, from: 'random' }, ease: 'steps(1)' }, 0.15)
    .from('.reel1 .kicker, .reel1__sub, .scroll-hint', { opacity: 0, y: 14, duration: 0.8, stagger: 0.12, ease: 'power3.out' }, 0.55);
  flash(0.9, 0.7);
}

const inter = $('.intertitle');
const smashBun = $$('.smash__bun span');
const finWords = $$('.finale__words span');
const theEnd = $('.theend');
const dinerIntro = $('.diner__intro');
const dinerHud = $('.diner__hud');
const dinerDots = $('.diner__dots');
const dots = $$('.diner__dots li');
let interOn = false, endOn = false;
const bunOn = [false, false, false];
const finOn = [false, false, false];

const LP = { p1: -1, p3: -1, pd: -1, pf: -1 };
function updateDOM() {
  // Reel 01 (solo opacity/transform: niente filter blur scrubbato)
  const p1 = prog.reel1;
  if (p1 !== LP.p1) { LP.p1 = p1; updReel1(p1); }
  const p3 = prog.smash;
  if (p3 !== LP.p3) { LP.p3 = p3; updSmash(p3); }
  const pd = prog.diner;
  if (pd !== LP.pd) { LP.pd = pd; updDiner(pd); }
  const pf = prog.finale;
  if (pf !== LP.pf) { LP.pf = pf; updFinale(pf); }
}
function updReel1(p1) {
  const tOut = range(p1, 0.08, 0.24);
  gsap.set('.reel1__title', { opacity: 1 - tOut, y: -tOut * 120, scale: 1 - tOut * 0.04 });
  gsap.set('.scroll-hint', { opacity: 0.85 * (1 - range(p1, 0.0, 0.05)) });
  const want = p1 > 0.4 && p1 < 0.74;
  if (want !== interOn) {
    interOn = want;
    inter.style.visibility = want ? 'visible' : 'hidden';
    flash(0.55, 0.35);
  }
  if (interOn) gsap.set('.intertitle__card', { scale: 1 + range(p1, 0.4, 0.74) * 0.04 });
}
function updSmash(p3) {
  gsap.set('.smash__copy', { opacity: range(p3, 0.03, 0.12) * (1 - range(p3, 0.88, 0.97)), y: (1 - range(p3, 0.03, 0.14)) * 40 });
  [0.5, 0.6, 0.7].forEach((th, i) => {
    const on = p3 > th && p3 < 0.95;
    if (on !== bunOn[i]) {
      bunOn[i] = on;
      if (on && !reducedMotion) gsap.fromTo(smashBun[i], { opacity: 0, scale: 1.5, rotate: i === 1 ? 3 : -3 }, { opacity: 1, scale: 1, rotate: 0, duration: 0.35, ease: 'expo.out', overwrite: true });
      else gsap.to(smashBun[i], { opacity: on ? 1 : 0, scale: 1, duration: 0.2, overwrite: true });
    }
  });

}
function updDiner(pd) {
  if (hasGL) {
    gsap.set(dinerIntro, { opacity: range(pd, 0.0, 0.02) * (1 - range(pd, 0.045, 0.085)), x: -range(pd, 0.045, 0.085) * 60 });
    const hudA = range(pd, 0.13, 0.17) * (1 - range(pd, 0.94, 0.98));
    gsap.set([dinerHud, dinerDots], { opacity: hudA });
  }

}
function updFinale(pf) {
  [0.06, 0.2, 0.34].forEach((th, i) => {
    const on = pf > th && pf < 0.6;
    if (on !== finOn[i]) {
      finOn[i] = on;
      if (on && !reducedMotion) gsap.fromTo(finWords[i], { opacity: 0, y: 60, scale: 1.2 }, { opacity: 1, y: 0, scale: 1, duration: 0.5, ease: 'expo.out', overwrite: true });
      else gsap.to(finWords[i], { opacity: on ? 1 : 0, duration: 0.25, overwrite: true });
    }
  });
  const endWant = pf > 0.76;
  if (endWant !== endOn) {
    endOn = endWant;
    theEnd.style.visibility = endWant ? 'visible' : 'hidden';
    if (endWant && !reducedMotion) {
      flash(0.35, 0.5);
      gsap.fromTo(theEnd.children, { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.7, stagger: 0.08, ease: 'power3.out', overwrite: true });
    }
  }
}

// Reel 03 ingresso: luce del proiettore
ScrollTrigger.create({ trigger: '#smash', start: 'top 60%', onEnter: () => flash(0.6, 0.6), onEnterBack: () => flash(0.3, 0.4) });

// Provini: il fotogramma "scivola" nel quadro
gsap.fromTo('.craft', { clipPath: 'inset(18% 6% 0% 6% round 24px)' }, {
  clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'none',
  scrollTrigger: { trigger: '.craft', start: 'top bottom', end: 'top 25%', scrub: true },
});
gsap.utils.toArray('.take__img').forEach((fig) => {
  gsap.fromTo(fig, { clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)', duration: 1.2, ease: 'expo.inOut', scrollTrigger: { trigger: fig, start: 'top 80%' } });
});

// Better: flood giallo, righe che salgono, parole barrate, mascotte che attraversa
$$('.better__l').forEach((l) => { const s = document.createElement('span'); s.innerHTML = l.innerHTML; l.innerHTML = ''; l.appendChild(s); });
gsap.timeline({ scrollTrigger: { trigger: '#better', start: 'top bottom', end: 'top 15%', scrub: 0.6 } })
  .fromTo('.better__flood', { clipPath: 'polygon(0% 100%, 100% 100%, 100% 100%, 0% 100%)' }, { clipPath: 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)', ease: 'power2.inOut' }, 0)
  .fromTo('.better__l > span', { yPercent: 105 }, { yPercent: 0, stagger: 0.12, ease: 'power3.out', duration: 0.6 }, 0.35);
const strikes = $$('.better__no s');
gsap.timeline({ scrollTrigger: { trigger: '.better__no', start: 'top 80%', end: 'bottom 35%', scrub: 0.5 } })
  .to(strikes.map((s) => s), { '--s': 1, stagger: 0.5, duration: 0.6, ease: 'power2.out' });
const mascot = $('.better__mascot');

// Now showing: lettere dell'insegna che cambiano
const flipEl = $('.js-flip');
const flipWords = ['Smash Tag', 'Roma', 'Latina', 'Napoli', 'Cagliari', 'Frosinone', 'Porto Cervo', "Let's Burger"];
let flipI = 0;
if (!reducedMotion) {
  ScrollTrigger.create({
    trigger: '.marquee-sign', start: 'top 85%', end: 'bottom top',
    onToggle: (st) => { if (st.isActive) startFlip(); else stopFlip(); },
  });
}
let flipTimer = null;
function startFlip() {
  if (flipTimer) return;
  flipTimer = setInterval(() => {
    flipI = (flipI + 1) % flipWords.length;
    const word = flipWords[flipI];
    gsap.timeline()
      .to(flipEl, { rotateX: 90, opacity: 0, duration: 0.22, ease: 'power2.in' })
      .add(() => { flipEl.textContent = word; })
      .fromTo(flipEl, { rotateX: -90, opacity: 0 }, { rotateX: 0, opacity: 1, duration: 0.32, ease: 'back.out(2)' });
  }, 1700);
}
function stopFlip() { clearInterval(flipTimer); flipTimer = null; }

/* =========================================================================
   VIDEO SCRUB (DOM): sfondo diner delle sedi
   ========================================================================= */
const dinerVid = $('.js-diner');
const heroVid = $('.js-hero'), smashVid = $('.js-smash'), finaleVid = $('.js-finale');
function seekTo(v, t) {
  if (!v || !v.duration || v.readyState < 1) return;
  if (reducedMotion) {
    // movimento ridotto: video fermo su un fotogramma fisso
    if (!v.dataset.still) { v.dataset.still = '1'; v.currentTime = Math.min(1, v.duration * 0.2); }
    return;
  }
  const target = clamp(t, 0, v.duration - 0.05);
  if (!v.seeking && Math.abs(v.currentTime - target) > 1 / 30) v.currentTime = target;
}

function videoTimes() {
  const p1 = prog.reel1;
  // il video ha uno stacco a 3,36 s: lo nascondiamo sotto l'intertitolo
  let th;
  if (p1 < 0.4) th = range(p1, 0, 0.4) * 3.28;
  else if (p1 < 0.74) th = lerp(3.28, 3.44, range(p1, 0.4, 0.74));
  else th = 3.44 + range(p1, 0.74, 0.97) * 4.6;
  return {
    hero: th,
    smash: range(prog.smash, 0.02, 0.9) * (smashVid.duration || 6),
    finale: range(prog.finale, 0, 0.7) * (finaleVid.duration || 6),
    diner: range(prog.stores, 0.05, 0.95) * (dinerVid.duration || 6),
  };
}

/* =========================================================================
   GRANA: canvas WebGL sopra il DOM (overlay)
   ========================================================================= */
const grainState = { amt: 0.9, scratch: 1, dust: 1, flick: 1, cover: 0 };
// grana DOM: tessera di rumore generata una volta, spostata a scatti via CSS (niente canvas a tutto schermo
// aggiornato a ogni frame, niente mix-blend-mode). Sulle scene WebGL la grana è dentro lo shader pellicola.
const grainEl = $('.grain');
const vigEl = document.createElement('div'); vigEl.className = 'vig'; vigEl.setAttribute('aria-hidden', 'true');
grainEl.after(vigEl);
{
  const s = 256, cv = document.createElement('canvas'); cv.width = cv.height = s;
  const g = cv.getContext('2d'), img = g.createImageData(s, s), d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const r = Math.random(), w = r > 0.5;
    d[i] = d[i + 1] = d[i + 2] = w ? 255 : 0;
    d[i + 3] = Math.round(Math.abs(r - 0.5) * 2 * 120);
  }
  g.putImageData(img, 0, 0);
  grainEl.style.backgroundImage = `url(${cv.toDataURL('image/png')})`;
}
let lastGrain = '', lastVig = '';
function drawDomGrain() {
  const a = grainState.amt * (1 - grainState.cover);
  const go = reducedMotion ? 0 : (a * 0.55).toFixed(2), vo = (a * 0.9).toFixed(2);
  if (go !== lastGrain) { lastGrain = go; grainEl.style.opacity = go; grainEl.classList.toggle('is-off', +go < 0.02); }
  if (vo !== lastVig) { lastVig = vo; vigEl.style.opacity = vo; }
}

// intensità della pellicola per epoca (massima nel 1920, quasi nulla nel presente)
const grainSecs = { '#timeline': $('#timeline'), '#smash': $('#smash'), '#craft': $('#craft'), '#finale': $('#finale') };
function updateGrain() {
  const vh = window.innerHeight;
  const top = (id) => secTop(grainSecs[id]);
  let amt;
  if (top('#timeline') > vh * 0.5) amt = 1;
  else if (top('#smash') > vh * 0.5) amt = lerp(1, 0.55, tlState.p);
  else if (top('#craft') > vh * 0.5) amt = lerp(0.55, 0.3, prog.smash);
  else if (top('#finale') > vh * 0.5) amt = 0.26;
  else amt = lerp(0.26, 0.75, range(prog.finale, 0.55, 0.85));
  grainState.amt = amt;
  grainState.scratch = clamp((amt - 0.3) * 1.6);
  grainState.dust = clamp(amt * 1.2);
  grainState.flick = clamp((amt - 0.25) * 1.5);
}

/* =========================================================================
   WEBGL: shader pellicola + diner al neon
   ========================================================================= */
const film = {
  mix: 0, color: 0, two: 0, gate: 1, burn: 0, iris: 1, fade: 0, weave: 1, vig: 0.9, flick: 1, zoom: 1, show: 0, off: 0,
};
const plates = [];
let stage = null;

const FILM_VS = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
const FILM_FS = `
precision highp float;
uniform sampler2D tPlate; uniform sampler2D tScene;
uniform vec2 uRes;
uniform float uGA, uTime, uPA, uMix, uColor, uTwo, uGate, uBurn, uIris, uFade, uWeave, uVig, uFlick, uZoom, uOff, uShow, uStill;
uniform float uGF, uGAmt, uGScr, uGDust, uGFl;
varying vec2 vUv;
// grana/graffi/polvere/flicker (ex canvas in overlay): stesso calcolo, a mezza risoluzione CSS come prima
float gh(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); }
float grainV(vec2 uv){
  vec2 gr=uRes*.5;
  vec2 px=floor(uv*gr);
  float v=.5+(gh(px+vec2(mod(uGF*17.,251.),mod(uGF*31.,241.)))-.5)*.42*uGAmt;
  if(uGScr>.001){
    for(int i=0;i<3;i++){
      float fi=float(i); float life=floor(uGF/(6.+fi*5.));
      float x=gh(vec2(life,fi*7.1)); float on=step(.45,gh(vec2(life,fi+3.)));
      float w=.0006+.0012*gh(vec2(fi,life));
      float d=abs(uv.x-x-sin(uv.y*9.+life)*.004);
      v+=(1.-smoothstep(0.,w,d))*on*.32*uGScr*(gh(vec2(uGF,fi))>.2?1.:.3);
    }
  }
  if(uGDust>.001){
    vec2 cell=floor(uv*vec2(gr.x/gr.y,1.)*38.);
    if(gh(cell+uGF*3.1)>.9965){ vec2 f=fract(uv*vec2(gr.x/gr.y,1.)*38.)-.5; v-=(1.-smoothstep(.08,.22,length(f)))*.5*uGDust; }
  }
  vec2 d=uv-.5; d.x*=gr.x/gr.y;
  v-=smoothstep(.45,1.15,length(d))*.22*uGAmt;
  v+=(gh(vec2(uGF,9.1))-.5)*.08*uGFl;
  return clamp(v,0.,1.);
}
vec3 overlayG(vec3 b, float s){ b=clamp(b,0.,1.); return mix(2.*b*s, 1.-2.*(1.-b)*(1.-s), step(.5,b)); }
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x), mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x), f.y); }
float fbm(vec2 p){ float v=0., a=.5; for(int i=0;i<4;i++){ v+=a*noise(p); p*=2.03; a*=.5; } return v; }
vec2 cover(vec2 uv){ float sa=uRes.x/uRes.y; vec2 s= sa>uPA ? vec2(1., uPA/sa) : vec2(sa/uPA, 1.); return (uv-.5)*s+.5; }
vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14), 0., 1.); }
void main(){
  vec2 uv=vUv; uv.y+=uOff;
  if(uShow<.5 || uv.y<0. || uv.y>1.){ gl_FragColor=vec4(0.); return; }
  float sa=uRes.x/uRes.y;
  float ft=floor(uTime*24.)*(1.-uStill);
  vec2 w=(vec2(hash(vec2(ft,1.3)), hash(vec2(ft,7.1)))-.5)*vec2(.0018,.004)*uWeave;
  vec2 p=(uv-.5)/uZoom+.5+w;
  vec2 off=vec2(.011,.005)*uTwo;
  vec3 plate=vec3(texture2D(tPlate,cover(p+off)).r, texture2D(tPlate,cover(p)).g, texture2D(tPlate,cover(p-off)).b);
  vec3 sc=texture2D(tScene,uv).rgb; sc=pow(aces(sc*1.05), vec3(1./2.2));
  vec3 col=mix(plate, sc, uMix);
  // seppia
  float l=dot(col, vec3(.299,.587,.114));
  l=smoothstep(.03,.97,l);
  vec3 sep=mix(vec3(.085,.055,.03), vec3(1.,.9,.72), l);
  // bicromia two-strip (rosso-arancio / verde-azzurro) con registro sfasato
  float rr=col.r, gb=col.g*.62+col.b*.38;
  vec3 two=vec3(rr*1.04, gb*.94, gb*.8+rr*.06);
  vec3 full=mix(col, two, uTwo);
  // il colore "cola" nella pellicola con una soglia di rumore
  // il fbm serve solo durante il passaggio seppia → colore
  float m=step(.999,uColor);
  if(uColor>.001 && uColor<.999){ float n=fbm(uv*vec2(sa,1.)*2.3+vec2(0.,uTime*.02)); m=smoothstep(n-.12, n+.12, uColor*1.26-.13); }
  vec3 o=mix(sep, full, m);
  o*=1.+(hash(vec2(ft,3.7))-.5)*.16*uFlick;
  vec2 d=(uv-.5)*vec2(sa,1.);
  o*=1.-uVig*smoothstep(.42,1.2,length(d));
  // finestrella del proiettore (1.375:1, angoli arrotondati)
  float ga=mix(sa, uGA, uGate);
  vec2 hs= ga<sa ? vec2(ga/sa,1.)*.5 : vec2(1., sa/ga)*.5;
  hs*=mix(1., sa<1. ? .9 : .9, uGate);
  vec2 px=(uv-.5)*uRes; vec2 hp=hs*uRes; float rad=34.*uGate;
  float dist=length(max(abs(px)-hp+rad, 0.))-rad;
  // con uGate≈0 il raggio è 0 e dist vale 0 dentro la finestra: smoothstep(-1.5,1.5,0)=0.5 dimezzava tutta l'immagine
  // (diner, finale). La finestrella agisce solo quando il gate è effettivamente acceso.
  float gate=mix(1., 1.-smoothstep(-1.5, 1.5, dist), smoothstep(0., .05, uGate));
  o*=mix(1., .78+.22*smoothstep(0., -90., dist), uGate);
  // bruciatura della pellicola
  if(uBurn>.001){
    vec2 bc=(uv-vec2(.58,.46))*vec2(sa,1.);
    float bn=fbm(uv*vec2(sa,1.)*3.2)*.55+length(bc)*.85;
    float th=uBurn*1.75;
    float hole=1.-smoothstep(th-.015, th, bn);
    float edge=smoothstep(th-.1, th, bn)*(1.-smoothstep(th, th+.05, bn));
    float hot=smoothstep(th-.035, th, bn)*(1.-smoothstep(th, th+.012, bn));
    o=mix(o, o*vec3(1.15,.8,.5), smoothstep(th+.18, th, bn));
    o=mix(o, vec3(0.), hole);
    o+=vec3(1.,.42,.06)*edge*1.8;
    o+=vec3(1.,.93,.75)*hot*1.6;
  }
  // iride
  float ir=length(d);
  float R=uIris*length(vec2(sa,1.))*.52;
  o*=1.-smoothstep(R-.012, R+.004, ir);
  o*=1.-uFade;
  o*=gate;
  if(uGAmt>.001) o=overlayG(o, grainV(vUv));
  gl_FragColor=vec4(o, 1.);
}`;

function videoTexture(v) {
  const tex = new THREE.VideoTexture(v);
  tex.minFilter = THREE.LinearFilter; tex.magFilter = THREE.LinearFilter; tex.generateMipmaps = false;
  tex.colorSpace = THREE.NoColorSpace;
  // three r170 aggiorna già la texture con requestVideoFrameCallback; in più dopo ogni seek completato
  const mark = () => { if (v.readyState >= 2) tex.needsUpdate = true; };
  ['loadeddata', 'seeked'].forEach((e) => v.addEventListener(e, mark));
  return { tex, v, mark };
}

/* Risoluzione adattiva: se il canvas renderizzato non regge (~40 fps medi su 1 s), scende la densità di pixel
   a gradini fino a `min`× quella di partenza; se torna largo, risale. Su hardware buono non cambia nulla. */
function adaptiveResolution(stage, { min = 0.6, isOn = () => true, onChange = null } = {}) {
  const r = stage.renderer, base = r.getPixelRatio();
  let k = 1, acc = 0, n = 0, last = performance.now(), cool = 0;
  stage.onFrame(() => {
    const now = performance.now(), d = now - last; last = now;
    if (!isOn() || d > 5000) { acc = 0; n = 0; return; }
    acc += d; n++;
    if (acc < 1000) return;
    const avg = acc / n; acc = 0; n = 0;
    if (cool > 0) { cool--; return; }
    let nk = k;
    if (avg > 25) nk = Math.max(min, k - (avg > 50 ? 0.2 : 0.1));
    else if (avg < 15 && k < 1) nk = Math.min(1, k + 0.1);
    if (Math.abs(nk - k) < 0.01) return;
    k = nk; r.setPixelRatio(base * k); stage.resize(); if (onChange) onChange(k); cool = 2;
  });
}

function buildGL() {
  stage = createStage({ fov: 50, cameraPosition: [0, 0, 1], clearAlpha: 0 });
  const { renderer, scene } = stage;
  // shader pellicola a tutto schermo: risoluzione interna ridotta (~0.8× del buffer, min 1 px/CSS px su desktop),
  // il browser lo scala con filtro bilineare. Il diner usa lo stesso buffer: sotto 1 px/CSS px le foto del menu
  // risultavano sfocate. Se lo scroll non regge, adaptiveResolution() scende da sola fino a 0.75×.
  const basePR = renderer.getPixelRatio();
  renderer.setPixelRatio(Math.min(basePR, Math.max(isMobile ? 0.9 : 1, basePR * 0.8)));
  stage.resize();
  const size = new THREE.Vector2();
  renderer.getDrawingBufferSize(size);
  const rt = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType, samples: isMobile ? 0 : 2 });

  const hero = videoTexture(heroVid), smash = videoTexture(smashVid), fin = videoTexture(finaleVid);
  plates.push(hero, smash, fin);

  const uni = {
    tPlate: { value: hero.tex }, tScene: { value: rt.texture }, uRes: { value: new THREE.Vector2(innerWidth, innerHeight) },
    uGA: { value: 1.375 }, uTime: { value: 0 }, uPA: { value: 16 / 9 }, uMix: { value: 0 }, uColor: { value: 0 }, uTwo: { value: 0 }, uGate: { value: 1 },
    uBurn: { value: 0 }, uIris: { value: 1 }, uFade: { value: 0 }, uWeave: { value: 1 }, uVig: { value: 0.9 }, uFlick: { value: 1 },
    uZoom: { value: 1 }, uOff: { value: 0 }, uShow: { value: 0 }, uStill: { value: reducedMotion ? 1 : 0 },
    uGF: { value: 0 }, uGAmt: { value: 0 }, uGScr: { value: 0 }, uGDust: { value: 0 }, uGFl: { value: 0 },
  };
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: uni, vertexShader: FILM_VS, fragmentShader: FILM_FS, depthTest: false, depthWrite: false,
  }));
  quad.frustumCulled = false;
  scene.add(quad);

  const diner = buildDiner();
  // shader del diner (luci, nebbia, materiali) compilati subito, non al primo ingresso nella scena
  try { renderer.compile(diner.scene, diner.camera); renderer.compile(scene, stage.camera); } catch (e) { /* noop */ }
  stage.onResize((w, h) => {
    renderer.getDrawingBufferSize(size);
    rt.setSize(size.x, size.y);
    uni.uRes.value.set(w, h);
    diner.resize(w, h);
  });

  const secs = { reel1: $('#reel1'), smash: $('#smash'), diner: $('#diner'), finale: $('#finale') };
  const canvas = renderer.domElement;
  let canvasVis = '', glOn = false;
  adaptiveResolution(stage, { min: 0.75, isOn: () => glOn });
  stage.onFrame((t, dt, ptr) => {
    // sezione WebGL attiva = quella che occupa più schermo (dalla geometria in cache)
    const vh = window.innerHeight;
    let act = null, best = 0, actTop = 0;
    for (const k in secs) {
      const top = stickyTop(secs[k]);
      const vis = Math.min(vh, top + vh) - Math.max(0, top);
      if (vis > best) { best = vis; act = k; actTop = top; }
    }
    if (best < 2) act = null;
    // nessuna scena WebGL a schermo: il canvas non si renderizza
    stage.setActive(!!act);
    const cv = act ? 'visible' : 'hidden';
    if (cv !== canvasVis) { canvasVis = cv; canvas.style.visibility = cv; }
    grainState.cover = act ? best / vh : 0;
    glOn = !!act;
    uni.uGF.value = reducedMotion ? 1 : Math.floor(t * 24) % 997;
    // nel diner (a colori, "oggi") la pellicola è quasi spenta: grana appena percettibile, niente graffi/polvere
    const dn = act === 'diner';
    uni.uGAmt.value = dn ? 0.07 : grainState.amt; uni.uGScr.value = reducedMotion || dn ? 0 : grainState.scratch;
    uni.uGDust.value = reducedMotion || dn ? 0 : grainState.dust; uni.uGFl.value = reducedMotion || dn ? 0 : grainState.flick;
    const times = videoTimes();
    computeFilm(act);
    uni.uShow.value = act ? 1 : 0;
    uni.uOff.value = act ? actTop / vh : 0;
    uni.uTime.value = t;
    uni.uGA.value = innerWidth / innerHeight < 1 ? 0.6 : 1.375;
    uni.uMix.value = film.mix; uni.uColor.value = film.color; uni.uTwo.value = film.two; uni.uGate.value = film.gate;
    uni.uBurn.value = film.burn; uni.uIris.value = film.iris; uni.uFade.value = film.fade; uni.uWeave.value = reducedMotion ? 0 : film.weave;
    uni.uVig.value = film.vig; uni.uFlick.value = reducedMotion ? 0 : film.flick; uni.uZoom.value = film.zoom;

    const plate = act === 'reel1' ? hero : act === 'smash' ? smash : act === 'finale' ? fin : null;
    if (plate) {
      uni.tPlate.value = plate.tex;
      if (plate.v.videoWidth) uni.uPA.value = plate.v.videoWidth / plate.v.videoHeight;
      seekTo(plate.v, times[act === 'reel1' ? 'hero' : act]);
    }
    if (act === 'diner') {
      diner.update(t, dt, ptr, prog.diner);
      renderer.setRenderTarget(rt);
      renderer.setClearColor(0x000000, 1);
      renderer.clear();
      renderer.render(diner.scene, diner.camera);
      renderer.setRenderTarget(null);
      renderer.setClearColor(0x000000, 0);
    }
  });
}

function computeFilm(act) {
  const f = film;
  f.mix = 0; f.two = 0; f.burn = 0; f.iris = 1; f.fade = 0; f.zoom = 1;
  if (act === 'reel1') {
    const p = prog.reel1;
    f.color = 0; f.gate = 1; f.weave = 1; f.flick = 1; f.vig = 0.95;
    f.zoom = 1 + p * 0.06;
    f.fade = p > 0.4 && p < 0.74 ? 0.88 : 0;
    f.burn = range(p, 0.86, 1.05);
  } else if (act === 'smash') {
    const p = prog.smash;
    f.color = range(p, 0.04, 0.5);
    f.two = 1 - smooth(range(p, 0.3, 0.78));
    f.gate = 0.8 * (1 - smooth(range(p, 0.05, 0.45)));
    f.weave = lerp(0.8, 0.2, range(p, 0, 0.8)); f.flick = lerp(0.7, 0.1, range(p, 0, 0.8)); f.vig = lerp(0.8, 0.45, p);
    f.zoom = 1.02 + p * 0.05;
  } else if (act === 'diner') {
    f.mix = 1; f.color = 1; f.gate = 0; f.weave = 0.08; f.flick = 0.04; f.vig = 0.4;
  } else if (act === 'finale') {
    const p = prog.finale;
    f.color = 1 - range(p, 0.6, 0.74) * 0.85; f.gate = 0; f.weave = lerp(0.2, 0.8, range(p, 0.55, 0.75)); f.flick = lerp(0.1, 0.7, range(p, 0.55, 0.75));
    f.vig = lerp(0.5, 0.9, range(p, 0.5, 0.75));
    f.iris = 1 - smooth(range(p, 0.6, 0.76));
    f.zoom = 1 + p * 0.04;
  }
}

/* ---------- DINER AL NEON ---------- */
const MENU = [
  { name: 'Smash Yellow', col: '#ffd23f', img: 'm-yellow', ing: 'Smash Tag sauce, lettuce, Smashburger, american cheese, white onion ring, tomato' },
  { name: 'Smash Brown', col: '#ff8a3d', img: 'm-brown', ing: 'Smashburger, american cheese, crispy bacon, Smash Tag smoke sauce. «Our workhorse».' },
  { name: 'Smash Red', col: '#ff3a3a', img: 'm-red', ing: 'Mayo, grilled onion, Smashburger, american cheese, mustard, ketchup' },
  { name: 'Smash Pink', col: '#ff4fa3', img: 'm-pink', ing: 'Sweet mayo, fries, Smashburger, american cheese, crispy bacon, Smash Tag sauce' },
  { name: 'Smash Black', col: '#a77bff', img: 'm-black', ing: 'Truffle mayo, arugula, Smashburger, white cheese, crispy bacon' },
  { name: 'Smash Orange', col: '#ff7a1a', img: 'm-orange', ing: 'Fried chicken, lettuce, cucumber, Smash Tag sauce' },
  { name: 'Smash Green', col: '#45f28c', img: 'm-green', ing: 'Halloumi Smashburger, SmashTag sauce, lettuce, american cheese, fresh onion, tomatoes' },
  { name: 'Smash White', col: '#f4f1ff', glow: 0.3, img: 'm-white', ing: 'Smashburger: choose toppings & sauces and make your burger' },
];
const STEP = 7.5, Z0 = -6;
// pannelli-menu: lightbox liberi nel corridoio (non più incollati al muro), girati verso la camera della tappa
const PX = 2.9;          // distanza dall'asse del corridoio
const PY = 2.55;         // quota del centro foto
const PA = 0.6;          // rotazione verso il centro del corridoio (rad)
const CAM_Y = 2.1;       // quota occhi
const ASSEMBLY = 4.8;    // altezza foto + insegna neon (unità di scena)

function neonTexture(text, color, { w = 1024, h = 256, size = 150, stretch = 'expanded', glow = 1 } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d');
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  // la larghezza del font non è valida nello shorthand `font` del canvas: va in `fontStretch` (parola chiave);
  // la texture viene ridisegnata quando Archivo (Google Fonts) è pronto, altrimenti il testo esce in fallback.
  const draw = () => {
    x.clearRect(0, 0, w, h);
    x.fontStretch = stretch;
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.lineJoin = 'round'; x.lineCap = 'round';
    let s = size;
    const font = (v) => `900 ${v}px Archivo, 'Arial Black', sans-serif`;
    x.font = font(s);
    while (x.measureText(text).width > w * 0.84 && s > 40) { s -= 6; x.font = font(s); }
    x.shadowColor = color;
    // alone colorato (3 passate), riempimento leggero del colore e anima bianca: tubo acceso leggibile anche su pareti dello stesso colore
    [[34, 22, 0.4], [18, 15, 0.7], [8, 10, 1]].forEach(([blur, lw, a]) => {
      x.shadowBlur = blur * glow; x.lineWidth = lw * (0.45 + 0.55 * glow); x.strokeStyle = color; x.globalAlpha = a; x.strokeText(text, w / 2, h / 2 + 6);
    });
    x.globalAlpha = 0.28; x.shadowBlur = 0; x.fillStyle = color; x.fillText(text, w / 2, h / 2 + 6);
    x.globalAlpha = 1; x.shadowBlur = 6; x.lineWidth = 5; x.strokeStyle = '#fffdf6'; x.strokeText(text, w / 2, h / 2 + 6);
    t.needsUpdate = true;
  };
  draw();
  if (document.fonts && document.fonts.load) document.fonts.load('900 100px Archivo').then(draw).catch(() => {});
  return t;
}

function glowTexture() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 256;
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 64, 0);
  g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 256);
  const t = new THREE.CanvasTexture(c); return t;
}

// piastrelle "subway" gialle a giunti sfalsati, per le pareti del diner (tessera di 2×2 file, ripetuta)
function tileTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = '#f7e39a'; x.fillRect(0, 0, 256, 128);
  for (let r = 0; r < 2; r++) for (let k = -1; k < 3; k++) {
    const ox = (r % 2 ? 64 : 0) + k * 128, h = hash(r * 7 + k + 3);
    x.fillStyle = `hsl(${42 + h * 4} 88% ${47 + h * 7}%)`;
    x.fillRect(ox + 3, r * 64 + 3, 122, 58);
    x.fillStyle = 'rgba(255,255,255,.16)'; x.fillRect(ox + 3, r * 64 + 3, 122, 4); // riflesso sul bordo alto
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  return t;
}
function stripGlowTexture() {
  const c = document.createElement('canvas'); c.width = 8; c.height = 64;
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 64);
  g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 8, 64);
  return new THREE.CanvasTexture(c);
}

function stripeTexture() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const x = c.getContext('2d');
  for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#e9e4da' : '#141210'; x.fillRect(0, i * 64, 512, 64); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 26); t.anisotropy = 8;
  return t;
}

function buildDiner() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#07050a');
  scene.fog = new THREE.FogExp2('#0b0710', 0.035);
  const camera = new THREE.PerspectiveCamera(isMobile ? 68 : 52, innerWidth / innerHeight, 0.1, 140);
  camera.position.set(0, 1.7, 8);

  const LEN = Math.abs(Z0) + MENU.length * STEP + 16;
  const zEnd = Z0 - MENU.length * STEP - 2;
  scene.add(new THREE.HemisphereLight(0x5a3b6a, 0x120a04, 0.35));

  // pavimento a strisce lucido + pareti gialle + soffitto
  const floorMat = new THREE.MeshStandardMaterial({ map: stripeTexture(), roughness: 0.22, metalness: 0.1, transparent: true, opacity: 0.8 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(10, LEN + 20), floorMat);
  floor.rotation.x = -Math.PI / 2; floor.position.z = -LEN / 2 + 8;
  scene.add(floor);
  const wallMat = new THREE.MeshStandardMaterial({ color: '#c99a14', roughness: 0.85, metalness: 0 });
  const tiles = tileTexture(); tiles.repeat.set((LEN + 20) / 1.2, 6.2 / 0.6);
  const tileMat = new THREE.MeshStandardMaterial({ map: tiles, roughness: 0.32, metalness: 0 });
  [-1, 1].forEach((s) => {
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(LEN + 20, 6.2), tileMat);
    wall.rotation.y = -s * Math.PI / 2; wall.position.set(s * 5, 3.1, -LEN / 2 + 8);
    scene.add(wall);
    // battiscopa/bancone bianco lucido
    const counter = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.05, LEN), new THREE.MeshStandardMaterial({ color: '#efeae0', roughness: 0.3 }));
    counter.position.set(s * 4.5, 0.52, -LEN / 2 + 6);
    scene.add(counter);
  });
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(10, LEN + 20), new THREE.MeshStandardMaterial({ color: '#1a1410', roughness: 1 }));
  ceil.rotation.x = Math.PI / 2; ceil.position.set(0, 6.2, -LEN / 2 + 8);
  scene.add(ceil);

  const glow = new THREE.Group(); scene.add(glow);
  const gTex = glowTexture();
  const additive = (color, opacity = 1, map = null) => new THREE.MeshBasicMaterial({ color, map, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });

  // strisce neon continue lungo le due pareti: danno profondità e velocità al corridoio
  const sGlow = stripGlowTexture();
  [-1, 1].forEach((sd) => {
    [[4.7, '#ff4fa3'], [1.6, '#ffd23f']].forEach(([y, hex]) => {
      const col = new THREE.Color(hex);
      const core = new THREE.Mesh(new THREE.PlaneGeometry(LEN + 20, 0.05), new THREE.MeshBasicMaterial({ color: col.clone().multiplyScalar(3) }));
      const halo = new THREE.Mesh(new THREE.PlaneGeometry(LEN + 20, 0.8), additive(col, 0.5, sGlow));
      [core, halo].forEach((m) => { m.rotation.y = -sd * Math.PI / 2; m.position.set(sd * 4.94, y, -LEN / 2 + 8); glow.add(m); });
    });
  });

  // tubi neon diagonali al soffitto (come negli store)
  const tubes = [];
  const tubeCols = ['#ff4fa3', '#ffd23f', '#ffffff'];
  const nT = isMobile ? 18 : 26;
  for (let i = 0; i < nT; i++) {
    const col = new THREE.Color(tubeCols[i % 3]);
    const g = new THREE.Group();
    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 3.4, 8), new THREE.MeshBasicMaterial({ color: col.clone().multiplyScalar(3.2) }));
    core.rotation.z = Math.PI / 2;
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 0.55), additive(col, 0.55, gTex));
    halo.material.map.rotation = Math.PI / 2;
    halo.rotation.x = Math.PI / 2;
    const halo2 = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 0.4), additive(col, 0.4, gTex));
    g.add(core, halo, halo2);
    g.position.set((i % 2 ? 1 : -1) * 1.4, 5.7 - (i % 3) * 0.12, 6 - i * (LEN / nT));
    g.rotation.y = (i % 2 ? 1 : -1) * 0.42;
    g.userData = { col, core, halo, halo2, ph: hash(i) };
    glow.add(g); tubes.push(g);
  }

  // lightbox con le foto ufficiali del menu + insegna al neon col nome, appesi al soffitto e girati verso la camera
  const signs = [];
  const bodyMat = new THREE.MeshStandardMaterial({ color: '#17110d', roughness: 0.5, metalness: 0.6 });
  const rodMat = new THREE.MeshStandardMaterial({ color: '#9b948a', roughness: 0.3, metalness: 0.9 });
  const rodGeo = new THREE.CylinderGeometry(0.03, 0.03, 6.2 - PY - 1.65, 8);
  MENU.forEach((m, i) => {
    const side = i % 2 ? 1 : -1;
    const z = Z0 - i * STEP;
    const g = new THREE.Group();
    g.position.set(side * PX, PY, z);
    g.rotation.y = -side * PA;
    const col = new THREE.Color(m.col);
    const body = new THREE.Mesh(new THREE.BoxGeometry(3.2, 3.2, 0.16), bodyMat);
    const frame = new THREE.Mesh(new THREE.PlaneGeometry(3.12, 3.12), new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff6dc').multiplyScalar(1.6) }));
    frame.position.z = 0.082;
    const photo = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 2.9), new THREE.MeshBasicMaterial({ color: 0x222222 }));
    photo.position.z = 0.086;
    loadTexture(`media/official/${m.img}.webp`).then((t) => {
      if (!t) return;
      t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
      photo.material.map = t; photo.material.color.setRGB(1.1, 1.0, 1.05); photo.material.needsUpdate = true;
    });
    const back = new THREE.Mesh(new THREE.PlaneGeometry(7, 7), additive(col, 0.0, dotTexture()));
    back.position.z = -0.12;
    const neon = new THREE.Mesh(new THREE.PlaneGeometry(3.3, 0.83), additive(0xffffff, 0.08, neonTexture(m.name.replace('Smash ', '').toUpperCase(), m.col, { glow: m.glow || 1 })));
    neon.material.color.setScalar(1.8); neon.position.set(0, 2.3, 0.2);
    const neonS = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.48), additive(0xffffff, 0.08, neonTexture('SMASH', '#ffffff', { size: 130, stretch: 'normal' })));
    neonS.material.color.setScalar(1.8); neonS.position.set(0, 2.88, 0.2);
    const rods = [-1.2, 1.2].map((x) => { const r = new THREE.Mesh(rodGeo, rodMat); r.position.set(x, 1.65 + (6.2 - PY - 1.65) / 2, -0.04); return r; });
    g.add(back, body, frame, photo, neon, neonS, ...rods);
    g.userData = { i, side, z, col, frame, photo, neon, neonS, back, ph: hash(i + 11), bk: col.r + col.g + col.b > 2.4 ? 0.3 : 1 };
    glow.add(g); signs.push(g);
  });

  // parete di fondo: badge ufficiale con anello al neon
  const endG = new THREE.Group();
  endG.position.set(0, 2.9, zEnd - 6);
  const badge = new THREE.Mesh(new THREE.CircleGeometry(1.9, 64), new THREE.MeshBasicMaterial({ color: 0x222222, transparent: true, opacity: 0 }));
  loadTexture('media/brand/logo-badge.webp').then((t) => { if (t) { badge.material.map = t; badge.material.color.set(0xffffff).multiplyScalar(1.1); badge.material.needsUpdate = true; } });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.25, 0.05, 10, 120), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff4fa3').multiplyScalar(3) }));
  const ringGlow = new THREE.Mesh(new THREE.RingGeometry(1.8, 2.9, 96), additive(new THREE.Color('#ff4fa3'), 0.25, dotTexture()));
  ringGlow.position.z = -0.05;
  const endWall = new THREE.Mesh(new THREE.PlaneGeometry(10, 6.2), wallMat);
  endWall.position.set(0, 0.2, -0.3);
  endG.add(endWall, ringGlow, badge, ring);
  scene.add(endG);
  const endGlow = [ring, ringGlow];

  // riflesso: copia specchiata degli elementi luminosi sotto il pavimento semitrasparente
  const mirror = glow.clone(true);
  mirror.scale.y = -1;
  scene.add(mirror);
  const mirrorEnd = endG.clone(true); mirrorEnd.scale.y = -1; mirrorEnd.position.y = -endG.position.y; scene.add(mirrorEnd);

  // luci di scena (pool) che seguono le insegne vicine
  const pool = [0, 1, 2].map(() => { const l = new THREE.PointLight(0xffffff, 0, 14, 1.6); scene.add(l); return l; });
  const pink = new THREE.PointLight(0xff4fa3, 6, 22, 1.4); pink.position.set(0, 5, 0); scene.add(pink);

  // pulviscolo
  const dust = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ size: 0.04, map: dotTexture(), transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xffe9c0 }));
  const N = isMobile ? 300 : 900, pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { pos[i * 3] = (Math.random() - 0.5) * 9; pos[i * 3 + 1] = Math.random() * 6; pos[i * 3 + 2] = 8 - Math.random() * LEN; }
  dust.geometry.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  scene.add(dust);

  const hudName = $('.js-dname'), hudIng = $('.js-ding'), hudN = $('.js-dn');
  let hudIdx = -1;

  // inquadratura: a ogni tappa la camera sta sulla normale del pannello, alla distanza D che lo fa stare
  // comodo nello schermo; il pannello viene poi spostato a destra (desktop) o in alto (verticale) con il
  // view offset, così resta libero lo spazio del testo (HUD) senza distorsioni prospettiche.
  const cam = new THREE.Vector3(), tgt = new THREE.Vector3();
  const camA = new THREE.Vector3(), camB = new THREE.Vector3(), tgtA = new THREE.Vector3(), tgtB = new THREE.Vector3();
  const startCam = new THREE.Vector3(0, 1.8, 10), startTgt = new THREE.Vector3(0, 2.3, 2);
  const endCam = new THREE.Vector3(0, 1.9, zEnd + 1), endTgt = new THREE.Vector3(0, 2.9, zEnd - 6);
  let D = 6, W = innerWidth, H = innerHeight, wide = true, lastVk = -1;
  const stopPose = (i, pos, look) => {
    const side = i % 2 ? 1 : -1;
    pos.set(side * (PX - Math.sin(PA) * D), CAM_Y, Z0 - i * STEP + Math.cos(PA) * D);
    look.set(side * PX, PY + 0.75, Z0 - i * STEP);
  };
  function fit() {
    const a = W / H, hv = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    wide = a >= 1.45;
    // landscape: l'insieme foto+insegna occupa ~80% dell'altezza; verticale: ~68% (in alto) e 88% della larghezza
    D = wide ? ASSEMBLY / (0.8 * hv) : Math.max(ASSEMBLY / (0.68 * hv), 3.4 / (0.88 * hv * a));
    D = clamp(D, 4.6, 10);
    lastVk = -1; // forza il ricalcolo del view offset
  }
  fit();
  const applyView = (vk) => {
    if (Math.abs(vk - lastVk) < 0.002) return;
    lastVk = vk;
    if (vk <= 0.001) camera.clearViewOffset();
    else camera.setViewOffset(W, H, wide ? -0.17 * W * vk : 0, wide ? 0 : 0.12 * H * vk, W, H);
  };
  const ignite = (on, ph, t) => {
    if (on <= 0) return 0.05;
    if (on >= 1) return 1;
    // accensione da neon: scatti casuali
    return hash(Math.floor(t * 30) + ph * 100) < on * 1.1 ? 1 : 0.12;
  };

  function update(t, dt, ptr, p) {
    // camera: ingresso (0.02-0.14), poi tappe ai pannelli (0.14-0.9: pausa 42% + viaggio 58%), poi verso il badge
    const N = MENU.length;
    const s = range(p, 0.14, 0.9) * (N - 1 + 0.5);
    const i = Math.min(Math.floor(s), N - 1), fr = s - i;
    const k = i < N - 1 && fr > 0.42 ? smooth(range(fr, 0.42, 1)) : 0;
    stopPose(i, camA, tgtA); stopPose(Math.min(i + 1, N - 1), camB, tgtB);
    cam.lerpVectors(camA, camB, k); tgt.lerpVectors(tgtA, tgtB, k);
    const enter = smooth(range(p, 0.02, 0.14));
    cam.lerpVectors(startCam, cam, enter); tgt.lerpVectors(startTgt, tgt, enter);
    const exitK = smooth(range(p, 0.9, 1));
    cam.lerp(endCam, exitK); tgt.lerp(endTgt, exitK);
    const z = cam.z;
    camera.position.set(cam.x + ptr.sx * 0.25, cam.y + ptr.sy * 0.12 + Math.sin(t * 0.6) * 0.03, cam.z);
    camera.lookAt(tgt.x + ptr.sx * 0.4, tgt.y + ptr.sy * 0.15, tgt.z);
    applyView(smooth(range(p, 0.04, 0.14)) * (1 - smooth(range(p, 0.9, 0.98))));
    const cur = clamp(i + (k > 0.5 ? 1 : 0), 0, N - 1);

    // tubi a soffitto: si accendono in sequenza all'ingresso
    tubes.forEach((g, j) => {
      const on = ignite(range(p, 0.015 + j * 0.0035, 0.04 + j * 0.0035), g.userData.ph, t);
      const hum = reducedMotion ? 1 : 0.92 + Math.sin(t * 50 + j) * 0.04;
      g.userData.core.material.color.copy(g.userData.col).multiplyScalar(0.15 + 3 * on * hum);
      g.userData.halo.material.opacity = 0.55 * on * hum;
      g.userData.halo2.material.opacity = 0.35 * on * hum;
    });

    // insegne
    signs.forEach((g) => {
      const u = g.userData;
      const on = ignite(range(s, u.i - 0.9, u.i - 0.45), u.ph, t);
      const focus = 1 - clamp(Math.abs(s - 0.25 - u.i) * 0.8);
      u.neon.material.opacity = 0.06 + 0.94 * on;
      u.neonS.material.opacity = 0.05 + 0.75 * on;
      u.back.material.opacity = (0.35 * on + 0.25 * focus) * u.bk;
      u.frame.material.color.set('#fff6dc').multiplyScalar(0.25 + 1.4 * on);
    });
    const endOn = ignite(range(p, 0.9, 0.96), 0.7, t);
    badge.material.opacity = smooth(range(p, 0.9, 0.96)); // il badge appare solo mentre la camera lascia l'ultimo pannello
    endGlow[0].material.color.set('#ff4fa3').multiplyScalar(p > 0.895 ? 0.2 + 3 * endOn : 0);
    endGlow[1].material.opacity = 0.3 * endOn;

    // pool di luci sulle 3 insegne più vicine
    const near = signs.map((g) => [Math.abs(g.userData.z + 3 - z), g]).sort((a, b) => a[0] - b[0]).slice(0, 3);
    near.forEach(([, g], j) => {
      const u = g.userData;
      pool[j].color.copy(u.col);
      pool[j].position.set(u.side * 1.3, 4.2, u.z + 2.2);
      pool[j].intensity = (u.col.r + u.col.g + u.col.b > 2.4 ? 3 : 6) * u.neon.material.opacity;
    });
    pink.position.z = z - 4;
    pink.intensity = 5 * ignite(range(p, 0.02, 0.06), 0.3, t);
    dust.rotation.y = Math.sin(t * 0.05) * 0.02;
    dust.position.y = Math.sin(t * 0.2) * 0.1;

    // HUD
    if (cur !== hudIdx && p > 0.12) {
      hudIdx = cur;
      const m = MENU[cur];
      hudName.textContent = m.name; hudIng.textContent = m.ing; hudN.textContent = String(cur + 1).padStart(2, '0');
      document.querySelector('.diner').style.setProperty('--hud', m.col);
      dots.forEach((d, j) => d.classList.toggle('on', j === cur));
      if (!reducedMotion) gsap.fromTo([hudName, hudIng], { opacity: 0, x: -24 }, { opacity: 1, x: 0, duration: 0.5, stagger: 0.06, ease: 'power3.out', overwrite: true });
    }
  }
  function resize(w, h) { W = w; H = h; camera.aspect = w / h; camera.updateProjectionMatrix(); fit(); }
  return { scene, camera, update, resize };
}

/* =========================================================================
   LOOP DOM (anche senza WebGL)
   ========================================================================= */
gsap.ticker.add((time) => {
  updateNav();
  updateDOM();
  updateGrain();
  const times = videoTimes();
  if (!hasGL) { seekTo(heroVid, times.hero); seekTo(smashVid, times.smash); seekTo(finaleVid, times.finale); }
  drawDomGrain();
  if (prog.stores > 0 && prog.stores < 1) seekTo(dinerVid, times.diner);
  // mascotte che attraversa la scena gialla (solo quando la sezione è a schermo)
  const pb = prog.better;
  if (mascot && pb > 0 && pb < 1) {
    const x = lerp(-0.3, 1.05, range(pb, 0.25, 0.95)) * window.innerWidth;
    const bob = reducedMotion ? 0 : Math.abs(Math.sin(time * 7)) * -10;
    mascot.style.transform = `translateX(${x}px) translateY(${bob}px) rotate(${reducedMotion ? 0 : Math.sin(time * 7) * 3}deg)`;
  }
});

// video lontani: preload=metadata finché la sezione non si avvicina
function warm(v) { if (v && v.preload !== 'auto') { v.preload = 'auto'; v.load(); } }
ScrollTrigger.create({ trigger: '#timeline', start: 'top bottom', once: true, onEnter: () => warm(smashVid) });
ScrollTrigger.create({ trigger: '#better', start: 'top bottom', once: true, onEnter: () => warm(dinerVid) });
ScrollTrigger.create({ trigger: '#stores', start: 'top bottom', once: true, onEnter: () => warm(finaleVid) });

let glReady = Promise.resolve();
if (hasGL) {
  // le insegne al neon usano Archivo: costruisco la scena quando il font è pronto
  glReady = (document.fonts ? document.fonts.load('900 150px Archivo') : Promise.resolve()).catch(() => {}).then(() => {
    try { buildGL(); } catch (e) { console.warn('WebGL fallback', e.message); root.classList.remove('has-gl'); noWebGLFallback(); }
  });
}

boot([mediaReady(heroVid), glReady], { onReady: intro });

