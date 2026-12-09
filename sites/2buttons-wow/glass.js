// 2Buttons — le categorie come "vetro liquido" (richiesta del committente: "qualcosa di completamente fuori di testa,
// non card stupide").
// Un unico shader a tutto schermo: dietro, il nome della categoria in caratteri giganti (disegnato su un canvas 2D e
// usato come texture); davanti, un oggetto di vetro in raymarching che rifrange quel testo (piegato e scomposto nei
// colori) e riflette il blu e il rosso dei due bottoni. Per ogni categoria il vetro prende una forma: una bottiglia
// (Product), un anello con una gemma (Brand), un arco da museo (Cultural), un cubo di pixel che pulsano (Digital).
// Passando da una all'altra la forma si scioglie nella successiva con uno schizzo liquido e il testo si dissolve a
// rumore. Il puntatore fa ruotare il vetro, la pressione lo gonfia e lo fa ribollire, lo scroll veloce lo fa ondeggiare.
// Su schermo verticale i nomi corrono in verticale per tutta l'altezza.
import * as THREE from 'three';

const VERT = /* glsl */`
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;

const FRAG = /* glsl */`
precision highp float;
varying vec2 vUv;
uniform vec2 uRes, uMouse;
uniform float uTime, uMorph, uSplash, uPress, uVel, uMix, uGrow, uScale, uSpin, uOffY, uTextOut;
uniform vec2 uRot, uPos;
uniform sampler2D uTA, uTB;
uniform vec3 uC1, uC2;
#define STEPS __STEPS__

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float smin(float a, float b, float k) { float h = clamp(.5 + .5 * (b - a) / k, 0., 1.); return mix(b, a, h) - k * h * (1. - h); }
mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
float sdRoundBox(vec3 p, vec3 b, float r) { vec3 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, max(q.y, q.z)), 0.) - r; }
float sdRoundCyl(vec3 p, float ra, float h, float rb) {
  vec2 d = vec2(length(p.xz) - ra + rb, abs(p.y) - h + rb);
  return min(max(d.x, d.y), 0.) + length(max(d, 0.)) - rb;
}
float sdBox2(vec2 p, vec2 b) { vec2 d = abs(p) - b; return length(max(d, 0.)) + min(max(d.x, d.y), 0.); }

