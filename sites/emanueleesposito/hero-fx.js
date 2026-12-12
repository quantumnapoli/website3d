// Emanuele Esposito — effetti dell'hero (WebGL piatto: un solo quad, un solo shader, nessun oggetto 3D)
// 1. il disco si scratcha: trascinando l'hero (mouse o dito) la mano va sul vinile, i solchi seguono la mano,
//    la foto si spezza in strisce sfasate con i canali separati, il nome si deforma; al rilascio il disco riparte;
// 2. la luce sui solchi: microsolchi che si vedono solo dove li colpisce la luce (il puntatore), con il riflesso iridescente;
// 3. il basso si vede: a ogni cassa un'onda parte dal centro del disco e accende i solchi; sulle battute forti
//    deforma anche la foto e fa sobbalzare le lettere del nome.
// Il canvas sta nella figura dell'hero, al posto dei cerchi SVG (che restano come ripiego senza WebGL).

const VERT = `
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }`;

const FRAG = `
precision highp float;
uniform vec2 uRes;      // canvas in pixel
uniform vec4 uFig;      // rettangolo della foto nel canvas (x, y, l, a), origine in alto a sinistra
uniform vec2 uC;        // centro del disco
uniform float uS;       // pixel per unità dei solchi (il disco misura 300 unità di raggio, come l'SVG)
uniform float uDpr;
uniform sampler2D uTex;
uniform float uRot;     // angolo del disco
uniform float uLight;   // angolo della luce
uniform float uLightAmt;
uniform float uVel;     // velocità della mano, con segno
uniform float uTime;
uniform float uWave;    // raggio dell'onda (unità dei solchi)
uniform float uWaveAmp;
uniform float uRing;    // quanto l'onda deforma la foto (battute forti)
uniform float uAlpha;
uniform float uOut;      // uscita: 0 = foto, 1 = Emanuele sciolto nei punti del loader e volato via
uniform float uZoom;     // quanto è ingrandita la figura dallo scroll: i punti restano della misura del loader sullo schermo

float hash(float n) { return fract(sin(n) * 43758.5453); }
float ring(float d, float w) { return 1.0 - smoothstep(w * 0.5, w * 0.5 + uDpr, abs(d)); }

vec4 photo(vec2 uv) {
  vec4 c = texture2D(uTex, uv);
  float inside = step(0.0, uv.x) * step(uv.x, 1.0) * step(0.0, uv.y) * step(uv.y, 1.0);
  return c * inside;
}

void main() {
  vec2 fc = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  vec2 p = fc - uC;
  float rp = length(p);
  float r = rp / uS;
  float th = atan(p.y, p.x);

  // ---- solchi ----
  float g = 0.0;
  for (int i = 0; i < 6; i++) g += ring(rp - (296.0 - float(i) * 26.0) * uS, uDpr) * 0.2;
  // onda del basso: accende gli anelli e i microsolchi che attraversa
  float wave = uWaveAmp * exp(-pow((r - uWave) / 10.0, 2.0));
  g *= 1.0 + wave * 3.0;
  // microsolchi: visibili solo nel riflesso della luce, con una trama che gira con il disco
  float band = smoothstep(150.0, 160.0, r) * (1.0 - smoothstep(296.0, 300.0, r));
  float micro = 0.5 + 0.5 * sin(rp / uDpr * 1.85);
  float a = th - uRot;
  float tex = 0.72 + 0.28 * sin(a * 9.0 + r * 0.08) * sin(a * 4.0 - r * 0.035);
  float c1 = abs(cos(th - uLight));
  float sheen = pow(c1, 30.0) + 0.22 * pow(c1, 5.0);
  float m = micro * band * tex * (sheen * uLightAmt * 0.6 + wave * 0.2);
  vec3 iri = 0.55 + 0.45 * cos(6.2832 * (r / 140.0 + th * 0.05 + vec3(0.0, 0.33, 0.67)));
  vec3 paper = vec3(0.906, 0.894, 0.878);
  vec3 gcol = paper * g + mix(paper, iri, 0.7) * m;
  float ga = clamp(g + m, 0.0, 1.0);
  // segno rosso sul bordo: gira con il disco e rende visibile lo scratch
  float da = atan(sin(th - (-1.5708 + uRot)), cos(th - (-1.5708 + uRot)));
  float mark = (1.0 - smoothstep(uDpr, uDpr * 2.0, abs(da) * rp)) * step(258.0, r) * step(r, 300.0) * step(abs(da), 0.5);
  gcol = mix(gcol, vec3(0.902, 0.169, 0.125), mark);
  ga = max(ga, mark);
  vec4 grooves = vec4(gcol * (ga > 0.0 ? 1.0 : 0.0), ga);

  // ---- foto ----
  vec2 uv = (fc - uFig.xy) / uFig.zw;
  // scratch: strisce orizzontali sfasate come un video tirato avanti e indietro
  float strip = floor(uv.y * 72.0);
  float n = hash(strip * 1.37 + floor(uTime * 16.0) * 7.13) - 0.5;
  uv.x -= uVel * (0.012 + 0.05 * n);
  // onda: la foto si deforma come aria spinta dal basso
  float ref = uWaveAmp * uRing * exp(-pow((rp - uWave * uS) / (22.0 * uDpr), 2.0));
  uv -= (p / max(rp, 1.0)) * ref * 9.0 * uDpr / uFig.zw;
  float s = abs(uVel) * 0.011 + ref * 0.005;
  vec4 cr = photo(uv + vec2(s, 0.0));
  vec4 cg = photo(uv);
  vec4 cb = photo(uv - vec2(s, 0.0));
  vec4 ph = vec4(cr.r, cg.g, cb.b, max(cg.a, max(cr.a, cb.a)));

  // ---- uscita: la foto diventa i punti quadrati del loader (bianchi, qualcuno rosso), resta un attimo il ritratto
  // a punti, poi i punti salgono colonna per colonna e si spengono uno alla volta, prima quelli in basso ----
  if (uOut > 0.0) {
    float cell = mix(2.0, 9.0, smoothstep(0.0, 0.22, uOut)) * uDpr / uZoom;
    float col = floor(fc.x / cell);
    float go = smoothstep(0.42, 1.0, uOut);
    float rise = go * go * (0.35 + 0.65 * hash(col * 3.17 + 1.3)) * uRes.y * 0.45;
    vec2 q = vec2(fc.x, fc.y + rise);
    vec2 id = floor(q / cell);
    vec2 ctr = (id + 0.5) * cell;
    vec4 c = photo((ctr - uFig.xy) / uFig.zw);
    float lum = c.a > 0.001 ? dot(c.rgb / c.a, vec3(0.299, 0.587, 0.114)) : 0.0;
    float h = hash(id.x * 12.9898 + id.y * 78.233);
    float life = 0.5 + 0.42 * h + 0.18 * (ctr.y / uRes.y - 0.5);
    float alive = 1.0 - smoothstep(life - 0.08, life, uOut);
    float size = cell * (0.28 + 0.5 * sqrt(max(lum, 0.12))) * alive * step(0.35, c.a);
    vec2 dd = abs(q - ctr);
    float dot = (1.0 - smoothstep(size * 0.5 - uDpr * 0.6, size * 0.5 + uDpr * 0.6, max(dd.x, dd.y)));
    vec3 dc = hash(id.x * 3.1 + id.y * 7.7 + 5.0) > 0.93 ? vec3(0.902, 0.169, 0.125) : vec3(0.906, 0.894, 0.878);
    vec4 dots = vec4(dc * dot, dot);
    ph = mix(ph, dots, smoothstep(0.02, 0.2, uOut));
    grooves *= 1.0 - smoothstep(0.0, 0.3, uOut);
  }

  // foto sopra ai solchi (colori premoltiplicati)
  gl_FragColor = (ph + grooves * (1.0 - ph.a)) * uAlpha;
}`;

