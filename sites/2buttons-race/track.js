// Pista in Three.js a partire dal tracciato (track-data.js): mette insieme superfici (fx/surface.js), scenografia
// del kit Blender e alberi (scenery.js), muri con i pannelli LED del logo, rampa, portale con i cinque semafori,
// cartelloni e insegne dei box (track-ads.js).
import * as THREE from 'three';
import { ROAD_W, WALL_LAT, pointAt, RAMPS, PIT } from './track-data.js';
import { PIT_GARAGES, buildPitLane, buildAds, adKeepOut } from './track-ads.js';
import { setLamps, nearLamps } from './fx/globals.js';
import { buildSurfaces, surfaceUniforms } from './fx/surface.js';
import { buildScenery, buildTrees } from './scenery.js';

const WALL_H = 1.15;

export function buildTrack(scene, T, { mobile = false, logoImg = null, renderer } = {}) {
  const group = new THREE.Group();
  scene.add(group);
  const lamps = placeTowers(T);
  setLamps(lamps);
  group.add(buildSurfaces(T, lamps, renderer));
  const walls = buildWalls(T, logoImg);
  group.add(walls);
  RAMPS.forEach((r) => group.add(buildRamp(T, r, logoImg)));
  group.add(buildPitLane(T));
  const gantry = buildGantry(T, logoImg);
  group.add(gantry.group);
  const ads = buildAds(T, logoImg);
  group.add(ads);
  const scenery = buildScenery(T, lamps, { mobile });
  group.add(scenery.group);
  group.add(buildTrees(T, lamps, adKeepOut(T), clearance, { mobile }));
  const glows = towerGlows(lamps);
  group.add(glows.group);
  scene.fog = new THREE.FogExp2('#111727', 0.002);     // attiva la nebbia di fx/globals.js; colore e densità stanno lì

  return {
    group, lamps, scenery,
    setStartLights: gantry.set,
    /** cars: [{x, z, h, brake}]; lampK: quanto sono accesi i fari del mondo in corso */
    update(camera, cars, lampK = 1) {
      ads.userData.update(performance.now() / 1000);
      glows.set(lampK);
      const f = cars[0] || camera.position;
      nearLamps((camera.position.x + f.x) / 2, (camera.position.z + f.z) / 2);
      // le auto che non corrono finiscono lontanissime: niente fasci di luce
      const C = surfaceUniforms.uCars.value;
      for (let i = 0; i < 4; i++) {
        const c = cars[i];
        if (!c) { C.set([1e5, 1e5, 1, 0], i * 4); continue; }
        C.set([c.x, c.z, Math.cos(c.h), -Math.sin(c.h)], i * 4);
        surfaceUniforms.uBrake.value.setComponent(i, c.brakeLight || 0);
      }
    },
  };
}

