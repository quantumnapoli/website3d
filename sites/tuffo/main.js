// Tuffo — prototipo del tuffo nell'acqua.
// Una lattina procedurale (Three.js), acqua in shader, schizzi e frutta analitici:
// ogni posizione dipende dal tempo dall'impatto, quindi la timeline GSAP si può
// fermare e cercare (utile per i test) senza perdere coerenza.
import { THREE, gsap, isMobile, reducedMotion, webglAvailable, noWebGLFallback } from './_shared/engine/core.js';

const FLAVORS = {
  arancia: {
    num: '01', name: 'Arancia amara', amp: '& rosmarino', ghost: 'Arancia', kind: 'orange',
    desc: 'Scorza amara, rosmarino e tante bollicine.',
    bg: '#fbe3bf', water: '#f08a12', deep: '#b9470a', ink: '#33160a', label: '#e8780f', label2: '#b9470a',
  },
  mirtillo: {
    num: '02', name: 'Mirtillo', amp: '& limone', ghost: 'Mirtillo', kind: 'berry',
    desc: 'Mirtilli scuri, una spremuta di limone e ghiaccio.',
    bg: '#e6e3ff', water: '#5a4bde', deep: '#251d8a', ink: '#17134d', label: '#4637c9', label2: '#251d8a',
  },
};

const $ = (s) => document.querySelector(s);
const canvas = $('#gl');
if (!webglAvailable()) { noWebGLFallback(); throw new Error('WebGL non disponibile'); }

// ---------- renderer, camera, luci ----------
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.setClearColor(0x000000, 0);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.localClippingEnabled = true;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);

// ambiente procedurale: softbox su una stanza scura, per i riflessi del metallo
{
  const env = new THREE.Scene();
  env.add(new THREE.Mesh(new THREE.BoxGeometry(30, 20, 30), new THREE.MeshBasicMaterial({ color: 0x40454f, side: THREE.BackSide })));
  const panel = (w, h, x, y, z, k, ry = 0) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color().setScalar(k), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.rotation.y = ry; env.add(m);
  };
  panel(14, 6, 0, 9, 2, 7);          // softbox alto
  panel(2.2, 14, -9, 1, 3, 5, Math.PI / 2); // strisce laterali
  panel(2.2, 14, 9, 1, 3, 5, Math.PI / 2);
  panel(12, 3, 0, -2, 11, 2.5);      // fronte basso
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(env, 0.02).texture;
  pm.dispose();
}

// ---------- texture ----------
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

function leaf(g, x, y, len, ang, col) {
  g.save(); g.translate(x, y); g.rotate(ang); g.fillStyle = col;
  g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(len * .35, -len * .28, len, 0); g.quadraticCurveTo(len * .35, len * .28, 0, 0); g.fill();
  g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 2; g.beginPath(); g.moveTo(len * .05, 0); g.lineTo(len * .9, 0); g.stroke();
  g.restore();
}

function orangeSlice(g, x, y, r) {
  g.fillStyle = '#f7a21b'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  g.fillStyle = '#fff3d6'; g.beginPath(); g.arc(x, y, r * .9, 0, 7); g.fill();
  const n = 10;
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * 6.283 + .05, a1 = ((i + 1) / n) * 6.283 - .05;
    g.fillStyle = i % 2 ? '#ff9a0a' : '#ffae2b';
    g.beginPath(); g.moveTo(x, y); g.arc(x, y, r * .82, a0, a1); g.closePath(); g.fill();
  }
  g.fillStyle = '#fff3d6'; g.beginPath(); g.arc(x, y, r * .08, 0, 7); g.fill();
}

function berry(g, x, y, r, col = '#2c2a8c') {
  const gr = g.createRadialGradient(x - r * .3, y - r * .3, r * .1, x, y, r);
  gr.addColorStop(0, '#7c7cf0'); gr.addColorStop(.5, col); gr.addColorStop(1, '#10104a');
  g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  g.strokeStyle = 'rgba(10,10,60,.8)'; g.lineWidth = r * .1; g.beginPath(); g.arc(x, y + r * .05, r * .26, 0, 7); g.stroke();
  for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * r * .3, y + Math.sin(a) * r * .3); g.stroke(); }
}

