// FORMA — la stanza bianca in Three.js.
// Primitive bianche (cubo, cilindro, sfera) emergono dal pavimento, cambiano pelle (shader di "rivelazione"
// che fa salire la materia dal basso con un bordo irregolare) e si modellano in arredi:
// cilindro → tavolo Soglia, cubo → poltrona Nido (telaio in rovere + cuscini in bouclé che si arrotondano
// con morph target), filo di bronzo → lampada Meridiana, sfera → globo di vetro. Poi la stanza si scalda.
import { THREE, gsap, particles } from './_shared/engine/core.js';

const BLANK = '#F4F0EA';
const AVG = { marmo: '#DCCDB5', legno: '#B88A5E', tessuto: '#B07148', metallo: '#A07A48', vetro: '#7F766B' };

/** Materiale con uniform uReveal: 0 = gesso bianco, 1 = materia piena. La materia sale dal basso. */
export function revealMaterial(Type, params, minY = -0.5, maxY = 0.5) {
  const m = new Type(params);
  const u = {
    uReveal: { value: 0 },
    uBlank: { value: new THREE.Color(BLANK) },
    uMinY: { value: minY },
    uMaxY: { value: maxY },
    uNF: { value: 1 },
  };
  m.userData.u = u;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = 'varying vec3 vRP;\n' + sh.vertexShader.replace(
      '#include <project_vertex>', 'vRP = transformed;\n#include <project_vertex>');
    sh.fragmentShader = 'varying vec3 vRP;\nuniform float uReveal;\nuniform vec3 uBlank;\nuniform float uMinY;\nuniform float uMaxY;\nuniform float uNF;\nfloat rvF = 1.0;\n' +
      sh.fragmentShader
        .replace('#include <map_fragment>', `#include <map_fragment>
          float rt = clamp((vRP.y - uMinY) / (uMaxY - uMinY), 0.0, 1.0);
          vec3 nP = vRP * uNF;
          float rn = sin(nP.x * 21.0 + nP.z * 13.0) * 0.5 + sin(nP.x * 6.0 - nP.z * 9.0 + nP.y * 11.0) * 0.5;
          rvF = smoothstep(rt - 0.05, rt + 0.05, uReveal * 1.3 - 0.15 + rn * 0.1);
          diffuseColor.rgb = mix(uBlank, diffuseColor.rgb, rvF);
          diffuseColor.a = mix(1.0, diffuseColor.a, rvF);`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(0.82, roughnessFactor, rvF);')
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = mix(0.0, metalnessFactor, rvF);');
  };
  return m;
}

/** Box con morph target verso la versione arrotondata (raggio r): spigolo vivo → cuscino. */
export function roundBox(w, h, d, r, seg = 10) {
  const g = new THREE.BoxGeometry(w, h, d, seg, seg, seg);
  const p = g.attributes.position, n = g.attributes.normal;
  const tp = new Float32Array(p.count * 3), tn = new Float32Array(p.count * 3);
  r = Math.min(r, w / 2 - 1e-3, h / 2 - 1e-3, d / 2 - 1e-3);
  const hx = w / 2 - r, hy = h / 2 - r, hz = d / 2 - r;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const ix = Math.max(-hx, Math.min(hx, x)), iy = Math.max(-hy, Math.min(hy, y)), iz = Math.max(-hz, Math.min(hz, z));
    let dx = x - ix, dy = y - iy, dz = z - iz;
    const len = Math.hypot(dx, dy, dz);
    if (len > 1e-6) { dx /= len; dy /= len; dz /= len; } else { dx = n.getX(i); dy = n.getY(i); dz = n.getZ(i); }
    // leggero rigonfiamento al centro delle facce: il cuscino "respira"
    const bulge = 1 + 0.06 * (1 - Math.abs(x / (w / 2)) ** 2) * (1 - Math.abs(z / (d / 2)) ** 2) * (dy > 0.5 ? 1 : 0);
    tp[i * 3] = ix + dx * r; tp[i * 3 + 1] = (iy + dy * r) * bulge; tp[i * 3 + 2] = iz + dz * r;
    tn[i * 3] = dx; tn[i * 3 + 1] = dy; tn[i * 3 + 2] = dz;
  }
  g.morphAttributes.position = [new THREE.BufferAttribute(tp, 3)];
  g.morphAttributes.normal = [new THREE.BufferAttribute(tn, 3)];
  return g;
}

