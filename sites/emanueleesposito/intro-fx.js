// Emanuele Esposito — apertura "i solchi sono la sua faccia" (prototipo, si attiva con ?intro=2)
// Un disco stampato con la sua foto gira a piena velocità: la foto, mediata lungo l'angolo, diventa anelli
// concentrici che sembrano i solchi di un vinile. Quando il piatto frena la sfocatura angolare si accorcia
// (anelli → archi → volto nitido) e il disco si ferma dritto. Sulla prima cassa la camera arretra fino alla
// posizione dell'hero, il fondo rosso del disco implode nel centro e restano i solchi sottili dell'hero.
// WebGL piatto: un quad, uno shader. La geometria è quella di hero-fx.js (stesso centro, stesso raggio, stessa
// foto nello stesso punto), così alla fine il canvas si scambia con quello dell'hero senza salti.

const TAU = Math.PI * 2;
const W_FULL = 30;      // giro a piena velocità (rad/s): oltre la soglia in cui la sfocatura copre tutto il giro
const EXPO = 0.3;       // "tempo di posa": sfocatura angolare = velocità × posa

const VERT = `
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }`;

const FRAG = `
precision highp float;
uniform vec2 uRes;       // canvas in pixel fisici
uniform float uDpr;
uniform vec2 uS0;        // punto dello schermo (px CSS) su cui cade il fuoco della scena
uniform float uZ;        // ingrandimento
uniform vec2 uF;         // fuoco della scena, rispetto al centro del disco (px CSS dell'hero)
uniform float uR;        // raggio del disco (px CSS dell'hero)
uniform vec2 uFigO;      // angolo in alto a sinistra della foto rispetto al centro del disco
uniform vec2 uFigS;      // dimensioni della foto
uniform sampler2D uTex;  // la foto (premoltiplicata)
uniform sampler2D uProf; // media della foto lungo ogni anello: il disco a piena velocità
uniform float uN;        // campioni della sfocatura angolare
uniform float uRot;      // angolo della foto stampata sul disco
uniform float uGRot;     // angolo del segno rosso (dopo l'apertura gira da solo, come nell'hero)
uniform float uBlur;     // sfocatura angolare (rad)
uniform float uClip;     // raggio entro cui si vede la foto (in raggi del disco): 1 = stampata sul disco
uniform float uGround;   // opacità del fondo del disco
uniform float uGroundR;  // raggio del fondo (in raggi del disco): a 0 il fondo è imploso
uniform vec3 uCol;       // colore del vinile
uniform float uSheen;    // riflesso della luce sui solchi
uniform float uLight;    // angolo della luce
uniform float uTime;
uniform float uProg;     // avanzamento del caricamento (arco rosso attorno al disco)
uniform float uUi;       // opacità dell'arco
uniform float uWave;     // raggio dell'onda del basso (unità dei solchi)
uniform float uWaveAmp;
uniform float uAlpha;

vec4 photo(vec2 q) {
  vec2 uv = (q - uFigO) / uFigS;
  float inside = step(0.0, uv.x) * step(uv.x, 1.0) * step(0.0, uv.y) * step(uv.y, 1.0);
  return texture2D(uTex, uv) * inside;
}

void main() {
  vec2 fc = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uDpr;
  vec2 sc = (fc - uS0) / uZ + uF;
  float r = length(sc);
  float th = atan(sc.y, sc.x);
  float px = 1.0 / (uZ * uDpr);                 // un pixel fisico in unità di scena
  float S = uR / 300.0;                          // unità dei solchi, come in hero-fx
  // un disco vero non è mai perfettamente piano: gli anelli ondeggiano appena mentre gira
  float wob = (uBlur / 6.2832) * 1.6 * sin(th * 2.0 - uTime * 5.0);
  float rr = r + wob;
  float inDisc = clamp((uR - r) / px + 0.5, 0.0, 1.0);

  // ---- foto stampata sul disco: nitida da ferma, anelli quando gira ----
  vec4 ph = vec4(0.0);
  float clipR = uClip * uR;
  if (r < clipR + px) {
    if (uBlur < 0.004) {
      float c = cos(-uRot), s = sin(-uRot);
      ph = photo(vec2(sc.x * c - sc.y * s, sc.x * s + sc.y * c));
    } else if (uBlur > 6.25) {
      // piena velocità: basta la media lungo l'anello, già calcolata (un solo campione)
      ph = texture2D(uProf, vec2(clamp(rr / uR, 0.0, 1.0), 0.5));
    } else {
      float jit = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
      // tanti campioni quanti ne servono all'arco da coprire: pochi vicino al centro e quando il disco è quasi fermo
      float n = clamp(ceil(uBlur * rr * uZ * uDpr / 2.5), 6.0, uN);
      vec4 acc = vec4(0.0);
      for (int i = 0; i < 48; i++) {
        if (float(i) >= n) break;
        float a = th - uRot + ((float(i) + jit) / n - 0.5) * uBlur;
        acc += photo(rr * vec2(cos(a), sin(a)));
      }
      acc /= n;
      vec4 prof = texture2D(uProf, vec2(clamp(rr / uR, 0.0, 1.0), 0.5));
      ph = mix(acc, prof, smoothstep(4.4, 6.2, uBlur));
    }
    ph *= clamp((clipR - r) / px + 0.5, 0.0, 1.0);
  }

  // ---- fondo del disco: vinile colorato con microsolchi e bordo smussato ----
  float gIn = inDisc * clamp((uGroundR * uR - r) / px + 0.5, 0.0, 1.0) * uGround;
  float micro = 0.5 + 0.5 * sin(rr * uZ * 1.85);
  vec3 gc = uCol * (0.84 + 0.16 * (1.0 - r / uR));
  gc *= 0.94 + 0.06 * micro;
  gc *= 1.0 - 0.3 * smoothstep(0.965, 1.0, r / uR);
  vec4 col = ph + vec4(gc, 1.0) * gIn * (1.0 - ph.a);

  // riflesso: due spicchi di luce opposti, come su un disco sotto una lampada
  float c1 = abs(cos(th - uLight));
  float sheen = pow(c1, 26.0) + 0.2 * pow(c1, 5.0);
  float band = smoothstep(0.06, 0.12, r / uR);
  col.rgb += vec3(1.0, 0.96, 0.92) * sheen * (0.55 + 0.45 * micro) * band * uSheen * 0.3 * gIn;

  // ---- solchi dell'hero: gli stessi sei anelli, sempre visibili ----
  float g = 0.0;
  for (int i = 0; i < 6; i++) g += 1.0 - smoothstep(0.5 * px, 1.5 * px, abs(r - (296.0 - float(i) * 26.0) * S));
  float wave = uWaveAmp * exp(-pow((r / S - uWave) / 10.0, 2.0));
  float ga = clamp(g * 0.2 * (1.0 + wave * 3.0) + wave * 0.16 * inDisc, 0.0, 1.0);
  vec3 paper = vec3(0.906, 0.894, 0.878);
  // i solchi stanno sotto la foto, come nell'hero
  col = col + vec4(paper * ga, ga) * (1.0 - ph.a);

  // segno rosso sul bordo: a piena velocità si stende su tutto il giro e sparisce, da fermo è una tacca
  float da = atan(sin(th - (-1.5708 + uGRot)), cos(th - (-1.5708 + uGRot)));
  float hw0 = px / max(r, 1.0);
  float hw = max(hw0, uBlur * 0.5);
  float mark = (1.0 - smoothstep(hw, hw + hw0, abs(da))) * step(258.0 * S, r) * step(r, 300.0 * S) * sqrt(hw0 / hw);
  vec3 red = vec3(0.902, 0.169, 0.125);
  col = mix(col, vec4(mix(red, paper, uGround * uGroundR), 1.0), clamp(mark, 0.0, 1.0));

  // ---- arco del caricamento attorno al disco ----
  float ring = 1.0 - smoothstep(1.0, 1.0 + px, abs(r - (uR + 9.0 / uZ)) * uZ);
  float turn = fract((th + 1.5708) / 6.2832);
  float arc = ring * uUi * (turn < uProg ? 1.0 : 0.16);
  col = mix(col, vec4(mix(paper, red, turn < uProg ? 1.0 : 0.0), 1.0), clamp(arc, 0.0, 1.0));

  gl_FragColor = col * uAlpha;
}`;

