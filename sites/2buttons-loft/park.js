// Il parco intorno al loft: il plastico non galleggia più nel vuoto, sta in mezzo a un giardino.
// Piazza in pietra chiara attorno alla pedana, prato fino all'orizzonte con colline basse, vialetti in ghiaia
// (un anello e quattro raggi), alberi (latifoglie e conifere, istanziati, mossi dal vento), siepi, aiuole con fiori
// nei colori dei due bottoni, panchine rivolte verso il loft, lampioni, cielo con nuvole e nebbia di distanza
// che fondono il prato col cielo: da nessuna inquadratura si vede il bordo del mondo.
// Dietro la parete di fondo, un'insegna 2Buttons su due montanti: il logo è un segnaposto (two dots + scritta),
// da sostituire col file definitivo del committente (vedi LOGO_URL).
import * as THREE from 'three';
import { rbox, cyl, sph, mk, group, canvasTex, rng, merge, at } from './clay.js';

// logo definitivo: quando il committente lo passa, metterlo in media/ e scrivere qui il percorso (png/webp/svg)
export const LOGO_URL = null;
export const PARK = { ground: -0.32, plaza: -0.3 };

const SKY_TOP = new THREE.Color('#7ea7ee'), SKY_HORIZON = new THREE.Color('#e4ebf5');

/* ---------------- texture ---------------- */
function grassTexture() {
  const R = rng(21);
  return canvasTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#8db36a'; ctx.fillRect(0, 0, w, h);
    // strisce del tosaerba, appena accennate
    for (let i = 0; i < 4; i++) { ctx.fillStyle = i % 2 ? 'rgba(255,255,235,0.035)' : 'rgba(30,60,20,0.035)'; ctx.fillRect(0, i * h / 4, w, h / 4); }
    for (let i = 0; i < 14000; i++) {
      const g = 140 + R() * 50;
      ctx.fillStyle = `rgba(${100 + R() * 40},${g},${70 + R() * 30},${0.2 + R() * 0.3})`;
      ctx.fillRect(R() * w, R() * h, 1 + R() * 1.5, 2 + R() * 4);
    }
    for (let i = 0; i < 60; i++) { ctx.fillStyle = `rgba(255,255,255,${R() * 0.5})`; ctx.beginPath(); ctx.arc(R() * w, R() * h, 1.2, 0, 7); ctx.fill(); }
  }, { repeat: [90, 90] });
}
function stoneTexture() {
  const R = rng(8);
  return canvasTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#bdb9b0'; ctx.fillRect(0, 0, w, h);
    const n = 4, s = w / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const v = 214 + R() * 16;
      ctx.fillStyle = `rgb(${v},${v - 3},${v - 9})`;
      const off = j % 2 ? s / 2 : 0;
      ctx.fillRect(((i * s + off) % w) + 3, j * s + 3, s - 6, s - 6);
      if (off) ctx.fillRect(-s / 2 + 3, j * s + 3, s - 6, s - 6);
      for (let k = 0; k < 80; k++) { ctx.fillStyle = `rgba(90,85,80,${R() * 0.08})`; ctx.fillRect(i * s + R() * s, j * s + R() * s, 2, 2); }
    }
  }, { repeat: [12, 12] });
}
function gravelTexture() {
  const R = rng(4);
  return canvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#d9cdb4'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 5000; i++) { const v = 170 + R() * 70; ctx.fillStyle = `rgba(${v},${v - 12},${v - 35},0.6)`; ctx.beginPath(); ctx.arc(R() * w, R() * h, 0.6 + R() * 1.4, 0, 7); ctx.fill(); }
  }, { repeat: [1, 1] });
}
// logo segnaposto: i due bottoni e la scritta, su fondo bianco
function logoTexture() {
  return canvasTex(2048, 640, (ctx, w, h) => {
    ctx.fillStyle = '#f7f6f2'; ctx.fillRect(0, 0, w, h);
    const r = h * 0.2, cy = h / 2;
    const ball = (x, c0, c1) => { const g = ctx.createRadialGradient(x - r * 0.3, cy - r * 0.35, r * 0.1, x, cy, r); g.addColorStop(0, c0); g.addColorStop(1, c1); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, cy, r, 0, 7); ctx.fill(); };
    ball(w * 0.13, '#ff8a92', '#d81b28');
    ball(w * 0.13 + r * 2.3, '#8fa7ff', '#2346e0');
    ctx.fillStyle = '#131317'; ctx.textBaseline = 'middle';
    ctx.font = `300 ${Math.round(h * 0.42)}px Gatega, system-ui, sans-serif`;
    ctx.fillText('2Buttons', w * 0.13 + r * 3.6, cy + h * 0.02);
  });
}