function labelTexture(key) {
  const f = FLAVORS[key];
  return canvasTex(1536, 880, (g, W, H) => {
    const gr = g.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, f.label); gr.addColorStop(1, f.label2);
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    // pattern di bollicine
    g.fillStyle = 'rgba(255,255,255,.10)';
    for (let i = 0; i < 90; i++) { g.beginPath(); g.arc(Math.random() * W, Math.random() * H, 3 + Math.random() * 14, 0, 7); g.fill(); }
    // cartiglio centrale
    const cx = W / 2, cy = H * .52;
    g.fillStyle = '#fff6e6'; g.beginPath(); g.ellipse(cx, cy, 330, 330, 0, 0, 7); g.fill();
    g.strokeStyle = f.label2; g.lineWidth = 6; g.beginPath(); g.ellipse(cx, cy, 308, 308, 0, 0, 7); g.stroke();
    if (f.kind === 'orange') {
      for (let i = 0; i < 7; i++) leaf(g, cx - 40, cy + 60, 220, -2.2 + i * .28, i % 2 ? '#2f7a3a' : '#3f9448');
      orangeSlice(g, cx + 10, cy + 10, 150);
      orangeSlice(g, cx - 120, cy + 120, 78);
      for (let i = 0; i < 9; i++) { g.strokeStyle = '#2f7a3a'; g.lineWidth = 4; g.beginPath(); g.moveTo(cx + 120, cy - 150); g.lineTo(cx + 120 + 10 * i, cy - 150 - 8 * i); g.stroke(); }
    } else {
      for (let i = 0; i < 6; i++) leaf(g, cx, cy + 30, 210, -2.4 + i * .36, i % 2 ? '#2f7a3a' : '#3f9448');
      [[-70, -40, 74], [40, -70, 66], [90, 30, 78], [-20, 50, 82], [-110, 70, 60], [20, -10, 70]].forEach(([dx, dy, r]) => berry(g, cx + dx, cy + dy, r));
      g.fillStyle = '#ffe14a'; g.beginPath(); g.arc(cx + 120, cy - 110, 70, 0, 7); g.fill();
      g.fillStyle = '#fff6b0'; g.beginPath(); g.arc(cx + 120, cy - 110, 58, 0, 7); g.fill();
      for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; g.strokeStyle = '#ffe14a'; g.lineWidth = 5; g.beginPath(); g.moveTo(cx + 120, cy - 110); g.lineTo(cx + 120 + Math.cos(a) * 54, cy - 110 + Math.sin(a) * 54); g.stroke(); }
    }
    // marchio e nome sul fronte e, ridotto, sul retro
    g.fillStyle = '#fff6e6'; g.textAlign = 'center';
    g.font = '800 120px Fraunces, Georgia, serif'; g.fillText('tuffo', cx, 150);
    g.font = '600 38px Inter, sans-serif'; g.fillText(f.name.toUpperCase() + ' ' + f.amp.toUpperCase(), cx, H - 70);
    g.font = '600 26px Inter, sans-serif'; g.globalAlpha = .75; g.fillText('SPARKLING BOTANICALS · 330 ML', cx, H - 28); g.globalAlpha = 1;
    g.font = '800 86px Fraunces, Georgia, serif'; g.globalAlpha = .55; g.fillText('tuffo', 150, H / 2); g.fillText('tuffo', W - 150, H / 2); g.globalAlpha = 1;
  });
}

function sliceTexture(kind) {
  return canvasTex(256, 256, (g, W, H) => {
    g.fillStyle = kind === 'lemon' ? '#f6d835' : '#f7a21b'; g.fillRect(0, 0, W, H);
    const r = 118, x = W / 2, y = H / 2;
    g.fillStyle = kind === 'lemon' ? '#f6d835' : '#f7a21b'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    g.fillStyle = '#fff3d6'; g.beginPath(); g.arc(x, y, r * .92, 0, 7); g.fill();
    for (let i = 0; i < 9; i++) {
      const a0 = i / 9 * 6.283 + .06, a1 = (i + 1) / 9 * 6.283 - .06;
      g.fillStyle = kind === 'lemon' ? (i % 2 ? '#fbe55c' : '#f9dd44') : (i % 2 ? '#ff9a0a' : '#ffae2b');
      g.beginPath(); g.moveTo(x, y); g.arc(x, y, r * .84, a0, a1); g.closePath(); g.fill();
    }
  });
}

