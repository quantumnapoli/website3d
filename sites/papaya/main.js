// Papaya — "Da mezzogiorno all'alba a Zrće"
// Lo scroll è la giornata: il drone arriva dal mare (video MAGI-2), poi la papaya 3D attraversa
// mezzogiorno, tramonto, notte e alba; i coriandoli esplodono a ogni capitolo e alla fine disegnano la stella del logo.
import {
  THREE, gsap, ScrollTrigger, reducedMotion, isMobile, webglAvailable, smoothScroll,
  createStage, autoReveal, boot, loadTexture, mediaReady, customCursor, noWebGLFallback,
} from './_shared/engine/core.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const sfx = (name, ...a) => window.w3dAudio?.sfx(name, ...a);
const GL = webglAvailable();
const touch = window.matchMedia('(hover: none)').matches;

/* ---------------------------------------------------------------- video: sorgente leggera su mobile */
const heroVideo = $('#heroVideo');
const nightVideo = $('#nightVideo');
if (isMobile) {
  [heroVideo, nightVideo].forEach((v) => { if (v.dataset.posterMobile) v.poster = v.dataset.posterMobile; if (v.dataset.mobile) v.src = v.dataset.mobile; });
}

/** Scrub manuale: un solo seek per frame, mai mentre il video sta già cercando, solo se la sezione è attiva. */
function makeScrub(video) {
  const st = { target: 0, on: false };
  video.pause();
  gsap.ticker.add(() => {
    if (!st.on || video.seeking || video.readyState < 2) return;
    const d = video.duration || 0;
    if (!d) return;
    const t = Math.min(d - 0.05, Math.max(0, st.target * d));
    if (Math.abs(video.currentTime - t) > 1 / 40) video.currentTime = t;
  });
  return st;
}
const heroScrub = makeScrub(heroVideo);
const nightScrub = makeScrub(nightVideo);

/* ---------------------------------------------------------------- stati della giornata */
const C = (h) => new THREE.Color(h);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
// ogni stato: cielo (gradiente), luci, camera, papaya, disco-finestra sulla foto, coriandoli
const S = {
  hero: {
    bgTop: C('#5cc3f0'), bgBot: C('#bbe4f7'), bgA: 0, key: C('#fff3c4'), keyI: 2.8, keyPos: V(3, 6, 6),
    hemiSky: C('#ffffff'), hemiGround: C('#7fc7ea'), hemiI: 1.3, rim: C('#fdd835'), rimI: 10,
    cam: V(0, 0.15, 7.8), look: V(0, 0, 0), papS: 1, papY: 0, rotY: -0.42, rotX: 0.1, rotZ: -0.12,
    diskS: 0, diskMix: 0, glow: 0.3, morph: 0, conf: 1, offX: isMobile ? 0 : 0.27, offY: isMobile ? -0.1 : 0,
  },
  day: [
    { // mezzogiorno
      bgTop: C('#4fb9ec'), bgBot: C('#bbe4f7'), bgA: 1, key: C('#fff1c0'), keyI: 2.7, keyPos: V(3, 7, 5),
      hemiSky: C('#ffffff'), hemiGround: C('#8fd0ee'), hemiI: 1.25, rim: C('#fdd835'), rimI: 10,
      cam: V(0, 0.2, 7.6), look: V(0, 0, 0), papS: 1, papY: 0, rotY: -0.38, rotX: 0.08, rotZ: -0.1,
      diskS: 1, diskMix: 0, glow: 0.28, morph: 0, conf: 1, offX: isMobile ? 0 : 0.2, offY: isMobile ? 0.25 : 0,
    },
    { // tramonto
      bgTop: C('#ff5e3a'), bgBot: C('#fdc341'), bgA: 1, key: C('#ff9a4a'), keyI: 2.6, keyPos: V(-6, 1.2, 4),
      hemiSky: C('#ffd2a1'), hemiGround: C('#b62686'), hemiI: 0.95, rim: C('#ff3f9c'), rimI: 14,
      cam: V(3.4, 0.5, 6.6), look: V(0, 0, 0), papS: 1, papY: 0, rotY: 0.5, rotX: 0.02, rotZ: 0.08,
      diskS: 1, diskMix: 1, glow: 0.38, morph: 0, conf: 1, offX: isMobile ? 0 : 0.2, offY: isMobile ? 0.25 : 0,
    },
    { // notte
      bgTop: C('#07020a'), bgBot: C('#3a0a33'), bgA: 1, key: C('#ff4fc0'), keyI: 2.4, keyPos: V(4, 3, 4),
      hemiSky: C('#6a1d60'), hemiGround: C('#050008'), hemiI: 0.55, rim: C('#38c8ff'), rimI: 22,
      cam: V(0.6, -0.5, 6.4), look: V(0, 0.1, 0), papS: 0.82, papY: -0.15, rotY: -0.75, rotX: 0.12, rotZ: -0.2,
      diskS: 1.08, diskMix: 2, glow: 0.85, morph: 1, conf: 1, offX: isMobile ? 0 : 0.2, offY: isMobile ? 0.25 : 0,
    },
    { // alba
      bgTop: C('#f2b9d3'), bgBot: C('#ffe3c4'), bgA: 1, key: C('#ffd3b4'), keyI: 2.1, keyPos: V(0, 2.5, -6),
      hemiSky: C('#fff1f6'), hemiGround: C('#e7b0d3'), hemiI: 1.25, rim: C('#ffb36b'), rimI: 16,
      cam: V(0, 3.2, 6.8), look: V(0, -0.1, 0), papS: 1, papY: 0, rotY: 0.25, rotX: -0.05, rotZ: 0.06,
      diskS: 1.02, diskMix: 3, glow: 0.35, morph: 0, conf: 1, offX: isMobile ? 0 : 0.2, offY: isMobile ? 0.25 : 0,
    },
  ],
  finale: {
    bgTop: C('#d2399f'), bgBot: C('#7c0f5a'), bgA: 1, key: C('#ffffff'), keyI: 2.4, keyPos: V(2, 4, 6),
    hemiSky: C('#ffffff'), hemiGround: C('#b62686'), hemiI: 1.1, rim: C('#fdd835'), rimI: 12,
    cam: V(0, 0, 8.6), look: V(0, 0, 0), papS: 0, papY: 0.5, rotY: 0, rotX: 0, rotZ: 0,
    diskS: 0, diskMix: 3, glow: 0.45, morph: 1, conf: 1, offX: 0, offY: isMobile ? -0.14 : -0.17,
  },
};
const KEYS = Object.keys(S.hero);
const HALO_Y = new THREE.Color('#fdd835');
const hv1 = new THREE.Vector3(), hv2 = new THREE.Vector3();
function cloneState(s) {
  const o = {};
  KEYS.forEach((k) => { o[k] = s[k]?.clone ? s[k].clone() : s[k]; });
  return o;
}
function mixState(out, a, b, t) {
  KEYS.forEach((k) => {
    if (a[k]?.isColor) out[k].copy(a[k]).lerp(b[k], t);
    else if (a[k]?.isVector3) out[k].copy(a[k]).lerp(b[k], t);
    else out[k] = lerp(a[k], b[k], t);
  });
  return out;
}

