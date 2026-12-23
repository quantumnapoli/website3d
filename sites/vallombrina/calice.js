// Il calice: un solo quadro a tutto schermo che unisce la ripresa vera (video), il fondale prolungato oltre i bordi
// della ripresa, le gocce sospese e il tuffo nel vino. Le coordinate sono sempre i pixel della ripresa (1920x1080, y in giù).
import * as THREE from 'three';
import { FLUSSO } from './flusso.js';

export const FOTOGRAMMI = 210;
const FPS = 24;

const VERT = 'void main(){ gl_Position = vec4(position.xy, 0., 1.); }';
const FRAG = /* glsl */`
precision highp float;
uniform vec2 uRis; uniform float uDpr, uScala, uT, uMix, uPerle, uLiq, uCala, uAcceso, uX, uPend, uStretto, uAmpio;
uniform vec2 uOrig, uLuce, uBocca, uAsse;
uniform sampler2D uFondo, uRosso, uBianco;
uniform vec3 uScuro, uChiaro, uPiatto; uniform float uVelo;
uniform vec4 uGocce[7];

float h21(vec2 p){ p = fract(p * vec2(234.34, 435.345)); p += dot(p, p + 34.23); return fract(p.x * p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float a = .5, s = 0.; for(int i=0;i<3;i++){ s += a*vn(p); p = mat2(1.6,1.2,-1.2,1.6)*p; a *= .5; } return s; }

vec3 fondo(vec2 s){ return texture2D(uFondo, vec2(clamp((s.x+700.)/3020., .001, .999), 1. - clamp((s.y+1080.)/2160., .001, .998))).rgb; }
vec2 uvV(vec2 s){ return vec2((s.x-800.)/800., 1. - clamp(s.y/1080., .001, .999)); }
float diff(vec3 a, vec3 b){ vec3 d = abs(a-b); return max(d.r, max(d.g, d.b)); }

// il bianco nasce dalla stessa ripresa; lo spumante e' piu' pallido e ha le bollicine
vec3 grado(vec3 v, float d){
  vec3 w = pow(max(v, 0.), vec3(.86));
  float l = dot(w, vec3(.34));
  w = mix(w, mix(vec3(l), w, .62) * 1.03, uPerle);
  return mix(v, w, d);
}
float bolle(vec2 s){
  float o = 0.;
  for (int i = 0; i < 3; i++) {
    float c = i == 0 ? 30. : i == 1 ? 19. : 13.; float fi = float(i);
    vec2 p = s; p.y += uT * (46. - fi * 9.); p.x += sin(p.y * .03 + fi * 2.) * 3.;
    vec2 id = floor(p / c), q = fract(p / c) - .5; float r = h21(id + fi * 17.);
    if (r < .52) continue;
    q -= (vec2(h21(id + 3.1), h21(id + 7.7)) - .5) * .5;
    float R = mix(.09, .20, h21(id + 9.)), l = length(q);
    o += smoothstep(R, R * .8, l) * (.25 + .75 * smoothstep(R * .45, R, l)) * .55 + smoothstep(R * .45, 0., length(q + R * .35)) * .9;
  }
  return o;
}

void main(){
  vec2 px = vec2(gl_FragCoord.x, uRis.y * uDpr - gl_FragCoord.y) / uDpr;
  vec2 s = (px - uOrig) / uScala;
  vec3 pl = fondo(s), col = pl; float alfa = 1.;
  float vino = 0.;

  if (uLiq < .995) {
    // ---- la ripresa, fusa nel fondale
    if (s.x > 800. && s.x < 1600. && s.y > 0.) {
      vec2 u = uvV(s);
      vec3 r = uMix < .999 ? texture2D(uRosso, u).rgb : vec3(0.);
      vec3 b = uMix > .001 ? texture2D(uBianco, u).rgb : vec3(0.);
      float dr = smoothstep(.03, .15, diff(r, pl)), db = smoothstep(.03, .15, diff(b, pl));
      float k = uMix < .001 ? 0. : uMix > .999 ? 1. : smoothstep(0., .22, uMix * 1.25 - (1. - s.y / 1080.) + .03 * sin(s.x * .03 + uT * 3.));
      vec3 v = mix(r, grado(b, db), k);
      vino = mix(dr, db, k);
      float f = smoothstep(800., 860., s.x) * (1. - smoothstep(1540., 1600., s.x)) * uAcceso;
      if (uPerle * k > .01) { float bb = bolle(s) * vino * uPerle * k; v += vec3(1., .97, .88) * bb * .34; }
      col = mix(col, v, f);
    }
    // ---- il getto continua sopra il bordo della ripresa, fino alla bocca della bottiglia
    float hh = -s.y;
    if (uAcceso > .01 && hh >= 0. && hh < 120. && dot(s - uBocca, uAsse) < 6.) {
      vec2 q = vec2(s.x - uPend * hh - .014 * hh * hh, 3.); // piega verso il collo, come un getto vero
      if (abs(q.x - uX) < 150.) {
        vec3 r = mix(texture2D(uRosso, uvV(q)).rgb, grado(texture2D(uBianco, uvV(q)).rgb, 1.), step(.5, uMix));
        float m = smoothstep(.12, .24, diff(r, fondo(q)));
        col = mix(col, r, m * uAcceso);
      }
    }
    // ---- luce viva: le ombre respirano e seguono appena il puntatore
    float onda = vn(vec2(s.x * .0016 + uT * .05, s.y * .0011 - uT * .03));
    float faro = exp(-dot((px - uLuce) / uRis.y, (px - uLuce) / uRis.y) * 5.);
    col *= .90 + .22 * onda + .16 * faro;

    // ---- gocce sospese: piccole lenti che capovolgono il fondale
    for (int i = 0; i < 7; i++) {
      vec4 g = uGocce[i]; if (g.z < .5) continue;
      vec2 q = (px - g.xy) / g.z; if (dot(q, q) > 2.2) continue;
      float a = atan(q.y, q.x); q *= 1. + .05 * sin(a * 2. + uT * .9 + float(i)) + .03 * sin(a * 3. - uT * 1.3);
      float l = length(q), bl = g.w, al = 1. - smoothstep(1. - bl - 1.6 / g.z, 1. + bl * .6, l);
      if (al <= 0.) continue;
      float z = sqrt(max(0., 1. - min(l * l, 1.)));
      vec3 dietro = fondo(vec2(330., 470.) - q * vec2(430., 330.) * (1.4 - .4 * z));
      float lb = dot(dietro, vec3(.34));
      vec3 c = mix(uScuro, uChiaro, smoothstep(.10, .62, lb) * (.30 + .70 * z));
      c = mix(c, dietro * mix(vec3(1.), uChiaro, .5) * 1.25, uVelo);
      c += uChiaro * .75 * smoothstep(.15, .95, dot(q, normalize(vec2(-.55, .8)))) * smoothstep(1.05, .7, l);
      c *= mix(1., .22, pow(1. - z, 2.2) * (1. - uVelo * .55));
      vec2 r1 = q - vec2(.30, -.42); c += vec3(.92, .98, 1.) * .95 * smoothstep(.20 + bl * .3, .06, length(r1 * vec2(1., 1.5)));
      vec2 r2 = q - vec2(-.42, .40); c += vec3(.8, .9, 1.) * .22 * smoothstep(.30, .05, length(r2));
      col = mix(col, c, al * (1. - bl * .35));
    }
  }

  // ---- dentro il vino
  if (uLiq > .001) {
    vec2 p = (px - uRis * .5) / uRis.y * 1.7;
    float t = uT * .10 + uCala * .6;
    vec2 w = vec2(fbm(p + t), fbm(p * 1.1 - t + 4.));
    vec2 w2 = vec2(fbm(p + 2.6 * w + t * .6), fbm(p + 2.6 * w + 7.3 - t * .4));
    float n = fbm(p + 2.8 * w2);
    float filo = pow(1. - abs(n * 2. - 1.), 5.);
    float lu = smoothstep(.22, .80, n) * (.35 + .9 * smoothstep(1.3, 0., length(p - vec2(.35, -.35))));
    vec3 l = mix(uScuro * .55, uChiaro, lu * .82) + uChiaro * filo * .34 * w2.x + vec3(1.) * pow(filo, 4.) * .10;
    if (uPerle > .01) l += bolle((px - uRis * .5) * .9) * uPerle * .3;
    col = mix(col, l, uLiq);
    // il livello scende e lascia la stanza dei vini
    if (uCala > .0) {
      float am = sin(uCala * 3.1416);
      float y = mix(-.12, 1.12, uCala) * uRis.y + am * uRis.y * (.030 * sin(px.x / uRis.y * 5. + uT * 1.6) + .014 * sin(px.x / uRis.y * 13. - uT * 2.2)) + am * (px.x / uRis.x - .5) * uRis.y * .10;
      float d = px.y - y;
      alfa = smoothstep(-1.2, 1.2, d);
      col += (uChiaro * .8 + .12) * smoothstep(9., 0., abs(d - 4.)) * .7 * am;
      // il velo bagnato che resta un attimo sul vetro
      float vela = smoothstep(-110., 0., d) * step(d, 0.) * .55 * am; if (alfa < .5) { col = uScuro * .6; alfa = max(alfa, vela); }
    }
  }

  // il piede del calice si perde nel buio
  float piede = smoothstep(uRis.y * (1. - .26 * uStretto - .10 * (1. - uStretto)), uRis.y, px.y) * (1. - uLiq);
  col = mix(col, uPiatto, piede * mix(.55, 1., uStretto));
  col = mix(col, uPiatto, uStretto * smoothstep(uRis.y * .46, uRis.y * .10, px.y) * .55 * (1. - uLiq));
  col += (h21(gl_FragCoord.xy * .37 + fract(uT) * 7.) - .5) * .022;
  gl_FragColor = vec4(col * alfa, alfa);
}`;

