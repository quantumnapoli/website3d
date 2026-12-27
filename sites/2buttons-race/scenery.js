// Scenografia: i pezzi modellati e illuminati in Blender (tools/2buttons-race/blender) messi in pista a istanze.
// Tribuna con il pubblico, box, portali, torri faro, reti, pneumatici, cartelli di frenata, alberi impostor.
// La luce cotta in Cycles sta nel colore dei vertici: si accende e si spegne con i fari del mondo in corso.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ROAD_W, WALL_LAT, PIT, pointAt } from './track-data.js';
import { GANTRIES, PIT_GARAGES } from './track-ads.js';
import { G, GLSL, GLSL_FX } from './fx/globals.js';
import { surfaceUniforms } from './fx/surface.js';
import { NO_REFLECT } from './fx/pipeline.js';

const DEF = {
  CONCRETE: ['#8d8e90', .9, 0], STEEL: ['#2b2e35', .42, .8], WHITE: ['#c9cbcd', .5, .05], SEAT_A: ['#1b2fae', .55, 0], SEAT_B: ['#d01736', .55, 0],
  ROOF: ['#43464d', .5, .4], LAMP: ['#fff3df', .5, 0], GLASS: ['#0a0d14', .06, .3], RUBBER: ['#0e0e10', .88, 0], RED: ['#d01736', .45, 0], BLUE: ['#1b2fae', .45, 0],
  FLOOR: ['#7d7f84', .28, 0], YELLOW: ['#dca51c', .5, 0],
};
const cache = {};
/** materiale del kit con la luce cotta: scale = la scala usata in cottura (bake_vertex) */
function kitMaterial(name, scale) {
  const id = `${name}-${scale}`;
  if (cache[id]) return cache[id];
  const [color, roughness, metalness] = DEF[name] || ['#777', .8, 0];
  const m = new THREE.MeshStandardMaterial({ color, roughness, metalness, side: name === 'GLASS' || name === 'LAMP' ? THREE.FrontSide : THREE.DoubleSide });
  m.name = name;
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = 'attribute vec4 aBake; varying vec4 vBake;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vBake = aBake;');
    const lamp = name === 'LAMP';
    sh.fragmentShader = `varying vec4 vBake;\n#define TB_NO_LAMPS\n` + sh.fragmentShader
      .replace('#include <map_fragment>', `#include <map_fragment>
        vec4 tbM = tbMat(vTbW);
        ${lamp ? '' : 'float tbUp = normalize(cross(dFdx(vTbW), dFdy(vTbW))).y; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.62,.68,.76), tbM.y * smoothstep(.55, .9, abs(tbUp)) * smoothstep(.55, .95, vBake.a));'}`)
      .replace('#include <aomap_fragment>', `reflectedLight.indirectDiffuse *= vBake.a; reflectedLight.indirectSpecular *= vBake.a;
        ${lamp ? 'totalEmissiveRadiance += vec3(1., .92, .76) * (.15 + 11. * tbM.w);' : `totalEmissiveRadiance += diffuseColor.rgb * vBake.rgb * vBake.rgb * ${(1 / scale * (name === 'WHITE' ? .16 : name === 'CONCRETE' || name === 'FLOOR' ? .24 : .36)).toFixed(2)} * tbM.w;`}`);
  };
  m.customProgramCacheKey = () => 'tb-kit-' + (name === 'LAMP' ? 'L' : name === 'WHITE' ? 'W' : /CONC|FLOOR/.test(name) ? 'C' : 'S') + scale;
  return (cache[id] = m);
}

