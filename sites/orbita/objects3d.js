// ORBITA — oggetti 3D veri delle schede.
// Tre dei cinque oggetti sono solidi di rotazione: si costruiscono in codice (LatheGeometry) e girano davvero.
//   Gemello (vaso)   profilo a due bulbi, parete con spessore, un ramo nel collo
//   Faro (lampada)   base, stelo, cupola; si accende e si spegne
//   Conca (ciotola)  profilo con piede, venatura disegnata su una texture
// Gli oggetti sono veri, la pagina resta piatta: materiali fisici (MeshPhysicalMaterial), luce d'ambiente
// da RoomEnvironment filtrata con PMREM, tone mapping ACES, ombra morbida proiettata più ombra di contatto.
//   Gemello  gres opaco non smaltato: ruvido, con i segni del tornio in rilievo e una leggera puntinatura
//   Conca    frassino tornito e oliato: venatura in colore e in rilievo, velo lucido sottile
//   Faro     acciaio smaltato a forno: vernice lucida (clearcoat) color panna, interno che emette luce
// Un solo canvas, spostato nella scheda che lo usa; disegna solo quando è in vista.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;

/** Macchia radiale morbida: ombra di contatto sotto l'oggetto e alone di luce della lampada. */
function blobTexture(stops) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  stops.forEach(([o, a]) => gr.addColorStop(o, `rgba(255,255,255,${a})`));
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

