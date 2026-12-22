// FRANTUMA: materiali e ambiente condivisi (intonaco di calce, granito, olive, cielo di mezzogiorno). Tutto procedurale.
import * as THREE from 'three';

export const NOISE3 = /* glsl */`
float h31(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h31(i), h31(i + vec3(1,0,0)), f.x), mix(h31(i + vec3(0,1,0)), h31(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h31(i + vec3(0,0,1)), h31(i + vec3(1,0,1)), f.x), mix(h31(i + vec3(0,1,1)), h31(i + vec3(1,1,1)), f.x), f.y), f.z); }
`;

export function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** Rumore a valori ripetibile (tile) su griglia. */
function tileNoise(S, cells, rnd) {
  const g = Array.from({ length: cells * cells }, rnd), out = new Float32Array(S * S);
  const s = (t) => t * t * (3 - 2 * t);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const u = (x / S) * cells, v = (y / S) * cells, i = Math.floor(u), j = Math.floor(v), fx = s(u - i), fy = s(v - j), a = (i + 1) % cells, b = (j + 1) % cells;
    out[y * S + x] = (g[j * cells + i] * (1 - fx) + g[j * cells + a] * fx) * (1 - fy) + (g[b * cells + i] * (1 - fx) + g[b * cells + a] * fx) * fy;
  }
  return out;
}

/** Intonaco di calce: R = luce radente, G = altezza. Si ripete senza giunte. */
export function plaster(S = 512) {
  const r = rng(7), oct = [[4, .5], [7, .3], [13, .2], [29, .11], [61, .06], [150, .035]], h = new Float32Array(S * S);
  oct.forEach(([c, a]) => { const n = tileNoise(S, c, r); for (let i = 0; i < h.length; i++) h[i] += n[i] * a; });
  const d = new Uint8Array(S * S * 4);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = y * S + x, gx = h[y * S + ((x + 1) % S)] - h[y * S + ((x + S - 1) % S)], gy = h[((y + 1) % S) * S + x] - h[((y + S - 1) % S) * S + x];
    const l = Math.max(0, Math.min(1, .5 + (gx * .7 + gy * .7) * 6));
    d[i * 4] = l * 255; d[i * 4 + 1] = Math.min(1, h[i]) * 255; d[i * 4 + 2] = 0; d[i * 4 + 3] = 255;
  }
  const t = new THREE.DataTexture(d, S, S); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}

/** Ombra di fronde d'ulivo: grigio (1 = luce), ripetibile. */
export function leafShadow(S = 768) {
  const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), r = rng(23);
  g.fillStyle = '#fff'; g.fillRect(0, 0, S, S);
  const leaf = (x, y, a, l, w) => { for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) { g.save(); g.translate(x + ox, y + oy); g.rotate(a); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * .45, -w, l, 0); g.quadraticCurveTo(l * .45, w, 0, 0); g.fill(); g.restore(); } };
  for (let b = 0; b < 5; b++) {
    let x = r() * S, y = r() * S, a = r() * 6.28; const soft = 3 + b * 2.6; g.filter = `blur(${soft}px)`;
    g.fillStyle = `rgba(0,0,0,${.85 - b * .1})`; g.strokeStyle = g.fillStyle; g.lineWidth = 5;
    for (let i = 0; i < 24; i++) {
      const nx = x + Math.cos(a) * 24, ny = y + Math.sin(a) * 24;
      for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) { g.beginPath(); g.moveTo(x + ox, y + oy); g.lineTo(nx + ox, ny + oy); g.stroke(); }
      x = nx; y = ny; a += (r() - .5) * .22;
      const l = 62 + r() * 46; leaf(x, y, a + .55 + r() * .35, l, 13 + r() * 5); leaf(x, y, a - .55 - r() * .35, l, 13 + r() * 5);
    }
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; return t;
}