/* ---------------------------------------------------------------- scena 3D */
// profilo della papaya (stesso in JS e GLSL): t 0 = base larga, 1 = picciolo
const PROFILE_GLSL = 'float prof(float t){ t=clamp(t,0.0,1.0); return 0.95*pow(max(sin(3.14159265*t),0.0),0.62)*(1.0-0.42*t); }';
const prof = (t) => 0.95 * Math.pow(Math.max(Math.sin(Math.PI * clamp01(t)), 0), 0.62) * (1 - 0.42 * t);
const PH = 2.5; // altezza del frutto

function buildPapaya() {
  const group = new THREE.Group();
  const N = 72;
  const pts = [];
  for (let i = 0; i <= N; i++) { const t = i / N; pts.push(new THREE.Vector2(Math.max(prof(t), 0.0005), -PH / 2 + PH * t)); }

  // buccia: mezzo solido di rotazione (z <= 0), colori per vertice verde → giallo → arancio
  const skinGeo = new THREE.LatheGeometry(pts, isMobile ? 40 : 64, Math.PI / 2, Math.PI);
  const pos = skinGeo.attributes.position;
  const col = new Float32Array(pos.count * 3);
  const green = C('#4f8f2a'), lime = C('#9cc83a'), yellow = C('#f6c431'), orange = C('#f08a2c'), tmp = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const t = (y + PH / 2) / PH;
    const n = Math.sin(x * 9.1 + y * 5.3) * Math.sin(z * 7.7 - y * 3.1) * 0.5 + 0.5; // screziatura
    tmp.copy(yellow).lerp(orange, smooth(0.45, 0.05, t) * 0.55);
    tmp.lerp(lime, smooth(0.35, 0.75, t));
    tmp.lerp(green, smooth(0.62, 0.95, t) * 0.9 + n * 0.18);
    col.set([tmp.r, tmp.g, tmp.b], i * 3);
  }
  skinGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const skin = new THREE.Mesh(skinGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.02, side: THREE.FrontSide }));
  group.add(skin);

  // faccia tagliata: polpa con shader (bordo di buccia, polpa corallo con fibre, cavità dei semi)
  const shape = new THREE.Shape();
  pts.forEach((p, i) => (i ? shape.lineTo(p.x, p.y) : shape.moveTo(p.x, p.y)));
  for (let i = pts.length - 1; i >= 0; i--) shape.lineTo(-pts[i].x, pts[i].y);
  const faceUniforms = { uKey: { value: C('#ffffff') }, uAmb: { value: 1 }, uTime: { value: 0 } };
  const face = new THREE.Mesh(new THREE.ShapeGeometry(shape, 1), new THREE.ShaderMaterial({
    uniforms: faceUniforms,
    vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: `
      ${PROFILE_GLSL}
      uniform vec3 uKey; uniform float uAmb; uniform float uTime; varying vec2 vP;
      void main(){
        float t = (vP.y + ${(PH / 2).toFixed(3)}) / ${PH.toFixed(3)};
        float R = max(prof(t), 0.001);
        float e = abs(vP.x) / R;
        vec2 cp = vec2(vP.x / 0.40, (vP.y + 0.22) / (vP.y > -0.22 ? 0.86 : 0.62));
        float d = length(cp);
        float ang = atan(vP.x, vP.y + 0.22);
        float fib = sin(ang * 70.0 + d * 6.0) * 0.5 + 0.5;
        vec3 flesh = mix(vec3(1.0, 0.47, 0.22), vec3(0.98, 0.33, 0.17), smoothstep(1.9, 1.0, d));
        flesh = mix(flesh, vec3(1.0, 0.70, 0.30), smoothstep(0.78, 0.94, e));
        flesh *= 0.93 + 0.07 * fib;
        vec3 cav = mix(vec3(0.55, 0.12, 0.06), vec3(0.83, 0.25, 0.10), smoothstep(0.2, 1.0, d));
        vec3 c = mix(cav, flesh, smoothstep(0.96, 1.04, d));
        c = mix(c, vec3(0.99, 0.86, 0.36), smoothstep(0.93, 0.955, e));
        c = mix(c, vec3(0.36, 0.62, 0.18), smoothstep(0.972, 0.99, e));
        float rim = smoothstep(1.06, 1.0, d) * smoothstep(0.9, 1.0, d);
        c += vec3(1.0, 0.75, 0.5) * rim * 0.18;
        float sheen = pow(clamp(1.0 - abs(vP.y - 0.35 - vP.x * 0.5) * 1.2, 0.0, 1.0), 6.0) * (1.0 - smoothstep(0.9, 1.0, e));
        c = c * (0.55 * uAmb + 0.55 * uKey) + uKey * sheen * 0.22;
        gl_FragColor = vec4(c, 1.0);
      }`,
  }));
  face.position.z = 0.001;
  group.add(face);

  // semi: neri e lucidi, a mucchio nella cavità
  const seedCount = isMobile ? 60 : 96;
  const seedGeo = new THREE.SphereGeometry(0.062, isMobile ? 10 : 14, isMobile ? 8 : 10);
  const seeds = new THREE.InstancedMesh(seedGeo, new THREE.MeshStandardMaterial({ color: 0x0c0907, roughness: 0.14, metalness: 0.05 }), seedCount);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), p = new THREE.Vector3();
  let placed = 0, guard = 0;
  while (placed < seedCount && guard++ < 5000) {
    const a = Math.random() * Math.PI * 2, r = Math.pow(Math.random(), 0.7) * 0.92;
    const x = Math.cos(a) * r * 0.36, yy = Math.sin(a) * r;
    const y = -0.22 + (yy > 0 ? yy * 0.78 : yy * 0.55);
    p.set(x, y, 0.03 + Math.random() * 0.035 + (1 - r) * 0.03);
    e.set(Math.random() * 3, Math.random() * 3, Math.random() * 3); q.setFromEuler(e);
    const s = 0.75 + Math.random() * 0.45; sc.set(s, s * 1.12, s * 0.85);
    seeds.setMatrixAt(placed++, m.compose(p, q, sc));
  }
  group.add(seeds);
  return { group, faceUniforms };
}

