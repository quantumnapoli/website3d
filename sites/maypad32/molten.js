// MAYPAD32 — motore liquido, porting in JS statico del template "Molten Ink" (Kedhareswer Naidu, MIT).
// Un solo renderer WebGL a metaball in tre modi (inchiostro → cromo sulle lettere, rivelazione delle tessere,
// inchiostro del finale) più lo shader del loader. Qui il loader è uno schermo LCD che si accende:
// un punto, la X di cinque punti (come il gruppo di pulsanti), una griglia di pixel che si fonde in strisce
// e allaga lo schermo del blu della scheda.
import { gsap } from './_shared/engine/core.js';

// #region timeline (secondi da quando le immagini dell'hero sono pronte)
export const T = {
  dot: [0.0, 0.28],
  split: [0.3, 0.8],
  markYellow: [0.82, 1.0],
  markOut: [1.05, 1.35],
  field: [1.2, 2.25],
  flood: [1.95, 2.45],
  loaderOut: [2.35, 2.75],
  heroIn: 2.4,
  scriptWrite: [2.75, 3.6],
  swoosh: [2.7, 3.9],
  gadgetIn: [2.9, 3.6],
};
const LOADER_END = T.loaderOut[1];

export const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
export const span = (t, ab) => clamp01((t - ab[0]) / (ab[1] - ab[0]));
export const easeOut3 = (x) => 1 - Math.pow(1 - x, 3);
export const easeInOut3 = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

/** Punto (0..1) della pennellata d'apertura: x in frazione della larghezza, y in altezze del nome. */
function swooshAt(u) {
  const P = [[0.3, 0.08], [0.55, 0.42], [0.86, 0.58], [0.76, 0.96], [0.46, 0.69], [0.2, 0.58], [0.03, 0.85]];
  const s = clamp01(u) * (P.length - 1);
  const i = Math.min(P.length - 2, Math.floor(s));
  const f = s - i;
  const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)];
  const cr = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (-a + 3 * b - 3 * c + d) * f * f * f);
  return [cr(p0[0], p1[0], p2[0], p3[0]), cr(p0[1], p1[1], p2[1], p3[1])];
}

/** Moltiplicatore del raggio dopo `age` secondi: l'inchiostro resta pieno, poi si ritira con una punta corta. */
function inkLife(age, hold) {
  if (age < hold) return 1;
  const k = (age - hold) / 0.3;
  return k >= 1 ? 0 : 1 - k * k;
}
// #endregion

// ---------------------------------------------------------------------------
// WebGL: un renderer a metaball, tre modi

const VERT = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';

const INK_FRAG = [
  'precision highp float;',
  'uniform vec2 uRes;uniform float uDpr;uniform vec3 uPts[64];uniform int uCount;uniform float uTime;',
  'uniform vec3 uInk;uniform int uMode;uniform sampler2D uTex;uniform float uHasTex;',
  'float field(vec2 q){float f=0.;for(int i=0;i<64;i++){if(i>=uCount)break;vec3 b=uPts[i];vec2 d=q-b.xy;float k=clamp(1.-dot(d,d)/(4.*b.z*b.z+.001),0.,1.);f+=2.37*k*k*k;}return f;}',
  'void main(){',
  ' vec2 q=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y)/uDpr;',
  ' float f=field(q);',
  ' float w=fwidth(f)*1.2+0.02;',
  ' float a=smoothstep(1.-w,1.+w,f);',
  ' vec2 uv=gl_FragCoord.xy/uRes;',
  ' vec4 tex=uHasTex>0.5?texture2D(uTex,uv):vec4(0.);',
  ' vec3 col;',
  ' if(uMode==1){',
  // rivelazione: le tessere dentro, un bordo scuro appena dentro il contorno, spostato in basso a sinistra
  '  float fs=field(q+vec2(26.,-30.));',
  '  float rim=1.-smoothstep(1.,1.6,fs);',
  '  col=mix(tex.rgb,vec3(0.03,0.03,0.06),rim*0.92);',
  ' }else{',
  // inchiostro: piatto, ma dove passa sulle lettere diventa cromo a film sottile
  '  vec3 irid=0.55+0.45*cos(6.2832*(f*0.22+q.x*0.0016-q.y*0.001+uTime*0.12+vec3(0.,0.33,0.67)));',
  '  float edge=1.-smoothstep(1.,2.4,f);',
  '  vec3 chrome=mix(vec3(.97,.97,.95),irid,.18+.82*edge);',
  '  col=mix(uInk,chrome,tex.r);',
  ' }',
  ' gl_FragColor=vec4(col*a,a);',
  '}',
].join('\n');