const loader = new GLTFLoader();
const load = (n) => new Promise((ok, no) => loader.load(`media/world/${n}.glb`, (g) => ok(g.scene), undefined, no));
function parts(root) {
  const out = []; root.updateMatrixWorld(true);
  root.traverse((o) => {
    if (!o.isMesh) return;
    const g = o.geometry.clone().applyMatrix4(o.matrixWorld);
    if (g.attributes.color) { g.setAttribute('aBake', g.attributes.color); g.deleteAttribute('color'); }
    else g.setAttribute('aBake', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 4).fill(1), 4));
    out.push({ g, name: (o.material.name || '').replace(/\.\d+$/, ''), node: o.name, parent: o.parent ? o.parent.name : '' });
  });
  return out;
}
/** stesso pezzo in molti posti: una InstancedMesh per materiale */
function place(group, list, mats, scale, { cast = true, receive = true, reflect = true, chunk = 0 } = {}) {
  // a gruppi vicini fra loro: quelli fuori inquadratura (o fuori dall'ombra) non si disegnano
  if (chunk && mats.length > chunk) { for (let i = 0; i < mats.length; i += chunk) place(group, list, mats.slice(i, i + chunk), scale, { cast, receive, reflect }); return; }
  for (const { g, name } of list) {
    const m = new THREE.InstancedMesh(g, kitMaterial(name, scale), mats.length);
    mats.forEach((x, i) => m.setMatrixAt(i, x));
    m.castShadow = cast && name !== 'LAMP' && name !== 'GLASS' && name !== 'RUBBER'; if (name === 'RUBBER') m.layers.set(NO_REFLECT); m.receiveShadow = receive; m.computeBoundingSphere();
    if (!reflect) m.layers.set(NO_REFLECT);
    group.add(m);
  }
}
const M = (x, y, z, ry, s = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), typeof s === 'number' ? new THREE.Vector3(s, s, s) : s);

export const STAND = { from: -150, to: 170, step: 10, base: WALL_LAT + 5 };