// sfondo: gradiente a tutto schermo disegnato per primo (colori sRGB scritti diretti)
function buildBackdrop() {
  const u = {
    uTop: { value: C('#4fb9ec') }, uBot: { value: C('#bbe4f7') }, uA: { value: 0 }, uSun: { value: new THREE.Vector2(0.68, 0.5) },
    // alone del disco-sole: centro e raggio sullo schermo (in altezze), colore e intensità
    uHC: { value: new THREE.Vector2(0.5, 0.5) }, uHR: { value: 0.3 }, uAsp: { value: 1.6 }, uHCol: { value: C('#fdd835') }, uHOp: { value: 0 },
  };
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: u, depthTest: false, depthWrite: false,
    // premoltiplicato: il gradiente copre con uA, l'alone si somma anche sopra il video dell'hero
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `uniform vec3 uTop; uniform vec3 uBot; uniform float uA; uniform vec2 uSun; varying vec2 vUv;
      uniform vec2 uHC; uniform float uHR; uniform float uAsp; uniform vec3 uHCol; uniform float uHOp;
      void main(){ vec3 c = mix(uBot, uTop, smoothstep(0.0, 1.0, vUv.y));
        float g = smoothstep(0.75, 0.0, distance(vUv * vec2(1.6, 1.0), uSun * vec2(1.6, 1.0)));
        c += (uBot * 0.35 + 0.05) * g * 0.6;
        float r = length((vUv - uHC) * vec2(uAsp, 1.0)) / uHR;
        float rho = clamp((r - 1.0) / 0.55, 0.0, 1.0);
        float h = 0.34 * (1.0 - smoothstep(0.0, 1.0, rho)) * (1.0 - rho);
        gl_FragColor = vec4(c * uA + uHCol * h * uHOp, uA); }`,
  }));
  mesh.frustumCulled = false;
  // lista opaca (con fusione su misura) e renderOrder minimo: il cielo si disegna per primo,
  // poi la papaya opaca davanti-dietro con lo z-buffer che scarta i frammenti coperti
  mesh.renderOrder = -10;
  return { mesh, u };
}

// disco-finestra: il sole (o la luna) dentro cui si vede la foto del capitolo, con passaggio a tendina dal basso
function buildDisk(texs) {
  // due sole texture campionate per frame (capitolo corrente e successivo): le altre restano ferme in memoria
  const crop = (t) => new THREE.Vector4(t.repeat.x, t.repeat.y, t.offset.x, t.offset.y);
  const u = {
    tA: { value: texs[0] }, tB: { value: texs[1] }, cA: { value: crop(texs[0]) }, cB: { value: crop(texs[1]) },
    uF: { value: 0 }, uTint: { value: C('#ffffff') }, uOp: { value: 1 },
  };
  const setMix = (m) => {
    const i = Math.min(3, Math.floor(m)), j = Math.min(3, i + 1);
    u.tA.value = texs[i]; u.tB.value = texs[j]; u.cA.value.copy(crop(texs[i])); u.cB.value.copy(crop(texs[j]));
    u.uF.value = m - i;
  };
  // l'alone del sole non è una mesh: lo disegna il cielo (buildBackdrop) nello stesso passaggio a tutto schermo
  const disk = new THREE.Mesh(new THREE.CircleGeometry(1, 96), new THREE.ShaderMaterial({
    uniforms: u, blending: THREE.CustomBlending, depthWrite: true,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: `uniform sampler2D tA; uniform sampler2D tB; uniform vec4 cA; uniform vec4 cB;
      uniform float uF; uniform vec3 uTint; uniform float uOp; varying vec2 vUv;
      void main(){
        vec2 q = vUv;
        float r = distance(vUv, vec2(0.5)) * 2.0;
        float f = uF;
        vec2 uv = (q - 0.5) * 0.92 + 0.5;
        float edge = smoothstep(f * 1.08 - 0.04, f * 1.08, q.y);
        vec3 c = texture2D(tA, uv * cA.xy + cA.zw).rgb;
        if (f > 0.001) c = mix(texture2D(tB, uv * cB.xy + cB.zw).rgb, c, edge);
        float band = smoothstep(0.03, 0.0, abs(q.y - f * 1.08 + 0.02)) * step(0.001, f) * step(f, 0.999);
        c += vec3(1.0, 0.9, 0.5) * band * 0.8;
        c *= mix(1.0, 0.82, smoothstep(0.6, 1.0, r));
        gl_FragColor = vec4(c * uTint, uOp * smoothstep(1.0, 0.985, r));
      }`,
  }));
  disk.renderOrder = -5;
  const g = new THREE.Group();
  g.add(disk);
  return { group: g, u, setMix };
}