const LOADER_FRAG = [
  'precision highp float;',
  'uniform vec2 uRes;uniform float uDpr;uniform float uT;',
  'float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}',
  'float cl(float x){return clamp(x,0.,1.);}',
  'float sp(float t,float a,float b){return cl((t-a)/(b-a));}',
  'float eo(float x){return 1.-pow(1.-x,3.);}',
  'float markSdf(vec2 q,float t){',
  ' float grow=eo(sp(t,0.,.28));float sp2=eo(sp(t,.3,.8));',
  ' float r=7.*grow+2.*sp2;float d=length(q)-r*(1.-sp2*.25);',
  ' float s=14.*sp2;',
  ' for(int i=0;i<4;i++){float a=.7854+1.5708*float(i);vec2 c=vec2(cos(a),sin(a))*s;d=smin(d,length(q-c)-r*.8,8.*sp2+.01);}',
  ' return d;}',
  'float fieldSdf(vec2 q,float t,float maxD){',
  // griglia di pixel ortogonale (uno schermo LCD), non a 45°
  ' float g=30.;vec2 p=q;',
  ' vec2 cell=floor(p/g);float d=1e5;',
  ' float front=eo(sp(t,1.2,2.25))*maxD*1.15;float flood=sp(t,1.95,2.45);',
  ' for(int j=-1;j<=1;j++){float dr=1e5;',
  '  for(int i=-1;i<=1;i++){',
  '   vec2 c=(cell+vec2(float(i),float(j))+.5)*g;float D=length(c);',
  '   float on=cl((front-D)/(maxD*.12));',
  '   float core=cl(1.-D/(maxD*.6))*cl((t-1.4)/.55);',
  '   float r=g*(.15*on+.25*core*on)+g*1.2*flood*flood;',
  '   if(on<=0.)continue;',
  // i pixel di una riga si fondono prima (scanline), le righe si uniscono solo nell'allagamento
  '   dr=smin(dr,max(abs(p.x-c.x),abs(p.y-c.y))*.6+length(p-c)*.4-r,g*.55*core+g*.9*flood+.01);',
  '  }',
  '  d=smin(d,dr,g*.9*flood+.01);',
  ' }',
  ' return d;}',
  'void main(){',
  ' vec2 q=(vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y)/uDpr)-(uRes/uDpr)*vec2(.5,.5);',
  ' float maxD=length(uRes/uDpr)*.5;',
  // schermo spento: nero con un velo di blu in basso
  ' vec3 off=mix(vec3(.012,.012,.02),vec3(.02,.04,.12),cl(.5+q.y/(uRes.y/uDpr)));',
  ' vec3 board=vec3(.09,.278,.769);vec3 mag=vec3(1.,.24,.95);',
  ' float t=uT;vec3 col=off;',
  ' float md=markSdf(q,t);float mA=(1.-smoothstep(-.8,.8,md))*(1.-sp(t,1.05,1.35));',
  ' vec3 mCol=mix(vec3(1.),mag,sp(t,.82,1.));col=mix(col,mCol,mA);',
  // la griglia, con una piccola separazione RGB ai bordi (sub-pixel)
  ' float fa=1.-smoothstep(-.8,.8,fieldSdf(q,t,maxD));',
  ' float fr=1.-smoothstep(-.8,.8,fieldSdf(q+vec2(1.8,0.),t,maxD));',
  ' float fb=1.-smoothstep(-.8,.8,fieldSdf(q-vec2(1.8,0.),t,maxD));',
  ' float toB=sp(t,1.8,2.3);',
  ' vec3 dotCol=mix(vec3(1.),board,toB);',
  ' col=vec3(mix(col.r,dotCol.r,fr),mix(col.g,dotCol.g,fa),mix(col.b,dotCol.b,fb));',
  ' gl_FragColor=vec4(col,1.);',
  '}',
].join('\n');