export function buildScenery(T, lamps, { mobile = false } = {}) {
  const group = new THREE.Group(), L = T.length, p = {};
  const api = { group, crowd: null, excite: { value: .35 }, ready: null, update() {} };
  const wrap = (s) => ((s % L) + L) % L;
  const at = (s, lat) => { pointAt(T, wrap(s), lat, p); return Math.atan2(-p.tz, p.tx); };

  // --- pezzi del kit --------------------------------------------------------------------------
  const kit = Promise.all(['stand', 'pit', 'gantry', 'tower', 'small'].map(load)).then(([stand, pit, gantry, tower, small]) => {
    const st = [];
    for (let s = STAND.from; s < STAND.to; s += STAND.step) { const a = at(s + STAND.step / 2, STAND.base); st.push(M(p.x, 0, p.z, a)); }
    place(group, parts(stand), st, .22, { chunk: 6 });
    const pm = [], n = PIT_GARAGES / 12;
    { const a = at(0, 0), f = [p.tx, p.tz], r = [-p.tz, p.tx], o = [p.x, p.z]; for (let k = 0; k < n; k++) { const u = -PIT_GARAGES / 2 + 12 * k + 6, v = PIT.out + .4; pm.push(M(o[0] + f[0] * u + r[0] * v, 0, o[1] + f[1] * u + r[1] * v, a + Math.PI)); } }
    place(group, parts(pit), pm, .3, { chunk: 4 });
    place(group, parts(gantry), [0, ...GANTRIES.map((g) => g.s)].map((s) => { const a = at(s, 0); return M(p.x, 0, p.z, a); }), .3, { chunk: 1 });
    place(group, parts(tower), lamps.filter((l) => l.k).map((l) => M(l.x, -.1, l.z, Math.atan2(-l.x, -l.z) + Math.PI)), .25, { cast: false, chunk: 2 });
    const sm = parts(small);
    const isT = (q) => /tyre/i.test(q.node + q.parent) || q.name === 'RUBBER';
    // pneumatici all'esterno delle curve strette
    const ty = [];
    for (let s = 0, acc = 0; s < L; s += .5) { const i = Math.floor(s / T.ds) % T.N, k = T.curv[i]; acc += .5; if (Math.abs(k) > 1 / 52 && acc >= .8) { acc = 0; const sd = k > 0 ? -1 : 1, a = at(s, sd * (WALL_LAT - .42)); ty.push(M(p.x, 0, p.z, a + s * 7)); } }
    place(group, sm.filter((q) => isT(q) || (q.name === 'WHITE')), ty, 1, { cast: !mobile, chunk: 20 });
    crowd(sm.filter((q) => !isT(q) && q.name !== 'WHITE'), st);
  });

  // --- pubblico: una sola mesh a istanze, animata nel vertex shader -----------------------------
  function crowd(list, st) {
    const cols = { SKIN: [.42, .25, .17], SHIRT: [1, 1, 1], TROUSERS: [.03, .035, .06] };
    const g = mergeGeometries(list.map(({ g, name }) => {
      const n = g.attributes.position.count, c = new Float32Array(n * 4), k = cols[name] || [.5, .5, .5];
      for (let i = 0; i < n; i++) c.set([...k, name === 'SHIRT' ? 1 : 0], i * 4);
      const o = new THREE.BufferGeometry(); o.setAttribute('position', g.attributes.position); o.setAttribute('normal', g.attributes.normal); o.setAttribute('aCol', new THREE.BufferAttribute(c, 4)); if (g.index) o.setIndex(g.index); return o;
    }));
    const seats = [];
    st.forEach((m) => { for (let k = 0; k < 14; k++) for (let i = 0; i < 20; i++) { if (i === 9 || i === 10) continue; seats.push([m, -5 + .25 + i * .5, 2.4 + k * .42, -(k * .85 + .62)]); } });
    // in ordine casuale (ma sempre lo stesso): con meno persone la tribuna resta piena in modo uniforme
    let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    for (let i = seats.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [seats[i], seats[j]] = [seats[j], seats[i]]; }
    const n = Math.min(seats.length, mobile ? 700 : 2600);
    const mat = new THREE.MeshStandardMaterial({ roughness: .85 });
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uEx = api.excite;
      sh.vertexShader = 'attribute vec4 aCol; attribute vec4 aP; varying vec3 vC; varying vec2 vS; uniform float uEx;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        vC = mix(aCol.rgb, aP.rgb, aCol.a); vS = vec2(aP.w, position.y);
        float ph = gTime * (4.5 + 3. * aP.w) + aP.w * 40.; float jm = step(1. - uEx, fract(aP.w * 7.7 + floor(gTime * .4 + aP.w * 5.) * .37));
        transformed.y += max(0., sin(ph)) * .26 * jm; transformed.x += sin(ph * .5) * .05 * jm * step(.6, position.y);
        if (jm < .5 && position.y > 1.18 && abs(position.x) > .18) transformed.y -= .72;`);
      sh.fragmentShader = 'varying vec3 vC; varying vec2 vS;\n#define TB_NO_LAMPS\n' + sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb = vC;')
        .replace('#include <emissivemap_fragment>', `float lk = tbMat(vTbW).w; totalEmissiveRadiance += vC * vec3(1., .94, .82) * lk * .62 * (.6 + .4 * vS.y);
          float fl = step(.9975, tbHash(vec2(vS.x * 91.7, floor(gTime * 5. + vS.x * 13.)))); totalEmissiveRadiance += vec3(.9, .95, 1.) * fl * step(.95, vS.y) * step(vS.y, 1.25) * 26.;`);
    };
    const pal = ['#ff304f', '#2438d9', '#e9e7e0', '#e9e7e0', '#23252e', '#6d7280', '#c9972b', '#2d5c48', '#8a2c35', '#3c4f86'].map((c) => new THREE.Color(c));
    // sei blocchi lungo la tribuna: si disegnano solo quelli inquadrati
    const B = 6, blocks = Array.from({ length: B }, () => []), m4 = new THREE.Matrix4();
    for (let i = 0; i < n; i++) blocks[Math.floor(st.indexOf(seats[i][0]) / st.length * B)].push(seats[i]);
    api.crowd = blocks.map((list) => {
      const gg = g.clone(), im = new THREE.InstancedMesh(gg, mat, list.length), aP = new Float32Array(list.length * 4);
      list.forEach(([m, x, y, z], i) => {
        m4.multiplyMatrices(m, M(x + (rnd() - .5) * .08, y, z, (rnd() - .5) * .7, .92 + rnd() * .16)); im.setMatrixAt(i, m4);
        const c = pal[Math.floor(rnd() * pal.length)]; aP.set([c.r, c.g, c.b, rnd()], i * 4);
      });
      gg.setAttribute('aP', new THREE.InstancedBufferAttribute(aP, 4)); im.computeBoundingSphere(); im.layers.set(NO_REFLECT);
      group.add(im);
      return im;
    });
  }

  // --- reti di protezione: maglia disegnata nello shader, paletti a istanze -------------------------
  {
    const y0 = 1.1, y1 = 3.7, posts = [], sw = (s) => (s > L / 2 ? s - L : s);
    const seg = (side, inc) => {
      const pos = [], uv = [], idx = []; let acc = 0, lx, lz;
      for (let r = 0; r <= T.N; r++) {
        const i = r % T.N, la = side * (WALL_LAT + .3), x = T.x[i] + T.tz[i] * la, z = T.z[i] - T.tx[i] * la;
        if (r) acc += Math.hypot(x - lx, z - lz); lx = x; lz = z;
        pos.push(x, y0, z, x, y1, z); uv.push(acc, y0, acc, y1);
        if (r < T.N && inc(sw(r * T.ds)) && inc(sw((r + 1) * T.ds))) { const j = r * 2; idx.push(j, j + 2, j + 1, j + 1, j + 2, j + 3); if (r % 4 === 0) posts.push(M(x, 2.4, z, 0)); }
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
    };
    const mat = new THREE.MeshStandardMaterial({ color: '#8b9098', roughness: .5, metalness: .6, transparent: true, side: THREE.DoubleSide, depthWrite: false });
    mat.onBeforeCompile = (sh) => {
      sh.vertexShader = 'varying vec2 vU;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vU = uv;');
      sh.fragmentShader = 'varying vec2 vU;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
        vec2 q = vec2(vU.x + vU.y, vU.x - vU.y) * 7.; vec2 fw = fwidth(q) * .75; vec2 l = abs(fract(q) - .5);
        vec2 k = 1. - smoothstep(vec2(.05), vec2(.05) + fw, .5 - l); float far = clamp(max(fw.x, fw.y) * 1.2, 0., 1.);
        float a = mix(max(k.x, k.y) * .85, .17, far); a = max(a, step(abs(vU.y - 3.66), .035)); diffuseColor.a *= a;`);
    };
    for (const [sd, inc] of [[1, () => true], [-1, (s) => s < PIT.s0 || s > PIT.s1]]) { const m = new THREE.Mesh(seg(sd, inc), mat); m.renderOrder = 2; m.layers.set(NO_REFLECT); group.add(m); }
    const pg = new THREE.CylinderGeometry(.045, .045, 2.7, 6), pmx = new THREE.InstancedMesh(pg, new THREE.MeshStandardMaterial({ color: '#4a4e57', roughness: .5, metalness: .7 }), posts.length);
    posts.forEach((m, i) => pmx.setMatrixAt(i, m)); pmx.computeBoundingSphere(); pmx.layers.set(NO_REFLECT); group.add(pmx);
  }

  // --- cartelli: 150 / 100 / 50 prima delle curve vere, frecce sull'esterno --------------------------
  {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const x = c.getContext('2d');
    ['150', '100', '50'].forEach((t, i) => {
      x.fillStyle = '#f3f2ee'; x.fillRect(i * 256, 0, 256, 256); x.fillStyle = '#ff304f'; for (let k = 0; k <= 2 - i; k++) x.fillRect(i * 256 + 20, 176 + k * 26 - 0, 216, 14);
      x.fillStyle = '#0b0c10'; x.font = '900 128px "Helvetica Neue", Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, i * 256 + 128, 92);
    });
    x.fillStyle = '#ff304f'; x.fillRect(768, 0, 256, 256); x.fillStyle = '#f3f2ee'; x.beginPath(); x.moveTo(820, 20); x.lineTo(900, 20); x.lineTo(985, 128); x.lineTo(900, 236); x.lineTo(820, 236); x.lineTo(905, 128); x.closePath(); x.fill();
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const mat = new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: '#ffffff', emissiveIntensity: .32, roughness: .5, side: THREE.DoubleSide });
    const quad = (cell, w, h, flip) => { const g = new THREE.PlaneGeometry(w, h); const u = g.attributes.uv; for (let i = 0; i < 4; i++) u.setX(i, (cell + (flip ? 1 - u.getX(i) : u.getX(i))) / 4); return g; };
    const geos = [];
    let straight = 999;
    for (let i = 0; i < T.N; i++) {
      const k = T.curv[i];
      if (Math.abs(k) > 1 / 75) {
        if (straight > 85) [150, 100, 50].forEach((d, j) => { if (d > straight) return; const sd = k > 0 ? -1 : 1, s = i * T.ds - d, a = at(s, sd * (WALL_LAT - .1)); if (sd < 0 && Math.abs(s > L / 2 ? s - L : s) < 115) return; geos.push(quad(j, 1.5, 1.5).applyMatrix4(M(p.x, 2.05, p.z, a - Math.PI / 2 + sd * .25))); });
        straight = 0;
      } else straight += T.ds;
      if (Math.abs(k) > 1 / 48 && i % 4 === 0) { const sd = k > 0 ? -1 : 1, a = at(i * T.ds, sd * (WALL_LAT + .22)); geos.push(quad(3, 1.7, 1.7, sd < 0).applyMatrix4(M(p.x, 2.3, p.z, sd > 0 ? a : a + Math.PI))); }
    }
    if (geos.length) { const m = new THREE.Mesh(mergeGeometries(geos), mat); m.castShadow = false; group.add(m); }
  }
  api.ready = kit.catch((e) => console.warn('Scenografia non caricata', e));
  return api;
}

