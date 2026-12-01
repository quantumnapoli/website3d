// MODULAR — moduli di cucina costruiti come mobili veri: scocca, zoccolo arretrato, ante e cassetti con fughe di 3 mm,
// gola in acciaio satinato, piano separato. Ante su cerniera, cassetti su guide con l'interno attrezzato.
import * as THREE from 'three';
import { roundedBox, patchMaterial } from '../_shared/engine/immersive/index.js';

export const DIM = { depth: 0.6, plinth: 0.1, body: 0.74, top: 0.06, tall: 2.3, gap: 0.003 };

/**
 * Finitura con passaggio "a lama": da (A) a (B) lungo l'asse x del mondo, con un filo d'acciaio sul bordo.
 * Le finiture sono { color, wood (0/1), rough }. Una sola istanza condivisa da tutte le ante.
 */
export function finishMaterial(woodMap, { a, b }) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, map: woodMap });
  const u = {
    uA: { value: new THREE.Color(a.color) }, uB: { value: new THREE.Color(b.color) },
    uWoodA: { value: a.wood }, uWoodB: { value: b.wood }, uRoughA: { value: a.rough }, uRoughB: { value: b.rough },
    uMetalA: { value: a.metal || 0 }, uMetalB: { value: b.metal || 0 },
    uWipe: { value: -99 }, uLine: { value: new THREE.Color('#c9ccd0') },
  };
  patchMaterial(m, {
    key: 'modular-finish',
    uniforms: u,
    fragmentHead: 'float fM = 0.0; float fLine = 0.0;',
    fragmentColor: /* glsl */`
      fM = step(vWorldPos.x, uWipe);
      fLine = 1.0 - smoothstep(0.0, 0.012, abs(vWorldPos.x - uWipe));
      vec3 tex = diffuseColor.rgb;
      vec3 ca = mix(uA, uA * tex * 1.6, uWoodA);
      vec3 cb = mix(uB, uB * tex * 1.6, uWoodB);
      diffuseColor.rgb = mix(ca, cb, fM);
      diffuseColor.rgb = mix(diffuseColor.rgb, uLine, fLine);
    `,
    fragmentRoughness: 'roughnessFactor = mix(mix(uRoughA, uRoughB, fM), 0.25, fLine);',
    fragmentMetalness: 'metalnessFactor = mix(mix(uMetalA, uMetalB, fM), 1.0, fLine);',
  });
  return m;
}

/** Piano di lavoro: due pietre (mappe) con lo stesso passaggio a lama. */
export function topMaterial(mapA, mapB, { a, b }) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5, map: mapA });
  const u = {
    uMapB: { value: mapB }, uTintA: { value: new THREE.Color(a.tint) }, uTintB: { value: new THREE.Color(b.tint) },
    uRA: { value: a.rough }, uRB: { value: b.rough }, uMA: { value: a.metal || 0 }, uMB: { value: b.metal || 0 }, uWipe: { value: -99 },
  };
  patchMaterial(m, {
    key: 'modular-top',
    uniforms: u,
    vertexHead: 'varying vec2 vUvT;',
    vertexWorld: 'vUvT = (modelMatrix * vec4(transformed, 1.0)).xz * 0.45;',
    fragmentHead: 'varying vec2 vUvT; float tM = 0.0;',
    fragmentColor: /* glsl */`
      tM = step(vWorldPos.x, uWipe);
      vec3 A = texture2D(map, vUvT).rgb * uTintA;
      vec3 B = texture2D(uMapB, vUvT).rgb * uTintB;
      diffuseColor.rgb = mix(A, B, tM);
    `,
    fragmentRoughness: 'roughnessFactor = mix(uRA, uRB, tM);',
    fragmentMetalness: 'metalnessFactor = mix(uMA, uMB, tM);',
  });
  return m;
}

function box(parent, w, h, d, mat, x, y, z, r = 0.004) {
  const m = new THREE.Mesh(roundedBox(w, h, d, r, 1), mat);
  m.position.set(x, y, z);
  m.castShadow = true; m.receiveShadow = true;
  parent.add(m);
  return m;
}

/**
 * Modulo base. kind: 'drawers3' | 'drawers2' | 'sink' | 'hob' | 'door'
 * Restituisce { group, drawers: [{ mesh, open }], doors: [{ pivot, open, dir }], width }.
 */
