// MANTECA — l'onda di gelato. Un piano WebGL2 disegna la foto ravvicinata del gelato dentro una sagoma organica:
// il bordo alto monta a gobbe, quello basso cola a gocce. Lo spessore (luce, riflesso, ombra portata) viene dalla
// distanza dal bordo. Senza WebGL2 lo stesso lavoro lo fanno due div con clip-path.
//
// Strato: { k, hi, lo, flow, zoom, amp } — k gusto, hi quota del bordo alto e lo quota del bordo basso
// (0 = cima dello schermo, 1 = fondo), flow scorrimento del gelato, amp altezza delle gobbe.
import { GUSTI } from './gusti.js';
const ROOT = new URL('./', import.meta.url).href;
const small = matchMedia('(max-width: 760px)').matches;

const VS = `#version 300 es
in vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }`;
const FS = `#version 300 es
precision highp float;
uniform vec2 uR; uniform float uHi, uLo, uFlow, uZoom, uAmp, uT; uniform sampler2D uTex;
out vec4 o;
float h1(float n){ return fract(sin(n * 91.345) * 47453.5453); }
float smin(float a, float b, float k){ float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
// bordo alto: piano + gobbe larghe
float alto(vec2 p){
  float w = .34, id = floor(p.x / w);
  float base = uHi + .016 * sin(p.x * 5.1 + uT * .5) + .01 * sin(p.x * 11.3 - uT * .37);
  float d = base - p.y;
  for (int i = -1; i <= 1; i++) {
    float n = id + float(i);
    float r = mix(.11, .2, h1(n + 3.1));
    vec2 c = vec2((n + .5 + (h1(n) - .5) * .5) * w, base + r - uAmp * mix(.35, 1., h1(n + 7.7)));
    d = smin(d, length(p - c) - r, .09);
  }
  return d;
}
// bordo basso: piano + gocce che si allungano
float basso(vec2 p){
  float w = .15, id = floor(p.x / w);
  float base = uLo + .014 * sin(p.x * 6.3 + 1.7);
  float d = p.y - base;
  for (int i = -1; i <= 1; i++) {
    float n = id + float(i) + 40.;
    float r = mix(.018, .05, h1(n + 1.3)), len = mix(.02, .3, pow(h1(n + 5.9), 1.6)) + .012 * sin(uT * .7 + n * 2.);
    float cx = (id + float(i) + .5 + (h1(n) - .5) * .55) * w;
    vec2 q = vec2(p.x - cx, p.y - base); q.y -= clamp(q.y, -.1, len);
    // la goccia è più piena in punta
    float rr = r * mix(.78, 1.12, smoothstep(0., len + .001, p.y - base));
    d = smin(d, length(q) - rr, .055);
  }
  return d;
}
float sd(vec2 p){ return max(uHi < -.6 ? -9. : alto(p), uLo > 2. ? -9. : basso(p)); }
void main(){
  float H = uR.y; vec2 p = vec2(gl_FragCoord.x, H - gl_FragCoord.y) / H;
  float d = sd(p), px = 1.2 / H;
  if (d > .09) discard;
  float a = smoothstep(px, -px, d);
  vec2 g = vec2(0.); float rim = 0.;
  const float RW = .042;
  if (d < px && d > -RW) {
    float e = .0025;
    g = vec2(sd(p + vec2(e, 0.)) - d, sd(p + vec2(0., e)) - d) / e;
    g /= max(length(g), .4);
    rim = 1. - clamp(-d / RW, 0., 1.);
  }
  float bend = rim * rim;
  vec2 uv = vec2((p.x - .5 * uR.x / H) / uZoom * .5656 + .5, (p.y - .5) / uZoom + .5);
  uv.y += uFlow;
  uv += .012 * vec2(sin(uv.y * 7. + uFlow * 5.), cos(uv.x * 6. + uFlow * 4.));
  uv -= g * bend * .03;
  vec3 c = texture(uTex, uv).rgb;
  // luce da sinistra in alto: il labbro prende luce sopra e si scurisce sotto
  float l = dot(g, normalize(vec2(-.45, -.9)));
  c *= 1. + bend * (l > 0. ? .42 * l : .5 * l);
  float sp = pow(max(0., 1. - abs(rim - .55) * 2.6), 3.) * smoothstep(.35, 1., l);
  c += sp * .2;
  // ombra portata del labbro su quello che sta sotto
  float sh = .34 * exp(-max(d, 0.) / .022) * (1. - a);
  o = vec4(c * a, a + sh);
}`;