class Ripresa {
  constructor(src) {
    const v = this.v = document.createElement('video');
    v.muted = true; v.playsInline = true; v.preload = 'auto'; v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
    this.tex = new THREE.Texture(v); Object.assign(this.tex, { generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, colorSpace: THREE.NoColorSpace });
    this.src = src; this.pronta = false; this.f = -1; this.vuole = 0; this.nuova = false;
    v.addEventListener('seeked', () => { this.tex.needsUpdate = true; this.nuova = true; });
  }
  carica(onP) {
    if (this._p) return this._p;
    this._p = (async () => {
      try {
        const r = await fetch(this.src); const tot = +r.headers.get('content-length') || 0; const pezzi = []; let n = 0; const rd = r.body.getReader();
        for (;;) { const { done, value } = await rd.read(); if (done) break; pezzi.push(value); n += value.length; if (onP && tot) onP(n / tot); }
        this.v.src = URL.createObjectURL(new Blob(pezzi, { type: 'video/mp4' }));
        await new Promise((ok, no) => { this.v.addEventListener('loadeddata', ok, { once: true }); this.v.addEventListener('error', no, { once: true }); this.v.load(); });
        this.v.width = this.v.videoWidth; this.v.height = this.v.videoHeight; // three legge da qui la misura della texture
        this.tex.needsUpdate = true; this.pronta = true; this.f = -1; return true;
      } catch (e) { return false; }
    })();
    return this._p;
  }
  // un seek alla volta, e solo se il fotogramma cambia davvero
  segui() {
    if (!this.pronta || this.v.seeking || this.f === this.vuole) return;
    this.f = this.vuole; this.v.currentTime = (this.f + 0.5) / FPS;
  }
}