/* ---------------- elementi ---------------- */
function bench(M, wood) {
  const g = new THREE.Group();
  for (let i = 0; i < 3; i++) mk(rbox(1.6, 0.04, 0.11, 0.015, 2), wood, { parent: g, pos: [0, 0.45, -0.14 + i * 0.13] });
  for (let i = 0; i < 2; i++) mk(rbox(1.6, 0.1, 0.035, 0.015, 2), wood, { parent: g, pos: [0, 0.62 + i * 0.14, -0.24 - i * 0.03], rot: [-0.18, 0, 0] });
  for (const x of [-0.68, 0.68]) {
    mk(rbox(0.05, 0.45, 0.05, 0.012, 2), M.black, { parent: g, pos: [x, 0.225, 0.1] });
    mk(rbox(0.05, 0.84, 0.05, 0.012, 2), M.black, { parent: g, pos: [x, 0.42, -0.22], rot: [-0.18, 0, 0] });
    mk(rbox(0.05, 0.04, 0.42, 0.012, 2), M.black, { parent: g, pos: [x, 0.42, -0.04] });
    mk(rbox(0.05, 0.04, 0.36, 0.012, 2), M.black, { parent: g, pos: [x, 0.62, -0.02] });
  }
  return g;
}
function lampPost(M, globeMat) {
  const g = new THREE.Group();
  mk(cyl(0.12, 0.15, 0.18, 16), M.black, { parent: g, pos: [0, 0.09, 0] });
  mk(cyl(0.045, 0.06, 3.2, 14), M.black, { parent: g, pos: [0, 1.75, 0] });
  mk(cyl(0.1, 0.06, 0.12, 16), M.black, { parent: g, pos: [0, 3.38, 0] });
  mk(sph(0.2, 20, 14), globeMat, { parent: g, pos: [0, 3.62, 0], cast: false });
  mk(cyl(0.05, 0.09, 0.06, 14), M.black, { parent: g, pos: [0, 3.84, 0] });
  return g;
}

