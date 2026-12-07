// Ologramma di particelle sopra il plinto: le quattro categorie come forme di punti che si sciolgono
// l'una nell'altra (morph sulla GPU, ritardo per punto, vortice a metà passaggio).
import * as THREE from 'three';

const TAU = Math.PI * 2;

// Campionamento delle superfici: ogni forma restituisce N punti (x, y, z) attorno all'origine, alta ~0,9 m.
function bottle(n, out) {
  const prof = [[0.0, 0.0], [0.2, 0.0], [0.21, 0.03], [0.21, 0.42], [0.16, 0.52], [0.075, 0.6], [0.065, 0.8], [0.075, 0.82], [0.0, 0.82]];
  const R = (y) => { for (let i = 1; i < prof.length; i++) if (y <= prof[i][1]) { const [r0, y0] = prof[i - 1], [r1, y1] = prof[i]; return r0 + (r1 - r0) * ((y - y0) / Math.max(1e-4, y1 - y0)); } return 0.07; };
  for (let i = 0; i < n; i++) { const y = Math.random() * 0.82, a = Math.random() * TAU, r = R(y); out.push(Math.cos(a) * r, y, Math.sin(a) * r); }
}
function ring(n, out) {
  const R = 0.3, r = 0.055, gem = Math.floor(n * 0.22);
  for (let i = 0; i < n - gem; i++) { const u = Math.random() * TAU, v = Math.random() * TAU; out.push((R + r * Math.cos(v)) * Math.cos(u), 0.42 + (R + r * Math.cos(v)) * Math.sin(u), r * Math.sin(v)); }
  for (let i = 0; i < gem; i++) { // ottaedro della gemma in cima
    let x = Math.random() * 2 - 1, y = Math.random() * 2 - 1, z = Math.random() * 2 - 1; const s = Math.abs(x) + Math.abs(y) + Math.abs(z);
    x /= s; y /= s; z /= s; out.push(x * 0.11, 0.85 + y * 0.11, z * 0.11);
  }
}
function arch(n, out) {
  // arco con varco: punti sulle due facce e sul bordo esterno
  const W = 0.62, H = 0.86, D = 0.16, w = 0.34, h = 0.6;
  let k = 0;
  while (k < n) {
    const x = (Math.random() - 0.5) * W, y = Math.random() * H;
    const inOuter = y < H - W / 2 || Math.hypot(x, y - (H - W / 2)) < W / 2;
    const inHole = Math.abs(x) < w / 2 && (y < h - w / 2 || Math.hypot(x, y - (h - w / 2)) < w / 2);
    if (!inOuter || inHole) continue;
    const z = Math.random() < 0.8 ? (Math.random() < 0.5 ? -D / 2 : D / 2) : (Math.random() - 0.5) * D;
    out.push(x, y, z); k++;
  }
}
function pixels(n, out) {
  const s = 0.17, gap = 0.2;
  for (let i = 0; i < n; i++) {
    const c = Math.floor(Math.random() * 27), cx = (c % 3) - 1, cy = Math.floor(c / 3) % 3, cz = Math.floor(c / 9) - 1;
    const f = Math.floor(Math.random() * 6), a = Math.random() - 0.5, b = Math.random() - 0.5, sg = f % 2 ? 0.5 : -0.5;
    let x, y, z;
    if (f < 2) { x = sg; y = a; z = b; } else if (f < 4) { x = a; y = sg; z = b; } else { x = a; y = b; z = sg; }
    out.push(cx * gap + x * s, 0.22 + cy * gap + y * s, cz * gap + z * s);
  }
}

