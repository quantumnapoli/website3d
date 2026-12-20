// ROMBO — palcoscenico unico: renderer, luce d'ambiente, ombre, strada procedurale, galleria con scie di luce,
// pedana girevole del garage, cabina di verniciatura (maschera di vernice in una texture 3D) e numeri 3D a terra.
// Un solo canvas, render solo quando qualcosa cambia.
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { THREE, V, X, Y, Z, TAU, clamp, span, lathe, textGeo, contactTexture, sq } from './geo.js';

/* ───────── palcoscenico ───────── */
export function createStage(canvas, { mobile = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.85;
  pmrem.dispose();
  const camera = new THREE.PerspectiveCamera(28, 1, 0.05, 220);
  const key = new THREE.DirectionalLight(0xfff6ec, 2.6);
  key.castShadow = true;
  key.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048);
  key.shadow.bias = -0.0003; key.shadow.normalBias = 0.02;
  const sc = key.shadow.camera; sc.left = -1.8; sc.right = 1.8; sc.top = 1.8; sc.bottom = -1.8; sc.near = 0.5; sc.far = 12;
  key.shadow.radius = 5;
  const rim = new THREE.DirectionalLight(0xdfe8ff, 1.2);
  const hemi = new THREE.HemisphereLight(0xffffff, 0x3a3128, 0.35);
  scene.add(key, key.target, rim, rim.target, hemi);

  // terra: solo l'ombra (la pagina resta piatta sotto) + ombra di contatto sotto il mezzo
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.ShadowMaterial({ color: 0x000000, opacity: 0.26 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; ground.renderOrder = -2;
  scene.add(ground);
  const contact = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: contactTexture(), color: 0x000000, transparent: true, opacity: 0.5, depthWrite: false, toneMapped: false }));
  contact.rotation.x = -Math.PI / 2; contact.position.y = 0.002; contact.renderOrder = -1;
  scene.add(contact);

  const st = { renderer, scene, camera, key, rim, hemi, ground, contact, W: 1, H: 1, dirty: true, mobile };
  st.resize = () => {
    const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
    if (w === st.W && h === st.H) return;
    st.W = w; st.H = h;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    st.dirty = true;
  };
  /**
   * Camera orbitale: target, azimut (0 = dal lato destro del mezzo, +x davanti), elevazione, distanza, fov;
   * (sx, sy) sposta il soggetto sullo schermo in frazioni della larghezza/altezza.
   */
  st.cam = ({ tx = 0, ty = 0.55, tz = 0, az = 0.6, el = 0.18, dist = 4.6, fov = 28, sx = 0, sy = 0, roll = 0 }) => {
    camera.fov = fov;
    const ce = Math.cos(el);
    camera.position.set(tx + dist * Math.sin(az) * ce, ty + dist * Math.sin(el), tz + dist * Math.cos(az) * ce);
    camera.up.set(Math.sin(roll), Math.cos(roll), 0);
    camera.lookAt(tx, ty, tz);
    camera.setViewOffset(st.W, st.H, -sx * st.W, -sy * st.H, st.W, st.H);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  };
  st.project = (v, out = {}) => {
    const p = v.clone().project(camera);
    out.x = (p.x * 0.5 + 0.5) * st.W; out.y = (-p.y * 0.5 + 0.5) * st.H; out.z = p.z;
    return out;
  };
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  st.pick = (x, y, objs) => {
    ndc.set((x / st.W) * 2 - 1, -(y / st.H) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    return ray.intersectObjects(objs, false)[0] || null;
  };
  st.render = () => { st.dirty = false; renderer.render(scene, camera); };
  st.resize();
  return st;
}