export function introFx({ host, img, figure, gsap, isMobile }) {
  const canvas = document.createElement('canvas');
  canvas.className = 'intro__gl';
  canvas.setAttribute('aria-hidden', 'true');
  const gl = canvas.getContext('webgl', { premultipliedAlpha: true, antialias: false, alpha: true });
  if (!gl) return null;

  const sh = (type, src) => { const o = gl.createShader(type); gl.shaderSource(o, src); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
  let prog;
  try {
    prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
  } catch (err) { console.warn('intro-fx:', err); return null; }
  gl.useProgram(prog);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const aPos = gl.getAttribLocation(prog, 'aPos');
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
  const U = {};
  ['uRes', 'uDpr', 'uS0', 'uZ', 'uF', 'uR', 'uFigO', 'uFigS', 'uTex', 'uProf', 'uN', 'uRot', 'uGRot', 'uBlur', 'uClip', 'uGround', 'uGroundR', 'uCol',
    'uSheen', 'uLight', 'uTime', 'uProg', 'uUi', 'uWave', 'uWaveAmp', 'uAlpha'].forEach((k) => { U[k] = gl.getUniformLocation(prog, k); });

  // ---- texture: la foto e il suo "profilo ad anelli" ----
  const mkTex = (unit) => {
    const t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    return t;
  };
  mkTex(0);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
  gl.uniform1i(U.uTex, 0);

  // proporzioni fisse della scena (le stesse di hero-fx): foto larga 1, centro del disco a 0,559 dall'alto, raggio 0,64
  const AR = (img.naturalHeight || 1600) / (img.naturalWidth || 1179);
  const CY = 0.559, RAD = 0.64;
  // media lungo ogni anello, calcolata una volta: è l'immagine esatta del disco che gira a piena velocità
  (function profile() {
    const N = 256, P = 300;                       // 256 anelli, disco di 300 px di raggio nel canvas di lavoro
    const c = document.createElement('canvas');
    c.width = c.height = P * 2;
    const o = c.getContext('2d', { willReadFrequently: true });
    const k = P / RAD;                            // px per larghezza della foto
    o.drawImage(img, P - 0.5 * k, P - CY * k, k, AR * k);
    const d = o.getImageData(0, 0, P * 2, P * 2).data;
    const sum = new Float32Array(N * 4), cnt = new Float32Array(N);
    for (let y = 0; y < P * 2; y++) {
      for (let x = 0; x < P * 2; x++) {
        const rad = Math.hypot(x + 0.5 - P, y + 0.5 - P) / P;
        if (rad >= 1) continue;
        const b = Math.min(N - 1, Math.floor(rad * N)), i = (y * P * 2 + x) * 4, a = d[i + 3] / 255;
        sum[b * 4] += d[i] * a; sum[b * 4 + 1] += d[i + 1] * a; sum[b * 4 + 2] += d[i + 2] * a; sum[b * 4 + 3] += d[i + 3];
        cnt[b]++;
      }
    }
    const out = new Uint8Array(N * 4);
    for (let b = 0; b < N; b++) for (let j = 0; j < 4; j++) out[b * 4 + j] = Math.round(sum[b * 4 + j] / Math.max(1, cnt[b]));
    mkTex(1);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); // i valori sono già premoltiplicati
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, N, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, out);
    gl.uniform1i(U.uProf, 1);
  })();

  host.insertBefore(canvas, host.firstChild); // sotto il contatore e i pulsanti del loader

  // ---- misure ----
  let dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  const geo = { W: 0, H: 0, fw: 0, cx: 0, cy: 0, R: 0 };
  // stato animabile (lo muove la timeline di main.js)
  const v = { rot: 0, grot: 0, blur: TAU, z: 1, fx: 0, fy: 0, sx: 0, sy: 0, clip: 1, ground: 1, groundR: 1, sheen: 1, ui: 1, p: 0, wave: 0, waveAmp: 0, alpha: 1 };
  let mode = 'spin', omega = W_FULL, held = false, last = null, alive = true, brakeTw = null, brakeD = 0;

  // le tre inquadrature: disco intero al centro (caricamento), volto a tutto schermo (fermo), hero
  function view(name) {
    const { W, H, fw, cx, cy, R } = geo;
    if (name === 'hero') return { z: 1, fx: 0, fy: 0, sx: cx, sy: cy };
    if (name === 'face') {
      // il volto sta circa 0,34 larghezze sopra il centro del disco ed è alto 0,4 larghezze
      const z = Math.min(2.1, (0.62 * H) / (0.4 * fw), (0.9 * W) / (0.36 * fw));
      return { z, fx: 0, fy: -0.325 * fw, sx: W / 2, sy: H * 0.47 };
    }
    // telefono: il disco sta più in basso e un po' più piccolo, tra i pulsanti d'ingresso (in alto) e il contatore
    if (isMobile()) return { z: Math.min(1, Math.min(0.44 * W, 0.28 * H) / R), fx: 0, fy: 0, sx: W / 2, sy: H * 0.62 };
    return { z: Math.min(1, (0.44 * Math.min(W, H)) / R), fx: 0, fy: 0, sx: W / 2, sy: H / 2 };
  }
  function layout() {
    const r = figure.getBoundingClientRect();
    geo.W = window.innerWidth; geo.H = window.innerHeight;
    geo.fw = r.width; geo.cx = r.left + r.width / 2; geo.cy = r.top + CY * r.width; geo.R = RAD * r.width;
    canvas.width = Math.round(geo.W * dpr); canvas.height = Math.round(geo.H * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(U.uRes, canvas.width, canvas.height);
    gl.uniform1f(U.uDpr, dpr);
    gl.uniform1f(U.uR, geo.R);
    gl.uniform2f(U.uFigO, -0.5 * geo.fw, -CY * geo.fw);
    gl.uniform2f(U.uFigS, geo.fw, AR * geo.fw);
    gl.uniform1f(U.uN, isMobile() ? 28 : 44);
    if (mode === 'spin') Object.assign(v, view('load'));
  }
  layout();
  const onResize = () => { if (alive && mode === 'spin') layout(); };
  window.addEventListener('resize', onResize);

  // ---- la mano sul disco durante il caricamento: frena, e sotto gli anelli si intravede il volto ----
  const angleAt = (e) => Math.atan2(e.clientY - v.sy, e.clientX - v.sx);
  const down = (e) => {
    if (mode !== 'spin' || e.button > 0 || e.target.closest('button, a')) return;
    if (Math.hypot(e.clientX - v.sx, e.clientY - v.sy) > geo.R * v.z) return;
    held = true; last = { a: angleAt(e), t: performance.now() };
    host.classList.add('is-holding');
  };
  const move = (e) => {
    if (!held || !last) return;
    const now = performance.now(), dt = Math.max(8, now - last.t) / 1000, a = angleAt(e);
    const d = Math.atan2(Math.sin(a - last.a), Math.cos(a - last.a));
    v.rot += d; omega = d / dt;
    last = { a, t: now };
  };
  const up = () => { held = false; last = null; host.classList.remove('is-holding'); };
  host.addEventListener('pointerdown', down);
  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', up);
  window.addEventListener('pointercancel', up);

  // ---- rendering ----
  let lastT = performance.now(), slow = 0.016, seen = 0, drops = 0;
  function frame() {
    if (!alive) return;
    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - lastT) / 1000));
    lastT = now;
    if (mode === 'spin') {
      if (held) omega *= Math.pow(0.0006, dt); // la mano ferma = disco fermo; se si muove, l'angolo lo porta lei
      else { omega += (W_FULL - omega) * Math.min(1, dt * 2.6); v.rot += omega * dt; }
      v.blur = Math.min(TAU, Math.abs(omega) * EXPO);
    } else if (mode === 'brake') {
      // la frenata è un tween dell'angolo (power4.out): la velocità si ricava dal suo avanzamento, senza tremolii
      const q = 1 - brakeTw.progress();
      v.blur = Math.min(TAU, (4 * brakeD * q * q * q / brakeTw.duration()) * EXPO);
    }
    // qualità adattiva: se i primi fotogrammi sono lenti il canvas scende di risoluzione (al massimo due volte)
    if (mode === 'spin' && drops < 2) {
      slow = slow * 0.9 + dt * 0.1;
      if (++seen > 24 && slow > 0.03) { dpr = Math.max(0.6, dpr * 0.7); drops++; seen = 0; slow = 0.016; layout(); }
    }
    const time = now / 1000;
    gl.uniform2f(U.uS0, v.sx, v.sy);
    gl.uniform1f(U.uZ, v.z);
    gl.uniform2f(U.uF, v.fx, v.fy);
    gl.uniform1f(U.uRot, v.rot % TAU);
    gl.uniform1f(U.uGRot, (v.rot + v.grot) % TAU);
    gl.uniform1f(U.uBlur, v.blur < 0.006 ? 0 : v.blur);
    gl.uniform1f(U.uClip, v.clip);
    gl.uniform1f(U.uGround, v.ground);
    gl.uniform1f(U.uGroundR, v.groundR);
    gl.uniform3f(U.uCol, 0.902, 0.169, 0.125);
    gl.uniform1f(U.uSheen, v.sheen);
    gl.uniform1f(U.uLight, -0.75 + Math.sin(time * 0.7) * 0.22);
    gl.uniform1f(U.uTime, time);
    gl.uniform1f(U.uProg, v.p);
    gl.uniform1f(U.uUi, v.ui);
    gl.uniform1f(U.uWave, v.wave);
    gl.uniform1f(U.uWaveAmp, v.waveAmp);
    gl.uniform1f(U.uAlpha, v.alpha);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  gsap.ticker.add(frame);
  frame();

  return {
    v, view, canvas,
    // il piatto frena e si ferma dritto: almeno un giro e mezzo, poi l'angolo arriva a un multiplo del giro
    brake(dur) {
      held = false; host.classList.remove('is-holding');
      mode = 'brake';
      const target = Math.ceil((v.rot + 1.5 * TAU) / TAU) * TAU;
      brakeD = target - v.rot;
      brakeTw = gsap.to(v, { rot: target, duration: dur, ease: 'power4.out' });
      return brakeTw;
    },
    // dal loader alla pagina: stesso rettangolo a tutto schermo, ma dentro l'hero, alla quota della foto
    moveTo(parent) { parent.appendChild(canvas); canvas.classList.add('is-hero'); },
    stop() {
      alive = false;
      gsap.ticker.remove(frame);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      canvas.remove();
      const ext = gl.getExtension('WEBGL_lose_context');
      if (ext) ext.loseContext();
    },
  };
}