// condensa: puntini chiari su fondo trasparente
const dropsTex = canvasTex(1024, 512, (g, W, H) => {
  g.clearRect(0, 0, W, H);
  for (let i = 0; i < 900; i++) {
    const x = Math.random() * W, y = Math.random() * H, r = 1.2 + Math.random() * Math.random() * 6;
    const gr = g.createRadialGradient(x - r * .3, y - r * .3, 0, x, y, r);
    gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(.6, 'rgba(255,255,255,.28)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
});
dropsTex.colorSpace = THREE.NoColorSpace;

const labelTex = {};
for (const k of Object.keys(FLAVORS)) { labelTex[k] = labelTexture(k); labelTex[k].wrapS = THREE.RepeatWrapping; labelTex[k].offset.x = 0.5; }

// ---------- lattina ----------
const CAN_H = 2.5, CAN_R = 0.5, CAN_MID = CAN_H / 2;
const lathe = (pts) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 64);
const geoBottom = lathe([[0.0, 0.06], [0.30, 0.04], [0.38, 0.0], [0.45, 0.07], [0.49, 0.16], [0.5, 0.22]]);
const geoTop = lathe([[0.5, 2.0], [0.485, 2.1], [0.44, 2.19], [0.4, 2.25], [0.4, 2.3], [0.42, 2.34], [0.405, 2.37], [0.385, 2.34], [0.385, 2.29], [0.36, 2.27], [0.0, 2.27]]);
const geoBody = new THREE.CylinderGeometry(CAN_R, CAN_R, 1.78, 64, 1, true);
const geoShell = new THREE.CylinderGeometry(CAN_R + 0.004, CAN_R + 0.004, 1.78, 64, 1, true);
const geoTab = new THREE.CylinderGeometry(0.1, 0.1, 0.012, 24);
geoTab.scale(1, 1, 1.5);

const clipPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0); // tiene y < W (riflesso)

function buildCan(clip) {
  const root = new THREE.Group();          // pivot al baricentro
  const inner = new THREE.Group(); inner.position.y = -CAN_MID; root.add(inner);
  const clipping = clip ? [clipPlane] : null;
  const metal = new THREE.MeshStandardMaterial({ color: 0xe9edf2, metalness: 1, roughness: 0.26, clippingPlanes: clipping });
  const body = new THREE.MeshPhysicalMaterial({ map: labelTex.arancia, metalness: 0.12, roughness: 0.5, clearcoat: 0.6, clearcoatRoughness: 0.18, clippingPlanes: clipping });
  const shell = new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, alphaMap: dropsTex, roughness: 0.05, metalness: 0, clearcoat: 1, depthWrite: false, clippingPlanes: clipping });
  const tabM = new THREE.MeshStandardMaterial({ color: 0xcfd5dc, metalness: 1, roughness: 0.3, clippingPlanes: clipping });
  inner.add(new THREE.Mesh(geoBottom, metal), new THREE.Mesh(geoTop, metal));
  const b = new THREE.Mesh(geoBody, body); b.position.y = 1.11; inner.add(b);
  const s = new THREE.Mesh(geoShell, shell); s.position.y = 1.11; s.renderOrder = 1; inner.add(s);
  const tab = new THREE.Mesh(geoTab, tabM); tab.position.set(0.02, 2.275, 0); inner.add(tab);
  return { root, body, parts: { bottom: inner.children[0], top: inner.children[1], tab } };
}

const canA = buildCan(false);
const canB = buildCan(true);
scene.add(canA.root, canB.root);
function setCanFlavor(k) { canA.body.map = labelTex[k]; canB.body.map = labelTex[k]; canA.body.needsUpdate = canB.body.needsUpdate = true; }