export function baseModule(w, kind, M) {
  const g = new THREE.Group();
  const { depth, plinth, body, top } = DIM;
  const H = plinth + body;
  box(g, w - 0.002, body, depth - 0.02, M.carcass, 0, plinth + body / 2, -0.01);
  box(g, w - 0.02, plinth, depth - 0.08, M.plinth, 0, plinth / 2, -0.05);
  const topM = box(g, w, top, depth + 0.02, M.top, 0, H + top / 2, 0.01, 0.006);
  topM.userData.isTop = true;
  // gola: canale in acciaio sotto il piano, al posto della maniglia
  box(g, w - 0.004, 0.035, 0.03, M.steel, 0, H - 0.03, depth / 2 - 0.02, 0.003);
  const drawers = [], doors = [];
  const front = (fh, y, idx) => {
    const d = new THREE.Group();
    d.position.set(0, y, depth / 2);
    const f = box(d, w - 0.006, fh - 0.006, 0.019, M.front, 0, 0, 0.0095);
    f.userData.front = true;
    // cassetto interno: fianchi, fondo, retro (bianco opaco) e divisori in rovere
    const iw = w - 0.07, idp = depth - 0.12, ih = Math.min(fh * 0.7, 0.18);
    const inner = new THREE.Group();
    box(inner, iw, 0.012, idp, M.innerWhite, 0, -fh / 2 + 0.03, -idp / 2);
    box(inner, 0.012, ih, idp, M.innerWhite, -iw / 2, -fh / 2 + 0.03 + ih / 2, -idp / 2);
    box(inner, 0.012, ih, idp, M.innerWhite, iw / 2, -fh / 2 + 0.03 + ih / 2, -idp / 2);
    box(inner, iw, ih, 0.012, M.innerWhite, 0, -fh / 2 + 0.03 + ih / 2, -idp + 0.006);
    // guide in acciaio
    [-1, 1].forEach((s) => box(inner, 0.01, 0.02, idp, M.steel, s * (iw / 2 + 0.012), -fh / 2 + 0.06, -idp / 2, 0.002));
    if (idx === 0) {
      for (let k = 1; k < 4; k++) box(inner, 0.008, ih * 0.7, idp - 0.02, M.oak, -iw / 2 + (iw / 4) * k, -fh / 2 + 0.03 + ih * 0.35, -idp / 2);
      for (let k = 0; k < 4; k++) box(inner, iw / 5, 0.012, 0.03, M.steel, -iw / 2 + (iw / 4) * (k + 0.5), -fh / 2 + 0.045, -idp / 2 + 0.1, 0.003);
    } else {
      [-0.25, 0, 0.25].forEach((fx, k) => {
        const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, ih * 0.9, 24), k === 1 ? M.ceramic : M.glass);
        jar.position.set(fx * iw, -fh / 2 + 0.04 + ih * 0.45, -idp / 2);
        jar.castShadow = true; inner.add(jar);
      });
    }
    d.add(inner);
    g.add(d);
    drawers.push({ group: d, open: 0, depth: idp });
  };
  if (kind === 'drawers3') { const hs = [0.18, 0.26, 0.3]; let y = H - 0.05; hs.forEach((h, i) => { front(h, y - h / 2, i); y -= h; }); }
  else if (kind === 'drawers2' || kind === 'hob') { const hs = [0.3, 0.44]; let y = H - 0.05; hs.forEach((h, i) => { front(h, y - h / 2, i); y -= h; }); }
  else {
    // anta (o due ante) su cerniera verticale
    const n = w > 0.7 ? 2 : 1;
    const dw = w / n;
    for (let i = 0; i < n; i++) {
      const dir = n === 2 ? (i === 0 ? -1 : 1) : -1;
      const pivot = new THREE.Group();
      pivot.position.set(dir < 0 ? -w / 2 + i * dw : -w / 2 + (i + 1) * dw, plinth + (body - 0.05) / 2, depth / 2 + 0.0095);
      const f = box(pivot, dw - 0.006, body - 0.056, 0.019, M.front, (dir < 0 ? 1 : -1) * dw / 2, 0, 0);
      f.userData.front = true;
      g.add(pivot);
      doors.push({ pivot, open: 0, dir });
    }
    box(g, w - 0.06, 0.016, depth - 0.1, M.innerWhite, 0, plinth + body * 0.5, -0.03);
  }
  if (kind === 'sink') {
    const sink = new THREE.Mesh(roundedBox(0.52, 0.02, 0.4, 0.008, 1), M.sinkDark);
    sink.position.set(0, H + top + 0.0005, 0.02); g.add(sink);
    const faucet = new THREE.Group();
    const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0.3, 0), new THREE.Vector3(0, 0.36, 0.08), new THREE.Vector3(0, 0.3, 0.18)]);
    faucet.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.012, 10), M.steel));
    faucet.position.set(0, H + top, -0.2);
    faucet.children[0].castShadow = true;
    g.add(faucet);
  }
  if (kind === 'hob') {
    const hob = new THREE.Mesh(roundedBox(0.6, 0.008, 0.5, 0.004, 1), M.glassBlack);
    hob.position.set(0, H + top + 0.001, 0.02); g.add(hob);
    [[-0.14, -0.1], [0.14, -0.1], [-0.14, 0.12], [0.14, 0.12]].forEach(([x, z]) => {
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.075, 0.08, 40), M.hobLine);
      ring.rotation.x = -Math.PI / 2; ring.position.set(x, H + top + 0.006, z + 0.02); g.add(ring);
    });
  }
  return { group: g, drawers, doors, width: w, kind };
}