// coriandoli: InstancedMesh nei colori ufficiali, fisica a molla (deriva, esplosioni, mouse/tocco, morph nella stella)
function buildConfetti(starPts) {
  const N = isMobile ? 240 : 540;
  const geo = new THREE.PlaneGeometry(0.15, 0.075);
  const mat = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.45, metalness: 0.2, transparent: true });
  const glowU = { value: 0.3 };
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uGlow = glowU;
    sh.fragmentShader = 'uniform float uGlow;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * uGlow;');
  };
  const mesh = new THREE.InstancedMesh(geo, mat, N);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const pal = [['#b62686', 0.34], ['#fdd835', 0.3], ['#bbe4f7', 0.14], ['#4caf50', 0.1], ['#ffffff', 0.12]];
  const P = new Float32Array(N * 3), Vv = new Float32Array(N * 3), H = new Float32Array(N * 3), T = new Float32Array(N * 3);
  const R = new Float32Array(N * 3), W = new Float32Array(N * 3), ph = new Float32Array(N), sz = new Float32Array(N);
  const tmpC = new THREE.Color();
  for (let i = 0; i < N; i++) {
    let x, y, z;
    do { x = (Math.random() - 0.5) * 18; y = (Math.random() - 0.5) * 10; z = -6 + Math.random() * 8.5; } while (Math.hypot(x, y) < 1.9 && z > -2.5);
    H.set([x, y, z], i * 3); P.set([x, y - 6 - Math.random() * 6, z], i * 3);
    // bersaglio del morph: 72% nella stella del logo (campionata dal PNG ufficiale), 28% sull'anello aperto a destra
    if (Math.random() < 0.72 && starPts.length) {
      const s = starPts[(Math.random() * starPts.length) | 0];
      T.set([s[0] + (Math.random() - 0.5) * 0.02, s[1] + (Math.random() - 0.5) * 0.02, (Math.random() - 0.5) * 0.25], i * 3);
    } else {
      const a = THREE.MathUtils.degToRad(42 + Math.random() * 276);
      const rr = 1.36 + (Math.random() - 0.5) * 0.05;
      T.set([Math.cos(a) * rr, Math.sin(a) * rr, (Math.random() - 0.5) * 0.2], i * 3);
    }
    R.set([Math.random() * 6, Math.random() * 6, Math.random() * 6], i * 3);
    W.set([(Math.random() - 0.5) * 4, (Math.random() - 0.5) * 4, (Math.random() - 0.5) * 4], i * 3);
    ph[i] = Math.random() * 100; sz[i] = 0.7 + Math.random() * 0.7;
    let r = Math.random(), k = 0;
    while (k < pal.length - 1 && r > pal[k][1]) { r -= pal[k][1]; k++; }
    mesh.setColorAt(i, tmpC.set(pal[k][0]));
  }
  mesh.instanceColor.needsUpdate = true;
  mesh.frustumCulled = false;
  mesh.renderOrder = 1;

  const o = new THREE.Object3D();
  const api = {
    mesh, glowU, N,
    morph: 0, starScale: 2.4, starCenter: new THREE.Vector3(0, 0, -0.6), spin: 1, lift: 0,
    pointer: new THREE.Vector3(9e3, 9e3, 0), pointerOn: false,
    burst(center = new THREE.Vector3(), power = 16, radius = 99) {
      for (let i = 0; i < N; i++) {
        const dx = P[i * 3] - center.x, dy = P[i * 3 + 1] - center.y, dz = P[i * 3 + 2] - center.z;
        const d = Math.hypot(dx, dy, dz) || 1;
        if (d > radius) continue;
        const f = power * (0.4 + Math.random() * 0.9) * (radius < 99 ? (1 - d / radius) : 1);
        Vv[i * 3] += (dx / d + (Math.random() - 0.5) * 0.6) * f;
        Vv[i * 3 + 1] += (dy / d + (Math.random() - 0.3) * 0.6) * f;
        Vv[i * 3 + 2] += (dz / d + (Math.random() - 0.5) * 0.6) * f * 0.6;
      }
    },
    update(t, dt) {
      const damp = Math.pow(0.9, dt * 60);
      const mo = this.morph, ss = this.starScale, sc = this.starCenter, px = this.pointer.x, py = this.pointer.y;
      // molla più rigida quando i coriandoli devono comporre la stella: la forma si legge in meno di un secondo
      const k = 2.6 + mo * 7;
      for (let i = 0; i < N; i++) {
        const j = i * 3, f = ph[i];
        let tx = H[j] + Math.sin(t * 0.45 + f) * 0.45;
        let ty = H[j + 1] + Math.cos(t * 0.38 + f * 1.3) * 0.4 + this.lift;
        let tz = H[j + 2] + Math.sin(t * 0.3 + f * 0.7) * 0.3;
        if (mo > 0.001) {
          const wob = 0.035 * Math.sin(t * 2 + f);
          tx = lerp(tx, sc.x + T[j] * ss + wob, mo);
          ty = lerp(ty, sc.y + T[j + 1] * ss + wob, mo);
          tz = lerp(tz, sc.z + T[j + 2] * ss, mo);
        }
        let ax = (tx - P[j]) * k, ay = (ty - P[j + 1]) * k, az = (tz - P[j + 2]) * k;
        if (this.pointerOn) {
          const dx = P[j] - px, dy = P[j + 1] - py, d2 = dx * dx + dy * dy;
          if (d2 < 2.2) { const d = Math.sqrt(d2) || 0.01, fpush = (1 - d / 1.48) * 38; ax += (dx / d) * fpush; ay += (dy / d) * fpush; }
        }
        Vv[j] = (Vv[j] + ax * dt) * damp; Vv[j + 1] = (Vv[j + 1] + ay * dt) * damp; Vv[j + 2] = (Vv[j + 2] + az * dt) * damp;
        P[j] += Vv[j] * dt; P[j + 1] += Vv[j + 1] * dt; P[j + 2] += Vv[j + 2] * dt;
        const sp = (this.spin + Math.min(6, Math.abs(Vv[j]) + Math.abs(Vv[j + 1]))) * dt;
        R[j] += W[j] * sp; R[j + 1] += W[j + 1] * sp; R[j + 2] += W[j + 2] * sp * 0.5;
        o.position.set(P[j], P[j + 1], P[j + 2]);
        o.rotation.set(R[j], R[j + 1], R[j + 2]);
        o.scale.setScalar(sz[i] * (mo > 0.5 ? lerp(1, 0.85, (mo - 0.5) * 2) : 1));
        o.updateMatrix();
        mesh.setMatrixAt(i, o.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
  return api;
}

// punti della stella campionati dalla maschera ricavata dal logo ufficiale
function loadStarPoints(url) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
      const g = c.getContext('2d'); g.drawImage(img, 0, 0);
      const d = g.getImageData(0, 0, c.width, c.height).data;
      const pts = [], s = Math.max(c.width, c.height) / 2;
      for (let y = 0; y < c.height; y += 1) for (let x = 0; x < c.width; x += 1) {
        // la maschera è in scala di grigi: il canale rosso porta la copertura
        if (d[(y * c.width + x) * 4] > 140) pts.push([(x - c.width / 2) / s, -(y - c.height / 2) / s]);
      }
      resolve(pts);
    };
    img.onerror = () => resolve([]);
    img.src = url;
  });
}

/* ---------------------------------------------------------------- avvio */
const lenis = smoothScroll();
const nav = $('.nav');
let stage = null, world = null;
const prog = { hero: 0, day: 0, mode: 'hero', fin: 0 };