// ---------- acqua (overlay a schermo intero, dopo la lattina) ----------
const waterMat = new THREE.ShaderMaterial({
  transparent: true, depthTest: false, depthWrite: false,
  uniforms: {
    uLine: { value: -0.3 }, uAspect: { value: 1 }, uTime: { value: 0 },
    uColor: { value: new THREE.Color(FLAVORS.arancia.water) }, uDeep: { value: new THREE.Color(FLAVORS.arancia.deep) },
    uRipT: { value: -1 }, uRipX: { value: 0 }, uKick: { value: 0 }, uCover: { value: 0 },
  },
  vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }',
  fragmentShader: /* glsl */`
    varying vec2 vUv;
    uniform float uLine,uAspect,uTime,uRipT,uRipX,uKick,uCover; uniform vec3 uColor,uDeep;
    float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
    float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
    void main(){
      vec2 ndc = vUv*2.-1.;
      float x = ndc.x*uAspect;
      float wave = sin(x*3.2+uTime*1.1)*.012 + sin(x*7.+uTime*-1.6)*.006 + sin(x*15.+uTime*2.3)*.0025;
      // onde circolari dall'impatto
      float rd = abs(x-uRipX);
      float front = uRipT*1.5;
      float env = exp(-pow((rd-front)*3.2,2.)) * exp(-uRipT*1.1) * step(0.,uRipT);
      wave += env * sin((rd-front)*18.) * .05;
      wave += uKick * exp(-rd*1.6) * sin(rd*9.-uTime*7.) * .035;
      float d = ndc.y - (uLine + wave);
      float below = 1. - smoothstep(-.003,.003,d);
      float depth = clamp(-d*1.6,0.,1.);
      vec3 col = mix(uColor,uDeep,depth*.85);
      // luce che ondeggia sotto la superficie
      float c = noise(vec2(x*2.2+uTime*.15, ndc.y*3.+uTime*.2))*noise(vec2(x*5.-uTime*.2, ndc.y*6.));
      col += vec3(1.,.95,.85)*smoothstep(.18,.5,c)*.16*(1.-depth*.7);
      // riga di luce sul pelo dell'acqua
      float edge = exp(-abs(d)*90.);
      col += vec3(1.)*edge*.55;
      float a = below*mix(.66,.9,depth) + edge*.35*(1.-below);
      a = max(a, uCover);
      col = mix(col, uColor, uCover*.65);
      gl_FragColor = vec4(col, a);
      #include <colorspace_fragment>
    }`,
});
const waterQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), waterMat);
waterQuad.frustumCulled = false; waterQuad.renderOrder = 5;
scene.add(waterQuad);

// ---------- schizzi (gocce) ----------
const N_DROPS = isMobile ? 150 : 320;
const dropData = [];
const dropPos = new Float32Array(N_DROPS * 3), dropSz = new Float32Array(N_DROPS), dropA = new Float32Array(N_DROPS);
for (let i = 0; i < N_DROPS; i++) {
  const ang = (Math.random() - .5) * 2.6;     // ventaglio verso l'alto
  const sp = 2.2 + Math.random() * Math.random() * 7.5;
  dropData.push({ vx: Math.sin(ang) * sp * 1.15, vy: Math.cos(ang) * sp * .95 + 1.2, vz: (Math.random() - .5) * 3, s: .45 + Math.random() * Math.random() * 1.5, d: Math.random() * .12, ox: (Math.random() - .5) * .8 });
  dropSz[i] = dropData[i].s;
}
const dropGeo = new THREE.BufferGeometry();
dropGeo.setAttribute('position', new THREE.BufferAttribute(dropPos, 3));
dropGeo.setAttribute('aSize', new THREE.BufferAttribute(dropSz, 1));
dropGeo.setAttribute('aAlpha', new THREE.BufferAttribute(dropA, 1));
const dropMat = new THREE.ShaderMaterial({
  transparent: true, depthTest: false, depthWrite: false,
  uniforms: { uColor: { value: new THREE.Color(FLAVORS.arancia.water) }, uScale: { value: 1 } },
  vertexShader: `attribute float aSize; attribute float aAlpha; varying float vA; uniform float uScale;
    void main(){ vA=aAlpha; vec4 mv=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mv; gl_PointSize=aSize*uScale*(9./-mv.z)*9.; }`,
  fragmentShader: `varying float vA; uniform vec3 uColor;
    void main(){ vec2 p=gl_PointCoord*2.-1.; float r=dot(p,p); if(r>1.) discard;
      float hi = smoothstep(.55,0.,length(p-vec2(-.35,-.35)));
      vec3 c = mix(uColor, vec3(1.), hi*.75);
      gl_FragColor=vec4(c, vA*(1.-smoothstep(.8,1.,r)));
      #include <colorspace_fragment>
    }`,
});
const drops = new THREE.Points(dropGeo, dropMat);
drops.frustumCulled = false; drops.renderOrder = 10; scene.add(drops);