// le quattro forme
float fProduct(vec3 p) {
  float body = sdRoundCyl(p - vec3(0., -.16, 0.), .42, .52, .14);
  float neck = sdRoundCyl(p - vec3(0., .58, 0.), .15, .24, .06);
  return smin(body, neck, .24);
}
float fBrand(vec3 p) {
  vec3 q = p.xzy;
  float a = atan(q.z, q.x);
  float ring = length(vec2(length(q.xz) - .6, q.y)) - (.15 + .035 * sin(a * 6. + uTime * 1.5));
  vec3 g = p; g.xz *= rot(uTime * .9);
  float gem = (abs(g.x) + abs(g.y) * .8 + abs(g.z) - .3) * .57;
  return min(ring, gem);
}
float fCultural(vec3 p) {
  float b = sdRoundBox(p, vec3(.6, .74, .2), .05);
  vec2 q = p.xy - vec2(0., -.08);
  float hole = min(length(q - vec2(0., .1)) - .3, sdBox2(q - vec2(0., -.4), vec2(.3, .5)));
  float arch = max(b, -max(hole, abs(p.z) - .5));
  float step0 = sdRoundBox(p - vec3(0., -.82, 0.), vec3(.74, .07, .3), .03);
  return min(arch, step0);
}
float fDigital(vec3 p) {
  float s = .34;
  vec3 id = clamp(floor(p / s + .5), -1., 1.);
  vec3 q = p - id * s;
  float k = .1 + .045 * sin(uTime * 2.4 + dot(id, vec3(1.7, 2.3, 1.1)));
  return sdRoundBox(q, vec3(k + .02), .035);
}
float shape(float i, vec3 p) {
  if (i < .5) return fProduct(p);
  if (i < 1.5) return fBrand(p);
  if (i < 2.5) return fCultural(p);
  return fDigital(p);
}
float map(vec3 p) {
  p /= uScale;
  // rotazione data dal trascinamento e dai giri dei cambi di categoria
  p.xz *= rot(uRot.x);
  p.yz *= rot(uRot.y);
  // oscilla restando quasi di fronte: l'anello e l'arco non si vedono mai di taglio
  p.xz *= rot(sin(uSpin) * .75 + uMouse.x * .7);
  p.yz *= rot(-uMouse.y * .5 + sin(uTime * .4) * .08);
  float m = clamp(uMorph, 0., 3.);
  float i0 = floor(m), f = m - i0;
  f = f * f * (3. - 2. * f);
  float d = f < .001 ? shape(i0, p) : mix(shape(i0, p), shape(min(i0 + 1., 3.), p), f);
  // liquido: onde che attraversano il vetro; più forti in transizione, alla pressione e con lo scroll veloce
  float amp = .012 + .11 * uSplash + .06 * uPress + .03 * min(abs(uVel), 1.5);
  float t = uTime * (1.2 + uPress * 2.);
  d += sin(p.x * 6. + t) * sin(p.y * 5.3 - t * 1.3) * sin(p.z * 5.7 + t * .8) * amp;
  d -= .05 * uPress;
  // entrata: il vetro cresce dal nulla
  d += (1. - uGrow) * 1.2;
  return d * uScale * .8;
}
vec3 normal(vec3 p) {
  const vec2 e = vec2(.0015, -.0015);
  return normalize(e.xyy * map(p + e.xyy) + e.yyx * map(p + e.yyx) + e.yxy * map(p + e.yxy) + e.xxx * map(p + e.xxx));
}
// testo: due nomi, il nuovo entra dissolvendo a rumore sul vecchio
float txt(vec2 uv) {
  if (uv.x < 0. || uv.x > 1. || uv.y < 0. || uv.y > 1.) return 0.;
  float a = texture2D(uTA, uv).a, b = texture2D(uTB, uv).a;
  float n = noise(uv * vec2(9., 5.)) * .7 + noise(uv * 40.) * .3;
  float w = smoothstep(n - .08, n + .08, uMix * 1.2 - .1);
  return mix(a, b, w);
}
vec3 env(vec3 r) {
  float y = r.y * .5 + .5;
  vec3 c = mix(uC2 * .5, uC1 * 1.25, smoothstep(.15, .9, y));
  c = mix(c, vec3(1.), smoothstep(.6, 1., r.x * .5 + .5) * smoothstep(.55, .95, y) * .6);
  return c;
}
void main() {
  vec2 frag = vUv * uRes;
  vec2 p = (frag - .5 * uRes) / uRes.y;
  p.y -= uOffY; // in verticale il vetro sta al centro dei nomi, sotto la barra in alto
  p -= uPos; // il vetro si sposta: segue il puntatore e vola nei cambi
  // il testo dietro: con lo schizzo e lo scroll veloce cola e ondeggia
  vec2 uv = vUv;
  float wob = uSplash * .7 + min(abs(uVel), 1.5) * .25;
  uv.x += sin(uv.y * 14. + uTime * 2.) * .004 * wob;
  uv.y += (noise(vec2(uv.x * 26., uTime * .5)) - .5) * .05 * wob;
  float T = txt(uv);
  vec3 col = vec3(.953, .949, .933);
  float alpha = T * .96 * uTextOut; // fuori dal vetro il nome lo disegna l'HTML (lettera per lettera)

  vec3 ro = vec3(0., 0., 4.2), rd = normalize(vec3(p, -1.9));
  // fuori dalla sfera che contiene il vetro non si marcia: è quasi tutto lo schermo
  float R = 1.25 * uScale;
  float bb = dot(ro, rd), cc = dot(ro, ro) - R * R, h = bb * bb - cc;
  if (h > 0. && uGrow > .01) {
    float t = -bb - sqrt(h), tMax = -bb + sqrt(h), hit = -1.;
    for (int i = 0; i < STEPS; i++) {
      float d = map(ro + rd * t);
      if (d < .0015) { hit = t; break; }
      t += d;
      if (t > tMax) break;
    }
    if (hit > 0.) {
      vec3 pos = ro + rd * hit, n = normal(pos), v = -rd;
      float fres = pow(1. - max(dot(n, v), 0.), 2.6);
      // rifrazione: il testo dietro si piega e si scompone nei tre colori
      vec3 rf = refract(rd, n, 1. / 1.5);
      vec2 off = rf.xy * vec2(uRes.y / uRes.x, 1.) * (.26 + .1 * uPress);
      float tr = txt(vUv + off * 1.1), tg = txt(vUv + off), tb = txt(vUv + off * .9);
      vec3 inside = mix(uC1 * .42, uC2 * .3, .5 - .5 * n.y) + vec3(.02, .02, .04);
      vec3 c = inside + vec3(tr, tg, tb) * .95;
      vec3 rl = reflect(rd, n);
      c = mix(c, env(rl), fres * .9);
      vec3 L1 = normalize(vec3(.6, .8, .5)), L2 = normalize(vec3(-.7, -.3, .6));
      c += pow(max(dot(rl, L1), 0.), 60.) * 1.6 + pow(max(dot(rl, L1), 0.), 8.) * .12;
      c += uC1 * pow(max(dot(rl, L2), 0.), 12.) * .7;
      col = c; alpha = 1.;
    }
  }
  gl_FragColor = vec4(col * alpha, alpha);
}`;

export function createGlass({ cv, isMobile, names, getColors }) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: 'high-performance' });
  } catch (e) { return null; }
  const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.5);
  renderer.setPixelRatio(dpr);
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  const scene = new THREE.Scene(), cam = new THREE.Camera();

  // un canvas per nome: il testo gigante bianco, in verticale sugli schermi stretti
  const texs = names.map(() => {
    const c = document.createElement('canvas');
    const t = new THREE.CanvasTexture(c);
    t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; t.colorSpace = THREE.NoColorSpace;
    return { c, t };
  });
  const lay = [];
  let onLay = null;
  const draw = () => {
    const w = cv.clientWidth || window.innerWidth, h = cv.clientHeight || window.innerHeight;
    const s = Math.min(dpr, 2048 / Math.max(w, h));
    const W = Math.round(w * s), H = Math.round(h * s);
    const vertical = w / h < 0.8;
    texs.forEach(({ c, t }, k) => {
      c.width = W; c.height = H;
      const g = c.getContext('2d');
      g.clearRect(0, 0, W, H);
      const lines = names[k];
      // lato lungo a disposizione per la riga più lunga, lato corto per le due righe
      const along = vertical ? H * 0.62 : W * 0.86, across = vertical ? W * 0.9 : H * 0.62;
      g.font = `700 100px 'Neue Helvena', 'Helvetica Neue', Arial, sans-serif`;
      // spaziatura stretta dei titoli (-0.05em), come .cx__bn in style.css
      if ('letterSpacing' in g) g.letterSpacing = '-5px';
      const wMax = Math.max(...lines.map((l) => g.measureText(l).width));
      const fs = Math.min(100 * along / wMax, across / (lines.length * 0.9));
      g.font = `700 ${fs}px 'Neue Helvena', 'Helvetica Neue', Arial, sans-serif`;
      if ('letterSpacing' in g) g.letterSpacing = `${-0.05 * fs}px`;
      g.fillStyle = '#fff';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.save();
      if (vertical) { g.translate(W * 0.5, H * 0.45); g.rotate(-Math.PI / 2); } else g.translate(W * 0.5, H * 0.43);
      const lh = fs * 0.88;
      lines.forEach((l, i) => g.fillText(l, 0, (i - (lines.length - 1) / 2) * lh));
      g.restore();
      t.needsUpdate = true;
      lay[k] = { fs: fs / s, lh: lh / s, vertical, cx: w * 0.5, cy: h * (vertical ? 0.45 : 0.43) };
    });
    if (onLay) onLay();
  };

  const u = {
    uRes: { value: new THREE.Vector2(1, 1) }, uMouse: { value: new THREE.Vector2() }, uTime: { value: 0 },
    uMorph: { value: 0 }, uSplash: { value: 0 }, uPress: { value: 0 }, uVel: { value: 0 }, uMix: { value: 0 },
    uGrow: { value: 0 }, uScale: { value: 1 }, uSpin: { value: 0 }, uOffY: { value: 0 }, uTextOut: { value: 1 },
    uRot: { value: new THREE.Vector2() }, uPos: { value: new THREE.Vector2() },
    uTA: { value: texs[0].t }, uTB: { value: texs[0].t },
    uC1: { value: new THREE.Color() }, uC2: { value: new THREE.Color() },
  };
  const mat = new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: FRAG.replace('__STEPS__', isMobile ? '56' : '80'),
    transparent: true, depthTest: false, depthWrite: false });
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat));

  let baseScale = 1;
  const size = () => {
    const w = cv.clientWidth || window.innerWidth, h = cv.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    u.uRes.value.set(w * dpr, h * dpr);
    // il vetro sta nello schermo anche in verticale
    const vert = w / h < 0.8;
    baseScale = Math.min(1, (w / h) * 1.55) * (vert ? 0.68 : 0.92);
    u.uScale.value = baseScale;
    u.uOffY.value = vert ? 0.05 : 0;
    draw();
  };
  size();
  let rt = 0;
  window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(size, 150); });
  if (document.fonts) document.fonts.ready.then(draw);

  let on = false, cur = 0, mx = 0, my = 0, spin = 0;
  // rotazione libera (trascinamento con inerzia, poi una molla la riporta di fronte), giri dei cambi, volo
  const st = { vel: 0, rx: 0, ry: 0, vx: 0, vy: 0, grab: false, turn: 0, fly: 0, flyX: 0, pulse: 1 };
  const wrap = (a) => a - Math.round(a / 6.2832) * 6.2832;
  return {
    frame(time, dms) {
      if (!on) return;
      const dt = Math.min(0.05, (dms || 16) / 1000);
      const [a, b] = getColors();
      u.uC1.value.set(a); u.uC2.value.set(b);
      u.uTime.value = time;
      u.uMouse.value.x += (mx - u.uMouse.value.x) * Math.min(1, dt * 4);
      u.uMouse.value.y += (my - u.uMouse.value.y) * Math.min(1, dt * 4);
      st.vel *= Math.pow(0.02, dt);
      u.uVel.value = st.vel;
      spin += dt * (0.35 + u.uPress.value * 2.2 + Math.min(Math.abs(st.vel), 2) * 1.2);
      u.uSpin.value = spin;
      if (!st.grab) {
        st.rx += st.vx * dt; st.ry += st.vy * dt;
        st.vx *= Math.pow(0.18, dt); st.vy *= Math.pow(0.18, dt);
        // finita l'inerzia, la molla lo rimette di fronte dalla parte più vicina
        if (Math.abs(st.vx) < 1.2) st.rx -= wrap(st.rx) * Math.min(1, dt * 2.2);
        if (Math.abs(st.vy) < 1.2) st.ry -= wrap(st.ry) * Math.min(1, dt * 2.2);
      }
      u.uRot.value.set(st.rx + st.turn, st.ry);
      // segue un poco il puntatore; nei cambi vola di lato e torna
      const ar = (cv.clientWidth || 1) / (cv.clientHeight || 1);
      u.uPos.value.set(u.uMouse.value.x * 0.05 * ar + st.flyX, -u.uMouse.value.y * 0.04 - st.fly);
      u.uScale.value = baseScale * st.pulse;
      renderer.render(scene, cam);
    },
    active(v) { on = v; },
    pointer(x, y) { mx = x; my = y; },
    // trascinamento: dx, dy in radianti; la velocità serve all'inerzia quando si lascia
    spin(dx, dy) { st.rx += dx; st.ry += dy; st.vx = st.vx * 0.5 + dx * 30; st.vy = st.vy * 0.5 + dy * 30; },
    grab(v) { st.grab = v; if (v) { st.vx = 0; st.vy = 0; } },
    names,
    layout: () => lay,
    onLayout(fn) { onLay = fn; },
    velocity(v) { st.vel = Math.max(-2, Math.min(2, v)); },
    u,
    // da una categoria all'altra: la forma si scioglie nella nuova, schizzo liquido, il nome si dissolve a rumore
    go(k, gsap, dir = 1) {
      if (k === cur) return;
      // il vetro fa un giro intero su sé stesso, si stringe e vola di lato per poi tornare al centro
      gsap.to(st, { turn: st.turn + 6.2832 * dir, duration: 1.5, ease: 'expo.inOut', overwrite: 'auto' });
      gsap.timeline()
        .to(st, { pulse: 0.72, flyX: 0.12 * dir, fly: 0.06, duration: 0.55, ease: 'power3.in' })
        .to(st, { pulse: 1, flyX: 0, fly: 0, duration: 1.3, ease: 'elastic.out(1, 0.5)' });
      const from = cur;
      cur = k;
      u.uTA.value = texs[from].t; u.uTB.value = texs[k].t; u.uMix.value = 0;
      gsap.to(u.uMix, { value: 1, duration: 1.1, ease: 'power2.inOut', overwrite: true,
        onComplete: () => { u.uTA.value = texs[k].t; u.uMix.value = 0; } });
      gsap.to(u.uMorph, { value: k, duration: 1.4, ease: 'expo.inOut', overwrite: true });
      gsap.killTweensOf(u.uSplash);
      gsap.timeline()
        .to(u.uSplash, { value: 1, duration: 0.45, ease: 'power2.out' })
        .to(u.uSplash, { value: 0, duration: 1.4, ease: 'elastic.out(1, 0.4)' });
    },
  };
}