/* ───────── strada: nastro procedurale che scorre e si piega ───────── */
const ROAD_Z = -1.8;        // il mezzo viaggia nella corsia destra: la mezzeria sta alla sua sinistra
export function createRoad() {
  const U = { uOff: { value: 0 }, uBend: { value: 0 }, uFade: { value: 1 }, uNight: { value: 0 }, uLamp: { value: 0 } };
  const geo = new THREE.PlaneGeometry(90, 7.6, 360, 8);
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, 0, ROAD_Z);
  const mat = new THREE.MeshStandardMaterial({ color: 0x3a3a3d, roughness: 0.92, metalness: 0, transparent: true });
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uBend; varying vec3 vRoad;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRoad = transformed;\ntransformed.z += uBend * transformed.x * transformed.x;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform float uOff, uFade, uNight, uLamp; varying vec3 vRoad;
        float rh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        {
          float u = vRoad.x + uOff, z = vRoad.z - (${ROAD_Z.toFixed(2)});
          vec3 asph = vec3(0.075, 0.075, 0.08) * (0.8 + 0.4 * rh(floor(vec2(u, z) * 90.0)));
          float dash = step(abs(z), 0.07) * step(fract(u / 6.0), 0.5);
          float edge = step(abs(abs(z) - 3.35), 0.07);
          float shoulder = step(3.6, abs(z));
          vec3 c = mix(asph, vec3(0.8, 0.78, 0.74), max(dash, edge));
          c = mix(c, vec3(0.42, 0.38, 0.32) * (0.8 + 0.4 * rh(floor(vec2(u, z) * 40.0))), shoulder);
          // pozze di luce delle lampade della galleria
          float pool = pow(max(0.0, cos((u / 7.0) * 6.2831)), 6.0) * uLamp;
          c *= 1.0 + pool * 1.6;
          diffuseColor.rgb = c;
          float far = smoothstep(42.0, 18.0, abs(vRoad.x));
          diffuseColor.a = far * uFade;
        }`);
  };
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.renderOrder = -3;
  // paletti a bordo strada (due file), riflettori arancio
  const postG = new THREE.CylinderGeometry(0.06, 0.07, 1, 8); postG.translate(0, 0.5, 0);
  const postM = new THREE.MeshStandardMaterial({ color: 0xf1ede4, roughness: 0.6 });
  const n = 26, posts = new THREE.InstancedMesh(postG, postM, n * 2);
  posts.castShadow = true;
  const band = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.066, 0.066, 0.16, 8), new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.5, emissive: 0x000000 }), n * 2);
  const refl = new THREE.InstancedMesh(new THREE.BoxGeometry(0.02, 0.1, 0.05), new THREE.MeshStandardMaterial({ color: 0xff8a1c, emissive: 0xff6a00, emissiveIntensity: 0.4 }), n * 2);
  const group = new THREE.Group();
  group.add(mesh, posts, band, refl);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), p = V(), s = V(1, 1, 1);
  const road = { group, U, mesh, posts };
  road.update = (off, bend, fade = 1, postK = 1) => {
    U.uOff.value = off; U.uBend.value = bend; U.uFade.value = fade;
    const sp = 5;
    for (let side = 0; side < 2; side++) for (let i = 0; i < n; i++) {
      let x = ((i * sp - off) % (n * sp) + n * sp) % (n * sp) - (n * sp) / 2;
      const z = (side ? ROAD_Z - 4.1 : ROAD_Z + 4.1) + bend * x * x;
      const k = side ? clamp(1 - Math.abs(x) / 55) * fade * postK : 0;
      p.set(x, 0, z); s.set(1, 0.9 * k + 0.001, 1);
      posts.setMatrixAt(side * n + i, m4.compose(p, q, s));
      p.y = 0.68 * k; s.set(1, 1, 1);
      band.setMatrixAt(side * n + i, m4.compose(p, q, s.set(1, k + 0.001, 1)));
      p.y = 0.56 * k; p.z += side ? 0.07 : -0.07;
      refl.setMatrixAt(side * n + i, m4.compose(p, q, s.set(1, k + 0.001, 1)));
    }
    posts.instanceMatrix.needsUpdate = true; band.instanceMatrix.needsUpdate = true; refl.instanceMatrix.needsUpdate = true;
  };
  road.update(0, 0, 1);
  return road;
}

/* ───────── galleria: volta, portale piatto, lampade che diventano scie ───────── */
export function createTunnel() {
  const group = new THREE.Group();
  const R = 6.4, LEN = 240;
  const tube = new THREE.CylinderGeometry(R, R, LEN, 48, 1, true, 0, Math.PI);
  tube.rotateZ(Math.PI / 2);                     // asse lungo x
  tube.translate(LEN / 2, 0, ROAD_Z);
  const wallM = new THREE.MeshStandardMaterial({ color: 0x1c1d21, roughness: 0.85, side: THREE.BackSide, envMapIntensity: 0.25 });
  const tubeM = new THREE.Mesh(tube, wallM);
  group.add(tubeM);
  // fascia chiara sulle pareti (piastrelle) e marciapiede
  const bandG = new THREE.CylinderGeometry(R - 0.02, R - 0.02, LEN, 48, 1, true, 0.05, 0.45);
  bandG.rotateZ(Math.PI / 2); bandG.translate(LEN / 2, 0, ROAD_Z);
  const bandM = new THREE.MeshStandardMaterial({ color: 0x8f8a7e, roughness: 0.45, side: THREE.BackSide, envMapIntensity: 0.4 });
  group.add(new THREE.Mesh(bandG, bandM));
  const bandH = new THREE.CylinderGeometry(R - 0.02, R - 0.02, LEN, 48, 1, true, Math.PI - 0.5, 0.45);
  bandH.rotateZ(Math.PI / 2); bandH.translate(LEN / 2, 0, ROAD_Z);
  group.add(new THREE.Mesh(bandH, bandM));
  // portale: una montagna piatta con l'arco ritagliato (grafica, come il resto della pagina)
  const sh = new THREE.Shape();
  sh.moveTo(-30, 0); sh.lineTo(-30, 9); sh.lineTo(-12, 14); sh.lineTo(-4, 10.5); sh.lineTo(3, 16); sh.lineTo(14, 11); sh.lineTo(30, 13); sh.lineTo(30, 0);
  sh.lineTo(R + 0.6, 0); sh.absarc(0, 0, R + 0.6, 0, Math.PI, false); sh.lineTo(-30, 0);
  const portalG = new THREE.ShapeGeometry(sh, 24);
  portalG.rotateY(Math.PI / 2);                  // piano yz, rivolto verso -x (verso chi arriva)
  portalG.translate(0, 0, ROAD_Z);
  const portalM = new THREE.MeshStandardMaterial({ color: 0x24402f, roughness: 0.95, side: THREE.DoubleSide, envMapIntensity: 0.35 });
  const portal = new THREE.Mesh(portalG, portalM);
  group.add(portal);
  const archG = new THREE.TorusGeometry(R + 0.25, 0.32, 8, 48, Math.PI); archG.rotateY(Math.PI / 2); archG.translate(0, 0, ROAD_Z);
  group.add(new THREE.Mesh(archG, new THREE.MeshStandardMaterial({ color: 0xc9c1ae, roughness: 0.7 })));
  // lampade sulla volta: rettangoli emissivi che con la velocità si allungano in scie
  const lampM = new THREE.MeshBasicMaterial({ color: 0xffd9a0, toneMapped: false });
  const n = 40, lamps = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.11, 0.11), lampM, n * 2);
  group.add(lamps);
  // scie dei fari delle auto nell'altra corsia e del fanalino del mezzo
  const streakTex = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 8; const x = c.getContext('2d'); const g = x.createLinearGradient(0, 0, 256, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.85, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(255,255,255,1)'); x.fillStyle = g; x.fillRect(0, 0, 256, 8); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const streakM = (col) => new THREE.MeshBasicMaterial({ map: streakTex, color: col, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
  const cars = [];
  for (let i = 0; i < 6; i++) {
    const g = new THREE.Group();
    const w = streakM(i % 2 ? 0xfff2d6 : 0xffe7b8);
    for (const dz of [-0.7, 0.7]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.07), w); m.position.set(0, 0, dz); m.rotation.x = -Math.PI / 2 + 0.02; g.add(m); const m2 = m.clone(); m2.rotation.x = 0; m2.position.y = 0.0; g.add(m2); }
    g.position.set(0, 0.62, ROAD_Z - 1.9);
    g.userData.ph = i * 31.7;
    group.add(g); cars.push(g);
  }
  const trail = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.06), streakM(0xff2a14));
  trail.renderOrder = 5;
  const trailV = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.06), trail.material);
  trailV.rotation.x = Math.PI / 2;
  trail.add(trailV);
  const head = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.08), streakM(0xfff5e0));
  head.add(new THREE.Mesh(new THREE.PlaneGeometry(1, 0.08), head.material).rotateX(Math.PI / 2));
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), p = V(), s = V(1, 1, 1);
  const tun = { group, portal, lamps, cars, trail, head, wallM };
  /** x = posizione dell'imbocco rispetto al mezzo; off = strada percorsa; speed = velocità apparente (allunga le scie). */
  tun.update = (x, off, speed, bend) => {
    group.position.x = x;
    for (let side = 0; side < 2; side++) for (let i = 0; i < n; i++) {
      const lx = i * 6 + (side ? 3 : 0) + 2;
      const wx = x + lx;
      const len = 0.9 + speed * 3.2;
      p.set(lx, 3.3, ROAD_Z + (side ? -5.25 : 5.25) + bend * wx * wx);
      s.set(len, 1, 1);
      lamps.setMatrixAt(side * n + i, m4.compose(p, q, s));
    }
    lamps.instanceMatrix.needsUpdate = true;
    cars.forEach((c, i) => {
      const lx = ((((c.userData.ph + off * 2.2) % 120) + 120) % 120) - 40 - x;
      c.position.x = lx;
      c.position.z = ROAD_Z - 1.9 + bend * (lx + x) * (lx + x);
      c.scale.set(2 + speed * 7, 1, 1);
      c.visible = lx + x > -30 && lx + x < 40 && x < 30;
    });
  };
  return tun;
}

/* ───────── garage: pedana girevole in lamiera mandorlata ───────── */
function diamondPlate() {
  const W = 256, data = new Uint8Array(W * W * 4), h = new Float32Array(W * W);
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
    // due famiglie di losanghe incrociate
    const u = x / W * 8, v = y / W * 8, cu = Math.floor(u), cv = Math.floor(v);
    const fu = u - cu - 0.5, fv = v - cv - 0.5;
    const flip = (cu + cv) % 2 ? 1 : -1;
    const a = fu * 0.7 + flip * fv * 0.7, b = -flip * fu * 0.7 + fv * 0.7;
    const d = Math.max(0, 1 - (a * a) / 0.11 - (b * b) / 0.008);
    h[y * W + x] = d ** 0.6;
  }
  const at = (x, y) => h[((y + W) % W) * W + ((x + W) % W)];
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
    const nx = -(at(x + 1, y) - at(x - 1, y)) * 2.2, ny = -(at(x, y + 1) - at(x, y - 1)) * 2.2, l = Math.hypot(nx, ny, 1), i = (y * W + x) * 4;
    data[i] = (nx / l * 0.5 + 0.5) * 255; data[i + 1] = (ny / l * 0.5 + 0.5) * 255; data[i + 2] = (1 / l * 0.5 + 0.5) * 255; data[i + 3] = 255;
  }
  const t = new THREE.DataTexture(data, W, W); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3);
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}
export function createTurntable() {
  const group = new THREE.Group();
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.25, 0.05, 96, 1), [
    new THREE.MeshPhysicalMaterial({ color: 0x8d9095, metalness: 1, roughness: 0.42 }),
    new THREE.MeshPhysicalMaterial({ color: 0xc4c7cc, metalness: 1, roughness: 0.3, normalMap: diamondPlate(), normalScale: new THREE.Vector2(1.4, 1.4) }),
    new THREE.MeshPhysicalMaterial({ color: 0x8d9095, metalness: 1, roughness: 0.5 }),
  ]);
  // la geometria del cilindro ha uv già pronte per la mappa sul coperchio
  plate.position.y = -0.026; plate.receiveShadow = true;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.255, 0.018, 8, 96), new THREE.MeshStandardMaterial({ color: 0x111113, roughness: 0.8 }));
  ring.rotation.x = Math.PI / 2; ring.position.y = -0.004;
  const spin = new THREE.Group(); spin.add(plate, ring);
  // tacche sul bordo per leggere la rotazione
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * TAU, m = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.004, 0.012), new THREE.MeshStandardMaterial({ color: i % 6 ? 0x2a2b2e : 0xe8401c, roughness: 0.6 }));
    m.position.set(Math.cos(a) * 1.2, 0.0005, Math.sin(a) * 1.2); m.rotation.y = -a; spin.add(m);
  }
  const pitM = new THREE.MeshStandardMaterial({ color: 0x0d1020, roughness: 0.9, transparent: true, opacity: 0.55 });
  const pit = new THREE.Mesh(new THREE.RingGeometry(1.27, 1.45, 96), pitM);
  pit.rotation.x = -Math.PI / 2; pit.position.y = 0.001;
  group.add(spin, pit);
  // cono di luce dall'alto (finto volumetrico, additivo)
  const coneG = new THREE.CylinderGeometry(0.25, 1.6, 4.2, 48, 1, true); coneG.translate(0, 2.1, 0);
  const coneM = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uK: { value: 0 } },
    vertexShader: 'varying float vY; varying vec3 vN; varying vec3 vV; void main(){ vY = position.y / 4.2; vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform float uK; varying float vY; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(abs(dot(vN, vV)), 1.5); gl_FragColor = vec4(vec3(1.0, 0.95, 0.85), f * (1.0 - vY) * 0.22 * uK); }',
  });
  const cone = new THREE.Mesh(coneG, coneM);
  group.add(cone);
  return { group, spin, cone, coneM, pitM };
}

/* ───────── numeri 3D a terra (stalli dell'officina) ───────── */
export function createNumerals(mat) {
  const group = new THREE.Group();
  const items = [];
  for (let i = 1; i <= 7; i++) {
    const g = textGeo(String(i).padStart(2, '0'), 0.36, 0.05, { bevel: 0.08, spacing: 0.04 });
    const m = new THREE.Mesh(g, mat);
    m.castShadow = true; m.receiveShadow = true;
    const holder = new THREE.Group(); holder.add(m);
    m.position.y = 0.025 + 0.004;
    m.rotation.x = -Math.PI / 2;
    holder.visible = false;
    group.add(holder); items.push(holder);
  }
  return { group, items };
}

/* ───────── cabina di verniciatura: maschera e colore in una texture 3D ───────── */
export function createPaintVolume(vehicle, { mobile = false } = {}) {
  const box = new THREE.Box3();
  vehicle.root.updateMatrixWorld(true);
  const inv = vehicle.root.matrixWorld.clone().invert();
  for (const m of vehicle.paintMeshes) { const b = new THREE.Box3().setFromObject(m); b.applyMatrix4(inv); box.union(b); }
  box.expandByScalar(0.04);
  const size = box.getSize(V()), min = box.min.clone();
  // ~1 cm per voxel su desktop
  const res = mobile ? 0.016 : 0.011;
  const NX = Math.min(192, Math.ceil(size.x / res)), NY = Math.min(96, Math.ceil(size.y / res)), NZ = Math.min(64, Math.ceil(size.z / res));
  const data = new Uint8Array(NX * NY * NZ * 4);
  const tex = new THREE.Data3DTexture(data, NX, NY, NZ);
  tex.format = THREE.RGBAFormat; tex.type = THREE.UnsignedByteType;
  tex.minFilter = THREE.LinearFilter; tex.magFilter = THREE.LinearFilter;
  tex.wrapS = tex.wrapT = tex.wrapR = THREE.ClampToEdgeWrapping;
  tex.unpackAlignment = 1;
  tex.needsUpdate = true;
  const U = vehicle.paint.userData.U;
  U.uVol.value = tex; U.uBoxMin.value.copy(min); U.uBoxSize.value.copy(size);
  const vol = { tex, data, NX, NY, NZ, min, size, coverage: 0, dirty: false, drips: [], col: new THREE.Color() };
  const cell = V(size.x / NX, size.y / NY, size.z / NZ);
  let painted = 0;
  const total = NX * NY * NZ;
  /** Spruzzo in p (coordinate del mezzo): pennello gaussiano di raggio r. */
  vol.spray = (p, r, k, color) => {
    const c = vol.col.set(color);
    const R = r * 1.6;
    const x0 = Math.max(0, Math.floor((p.x - R - min.x) / cell.x)), x1 = Math.min(NX - 1, Math.ceil((p.x + R - min.x) / cell.x));
    const y0 = Math.max(0, Math.floor((p.y - R - min.y) / cell.y)), y1 = Math.min(NY - 1, Math.ceil((p.y + R - min.y) / cell.y));
    const z0 = Math.max(0, Math.floor((p.z - R - min.z) / cell.z)), z1 = Math.min(NZ - 1, Math.ceil((p.z + R - min.z) / cell.z));
    const cr = c.r * 255, cg = c.g * 255, cb = c.b * 255, ir2 = 1 / (r * r);
    let full = false;
    for (let z = z0; z <= z1; z++) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const dx = min.x + (x + 0.5) * cell.x - p.x, dy = min.y + (y + 0.5) * cell.y - p.y, dz = min.z + (z + 0.5) * cell.z - p.z;
      const w = Math.exp(-(dx * dx + dy * dy + dz * dz) * ir2 * 1.6) * k;
      if (w < 0.004) continue;
      const i = ((z * NY + y) * NX + x) * 4;
      const a = data[i + 3] / 255;
      const na = Math.min(1, a + w * (1.05 - a));
      const t = Math.min(1, w * 1.4);
      data[i] += (cr - data[i]) * t; data[i + 1] += (cg - data[i + 1]) * t; data[i + 2] += (cb - data[i + 2]) * t;
      if (a < 0.5 && na >= 0.5) painted++;
      data[i + 3] = na * 255;
      if (na > 0.97 && dx * dx + dy * dy + dz * dz < r * r * 0.1) full = true;
    }
    vol.dirty = true;
    return full;
  };
  /** Riempie tutto con un colore (fine dell'onda di verniciatura completa). */
  vol.fill = (color) => {
    const c = vol.col.set(color);
    for (let i = 0; i < data.length; i += 4) { data[i] = c.r * 255; data[i + 1] = c.g * 255; data[i + 2] = c.b * 255; data[i + 3] = 255; }
    vol.dirty = true;
  };
  vol.clear = () => { data.fill(0); painted = 0; vol.dirty = true; };
  vol.flush = () => { if (vol.dirty) { tex.needsUpdate = true; vol.dirty = false; return true; } return false; };
  vol.progress = () => painted;
  return vol;
}