export function createHolo({ count = 4000, color = '#ff3b47' } = {}) {
  const shapes = [bottle, ring, arch, pixels];
  const geo = new THREE.BufferGeometry();
  const attrs = shapes.map((fn) => { const a = []; fn(count, a); return new Float32Array(a); });
  geo.setAttribute('position', new THREE.BufferAttribute(attrs[0].slice(), 3));
  attrs.forEach((a, i) => geo.setAttribute(`p${i}`, new THREE.BufferAttribute(a, 3)));
  const seed = new Float32Array(count);
  for (let i = 0; i < count; i++) seed[i] = Math.random();
  geo.setAttribute('seed', new THREE.BufferAttribute(seed, 1));

  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: {
      uFrom: { value: 0 }, uTo: { value: 0 }, uT: { value: 1 }, uTime: { value: 0 },
      uColor: { value: new THREE.Color(color) }, uPx: { value: 1 }, uAlpha: { value: 1 }, uHover: { value: 0 },
    },
    vertexShader: /* glsl */`
      attribute vec3 p0; attribute vec3 p1; attribute vec3 p2; attribute vec3 p3; attribute float seed;
      uniform float uFrom; uniform float uTo; uniform float uT; uniform float uTime; uniform float uPx; uniform float uHover;
      varying float vA; varying float vScan;
      vec3 pick(float i){ return i < 0.5 ? p0 : i < 1.5 ? p1 : i < 2.5 ? p2 : p3; }
      void main(){
        float t = smoothstep(seed * 0.45, seed * 0.45 + 0.55, uT);
        vec3 a = pick(uFrom), b = pick(uTo);
        vec3 p = mix(a, b, t);
        // a metà passaggio i punti si alzano in un vortice
        float mid = sin(t * 3.14159);
        float ang = mid * (2.0 + seed * 3.0);
        p.xz = mat2(cos(ang), -sin(ang), sin(ang), cos(ang)) * p.xz * (1.0 + mid * 0.6);
        p.y += mid * (0.15 + seed * 0.25);
        // respiro e piccole scosse da ologramma
        p += 0.006 * vec3(sin(uTime * 3.0 + seed * 40.0), cos(uTime * 2.3 + seed * 17.0), sin(uTime * 2.7 + seed * 9.0));
        p *= 1.0 + uHover * 0.06;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = min((1.4 + seed * 1.8) * uPx * (9.0 / -mv.z), 5.0 * uPx);
        vScan = fract(p.y * 9.0 - uTime * 0.8);
        vA = 0.55 + 0.45 * seed;
      }`,
    fragmentShader: /* glsl */`
      uniform vec3 uColor; uniform float uAlpha; varying float vA; varying float vScan;
      void main(){
        float d = length(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0.05, d) * vA * uAlpha * (0.75 + 0.5 * smoothstep(0.9, 1.0, vScan));
        vec3 c = mix(uColor * 1.6, vec3(1.0), 0.25 + 0.35 * smoothstep(0.92, 1.0, vScan));
        gl_FragColor = vec4(c * a, a);
      }`,
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;

  // cono di luce dal plinto
  const coneMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uColor: mat.uniforms.uColor, uTime: mat.uniforms.uTime, uAlpha: mat.uniforms.uAlpha },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */`
      uniform vec3 uColor; uniform float uTime; uniform float uAlpha; varying vec2 vUv;
      void main(){
        float a = pow(1.0 - vUv.y, 1.6) * 0.16 * uAlpha;
        a *= 0.8 + 0.2 * sin(vUv.x * 60.0 + uTime * 2.0);
        gl_FragColor = vec4(uColor * a * 1.5, a);
      }`,
  });
  const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.42, 1.2, 48, 1, true), coneMat);
  cone.position.y = 0.6 - 0.92;

  const group = new THREE.Group();
  group.add(points, cone);

  let current = 0;
  const state = { t: 1 };
  return {
    group,
    get index() { return current; },
    /** Porta l'ologramma alla forma i (0 bottiglia, 1 anello, 2 arco, 3 cubo di pixel). */
    morph(i, gsap, { instant = false } = {}) {
      if (i === current && state.t >= 1) return;
      mat.uniforms.uFrom.value = current;
      mat.uniforms.uTo.value = i;
      current = i;
      if (gsap) gsap.killTweensOf(state);
      if (instant || !gsap) { state.t = 1; mat.uniforms.uT.value = 1; return; }
      state.t = 0;
      gsap.to(state, { t: 1, duration: 1.6, ease: 'power2.inOut', onUpdate: () => { mat.uniforms.uT.value = state.t; } });
    },
    update(t, px, color, hover = 0) {
      mat.uniforms.uTime.value = t;
      mat.uniforms.uPx.value = px;
      mat.uniforms.uColor.value.copy(color);
      mat.uniforms.uHover.value += (hover - mat.uniforms.uHover.value) * 0.1;
      group.rotation.y = t * 0.35;
    },
  };
}