// ---------- frutta ----------
function makeFruit(kind) {
  if (kind === 'berry') {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.11, 20, 14), new THREE.MeshPhysicalMaterial({ color: 0x2c2a8c, roughness: 0.35, clearcoat: 0.8, metalness: 0 }));
    return m;
  }
  const tex = sliceTexture(kind);
  const rind = new THREE.MeshStandardMaterial({ color: kind === 'lemon' ? 0xf0cf20 : 0xf0900a, roughness: 0.6 });
  const face = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5 });
  return new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.05, 36), [rind, face, face]);
}
const FRUIT_MIX = { arancia: ['orange', 'orange', 'orange', 'orange', 'orange'], mirtillo: ['berry', 'berry', 'lemon', 'berry', 'lemon', 'berry', 'berry'] };
const fruitSets = {};
for (const [k, kinds] of Object.entries(FRUIT_MIX)) {
  fruitSets[k] = kinds.map((kind) => {
    const mesh = makeFruit(kind); mesh.visible = false; scene.add(mesh);
    return { mesh, vx: (Math.random() < .5 ? -1 : 1) * (.8 + Math.random() * 2.6), vy: 3.4 + Math.random() * 3.2, vz: (Math.random() - .5) * 2, sp: (Math.random() - .5) * 9, tilt: Math.random() * 3, kind };
  });
}
// frutti che galleggiano sul pelo dell'acqua (cambiano con il gusto)
const floatSlots = [{ x: -2.7, z: .3 }, { x: 2.3, z: .1 }, { x: 3.6, z: -.4 }, { x: -3.9, z: -.2 }];
const floaters = {};
for (const k of Object.keys(FLAVORS)) {
  floaters[k] = floatSlots.map((slot, i) => {
    const kind = k === 'arancia' ? 'orange' : (i % 2 ? 'lemon' : 'berry');
    const mesh = makeFruit(kind); mesh.visible = k === 'arancia'; scene.add(mesh);
    return { mesh, slot, ph: i * 1.7 };
  });
}

// ---------- stato ----------
const W0 = 0.2; // livello a riposo dell'acqua (unità mondo)
const REST_Y = W0 + CAN_MID + 0.16;
const state = {
  cur: 'arancia', splash: 'arancia', y: REST_Y, rz: 0, yaw: -0.35, idle: 1, W: W0, imp: -1, shake: 0,
};
const view = { z: 9, ty: 1.1 };
function resize() {
  const w = innerWidth, h = innerHeight, dpr = Math.min(devicePixelRatio || 1, isMobile ? 1.5 : 2);
  renderer.setPixelRatio(dpr); renderer.setSize(w, h, false);
  camera.aspect = w / h;
  if (camera.aspect < 1) { view.z = 9 + (1 / camera.aspect - 1) * 3.2; view.ty = 1.35; } else { view.z = 9; view.ty = 1.1; }
  camera.updateProjectionMatrix();
  waterMat.uniforms.uAspect.value = camera.aspect;
  dropMat.uniforms.uScale.value = h / 900 * (dpr > 1.2 ? dpr * .9 : 1);
}
addEventListener('resize', resize); resize();

// ---------- interfaccia ----------
function applyUI(k) {
  const f = FLAVORS[k], r = document.documentElement.style;
  r.setProperty('--bg', f.bg); r.setProperty('--ink', f.ink); r.setProperty('--accent', f.water);
  document.body.style.background = f.bg;
  $('#num').textContent = f.num; $('#name').textContent = f.name; $('#amp').textContent = f.amp; $('#desc').textContent = f.desc; $('#ghost').textContent = f.ghost;
  document.querySelectorAll('.flv').forEach((b) => { const on = b.dataset.f === k; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on); });
}