// ---------------------------------------------------------------------------------------------
// Alberi: figure renderizzate in Cycles (colore e normali), sempre girate verso la telecamera
// ---------------------------------------------------------------------------------------------
export function buildTrees(T, lamps, keep, clearance, { mobile = false } = {}) {
  const n = mobile ? 420 : 1100, pos = new Float32Array(n * 4), inf = new Float32Array(n * 4);
  let sd = 99; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  let k = 0, tries = 0;
  const box = (x, z) => x > -200 && x < 215 && z < -122 && z > -178;
  while (k < n && tries < n * 40) {
    tries++;
    // fitti vicino alla pista, radi lontano; a macchie
    const far = rnd() < .45, x = (rnd() - .5) * (far ? 1500 : 860), z = (rnd() - .5) * (far ? 1150 : 480);
    if (Math.sin(x * .021 + 1) * Math.sin(z * .027 + 2) + (rnd() - .5) * .9 < -.05) continue;
    if (box(x, z) || clearance(T, x, z) < WALL_LAT + 5.5 || lamps.some((l) => Math.hypot(l.x - x, l.z - z) < 5) || keep.some((o) => Math.hypot(o.x - x, o.z - z) < o.r)) continue;
    let e = 0, dx = 0, dz = 0;
    for (const l of lamps) { if (!l.k) continue; const q = ((l.x - x) ** 2 + (l.z - z) ** 2) / 4200, i = l.k / (1 + q * q * .6 + q * .9), d = Math.hypot(l.x - x, l.z - z); e += i; dx += (l.x - x) / d * i; dz += (l.z - z) / d * i; }
    const pine = Math.sin(x * .013) + Math.cos(z * .017) + (rnd() - .5) * 1.4 > -.1, s = (pine ? .85 : .75) + rnd() * .75;
    pos.set([x, z, s, (pine ? 0 : 2) + Math.floor(rnd() * 2)], k * 4); inf.set([e, dx, dz, rnd()], k * 4); k++;
  }
  const g = new THREE.InstancedBufferGeometry(), pl = new THREE.PlaneGeometry(1, 1);
  g.index = pl.index; g.setAttribute('position', pl.attributes.position); g.setAttribute('uv', pl.attributes.uv);
  g.setAttribute('aPos', new THREE.InstancedBufferAttribute(pos, 4)); g.setAttribute('aInf', new THREE.InstancedBufferAttribute(inf, 4)); g.instanceCount = k;
  const tl = new THREE.TextureLoader();
  const tc = tl.load('media/world/trees_c.webp'), tn = tl.load('media/world/trees_n.webp'); tc.colorSpace = THREE.SRGBColorSpace; tn.colorSpace = THREE.NoColorSpace; tc.anisotropy = tn.anisotropy = 4;
  const mat = new THREE.ShaderMaterial({
    uniforms: { uG: { value: G }, tc: { value: tc }, tn: { value: tn } }, alphaToCoverage: true,
    vertexShader: `attribute vec4 aPos, aInf; varying vec2 vUv; varying vec3 vW, vR, vF; varying vec4 vI; ${GLSL}
      void main() {
        vec3 b = vec3(aPos.x, -.25, aPos.y); vec3 f = gCam - b; f.y = 0.; f = normalize(f); vec3 r = normalize(cross(vec3(0., 1., 0.), f));
        float H = 10.6 * aPos.z, y = (position.y + .5) * H; float fl = aInf.w > .5 ? 1. : -1.;
        vec3 w = b + r * position.x * H * .6667 * fl + vec3(0., y - .1 * aPos.z, 0.);
        float wd = (gTime * 1.3 + aInf.w * 40.); w += r * sin(wd) * .012 * y * y / H * (1. + 2.5 * gRain) ;
        vW = w; vR = r * fl; vF = f; vI = vec4(aInf.xyz, uv.y); vUv = vec2((uv.x + aPos.w) / 4., uv.y);
        gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.);
      }`,
    fragmentShader: `varying vec2 vUv; varying vec3 vW, vR, vF; varying vec4 vI; uniform sampler2D tc, tn; ${GLSL} ${GLSL_FX}
      void main() {
        vec4 c = texture2D(tc, vUv); float a = clamp((c.a - .42) / max(fwidth(c.a), 1e-4) + .5, 0., 1.); if (a < .05) discard;
        vec3 q = texture2D(tn, vUv).rgb * 2. - 1.; vec3 n = normalize(vR * q.x + vF * max(q.y, .05) + vec3(0., q.z, 0.));
        vec4 M = tbMat(vW); vec3 al = c.rgb * 1.25;
        al = mix(al, vec3(.50, .57, .65), M.y * .85 * smoothstep(.42, .80, n.y + tbNoise(vW.xy * 1.7) * .45));
        float sn = dot(n, gSun); vec3 sun = uG[10].rgb * uG[18].x;
        vec3 L = mix(uG[21].rgb, uG[20].rgb, n.y * .5 + .5) * uG[18].y * (.45 + .55 * vI.w) + sun * (max(sn, 0.) * .8 + .22 * max(-dot(vF, gSun), 0.) * (1. - c.g));
        vec3 ld = normalize(vec3(vI.y, vI.x * .5 + .001, vI.z)); L += vec3(1., .91, .76) * vI.x * M.w * max(dot(n, ld) * .75 + .25, 0.) * 1.5;
        gl_FragColor = vec4(tbFx(al * L * mix(1., .75, M.x), vW), a);
        #include <colorspace_fragment>
      }`,
  });
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false;
  if (mobile) m.layers.set(NO_REFLECT);
  return m;
}