async function init3D() {
  if (!GL) { noWebGLFallback(); return; }
  stage = createStage({ fov: 34, cameraPosition: [0, 0.15, 7.8], toneMapping: THREE.NoToneMapping, clearAlpha: 0, dprMax: 1.25 });
  const { scene, camera, renderer } = stage;
  const [starPts, ...texs] = await Promise.all([
    loadStarPoints('media/brand/star-mask.png'),
    loadTexture('media/official/palco-giorno.webp'),
    loadTexture('media/official/tramonto.webp'),
    loadTexture('media/official/notte-coriandoli.webp'),
    loadTexture('media/alba.webp'),
  ]);
  // le foto vanno nel disco quadrato: ritaglio centrato (cover)
  texs.forEach((t) => {
    if (!t) return;
    const ar = t.image.width / t.image.height;
    if (ar > 1) { t.repeat.set(1 / ar, 1); t.offset.set((1 - 1 / ar) / 2, 0); } else { t.repeat.set(1, ar); t.offset.set(0, (1 - ar) / 2); }
    t.colorSpace = THREE.NoColorSpace; // lo shader scrive sRGB diretto
    // il disco guarda sempre la camera: niente anisotropia e mipmap senza interpolazione tra livelli (molto meno costoso)
    t.anisotropy = 1; t.minFilter = THREE.LinearMipmapNearestFilter;
  });
  // CircleGeometry ha UV [0,1]: applichiamo repeat/offset nello shader tramite trasformazione manuale
  const blank = new THREE.DataTexture(new Uint8Array([255, 200, 120, 255]), 1, 1); blank.needsUpdate = true;
  const tx = texs.map((t) => t || blank);

  const backdrop = buildBackdrop();
  scene.add(backdrop.mesh);
  const papaya = buildPapaya();
  const pivot = new THREE.Group();
  pivot.add(papaya.group);
  scene.add(pivot);
  const disk = buildDisk(tx);
  disk.group.position.set(0, 0.15, -2.6);
  disk.group.scale.setScalar(0.001);
  scene.add(disk.group);
  const confetti = buildConfetti(starPts);
  scene.add(confetti.mesh);

  const hemi = new THREE.HemisphereLight(0xffffff, 0x88ccee, 1.2);
  const key = new THREE.DirectionalLight(0xffffff, 2.5);
  const rim = new THREE.PointLight(0xfdd835, 10, 12, 1.6);
  rim.position.set(-2.4, 2.2, -2.2);
  const fill = new THREE.PointLight(0xffffff, 6, 10, 1.8);
  fill.position.set(1.5, -1, 4);
  scene.add(hemi, key, key.target, rim, fill);

  const cur = cloneState(S.hero), tgt = cloneState(S.hero), tmpA = cloneState(S.hero);
  const look = new THREE.Vector3();
  const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), hit = new THREE.Vector3();
  let entrance = { s: 0 };
  let lastCh = 0;
  let size = { w: innerWidth, h: innerHeight };
  stage.onResize((w, h) => { size = { w, h }; });

  // capitolo della giornata: chi lo calcola è la scena, chi lo mostra è il DOM
  function dayTarget(p) {
    const q = Math.min(3, p * 3.45);
    const i = Math.min(2, Math.floor(q));
    const f = smooth(0.5, 1, q - i);
    mixState(tgt, S.day[i], S.day[i + 1], q >= 3 ? 1 : f);
    tgt.diskMix = q >= 3 ? 3 : i + f;
    return q >= 3 ? 3 : i + (f > 0.5 ? 1 : 0);
  }

  stage.onFrame((t, dt, pointer) => {
    // 1. stato bersaglio dallo scroll
    let ch = -1;
    if (prog.mode === 'finale') {
      cloneInto(tgt, S.finale);
    } else {
      ch = dayTarget(prog.day);
      if (prog.hero < 1 && prog.day <= 0) {
        // hero: la papaya vola via mentre il drone parte, poi rientra nel disco quando l'iride si chiude
        const out = smooth(0.04, 0.3, prog.hero), back = smooth(0.8, 1, prog.hero);
        mixState(tmpA, S.hero, S.day[0], back);
        tmpA.papS = lerp(lerp(1, 0, out), 1, back);
        tmpA.papY = lerp(out * 1.6, 0, back);
        tmpA.diskS = back;
        tmpA.bgA = back;
        tmpA.conf = 1;
        cloneInto(tgt, tmpA);
      }
    }
    // 2. inerzia verso il bersaglio
    const a = 1 - Math.exp(-dt * (prog.mode === 'finale' ? 3.2 : 5.5));
    mixState(cur, cur, tgt, a);

    // 3. applica
    backdrop.u.uTop.value.copy(cur.bgTop); backdrop.u.uBot.value.copy(cur.bgBot); backdrop.u.uA.value = cur.bgA;
    hemi.color.copy(cur.hemiSky); hemi.groundColor.copy(cur.hemiGround); hemi.intensity = cur.hemiI;
    key.color.copy(cur.key); key.intensity = cur.keyI; key.position.copy(cur.keyPos);
    rim.color.copy(cur.rim); rim.intensity = cur.rimI;
    papaya.faceUniforms.uKey.value.copy(cur.key).lerp(new THREE.Color(1, 1, 1), 0.35);
    papaya.faceUniforms.uAmb.value = 0.55 + cur.hemiI * 0.4;
    camera.position.copy(cur.cam);
    camera.position.x += pointer.sx * 0.35; camera.position.y += pointer.sy * 0.22;
    look.copy(cur.look); camera.lookAt(look);
    const ox = cur.offX * size.w, oy = cur.offY * size.h;
    camera.setViewOffset(size.w, size.h, -ox, -oy, size.w, size.h);

    const es = entrance.s;
    // su schermi verticali la papaya si rimpicciolisce: il testo dei capitoli resta leggibile
    const s = cur.papS * es * (isMobile ? 0.8 : 1);
    pivot.visible = s > 0.01;
    pivot.scale.setScalar(Math.max(0.001, s));
    pivot.position.y = cur.papY + Math.sin(t * 1.1) * 0.06;
    pivot.rotation.set(cur.rotX + pointer.sy * -0.12, cur.rotY + pointer.sx * 0.35 + Math.sin(t * 0.5) * 0.06, cur.rotZ);
    disk.group.visible = cur.diskS > 0.01;
    disk.group.scale.setScalar(Math.max(0.001, cur.diskS * (isMobile ? 1.45 : 2.05)));
    disk.group.quaternion.copy(camera.quaternion);
    disk.setMix(cur.diskMix);
    // alone: centro e raggio del disco proiettati sullo schermo, passati al cielo
    camera.updateMatrixWorld();
    const bu = backdrop.u, dsc = disk.group.scale.x;
    hv1.copy(disk.group.position).project(camera);
    hv2.set(0, dsc, 0).applyQuaternion(camera.quaternion).add(disk.group.position).project(camera);
    bu.uHC.value.set(hv1.x * 0.5 + 0.5, hv1.y * 0.5 + 0.5);
    bu.uAsp.value = size.w / size.h;
    bu.uHR.value = Math.max(0.001, Math.hypot((hv2.x - hv1.x) * 0.5 * bu.uAsp.value, (hv2.y - hv1.y) * 0.5));
    bu.uHCol.value.copy(cur.rim).lerp(HALO_Y, 0.4);
    bu.uHOp.value = disk.group.visible ? (0.55 + cur.glow * 0.4) * Math.min(1, cur.diskS * 1.5) : 0;
    backdrop.mesh.visible = cur.bgA > 0.004 || bu.uHOp.value > 0.004;

    confetti.glowU.value = cur.glow;
    confetti.morph = cur.morph;
    confetti.starScale = prog.mode === 'finale' ? (isMobile ? 1.55 : 2.35) : (isMobile ? 1.25 : 1.75); // di notte la stella incornicia il disco
    confetti.starCenter.set(0, prog.mode === 'finale' ? 0 : 0.05, prog.mode === 'finale' ? 0 : -0.9);
    const vel = lenis ? Math.min(3, Math.abs(lenis.velocity) / 20) : 0;
    confetti.spin = 1 + vel * 4;
    confetti.lift = lenis ? Math.max(-0.6, Math.min(0.6, -lenis.velocity / 60)) : 0;

    // mouse: i coriandoli si scansano (sul piano z=0)
    if (!touch) {
      ray.setFromCamera({ x: pointer.x, y: pointer.y }, camera);
      if (ray.ray.intersectPlane(plane, hit)) { confetti.pointer.copy(hit); confetti.pointerOn = true; }
    }
    confetti.update(t, dt);

    // cambio capitolo: esplosione + DOM
    if (ch >= 0 && ch !== lastCh && prog.mode !== 'finale') {
      if (!reducedMotion) confetti.burst(new THREE.Vector3(0, 0, 0), ch === 2 ? 10 : 18);
      sfx('pop');
      lastCh = ch;
    }
    papaya.faceUniforms.uTime.value = t;
  });

  function cloneInto(out, s) { KEYS.forEach((k) => { if (out[k]?.copy) out[k].copy(s[k]); else out[k] = s[k]; }); }

  // tocco: esplosione locale nel punto toccato (variante touch del mouse)
  window.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (e.target.closest('a, button')) return;
    const nx = (e.clientX / innerWidth) * 2 - 1, ny = -(e.clientY / innerHeight) * 2 + 1;
    ray.setFromCamera({ x: nx, y: ny }, camera);
    if (ray.ray.intersectPlane(plane, hit)) { confetti.burst(hit.clone(), 14, 3.2); sfx('pop'); }
  }, { passive: true });

  world = {
    confetti, entrance,
    enter() {
      gsap.to(entrance, { s: 1, duration: reducedMotion ? 0.01 : 1.6, ease: 'elastic.out(1, 0.55)', delay: 0.15 });
      if (!reducedMotion) gsap.delayedCall(0.35, () => confetti.burst(new THREE.Vector3(0, 0, 0), 20));
    },
    starBurst() { if (!reducedMotion) confetti.burst(new THREE.Vector3(0, 0, 0), 12); },
  };
}