/** Granito: colore e rilievo da una sola passata. */
export function granite(S = 1024) {
  const mk = () => { const c = document.createElement('canvas'); c.width = c.height = S; return c; };
  const c = mk(), b = mk(), g = c.getContext('2d'), k = b.getContext('2d'), r = rng(91);
  g.fillStyle = '#b1afa9'; g.fillRect(0, 0, S, S); k.fillStyle = '#8c8c8c'; k.fillRect(0, 0, S, S);
  const cols = ['#dbdad6', '#908e89', '#66645f', '#c6c3bc', '#a39f97', '#42403c'];
  for (let i = 0; i < 26000; i++) {
    const x = r() * S, y = r() * S, q = r(), s = q > .985 ? 3 + r() * 3 : .7 + r() * 2.2;
    g.globalAlpha = .28 + r() * .5; g.fillStyle = cols[(r() * cols.length) | 0]; g.beginPath(); g.ellipse(x, y, s, s * (.5 + r() * .5), r() * 3, 0, 6.3); g.fill();
    if (q > .8) { k.globalAlpha = .5; k.fillStyle = r() > .5 ? '#444' : '#c4c4c4'; k.beginPath(); k.arc(x, y, s * .9, 0, 6.3); k.fill(); }
  }
  const tx = (cv, srgb) => { const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  return { map: tx(c, true), bump: tx(b, false) };
}

/** Cielo di mezzogiorno per i riflessi: volta chiara, sole, muro bianco, terra calda. */
export function skyEnv(renderer) {
  const s = new THREE.Scene();
  s.add(new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 d; void main(){ float y = normalize(d).y; vec3 c = mix(vec3(.86,.83,.75), vec3(.78,.90,1.05), smoothstep(-.05,.5,y)); c = mix(c, vec3(.50,.47,.38), smoothstep(.0,-.35,y)); gl_FragColor = vec4(c * .9, 1.0); }` })));
  const box = (w, h, x, y, z, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(i, i, i * .97), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  box(4.4, 4.4, -7, 9, 7, 16); box(2.4, 9, 11, 5, 5, 3.2); box(12, 2, 0, 12, -5, 2.4);
  const p = new THREE.PMREMGenerator(renderer), rt = p.fromScene(s, .012, .1, 60); p.dispose(); return rt.texture;
}

/** Forma dell'oliva: ovoide con una punta appena accennata. */
export function oliveGeo(seg = 20, rows = 14) {
  const pts = []; for (let i = 0; i <= rows; i++) { const t = (i / rows) * Math.PI, y = -Math.cos(t), r = Math.sin(t) * (.76 - .05 * y); pts.push(new THREE.Vector2(Math.max(r, 0.0001), y * (y > 0 ? 1.04 : 1) + (y > .985 ? .03 : 0))); }
  const g = new THREE.LatheGeometry(pts, seg); g.computeVertexNormals(); return g;
}

/** Buccia: verde e viola che si mescolano secondo la maturazione, lenticelle chiare, pruina ai bordi. */
export function oliveMat({ instanced = true, detail = 1, ripe = null } = {}) {
  const m = new THREE.MeshPhysicalMaterial({ roughness: .3, clearcoat: .55, clearcoatRoughness: .16, envMapIntensity: .85 });
  const u = { uRipe: ripe || { value: 0 }, uDet: { value: detail } }; m.userData.u = u;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vO; varying float vR; varying float vK; uniform float uRipe; ${instanced ? 'attribute vec2 aO;' : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n vO = position; ${instanced ? 'vR = aO.x; vK = aO.y;' : 'vR = uRipe; vK = 0.0;'}`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vO; varying float vR; varying float vK; uniform float uDet; ${NOISE3}`)
      .replace('#include <color_fragment>', `
        vec3 q = vO + vK * 7.0;
        float a = n3(q * 1.7) * .62 + n3(q * 4.1) * .28 + n3(q * 11.0) * .10;
        float rp = smoothstep(-.20, .20, vR * 1.5 - .25 - a + .12 * vO.y);
        vec3 gr = mix(vec3(.135, .205, .012), vec3(.300, .345, .035), n3(q * 2.3 + 4.0) * .7 + .3 * fract(vK * 1.7));
        vec3 wine = mix(vec3(.135, .020, .060), vec3(.034, .010, .034), smoothstep(.35, .95, vR + (a - .5) * .5));
        vec3 c = mix(gr, wine, rp);
        c = mix(c, vec3(.33, .16, .07), (1.0 - abs(rp * 2.0 - 1.0)) * .32);
        ${detail > 1 ? 'vec3 cell = q * 17.0; vec3 ci = floor(cell), cf = fract(cell) - .5; float ld = length(cf - (vec3(h31(ci), h31(ci + 3.0), h31(ci + 7.0)) - .5) * .5); c = mix(c, c * 1.5 + vec3(.05, .05, .02), smoothstep(.16, .07, ld) * step(.45, h31(ci + 5.0)) * .75);' : ''}
        float bloom = n3(q * 3.0 + 9.0) * n3(q * 9.0 + 2.0);
        c = mix(c, vec3(.30, .34, .42), bloom * (.12 + .34 * rp));
        diffuseColor.rgb = c;`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = .24 + .42 * bloom;');
  };
  m.customProgramCacheKey = () => `oliva${instanced}${detail}`;
  return m;
}