export async function creaCalice(canvas, { mobile }) {
  const rend = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance' });
  rend.outputColorSpace = THREE.LinearSRGBColorSpace;
  const dpr = Math.min(devicePixelRatio || 1, mobile ? 1.25 : 1.5); rend.setPixelRatio(dpr);
  const fondo = await new THREE.TextureLoader().loadAsync(mobile ? 'media/fondale-mobile.webp' : 'media/fondale.webp');
  Object.assign(fondo, { generateMipmaps: false, minFilter: THREE.LinearFilter, colorSpace: THREE.NoColorSpace });
  const m = mobile ? '-mobile' : '';
  const rosso = new Ripresa(`media/hero${m}.mp4`), bianco = new Ripresa(`media/hero-bianco${m}.mp4`);
  const U = {
    uRis: { value: new THREE.Vector2(1, 1) }, uDpr: { value: dpr }, uScala: { value: 1 }, uOrig: { value: new THREE.Vector2() }, uT: { value: 0 },
    uMix: { value: 0 }, uPerle: { value: 0 }, uLiq: { value: 0 }, uCala: { value: 0 }, uAcceso: { value: 0 }, uX: { value: 0 }, uPend: { value: 0 },
    uStretto: { value: 0 }, uAmpio: { value: 0 }, uLuce: { value: new THREE.Vector2() }, uBocca: { value: new THREE.Vector2() }, uAsse: { value: new THREE.Vector2(1, 0) }, uFondo: { value: fondo }, uRosso: { value: rosso.tex }, uBianco: { value: bianco.tex },
    uScuro: { value: new THREE.Vector3() }, uChiaro: { value: new THREE.Vector3() }, uPiatto: { value: new THREE.Vector3(0x14 / 255, 0x1c / 255, 0x1e / 255) }, uVelo: { value: 0 },
    uGocce: { value: Array.from({ length: 7 }, () => new THREE.Vector4()) },
  };
  const scena = new THREE.Scene(), cam = new THREE.Camera();
  scena.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: U, depthTest: false, depthWrite: false, blending: THREE.NoBlending })));

  const V = { w: 1, h: 1, s0: 1, ax: .6, by: 1, stretto: false, zoom: 1, tuffo: 0, px: 0, py: 0 };
  function misura(w, h) {
    V.w = w; V.h = h; V.stretto = w / h < .85;
    if (V.stretto) { V.s0 = Math.min(.60 * w / 616, .50 * h / 1080); V.ax = .40; V.by = h * .955; }
    else { V.s0 = Math.min(.755 * h / 1080, .36 * w / 616); V.ax = w / h < 1.3 ? .56 : .595; V.by = h + 2; }
    U.uStretto.value = V.stretto ? 1 : 0; U.uRis.value.set(w, h); rend.setSize(w, h, false);
  }
  // la macchina da presa: dal piano intero al tuffo dentro il vino
  function inquadra() {
    const k = V.tuffo, z = Math.exp(k * 2.05), s = V.s0 * z, T = [1235, 640];
    const bx = V.ax * V.w + (T[0] - 1200) * V.s0, by = V.by + (T[1] - 1080) * V.s0;
    const e = Math.min(1, k * 1.25), q = e * e * (3 - 2 * e);
    const x = bx + (V.w * .5 - bx) * q + V.px * (1 + k), y = by + (V.h * .5 - by) * q + Math.min(0, V.py);
    U.uScala.value = s; U.uOrig.value.set(x - T[0] * s, y - T[1] * s);
  }
  const punto = (sx, sy) => [U.uOrig.value.x + sx * U.uScala.value, U.uOrig.value.y + sy * U.uScala.value];
  function getto(f) {
    const i = Math.max(0, Math.min(FOTOGRAMMI - 1, f | 0)); U.uX.value = FLUSSO.x[i]; U.uPend.value = FLUSSO.s[i];
    return { x: FLUSSO.x[i], w: FLUSSO.w[i], s: FLUSSO.s[i] };
  }
  return { V, U, rosso, bianco, misura, inquadra, punto, getto, disegna: () => rend.render(scena, cam) };
}