function swapFlavor(k) {
  state.cur = k; setCanFlavor(k); applyUI(k);
  waterMat.uniforms.uColor.value.set(FLAVORS[k].water); waterMat.uniforms.uDeep.value.set(FLAVORS[k].deep);
  for (const [fk, list] of Object.entries(floaters)) list.forEach((f) => { f.mesh.visible = fk === k; });
}

// ---------- il tuffo ----------
let tl = null, busy = false;
const copyEls = '#copy';
const GHOST_OP = 0.08;
function dive(k, { paused = false } = {}) {
  if (busy || k === state.cur) return null;
  busy = true;
  document.querySelectorAll('.flv').forEach((b) => (b.disabled = true));
  state.splash = state.cur;
  const U = waterMat.uniforms;
  if (reducedMotion) { swapFlavor(k); busy = false; document.querySelectorAll('.flv').forEach((b) => (b.disabled = false)); return null; }

  tl = gsap.timeline({ paused, onComplete: () => { busy = false; document.querySelectorAll('.flv').forEach((b) => (b.disabled = false)); } });
  const T_IMPACT = 0.47;
  // 1. rincorsa e caduta inclinata
  tl.to(state, { idle: 0, duration: 0.2 }, 0)
    .to(state, { y: REST_Y + 0.2, rz: 0.16, duration: 0.3, ease: 'power2.out' }, 0)
    .to(state, { y: W0 - CAN_MID - 1.7, rz: -0.62, duration: 0.55, ease: 'power3.in' }, 0.3)
    .to(copyEls, { opacity: 0, y: -30, duration: 0.45, ease: 'power2.in' }, 0.4)
    .to('#ghost', { opacity: 0, y: -20, duration: 0.45, ease: 'power2.in' }, 0.4);
  // 2. impatto: gocce, onde, scossa
  tl.set(state, { imp: 0 }, T_IMPACT)
    .to(state, { imp: 2.6, duration: 2.6, ease: 'none' }, T_IMPACT)
    .set(U.uRipT, { value: 0 }, T_IMPACT).set(U.uRipX, { value: 0 }, T_IMPACT)
    .to(U.uRipT, { value: 3.2, duration: 3.2, ease: 'none' }, T_IMPACT)
    .fromTo(state, { shake: 1 }, { shake: 0, duration: 0.7, ease: 'power3.out' }, T_IMPACT)
    .fromTo(U.uKick, { value: 1 }, { value: 0, duration: 1.2, ease: 'power2.out' }, T_IMPACT);
  // 3. l'acqua sale fino a riempire lo schermo
  tl.to(state, { W: 6.6, duration: 0.85, ease: 'power2.in' }, 0.78)
    .to(U.uCover, { value: 1, duration: 0.3, ease: 'power1.in' }, 1.35);
  // 4. cambio di gusto a schermo pieno
  tl.call(() => { swapFlavor(k); state.rz = 0.5; state.y = W0 - CAN_MID - 1.2; gsap.set(copyEls, { y: 40 }); gsap.set('#ghost', { y: 30 }); }, null, 1.75);
  // 5. l'acqua scende, la lattina riemerge
  tl.to(U.uCover, { value: 0, duration: 0.7, ease: 'power1.out' }, 1.8)
    .to(state, { W: W0, duration: 1.25, ease: 'power3.out' }, 1.85)
    .to(state, { y: REST_Y, duration: 1.15, ease: 'back.out(1.5)' }, 2.25)
    .to(state, { rz: 0, duration: 1.3, ease: 'elastic.out(1,.55)' }, 2.25)
    .set(U.uRipT, { value: 0 }, 2.9).to(U.uRipT, { value: 3.2, duration: 3.2, ease: 'none' }, 2.9)
    .fromTo(U.uKick, { value: .7 }, { value: 0, duration: 1.3, ease: 'power2.out' }, 2.9)
    .to(copyEls, { opacity: 1, y: 0, duration: 0.8, ease: 'power3.out' }, 2.55)
    .to('#ghost', { opacity: GHOST_OP, y: 0, duration: 1.1, ease: 'power3.out' }, 2.55)
    .to(state, { idle: 1, duration: 0.8 }, 3.5);
  tl.eventCallback('onUpdate', null);
  tl.add(() => { state.imp = -1; }, 5.2); // dopo la fine degli schizzi
  return tl;
}