/* =========================== il parco =========================== */
export function buildPark({ scene, root, M, quality, outline }) {
  const park = group(root);
  const R = rng(77);
  const low = quality.tier === 'low';
  const lean = quality.tier !== 'high'; // telefono: stesso numero di alberi, ma prato e chiome con meno triangoli
  const G = PARK.ground;

  /* ---- cielo e nebbia: il prato sfuma nell'orizzonte ---- */
  scene.background = SKY_HORIZON.clone();
  scene.fog = new THREE.Fog(SKY_HORIZON.clone(), 34, 104);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { uTop: { value: SKY_TOP }, uHor: { value: SKY_HORIZON }, uTime: { value: 0 } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `
      uniform vec3 uTop, uHor; uniform float uTime; varying vec3 vP;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      float fbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 5; i++) { s += a * n(p); p *= 2.03; a *= .5; } return s; }
      void main(){
        float y = max(vP.y, 0.);
        vec3 c = mix(uHor, uTop, pow(y, .55));
        // nuvole morbide, proiettate sulla volta
        vec2 q = vP.xz / (vP.y + .25) * 1.6 + vec2(uTime * .006, 0.);
        float cl = smoothstep(.52, .78, fbm(q)) * smoothstep(.02, .25, y);
        c = mix(c, vec3(1.), cl * .85);
        gl_FragColor = vec4(c, 1.);
      }`,
  });
  // la volta segue la camera (resta sempre dentro il piano lontano della camera)
  const sky = mk(new THREE.SphereGeometry(100, 48, 24), skyMat, { parent: park, cast: false, receive: false, dynamic: true });
  sky.userData.noAO = true; sky.userData.buildKeep = true; sky.renderOrder = -10; sky.frustumCulled = false;
  sky.onBeforeRender = (r, sc, cam) => { sky.position.copy(cam.position); sky.updateMatrixWorld(); };

  /* ---- prato: piano grande con colline basse lontane ---- */
  const lawnGeo = new THREE.PlaneGeometry(300, 300, low ? 80 : lean ? 112 : 160, low ? 80 : lean ? 112 : 160);
  lawnGeo.rotateX(-Math.PI / 2);
  {
    const p = lawnGeo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z);
      const k = THREE.MathUtils.smoothstep(r, 34, 95);
      const hill = (Math.sin(x * 0.045 + 1.3) * Math.cos(z * 0.05 - 0.4) * 0.5 + 0.5) * 7 + Math.sin(x * 0.11 + z * 0.07) * 1.4;
      p.setY(i, k * hill);
    }
    lawnGeo.computeVertexNormals();
  }
  const grass = new THREE.MeshStandardMaterial({ map: grassTexture(), roughness: 0.96, color: '#ffffff' });
  const lawn = mk(lawnGeo, grass, { parent: park, pos: [0, G, 0], cast: false, dynamic: true });
  lawn.userData.noAO = true;
  lawn.userData.build = 'lawn'; // nell'intro il prato si allarga dal centro

  /* ---- piazza in pietra attorno alla pedana ---- */
  const off = 2.4;
  const plazaShape = new THREE.Shape();
  outline.forEach(([x, z], i) => { const l = Math.hypot(x, z), k = (l + off) / l; (i ? plazaShape.lineTo(x * k, -z * k) : plazaShape.moveTo(x * k, -z * k)); });
  plazaShape.closePath();
  const plazaGeo = new THREE.ShapeGeometry(plazaShape, 4); plazaGeo.rotateX(-Math.PI / 2);
  { const p = plazaGeo.attributes.position, uv = plazaGeo.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 24, p.getZ(i) / 24); }
  const stone = new THREE.MeshStandardMaterial({ map: stoneTexture(), roughness: 0.82, color: '#ffffff' });
  mk(plazaGeo, stone, { parent: park, pos: [0, PARK.plaza, 0], cast: false }).userData.build = 'plaza';
  // cordolo della piazza
  {
    const pts = outline.map(([x, z]) => { const l = Math.hypot(x, z), k = (l + off) / l; return new THREE.Vector3(x * k, PARK.plaza + 0.03, z * k); });
    const curve = new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.02);
    mk(new THREE.TubeGeometry(curve, 160, 0.06, 6, true), M.white, { parent: park, cast: false }).userData.build = 'plaza';
  }

  /* ---- vialetti in ghiaia: un anello e quattro raggi ---- */
  const gravel = new THREE.MeshStandardMaterial({ map: gravelTexture(), roughness: 0.95, color: '#ffffff' });
  gravel.map.wrapS = gravel.map.wrapT = THREE.RepeatWrapping; gravel.map.repeat.set(40, 40);
  const RING = 17.5;
  const ring = new THREE.RingGeometry(RING - 1.1, RING + 1.1, 128, 1); ring.rotateX(-Math.PI / 2);
  { const p = ring.attributes.position, uv = ring.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 30, p.getZ(i) / 30); }
  mk(ring, gravel, { parent: park, pos: [0, G + 0.012, 0], cast: false }).userData.build = 'lawn';
  const spokes = [];
  for (const a of [Math.PI * 0.25, Math.PI * 0.75, Math.PI * 1.25, Math.PI * 1.75]) {
    const len = RING - 9.5;
    const g = new THREE.PlaneGeometry(1.8, len).rotateX(-Math.PI / 2).translate(0, 0, -(9.5 + len / 2)).rotateY(-a + Math.PI / 2);
    const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 30, p.getZ(i) / 30);
    spokes.push(g);
  }
  mk(merge(spokes), gravel, { parent: park, pos: [0, G + 0.011, 0], cast: false }).userData.build = 'lawn';

  /* ---- alberi istanziati ---- */
  const trees = [];
  const spot = (x, z) => {
    const r = Math.hypot(x, z);
    if (r < 13) return false;
    if (Math.abs(r - RING) < 2.4) return false; // non sull'anello
    if (z > 4 && Math.abs(x) < 11 && r < 30) return false; // davanti al loft resta libero (vista dalla camera)
    if (z < -6 && Math.abs(x) < 6.5 && r < 15) return false; // l'insegna dietro la parete di fondo
    for (const t of trees) if ((t.x - x) ** 2 + (t.z - z) ** 2 < 6) return false;
    return true;
  };
  const target = low ? 90 : 170;
  for (let tries = 0; trees.length < target && tries < 6000; tries++) {
    const a = R() * Math.PI * 2, r = 13 + Math.pow(R(), 0.7) * 60;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (!spot(x, z)) continue;
    const kind = R() < 0.3 ? 'pine' : 'round';
    trees.push({ x, z, kind, s: 0.75 + R() * 0.6, ry: R() * 6.28, c: R() });
  }
  const bark = new THREE.MeshStandardMaterial({ color: '#7a5a43', roughness: 0.9 });
  const leaves = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.78, flatShading: false });
  // il vento: le chiome ondeggiano piano, ognuna con la sua fase
  const wind = { value: 0 };
  leaves.onBeforeCompile = (sh) => {
    sh.uniforms.uWind = wind;
    sh.vertexShader = 'uniform float uWind;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
      float ph = instanceMatrix[3].x * .37 + instanceMatrix[3].z * .23;
      float k = max(0., position.y) * .045;
      transformed.x += sin(uWind * 1.3 + ph) * k; transformed.z += cos(uWind * 1.1 + ph * 1.7) * k * .7;
      #endif`);
  };
  leaves.customProgramCacheKey = () => 'park-leaves';
  const blob = (r, x, y, z, s = [1, 1, 1]) => at(new THREE.IcosahedronGeometry(r, lean ? 2 : 3), [x, y, z], [0, 0, 0], s);
  const geo = {
    round: { trunk: at(cyl(0.16, 0.24, 2.4, 10), [0, 1.2, 0]), crown: merge([blob(1.5, 0, 3.4, 0, [1, 0.9, 1]), blob(1.1, 0.9, 3.0, 0.3), blob(1.05, -0.8, 3.1, -0.4), blob(0.95, 0.1, 4.3, 0.2)]) },
    pine: { trunk: at(cyl(0.12, 0.18, 1.6, 10), [0, 0.8, 0]), crown: merge([at(new THREE.ConeGeometry(1.4, 2.4, 14), [0, 2.3, 0]), at(new THREE.ConeGeometry(1.1, 2.0, 14), [0, 3.4, 0]), at(new THREE.ConeGeometry(0.75, 1.6, 14), [0, 4.4, 0])]) },
  };
  const greens = { round: ['#6f9f4e', '#80ad58', '#5f9046', '#93b865', '#557f42'], pine: ['#3f6f49', '#4a7a52', '#365f43'] };
  const mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), pos = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), col = new THREE.Color();
  for (const kind of ['round', 'pine']) {
    const list = trees.filter((t) => t.kind === kind);
    const tr = new THREE.InstancedMesh(geo[kind].trunk, bark, list.length);
    const cr = new THREE.InstancedMesh(geo[kind].crown, leaves, list.length);
    list.forEach((t, i) => {
      // i più vicini al loft e dentro l'ombra del sole sono un po' più piccoli: non coprono le pareti
      const y = G + (Math.hypot(t.x, t.z) > 34 ? THREE.MathUtils.smoothstep(Math.hypot(t.x, t.z), 34, 95) * 3 : 0);
      mtx.compose(pos.set(t.x, y, t.z), q.setFromAxisAngle(up, t.ry), sc.setScalar(t.s));
      tr.setMatrixAt(i, mtx); cr.setMatrixAt(i, mtx);
      const pal = greens[kind]; cr.setColorAt(i, col.set(pal[Math.floor(t.c * pal.length)]));
    });
    // fuori dal riquadro delle ombre del sole: non proiettano, ricevono la luce e basta
    tr.castShadow = false; cr.castShadow = false; tr.receiveShadow = false; cr.receiveShadow = false;
    park.add(tr, cr);
  }

  /* ---- siepi e aiuole lungo la piazza ---- */
  const hedgeMat = new THREE.MeshStandardMaterial({ color: '#5f8f4a', roughness: 0.88 });
  const hedges = [];
  const hedgeAt = (x, z, w, ry) => hedges.push(at(rbox(w, 0.85, 0.75, 0.12, 3), [x, G + 0.42, z], [0, ry, 0]));
  // siepi continue su retro e fianchi (il fronte resta aperto verso il prato); un varco sui vialetti
  hedgeAt(-8.6, -9.4, 12.6, 0); hedgeAt(7.6, -9.4, 10.6, 0);
  for (const x of [-14.95, 12.95]) { hedgeAt(x, -5.5, 7.6, Math.PI / 2); hedgeAt(x, 3.6, 5.8, Math.PI / 2); }
  mk(merge(hedges), hedgeMat, { parent: park }).userData.build = 'lawn'; // le siepi crescono col prato
  // fiori: rossi, blu, bianchi e gialli in aiuole tonde
  const flowerColors = ['#ff3b47', '#3461ff', '#ffffff', '#f2c230', '#ff9db8'];
  const beds = [[-13.2, 9.2], [12.2, 9.2], [-16.4, -11.2], [15.2, -10.8], [-6.5, 11.8], [6.5, 11.8]];
  const bedGeo = new THREE.CircleGeometry(1.5, 32).rotateX(-Math.PI / 2);
  const soil = new THREE.MeshStandardMaterial({ color: '#5b4231', roughness: 0.95 });
  const fl = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.08, 1), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.6 }), beds.length * 70);
  const fstem = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.12, 1), new THREE.MeshStandardMaterial({ color: '#4f8f37', roughness: 0.8 }), beds.length * 70);
  let n = 0;
  beds.forEach(([bx, bz], b) => {
    mk(bedGeo, soil, { parent: park, pos: [bx, G + 0.02, bz], cast: false });
    for (let i = 0; i < 70; i++) {
      const a = R() * 6.28, r = Math.sqrt(R()) * 1.35;
      const x = bx + Math.cos(a) * r, z = bz + Math.sin(a) * r, h = 0.18 + R() * 0.2;
      mtx.compose(pos.set(x, G + h, z), q.identity(), sc.setScalar(0.8 + R() * 0.6)); fl.setMatrixAt(n, mtx);
      fl.setColorAt(n, col.set(flowerColors[(b + Math.floor(R() * 2)) % flowerColors.length]));
      mtx.compose(pos.set(x, G + h * 0.45, z), q.identity(), sc.set(0.7, 1.4, 0.7)); fstem.setMatrixAt(n, mtx);
      n++;
    }
  });
  fl.castShadow = fstem.castShadow = false;
  park.add(fl, fstem);

  /* ---- panchine rivolte verso il loft, lampioni lungo l'anello ---- */
  const wood = new THREE.MeshStandardMaterial({ color: '#b07a4c', roughness: 0.7 });
  const globe = new THREE.MeshStandardMaterial({ color: '#fff7e6', emissive: '#ffe7b8', emissiveIntensity: 1.4, roughness: 0.3 });
  const benches = [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + 0.26;
    const r = RING - 1.75;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    const b = bench(M, wood); b.position.set(x, G, z);
    b.rotation.y = Math.atan2(-x, -z) + Math.PI; // lo schienale verso l'esterno: ci si siede guardando il loft
    park.add(b); benches.push(b);
  }
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const r = RING + 1.6;
    const lp = lampPost(M, globe); lp.position.set(Math.cos(a) * r, G, Math.sin(a) * r);
    park.add(lp);
  }

  /* ---- l'insegna 2Buttons dietro il loft ---- */
  const sign = group(park, [0, G, -8.4]);
  const SW = 7.2, SH = 2.1, SY = 5.4;
  for (const x of [-SW / 2 + 0.5, SW / 2 - 0.5]) {
    mk(rbox(0.22, SY + SH / 2, 0.22, 0.05, 3), M.black, { parent: sign, pos: [x, (SY + SH / 2) / 2, -0.05] });
    mk(cyl(0.3, 0.36, 0.25, 20), M.black, { parent: sign, pos: [x, 0.12, -0.05] });
  }
  mk(rbox(SW + 0.3, SH + 0.3, 0.22, 0.08, 4), M.black, { parent: sign, pos: [0, SY, -0.08] });
  const logoMat = new THREE.MeshBasicMaterial({ map: logoTexture(), toneMapped: false, color: new THREE.Color(1.05, 1.05, 1.05) });
  const logo = mk(new THREE.PlaneGeometry(SW, SH), logoMat, { parent: sign, pos: [0, SY, 0.04], cast: false, receive: false });
  logo.userData.noAO = true;
  // faretti dal basso sull'insegna
  for (const x of [-2.2, 0, 2.2]) mk(cyl(0.12, 0.16, 0.22, 14), M.black, { parent: sign, pos: [x, SY - SH / 2 - 0.4, 0.45], rot: [-0.5, 0, 0] });
  if (LOGO_URL) new THREE.TextureLoader().load(LOGO_URL, (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; logoMat.map = t; logoMat.needsUpdate = true; });

  return {
    group: park, sky, sign, logo, benches,
    update(t) { wind.value = t; skyMat.uniforms.uTime.value = t; },
  };
}