export function heroFx({ figure, img, pin, rows, chars, snd, isMobile, getKick, getPulse, getActive, onScratch, getOut = () => 0 }) {
  const canvas = document.createElement('canvas');
  canvas.className = 'hero__gl';
  canvas.id = 'gl'; // convenzione della repo: scripts/test-sites.mjs verifica il WebGL su #gl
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
  } catch (err) { console.warn('hero-fx:', err); return null; }
  gl.useProgram(prog);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const aPos = gl.getAttribLocation(prog, 'aPos');
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
  const U = {};
  ['uRes', 'uFig', 'uC', 'uS', 'uDpr', 'uTex', 'uRot', 'uLight', 'uLightAmt', 'uVel', 'uTime', 'uWave', 'uWaveAmp', 'uRing', 'uAlpha', 'uOut', 'uZoom'].forEach((k) => { U[k] = gl.getUniformLocation(prog, k); });

  // la foto vera, premoltiplicata, come texture
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
  gl.uniform1i(U.uTex, 0);

  figure.appendChild(canvas);
  figure.classList.add('is-gl');
  pin.classList.add('is-scratch');

  // ---- misure: il canvas copre il disco intero e la foto ----
  // risoluzione del canvas: di base al massimo 1,5; quando Emanuele si ingrandisce con lo scroll sale a gradini
  // (fino a quella della foto sorgente), così la foto resta nitida anche a tutto schermo
  const dprBase = Math.min(window.devicePixelRatio || 1, 1.5);
  let dpr = dprBase, zoom = 1;
  const geo = { fw: 0, fh: 0, cx: 0, cy: 0, S: 0, left: 0, top: 0 };
  function layout() {
    // misure senza trasformazioni (la figura cresce con lo scroll: si scala tutto insieme, canvas compreso)
    const fw = figure.offsetWidth, fh = figure.offsetHeight;
    const S = 0.64 * fw / 300;              // come l'SVG: 300 unità di raggio = 64% della larghezza della foto
    const R = 300 * S * 1.06;
    const cx = fw / 2, cy = 0.559 * fw;      // centro dei solchi: dietro la testa
    const left = Math.min(0, cx - R), top = Math.min(0, cy - R);
    const w = Math.max(fw, cx + R) - left, h = Math.max(fh, cy + R) - top;
    Object.assign(geo, { fw, fh, cx, cy, S, left, top });
    canvas.style.left = left + 'px'; canvas.style.top = top + 'px';
    canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(U.uRes, canvas.width, canvas.height);
    gl.uniform4f(U.uFig, -left * dpr, -top * dpr, fw * dpr, fh * dpr);
    gl.uniform2f(U.uC, (cx - left) * dpr, (cy - top) * dpr);
    gl.uniform1f(U.uS, S * dpr);
    gl.uniform1f(U.uDpr, dpr);
  }
  layout();
  new ResizeObserver(layout).observe(figure);
  function setZoom(z) {
    zoom = Math.max(1, z);
    const max = Math.max(dprBase, Math.min(2.5, (img.naturalWidth || 1179) / Math.max(1, figure.offsetWidth)));
    const want = Math.min(max, Math.round((dprBase * zoom) / 0.25) * 0.25);
    if (Math.abs(want - dpr) < 0.01) return;
    dpr = want;
    layout();
    // il canvas ridimensionato è vuoto: si ridisegna subito con gli ultimi valori
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  // centro del disco sullo schermo (per l'onda sulle lettere e la luce)
  const center = () => {
    const r = canvas.getBoundingClientRect();
    const k = r.width / (canvas.width / dpr);   // la figura può essere scalata dallo scroll
    return { x: r.left + (geo.cx - geo.left) * k, y: r.top + (geo.cy - geo.top) * k, k };
  };

  // ---- stato ----
  const W0 = 0.9;            // giro a riposo (rad/s): lento, si legge come un piatto che gira
  let rot = 0, omega = W0, held = false, handV = 0, uVel = 0, last = null, demo = null;
  let light = -0.6, lightAmt = 0.35, lightTarget = -0.6;
  let pointerIn = 0;
  // onde
  let waveT = 9, waveRing = 0, waveBig = false, kickHigh = false, kicks = 0, charPos = [];
  const setY = chars.map((c) => window.gsap.quickSetter(c, 'y', 'px'));
  const skew = rows.map((r) => window.gsap.quickTo(r, 'skewX', { duration: 0.35, ease: 'power3' }));

  // ---- scratch con mouse o dito (in verticale si scorre la pagina come sempre) ----
  pin.addEventListener('pointerdown', (e) => {
    if (e.button > 0 || e.target.closest('a, button') || !getActive()) return;
    held = true; last = { x: e.clientX, t: performance.now() };
    pin.classList.add('is-holding');
    snd.hold(true);
    if (demo) { demo.kill(); demo = null; }
    onScratch && onScratch();
    try { pin.setPointerCapture(e.pointerId); } catch (_) { /* niente */ }
  });
  pin.addEventListener('pointermove', (e) => {
    const c = center();
    lightTarget = Math.atan2(e.clientY - c.y, e.clientX - c.x);
    pointerIn = 1;
    if (!held || !last) return;
    const now = performance.now(), dt = Math.max(8, now - last.t) / 1000;
    const dx = e.clientX - last.x;
    // la mano sopra il centro spinge il disco nel verso del gesto
    const R = 300 * geo.S * c.k;
    const dTheta = dx / (R * 0.8);
    rot += dTheta;
    omega = dTheta / dt;
    handV = Math.max(-1.6, Math.min(1.6, dx / dt / 1800));
    last = { x: e.clientX, t: now };
  });
  const release = () => {
    if (!held) return;
    held = false; last = null;
    pin.classList.remove('is-holding');
    snd.hold(false);
  };
  pin.addEventListener('pointerup', release);
  pin.addEventListener('pointercancel', release);
  pin.addEventListener('pointerleave', () => { pointerIn = 0; });

  // ---- scratch dimostrativo all'apertura: avanti, indietro, avanti, poi il disco riparte ----
  function demoScratch() {
    if (held) return;
    const st = { v: 0 };
    snd.hold(true);
    held = true;
    demo = window.gsap.timeline({ onComplete: () => { held = false; demo = null; snd.hold(false); } })
      .to(st, { v: 1.25, duration: 0.16, ease: 'power2.out' })
      .to(st, { v: -1.4, duration: 0.24, ease: 'sine.inOut' })
      .to(st, { v: 1.1, duration: 0.22, ease: 'sine.inOut' })
      .to(st, { v: -0.9, duration: 0.2, ease: 'sine.inOut' })
      .to(st, { v: 0, duration: 0.16, ease: 'power2.in' });
    demo.eventCallback('onUpdate', () => { handV = st.v; omega = st.v * 9; });
  }

  // ---- giro, onde, rendering ----
  let lastT = performance.now();
  function frame() {
    const now = performance.now();
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;
    if (!getActive()) return;
    const time = now / 1000;

    // disco: a riposo gira piano, lo scroll lo spinge; con la mano segue la mano
    if (held && !demo) {
      handV *= Math.pow(0.0006, dt);   // la mano ferma = disco fermo
      omega *= Math.pow(0.0006, dt);
      if (performance.now() - (last ? last.t : 0) > 60) handV *= 0.5;
    } else if (!held) {
      omega += (W0 + getPulse() * 7 - omega) * Math.min(1, dt * 3.2);
      handV *= Math.pow(0.02, dt);
    }
    if (!held || demo) rot += omega * dt;
    uVel += (handV - uVel) * Math.min(1, dt * 18);
    snd.scrub(held ? handV : 0);

    // luce: segue il puntatore; senza puntatore gira piano da sola
    if (!pointerIn) lightTarget = -0.6 + Math.sin(time * 0.35) * 1.1;
    let d = lightTarget - light;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    light += d * Math.min(1, dt * 4);
    lightAmt += ((pointerIn ? 1 : 0.55) + Math.abs(uVel) * 0.5 - lightAmt) * Math.min(1, dt * 3);

    // basso: un'onda a ogni cassa, più forte sulla prima di ogni battuta
    const kick = getKick();
    if (kick > 0.82 && !kickHigh) {
      kickHigh = true;
      waveBig = kicks % 4 === 0;
      kicks++;
      waveT = 0;
      waveRing = waveBig ? 1 : 0.18;
      if (waveBig) {
        const c = center();
        charPos = chars.map((ch) => { const r = ch.getBoundingClientRect(); return Math.hypot(r.left + r.width / 2 - c.x, r.top + r.height / 2 - c.y); });
        charPos.k = c.k;
      }
    } else if (kick < 0.4) kickHigh = false;
    waveT += dt;
    const wave = 120 + waveT * 620;            // raggio in unità dei solchi
    const amp = Math.max(0, 1 - waveT / 0.85) * (waveBig ? 1 : 0.55);
    if (waveBig && charPos.length) {
      const pxR = wave * geo.S * charPos.k, A = isMobile() ? 9 : 16;
      for (let i = 0; i < chars.length; i++) setY[i](-A * amp * Math.exp(-(((charPos[i] - pxR) / 90) ** 2)));
      if (amp <= 0) { chars.forEach((_, i) => setY[i](0)); charPos = []; }
    }

    // il nome si piega e si allarga con la mano
    skew.forEach((f, i) => f(-uVel * (i ? -9 : 9)));

    gl.uniform1f(U.uRot, rot);
    gl.uniform1f(U.uLight, light);
    gl.uniform1f(U.uLightAmt, lightAmt);
    gl.uniform1f(U.uVel, uVel);
    gl.uniform1f(U.uTime, time);
    gl.uniform1f(U.uWave, wave);
    gl.uniform1f(U.uWaveAmp, amp);
    gl.uniform1f(U.uRing, waveRing);
    gl.uniform1f(U.uAlpha, 1);
    gl.uniform1f(U.uOut, getOut());
    gl.uniform1f(U.uZoom, zoom);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  window.gsap.ticker.add(frame);
  frame();

  return {
    demo: demoScratch,
    scratch: () => Math.min(1, Math.abs(uVel)),
    setZoom,
  };
}