/* ---------------------------------------------------------------- DOM: hero */
function setupHero() {
  const facts = $('.hero__facts');
  const media = $('.hero-media');
  const cue = $('.hero__cue');
  const lede = $('.hero__lede');
  const kicker = $('.hero__kicker');
  const badge = $('.rank-badge');
  // centro dell'iride: dove sta il disco della scena
  const irisX = isMobile ? 50 : 70, irisY = isMobile ? 66 : 50;
  ScrollTrigger.create({
    trigger: '#hero', start: 'top top', end: 'bottom bottom',
    onUpdate: (s) => {
      prog.hero = s.progress;
      heroScrub.target = clamp01(s.progress / 0.8);
    },
    onToggle: (s) => { heroScrub.on = s.isActive || s.progress < 1; },
  });
  heroScrub.on = true;
  if (reducedMotion) return;
  const tl = gsap.timeline({ scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom bottom', scrub: true } });
  tl.to($$('.hero__line'), { yPercent: -70, opacity: 0, stagger: 0.04, ease: 'power2.in', duration: 0.18 }, 0.03)
    .to([kicker, lede], { y: -40, opacity: 0, duration: 0.15 }, 0.03)
    .to(cue, { opacity: 0, duration: 0.05 }, 0)
    .to(badge, { y: -30, opacity: 0, duration: 0.1 }, 0.1)
    .fromTo(facts, { opacity: 0, x: 60 }, { opacity: 1, x: 0, duration: 0.12, ease: 'power2.out' }, 0.55)
    .to(facts, { opacity: 0, x: -40, duration: 0.08 }, 0.76)
    .fromTo(media, { clipPath: `circle(150% at ${irisX}% ${irisY}%)` }, { clipPath: `circle(0% at ${irisX}% ${irisY}%)`, ease: 'power2.inOut', duration: 0.18 }, 0.82)
    .set(media, { visibility: 'hidden' }, 1);
}

/* ---------------------------------------------------------------- DOM: la giornata (pin) */
function setupDay() {
  const day = $('#giornata');
  const chapters = $$('.chapter');
  const rail = $$('.day__rail li');
  const clock = $('.day__clock-txt');
  const times = ['12:00', '20:00', '22:00', '06:00'];
  const themes = [
    { fg: '#0e2a47', acc: '#b62686', light: true },
    { fg: '#2a0718', acc: '#b62686', light: true, nav: false },
    { fg: '#ffffff', acc: '#d63aa2', light: false },
    { fg: '#3b1030', acc: '#b62686', light: true },
  ];
  // titoli divisi per riga
  chapters.forEach((ch) => {
    const h = $('.chapter__title', ch);
    const parts = h.innerHTML.split(/<br\s*\/?>/i);
    h.setAttribute('aria-label', h.textContent);
    h.innerHTML = parts.map((p) => `<span class="ln" aria-hidden="true"><span>${p}</span></span>`).join('');
  });
  let cur = 0;
  function shuffle(target) {
    if (reducedMotion) { clock.textContent = target; return; }
    const o = { k: 0 };
    gsap.to(o, {
      k: 1, duration: 0.55, ease: 'none',
      onUpdate: () => {
        clock.textContent = target.split('').map((c, i) => (c === ':' || o.k > (i + 1) / 6 ? c : String((Math.random() * 10) | 0))).join('');
      },
      onComplete: () => { clock.textContent = target; },
    });
    gsap.fromTo(clock, { yPercent: 18 }, { yPercent: 0, duration: 0.7, ease: 'expo.out' });
  }
  function show(i) {
    if (i === cur) return;
    const prev = chapters[cur], next = chapters[i];
    const dir = i > cur ? 1 : -1;
    cur = i;
    gsap.killTweensOf([$$('.ln > span', prev), $$('.ln > span', next), $$('.chapter__text, .chapter__eyebrow', prev), $$('.chapter__text, .chapter__eyebrow', next)]);
    gsap.to($$('.ln > span', prev), { yPercent: -110 * dir, duration: 0.45, ease: 'power3.in', stagger: 0.04 });
    gsap.to($$('.chapter__text, .chapter__eyebrow', prev), { opacity: 0, y: -20 * dir, duration: 0.3, onComplete: () => prev.classList.remove('is-on') });
    next.classList.add('is-on');
    gsap.fromTo($$('.ln > span', next), { yPercent: 110 * dir }, { yPercent: 0, duration: 0.8, ease: 'expo.out', stagger: 0.06, delay: 0.25 });
    gsap.fromTo($$('.chapter__text, .chapter__eyebrow', next), { opacity: 0, y: 24 * dir }, { opacity: 1, y: 0, duration: 0.7, ease: 'power3.out', delay: 0.4 });
    rail.forEach((li, k) => li.classList.toggle('is-on', k === i));
    day.style.setProperty('--day-fg', themes[i].fg);
    day.style.setProperty('--day-acc', themes[i].acc);
    day.style.setProperty('--day-bgpill', themes[i].light ? '#ffffff' : '#140a16');
    nav.classList.toggle('is-light', themes[i].nav ?? themes[i].light);
    shuffle(times[i]);
    sfx('whoosh');
  }
  ScrollTrigger.create({
    trigger: day, pin: true, start: 'top top', end: () => '+=' + innerHeight * 3.6, scrub: true,
    onUpdate: (s) => {
      prog.day = s.progress;
      const q = Math.min(3, s.progress * 3.45);
      const i = Math.min(2, Math.floor(q));
      const ch = q >= 3 ? 3 : i + (smooth(0.5, 1, q - i) > 0.5 ? 1 : 0);
      show(ch);
    },
    onToggle: (s) => { if (s.isActive) nav.classList.toggle('is-light', themes[cur].nav ?? themes[cur].light); },
    onLeaveBack: () => nav.classList.remove('is-light'),
  });
  // capitolo iniziale: entra dal basso con la sezione
  gsap.from($$('.ln > span', chapters[0]), { yPercent: 110, stagger: 0.08, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: day, start: 'top 70%' } });
}

/* ---------------------------------------------------------------- DOM: la notte (video da un oblò) */
function setupNight() {
  const iris = $('.night__iris');
  ScrollTrigger.create({
    trigger: '#notte', start: 'top top', end: 'bottom bottom',
    onUpdate: (s) => { nightScrub.target = s.progress; },
    onToggle: (s) => { nightScrub.on = s.isActive; },
  });
  // il video notturno si carica quando la giornata finisce
  ScrollTrigger.create({ trigger: '#giornata', start: 'top top', once: true, onEnter: () => { nightVideo.preload = 'auto'; nightVideo.load(); } });
  ScrollTrigger.create({ trigger: '#notte', start: 'top 60%', end: 'bottom top', onToggle: (s) => { if (s.isActive) nav.classList.remove('is-light'); } });
  if (reducedMotion) { gsap.set(iris, { clipPath: 'circle(75% at 50% 50%)' }); return; }
  gsap.fromTo(iris, { clipPath: 'circle(9% at 50% 50%)' }, { clipPath: 'circle(75% at 50% 50%)', ease: 'power2.in', scrollTrigger: { trigger: '#notte', start: 'top 92%', end: 'top top', scrub: true } });
  gsap.from('.night__title span', { yPercent: 100, opacity: 0, stagger: 0.12, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: '#notte', start: 'top top' } });
  gsap.from('.night__facts li', { y: 50, opacity: 0, stagger: 0.12, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: '#notte', start: '30% top', toggleActions: 'play none none reverse' } });
  // un leggero dolly sul video, oltre allo scrub
  gsap.fromTo('#nightVideo', { scale: 1.12 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '#notte', start: 'top top', end: 'bottom bottom', scrub: true } });
}

