// Emanuele Esposito — cinque oggetti 3D che seguono il puntatore (Three.js, un solo renderer per tutti)
// 1. BIO: il cerchio rosso dietro il look scontornato diventa un vinile rosso in 3D, sempre un po' inclinato
//    (si vede di scorcio, con lo spessore e l'ombra sul fondo). Si inclina ancora di più verso il puntatore,
//    il riflesso dei solchi segue la luce (il puntatore), gira a 33⅓ giri, pulsa sulle casse e a ogni paragrafo
//    si gira mostrando l'altro lato (etichetta Lato A / Lato B). Sul tocco: giroscopio, se c'è, altrimenti ondeggia.
// 2. TRACCE: passando su un brano la sua copertina esce in 3D e segue il mouse come un disco tenuto in mano,
//    si inclina con la velocità del gesto; cambiando brano la copertina cambia subito (con un piccolo scatto),
//    il vinile rientra e riesce con la nuova etichetta.
//    Al click il disco esce del tutto mentre si apre il player. Sul tocco la busta sta sul bordo destro e mostra
//    il brano al centro dello schermo.
// 3. CLUB: laser rossi e bianchi nella nebbia, da un'americana in alto, sopra lo slow motion. Inseguono il puntatore
//    (o il dito) come un tecnico delle luci, si accendono sulle casse; senza puntatore spazzano da soli.
// 4. STUDIO: al posto dei quattro fader piatti, un pezzo di banco mixer in metallo spazzolato, di scorcio: per ogni
//    canale tre manopole, il fader e il meter a LED, sotto un'etichetta di nastro con il ruolo. Il puntatore è una
//    lampada che scorre sul metallo, le manopole lo guardano, il fader sotto il puntatore sale; i fader seguono lo
//    scroll come prima e i meter saltano sulle casse. Sul tocco: giroscopio o oscillazione lenta.
// 5. MONDO: un globo a punti (terre emerse da Natural Earth) dietro le clip. Con lo scroll ruota sulla città della
//    clip a schermo e disegna la rotta verso la successiva; la città attiva alza un perno e pulsa sulle casse.
//    Il mouse lo inclina; sul tocco giroscopio o oscillazione lenta.
// Un solo contesto WebGL (oltre a quello dell'hero): il canvas si sposta nella sezione a schermo e disegna solo lì.
// Si carica dopo la pagina; con "riduci movimento" o senza WebGL restano il cerchio rosso e la copertina 2D.

import * as THREE from './_shared/vendor/three.module.min.js';

const PAPER = '#e7e4e0', INK = '#050203', RED = '#e62b20';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const rgb = (hex) => { const n = parseInt(hex.slice(1), 16); return new THREE.Vector3(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255); };