/** Colonna alta: dispensa a due ante (scorrevoli a scomparsa) o forno integrato con ribalta. */
export function tallModule(w, kind, M) {
  const g = new THREE.Group();
  const { depth, tall } = DIM;
  box(g, w - 0.002, tall - 0.1, depth - 0.02, M.carcass, 0, 0.1 + (tall - 0.1) / 2, -0.01);
  box(g, w - 0.02, 0.1, depth - 0.08, M.plinth, 0, 0.05, -0.05);
  const res = { group: g, width: w, kind, doors: [], flap: null };
  if (kind === 'pantry') {
    // interno: ripiani in rovere, barattoli, ceste
    for (let k = 0; k < 5; k++) box(g, w - 0.04, 0.02, depth - 0.06, M.oak, 0, 0.35 + k * 0.4, -0.02);
    for (let k = 0; k < 4; k++) for (let j = 0; j < 3; j++) {
      const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.16 + (j % 2) * 0.06, 20), j === 1 ? M.ceramic : M.glass);
      jar.position.set(-0.17 + j * 0.17, 0.45 + k * 0.4 + 0.08, 0.02); jar.castShadow = true; g.add(jar);
    }
    box(g, w - 0.06, 0.2, depth - 0.1, M.oak, 0, 2.15 - 0.1, -0.02);
    // due ante: ruotano di 90° e poi rientrano nei vani laterali (ante a scomparsa)
    [-1, 1].forEach((s) => {
      const pivot = new THREE.Group();
      pivot.position.set(s * (w / 2 - 0.001), 0.1 + (tall - 0.1) / 2, depth / 2 + 0.0095);
      const f = box(pivot, w / 2 - 0.004, tall - 0.106, 0.019, M.front, -s * w / 4, 0, 0);
      f.userData.front = true;
      g.add(pivot);
      res.doors.push({ pivot, dir: s, open: 0, slide: 0 });
    });
  } else {
    // forno e macchina del caffè dietro una ribalta che sale e rientra
    box(g, w - 0.04, 0.58, 0.02, M.glassBlack, 0, 0.95, depth / 2 - 0.01, 0.006);
    box(g, w - 0.04, 0.42, 0.02, M.glassBlack, 0, 1.52, depth / 2 - 0.01, 0.006);
    box(g, w - 0.08, 0.012, 0.016, M.steel, 0, 1.2, depth / 2 + 0.004, 0.003);
    const lowFront = box(g, w - 0.006, 0.66, 0.019, M.front, 0, 0.1 + 0.33 + 0.003, depth / 2 + 0.0095);
    const topFront = box(g, w - 0.006, 0.5, 0.019, M.front, 0, 2.3 - 0.25 - 0.003, depth / 2 + 0.0095);
    lowFront.userData.front = true; topFront.userData.front = true;
    const flap = new THREE.Group();
    flap.position.set(0, 1.74, depth / 2 + 0.0095);
    const f = box(flap, w - 0.006, 1.0, 0.019, M.front, 0, -0.5, 0);
    f.userData.front = true;
    g.add(flap);
    res.flap = flap;
  }
  return res;
}
