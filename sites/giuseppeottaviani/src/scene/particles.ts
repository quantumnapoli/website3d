import * as THREE from 'three';
import { clamp, mulberry32, polygon, TAU } from './math';
import { RIN, ROUT } from './segment';

/**
 * One particle system for the whole experience. It never disappears: it changes shape.
 * Each chapter has a figure made of the same points — the sound made visible:
 *  0 haze in the light of the instrument · 1 the frequency · 2 the plan of the eight modules ·
 *  3 the tunnel beyond the portal · 4 the frames of the releases · 5 the lights of the crowd ·
 *  6 a rising helix · 7 the rings of the map · 8 one line.
 */
export type FrameSpec = { sides: number; r: number; z: number; rot: number };

const VERT = /* glsl */ `
  attribute vec3 aFrom;
  attribute vec3 aTo;
  attribute vec4 aRnd;
  uniform float uMix;
  uniform float uTime;
  uniform float uAmp;
  uniform float uSize;
  uniform float uScale;
  uniform float uSpeed;
  varying float vAlpha;
  varying float vBlue;
  void main() {
    // every particle leaves at its own moment: the figure dissolves and re-forms, it does not slide
    float m = clamp((uMix - aRnd.x * 0.4) / 0.6, 0.0, 1.0);
    m = m * m * (3.0 - 2.0 * m);
    vec3 pos = mix(aFrom, aTo, m);
    float arc = sin(m * 3.14159265);
    vec3 swirl = vec3(sin(aRnd.y * 40.0 + uTime * 0.7), cos(aRnd.z * 37.0 + uTime * 0.5), sin(aRnd.w * 31.0 - uTime * 0.6));
    pos += swirl * arc * (0.5 + aRnd.x * 1.8);
    pos += swirl * 0.035;
    pos.y += uAmp * (aRnd.w - 0.3) * 0.45;
    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mv;
    float tw = 0.65 + 0.35 * sin(uTime * (1.0 + aRnd.y * 2.5) + aRnd.z * 6.2831);
    gl_PointSize = min(uSize * (0.45 + aRnd.w * 1.1) * uScale / max(1.2, -mv.z) * (1.0 + uAmp * 0.5), 7.0 * uScale);
    vAlpha = (0.25 + 0.75 * aRnd.x) * tw * (1.0 + arc * 0.6 + uSpeed * 0.8);
    vBlue = step(0.988, aRnd.y);
  }
`;

