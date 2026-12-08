// Scena 3D: il modello ufficiale di MAYpad32 (maypad.glb, tre livelli) con lo schermo che gioca davvero.
// Vive in due posti: il title screen (fluttua e segue il puntatore) e il Mondo 1 (si assembla livello per livello).
import { THREE, isMobile } from '../_shared/engine/core.js';
import { GLTFLoader } from '../vendor/loaders/GLTFLoader.js';

const BOARD_W = 0.15;                   // larghezza reale della scheda nel .glb (metri)
const LAYERS = ['Livello 1', 'Livello 2', 'Livello 3'];
const PAL = [0x22e4ff, 0xff2bd6, 0xffd23f, 0x7b2cff, 0x5dff9b, 0xeef0ff];
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a, b, k) => a + (b - a) * k;

// ---------- lo schermo: 320 × 224 come l'ILI9341 in orizzontale ----------
function makeScreen() {
  const W = 320, H = 224;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  const bits = Array.from({ length: 14 }, (_, i) => ({ x: 20 + i * 21, y: Math.random() * H, v: 20 + Math.random() * 40, d: Math.random() < 0.5 ? '1' : '0', bug: i % 5 === 2 }));
  let paddle = W / 2, power = 1, lastDraw = 0;
  const font = (px) => `${px}px "Press Start 2P", ui-monospace, monospace`;
  function draw(t, dt) {
    if (t - lastDraw < 1 / 30) return;   // 30 fps bastano a uno schermo LCD
    lastDraw = t;
    g.fillStyle = '#05051a'; g.fillRect(0, 0, W, H);
    if (power <= 0.01) { tex.needsUpdate = true; return; }
    g.globalAlpha = power;
    g.strokeStyle = '#3a147a'; g.lineWidth = 1;
    const hz = 140;
    for (let i = 0; i < 7; i++) { const y = hz + ((i * 12 + t * 16) % 84); g.beginPath(); g.moveTo(0, y | 0); g.lineTo(W, y | 0); g.stroke(); }
    for (let i = -9; i <= 9; i++) { g.beginPath(); g.moveTo(W / 2 + i * 9, hz); g.lineTo(W / 2 + i * 50, H); g.stroke(); }
    // sole a righe
    g.fillStyle = '#ff2bd6';
    for (let i = 0; i < 9; i++) { const y = 70 + i * 8; const w = Math.sqrt(Math.max(0, 46 * 46 - (y - 108) ** 2)) * 2; g.fillRect(W / 2 - w / 2, y, w, 5 - i * 0.4); }
    // demo di Bit catcher (attract mode)
    let target = W / 2;
    for (const b of bits) {
      b.y += b.v * dt * 2.4;
      if (b.y > H - 26 && !b.bug) target = b.x;
      if (b.y > H + 8) { b.y = 18; b.x = 14 + Math.random() * (W - 28); }
      g.fillStyle = b.bug ? '#ff4766' : (b.d === '1' ? '#22e4ff' : '#ff2bd6');
      g.fillRect(b.x - 6, b.y - 6, 12, 12);
    }
    paddle += (target - paddle) * 0.08;
    g.fillStyle = '#ffd23f'; g.fillRect(paddle - 24, H - 22, 48, 6);
    g.fillStyle = 'rgba(5,5,26,.85)'; g.fillRect(0, 0, W, 18);
    g.font = font(8); g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillStyle = '#eef0ff';
    g.fillText('1UP', 8, 10);
    g.textAlign = 'right'; g.fillStyle = '#5dff9b'; g.fillText('PRG32', W - 8, 10);
    if (Math.floor(t * 2) % 2 === 0) {
      g.textAlign = 'center'; g.font = font(14); g.fillStyle = '#000'; g.fillText('PRESS START', W / 2 + 2, 42 + 2);
      g.fillStyle = '#ffd23f'; g.fillText('PRESS START', W / 2, 42);
    }
    g.globalAlpha = 1;
    // righe di scansione
    g.fillStyle = 'rgba(0,0,0,.18)';
    for (let y = 0; y < H; y += 3) g.fillRect(0, y, W, 1);
    tex.needsUpdate = true;
  }
  return { tex, draw, setPower: (v) => { power = v; } };
}