// aloni dei fari sulle torri: piccoli sprite additivi, il grosso del bagliore lo fa la post-produzione
function towerGlows(lamps) {
  const group = new THREE.Group();
  const mat = new THREE.SpriteMaterial({ map: radialTexture(), color: new THREE.Color(1, 0.88, 0.7).multiplyScalar(1.6), transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  for (const l of lamps) { if (!l.k) continue; const s = new THREE.Sprite(mat); s.position.set(l.x, 30.6, l.z); s.scale.set(22, 15, 1); group.add(s); }
  return { group, set(k) { mat.opacity = 0.34 * k; } };
}

// ---------------------------------------------------------------------------------------------
// Torri dei fari: fuori dai muri, sul lato che resta lontano dagli altri tratti di pista
// ---------------------------------------------------------------------------------------------
function clearance(T, x, z) {
  let d = Infinity;
  for (let i = 0; i < T.N; i += 2) d = Math.min(d, Math.hypot(T.x[i] - x, T.z[i] - z));
  return d;
}

function placeTowers(T) {
  const out = [];
  const n = 14;
  const p = {};
  for (let k = 0; k < n; k++) {
    const s = (k + 0.5) * T.length / n;
    for (const side of [1, -1]) {
      pointAt(T, s, side * (WALL_LAT + 9), p);
      if (clearance(T, p.x, p.z) > WALL_LAT + 7) { out.push({ x: p.x, z: p.z, k: 1.15, s, side }); break; }
    }
  }
  while (out.length < n) out.push({ x: 0, z: 9999, k: 0 });
  return out.slice(0, n);
}

// ---------------------------------------------------------------------------------------------
// Muri: faccia verso la pista con i pannelli LED del logo, sopra e dietro cemento
// ---------------------------------------------------------------------------------------------
function adTexture(logoImg) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 128;
  const g = c.getContext('2d');
  const draw = () => {
    g.fillStyle = '#07080c'; g.fillRect(0, 0, 1024, 128);
    g.fillStyle = '#ff304f'; g.fillRect(0, 0, 1024, 8);
    g.fillStyle = '#2438d9'; g.fillRect(0, 120, 1024, 8);
    if (logoImg && logoImg.naturalWidth) {
      const h = 78, w = h * logoImg.naturalWidth / logoImg.naturalHeight;
      g.drawImage(logoImg, 512 - w / 2, 64 - h / 2, w, h);
    }
    // due pallini, come le due "o" del logo, ai lati del pannello
    [[150, '#ff304f'], [874, '#2438d9']].forEach(([x, col]) => { g.fillStyle = col; g.beginPath(); g.arc(x, 64, 20, 0, Math.PI * 2); g.fill(); });
    tex.needsUpdate = true;
  };
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping; tex.anisotropy = 8;
  draw();
  if (logoImg && !logoImg.naturalWidth) logoImg.addEventListener('load', draw, { once: true });
  return tex;
}

function buildWalls(T, logoImg) {
  const g = new THREE.Group();
  const tex = adTexture(logoImg);
  const adMat = new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: '#ffffff', emissiveIntensity: 1.15, roughness: 0.35, side: THREE.DoubleSide });
  const concrete = new THREE.MeshStandardMaterial({ color: '#6b6d72', roughness: 0.9, side: THREE.DoubleSide });
  const L = T.length;
  const sw = (r) => { const sv = r * T.ds; return sv > L / 2 ? sv - L : sv; };   // s con segno attorno al traguardo
  const pitGap = (r) => sw(r) > PIT.s0 && sw(r) < PIT.s1;
  // muri esterni: quello di destra si apre sulla corsia dei box
  wallStrip(T, g, 1, WALL_LAT, WALL_H, () => true, adMat, concrete);
  wallStrip(T, g, -1, WALL_LAT, WALL_H, (r) => !pitGap(r), adMat, concrete);
  // muretto fra pista e corsia, più basso; bordo esterno della corsia dove non ci sono i garage
  wallStrip(T, g, -1, WALL_LAT, 1.1, (r) => sw(r) > PIT.b0 && sw(r) < PIT.b1, adMat, concrete);
  wallStrip(T, g, -1, PIT.out + 0.2, WALL_H, (r) => pitGap(r) && Math.abs(sw(r)) > PIT_GARAGES / 2, adMat, concrete);
  return g;
}