/** Profilo chiuso: parete esterna dal basso verso l'alto, poi parete interna dall'alto verso il basso. */
function closedProfile(outer, wall, floor) {
  const inner = [];
  for (let i = outer.length - 1; i >= 0; i--) {
    const [r, y] = outer[i];
    if (y < floor) break;
    inner.push([Math.max(0.001, r - wall), y]);
  }
  inner.push([0.001, floor]);
  // labbro arrotondato: tre punti tra la parete esterna e quella interna
  const [rt, yt] = outer[outer.length - 1];
  const lip = [[rt - wall * 0.15, yt + wall * 0.3], [rt - wall * 0.5, yt + wall * 0.42], [rt - wall * 0.85, yt + wall * 0.3]];
  return [[0.001, outer[0][1]], ...outer, ...lip, ...inner];
}
const smooth = (pts, n) => new THREE.SplineCurve(pts.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(n).map((p) => [Math.max(0.001, p.x), p.y]);

function grainTexture() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#dcb47c'; g.fillRect(0, 0, 512, 256);
  // venature: linee piene che ondeggiano attorno al pezzo, più fitte da un lato (così la rotazione si legge)
  for (let i = 0; i < 26; i++) {
    const y0 = (i + 0.5) * 256 / 26, amp = 5 + (i % 5) * 3, ph = i * 1.7;
    g.strokeStyle = i % 3 === 0 ? '#b98a50' : '#c99c62'; g.lineWidth = i % 4 === 0 ? 3 : 1.6;
    g.beginPath();
    for (let x = 0; x <= 512; x += 8) {
      const u = x / 512 * TAU;
      const y = y0 + Math.sin(u + ph) * amp + Math.sin(u * 2 + ph * 0.6) * amp * 0.5;
      if (x === 0) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.stroke();
  }
  // fibra: righe sottilissime e irregolari sopra le venature
  for (let i = 0; i < 220; i++) {
    const y0 = (i * 37 % 256) + 0.5, ph = i * 0.9;
    g.strokeStyle = `rgba(${i % 2 ? '120,82,40' : '255,236,200'},${0.05 + (i % 7) * 0.012})`; g.lineWidth = 0.8;
    g.beginPath();
    for (let x = 0; x <= 512; x += 16) { const u = x / 512 * TAU, y = y0 + Math.sin(u + ph) * 7 + Math.sin(u * 3 + ph) * 2; if (x === 0) g.moveTo(x, y); else g.lineTo(x, y); }
    g.stroke();
  }
  g.fillStyle = '#b98a50';
  g.beginPath(); g.ellipse(140, 120, 26, 12, 0.2, 0, TAU); g.fill();   // un nodo del legno
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4;
  return t;
}

/** Segni del tornio: righe sottili attorno al pezzo, un po' irregolari. */
function ridgeTexture() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#f3ebdd'; g.fillRect(0, 0, 64, 512);
  let y = 3, i = 0;
  while (y < 512) {
    g.fillStyle = i % 3 === 0 ? '#e2d7c5' : '#eae0d0';
    g.fillRect(0, y, 64, i % 4 === 0 ? 2 : 1);
    y += 5 + ((i * 7) % 5); i++;
  }
  // puntinatura del gres
  for (let k = 0; k < 260; k++) { g.fillStyle = `rgba(120,100,80,${0.1 + (k % 5) * 0.04})`; g.fillRect((k * 53) % 64, (k * 197) % 512, 1, 1); }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

const MODELS = {
  gemello: {
    action: ['Seziona', 'Richiudi'], height: 1.5, y: -0.3,
    detail: { y: 1.82, dist: 1.25, pitch: 0.5 },
    build() {
      const outer = smooth([[0.30, 0], [0.33, 0.03], [0.47, 0.3], [0.5, 0.52], [0.42, 0.78], [0.3, 0.98], [0.34, 1.16], [0.4, 1.34], [0.33, 1.54], [0.17, 1.74], [0.155, 1.86], [0.2, 1.98], [0.215, 2.0]], 54);
      const prof = closedProfile(outer, 0.035, 0.07);
      const ridge = ridgeTexture();
      const mat = new THREE.MeshPhysicalMaterial({ color: '#ffffff', map: ridge, bumpMap: ridge, bumpScale: 0.6, roughness: 0.82, metalness: 0, sheen: 0.25, sheenRoughness: 0.8, sheenColor: new THREE.Color('#fff4e2'), side: THREE.DoubleSide });
      const twig = new THREE.Group();
      const tm = new THREE.MeshStandardMaterial({ color: '#3a2a1e', roughness: 0.9 });
      const branch = (pts, r) => new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 32, r, 10), tm);
      twig.add(branch([[0, 0.5, 0], [0.03, 1.7, 0.02], [0.1, 2.2, 0.0], [0.3, 2.62, -0.05], [0.38, 2.9, 0.02]], 0.022));
      twig.add(branch([[0.1, 2.2, 0], [-0.12, 2.46, 0.1], [-0.3, 2.6, 0.16]], 0.015));
      twig.add(branch([[0.24, 2.5, -0.04], [0.46, 2.6, -0.2], [0.58, 2.76, -0.26]], 0.013));
      const bud = new THREE.MeshPhysicalMaterial({ color: '#e2300f', roughness: 0.45, clearcoat: 0.4, clearcoatRoughness: 0.3 });
      [[0.38, 2.9, 0.02], [-0.3, 2.6, 0.16], [0.58, 2.76, -0.26], [0.19, 2.42, -0.02]].forEach((p) => {
        const s = new THREE.Mesh(new THREE.SphereGeometry(0.05, 20, 14), bud); s.position.set(...p); twig.add(s);
      });
      return { prof, mat, cap: '#d9cdbb', wobble: 0.008, extras: [twig], total: 2.0 };
    },
  },
  conca: {
    action: ['Seziona', 'Richiudi'], height: 0.62, y: -0.05, far: 1.25,
    detail: { y: 0.92, dist: 1.9, pitch: 0.55 },
    build() {
      const outer = smooth([[0.62, 0], [0.66, 0.02], [0.66, 0.09], [0.78, 0.13], [1.2, 0.34], [1.44, 0.66], [1.5, 0.94], [1.47, 1.0]], 40);
      const prof = closedProfile(outer, 0.13, 0.2);
      const grain = grainTexture();
      const mat = new THREE.MeshPhysicalMaterial({ color: '#dcb690', map: grain, bumpMap: grain, bumpScale: 0.12, roughness: 0.58, metalness: 0, clearcoat: 0.12, clearcoatRoughness: 0.5, side: THREE.DoubleSide });
      return { prof, mat, cap: '#d8b27e', wobble: 0, extras: [], total: 1.0 };
    },
  },
  faro: {
    action: ['Spegni', 'Accendi'], height: 1.9, y: 0,
    detail: { y: 1.5, dist: 1.5, pitch: -0.28 },
    build() {
      // smalto a forno: vernice lucida sopra il metallo, quindi dielettrico con clearcoat pieno
      const mat = new THREE.MeshPhysicalMaterial({ color: '#efe5cc', roughness: 0.32, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.06 });
      const g = new THREE.Group();
      const lathe = (pts, m = mat, seg = 96) => new THREE.Mesh(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg), m);
      // base con spigoli smussati, raccordo allo stelo, stelo
      const base = smooth([[0.5, 0], [0.525, 0.012], [0.535, 0.04], [0.535, 0.09], [0.525, 0.118], [0.5, 0.13]], 16);
      g.add(lathe([[0.001, 0], ...base, [0.12, 0.13], [0.085, 0.14], [0.066, 0.17], [0.062, 0.22], [0.062, 1.5], [0.001, 1.5]]));
      // cupola: mezza sfera con spessore vero (esterno, bordo arrotondato, interno)
      const arc = (rad, n) => Array.from({ length: n + 1 }, (_, i) => { const a = i / n * Math.PI / 2; return [Math.cos(a) * rad + 0.001, 1.26 + Math.sin(a) * rad]; });
      const dome = arc(0.96, 40);
      g.add(lathe(dome));
      g.add(lathe([[0.96, 1.26], [0.955, 1.248], [0.945, 1.243], [0.935, 1.248], [0.93, 1.26]]));
      const glow = new THREE.MeshStandardMaterial({ color: '#f3ead4', roughness: 0.6, emissive: '#ffd98a', emissiveIntensity: 1.6, side: THREE.BackSide });
      const inside = lathe(arc(0.93, 40), glow); g.add(inside);
      const bulbMat = new THREE.MeshStandardMaterial({ color: '#fffaf0', roughness: 0.3, emissive: '#fff1c4', emissiveIntensity: 3 });
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.15, 28, 20), bulbMat); bulb.position.y = 1.56; g.add(bulb);
      const lamp = new THREE.PointLight('#ffd48a', 2.4, 4, 1.6); lamp.position.y = 1.3; g.add(lamp);
      // alone morbido sul piano e filo: danno un verso alla rotazione
      const pool = new THREE.Mesh(new THREE.CircleGeometry(1.15, 48), new THREE.MeshBasicMaterial({ color: '#ffe2a0', map: blobTexture([[0, 0.9], [0.45, 0.5], [1, 0]]), transparent: true, opacity: 0.5, depthWrite: false, toneMapped: false }));
      pool.rotation.x = -Math.PI / 2; pool.position.y = 0.006; pool.userData.noShadow = true; g.add(pool);
      inside.userData.noShadow = true;
      const cableMat = new THREE.MeshStandardMaterial({ color: '#e8dfc8', roughness: 0.7 });
      const cable = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.5, 0.03, 0], [0.9, 0.024, 0.1], [1.3, 0.024, -0.25], [1.9, 0.024, -0.1], [2.6, 0.024, -0.5]].map((p) => new THREE.Vector3(...p))), 48, 0.022, 10), cableMat);
      g.add(cable);
      const on = { v: 1 };
      const apply = () => {
        glow.emissiveIntensity = 1.6 * on.v; bulbMat.emissiveIntensity = 3 * on.v;
        lamp.intensity = 2.4 * on.v; pool.material.opacity = 0.5 * on.v;
      };
      return { group: g, total: 2.22, toggle(state) { on.v = state ? 0 : 1; apply(); } };
    },
  },
};