/* ---------------------------------------------------------------- DOM: classifica e marquee */
function setupRank() {
  const digits = $('.rank__digits');
  ScrollTrigger.create({
    trigger: '.rank', start: 'top 70%', once: true,
    onEnter: () => {
      if (reducedMotion) return;
      const o = { v: 100 };
      gsap.to(o, { v: 29, duration: 1.6, ease: 'expo.out', onUpdate: () => { digits.textContent = Math.round(o.v); } });
    },
  });
  if (!reducedMotion) {
    gsap.from('.bar i', { scaleY: 0, stagger: 0.07, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: '.rank__chart', start: 'top 85%' } });
    gsap.from('.bar b', { opacity: 0, y: 14, stagger: 0.07, duration: 0.6, scrollTrigger: { trigger: '.rank__chart', start: 'top 85%' } });
  }
  // marquee contrapposti (effetto 024): loop continuo, la velocità dello scroll li spinge
  $$('.marquee__row').forEach((row) => {
    const track = $('.marquee__track', row);
    track.innerHTML += track.innerHTML;
    $$('span, em', track).forEach((el, i) => { if (i >= track.children.length / 2) el.setAttribute('aria-hidden', 'true'); });
    const dir = +row.dataset.dir;
    let x = dir > 0 ? -50 : 0;
    let boost = 0;
    let visible = false;
    ScrollTrigger.create({ trigger: row, start: 'top bottom', end: 'bottom top', onToggle: (s) => { visible = s.isActive; }, onUpdate: (s) => { boost = Math.min(8, Math.abs(s.getVelocity()) / 300); } });
    gsap.ticker.add((time, dms) => {
      if (!visible || reducedMotion) return;
      x += dir * (0.012 + boost * 0.02) * (dms / 16.7) * (isMobile ? 1.4 : 1);
      boost *= 0.94;
      if (x <= -50) x += 50; if (x >= 0) x -= 50;
      track.style.transform = `translate3d(${x}%,0,0)`;
    });
  });
  ScrollTrigger.create({ trigger: '.rank', start: 'top 60px', end: 'bottom 60px', onToggle: (s) => nav.classList.toggle('is-light', s.isActive) });
  ScrollTrigger.create({ trigger: '.marquee', start: 'top 60px', end: 'bottom 60px', onToggle: (s) => { if (s.isActive) nav.classList.remove('is-light'); } });
}