/** Striscia di muro a distanza lat dal centro, solo dove include(riga) vale per entrambe le righe del tratto. */
function wallStrip(T, g, side, latAbs, H, include, adMat, concrete) {
  const PANEL = 9.6; // un pannello ogni 9,6 m
  const { N } = T;
  const lat = side * latAbs, lat2 = side * (latAbs + 0.45);
  const face = [], faceUv = [], top = [];
  for (let r = 0; r <= N; r++) {
    const i = r % N;
    const lx = T.tz[i], lz = -T.tx[i];
    const ax = T.x[i] + lx * lat, az = T.z[i] + lz * lat;
    const bx = T.x[i] + lx * lat2, bz = T.z[i] + lz * lat2;
    face.push(ax, 0, az, ax, H, az);
    top.push(ax, H, az, bx, H, bz, bx, 0, bz);
    faceUv.push(0, 0, 0, 1);
  }
  // u: distanza lungo il muro, in pannelli (lunghezza reale: nelle curve è diversa dal centro pista)
  let acc = 0;
  for (let r = 0; r <= N; r++) {
    if (r > 0) acc += Math.hypot(face[r * 6] - face[(r - 1) * 6], face[r * 6 + 2] - face[(r - 1) * 6 + 2]);
    // sul muro di destra la faccia si vede dall'altro verso: u al contrario, così il logo non è specchiato
    faceUv[r * 4] = faceUv[r * 4 + 2] = (side > 0 ? 1 : -1) * acc / PANEL;
  }
  const fIdx = [], tIdx = [];
  for (let r = 0; r < N; r++) {
    if (!include(r) || !include(r + 1)) continue;
    const a = r * 2; fIdx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    const b = r * 3; tIdx.push(b, b + 3, b + 1, b + 1, b + 3, b + 4, b + 1, b + 4, b + 2, b + 2, b + 4, b + 5);
  }
  const fg = new THREE.BufferGeometry();
  fg.setAttribute('position', new THREE.Float32BufferAttribute(face, 3));
  fg.setAttribute('uv', new THREE.Float32BufferAttribute(faceUv, 2));
  fg.setIndex(fIdx); fg.computeVertexNormals();
  const tg = new THREE.BufferGeometry();
  tg.setAttribute('position', new THREE.Float32BufferAttribute(top, 3));
  tg.setIndex(tIdx); tg.computeVertexNormals();
  const wall = new THREE.Mesh(tg, concrete); wall.castShadow = wall.receiveShadow = true;
  g.add(new THREE.Mesh(fg, adMat), wall);
}

// ---------------------------------------------------------------------------------------------
// Rampa di salto: cuneo largo quanto la carreggiata, frecce rosse e blu e il logo; dietro, il vuoto
// ---------------------------------------------------------------------------------------------
function buildRamp(T, r, logoImg) {
  const g = new THREE.Group();
  const p = pointAt(T, r.s, 0, {});
  g.position.set(p.x, 0, p.z);
  g.rotation.y = Math.atan2(-p.tz, p.tx);   // x locale = senso di marcia
  const W = ROAD_W + 0.6, L = r.len, H = r.h;
  // cuneo: rampa inclinata (con UV per la grafica), fianchi e muro posteriore
  const geo = new THREE.BufferGeometry();
  const v = [
    0, 0, -W / 2, L, H, -W / 2, L, H, W / 2, 0, 0, W / 2,   // piano inclinato
  ];
  geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
  geo.setIndex([0, 2, 1, 0, 3, 2]);
  geo.computeVertexNormals();
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const draw = () => {
    const x = c.getContext('2d');
    x.fillStyle = '#16181f'; x.fillRect(0, 0, 1024, 512);
    // frecce (chevron) che puntano avanti: u = lungo la rampa, v = traverso
    for (let k = 0; k < 6; k++) {
      x.fillStyle = k % 2 ? '#2438d9' : '#ff304f';
      const u = 60 + k * 150;
      x.beginPath(); x.moveTo(u, 30); x.lineTo(u + 90, 256); x.lineTo(u, 482); x.lineTo(u + 50, 482); x.lineTo(u + 140, 256); x.lineTo(u + 50, 30); x.closePath(); x.fill();
    }
    x.fillStyle = '#f3f2ee'; x.fillRect(1000, 0, 24, 512);
    tex.needsUpdate = true;
  };
  draw();
  const top = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7, emissiveMap: tex, emissive: '#ffffff', emissiveIntensity: 0.25 }));
  g.add(top);
  const dark = new THREE.MeshStandardMaterial({ color: '#1b1d24', roughness: 0.6, metalness: 0.4 });
  const side = new THREE.Shape(); side.moveTo(0, 0); side.lineTo(L, 0); side.lineTo(L, H); side.closePath();
  const sideGeo = new THREE.ShapeGeometry(side);
  for (const z of [-W / 2, W / 2]) {
    const m = new THREE.Mesh(sideGeo, dark); m.position.z = z; if (z < 0) m.rotation.y = Math.PI; m.material.side = THREE.DoubleSide;
    if (z < 0) m.position.x = L;
    g.add(m);
  }
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.3, H, W), dark);
  back.position.set(L - 0.15, H / 2, 0); g.add(back);
  // logo sul muro posteriore (si vede nello specchietto… e da chi atterra)
  if (logoImg) {
    const lc = document.createElement('canvas'); lc.width = 512; lc.height = 128;
    const lt = new THREE.CanvasTexture(lc); lt.colorSpace = THREE.SRGBColorSpace;
    const ld = () => { const x = lc.getContext('2d'); x.fillStyle = '#07080c'; x.fillRect(0, 0, 512, 128); if (logoImg.naturalWidth) { const h = 90, w = h * logoImg.naturalWidth / logoImg.naturalHeight; x.drawImage(logoImg, 256 - w / 2, 19, w, h); } lt.needsUpdate = true; };
    ld(); if (!logoImg.naturalWidth) logoImg.addEventListener('load', ld, { once: true });
    const lm = new THREE.Mesh(new THREE.PlaneGeometry(H * 4 * 0.9, H * 0.9), new THREE.MeshBasicMaterial({ map: lt }));
    lm.position.set(L + 0.01, H / 2, 0); lm.rotation.y = Math.PI / 2; g.add(lm);
  }
  return g;
}