// ---------- pavimento synthwave ----------
function makeFloor() {
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uT: { value: 0 }, uA: { value: 1 }, uC: { value: new THREE.Color(0xff2bd6) } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `
      varying vec2 vUv; uniform float uT; uniform float uA; uniform vec3 uC;
      void main(){
        vec2 p = vUv * vec2(40.0, 40.0); p.y += uT * 1.6;
        vec2 gd = abs(fract(p) - 0.5) / fwidth(p);
        float line = 1.0 - min(min(gd.x, gd.y), 1.0);
        float fade = smoothstep(0.0, 0.45, vUv.y) * smoothstep(1.0, 0.7, vUv.y);
        gl_FragColor = vec4(uC, line * fade * uA * 0.75);
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(60, 60, 1, 1), m);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(0, -5.5, -12);
  return { mesh, mat: m };
}

export async function buildPad(stage, buffer) {
  const { scene, camera } = stage;
  const gltf = await new GLTFLoader().parseAsync(buffer, './media/');
  const model = gltf.scene;

  // ---- luci ----
  scene.add(new THREE.HemisphereLight(0xe8ecff, 0x1a0a40, 1.3));
  const key = new THREE.DirectionalLight(0xffffff, 2.6); key.position.set(-6, 10, 14); scene.add(key);
  const rim = new THREE.DirectionalLight(0xff2bd6, 3.2); rim.position.set(9, 5, -8); scene.add(rim);
  const fill = new THREE.DirectionalLight(0x22e4ff, 1.4); fill.position.set(10, -6, 8); scene.add(fill);
  const glow = new THREE.PointLight(0x9b5bff, 0, 14, 2); scene.add(glow);

  // ---- modello: tre livelli separabili ----
  const holder = new THREE.Group();      // segue il segnaposto nel DOM
  const spin = new THREE.Group();        // orientamento
  const unit = new THREE.Group();        // scala reale → unità di scena
  holder.add(spin); spin.add(unit); unit.add(model); scene.add(holder);
  const S = 1 / BOARD_W;                 // la scheda diventa larga 1 unità, poi holder la scala in pixel
  unit.scale.setScalar(S);
  const box = new THREE.Box3().setFromObject(model);
  const ctr = box.getCenter(new THREE.Vector3());
  model.position.set(-ctr.x, -ctr.y, -ctr.z);

  const norm = (s) => (s || '').replace(/_/g, ' ');
  const layers = LAYERS.map((n) => {
    let found = null;
    model.traverse((o) => { if (!found && norm(o.name).startsWith(n)) found = o; });
    return found;
  });
  layers.forEach((l) => { if (l) l.userData.base = l.position.clone(); });
  model.traverse((o) => {
    if (o.isMesh) {
      o.frustumCulled = false;
      const m = o.material;
      if (m && m.name === 'glass') { m.color.set(0x05050f); m.roughness = 0.08; m.metalness = 0.2; }
    }
  });

  // ---- schermo vivo, agganciato al livello 3 ----
  const screen = makeScreen();
  const scrMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.0655, 0.0476),
    new THREE.MeshBasicMaterial({ map: screen.tex, toneMapped: false, transparent: true }),
  );
  scrMesh.rotation.x = -Math.PI / 2;
  scrMesh.position.set(-0.002, 0.0163, -0.0035);
  (layers[2] || model).add(scrMesh);

  // ---- pixel: in volo nell'hero, si radunano sulla scheda nel Mondo 1 (morph) ----
  const N = isMobile ? 220 : 640;
  const from = new Float32Array(N * 3), to = new Float32Array(N * 3), pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
  const c = new THREE.Color();
  for (let i = 0; i < N; i++) {
    from[i * 3] = (Math.random() - 0.5) * 7; from[i * 3 + 1] = (Math.random() - 0.5) * 4.2; from[i * 3 + 2] = (Math.random() - 0.5) * 4 - 0.6;
    to[i * 3] = (Math.random() - 0.5) * 0.98; to[i * 3 + 1] = (Math.random() - 0.5) * 0.44; to[i * 3 + 2] = 0.06;
    c.setHex(PAL[i % PAL.length]); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  pos.set(from);
  const pg = new THREE.BufferGeometry();
  pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  pg.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const pm = new THREE.PointsMaterial({ size: isMobile ? 0.3 : 0.22, vertexColors: true, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false });
  const pixels = new THREE.Points(pg, pm);
  holder.add(pixels);

  const floor = makeFloor();
  scene.add(floor.mesh);

  // ---- impaginazione: px → mondo sul piano z = 0 ----
  const CAM_Z = camera.position.z;
  const wpp = () => (2 * CAM_Z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) / window.innerHeight;
  function place(rect, k = 1) {
    const f = wpp();
    holder.position.x = (rect.left + rect.width / 2 - window.innerWidth / 2) * f;
    holder.position.y = -(rect.top + rect.height / 2 - window.innerHeight / 2) * f;
    holder.scale.setScalar(rect.width * f * k);
  }

  const st = { hero: 1, lvl: 0, lvlOn: false, morph: 0, god: false };
  let lastMorph = -1;
  const tmpC = new THREE.Color();
  const RIMS = [0xff2bd6, 0x22e4ff, 0xffd23f, 0x7b2cff, 0x5dff9b].map((h) => new THREE.Color(h));

  stage.onFrame((t, dt, ptr) => {
    floor.mat.uniforms.uT.value = t;
    screen.draw(t, dt);
    const heroEl = document.querySelector('.title-pad');
    const lvlEl = document.querySelector('.lvl-stage-anchor');
    if (!st.lvlOn) {
      // ---- title screen ----
      const r = heroEl.getBoundingClientRect();
      place(r, isMobile ? 0.9 : 0.86);
      const bob = Math.sin(t * 1.3) * 0.03;
      spin.rotation.set(Math.PI / 2 - 0.42 + ptr.sy * 0.18 + bob, -0.38 + ptr.sx * 0.35, 0.08 + Math.sin(t * 0.7) * 0.03);
      layers.forEach((l, i) => { if (l) { l.visible = true; l.position.copy(l.userData.base); l.position.y += [0, -0.004, 0.006][i] * (0.5 + 0.5 * Math.sin(t * 1.6)); } });
      screen.setPower(1);
      glow.intensity = 3; glow.position.set(holder.position.x, holder.position.y, 2);
      floor.mat.uniforms.uA.value = st.hero;
      floor.mesh.visible = st.hero > 0.01;
      setMorph(0);
      rim.color.copy(st.god ? tmpC.setHSL((t * 0.2) % 1, 1, 0.6) : RIMS[0]);
      return;
    }
    // ---- Mondo 1: assemblaggio scrubbato ----
    floor.mesh.visible = false;
    const p = st.lvl;
    const r = lvlEl.getBoundingClientRect();
    place(r, isMobile ? 1.0 : 0.82);
    const k1 = smooth(0.04, 0.24, p), k2 = smooth(0.26, 0.46, p), k3 = smooth(0.48, 0.68, p);
    const close = smooth(0.7, 0.8, p);
    const gap = 0.022 * (1 - close);    // esploso → compatto
    const far = 0.2;
    const L = layers;
    if (L[0]) { L[0].visible = k1 > 0.001; L[0].position.copy(L[0].userData.base); L[0].position.y += lerp(-far, 0, k1); L[0].position.x += lerp(-0.12, 0, k1); }
    if (L[1]) { L[1].visible = k2 > 0.001; L[1].position.copy(L[1].userData.base); L[1].position.y += lerp(-far * 1.3, -gap, k2); }
    if (L[2]) { L[2].visible = k3 > 0.001; L[2].position.copy(L[2].userData.base); L[2].position.y += lerp(far * 1.2, gap, k3); }
    // camera in orbita: dal basso di lato (si vede l'audio sotto) al fronte
    const orbit = smooth(0, 0.86, p);
    spin.rotation.set(
      lerp(Math.PI / 2 - 1.05, Math.PI / 2 - 0.18, orbit) + Math.sin(p * Math.PI * 2) * 0.12 + ptr.sy * 0.08,
      lerp(-0.9, 0.12, orbit) + Math.sin(p * Math.PI) * 0.5 + ptr.sx * 0.12,
      lerp(0.2, 0, orbit),
    );
    const power = smooth(0.74, 0.84, p);
    screen.setPower(power);
    glow.intensity = power * 5;
    glow.position.set(holder.position.x, holder.position.y, 2);
    const seg = Math.min(4, Math.floor(p * 5));
    rim.color.copy(RIMS[seg]).lerp(RIMS[Math.min(4, seg + 1)], (p * 5) % 1);
    setMorph(smooth(0.72, 0.9, p) * (1 - smooth(0.95, 1, p)));
  });

  function setMorph(m) {
    if (Math.abs(m - lastMorph) < 0.002) return;   // aggiorna gli attributi solo quando cambiano
    lastMorph = m;
    for (let i = 0; i < N * 3; i++) pos[i] = from[i] + (to[i] - from[i]) * m;
    pg.attributes.position.needsUpdate = true;
    pm.size = (isMobile ? 0.3 : 0.22) * (1 - m * 0.45);
  }

  return st;
}