function archPath(PathType, cx, w, y0, hRect) {
  const r = w / 2;
  const p = new PathType();
  p.moveTo(cx - r, y0);
  p.lineTo(cx + r, y0);
  p.lineTo(cx + r, y0 + hRect);
  p.absarc(cx, y0 + hRect, r, 0, Math.PI, false);
  p.lineTo(cx - r, y0);
  return p;
}

export function buildScene(stage, { mobile, canvases, makeCanvas }) {
  const { scene, camera, renderer } = stage;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  // le ombre si ricalcolano solo quando la scena cambia (scroll o configuratore), non a ogni frame
  renderer.shadowMap.autoUpdate = false;
  let shadowDirty = 2, renderDirty = true, visible = false, idle = 0;
  const markDirty = () => { shadowDirty = 2; renderDirty = true; };

  const bg = new THREE.Color('#F2EDE5');
  scene.background = bg;
  scene.fog = new THREE.Fog(bg.clone(), 15, 34);

  const aniso = renderer.capabilities.getMaxAnisotropy(); // massima anisotropia disponibile
  const T = (cv, rx = 1, ry = rx) => {
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.anisotropy = aniso;
    return t;
  };
  const tex = {
    marmo: T(canvases.marmo, 1, 1), marmo2: T(canvases.marmo, 2, 1),
    legno: T(canvases.legno, 1, 1), tessuto: T(canvases.tessuto, 2, 2), metallo: T(canvases.metallo, 1, 1),
    parquet: T(makeCanvas.parquet(), 9, 7), rug: T(makeCanvas.rug(), 1, 1),
    garden: T(makeCanvas.garden(), 1, 1), sun: T(makeCanvas.sunpatch(), 1, 1),
  };
  tex.sun.wrapS = tex.sun.wrapT = THREE.ClampToEdgeWrapping;
  tex.garden.wrapS = tex.garden.wrapT = THREE.ClampToEdgeWrapping;

  // ---------- ambiente riflesso (PMREM da una stanza semplice con una finestra luminosa) ----------
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.add(new THREE.Mesh(new THREE.BoxGeometry(24, 10, 24), new THREE.MeshBasicMaterial({ color: '#E9E1D4', side: THREE.BackSide })));
  const envWin = new THREE.Mesh(new THREE.PlaneGeometry(5, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 4.6, 4) }));
  envWin.position.set(-5, 2, -11.9); envScene.add(envWin);
  const envFloor = new THREE.Mesh(new THREE.PlaneGeometry(24, 24), new THREE.MeshBasicMaterial({ color: '#B89A74' }));
  envFloor.rotation.x = -Math.PI / 2; envFloor.position.y = -4.9; envScene.add(envFloor);
  // riflessi solo sugli arredi (bronzo, vetro, pietra): il pavimento e le pareti, che coprono quasi tutto lo schermo, non pagano l'IBL
  const envTex = pmrem.fromScene(envScene, 0.04).texture;
  const withEnv = (m, k = 0.55) => { m.envMap = envTex; if (m.envMapIntensity === 1) m.envMapIntensity = k; return m; };

  // ---------- stanza ----------
  // intonaco opaco: Lambert basta ed è molto più leggero del PBR sui pixel che coprono quasi tutto lo schermo
  const wallMat = new THREE.MeshLambertMaterial({ color: '#F1ECE4' });
  const wallBack = new THREE.MeshLambertMaterial({ color: '#ECE6DC', side: THREE.BackSide });
  const nicheMat = new THREE.MeshLambertMaterial({ color: '#ECE6DC', side: THREE.BackSide });
  const hidden = new THREE.MeshBasicMaterial({ visible: false });

  const wallShape = new THREE.Shape();
  wallShape.moveTo(-14, 0); wallShape.lineTo(14, 0); wallShape.lineTo(14, 10); wallShape.lineTo(-14, 10); wallShape.lineTo(-14, 0);
  wallShape.holes.push(archPath(THREE.Path, -3.9, 1.7, 0, 2.7));
  wallShape.holes.push(archPath(THREE.Path, 3.7, 2.1, 0.8, 1.9));
  const wall = new THREE.Mesh(new THREE.ShapeGeometry(wallShape, 32), wallMat);
  wall.position.z = -4; wall.receiveShadow = true; scene.add(wall);

  // spessore della finestra (solo i fianchi) e nicchia scavata (fianchi + fondo)
  const ext = (shape, depth) => new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 32 });
  const winDepth = new THREE.Mesh(ext(archPath(THREE.Shape, -3.9, 1.7, 0, 2.7), 0.45), [hidden, wallBack]);
  winDepth.position.z = -4.45; winDepth.receiveShadow = true; scene.add(winDepth);
  const niche = new THREE.Mesh(ext(archPath(THREE.Shape, 3.7, 2.1, 0.8, 1.9), 0.6), nicheMat);
  niche.position.z = -4.6; niche.receiveShadow = true; scene.add(niche);
  // mensola della nicchia
  const ledge = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.8, 0.5), wallMat);
  ledge.position.set(3.7, 0.4, -3.75); ledge.castShadow = ledge.receiveShadow = true; scene.add(ledge);

  const gardenM = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 5.2), new THREE.MeshBasicMaterial({ map: tex.garden, toneMapped: false, fog: false }));
  gardenM.position.set(-3.9, 2.1, -6.5); scene.add(gardenM);

  const sideGeo = new THREE.PlaneGeometry(30, 10);
  const sideMat = new THREE.MeshLambertMaterial({ color: '#F1ECE4', emissive: '#6E6860' });
  const wl = new THREE.Mesh(sideGeo, sideMat); wl.rotation.y = Math.PI / 2; wl.position.set(-8, 5, 0); wl.receiveShadow = true; scene.add(wl);
  const wr = new THREE.Mesh(sideGeo, sideMat); wr.rotation.y = -Math.PI / 2; wr.position.set(8, 5, 0); wr.receiveShadow = true; scene.add(wr);

  // il pavimento è uno solo: il rovere si allarga dalla parete verso la camera con lo shader di rivelazione
  const floorMat = revealMaterial(THREE.MeshStandardMaterial, { map: tex.parquet, roughness: 0.62 }, 4.5, -10);
  floorMat.userData.u.uBlank.value.set('#F0EBE3');
  floorMat.userData.u.uNF.value = 0.12;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 30), floorMat);
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

  // macchie di sole (pavimento e parete)
  const sunMat = new THREE.MeshBasicMaterial({ map: tex.sun, color: '#FFE6C2', transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending });
  const sunFloor = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 5.6), sunMat);
  sunFloor.rotation.set(-Math.PI / 2, 0, 0.55); sunFloor.position.set(-3.3, 0.01, -2.2); sunFloor.scale.setScalar(0.8); scene.add(sunFloor);
  const sunWall = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 4.2), sunMat);
  sunWall.position.set(0.4, 2.7, -3.97); scene.add(sunWall);

  // ---------- luci ----------
  const hemi = new THREE.HemisphereLight('#FFFFFF', '#D8C7AB', 1.25);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight('#FFF5E6', 2.3);
  sun.position.set(-5, 7.5, 5.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 6, bottom: -4, near: 1, far: 26 });
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02; sun.shadow.radius = 5;
  scene.add(sun); scene.add(sun.target);
  const lampLight = new THREE.PointLight('#FFC27A', 0, 6, 1.5);
  scene.add(lampLight);

  // ---------- materiali ----------
  const glassParams = { color: '#6C6358', roughness: 0.06, metalness: 0, transparent: true, opacity: 0.38, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 2.2, specularIntensity: 1 };
  const M = {
    cylMarble: revealMaterial(THREE.MeshStandardMaterial, { map: tex.marmo, roughness: 0.45 }, -0.45, 0.45),
    table: revealMaterial(THREE.MeshStandardMaterial, { map: tex.marmo2, roughness: 0.45 }, -0.5, 0.5),
    cubeOak: revealMaterial(THREE.MeshStandardMaterial, { map: tex.legno, roughness: 0.6 }, -0.45, 0.45),
    oak: new THREE.MeshStandardMaterial({ map: tex.legno, roughness: 0.6 }),
    boucle: revealMaterial(THREE.MeshStandardMaterial, { map: tex.tessuto, bumpMap: tex.tessuto, bumpScale: 3, roughness: 1 }, -0.24, 0.24),
    bronze: new THREE.MeshStandardMaterial({ map: tex.metallo, metalness: 1, roughness: 0.34, envMapIntensity: 1.4 }),
    sphere: revealMaterial(THREE.MeshPhysicalMaterial, glassParams, -1, 1),
    vase: new THREE.MeshPhysicalMaterial(glassParams),
    rug: new THREE.MeshStandardMaterial({ map: tex.rug, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
  };
  M.table.userData.u.uReveal.value = 1;
  ['cylMarble', 'table', 'cubeOak', 'oak', 'boucle'].forEach((k) => withEnv(M[k]));
  withEnv(M.bronze); withEnv(M.sphere); withEnv(M.vase);

  const shadowy = (m) => { m.castShadow = true; m.receiveShadow = true; return m; };

  // ---------- poltrona Nido (dal cubo) ----------
  const chair = new THREE.Group();
  chair.position.set(-1.45, 0, 0.35);
  scene.add(chair);
  const cube = shadowy(new THREE.Mesh(roundBox(0.9, 0.9, 0.9, 0.06, 4), M.cubeOak));
  cube.position.set(0, -0.5, 0);
  chair.add(cube);

  const frameSpec = [
    { w: 0.13, h: 0.56, d: 0.86, p: [-0.52, 0.28, 0], k: 1 },
    { w: 0.13, h: 0.56, d: 0.86, p: [0.52, 0.28, 0], k: 0.985 },
    { w: 0.92, h: 0.1, d: 0.74, p: [0, 0.17, 0.02], k: 0.97 },
  ];
  const frame = frameSpec.map((s) => {
    const m = shadowy(new THREE.Mesh(roundBox(s.w, s.h, s.d, 0.045, 6), M.oak));
    m.morphTargetInfluences[0] = 1;
    m.position.set(0, 0.45, 0);
    m.scale.set((0.9 / s.w) * s.k, (0.9 / s.h) * s.k, (0.9 / s.d) * s.k);
    m.visible = false;
    m.userData.final = s;
    chair.add(m);
    return m;
  });

  const cushSpec = [
    { w: 0.94, h: 0.25, d: 0.8, r: 0.12, p: [0, 0.345, 0.05], rx: 0 },
    { w: 0.94, h: 0.48, d: 0.27, r: 0.13, p: [0, 0.64, -0.3], rx: -0.14 },
    { w: 0.27, h: 0.29, d: 0.88, r: 0.135, p: [-0.53, 0.69, 0], rx: 0 },
    { w: 0.27, h: 0.29, d: 0.88, r: 0.135, p: [0.53, 0.69, 0], rx: 0 },
  ];
  const cushions = cushSpec.map((s) => {
    const m = shadowy(new THREE.Mesh(roundBox(s.w, s.h, s.d, s.r, 10), M.boucle));
    m.position.set(...s.p);
    m.rotation.x = s.rx;
    m.scale.setScalar(0.18);
    m.visible = false;
    chair.add(m);
    return m;
  });

  // ---------- tavolo Soglia (dal cilindro) ----------
  const table = new THREE.Group();
  table.position.set(1.15, 0, 0.35);
  scene.add(table);
  const cyl = shadowy(new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.9, 72), M.cylMarble));
  cyl.position.y = -0.46;
  table.add(cyl);
  const unitCyl = new THREE.CylinderGeometry(1, 1, 1, 96);
  const top = shadowy(new THREE.Mesh(unitCyl, M.table));
  top.position.y = 0.675; top.scale.set(0.5, 0.45, 0.5); top.visible = false;
  const ped = shadowy(new THREE.Mesh(unitCyl, M.table));
  ped.position.y = 0.225; ped.scale.set(0.495, 0.45, 0.495); ped.visible = false;
  table.add(top, ped);
  const vasePts = [[0, 0], [0.09, 0], [0.16, 0.05], [0.19, 0.14], [0.16, 0.24], [0.075, 0.3], [0.06, 0.36], [0.075, 0.385]]
    .map(([x, y]) => new THREE.Vector2(x, y));
  const vase = new THREE.Mesh(new THREE.LatheGeometry(vasePts, 48), M.vase);
  vase.position.set(0.32, 0.55, -0.18); vase.scale.setScalar(0.001); vase.visible = false;
  table.add(vase);

  // ---------- lampada Meridiana (filo di bronzo che cresce) ----------
  const lamp = new THREE.Group();
  lamp.position.set(-3.2, 0, -0.65);
  scene.add(lamp);
  const lampBase = shadowy(new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.23, 0.035, 48), M.bronze));
  lampBase.position.y = 0.0175; lampBase.scale.set(0.001, 1, 0.001);
  lamp.add(lampBase);
  const curve = new THREE.CatmullRomCurve3([
    [0, 0.03, 0], [0, 0.9, 0], [0, 1.8, 0], [0.02, 2.04, 0], [0.14, 2.15, 0], [0.38, 2.16, 0], [0.55, 2.13, 0], [0.6, 2.04, 0],
  ].map((v) => new THREE.Vector3(...v)), false, 'centripetal');
  const TUB = 220, RAD = 10;
  const stem = shadowy(new THREE.Mesh(new THREE.TubeGeometry(curve, TUB, 0.017, RAD, false), M.bronze));
  stem.geometry.setDrawRange(0, 0);
  lamp.add(stem);
  const globePos = new THREE.Vector3(0.6, 1.86, 0).add(lamp.position);
  lampLight.position.copy(globePos);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.035, 16, 12), new THREE.MeshBasicMaterial({ color: '#FFE3B5', toneMapped: false }));
  bulb.position.copy(globePos); bulb.scale.setScalar(0.001);
  scene.add(bulb);

  // ---------- sfera → globo di vetro ----------
  const sphere = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 40), M.sphere);
  sphere.position.set(2.65, -0.32, 0.65); sphere.scale.setScalar(0.3);
  sphere.castShadow = true;
  scene.add(sphere);

  // ---------- tappeto che si srotola ----------
  const rugGeo = new THREE.PlaneGeometry(5.1, 2.9); rugGeo.translate(2.55, 0, 0);
  const rugM = new THREE.Mesh(rugGeo, M.rug);
  rugM.rotation.x = -Math.PI / 2; rugM.position.set(-2.45, 0.006, 0.55); rugM.scale.x = 0.001; rugM.receiveShadow = true;
  scene.add(rugM);

  // ---------- pulviscolo nella luce ----------
  const dust = particles({ count: mobile ? 45 : 140, spread: [9, 4.5, 6], size: mobile ? 0.03 : 0.024, color: 0xB8925E, opacity: 0.55 });
  dust.position.set(-0.6, 2.3, -0.5);
  scene.add(dust);

  // ---------- proxy animati dalle timeline ----------
  const shots = {
    intro: { px: 0, py: 1.55, pz: 9.6, lx: 0, ly: 0.65, lz: 0 },
    marmo: { px: 2.7, py: 1.65, pz: 4.8, lx: 1.05, ly: 0.35, lz: 0.2 },
    legno: { px: -0.2, py: 1.55, pz: 4.5, lx: -1.45, ly: 0.45, lz: 0.2 },
    tessuto: { px: -0.75, py: 1.2, pz: 3.5, lx: -1.5, ly: 0.5, lz: 0.25 },
    metallo: { px: -1.75, py: 1.45, pz: 3.7, lx: -3.0, ly: 1.08, lz: -0.6 },
    vetro: { px: 0.7, py: 1.75, pz: 7.0, lx: -0.7, ly: 0.95, lz: -0.1 },
    final: { px: 0.2, py: 1.35, pz: 7.4, lx: -0.55, ly: 0.8, lz: 0 },
    cfgPoltrona: { px: -1.9, py: 1.6, pz: 5.0, lx: -0.55, ly: 0.45, lz: 0.3 },
    cfgTavolo: { px: 2.6, py: 2.0, pz: 4.7, lx: 0.55, ly: 0.32, lz: 0.3 },
  };
  const camM = { ...shots.intro };
  const camC = { ...shots.cfgPoltrona, yaw: 0 };
  const room = { warm: 0, niche: 0, floor: 0, lamp: 0, center: 0 };
  const grow = { lamp: 0, round: 0 };
  const vo = { x: 0, y: 0 };
  let mode = 'materia';

  // ---------- regia per frame ----------
  const cW = new THREE.Color('#F1ECE4'), cWarm = new THREE.Color('#F0E4D3');
  const cWB = new THREE.Color('#ECE6DC'), cTerra = new THREE.Color('#C4623F');
  const cBg = new THREE.Color('#F2EDE5'), cBgW = new THREE.Color('#EFE5D7');
  const cSun = new THREE.Color('#FFF5E6'), cSunW = new THREE.Color('#FFE6C4');
  const cG = new THREE.Color('#D8C7AB'), cGW = new THREE.Color('#D3BC9A');
  let lastRoom = '';
  let lastGrow = -1, lastRound = -1, lastCk = 0, lastRenderAt = 0, pr = renderer.getPixelRatio();
  const samples = [];

  const tmp = new THREE.Vector3();
  function frame_(t, dt, pointer) {
    const W = window.innerWidth, H = window.innerHeight, aspect = W / H;
    const P = mode === 'config' ? camC : camM;
    const mul = aspect < 0.8 ? (mode === 'config' ? 1.65 : 1.75) : aspect < 1.25 ? 1.3 : 1;
    let dx = (P.px - P.lx) * mul, dy = (P.py - P.ly) * mul, dz = (P.pz - P.lz) * mul;
    const yaw = (P.yaw || 0) + pointer.sx * 0.05;
    const cs = Math.cos(yaw), sn = Math.sin(yaw);
    const rx = dx * cs + dz * sn, rz = -dx * sn + dz * cs;
    camera.position.set(P.lx + rx, P.ly + dy + pointer.sy * 0.12, P.lz + rz);
    tmp.set(P.lx, P.ly, P.lz);
    camera.lookAt(tmp);
    const vk = mode === 'config' ? 1 : 1 - room.center;
    const ox = -vo.x * vk * W, oy = -vo.y * vk * H;
    if (Math.abs(ox) + Math.abs(oy) > 0.5) camera.setViewOffset(W, H, ox, oy, W, H);
    else if (camera.view && camera.view.enabled) camera.clearViewOffset();

    if (grow.lamp !== lastGrow) {
      lastGrow = grow.lamp;
      stem.geometry.setDrawRange(0, Math.round(grow.lamp * TUB) * RAD * 6);
    }
    if (grow.round !== lastRound) {
      lastRound = grow.round;
      cushions.forEach((c) => { c.morphTargetInfluences[0] = grow.round; });
    }
    const ck = camera.position.x * 7.1 + camera.position.y * 3.3 + camera.position.z * 1.7 + ox * 0.001 + oy * 0.0007;
    if (Math.abs(ck - lastCk) > 1e-5) { lastCk = ck; renderDirty = true; }
    const key = `${room.warm.toFixed(3)}|${room.niche.toFixed(3)}|${room.floor.toFixed(3)}|${room.lamp.toFixed(3)}`;
    if (key !== lastRoom) {
      lastRoom = key; renderDirty = true;
      const w = room.warm;
      wallMat.color.copy(cW).lerp(cWarm, w);
      wallBack.color.copy(cWB).lerp(cWarm, w);
      sideMat.color.copy(wallMat.color);
      nicheMat.color.copy(cWB).lerp(cTerra, room.niche);
      floorMat.userData.u.uReveal.value = room.floor;
      sun.color.copy(cSun).lerp(cSunW, w);
      sun.intensity = 2.3 + w * 0.15;
      hemi.groundColor.copy(cG).lerp(cGW, w);
      scene.background.copy(cBg).lerp(cBgW, w);
      scene.fog.color.copy(scene.background);
      sunMat.opacity = 0.22 + w * 0.18;
      lampLight.intensity = room.lamp * 2.6;
      bulb.scale.setScalar(Math.max(0.001, room.lamp));
    }
    if (shadowDirty > 0) { renderer.shadowMap.needsUpdate = true; shadowDirty--; renderDirty = true; }
    dust.rotation.y = t * 0.012;
    dust.position.y = 2.3 + Math.sin(t * 0.25) * 0.08;
    // risoluzione adattiva: se i frame renderizzati superano ~45 ms, si scende di densità (min 0.5×)
    const now = performance.now();
    if (visible && lastRenderAt) {
      samples.push(now - lastRenderAt);
      if (samples.length >= 6) {
        samples.sort((a, b) => a - b);
        if (samples[3] > 45 && pr > 0.5) { pr = Math.max(0.5, pr * 0.75); renderer.setPixelRatio(pr); renderer.setSize(W, H, false); renderDirty = true; }
        samples.length = 0;
      }
    }
    lastRenderAt = visible && renderDirty ? now : 0;
    // render a piena frequenza solo quando qualcosa cambia; da fermi basta un frame su tre (il pulviscolo è lentissimo)
    idle++;
    stage.setActive(visible && (renderDirty || idle % 3 === 0));
    renderDirty = false;
  }
  stage.onFrame(frame_);

  function onResize(w, h) {
    camera.fov = w / h < 0.8 ? 52 : w / h < 1.25 ? 44 : 35;
    camera.updateProjectionMatrix();
  }
  stage.onResize(onResize);
  onResize(window.innerWidth, window.innerHeight);

  // ---------- timeline della sezione Materia (q da 0 a 1) ----------
  function buildTimeline(tl, S) {
    const shotKeys = ['marmo', 'legno', 'tessuto', 'metallo', 'vetro'];
    // le primitive salgono dal pavimento
    tl.to(cube.position, { y: 0.45, duration: 0.06, ease: 'power2.out' }, 0.0);
    tl.to(cyl.position, { y: 0.45, duration: 0.06, ease: 'power2.out' }, 0.01);
    tl.to(sphere.position, { y: 0.3, duration: 0.055, ease: 'power2.out' }, 0.02);
    // camera
    shotKeys.forEach((k, i) => tl.to(camM, { ...shots[k], duration: 0.075, ease: 'power1.inOut' }, S[i] - 0.015));
    tl.to(camM, { ...shots.final, duration: 0.065, ease: 'power1.inOut' }, 0.93);
    tl.to(room, { center: 1, duration: 0.06, ease: 'power1.inOut' }, 0.93);

    // 1 · marmo: il cilindro si vena di travertino e diventa tavolo
    let s = S[0];
    tl.to(M.cylMarble.userData.u.uReveal, { value: 1, duration: 0.06, ease: 'none' }, s + 0.03);
    tl.set(cyl, { visible: false }, s + 0.095);
    tl.set([top, ped], { visible: true }, s + 0.095);
    tl.to(top.scale, { x: 1.15, y: 0.24, z: 1.15, duration: 0.07, ease: 'power2.inOut' }, s + 0.095);
    tl.to(top.position, { y: 0.43, duration: 0.07, ease: 'power2.inOut' }, s + 0.095);
    tl.to(ped.scale, { x: 0.72, y: 0.31, z: 0.72, duration: 0.07, ease: 'power2.inOut' }, s + 0.095);
    tl.to(ped.position, { y: 0.155, duration: 0.07, ease: 'power2.inOut' }, s + 0.095);

    // 2 · legno: il cubo diventa rovere e si apre nel telaio
    s = S[1];
    tl.to(M.cubeOak.userData.u.uReveal, { value: 1, duration: 0.055, ease: 'none' }, s + 0.03);
    tl.set(cube, { visible: false }, s + 0.09);
    tl.set(frame, { visible: true }, s + 0.09);
    frame.forEach((m) => {
      const f = m.userData.final;
      tl.to(m.scale, { x: 1, y: 1, z: 1, duration: 0.075, ease: 'power3.inOut' }, s + 0.09);
      tl.to(m.position, { x: f.p[0], y: f.p[1], z: f.p[2], duration: 0.075, ease: 'power3.inOut' }, s + 0.09);
    });
    tl.to(chair.rotation, { y: 0.32, duration: 0.08, ease: 'power2.inOut' }, s + 0.09);

    // 3 · tessuto: il bouclé si gonfia sulla struttura e si arrotonda
    s = S[2];
    tl.set(cushions, { visible: true }, s + 0.03);
    cushions.forEach((c, i) => tl.to(c.scale, { x: 1, y: 1, z: 1, duration: 0.09, ease: 'power2.out' }, s + 0.035 + i * 0.008));
    tl.to(grow, { round: 1, duration: 0.09, ease: 'power1.inOut' }, s + 0.05);
    tl.to(M.boucle.userData.u.uReveal, { value: 1, duration: 0.08, ease: 'none' }, s + 0.055);

    // 4 · metallo: il filo di bronzo cresce in lampada
    s = S[3];
    tl.to(lampBase.scale, { x: 1, z: 1, duration: 0.03, ease: 'power2.out' }, s + 0.03);
    tl.to(grow, { lamp: 1, duration: 0.11, ease: 'power1.inOut' }, s + 0.045);

    // 5 · vetro: la sfera si fa trasparente, vola sulla lampada; la stanza si scalda
    s = S[4];
    tl.to(M.sphere.userData.u.uReveal, { value: 1, duration: 0.05, ease: 'none' }, s + 0.02);
    tl.to(sphere.position, { x: globePos.x, z: globePos.z, duration: 0.075, ease: 'power2.inOut' }, s + 0.06);
    tl.to(sphere.position, { y: 2.5, duration: 0.04, ease: 'power2.out' }, s + 0.06);
    tl.to(sphere.position, { y: globePos.y, duration: 0.035, ease: 'power2.inOut' }, s + 0.1);
    tl.to(sphere.scale, { x: 0.2, y: 0.2, z: 0.2, duration: 0.075, ease: 'power2.inOut' }, s + 0.06);
    tl.set(vase, { visible: true }, s + 0.09);
    tl.to(vase.scale, { x: 1, y: 1, z: 1, duration: 0.05, ease: 'back.out(1.6)' }, s + 0.09);
    tl.to(room, { warm: 1, duration: 0.09, ease: 'none' }, s + 0.08);
    tl.to(room, { floor: 1, duration: 0.07, ease: 'none' }, s + 0.09);
    tl.to(room, { niche: 1, duration: 0.07, ease: 'none' }, s + 0.1);
    tl.to(rugM.scale, { x: 1, duration: 0.065, ease: 'power2.inOut' }, s + 0.1);
    tl.to(room, { lamp: 1, duration: 0.04, ease: 'none' }, s + 0.13);
  }

  // ---------- configuratore ----------
  const targets = { poltrona: cushions, tavolo: [top, ped] };
  const defaults = { poltrona: 'tessuto', tavolo: 'marmo' };
  const originals = new Map([...cushions.map((m) => [m, M.boucle]), [top, M.table], [ped, M.table]]);
  const cache = new Map();
  const factory = {
    marmo: (a, b) => revealMaterial(THREE.MeshStandardMaterial, { map: tex.marmo2, roughness: 0.45 }, a, b),
    legno: (a, b) => revealMaterial(THREE.MeshStandardMaterial, { map: tex.legno, roughness: 0.58 }, a, b),
    tessuto: (a, b) => revealMaterial(THREE.MeshStandardMaterial, { map: tex.tessuto, bumpMap: tex.tessuto, bumpScale: 3, roughness: 1 }, a, b),
    metallo: (a, b) => revealMaterial(THREE.MeshStandardMaterial, { map: tex.metallo, metalness: 1, roughness: 0.32, envMapIntensity: 1.5 }, a, b),
    vetro: (a, b) => revealMaterial(THREE.MeshPhysicalMaterial, { ...glassParams, opacity: 0.5 }, a, b),
  };

  function setMaterial(target, type, animate = true) {
    targets[target].forEach((mesh, i) => {
      const prev = mesh.userData.cfgType || defaults[target];
      const k = mesh.id + type;
      let mat = cache.get(k);
      if (!mat) {
        if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
        const bb = mesh.geometry.boundingBox;
        mat = withEnv(factory[type](bb.min.y, bb.max.y));
        cache.set(k, mat);
      }
      mat.userData.u.uBlank.value.set(AVG[prev]);
      mesh.material = mat;
      mesh.castShadow = type !== 'vetro';
      mesh.userData.cfgType = type;
      gsap.killTweensOf(mat.userData.u.uReveal);
      if (animate) {
        mat.userData.u.uReveal.value = 0;
        gsap.to(mat.userData.u.uReveal, { value: 1, duration: 1.3, ease: 'power2.inOut', delay: i * 0.07, onUpdate: markDirty });
      } else mat.userData.u.uReveal.value = 1;
    });
    if (animate) {
      const g = target === 'poltrona' ? chair : table;
      gsap.fromTo(g.position, { y: 0 }, { y: 0.04, duration: 0.35, ease: 'power2.out', yoyo: true, repeat: 1, onUpdate: markDirty });
    }
  }
  function restoreOriginals() {
    originals.forEach((mat, mesh) => { mesh.material = mat; mesh.castShadow = true; mesh.userData.cfgType = undefined; });
    markDirty();
  }

  return {
    shots, camM, camC, room, vo,
    setMode: (m) => { mode = m; markDirty(); },
    setVisible: (v) => { visible = v; markDirty(); },
    markDirty,
    buildTimeline, setMaterial, restoreOriginals,
  };
}