const quote = (s) => [s.k, s.hi, s.lo, s.flow, s.zoom, s.amp].map((v) => (v == null ? '' : (+v).toFixed(4))).join();

export function creaOnda(canvas, { idle = true } = {}) {
  let gl = null;
  try { gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' }); } catch { /* niente WebGL */ }
  if (!gl) return ripiego(canvas);
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
  let U, tex, ultimo, attesa;
  const init = () => {
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    U = Object.fromEntries(['uR', 'uHi', 'uLo', 'uFlow', 'uZoom', 'uAmp', 'uT', 'uTex'].map((n) => [n, gl.getUniformLocation(pr, n)]));
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    tex = new Map(); attesa = new Map(); ultimo = null;
  };
  init();
  canvas.addEventListener('webglcontextlost', (e) => e.preventDefault());
  canvas.addEventListener('webglcontextrestored', init);
  let w = 0, h = 0, n = 0;
  const api = {
    webgl: true,
    misura() {
      const dpr = Math.min(devicePixelRatio || 1, small ? 1.25 : 1.5);
      const W = Math.round(canvas.clientWidth * dpr), H = Math.round(canvas.clientHeight * dpr);
      if (W && H && (W !== w || H !== h)) { w = canvas.width = W; h = canvas.height = H; gl.viewport(0, 0, w, h); ultimo = null; }
    },
    carica(k) {
      if (attesa.has(k)) return attesa.get(k);
      const p = new Promise((res) => {
        const im = new Image();
        im.onload = async () => {
          let src = im;
          try { src = await createImageBitmap(im, small ? { resizeWidth: 1280, resizeHeight: 724, resizeQuality: 'high' } : {}); } catch { /* si usa l'immagine */ }
          const t = gl.createTexture();
          gl.bindTexture(gl.TEXTURE_2D, t);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, src);
          gl.generateMipmap(gl.TEXTURE_2D);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT);
          tex.set(k, t); ultimo = null; res(true);
        };
        im.onerror = () => { attesa.delete(k); res(false); };
        im.src = `${ROOT}media/macro-${GUSTI[k].id}.webp`;
      });
      attesa.set(k, p);
      return p;
    },
    pronta: (k) => tex.has(k),
    // disegna gli strati dal basso all'alto; se nulla è cambiato ridisegna un fotogramma su tre (il bordo respira appena)
    disegna(strati, t = 0) {
      const chiave = strati.map(quote).join('|');
      const uguale = chiave === ultimo;
      if (uguale && (!idle || !strati.length || ++n % 3)) return;
      ultimo = chiave;
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(U.uR, w, h); gl.uniform1f(U.uT, idle ? t : 0);
      for (const s of strati) {
        const tx = tex.get(s.k);
        if (!tx) { api.carica(s.k); continue; }
        gl.bindTexture(gl.TEXTURE_2D, tx);
        gl.uniform1f(U.uHi, s.hi); gl.uniform1f(U.uLo, s.lo ?? 9);
        gl.uniform1f(U.uFlow, s.flow || 0); gl.uniform1f(U.uZoom, s.zoom || 1.25); gl.uniform1f(U.uAmp, s.amp ?? 0.06);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
    },
  };
  api.misura();
  return api;
}

/* Senza WebGL2: due div con la foto e un clip-path a onda. */
function ripiego(canvas) {
  document.documentElement.classList.add('no-webgl');
  const box = document.createElement('div');
  box.className = `${canvas.className} onda-css`; box.id = `${canvas.id}-css`;
  canvas.after(box);
  const div = [0, 1, 2].map(() => box.appendChild(document.createElement('div')));
  const bordo = (q, f) => Array.from({ length: 25 }, (_, i) => [i / 24, q + 0.022 * Math.sin(i * 0.9 + f) + 0.012 * Math.sin(i * 2.1)]);
  return {
    webgl: false, misura() {}, carica: () => Promise.resolve(true), pronta: () => true,
    disegna(strati) {
      box.style.zIndex = canvas.style.zIndex;
      div.forEach((d, i) => {
        const s = strati[i];
        d.style.display = s ? 'block' : 'none';
        if (!s) return;
        d.style.backgroundImage = `url(${ROOT}media/macro-${GUSTI[s.k].id}.webp)`;
        const pts = [...bordo(s.hi, 0), ...bordo(s.lo ?? 9, 2).reverse()].map(([x, y]) => `${(x * 100).toFixed(1)}% ${(y * 100).toFixed(1)}%`);
        d.style.clipPath = `polygon(${pts.join()})`;
      });
    },
  };
}