function makeGl(canvas, frag) {
  // un contesto perso o bloccato dipinge il canvas di bianco: senza GL funzionante il canvas si nasconde
  const off = () => { canvas.style.display = 'none'; return null; };
  canvas.addEventListener('webglcontextlost', off);
  const gl = canvas.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false });
  if (!gl || gl.isContextLost()) return off();
  gl.getExtension('OES_standard_derivatives');
  const sh = (type, src) => {
    const s = gl.createShader(type);
    if (!s) return null;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
  };
  const vs = sh(gl.VERTEX_SHADER, VERT);
  const fs = sh(gl.FRAGMENT_SHADER, '#extension GL_OES_standard_derivatives : enable\n' + frag);
  if (!vs || !fs) return off();
  const prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return off();
  gl.useProgram(prog);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const cache = {};
  const u = (n) => (n in cache ? cache[n] : (cache[n] = gl.getUniformLocation(prog, n)));
  return { gl, prog, u, tex: null };
}

function uploadTex(g, src) {
  const { gl } = g;
  if (!g.tex) g.tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, g.tex);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
}

/**
 * Disegna in bianco il testo di `el` nella maschera, al suo posto sullo schermo.
 * Il wordmark è inclinato con skewX su un antenato (`skewEl`): si misura senza la trasformazione
 * e si applica lo stesso skew al canvas, attorno allo stesso punto d'origine.
 */
function paintText(ctx, el, origin, dpr, skewEl) {
  let pivot = null;
  let tan = 0;
  let prev = '';
  if (skewEl) {
    const m = /skewX\((-?[\d.]+)deg\)/.exec(skewEl.style.transform || getComputedStyle(skewEl).getPropertyValue('--skew') || '');
    const deg = m ? parseFloat(m[1]) : parseFloat(skewEl.dataset.skew || '0');
    tan = Math.tan((deg * Math.PI) / 180);
    prev = skewEl.style.transform;
    skewEl.style.transform = 'none';
    const sr = skewEl.getBoundingClientRect();
    const fo = (skewEl.dataset.origin || '0 1').split(' ').map(Number);
    pivot = [sr.left - origin.left + sr.width * fo[0], sr.top - origin.top + sr.height * fo[1]];
  }
  const cs = getComputedStyle(el);
  const r = el.getBoundingClientRect();
  if (skewEl) skewEl.style.transform = prev;
  ctx.save();
  ctx.scale(dpr, dpr);
  if (pivot) {
    ctx.translate(pivot[0], pivot[1]);
    ctx.transform(1, 0, tan, 1, 0, 0);
    ctx.translate(-pivot[0], -pivot[1]);
  }
  ctx.fillStyle = '#fff';
  ctx.textBaseline = 'alphabetic';
  ctx.font = cs.fontStyle + ' ' + cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;
  const ls = parseFloat(cs.letterSpacing);
  if ('letterSpacing' in ctx) ctx.letterSpacing = (isNaN(ls) ? 0 : ls) + 'px';
  const m = ctx.measureText('Hg');
  const ascent = m.fontBoundingBoxAscent || parseFloat(cs.fontSize) * 0.8;
  const descent = m.fontBoundingBoxDescent || parseFloat(cs.fontSize) * 0.2;
  const pad = (r.height - (ascent + descent)) / 2;
  const raw = el.textContent || '';
  const txt = cs.textTransform === 'uppercase' ? raw.toUpperCase() : cs.textTransform === 'lowercase' ? raw.toLowerCase() : raw;
  const padL = parseFloat(cs.paddingLeft) || 0;
  ctx.fillText(txt, r.left - origin.left + padL, r.top - origin.top + pad + ascent);
  ctx.restore();
}

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Avvia gli strati liquidi. Ritorna l'orologio dell'intro (per sincronizzare la console 3D)
 * e una promessa che si risolve quando parte la timeline.
 */