export const hasModel = (id) => !!MODELS[id];
export const modelAction = (id) => (MODELS[id] ? MODELS[id].action : null);

export function createViewer({ mobile = false, reducedMotion = false } = {}) {
  let renderer;
  const canvas = document.createElement('canvas');
  canvas.className = 'ph-3d'; canvas.setAttribute('aria-hidden', 'true');
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); } catch (err) { return null; }
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const dpr = Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(24, 2 / 3, 0.1, 50);
  // luce d'ambiente vera: una stanza con pannelli luminosi, filtrata una volta sola
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; pmrem.dispose();
  scene.environmentIntensity = 0.85;
  const sun = new THREE.DirectionalLight(0xfff6ea, 2.1); sun.position.set(-1.3, 5.6, 2.3); scene.add(sun);
  sun.castShadow = true; sun.shadow.mapSize.setScalar(mobile ? 512 : 1024); sun.shadow.radius = 7; sun.shadow.bias = -0.0015; sun.shadow.normalBias = 0.02;
  Object.assign(sun.shadow.camera, { left: -2.4, right: 2.4, top: 2.4, bottom: -2.4, near: 0.5, far: 14 }); sun.shadow.camera.updateProjectionMatrix();
  const pivot = new THREE.Group(); scene.add(pivot);
  // terra invisibile che riceve solo l'ombra proiettata, più una macchia morbida dove l'oggetto tocca il piano
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.ShadowMaterial({ color: 0x000000, opacity: 0.3 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(1, 48), new THREE.MeshBasicMaterial({ color: 0x000000, map: blobTexture([[0, 0.85], [0.55, 0.5], [1, 0]]), transparent: true, opacity: 0.5, depthWrite: false, toneMapped: false }));
  shadow.rotation.x = -Math.PI / 2; scene.add(shadow);

  const built = {};
  const V = { id: null, host: null, yaw: 0.5, vel: 0, pitch: 0.2, pitchT: 0.2, zoom: 0, zoomT: 0, cut: 0, cutT: 0, cutDrawn: -1, state: false, dragging: false, dirty: true, w: 0, h: 0, scrollYaw: 0 };

  function get(id) {
    if (built[id]) return built[id];
    const def = MODELS[id], b = def.build();
    const o = { def, root: new THREE.Group(), b };
    if (b.group) o.root.add(b.group);
    else {
      o.lathe = new THREE.Mesh(new THREE.BufferGeometry(), b.mat); o.root.add(o.lathe);
      const shape = new THREE.Shape(b.prof.map(([x, y]) => new THREE.Vector2(x, y)));
      const capGeo = new THREE.ShapeGeometry(shape);
      const capMat = new THREE.MeshStandardMaterial({ color: b.cap, roughness: 0.85, side: THREE.DoubleSide });
      o.caps = [new THREE.Mesh(capGeo, capMat), new THREE.Mesh(capGeo, capMat)];
      o.caps.forEach((c) => { c.visible = false; o.root.add(c); });
      b.extras.forEach((e) => o.root.add(e));
    }
    const s = def.height / b.total;
    o.root.scale.setScalar(s);
    o.root.traverse((m) => { if (m.isMesh && !m.userData.noShadow) m.castShadow = true; });
    o.radius = (b.prof ? Math.max(...b.prof.map((p) => p[0])) : 0.96) * s;
    built[id] = o;
    return o;
  }

  /** Rigenera il solido con l'angolo aperto dalla sezione (0 = intero). */
  const SEG = 96, tmp = new THREE.Vector3();
  function drawLathe(o, cut) {
    if (!o.lathe) return;
    const open = cut * TAU * 0.4, start = open / 2, len = TAU - open;
    const geo = new THREE.LatheGeometry(o.b.prof.map(([x, y]) => new THREE.Vector2(x, y)), SEG, start, len);
    if (o.b.wobble) {
      // tornito a mano: il raggio non è mai perfettamente tondo
      const p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), z = p.getZ(i), y = p.getY(i), a = Math.atan2(x, z);
        const k = 1 + o.b.wobble * Math.sin(a * 2 + y * 2.4) + o.b.wobble * 0.5 * Math.sin(a * 5 - y * 4);
        p.setX(i, x * k); p.setZ(i, z * k);
      }
      geo.computeVertexNormals();
      if (open === 0) {
        // la prima e l'ultima colonna coincidono: le normali vanno mediate, altrimenti si vede la cucitura
        const nrm = geo.attributes.normal, m = o.b.prof.length;
        for (let j = 0; j < m; j++) {
          const a = j, b = SEG * m + j;
          tmp.set(nrm.getX(a) + nrm.getX(b), nrm.getY(a) + nrm.getY(b), nrm.getZ(a) + nrm.getZ(b)).normalize();
          nrm.setXYZ(a, tmp.x, tmp.y, tmp.z); nrm.setXYZ(b, tmp.x, tmp.y, tmp.z);
        }
      }
    }
    o.lathe.geometry.dispose(); o.lathe.geometry = geo;
    o.caps.forEach((c, i) => { c.visible = cut > 0.002; c.rotation.y = (i ? start + len : start) - Math.PI / 2; });
  }

  function resize() {
    if (!V.host) return;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h || (w === V.w && h === V.h)) return;
    V.w = w; V.h = h;
    renderer.setPixelRatio(dpr); renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    V.dirty = true;
  }

  // trascinamento: gira (orizzontale) e inclina (verticale, solo col mouse per non rubare lo scroll al dito)
  let drag = null;
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button > 0) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), moved: false, mouse: e.pointerType === 'mouse' };
  });
  window.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y, now = performance.now();
    if (!drag.moved && Math.abs(dx) < 5 && Math.abs(dy) < 5) return;
    if (!drag.moved) { drag.moved = true; V.dragging = true; try { canvas.setPointerCapture(drag.id); } catch (err) { /* già rilasciato */ } canvas.classList.add('is-dragging'); }
    const k = 5.5 / Math.max(200, V.w);
    V.yaw += dx * k; V.vel = lerp(V.vel, dx * k / Math.max(1, now - drag.t) * 1000, 0.5);
    if (drag.mouse) V.pitchT = clamp(V.pitchT + dy * 0.004, -0.5, 1.05);
    drag.x = e.clientX; drag.y = e.clientY; drag.t = now;
  }, { passive: true });
  const end = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    if (performance.now() - drag.t > 90) V.vel = 0;
    drag = null; V.dragging = false; canvas.classList.remove('is-dragging');
  };
  window.addEventListener('pointerup', end); window.addEventListener('pointercancel', end);

  return {
    canvas,
    get id() { return V.id; },
    get state() { return V.state; },
    get zoomed() { return V.zoomT > 0.5; },
    /** Monta l'oggetto nella cornice indicata (il canvas viene spostato lì). */
    show(id, host, shade) {
      if (!MODELS[id]) return false;
      pivot.clear();
      const o = get(id);
      V.id = id; V.host = host; V.w = 0;
      V.cut = V.cutT = 0; V.cutDrawn = -1; V.zoom = V.zoomT = 0; V.state = false; V.pitchT = id === 'conca' ? 0.5 : 0.16; V.pitch = V.pitchT + 0.5; V.vel = reducedMotion ? 0 : 5;
      if (o.b.toggle) o.b.toggle(false);
      pivot.add(o.root);
      shadow.material.color.set(shade || '#000000').multiplyScalar(0.3); ground.material.color.copy(shadow.material.color);
      shadow.scale.set(o.radius * 1.35, o.radius * 1.35, 1);
      host.appendChild(canvas);
      V.dirty = true;
      return true;
    },
    hide() { if (canvas.parentNode) canvas.parentNode.removeChild(canvas); V.host = null; V.id = null; },
    /** Azione dell'oggetto: sezione per vaso e ciotola, interruttore per la lampada. Restituisce il nuovo stato. */
    toggle() {
      if (!V.id) return false;
      V.state = !V.state;
      const o = built[V.id];
      if (o.b.toggle) o.b.toggle(V.state); else V.cutT = V.state ? 1 : 0;
      V.dirty = true;
      return V.state;
    },
    setZoom(on) { V.zoomT = on ? 1 : 0; V.dirty = true; },
    /** scroll: progresso 0..1 della scheda nel viewport (gira l'oggetto); inView: la cornice è sullo schermo. */
    tick(dt, inView, scroll = 0, pointer = null) {
      if (!V.id || !V.host || !inView) return;
      resize();
      if (!V.w) return;
      const o = built[V.id];
      const auto = reducedMotion || V.dragging || V.zoomT > 0.5 ? 0 : 0.28;
      V.vel = lerp(V.vel, auto, 1 - Math.exp(-dt * 2.2));
      V.yaw += V.vel * dt;
      const sy = scroll * 3.2;
      V.pitch = lerp(V.pitch, V.pitchT, 1 - Math.exp(-dt * 6));
      V.zoom = lerp(V.zoom, V.zoomT, 1 - Math.exp(-dt * 4));
      V.cut = lerp(V.cut, V.cutT, 1 - Math.exp(-dt * 5));
      if (Math.abs(V.cut - V.cutT) < 0.002) V.cut = V.cutT;
      if (o.lathe && Math.abs(V.cut - V.cutDrawn) > 0.001) { drawLathe(o, V.cut); V.cutDrawn = V.cut; }
      const moving = V.dirty || Math.abs(V.vel) > 0.002 || V.dragging || sy !== V.scrollYaw || Math.abs(V.pitch - V.pitchT) > 0.001 || Math.abs(V.zoom - V.zoomT) > 0.001 || V.cut !== V.cutT || (pointer && (Math.abs(pointer.sx - pointer.x) > 0.01 || Math.abs(pointer.sy - pointer.y) > 0.01));
      if (!moving) return;
      V.dirty = false; V.scrollYaw = sy;
      // con la sezione aperta il taglio resta rivolto a chi guarda
      const full = V.yaw + sy;
      o.root.rotation.y = lerp(full, Math.round(full / TAU) * TAU - 0.3, V.cut);
      const d = o.def.detail, z = V.zoom * V.zoom * (3 - 2 * V.zoom), k = o.def.height / o.b.total;
      const base = -o.def.height / 2 + o.def.y;
      pivot.position.y = base;
      shadow.position.set(o.radius * 0.06, base + 0.004, 0); ground.position.y = base + 0.002;
      const pitch = lerp(V.pitch + (pointer ? pointer.sy * 0.08 : 0), d.pitch, z);
      const dist = lerp(8.6 * (mobile ? (o.def.far || 1) : 1), d.dist * 2.4, z);
      const look = lerp(0, base + d.y * k, z);
      tmp.set((pointer ? pointer.sx * -0.25 : 0) * (1 - z), look + Math.sin(pitch) * dist, Math.cos(pitch) * dist);
      camera.position.copy(tmp);
      camera.lookAt(0, look, 0);
      renderer.render(scene, camera);
    },
  };
}