const FRAG = /* glsl */ `
  uniform float uOpacity;
  varying float vAlpha;
  varying float vBlue;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float d = length(c);
    float a = smoothstep(0.5, 0.05, d);
    vec3 col = mix(vec3(1.0, 0.985, 0.96), vec3(0.26, 0.42, 1.0), vBlue) * 1.15;
    gl_FragColor = vec4(col, a * vAlpha * uOpacity);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export class Particles {
  readonly points: THREE.Points;
  private shapes: Float32Array[] = [];
  private from: THREE.BufferAttribute;
  private to: THREE.BufferAttribute;
  private mat: THREE.ShaderMaterial;
  private seg = -1;

  constructor(readonly count: number, frames: FrameSpec[], mapRadius: number) {
    const rnd = mulberry32(88);
    const N = count;
    const shape = (fn: (i: number, out: [number, number, number]) => void) => {
      const a = new Float32Array(N * 3);
      const o: [number, number, number] = [0, 0, 0];
      for (let i = 0; i < N; i++) { fn(i, o); a[i * 3] = o[0]; a[i * 3 + 1] = o[1]; a[i * 3 + 2] = o[2]; }
      this.shapes.push(a);
    };
    const edge = (pts: [number, number][], t: number): [number, number] => {
      const n = pts.length, f = t * n, i = Math.floor(f) % n, u = f - Math.floor(f);
      const a = pts[i], b = pts[(i + 1) % n];
      return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
    };
    const octIn = polygon(8, RIN / Math.cos(Math.PI / 8));
    const octOut = polygon(8, ROUT / Math.cos(Math.PI / 8));

    // 0 — the sound field: dotted octagons on the floor around the instrument, like the rings of a plan drawing
    shape((i, o) => {
      const ring = Math.floor(rnd() * 11), r = (4.9 + ring * 0.82 + (rnd() - 0.5) * 0.03) / Math.cos(Math.PI / 8);
      const t = rnd() * 8;
      const k = Math.floor(t) % 8, u = t - Math.floor(t);
      const a0 = Math.PI / 8 + (k * Math.PI) / 4, a1 = a0 + Math.PI / 4;
      o[0] = (Math.sin(a0) * (1 - u) + Math.sin(a1) * u) * r;
      o[1] = 0.02;
      o[2] = (Math.cos(a0) * (1 - u) + Math.cos(a1) * u) * r;
    });
    // 1 — the frequency: a ribbon of points on a sine
    shape((i, o) => { const s = rnd(); const x = (s - 0.5) * 11; o[0] = x; o[1] = 0.55 + Math.sin(s * TAU * 3.2) * 0.42 * Math.sin(Math.PI * s) + (rnd() - 0.5) * 0.1; o[2] = (rnd() - 0.5) * 0.35; });
    // 2 — plan of the instrument: inner and outer octagons, and the eight joints
    shape((i, o) => {
      const k = rnd();
      if (k < 0.42) { const [x, z] = edge(octOut, rnd()); o[0] = x; o[1] = 0.5 + rnd() * 0.08; o[2] = z; }
      else if (k < 0.78) { const [x, z] = edge(octIn, rnd()); o[0] = x; o[1] = 0.5 + rnd() * 0.08; o[2] = z; }
      else { const v = Math.floor(rnd() * 8), u = rnd(); o[0] = octIn[v][0] + (octOut[v][0] - octIn[v][0]) * u; o[1] = 0.5; o[2] = octIn[v][1] + (octOut[v][1] - octIn[v][1]) * u; }
    });
    // 3 — the tunnel beyond the portal: a tube of streaks along -Z
    shape((i, o) => { const a = Math.round(rnd() * 64) / 64 * TAU, r = 3.9 + rnd() * 1.6; o[0] = Math.sin(a) * r; o[1] = Math.cos(a) * r; o[2] = 2 - rnd() * 56; });
    // 4 — the frames of the releases
    shape((i, o) => {
      const f = frames[Math.floor(rnd() * frames.length)] ?? { sides: 8, r: 3.6, z: -10, rot: 0 };
      const pts = polygon(f.sides, f.r + 0.25 + rnd() * 0.25, Math.PI / f.sides + f.rot);
      const [x, y] = edge(pts, rnd());
      o[0] = x; o[1] = y; o[2] = f.z + (rnd() - 0.5) * 0.5;
    });
    // 5 — the lights of the crowd in front of the stage
    shape((i, o) => { const a = (rnd() - 0.5) * 2.4, r = 9 + Math.pow(rnd(), 0.7) * 26; o[0] = Math.sin(a) * r; o[1] = 0.15 + rnd() * 0.9 + (rnd() < 0.06 ? rnd() * 5 : 0); o[2] = Math.cos(a) * r; });
    // 6 — a rising helix around the structure
    shape((i, o) => { const s = rnd(), a = s * TAU * 5 + Math.floor(rnd() * 2) * Math.PI, r = 5.4 + (rnd() - 0.5) * 0.5; o[0] = Math.sin(a) * r; o[1] = s * 9 + (rnd() - 0.5) * 0.2; o[2] = Math.cos(a) * r; });
    // 7 — the map: octagonal rings and a field of points on the disc
    shape((i, o) => {
      if (rnd() < 0.55) { const ring = (1 + Math.floor(rnd() * 4)) / 4.2; const [x, z] = edge(polygon(8, (mapRadius * ring) / Math.cos(Math.PI / 8)), rnd()); o[0] = x; o[1] = 0.03; o[2] = z; }
      else { const a = rnd() * TAU, r = Math.sqrt(rnd()) * mapRadius; o[0] = Math.sin(a) * r; o[1] = 0.03 + rnd() * 0.5; o[2] = Math.cos(a) * r; }
    });
    // 8 — one line
    shape((i, o) => { o[0] = (rnd() - 0.5) * 12; o[1] = 0.55 + (rnd() - 0.5) * 0.03; o[2] = (rnd() - 0.5) * 0.06; });

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    this.from = new THREE.BufferAttribute(new Float32Array(N * 3), 3);
    this.to = new THREE.BufferAttribute(new Float32Array(N * 3), 3);
    this.from.setUsage(THREE.DynamicDrawUsage);
    this.to.setUsage(THREE.DynamicDrawUsage);
    const r4 = new Float32Array(N * 4);
    for (let i = 0; i < N * 4; i++) r4[i] = rnd();
    geo.setAttribute('aFrom', this.from);
    geo.setAttribute('aTo', this.to);
    geo.setAttribute('aRnd', new THREE.BufferAttribute(r4, 4));
    this.mat = new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uMix: { value: 0 }, uTime: { value: 0 }, uAmp: { value: 0 }, uSize: { value: 19 }, uScale: { value: 1 }, uSpeed: { value: 0 }, uOpacity: { value: 0 } },
    });
    this.points = new THREE.Points(geo, this.mat);
    this.points.frustumCulled = false;
    this.points.renderOrder = 5;
  }

  /** p: chapter playhead 0..8 */
  update(p: number, time: number, amp: number, speed: number, pixelScale: number, opacity: number) {
    const max = this.shapes.length - 1;
    const x = clamp(p, 0, max - 0.0001);
    const seg = Math.floor(x);
    if (seg !== this.seg) {
      this.seg = seg;
      (this.from.array as Float32Array).set(this.shapes[seg]);
      (this.to.array as Float32Array).set(this.shapes[seg + 1]);
      this.from.needsUpdate = true;
      this.to.needsUpdate = true;
    }
    const u = this.mat.uniforms;
    u.uMix.value = x - seg;
    u.uTime.value = time;
    u.uAmp.value = amp;
    u.uSpeed.value = speed;
    u.uScale.value = pixelScale;
    u.uOpacity.value = opacity;
  }
}