document.querySelectorAll('.flv').forEach((b) => b.addEventListener('click', () => { if (scrollY < 10) dive(b.dataset.f); }));

// ---------- trascinamento ----------
let drag = null, yawVel = 0;
canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX }; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointermove', (e) => { if (!drag) return; const dx = e.clientX - drag.x; drag.x = e.clientX; yawVel = dx * 0.012; state.yaw += yawVel; });
['pointerup', 'pointercancel'].forEach((ev) => canvas.addEventListener(ev, () => { drag = null; }));

// ---------- loop ----------
const tmp = new THREE.Vector3();
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const lerp = (a, b, t) => a + (b - a) * t;
const anatomyEl = $('#anatomy'), caps = [...document.querySelectorAll('.cap')];
function setExplode(can, x) {
  x *= camera.aspect < 1 ? 0.6 : 1;
  can.parts.bottom.position.y = -0.95 * x; can.parts.top.position.y = 0.85 * x;
  can.parts.tab.position.y = 2.275 + 1.5 * x; can.parts.tab.rotation.set(0.6 * x, 0.8 * x, 0);
  can.root.children[0].children[2].position.y = 1.11; can.root.children[0].children[3].position.y = 1.11;
}
const clock = new THREE.Clock();
const G = 9;
function frame() {
  const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
  if (!drag) { yawVel *= 0.94; state.yaw += yawVel + dt * 0.18 * state.idle; }
  // scroll: uscita dall'acqua, scomposizione, copertura
  const vh = innerHeight, sy = clamp01(scrollY / (vh * 0.95));
  const aTop = anatomyEl.offsetTop, aH = anatomyEl.offsetHeight;
  const e = clamp01((scrollY - aTop) / (aH - vh));
  const exp = smooth(0.12, 0.5, e);
  const Weff = state.W - sy * 7;
  document.documentElement.style.setProperty('--hero', String(1 - clamp01(sy * 2.2)));
  document.body.classList.toggle('is-scrolled', sy > 0.15);
  document.documentElement.style.setProperty('--kick', String(smooth(0.02, 0.1, e)));
  caps.forEach((c) => { const a = +c.dataset.a, b = +c.dataset.b; c.style.opacity = smooth(a, a + 0.06, e) * (1 - smooth(b - 0.06, b, e)); });
  const bob = Math.sin(t * 1.3) * 0.045 * state.idle;
  const sway = Math.sin(t * 0.9) * 0.025 * state.idle;
  // la lattina e il suo riflesso
  const yEff = lerp(state.y + bob, view.ty + (camera.aspect < 1 ? 0.7 : 0), sy), rzEff = (state.rz + sway) * (1 - sy), yawEff = state.yaw + e * Math.PI * 1.4;
  canA.root.position.set(0, yEff, 0);
  canA.root.rotation.set(0, yawEff, rzEff, 'YXZ');
  canB.root.position.set(0, 2 * Weff - yEff, 0);
  canB.root.rotation.set(0, yawEff, -rzEff, 'YXZ');
  canB.root.scale.set(1, -1, 1);
  setExplode(canA, exp); setExplode(canB, exp);
  clipPlane.constant = Weff;

  // camera con scossa all'impatto
  camera.position.set(Math.sin(t * 40) * 0.05 * state.shake, view.ty + Math.cos(t * 47) * 0.08 * state.shake, view.z);
  camera.lookAt(0, view.ty, 0);
  camera.updateMatrixWorld();

  // livello dell'acqua nello schermo
  tmp.set(0, Weff, 0).project(camera);
  waterMat.uniforms.uLine.value = tmp.y;
  waterMat.uniforms.uTime.value = t;

  // gocce (analitiche rispetto al tempo dall'impatto)
  const it = state.imp;
  for (let i = 0; i < N_DROPS; i++) {
    const d = dropData[i], tt = it - d.d;
    if (it < 0 || tt <= 0 || tt > 1.5) { dropA[i] = 0; continue; }
    dropPos[i * 3] = d.ox + d.vx * tt;
    dropPos[i * 3 + 1] = W0 + 0.1 + d.vy * tt - 0.5 * G * tt * tt;
    dropPos[i * 3 + 2] = d.vz * tt * .6;
    dropA[i] = Math.min(1, tt * 12) * (1 - smooth(1.0, 1.5, tt));
  }
  dropGeo.attributes.position.needsUpdate = true; dropGeo.attributes.aAlpha.needsUpdate = true;
  dropMat.uniforms.uColor.value.set(FLAVORS[state.splash].water);

  // frutti lanciati dall'impatto
  fruitSets[state.splash].forEach((f, i) => {
    const tt = it - i * 0.02;
    const show = it >= 0 && tt > 0;
    const y = W0 + 0.1 + f.vy * tt - 0.5 * G * tt * tt;
    f.mesh.visible = show && y > -4.5;
    if (!f.mesh.visible) return;
    f.mesh.position.set(f.vx * tt, y, f.vz * tt);
    f.mesh.rotation.set(f.tilt + f.sp * tt, f.sp * 0.6 * tt, f.sp * 0.4 * tt);
  });
  for (const k of Object.keys(fruitSets)) if (k !== state.splash) fruitSets[k].forEach((f) => { f.mesh.visible = false; });

  // galleggianti
  floaters[state.cur].forEach((f) => {
    f.mesh.position.set(f.slot.x, Weff + 0.02 + Math.sin(t * 1.2 + f.ph) * 0.03, f.slot.z);
    f.mesh.rotation.set(Math.PI / 2 - 1.2 + Math.sin(t * 0.8 + f.ph) * 0.08, t * 0.1 + f.ph, 0.2 * f.ph);
  });

  if (scrollY < aTop + aH) renderer.render(scene, camera); // sotto, le sezioni opache coprono il canvas
  requestAnimationFrame(frame);
}
function smooth(a, b, x) { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }

// ---------- frigo: scatola da 12 ----------
const mix = { arancia: 0, mirtillo: 0 };
const tray = $('#tray'), addBtn = $('#add'), msg = $('#msg');
const slots = Array.from({ length: 12 }, () => { const d = document.createElement('div'); d.className = 'slot'; tray.append(d); return d; });
const total = () => mix.arancia + mix.mirtillo;
function renderMix() {
  const order = [...Array(mix.arancia).fill('arancia'), ...Array(mix.mirtillo).fill('mirtillo')];
  slots.forEach((d, i) => { const k = order[i]; const was = d.dataset.k; d.dataset.k = k || ''; d.classList.toggle('is-full', !!k); if (k) d.style.setProperty('--c', FLAVORS[k].water); if (was !== (k || '')) { d.style.animation = 'none'; d.offsetHeight; d.style.animation = ''; } });
  $('#n-arancia').textContent = mix.arancia; $('#n-mirtillo').textContent = mix.mirtillo;
  addBtn.disabled = total() !== 12; msg.textContent = total() + ' / 12';
}
document.querySelectorAll('.step button').forEach((b) => b.addEventListener('click', () => {
  const k = b.dataset.m, d = +b.dataset.d;
  if (d > 0 && total() >= 12) return; if (d < 0 && mix[k] <= 0) return;
  mix[k] += d; renderMix();
}));
$('#rand').addEventListener('click', () => { while (total() < 12) mix[Math.random() < .5 ? 'arancia' : 'mirtillo']++; renderMix(); });
addBtn.addEventListener('click', () => { msg.textContent = `Frigo pronto: ${mix.arancia} arancia, ${mix.mirtillo} mirtillo. Prototipo: nessun ordine reale.`; });
$('#again').addEventListener('click', () => scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' }));
renderMix();

swapFlavor('arancia');
requestAnimationFrame(frame);
window.__tuffo = { mix, state, dive, get tl() { return tl; }, FLAVORS };
document.documentElement.classList.add('is-ready');