/* ---------------- vinile: una faccia del disco (shader) ---------------- */
// colori in spazio di visualizzazione (niente conversioni): le texture dell'etichetta restano "NoColorSpace"
const VINYL_VERT = `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const VINYL_FRAG = `
varying vec2 vUv;
uniform sampler2D uLabel;
uniform vec3 uColor;     // colore del vinile
uniform vec3 uGlintCol;
uniform float uLabelR;   // raggio dell'etichetta (0..1)
uniform float uLight;    // angolo della luce nel piano della faccia
uniform float uGlint;    // intensità del riflesso
uniform float uShade;    // luce diffusa (0..1)
void main() {
  vec2 p = vUv * 2.0 - 1.0;
  float r = length(p);
  if (r > 1.0 || r < 0.022) discard;
  float th = atan(p.y, p.x);
  if (r < uLabelR) {
    vec3 lab = texture2D(uLabel, p / uLabelR * 0.5 + 0.5).rgb;
    lab *= 0.8 + 0.2 * uShade;
    lab *= 1.0 - 0.35 * smoothstep(uLabelR - 0.012, uLabelR, r);
    gl_FragColor = vec4(lab, 1.0);
    return;
  }
  // solchi: microsolchi fitti, fasce lisce tra un brano e l'altro, bordo liscio
  float micro = 0.5 + 0.5 * sin(r * 760.0);
  micro = mix(micro, 0.5, smoothstep(1.2, 3.0, fwidth(r) * 760.0)); // a disco piccolo i microsolchi si fondono (niente moiré)
  float cut = smoothstep(uLabelR + 0.025, uLabelR + 0.045, r) * (1.0 - smoothstep(0.952, 0.962, r));
  float gaps = 0.0;
  gaps += 1.0 - smoothstep(0.0, 0.007, abs(r - 0.56));
  gaps += 1.0 - smoothstep(0.0, 0.007, abs(r - 0.71));
  gaps += 1.0 - smoothstep(0.0, 0.007, abs(r - 0.85));
  vec3 base = uColor * (0.8 + 0.12 * micro * cut);
  base = mix(base, uColor * 1.06, gaps * cut * 0.7);
  base = mix(base, uColor * 0.62, smoothstep(0.978, 1.0, r));
  // riflesso anisotropo dei solchi: il "papillon" di luce allineato con la direzione della luce
  float c = abs(cos(th - uLight));
  float bow = pow(c, 44.0) * (0.55 + 0.45 * micro);
  float sheen = pow(c, 3.0);
  float g = (bow * 1.15 + sheen * 0.26) * uGlint * cut * (1.0 - gaps * 0.6);
  vec3 col = base * (0.5 + 0.5 * uShade) + uGlintCol * g;
  gl_FragColor = vec4(col, 1.0);
}`;

function vinylFace(label, color, labelR, glintCol) {
  return new THREE.ShaderMaterial({
    vertexShader: VINYL_VERT, fragmentShader: VINYL_FRAG,
    uniforms: {
      uLabel: { value: label }, uColor: { value: rgb(color) }, uGlintCol: { value: rgb(glintCol) },
      uLabelR: { value: labelR }, uLight: { value: 0 }, uGlint: { value: 1 }, uShade: { value: 1 },
    },
  });
}

// disco a due facce + bordo; `spin` gira attorno al proprio asse
function makeDisc({ color, labelA, labelB, labelR = 0.34, glintCol = PAPER, edge = '#7a120c', seg = 160, thick = 0.022 }) {
  const disc = new THREE.Group();
  const spin = new THREE.Group();
  disc.add(spin);
  const geo = new THREE.CircleGeometry(1, seg);
  const front = new THREE.Mesh(geo, vinylFace(labelA, color, labelR, glintCol));
  const back = new THREE.Mesh(geo, vinylFace(labelB || labelA, color, labelR, glintCol));
  front.position.z = thick / 2;
  back.position.z = -thick / 2; back.rotation.y = Math.PI;
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, thick, seg, 1, true), new THREE.MeshBasicMaterial({ color: edge }));
  rim.rotation.x = Math.PI / 2;
  spin.add(front, back, rim);
  return { disc, spin, faces: [front, back] };
}

// la luce (direzione nello schermo + quanta ne arriva) portata nel piano di ciascuna faccia
const _q = new THREE.Quaternion(), _v = new THREE.Vector3(), _n = new THREE.Vector3();
function lightFaces(faces, lightDir3, glint) {
  for (const f of faces) {
    f.getWorldQuaternion(_q);
    _n.set(0, 0, 1).applyQuaternion(_q);
    _v.copy(lightDir3).applyQuaternion(_q.invert());
    const u = f.material.uniforms;
    u.uLight.value = Math.atan2(_v.y, _v.x);
    u.uShade.value = clamp(_n.dot(lightDir3), 0, 1);
    u.uGlint.value = glint;
  }
}

/* ---------------- texture disegnate ---------------- */
function labelTexture(side) {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = PAPER; g.beginPath(); g.arc(256, 256, 256, 0, Math.PI * 2); g.fill();
  g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.arc(256, 256, 234, 0, Math.PI * 2); g.stroke();
  const txt = `EMANUELE ESPOSITO · LATO ${side} · 33⅓ · `.repeat(2);
  g.fillStyle = INK; g.font = '500 22px "Martian Mono", ui-monospace, monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const step = (Math.PI * 2) / txt.length;
  for (let i = 0; i < txt.length; i++) {
    const a = -Math.PI / 2 + i * step;
    g.save(); g.translate(256 + Math.cos(a) * 206, 256 + Math.sin(a) * 206); g.rotate(a + Math.PI / 2); g.fillText(txt[i], 0, 0); g.restore();
  }
  g.fillStyle = RED; g.font = '800 200px "Anybody", "Arial Narrow", sans-serif'; g.fillText(side, 256, 270);
  g.fillStyle = INK; g.beginPath(); g.arc(256, 256, 12, 0, Math.PI * 2); g.fill();
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 4;
  return t;
}
function glowTexture(inner, outer) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, inner); gr.addColorStop(1, outer);
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

// metallo spazzolato del banco: righe sottili verticali, nella direzione dei canali
function brushedTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#bdb9b4'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1400; i++) {
    const x = Math.random() * 256, y = Math.random() * 256, h = 20 + Math.random() * 120;
    g.fillStyle = Math.random() < 0.5 ? `rgba(255,255,255,${0.03 + Math.random() * 0.07})` : `rgba(0,0,0,${0.02 + Math.random() * 0.05})`;
    g.fillRect(x, y, 1, h);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 2.5); t.anisotropy = 4;
  return t;
}
// etichetta di nastro di carta sotto il canale: numero e ruolo, come si scrivono a mano sui banchi
function tapeTexture(strip) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 116;
  const g = c.getContext('2d');
  g.fillStyle = PAPER; g.fillRect(0, 0, 256, 116);
  g.fillStyle = 'rgba(5,2,3,.06)'; for (let i = 0; i < 256; i += 3) g.fillRect(i, 0, 1, 116);
  const n = strip.querySelector('.strip__n').textContent.trim();
  const lbl = strip.querySelector('.strip__lbl').textContent.trim().toUpperCase();
  g.fillStyle = RED; g.font = '500 26px "Martian Mono", ui-monospace, monospace'; g.textBaseline = 'middle';
  g.fillText(n, 14, 34);
  g.fillStyle = INK; g.font = '800 44px "Anybody", "Arial Narrow", sans-serif';
  let size = 44;
  while (g.measureText(lbl).width > 228 && size > 18) { size -= 2; g.font = `800 ${size}px "Anybody", "Arial Narrow", sans-serif`; }
  g.fillText(lbl, 14, 80);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
// stanza finta per i riflessi del metallo: pareti scure e qualche pannello di luce
function studioRoom() {
  const s = new THREE.Scene();
  s.add(new THREE.Mesh(new THREE.BoxGeometry(20, 20, 20), new THREE.MeshBasicMaterial({ color: 0x3a3634, side: THREE.BackSide })));
  const panel = (w, h, x, y, z, c) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  panel(10, 3, 0, 9, 2, 0xffffff);
  panel(4, 8, -9, 2, 3, 0xe7e4e0);
  panel(3, 6, 9, -1, 4, 0xff5a40);
  panel(12, 2, 0, -4, 9, 0x8a8580);
  return s;
}

/* ================================================================== */
export function fx3d({ gsap, snd, isMobile, finePointer, getKick, getPulse, tracks, bio }) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (_) { return null; }
  const canvas = renderer.domElement;
  canvas.className = 'fx3d';
  canvas.setAttribute('aria-hidden', 'true');
  renderer.setClearColor(0x000000, 0);
  const html = document.documentElement;
  html.classList.add('has-3d');

  // puntatore condiviso (mouse, penna o dito) e giroscopio
  const ptr = { x: innerWidth / 2, y: innerHeight / 2, t: -1e9, touch: false };
  addEventListener('pointermove', (e) => { ptr.x = e.clientX; ptr.y = e.clientY; ptr.t = performance.now(); ptr.touch = e.pointerType !== 'mouse'; }, { passive: true });
  addEventListener('touchmove', (e) => { const t = e.touches[0]; if (!t) return; ptr.x = t.clientX; ptr.y = t.clientY; ptr.t = performance.now(); ptr.touch = true; }, { passive: true });
  const gyro = { x: 0, y: 0, t: -1e9 };
  addEventListener('deviceorientation', (e) => {
    if (e.gamma == null) return;
    gyro.x = clamp(e.gamma / 28, -1, 1); gyro.y = clamp((e.beta - 40) / 28, -1, 1); gyro.t = performance.now();
  }, { passive: true });
  const fresh = (ms = 2500) => performance.now() - ptr.t < ms;

  const views = [];

  /* ---------------- 1. BIO: vinile rosso ---------------- */
  {
    const ring = document.querySelector('.bio__ring');
    const slot = document.createElement('div');
    slot.className = 'bio__vinyl';
    ring.appendChild(slot);
    const scene = new THREE.Scene();
    const cam = new THREE.PerspectiveCamera(38, 1, 0.1, 50); // camera vicina: prospettiva più marcata
    const D = 1.24 / Math.tan(THREE.MathUtils.degToRad(19)); // il canvas è 1,24 volte il cerchio
    cam.position.z = D;
    const v = makeDisc({ color: RED, labelA: labelTexture('A'), labelB: labelTexture('B'), labelR: 0.36, edge: '#6e0f09', thick: 0.07 });
    scene.add(v.disc);
    // ombra portata sul fondo, dalla parte opposta alla luce
    const shc = document.createElement('canvas');
    shc.width = shc.height = 128;
    const sg = shc.getContext('2d');
    const sgr = sg.createRadialGradient(64, 64, 0, 64, 64, 64);
    sgr.addColorStop(0, 'rgba(70,10,6,.30)'); sgr.addColorStop(0.62, 'rgba(70,10,6,.24)'); sgr.addColorStop(1, 'rgba(70,10,6,0)');
    sg.fillStyle = sgr; sg.fillRect(0, 0, 128, 128);
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 2.5), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(shc), transparent: true, depthWrite: false }));
    shadow.position.z = -1.1;
    scene.add(shadow);
    const s = { rx: 0, ry: 0, light: new THREE.Vector3(0, 0, 1), spin: 0, painted: false };
    views.push({
      name: 'bio', section: document.getElementById('bio'), slot, scene, cam,
      dpr: () => Math.min(devicePixelRatio || 1, 2),
      update(dt, t) {
        const r = ring.getBoundingClientRect();
        const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        let nx, ny;
        if (!ptr.touch && fresh()) { nx = clamp((ptr.x - cx) / (innerWidth * 0.45), -1, 1); ny = clamp((ptr.y - cy) / (innerHeight * 0.45), -1, 1); }
        else if (performance.now() - gyro.t < 1500) { nx = gyro.x; ny = gyro.y; }
        else { nx = Math.sin(t * 0.45) * 0.5; ny = Math.cos(t * 0.31) * 0.3 + getPulse() * 0.6; }
        // sempre di scorcio (inclinato all'indietro e verso destra), più un'oscillazione lenta: non è mai piatto
        let ty = 0.42 + nx * 0.55 + Math.cos(t * 0.47) * 0.09;
        let tx = -0.4 + ny * 0.42 + Math.sin(t * 0.6) * 0.07;
        // il puntatore non deve mai riportarlo di fronte: l'inclinazione resta almeno di ~29 gradi
        const m = Math.hypot(tx, ty);
        if (m < 0.5) { if (m > 0.05) { tx *= 0.5 / m; ty *= 0.5 / m; } else { tx = -0.35; ty = 0.35; } }
        s.ry = damp(s.ry, ty, 3.5, dt);
        s.rx = damp(s.rx, tx, 3.5, dt);
        s.spin -= dt * (Math.PI * 2 * (33.333 / 60)) * (1 + getPulse() * 3);
        v.disc.rotation.set(s.rx, s.ry + bio.flip * Math.PI, 0);
        v.spin.rotation.z = s.spin;
        const k = getKick();
        v.disc.scale.setScalar(1 + k * 0.014);
        s.light.set(nx * 0.8 - 0.35, -ny * 0.8 + 0.55, 0.8).normalize();
        shadow.position.x = -s.light.x * 0.32 + 0.05;
        shadow.position.y = -s.light.y * 0.32 - 0.1;
        shadow.scale.set(0.35 + 0.65 * Math.abs(Math.cos(s.ry)), 0.35 + 0.65 * Math.abs(Math.cos(s.rx)), 1);
        scene.updateMatrixWorld();
        lightFaces(v.faces, s.light, 0.9 + k * 0.7);
        if (!s.painted) { s.painted = true; html.classList.add('has-vinyl'); }
      },
    });
  }

  /* ---------------- 2. TRACCE: la busta con il disco ---------------- */
  {
    const section = document.getElementById('tracks');
    const list = section.querySelector('.tl');
    const slot = document.createElement('div');
    slot.className = 'tl-3d';
    section.appendChild(slot);
    const scene = new THREE.Scene();
    const cam = new THREE.PerspectiveCamera(35, 1, 1, 6000);
    scene.add(new THREE.AmbientLight(0xffffff, 1.5));
    const sun = new THREE.DirectionalLight(0xffffff, 1.7);
    sun.position.set(-0.6, 0.8, 1);
    scene.add(sun);

    const loader = new THREE.TextureLoader();
    const cache = new Map();
    const cover = (i) => {
      if (!cache.has(i)) {
        // due texture sulla stessa immagine: quella della busta (sRGB, con le luci) e quella letta così com'è dallo
        // shader del disco; la seconda nasce solo a immagine caricata
        const entry = { srgb: null, raw: new THREE.Texture() };
        entry.srgb = loader.load(tracks[i].cover, (tx) => { entry.raw.image = tx.image; entry.raw.anisotropy = 4; entry.raw.needsUpdate = true; });
        entry.srgb.colorSpace = THREE.SRGBColorSpace; entry.srgb.anisotropy = 4;
        cache.set(i, entry);
      }
      return cache.get(i);
    };

    const root = new THREE.Group();   // posizione e scala (in pixel)
    const tilt = new THREE.Group();   // inclinazione dal gesto
    root.add(tilt); scene.add(root);
    const side = new THREE.MeshStandardMaterial({ color: INK, roughness: 0.7 });
    const faceA = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55 });
    const faceB = new THREE.MeshStandardMaterial({ color: 0x8a8a8a, roughness: 0.6 }); // retro: la stessa copertina, più scura
    const sleeve = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 0.018), [side, side, side, side, faceA, faceB]);
    tilt.add(sleeve);
    const blank = new THREE.Texture();
    const d = makeDisc({ color: '#0d0b0b', labelA: blank, labelR: 0.37, glintCol: '#f2ebe4', edge: '#000000', seg: 96 });
    d.disc.scale.setScalar(0.47);
    tilt.add(d.disc);
    // ombra morbida dietro la busta
    const shadow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture('rgba(5,2,3,.38)', 'rgba(5,2,3,0)'), depthWrite: false }));
    scene.add(shadow);

    const s = {
      show: 0, idx: -1, enterT: 0, slide: 0, launch: 0, pop: 0,
      x: innerWidth / 2, y: innerHeight / 2, vx: 0, vy: 0, rx: 0, ry: 0, rz: 0, spin: 0, labelIdx: -1,
      light: new THREE.Vector3(), hover: false,
    };
    // la copertina è sempre quella del brano sotto il puntatore: cambia subito, con un piccolo scatto
    function pick(i) {
      if (i === s.idx) return;
      const tx = cover(i).srgb;
      faceA.map = tx; faceB.map = tx; faceA.needsUpdate = true; faceB.needsUpdate = true;
      const wasOn = s.idx >= 0 && s.show > 0.05;
      s.idx = i; s.enterT = performance.now();
      if (wasOn) gsap.fromTo(s, { pop: 1 }, { pop: 0, duration: 0.5, ease: 'power3.out', overwrite: 'auto' });
    }
    const show = (on) => gsap.to(s, { show: on ? 1 : 0, duration: on ? 0.55 : 0.35, ease: on ? 'back.out(1.5)' : 'power3.in', overwrite: 'auto' });

    if (finePointer) {
      list.querySelectorAll('a[data-track]').forEach((a) => {
        a.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'mouse') return; s.hover = true; s.launch = 0; pick(+a.dataset.track); show(true); });
        a.addEventListener('click', () => { if (!s.hover) return; gsap.to(s, { launch: 1, duration: 0.5, ease: 'power3.in' }); show(false); });
      });
      list.addEventListener('pointerleave', () => { s.hover = false; show(false); });
    }
    const rows = [...list.querySelectorAll('a[data-track]')];
    let touchOn = false;

    views.push({
      name: 'tracks', section, slot, scene, cam,
      dpr: () => Math.min(devicePixelRatio || 1, 1.5),
      resize(w, h) {
        cam.aspect = w / h;
        cam.position.set(0, 0, (h / 2) / Math.tan(THREE.MathUtils.degToRad(17.5)));
        cam.far = cam.position.z * 3;
        cam.updateProjectionMatrix();
      },
      update(dt, t) {
        const W = innerWidth, H = innerHeight;
        const touchMode = !finePointer;
        const S = touchMode ? 112 : (isMobile() ? 170 : 250);
        let tx, ty;
        if (touchMode) {
          // il brano più vicino al centro dello schermo, la busta ferma sul bordo destro
          const lr = list.getBoundingClientRect();
          const inView = lr.top < H * 0.62 && lr.bottom > H * 0.38 && !html.classList.contains('player-open');
          if (inView !== touchOn) { touchOn = inView; show(inView); }
          if (inView) {
            let best = 0, bd = 1e9;
            rows.forEach((r, i) => { const b = r.getBoundingClientRect(); const dd = Math.abs(b.top + b.height / 2 - H * 0.5); if (dd < bd) { bd = dd; best = i; } });
            pick(+rows[best].dataset.track);
          }
          tx = W + S * 0.04; ty = H - S * 0.72; // nell'angolo in basso a destra, per metà fuori dallo schermo
        } else {
          const right = ptr.x + S * 1.35 < W;
          tx = ptr.x + (right ? S * 0.78 : -S * 0.78); ty = clamp(ptr.y, S * 0.6, H - S * 0.6);
        }
        if (s.show < 0.01 && !s.hover && !touchOn) { s.x = tx; s.y = ty; }
        const px = s.x, py = s.y;
        s.x = damp(s.x, tx, touchMode ? 6 : 9, dt); s.y = damp(s.y, ty, touchMode ? 6 : 9, dt);
        s.vx = damp(s.vx, (s.x - px) / Math.max(dt, 1e-3), 10, dt);
        s.vy = damp(s.vy, (s.y - py) / Math.max(dt, 1e-3), 10, dt);
        const pulse = getPulse();
        const baseY = touchMode ? -0.55 + Math.sin(t * 0.8) * 0.12 : -0.22;
        s.ry = damp(s.ry, baseY + clamp(s.vx * 0.0011, -0.75, 0.75), 7, dt);
        s.rx = damp(s.rx, 0.1 + clamp(s.vy * 0.0011, -0.6, 0.6) + (touchMode ? pulse * 0.5 : 0), 7, dt);
        s.rz = damp(s.rz, clamp(-s.vx * 0.00025, -0.25, 0.25), 7, dt);
        // il disco esce dalla busta dopo un attimo sullo stesso brano; rientra quando la busta si gira
        const dwell = performance.now() - s.enterT > 320 && s.show > 0.6;
        s.slide = damp(s.slide, s.launch > 0 ? 1.25 : dwell ? (touchMode ? 0.4 : 0.56) : 0, s.launch > 0 ? 9 : 7, dt);
        if (s.slide < 0.04 && s.labelIdx !== s.idx && s.idx >= 0) {
          s.labelIdx = s.idx;
          const lab = cover(s.idx).raw;
          d.faces.forEach((f) => { f.material.uniforms.uLabel.value = lab; });
        }
        const dirScreen = touchMode ? -1 : 1;                 // da che parte esce il disco, sullo schermo
        d.disc.position.x = dirScreen * s.slide * 0.5;
        s.spin -= dt * (0.6 + s.slide * 5 + pulse * 6);
        d.spin.rotation.z = s.spin;

        const sc = S * (0.55 + 0.45 * s.show) * (1 + s.launch * 0.25 + s.pop * 0.06);
        root.visible = s.show > 0.01;
        root.position.set(s.x - W / 2, H / 2 - s.y, 0);
        root.scale.setScalar(sc);
        tilt.rotation.set(s.rx, s.ry, s.rz + s.pop * 0.1);
        shadow.visible = root.visible;
        shadow.position.set(s.x - W / 2 + S * 0.12, H / 2 - s.y - S * 0.16, -S * 0.6);
        shadow.scale.setScalar(sc * 1.5);
        shadow.material.opacity = s.show * (1 - s.launch);
        s.light.set(-0.5 - s.vx * 0.0004, 0.6, 1).normalize();
        scene.updateMatrixWorld();
        lightFaces(d.faces, s.light, 1.1);
      },
      live: () => s.show > 0.01 || s.hover || touchOn,
    });
  }

  /* ---------------- 4. STUDIO: il mixer ---------------- */
  {
    const desk = document.querySelector('.studio__desk');
    const strips2d = [...desk.querySelectorAll('.strip')];
    const knobs2d = strips2d.map((s) => s.querySelector('.strip__knob'));
    const slot = document.createElement('div');
    slot.className = 'studio__mixer';
    desk.appendChild(slot);
    const scene = new THREE.Scene();
    const pm = new THREE.PMREMGenerator(renderer);
    scene.environment = pm.fromScene(studioRoom(), 0.04).texture; // riflessi del metallo
    pm.dispose();
    const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
    scene.add(new THREE.AmbientLight(0xffffff, 0.35));
    const key = new THREE.DirectionalLight(0xffffff, 0.9);
    key.position.set(-2, 4, 6);
    scene.add(key);
    const rig = new THREE.Group();     // inclinazione dal puntatore
    const deskG = new THREE.Group();   // il banco, inclinato all'indietro come visto dal fonico
    deskG.rotation.x = -0.74;
    rig.add(deskG); scene.add(rig);

    const PW = 4.4, PH = 9.8, XS = [-1.575, -0.525, 0.525, 1.575];
    const plate = new THREE.Mesh(new THREE.BoxGeometry(PW, PH, 0.3),
      new THREE.MeshStandardMaterial({ map: brushedTexture(), metalness: 0.85, roughness: 0.34 }));
    plate.position.z = -0.15;
    deskG.add(plate);
    const dark = new THREE.MeshStandardMaterial({ color: 0x121010, roughness: 0.5, metalness: 0.1 });
    const red = new THREE.MeshStandardMaterial({ color: RED, roughness: 0.42, metalness: 0.05 });
    const paperM = new THREE.MeshBasicMaterial({ color: PAPER });
    [-1.05, 0, 1.05].forEach((x) => { const sep = new THREE.Mesh(new THREE.BoxGeometry(0.025, PH * 0.97, 0.02), dark); sep.position.set(x, 0, 0.01); deskG.add(sep); });

    // manopole (3 per canale), fessura e cursore del fader, meter a LED, etichetta di nastro
    const knobGeo = new THREE.CylinderGeometry(0.26, 0.3, 0.3, 40); knobGeo.rotateX(Math.PI / 2);
    const skirtGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.04, 40); skirtGeo.rotateX(Math.PI / 2);
    const tickGeo = new THREE.BoxGeometry(0.05, 0.2, 0.02);
    const capGeo = new THREE.BoxGeometry(0.62, 0.34, 0.34);
    const lineGeo = new THREE.BoxGeometry(0.5, 0.045, 0.01);
    const FMIN = -3.55, FMAX = 0.55;
    const knobs = [], faders = [];
    XS.forEach((x, i) => {
      [3.75, 2.75, 1.75].forEach((y, j) => {
        const skirt = new THREE.Mesh(skirtGeo, j === 0 ? red : dark);
        skirt.position.set(x, y, 0.02);
        const spin = new THREE.Group();
        spin.position.set(x, y, 0.17);
        const body = new THREE.Mesh(knobGeo, dark);
        const tick = new THREE.Mesh(tickGeo, paperM);
        tick.position.set(0, 0.14, 0.16);
        spin.add(body, tick);
        deskG.add(skirt, spin);
        knobs.push({ spin, x, y, a: Math.PI / 2, rest: Math.PI / 2 + (j - 1) * 0.9 - i * 0.3 });
      });
      const slotM = new THREE.Mesh(new THREE.BoxGeometry(0.07, FMAX - FMIN + 0.5, 0.02), dark);
      slotM.position.set(x - 0.08, (FMIN + FMAX) / 2, 0.005);
      deskG.add(slotM);
      const cap = new THREE.Group();
      const capBody = new THREE.Mesh(capGeo, dark);
      const capLine = new THREE.Mesh(lineGeo, paperM);
      capLine.position.z = 0.176;
      cap.add(capBody, capLine);
      cap.position.set(x - 0.08, FMIN, 0.17);
      deskG.add(cap);
      const tape = new THREE.Mesh(new THREE.PlaneGeometry(0.98, 0.44), new THREE.MeshBasicMaterial({ map: tapeTexture(strips2d[i]) }));
      tape.position.set(x, -4.42, 0.012);
      tape.rotation.z = (i % 2 ? 1 : -1) * 0.03;
      deskG.add(tape);
      faders.push({ cap, capBody, v: 0, x });
    });
    const NL = 14;
    const leds = new THREE.InstancedMesh(new THREE.BoxGeometry(0.12, 0.2, 0.05), new THREE.MeshBasicMaterial({ color: 0xffffff }), XS.length * NL);
    const _m = new THREE.Matrix4();
    XS.forEach((x, i) => { for (let j = 0; j < NL; j++) { _m.makeTranslation(x + 0.36, FMIN + j * 0.3, 0.03); leds.setMatrixAt(i * NL + j, _m); } });
    deskG.add(leds);
    const C_OFF = new THREE.Color('#2b2523'), C_ON = new THREE.Color(PAPER), C_HOT = new THREE.Color('#ff3424');
    const meter = XS.map(() => 0);

    // la lampada: una luce che segue il puntatore sopra il banco
    const lamp = new THREE.PointLight(0xfff1e6, 7, 7, 1.2);
    deskG.add(lamp);
    const ray = new THREE.Raycaster();
    const _ndc = new THREE.Vector2(), _inv = new THREE.Matrix4(), _p = new THREE.Vector3();
    const deskPlane = new THREE.Plane();
    const s = { rx: 0, ry: 0, hov: -1, px: 0, py: 0, painted: false, fit: false };

    // la camera si allontana quanto basta perché il banco stia tutto nel riquadro
    const box = new THREE.Box3();
    function fit() {
      rig.rotation.set(0, 0, 0);
      scene.updateMatrixWorld();
      box.setFromObject(deskG);
      const corners = [];
      for (let k = 0; k < 8; k++) corners.push(new THREE.Vector3(k & 1 ? box.max.x : box.min.x, k & 2 ? box.max.y : box.min.y, k & 4 ? box.max.z : box.min.z));
      const cy = (box.min.y + box.max.y) / 2;
      let lo = 4, hi = 80;
      for (let it = 0; it < 24; it++) {
        const z = (lo + hi) / 2;
        cam.position.set(0, cy, z); cam.lookAt(0, cy, 0); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
        const ok = corners.every((c) => { const p = c.clone().project(cam); return Math.abs(p.x) < 0.9 && Math.abs(p.y) < 0.9; });
        if (ok) hi = z; else lo = z;
      }
      cam.position.set(0, cy, hi); cam.lookAt(0, cy, 0);
    }

    views.push({
      name: 'studio', section: document.getElementById('studio'), slot, scene, cam,
      dpr: () => Math.min(devicePixelRatio || 1, isMobile() ? 1.5 : 2),
      resize(w, h) { cam.aspect = w / h; cam.updateProjectionMatrix(); fit(); },
      update(dt, t) {
        const r = slot.getBoundingClientRect();
        const inside = !ptr.touch && fresh() && ptr.x > r.left && ptr.x < r.right && ptr.y > r.top && ptr.y < r.bottom;
        const live = !ptr.touch && fresh();
        // inclinazione: verso il puntatore, col giroscopio sul tocco, altrimenti un'oscillazione lenta
        let nx, ny;
        if (live) { nx = clamp((ptr.x - (r.left + r.width / 2)) / (innerWidth * 0.5), -1, 1); ny = clamp((ptr.y - (r.top + r.height / 2)) / (innerHeight * 0.5), -1, 1); }
        else if (performance.now() - gyro.t < 1500) { nx = gyro.x; ny = gyro.y; }
        else { nx = Math.sin(t * 0.4) * 0.5; ny = Math.cos(t * 0.33) * 0.4; }
        s.ry = damp(s.ry, nx * 0.28, 3.5, dt);
        s.rx = damp(s.rx, ny * 0.16, 3.5, dt);
        rig.rotation.set(s.rx, s.ry, 0);
        scene.updateMatrixWorld();
        // dove punta il puntatore sul banco (coordinate del banco); senza puntatore la lampada gira da sola
        let lx = Math.sin(t * 0.5) * 1.6, ly = Math.cos(t * 0.37) * 3;
        let hov = -1;
        if (live) {
          _ndc.set(((ptr.x - r.left) / r.width) * 2 - 1, -((ptr.y - r.top) / r.height) * 2 + 1);
          ray.setFromCamera(_ndc, cam);
          deskPlane.setFromNormalAndCoplanarPoint(_p.set(0, 0, 1).transformDirection(deskG.matrixWorld), new THREE.Vector3().setFromMatrixPosition(deskG.matrixWorld));
          if (ray.ray.intersectPlane(deskPlane, _p)) {
            _p.applyMatrix4(_inv.copy(deskG.matrixWorld).invert());
            lx = clamp(_p.x, -PW, PW); ly = clamp(_p.y, -PH, PH);
            if (inside && Math.abs(_p.x) < PW / 2 && Math.abs(_p.y) < PH / 2) hov = clamp(Math.round((_p.x + 1.575) / 1.05), 0, 3);
          }
        }
        s.px = damp(s.px, lx, 6, dt); s.py = damp(s.py, ly, 6, dt);
        lamp.position.set(s.px, s.py, 1.7);
        if (hov !== s.hov) { if (hov >= 0) snd.fx('slide', true); s.hov = hov; }
        // le manopole guardano il puntatore (a riposo, ognuna al suo valore)
        knobs.forEach((k) => {
          const target = live ? Math.atan2(s.py - k.y, s.px - k.x) : k.rest + Math.sin(t * 0.6 + k.x) * 0.25;
          let d = target - k.a; d = Math.atan2(Math.sin(d), Math.cos(d));
          k.a += d * (1 - Math.exp(-6 * dt));
          k.spin.rotation.z = k.a - Math.PI / 2;
        });
        // i fader seguono lo scroll (gli stessi dei fader 2D, nascosti) e quello sotto il puntatore sale
        const kick = getKick();
        faders.forEach((f, i) => {
          const kn = knobs2d[i];
          const travel = Math.max(1, kn.parentElement.clientHeight - kn.clientHeight);
          const base = clamp(-(+gsap.getProperty(kn, 'y') || 0) / travel, 0, 1);
          const v = clamp(base + (s.hov === i ? 0.22 : 0), 0, 1);
          f.v = damp(f.v, v, 8, dt);
          f.cap.position.y = FMIN + f.v * (FMAX - FMIN);
          f.capBody.material = strips2d[i].classList.contains('is-on') || s.hov === i ? red : dark;
          // meter: segue il fader e salta sulle casse
          const lvl = f.v * (0.45 + 0.55 * kick) + (Math.random() - 0.5) * 0.08 * f.v;
          meter[i] = lvl > meter[i] ? lvl : damp(meter[i], lvl, 5, dt);
          const lit = Math.round(meter[i] * NL);
          for (let j = 0; j < NL; j++) leds.setColorAt(i * NL + j, j < lit ? (j >= NL - 3 ? C_HOT : C_ON) : C_OFF);
        });
        leds.instanceColor.needsUpdate = true;
        if (!s.painted) { s.painted = true; html.classList.add('has-mixer'); }
      },
    });
  }

  /* ---------------- 3. CLUB: laser ---------------- */
  {
    const pin = document.querySelector('.club__pin');
    const slot = document.createElement('div');
    slot.className = 'club__fx';
    pin.appendChild(slot);
    const scene = new THREE.Scene();
    const cam = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
    cam.position.z = 10;
    const BEAM_VERT = `
      varying float vAlong; varying vec3 vN; varying vec3 vV; varying vec3 vW;
      void main() {
        vAlong = position.y;
        vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz;
        vec4 mv = viewMatrix * w;
        vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }`;
    const BEAM_FRAG = `
      varying float vAlong; varying vec3 vN; varying vec3 vV; varying vec3 vW;
      uniform vec3 uColor; uniform float uInt; uniform float uTime;
      float hash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      float noise(vec3 x) {
        vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
                   mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
      }
      void main() {
        float f = abs(dot(normalize(vN), normalize(vV)));
        float core = pow(f, 2.2) + pow(f, 18.0) * 1.5;
        float fade = smoothstep(0.0, 0.02, vAlong) * exp(-vAlong * 1.3);
        float n = noise(vW * 0.8 + vec3(0.0, -uTime * 0.5, uTime * 0.3));
        float a = core * fade * (0.35 + 0.9 * n) * uInt;
        gl_FragColor = vec4(uColor * a, 1.0);
      }`;
    const N = 7;
    const geo = new THREE.CylinderGeometry(0.07, 0.012, 1, 20, 1, true);
    geo.translate(0, 0.5, 0);
    const COLORS = [RED, PAPER, RED, RED, PAPER, RED, RED];
    const beams = [];
    for (let i = 0; i < N; i++) {
      const mat = new THREE.ShaderMaterial({
        vertexShader: BEAM_VERT, fragmentShader: BEAM_FRAG,
        uniforms: { uColor: { value: rgb(COLORS[i] === RED ? '#ff3424' : '#fff1e8') }, uInt: { value: 0 }, uTime: { value: 0 } },
        blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      });
      const m = new THREE.Mesh(geo, mat);
      m.scale.y = 26;
      scene.add(m);
      const head = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture('rgba(255,240,230,1)', 'rgba(255,60,40,0)'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
      head.scale.setScalar(0.34);
      scene.add(head);
      beams.push({ m, mat, head, src: new THREE.Vector3(), aim: new THREE.Vector3(0, -1, 0), white: COLORS[i] !== RED, k: 2.2 + i * 0.55, ph: i * 1.7 });
    }
    const spot = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture('rgba(255,70,50,.9)', 'rgba(255,40,30,0)'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
    scene.add(spot);
    const ray = new THREE.Raycaster();
    const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
    const target = new THREE.Vector3(), _ndc = new THREE.Vector2(), _up = new THREE.Vector3(0, 1, 0), _dir = new THREE.Vector3();
    const s = { on: 0, idleX: 0 };
    views.push({
      name: 'club', section: document.getElementById('club'), slot, scene, cam,
      clear: [0x000000, 1], // nero pieno + "screen" in CSS: il nero sparisce, resta la luce
      dpr: () => Math.min(devicePixelRatio || 1, isMobile() ? 1 : 1.25),
      resize(w, h) {
        cam.aspect = w / h; cam.updateProjectionMatrix();
        const z = -4, half = (cam.position.z - z) * Math.tan(THREE.MathUtils.degToRad(25));
        beams.forEach((b, i) => b.src.set(((i / (N - 1)) * 2 - 1) * half * cam.aspect * 0.86, half * 1.02, z)); // americana appena sopra il bordo
      },
      onEnter() { s.on = 0; },
      update(dt, t) {
        const r = pin.getBoundingClientRect();
        if (fresh(2200) && ptr.y > r.top && ptr.y < r.bottom) {
          _ndc.set(((ptr.x - r.left) / r.width) * 2 - 1, -((ptr.y - r.top) / r.height) * 2 + 1);
        } else {
          s.idleX += dt;
          _ndc.set(Math.sin(s.idleX * 0.55) * 0.7, Math.sin(s.idleX * 0.37) * 0.35 - 0.15);
        }
        ray.setFromCamera(_ndc, cam);
        ray.ray.intersectPlane(plane, target);
        s.on = damp(s.on, 1, 1.4, dt);
        const k = getKick();
        beams.forEach((b, i) => {
          const spread = 0.35 + 0.3 * Math.sin(t * 0.7 + b.ph);
          _dir.set(target.x + Math.cos(t * 0.9 + b.ph) * spread, target.y + Math.sin(t * 1.1 + b.ph) * spread * 0.6, target.z).sub(b.src).normalize();
          b.aim.x = damp(b.aim.x, _dir.x, b.k, dt); b.aim.y = damp(b.aim.y, _dir.y, b.k, dt); b.aim.z = damp(b.aim.z, _dir.z, b.k, dt);
          b.aim.normalize();
          b.m.position.copy(b.src);
          b.m.quaternion.setFromUnitVectors(_up, b.aim);
          b.mat.uniforms.uInt.value = s.on * (b.white ? 0.55 : 0.95) * (0.62 + 0.55 * k);
          b.mat.uniforms.uTime.value = t;
          b.head.position.copy(b.src);
          b.head.material.opacity = s.on * (0.7 + 0.3 * k);
        });
        spot.position.copy(target);
        spot.scale.setScalar(2.2 + k * 1.2);
        spot.material.opacity = s.on * 0.35;
      },
    });
  }

  /* ---------------- 5. MONDO: globo a punti con le rotte ---------------- */
  {
    const pin = document.querySelector('.world__pin');
    const section = document.getElementById('world');
    const figs = [...document.querySelectorAll('.world .clip[data-geo]')];
    const slot = document.createElement('div');
    slot.className = 'world__globe';
    pin.insertBefore(slot, pin.querySelector('.world__track'));
    const scene = new THREE.Scene();
    const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
    const globe = new THREE.Group();
    scene.add(globe);
    // lat/lon (gradi) -> punto sulla sfera unitaria; lon 0 guarda la camera (+z)
    const toV = (lat, lon, r = 1) => {
      const f = THREE.MathUtils.degToRad(lat), l = THREE.MathUtils.degToRad(lon);
      return new THREE.Vector3(Math.cos(f) * Math.sin(l) * r, Math.sin(f) * r, Math.cos(f) * Math.cos(l) * r);
    };
    const geo = figs.map((f) => f.dataset.geo.split(',').map(Number));

    // corpo: rosso più scuro verso il bordo, filo d'inchiostro sul contorno, un velo di luce in alto a sinistra
    const body = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 64), new THREE.ShaderMaterial({
      uniforms: { uBody: { value: rgb('#d8271c') }, uRim: { value: rgb('#9a170f') }, uInk: { value: rgb(INK) }, uHi: { value: rgb('#ff8a70') } },
      vertexShader: `
        varying vec3 vN; varying vec3 vV;
        void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `
        varying vec3 vN; varying vec3 vV; uniform vec3 uBody; uniform vec3 uRim; uniform vec3 uInk; uniform vec3 uHi;
        void main() {
          vec3 n = normalize(vN);
          float f = clamp(dot(n, normalize(vV)), 0.0, 1.0);
          float l = clamp(dot(n, normalize(vec3(-0.5, 0.6, 0.65))), 0.0, 1.0);
          vec3 c = mix(uRim, uBody, pow(f, 0.7));
          c += uHi * pow(l, 5.0) * 0.16;
          c = mix(uInk, c, smoothstep(0.0, 0.09, f));
          gl_FragColor = vec4(c, 1.0);
        }`,
    }));
    globe.add(body);

    // reticolo ogni 30°, appena accennato
    const grat = [];
    for (let lat = -60; lat <= 60; lat += 30) for (let lon = 0; lon < 360; lon += 4) grat.push(toV(lat, lon, 1.002), toV(lat, lon + 4, 1.002));
    for (let lon = 0; lon < 360; lon += 30) for (let lat = -84; lat < 84; lat += 4) grat.push(toV(lat, lon, 1.002), toV(lat + 4, lon, 1.002));
    globe.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(grat),
      new THREE.LineBasicMaterial({ color: INK, transparent: true, opacity: 0.14, depthWrite: false })));

    // terre emerse: punti su una spirale di Fibonacci, tenuti solo dove la maschera (Natural Earth) è terra
    const dotMat = new THREE.ShaderMaterial({
      uniforms: { uSize: { value: 4 }, uInk: { value: rgb(INK) }, uA: { value: isMobile() ? 0.62 : 1 } }, // sul telefono i punti stanno sotto le didascalie: più leggeri
      transparent: true, depthWrite: false,
      vertexShader: `
        uniform float uSize; varying float vF;
        void main() {
          vec4 w = modelMatrix * vec4(position, 1.0);
          vF = clamp(dot(normalize(mat3(modelMatrix) * position), normalize(cameraPosition - w.xyz)), 0.0, 1.0);
          gl_PointSize = uSize * (0.45 + 0.55 * vF);
          gl_Position = projectionMatrix * viewMatrix * w;
        }`,
      fragmentShader: `
        uniform vec3 uInk; uniform float uA; varying float vF;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          float a = 1.0 - smoothstep(0.36, 0.5, d);
          gl_FragColor = vec4(uInk, uA * a * (0.35 + 0.55 * smoothstep(0.0, 0.5, vF)));
        }`,
    });
    const NDOTS = isMobile() ? 11000 : 17000;
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = img.width; c.height = img.height;
      const g = c.getContext('2d');
      g.drawImage(img, 0, 0);
      const px = g.getImageData(0, 0, c.width, c.height).data;
      const pos = [], golden = Math.PI * (3 - Math.sqrt(5));
      for (let i = 0; i < NDOTS; i++) {
        const y = 1 - ((i + 0.5) / NDOTS) * 2, r = Math.sqrt(1 - y * y), th = golden * i;
        const x = Math.cos(th) * r, z = Math.sin(th) * r;
        const lat = Math.asin(y) * 180 / Math.PI, lon = Math.atan2(x, z) * 180 / Math.PI;
        const u = Math.min(c.width - 1, Math.floor((lon + 180) / 360 * c.width)), v = Math.min(c.height - 1, Math.floor((90 - lat) / 180 * c.height));
        if (px[(v * c.width + u) * 4] > 127) pos.push(x * 1.004, y * 1.004, z * 1.004);
      }
      const bg = new THREE.BufferGeometry();
      bg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      globe.add(new THREE.Points(bg, dotMat));
    };
    img.src = 'media/land.png';

    // città: un punto carta per ognuna, il perno che si alza su quella della clip a schermo
    const PAPER_C = new THREE.Color(PAPER);
    const dotGeo = new THREE.CircleGeometry(0.016, 20);
    const ringGeo = new THREE.RingGeometry(0.034, 0.042, 40);
    const spikeGeo = new THREE.CylinderGeometry(0.0045, 0.0045, 1, 8, 1, true).translate(0, 0.5, 0).rotateX(Math.PI / 2);
    const pts = geo.map(([la, lo]) => toV(la, lo));
    const marks = pts.map((p) => {
      const g = new THREE.Group();
      g.position.copy(p).multiplyScalar(1.006);
      g.lookAt(p.clone().multiplyScalar(2));
      const dot = new THREE.Mesh(dotGeo, new THREE.MeshBasicMaterial({ color: PAPER_C, transparent: true, depthWrite: false }));
      const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: PAPER_C, transparent: true, opacity: 0, depthWrite: false }));
      const spike = new THREE.Mesh(spikeGeo, new THREE.MeshBasicMaterial({ color: PAPER_C, transparent: true, opacity: 0, depthWrite: false }));
      g.add(dot, ring, spike);
      globe.add(g);
      return { g, dot, ring, spike, on: 0 };
    });

    // rotte: archi di cerchio massimo tra una città e la successiva, si disegnano con lo scroll
    const routes = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1], ang = a.angleTo(b);
      const lift = 0.025 + ang * 0.16, path = [];
      for (let k = 0; k <= 48; k++) {
        const t = k / 48;
        // slerp tra i due punti, sollevato a metà strada
        const s0 = Math.sin((1 - t) * ang) / Math.sin(ang || 1e-6), s1 = Math.sin(t * ang) / Math.sin(ang || 1e-6);
        const p = ang < 1e-4 ? a.clone() : a.clone().multiplyScalar(s0).add(b.clone().multiplyScalar(s1));
        path.push(p.normalize().multiplyScalar(1.006 + lift * Math.sin(Math.PI * t)));
      }
      const curve = new THREE.CatmullRomCurve3(path);
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 64, 0.0055, 5, false),
        new THREE.MeshBasicMaterial({ color: PAPER_C, transparent: true, opacity: 0.92, depthWrite: false }));
      tube.geometry.setDrawRange(0, 0);
      globe.add(tube);
      routes.push({ tube, curve, total: tube.geometry.index.count, same: ang < 1e-4 });
    }
    const head = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture('rgba(255,248,240,1)', 'rgba(255,240,230,0)'), transparent: true, depthWrite: false }));
    head.scale.setScalar(0.11);
    globe.add(head);

    const s = { c: 0, lat: geo[0][0], lon: geo[0][1], yaw: 0, pitch: 0, idle: 0, cx: 0.7, cy: 0.54, vo: 0.7 };
    const _v = new THREE.Vector3();
    views.push({
      name: 'world', section, slot, scene, cam,
      dpr: () => Math.min(devicePixelRatio || 1, 1.5),
      resize(w, h) {
        const mob = isMobile();
        // desktop: a destra, dietro le clip; telefono: mezzo globo che sale dal fondo
        s.cx = mob ? 0.5 : 0.7; s.cy = mob ? 1.0 : 0.56;
        s.vo = mob ? 0.62 : 0.72; // la città attiva sta in alto sul globo, dove le clip lasciano spazio
        const R = mob ? w * 0.66 : Math.min(h * 0.42, w * 0.3);
        const tf = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
        cam.position.set(0, 0, 1 / Math.sin(Math.atan((R / (h / 2)) * tf)));
        cam.aspect = w / h;
        cam.setViewOffset(w, h, w * (0.5 - s.cx), h * (0.5 - s.cy), w, h);
        cam.updateProjectionMatrix();
        dotMat.uniforms.uSize.value = R * Math.sqrt(4 * Math.PI / NDOTS) * 0.5 * renderer.getPixelRatio();
      },
      update(dt, t) {
        const r = section.getBoundingClientRect();
        const p = clamp(-r.top / Math.max(1, r.height - innerHeight), 0, 1);
        const intro = clamp(1 - r.top / innerHeight, 0, 1); // il globo gira entrando
        const n = pts.length;
        s.c = damp(s.c, clamp(p * n - 0.5, 0, n - 1), 6, dt);
        const i = Math.min(n - 2, Math.floor(s.c)), f = s.c - i;
        const e = f * f * (3 - 2 * f);
        // la camera guarda il punto della rotta in corso
        const a = geo[i], b = geo[i + 1];
        s.lat = a[0] + (b[0] - a[0]) * e; s.lon = a[1] + (b[1] - a[1]) * e;
        // puntatore (mouse) o giroscopio/oscillazione (tocco)
        let nx = 0, ny = 0;
        if (!ptr.touch && fresh(4000)) { nx = clamp((ptr.x / innerWidth) * 2 - 1, -1, 1); ny = clamp((ptr.y / innerHeight) * 2 - 1, -1, 1); }
        else if (performance.now() - gyro.t < 1500) { nx = gyro.x; ny = gyro.y; }
        else { s.idle += dt; nx = Math.sin(s.idle * 0.4) * 0.35; ny = Math.sin(s.idle * 0.27) * 0.2; }
        s.yaw = damp(s.yaw, nx * 0.42 + (1 - intro) * 1.4, 3, dt);
        s.pitch = damp(s.pitch, ny * 0.24, 3, dt);
        globe.rotation.set(THREE.MathUtils.degToRad(s.lat) - s.vo + s.pitch, -THREE.MathUtils.degToRad(s.lon) - s.yaw, 0);
        // rotte: piene quelle passate, quella in corso cresce
        routes.forEach((rt, k) => {
          const q = clamp(s.c - k, 0, 1);
          rt.tube.geometry.setDrawRange(0, Math.floor((rt.total / 30) * q) * 30);
        });
        const rt = routes[i];
        if (f > 0.02 && f < 0.98 && !rt.same) { rt.curve.getPoint(f, _v); head.position.copy(_v); head.material.opacity = 1; }
        else head.material.opacity = 0;
        // città: quella attiva alza il perno e pulsa sulle casse
        const k = getKick(), act = Math.round(s.c);
        marks.forEach((m, j) => {
          const on = j === act ? 1 : 0;
          m.on = damp(m.on, on, 6, dt);
          const seen = j <= s.c + 0.5 ? 1 : 0.45;
          m.dot.material.opacity = seen;
          m.dot.scale.setScalar(1 + m.on * (0.4 + k * 0.6));
          m.spike.scale.set(1, 1, 0.02 + m.on * (0.16 + k * 0.08));
          m.spike.material.opacity = m.on;
          const ph = (t * 0.9 + j * 0.13) % 1;
          m.ring.scale.setScalar(1 + ph * 1.8);
          m.ring.material.opacity = m.on * (1 - ph) * 0.9;
        });
      },
    });
  }

  /* ---------------- regia: un canvas, la sezione a schermo ---------------- */
  const seen = new Map();
  const io = new IntersectionObserver((es) => es.forEach((e) => seen.set(e.target, e.isIntersecting)));
  views.forEach((v) => io.observe(v.section));
  let cur = null, cw = 0, ch = 0, cd = 0;
  function pickView() {
    let best = null, area = 0;
    for (const v of views) {
      if (!seen.get(v.section)) continue;
      const r = v.section.getBoundingClientRect();
      const a = Math.max(0, Math.min(r.bottom, innerHeight) - Math.max(r.top, 0));
      if (a > area) { area = a; best = v; }
    }
    return best;
  }
  gsap.ticker.add((time, dms) => {
    if (html.classList.contains('player-open')) return;
    const v = pickView();
    if (v !== cur) {
      cur = v;
      if (!v) { canvas.remove(); return; }
      v.slot.appendChild(canvas);
      cw = ch = 0;
      if (v.onEnter) v.onEnter();
    }
    if (!v) return;
    const w = v.slot.clientWidth, h = v.slot.clientHeight, dpr = v.dpr();
    if (!w || !h) return;
    if (w !== cw || h !== ch || dpr !== cd) {
      cw = w; ch = h; cd = dpr;
      renderer.setPixelRatio(dpr); renderer.setSize(w, h, false);
      if (v.resize) v.resize(w, h); else { v.cam.aspect = w / h; v.cam.updateProjectionMatrix(); }
    }
    const dt = Math.min(0.05, dms / 1000);
    v.update(dt, time);
    if (v.live && !v.live()) { renderer.setClearColor(0x000000, 0); renderer.clear(); return; }
    const c = v.clear || [0x000000, 0];
    renderer.setClearColor(c[0], c[1]);
    renderer.render(v.scene, v.cam);
  });
  return { renderer };
}