/* ---------------------------------------------------------------- DOM: isola (parallax multilivello) */
function setupIsland() {
  ScrollTrigger.create({ trigger: '#isola', start: 'top 60px', end: 'bottom 60px', onToggle: (s) => nav.classList.toggle('is-light', s.isActive) });
  if (reducedMotion) return;
  $$('.ph').forEach((ph) => {
    const depth = +ph.dataset.depth;
    gsap.fromTo(ph, { y: 120 * depth }, { y: -120 * depth, ease: 'none', scrollTrigger: { trigger: '.island__collage', start: 'top bottom', end: 'bottom top', scrub: true } });
    gsap.fromTo($('img', ph), { yPercent: -12 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: ph, start: 'top bottom', end: 'bottom top', scrub: true } });
    gsap.from($('.ph__in', ph), { clipPath: 'inset(100% 0% 0% 0% round 22px)', duration: 1.3, ease: 'expo.out', scrollTrigger: { trigger: ph, start: 'top 90%' } });
  });
  // puntatore: i piani si spostano in base alla profondità (solo mouse)
  if (!touch) {
    const layers = $$('.ph__in').map((el, i) => ({ el, d: +$$('.ph')[i].dataset.depth }));
    const tos = layers.map(({ el }) => [gsap.quickTo(el, 'x', { duration: 0.8, ease: 'power3' }), gsap.quickTo(el, 'y', { duration: 0.8, ease: 'power3' })]);
    $('#isola').addEventListener('pointermove', (e) => {
      const nx = e.clientX / innerWidth - 0.5, ny = e.clientY / innerHeight - 0.5;
      layers.forEach(({ d }, i) => { tos[i][0](-nx * 26 * d); tos[i][1](-ny * 18 * d); });
    });
  }
  gsap.from('.island__facts li', { y: 40, opacity: 0, stagger: 0.1, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: '.island__facts', start: 'top 88%' } });
}

/* ---------------------------------------------------------------- DOM: esperienze (tilt 3D + ventaglio) */
function setupExperiences() {
  ScrollTrigger.create({ trigger: '#esperienze', start: 'top 60px', end: 'bottom 60px', onToggle: (s) => nav.classList.toggle('is-light', s.isActive) });
  const cards = $$('.card');
  if (!reducedMotion) {
    gsap.from(cards, { y: 120, rotate: (i) => (i % 2 ? 6 : -6), opacity: 0, stagger: 0.08, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: '.exp__grid', start: 'top 85%' } });
  }
  if (touch || reducedMotion) return;
  cards.forEach((card) => {
    const rx = gsap.quickTo(card, 'rotationX', { duration: 0.5, ease: 'power3' });
    const ry = gsap.quickTo(card, 'rotationY', { duration: 0.5, ease: 'power3' });
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      ry(((e.clientX - r.left) / r.width - 0.5) * 14);
      rx(-((e.clientY - r.top) / r.height - 0.5) * 12);
    });
    card.addEventListener('pointerleave', () => { rx(0); ry(0); });
  });
}

/* ---------------------------------------------------------------- finale + visibilità del canvas */
function setupFinale() {
  const canvas = $('#gl');
  let zoneA = true, zoneB = false;
  const apply = () => {
    const on = zoneA || zoneB;
    if (stage) stage.setActive(on);
    canvas.style.visibility = on ? 'visible' : 'hidden';
  };
  // zona A: dall'inizio finché l'oblò della notte copre lo schermo
  ScrollTrigger.create({ trigger: '#notte', start: 'top top', end: 'max', onToggle: (s) => { zoneA = !s.isActive; apply(); } });
  // zona B: il finale, dove i coriandoli disegnano la stella
  ScrollTrigger.create({
    trigger: '#finale', start: 'top bottom', end: 'bottom top',
    onToggle: (s) => {
      zoneB = s.isActive; prog.mode = s.isActive ? 'finale' : 'hero'; apply();
      if (s.isActive && world) { world.starBurst(); sfx('rise'); }
    },
  });
  ScrollTrigger.create({ trigger: '#finale', start: 'top 60px', end: 'bottom top', onToggle: (s) => { if (s.isActive) nav.classList.remove('is-light'); } });
  if (!reducedMotion) {
    gsap.from('.finale__title span', { yPercent: 110, opacity: 0, stagger: 0.12, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: '#finale', start: 'top 40%' } });
    gsap.from('.finale__ctas .btn, .finale__links, .finale__addr', { y: 30, opacity: 0, stagger: 0.08, duration: 0.8, ease: 'power3.out', scrollTrigger: { trigger: '.finale__ctas', start: 'top 92%' } });
  }
  // CTA: un'esplosione di coriandoli al passaggio
  $$('.finale .btn').forEach((b) => b.addEventListener('pointerenter', () => world?.starBurst()));
}

/* ---------------------------------------------------------------- microinterazioni */
function setupMagnets() {
  if (touch || reducedMotion) return;
  $$('.btn-magnet').forEach((el) => {
    const inner = el.querySelector('span');
    const x = gsap.quickTo(el, 'x', { duration: 0.6, ease: 'elastic.out(1,0.5)' }), y = gsap.quickTo(el, 'y', { duration: 0.6, ease: 'elastic.out(1,0.5)' });
    const ix = inner && gsap.quickTo(inner, 'x', { duration: 0.6, ease: 'power3' }), iy = inner && gsap.quickTo(inner, 'y', { duration: 0.6, ease: 'power3' });
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      x(dx * 0.25); y(dy * 0.35); if (ix) { ix(dx * 0.12); iy(dy * 0.12); }
    });
    el.addEventListener('pointerleave', () => { x(0); y(0); if (ix) { ix(0); iy(0); } });
  });
}

function heroIntro() {
  if (reducedMotion) return;
  gsap.from('.hero__word', { yPercent: 115, rotate: 4, duration: 1.2, ease: 'expo.out', stagger: 0.08, delay: 0.2 });
  gsap.from('.hero__kicker, .hero__lede, .rank-badge, .hero__cue', { y: 30, opacity: 0, duration: 1, ease: 'power3.out', stagger: 0.08, delay: 0.55 });
  gsap.from('.nav > *', { y: -30, opacity: 0, duration: 0.9, ease: 'power3.out', stagger: 0.06, delay: 0.3 });
}

/* ---------------------------------------------------------------- avvio */
(async function start() {
  if (!touch && !isMobile) { customCursor(); document.body.classList.add('has-cursor'); }
  const glReady = init3D().catch((e) => { console.warn('3D non disponibile', e); noWebGLFallback(); });
  // ordine: la sezione pinnata per prima, poi il resto (i trigger successivi tengono conto del pin-spacer)
  setupDay();
  setupHero();
  setupNight();
  setupRank();
  setupIsland();
  setupExperiences();
  setupFinale();
  setupMagnets();
  autoReveal();
  ScrollTrigger.refresh();
  await boot([mediaReady(heroVideo), glReady], {
    onReady: () => { heroIntro(); world?.enter(); },
  });
})();