// ---------------------------------------------------------------------------------------------
// Portale del traguardo con cinque semafori (si accendono uno al secondo, si spengono tutti insieme)
// ---------------------------------------------------------------------------------------------
function buildGantry(T, logoImg) {
  const g = new THREE.Group();
  const p = pointAt(T, 0, 0, {});
  g.position.set(p.x, 0, p.z);
  g.rotation.y = Math.atan2(-p.tz, p.tx); // asse x locale = direzione di marcia
  const steel = new THREE.MeshStandardMaterial({ color: '#1b1d24', roughness: 0.5, metalness: 0.6 });
  const span = WALL_LAT + 0.8;
  // pannello del logo sul lato da cui arrivano le auto (-x) e dietro
  const c = document.createElement('canvas'); c.width = 1024; c.height = 160;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const draw = () => {
    const x = c.getContext('2d');
    x.fillStyle = '#07080c'; x.fillRect(0, 0, 1024, 160);
    if (logoImg && logoImg.naturalWidth) { const h = 100, w = h * logoImg.naturalWidth / logoImg.naturalHeight; x.drawImage(logoImg, 512 - w / 2, 30, w, h); }
    tex.needsUpdate = true;
  };
  draw();
  if (logoImg && !logoImg.naturalWidth) logoImg.addEventListener('load', draw, { once: true });
  const panelMat = new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: '#ffffff', emissiveIntensity: 1 });
  for (const s of [-1, 1]) {
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(span * 1.1, span * 1.1 * 160 / 1024), panelMat);
    panel.position.set(s * 0.62, 7.6, 0);
    panel.rotation.y = s < 0 ? -Math.PI / 2 : Math.PI / 2;
    g.add(panel);
  }
  // cinque semafori rivolti verso la griglia
  const glowTex = radialTexture();
  const lights = [];
  for (let k = 0; k < 5; k++) {
    const z = (k - 2) * 1.35;
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.3, 0.9), steel);
    box.position.set(-0.75, 5.9, z);
    g.add(box);
    const mat = new THREE.MeshStandardMaterial({ color: '#200204', emissive: '#ff1a2e', emissiveIntensity: 0 });
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.3, 18), mat);
    lens.position.set(-1.01, 5.9, z); lens.rotation.y = -Math.PI / 2;
    g.add(lens);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: '#ff2236', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    glow.position.set(-1.2, 5.9, z); glow.scale.setScalar(2.6);
    g.add(glow);
    lights.push({ mat, glow });
  }
  return {
    group: g,
    /** n: quanti semafori accesi (0..5) */
    set(n) {
      lights.forEach((l, k) => {
        const on = k < n;
        l.mat.emissiveIntensity = on ? 6 : 0;
        l.glow.material.opacity = on ? 0.95 : 0;
      });
    },
  };
}

let _radial;
export function radialTexture() {
  if (_radial) return _radial;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  _radial = new THREE.CanvasTexture(c);
  return _radial;
}