export function initMolten({ skipLoader = false } = {}) {
  const $ = (s) => document.querySelector(s);
  const hero = $('.mit-hero');
  const root = $('.mit-root');
  const mark = $('.mit-mark');
  const nameEl = $('.mit-name');
  const scriptEl = $('.mit-script');
  const gadget = $('.mit-gadget');
  const loaderEl = $('.mit-loader');
  const lc = loaderEl && loaderEl.querySelector('canvas');
  const inkC = $('.mit-inkc');
  const reel = $('.mit-reel');
  const card = $('.mit-reel-card');
  const reelMedia = () => (reel.classList.contains('is-still') ? $('.mit-reel-still') : $('.mit-reel-video'));
  const about = $('.mit-about');
  const edge = $('.mit-about-edge path');
  const worksSec = $('.mit-works');
  const worksC = $('.mit-works-c');
  const foot = $('.mit-foot');
  const footC = $('.mit-foot-c');
  const sign = $('.mit-sign b');

  mark.dataset.origin = '0 1';
  mark.dataset.skew = '-12';
  sign.dataset.origin = '0.5 0.5';
  sign.dataset.skew = '-12';

  const still = reduced();
  const skip = skipLoader || still;
  let alive = true;

  // ---- l'orologio (parte quando le immagini dell'hero ci sono, 4 s al massimo) ----
  let t0 = -1;
  const now = () => performance.now() / 1000;
  const clock = () => (t0 < 0 ? 0 : skip ? 99 : now() - t0);
  let startResolve;
  const started = new Promise((r) => (startResolve = r));
  const begin = () => { if (alive && t0 < 0) { t0 = now(); startResolve(); } };

  // ---- loader ----
  const lg = !skip && lc ? makeGl(lc, LOADER_FRAG) : null;  // disegnato solo per i primi 2,8 s
  if ((skip || !lg) && loaderEl) loaderEl.style.display = 'none';

  // ---- renderer dell'inchiostro ----
  const inkGl = inkC ? makeGl(inkC, INK_FRAG) : null;
  const worksGl = worksC ? makeGl(worksC, INK_FRAG) : null;
  const footGl = footC ? makeGl(footC, INK_FRAG) : null;
  // gli strati liquidi sono bordi morbidi: bastano 1,25× (1× su mobile)
  const dpr = Math.min(window.devicePixelRatio || 1, window.matchMedia('(max-width: 760px)').matches ? 1 : 1.25);

  const sizeCanvas = (c, box) => {
    if (!c || !box) return { w: 1, h: 1 };
    const r = box.getBoundingClientRect();
    const w = Math.max(1, Math.round(r.width));
    const h = Math.max(1, Math.round(r.height));
    if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) {
      c.width = Math.round(w * dpr);
      c.height = Math.round(h * dpr);
    }
    return { w, h };
  };

  // maschere e tessere si dipingono su canvas 2D e salgono come texture
  const maskCanvas = (ref) => {
    const c = document.createElement('canvas');
    c.width = ref.width;
    c.height = ref.height;
    return c;
  };
  const paintHeroMask = () => {
    if (!inkGl) return;
    const c = maskCanvas(inkC);
    const x = c.getContext('2d');
    const o = hero.getBoundingClientRect();
    for (const el of [nameEl, scriptEl]) paintText(x, el, o, dpr, mark);
    uploadTex(inkGl, c);
  };
  const paintSignMask = () => {
    if (!footGl) return;
    const c = maskCanvas(footC);
    paintText(c.getContext('2d'), sign, foot.getBoundingClientRect(), dpr, sign);
    uploadTex(footGl, c);
  };
  const cards = worksSec ? Array.from(worksSec.querySelectorAll('[data-card]')) : [];
  const paintTiles = () => {
    if (!worksGl) return;
    const c = maskCanvas(worksC);
    const x = c.getContext('2d');
    const o = worksSec.getBoundingClientRect();
    x.scale(dpr, dpr);
    x.fillStyle = '#1747c4';
    x.fillRect(0, 0, c.width, c.height);
    cards.forEach((el) => {
      const r = el.getBoundingClientRect();
      const tile = el.dataset.tile || '#e8321e';
      x.fillStyle = tile;
      x.fillRect(r.left - o.left, r.top - o.top, r.width + 1, r.height + 1);
      x.save();
      x.beginPath();
      x.rect(r.left - o.left, r.top - o.top, r.width, r.height);
      x.clip();
      x.fillStyle = el.dataset.ink || '#0b0b10';
      x.font = "900 " + Math.round(r.width * 0.19) + "px 'Orbitron', system-ui, sans-serif";
      x.textBaseline = 'middle';
      x.fillText((el.dataset.label || '').toUpperCase(), r.left - o.left - r.width * 0.05, r.top - o.top + r.height * 0.46);
      x.restore();
    });
    uploadTex(worksGl, c);
  };

  let heroBox = { w: 1, h: 1 };
  let nameBox = { top: 1, h: 1 };
  let worksBox = { w: 1, h: 1 };
  let footBox = { w: 1, h: 1 };
  // La console fluttua sopra il wordmark di proposito, ma mai sopra la tagline:
  // quando le due condividono lo spazio orizzontale scende sotto la tagline, e si rimpicciolisce se serve.
  const placeGadget = () => {
    const tag = hero.querySelector('.mit-sub') || hero.querySelector('.mit-tag');
    const cue = hero.querySelector('.mit-cue');
    if (!gadget || !tag) return;
    gadget.style.top = '';
    gadget.style.width = '';
    const hr = hero.getBoundingClientRect();
    const cs = getComputedStyle(gadget);
    const ratio = 70 / 145;
    let w = parseFloat(cs.width);
    const cy = parseFloat(cs.top);
    const tr = tag.getBoundingClientRect();
    const tagBottom = tr.bottom - hr.top;
    if (tr.right - hr.left + 12 <= hr.width / 2 - w / 2) return;
    const floor = (cue ? cue.getBoundingClientRect().top - hr.top : hr.height) - 16;
    let top = Math.max(cy, tagBottom + 28 + (w * ratio) / 2);
    if (top + (w * ratio) / 2 > floor) {
      w = Math.max(160, (floor - tagBottom - 28) / ratio);
      top = tagBottom + 28 + (w * ratio) / 2;
    }
    gadget.style.width = w.toFixed(1) + 'px';
    gadget.style.top = top.toFixed(1) + 'px';
  };
  const layout = () => {
    placeGadget();
    heroBox = sizeCanvas(inkC, hero);
    const prev = mark.style.transform;
    mark.style.transform = 'none';
    const nr = nameEl.getBoundingClientRect();
    nameBox = { top: nr.top - hero.getBoundingClientRect().top, h: Math.max(1, nr.height) };
    mark.style.transform = prev;
    sizeCanvas(lc, hero);
    worksBox = sizeCanvas(worksC, worksSec);
    footBox = sizeCanvas(footC, foot);
    paintHeroMask();
    paintSignMask();
    paintTiles();
  };
  layout();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => alive && layout());
  const ro = new ResizeObserver(() => layout());
  ro.observe(root);

  // ---- puntatore (anche il dito: su touch l'inchiostro segue il trascinamento) ----
  let px = -1e4, py = -1e4, lastPx = -1e4, lastPy = -1e4;
  const onMove = (e) => { px = e.clientX; py = e.clientY; };
  window.addEventListener('pointermove', onMove, { passive: true });
  window.addEventListener('pointerdown', onMove, { passive: true });

  // ---- scie ----
  const heroTrail = [];
  const footTrail = [];
  const pushTrail = (trail, x, y, r, hold, born = now()) => {
    trail.push({ x, y, r, born, hold });
    if (trail.length > 50) trail.shift();
  };
  // il blob dell'anatomia: una catena corta che insegue un bersaglio con ritardo
  const chain = Array.from({ length: 9 }, () => ({ x: 0, y: 0 }));
  let chainInit = false;

  const pts = new Float32Array(64 * 3);
  // Lo shader somma fino a 64 metaball per pixel: si disegna solo dentro il riquadro dei blob
  // (raggio d'influenza 2r) intersecato con la parte visibile del canvas. Il resto resta pulito.
  const draw = (g, blobs, mode, ink, t, box) => {
    if (!g) return;
    const { gl } = g;
    const cw = gl.canvas.width, ch = gl.canvas.height;
    gl.viewport(0, 0, cw, ch);
    gl.disable(gl.SCISSOR_TEST);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    const n = Math.min(64, blobs.length);
    if (!n) return;
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (let i = 0; i < n; i++) {
      const b = blobs[i], m = b.r * 2 + (mode === 1 ? 34 : 2);
      if (b.x - m < x0) x0 = b.x - m;
      if (b.x + m > x1) x1 = b.x + m;
      if (b.y - m < y0) y0 = b.y - m;
      if (b.y + m > y1) y1 = b.y + m;
    }
    if (box) {
      const r = box.getBoundingClientRect();
      y0 = Math.max(y0, -r.top);
      y1 = Math.min(y1, window.innerHeight - r.top);
    }
    x0 = Math.max(0, Math.floor(x0 * dpr));
    x1 = Math.min(cw, Math.ceil(x1 * dpr));
    y0 = Math.max(0, Math.floor(y0 * dpr));
    y1 = Math.min(ch, Math.ceil(y1 * dpr));
    if (x1 <= x0 || y1 <= y0) return;
    gl.enable(gl.SCISSOR_TEST);
    gl.scissor(x0, ch - y1, x1 - x0, y1 - y0);
    pts.fill(0);
    for (let i = 0; i < n; i++) {
      pts[i * 3] = blobs[i].x;
      pts[i * 3 + 1] = blobs[i].y;
      pts[i * 3 + 2] = blobs[i].r;
    }
    gl.uniform2f(g.u('uRes'), gl.canvas.width, gl.canvas.height);
    gl.uniform1f(g.u('uDpr'), dpr);
    gl.uniform3fv(g.u('uPts'), pts);
    gl.uniform1i(g.u('uCount'), n);
    gl.uniform1f(g.u('uTime'), t);
    gl.uniform3f(g.u('uInk'), ink[0], ink[1], ink[2]);
    gl.uniform1i(g.u('uMode'), mode);
    gl.uniform1f(g.u('uHasTex'), g.tex ? 1 : 0);
    if (g.tex) {
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, g.tex);
      gl.uniform1i(g.u('uTex'), 0);
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  const inView = (el) => {
    if (!el) return false;
    const r = el.getBoundingClientRect();
    return r.bottom > -50 && r.top < window.innerHeight + 50;
  };

  const lines = Array.from(about.querySelectorAll('[data-line]'));
  let wander = 0;
  let swooshU = 0;
  let lastPaintW = 0;

  const frame = () => {
    if (!alive) return;
    const t = clock();
    const tn = now();
    const vh = window.innerHeight;

    // loader
    if (lg && loaderEl) {
      if (t0 < 0) { /* il boot copre ancora tutto: il loader aspetta senza disegnare */ }
      else if (t < LOADER_END + 0.05) {
        const g = lg.gl;
        g.viewport(0, 0, g.canvas.width, g.canvas.height);
        g.uniform2f(lg.u('uRes'), g.canvas.width, g.canvas.height);
        g.uniform1f(lg.u('uDpr'), dpr);
        g.uniform1f(lg.u('uT'), t);
        g.drawArrays(g.TRIANGLES, 0, 3);
        loaderEl.style.opacity = String(1 - easeOut3(span(t, T.loaderOut)));
      } else if (loaderEl.style.display !== 'none') loaderEl.style.display = 'none';
    }

    // ingresso dell'hero: la parola "pad32" si scrive
    const w = still ? 100 : easeInOut3(span(t, T.scriptWrite)) * 100;
    if (w !== lastPaintW) { scriptEl.style.setProperty('--w', w.toFixed(1) + '%'); lastPaintW = w; }

    // inchiostro dell'hero: una goccia appesa sul wordmark, la pennellata scritta, poi il puntatore
    if (inkGl && inView(hero)) {
      const hr = hero.getBoundingClientRect();
      const blobs = [];
      const unit = nameBox.h / 180;
      if (!still && t >= T.heroIn) {
        const dropK = easeOut3(span(t, [T.heroIn, T.heroIn + 0.5]));
        // un girino: testa grossa sul nome, coda che si assottiglia in alto a destra
        for (let j = 0; j < 14; j++) {
          const u = j / 13;
          const wob = Math.sin(tn * 1.7 - u * 4) * 6 * (1 - u);
          blobs.push({ x: heroBox.w * (0.3 + 0.14 * u) + wob, y: nameBox.top + nameBox.h * (0.04 - 0.38 * u + 0.11 * u * u) + Math.sin(tn * 2.1 - u * 3) * 3 * u, r: Math.max(14, 42 * (1 - u)) * unit * dropK });
        }
        if (t < T.swoosh[1] + 0.05) {
          const u = easeInOut3(span(t, T.swoosh));
          const step = 38 * unit;
          while (swooshU < u) {
            const p = swooshAt(swooshU);
            const hx = p[0] * heroBox.w;
            const hy = nameBox.top + p[1] * nameBox.h;
            const last = heroTrail[heroTrail.length - 1];
            if (!last || Math.hypot(last.x - hx, last.y - hy) >= step) pushTrail(heroTrail, hx, hy, 31 * unit * (0.88 + 0.2 * Math.sin(swooshU * 9)), 1.2, tn - (t - T.swoosh[0]) + swooshU * 1.6);
            swooshU += 0.004;
          }
        }
      }
      const lx = px - hr.left;
      const ly = py - hr.top;
      if (!still && t > T.heroIn + 0.4 && lx > 0 && ly > 0 && lx < heroBox.w && ly < heroBox.h) {
        const d = Math.hypot(px - lastPx, py - lastPy);
        if (d > 14) {
          const speed = Math.min(1, d / 60);
          const steps = lastPx < -1e3 ? 1 : Math.min(6, Math.ceil(d / 22));
          for (let s2 = 1; s2 <= steps; s2++) {
            const f = s2 / steps;
            pushTrail(heroTrail, lastPx < -1e3 ? lx : lx - (px - lastPx) * (1 - f), lastPx < -1e3 ? ly : ly - (py - lastPy) * (1 - f), (20 + 12 * speed) * unit, 0.35);
          }
          lastPx = px;
          lastPy = py;
        }
      }
      for (let i = heroTrail.length - 1; i >= 0; i--) {
        const b = heroTrail[i];
        const k = inkLife(tn - b.born, b.hold);
        if (k <= 0) { heroTrail.splice(i, 1); continue; }
        blobs.push({ x: b.x, y: b.y + (1 - k) * 18 * unit, r: b.r * Math.sqrt(k) });
      }
      draw(inkGl, blobs.slice(-64), 0, [0.035, 0.035, 0.06], tn, hero);
    }

    // showreel: il pannello cresce da card a pieno schermo
    if (inView(reel)) {
      const r = reel.getBoundingClientRect();
      const k = still ? 1 : easeInOut3(clamp01(-r.top / (vh * 0.7)));
      const ix = (1 - k) * 12;
      const iy = (1 - k) * 34;
      card.style.setProperty('--ix', ix.toFixed(2) + '%');
      card.style.clipPath = 'inset(' + iy.toFixed(2) + '% ' + ix.toFixed(2) + '% 0% ' + ix.toFixed(2) + '% round ' + ((1 - k) * 28).toFixed(1) + 'px)';
      const im = reelMedia();
      if (im) im.style.transform = 'translate(-50%,-50%) scale(' + (1.14 - k * 0.1 + (still ? 0 : Math.sin(tn * 0.5) * 0.02)).toFixed(4) + ')';
    }

    // manifesto: il bordo blu si gonfia con lo scroll, le righe salgono
    if (inView(about)) {
      const r = about.getBoundingClientRect();
      const k = clamp01((vh - r.top) / (vh * 0.9));
      const bulge = (1 - k) * 100;
      edge.setAttribute('d', 'M0,' + bulge.toFixed(1) + ' C25,' + (bulge * 0.15).toFixed(1) + ' 75,' + (bulge * 0.15).toFixed(1) + ' 100,' + bulge.toFixed(1) + ' L100,101 L0,101 Z');
      lines.forEach((el, i) => {
        const p = still ? 1 : easeOut3(clamp01((vh * 0.92 - el.parentElement.getBoundingClientRect().top) / (vh * 0.25) - i * 0.05));
        el.style.transform = 'translateY(' + ((1 - p) * 105).toFixed(1) + '%)';
      });
    }

    // anatomia: un blob liquido che segue il puntatore, o vaga da solo
    if (worksGl && inView(worksSec)) {
      const r = worksSec.getBoundingClientRect();
      const inside = px > r.left && px < r.right && py > r.top && py < r.bottom;
      if (!still) wander += 0.004;
      const tw = still ? 0 : tn;
      const tx = inside ? px - r.left : worksBox.w * (0.5 + 0.36 * Math.sin(wander * 2.1));
      const ty = inside ? py - r.top : clamp01((vh * 0.5 - r.top) / Math.max(1, worksBox.h)) * worksBox.h + Math.sin(wander * 3.3) * worksBox.h * 0.08;
      if (!chainInit) { chain.forEach((c) => { c.x = tx; c.y = ty; }); chainInit = true; }
      chain.forEach((c, i) => {
        const lead = i === 0 ? { x: tx, y: ty } : chain[i - 1];
        const k = still ? 1 : i === 0 ? 0.06 : 0.2;
        c.x += (lead.x - c.x) * k;
        c.y += (lead.y - c.y) * k;
      });
      const base = Math.min(worksBox.w, 1400) * (worksBox.w < 720 ? 0.24 : 0.155);
      const blobs = chain.map((c, i) => ({ x: c.x, y: c.y, r: base * (1 - i * 0.08) * (1 + 0.12 * Math.sin(tw * 2.3 + i * 1.7)) }));
      const head = chain[0];
      for (let j = 0; j < 2; j++) {
        const a2 = tw * (0.9 + j * 0.5) + j * 2.4;
        blobs.push({ x: head.x + Math.cos(a2) * base * 0.75, y: head.y + Math.sin(a2) * base * 0.6, r: base * (0.42 - j * 0.08) });
      }
      draw(worksGl, blobs, 1, [0, 0, 0], tn, worksSec);
    }

    // finale: inchiostro magenta sotto il puntatore, più la colata del blob che arriva dall'alto
    if (footGl && inView(foot)) {
      const r = foot.getBoundingClientRect();
      const lx = px - r.left;
      const ly = py - r.top;
      if (!still && lx > 0 && ly > 0 && lx < footBox.w && ly < footBox.h) {
        const d = Math.hypot(px - lastPx, py - lastPy);
        if (d > 14) {
          const steps = lastPx < -1e3 ? 1 : Math.min(6, Math.ceil(d / 24));
          for (let s2 = 1; s2 <= steps; s2++) {
            const f = s2 / steps;
            pushTrail(footTrail, lastPx < -1e3 ? lx : lx - (px - lastPx) * (1 - f), lastPx < -1e3 ? ly : ly - (py - lastPy) * (1 - f), 26 + Math.min(1, d / 60) * 16, 0.6);
          }
          lastPx = px;
          lastPy = py;
        }
      }
      const blobs = [];
      const tw = still ? 0 : tn;
      const enter = still ? 1 : clamp01((vh - r.top) / Math.max(1, Math.min(footBox.h, vh * 0.6)));
      const sx = Math.min(footBox.w * 0.8, Math.max(footBox.w * 0.2, chainInit ? chain[0].x : footBox.w * 0.5));
      const poolY = footBox.h * 0.3;
      const p1 = clamp01(enter / 0.45);
      const p2 = easeOut3(clamp01((enter - 0.3) / 0.7));
      if (p1 > 0 && p2 < 0.85) {
        const len = p1 * poolY;
        const sr = 14 + 12 * (1 - p2 / 0.85);
        for (let y = -20; y < len; y += sr * 1.2) blobs.push({ x: sx + Math.sin(y * 0.02 + tw * 2) * 4, y, r: sr });
      }
      if (p2 > 0) {
        const spread = 30 + p2 * footBox.w * 0.5;
        const n = Math.min(40, Math.max(2, Math.ceil((2 * spread) / 34)));
        for (let j = 0; j <= n; j++) {
          const u = j / n;
          const bx = sx - spread + u * 2 * spread + Math.sin(tw * 0.3) * 40;
          const taper = Math.sin(Math.PI * u);
          blobs.push({ x: bx, y: poolY + Math.sin(bx * 0.008 + tw * 0.8) * 12 + (u - 0.5) * 30, r: (26 + 18 * taper) * (0.7 + 0.3 * p2) });
        }
      }
      const room = 64 - blobs.length;
      for (let i = footTrail.length - 1; i >= 0; i--) {
        const b = footTrail[i];
        const k = inkLife(tn - b.born, b.hold);
        if (k <= 0) { footTrail.splice(i, 1); continue; }
        if (footTrail.length - i <= room) blobs.push({ x: b.x, y: b.y + (1 - k) * 22, r: b.r * Math.sqrt(k) });
      }
      draw(footGl, blobs.slice(0, 64), 0, [1.0, 0.24, 0.95], tn, foot);
    }
  };
  gsap.ticker.add(frame);

  return {
    clock,
    started,
    begin,
    relayout: layout,
    destroy() {
      alive = false;
      gsap.ticker.remove(frame);
      ro.disconnect();
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onMove);
    },
  };
}
