import * as THREE from 'three';
import { clamp, TAU } from './math';
import { RIN, ROUT } from './segment';

const TAIL = /* glsl */ `
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
`;

/**
 * Stage light beams (chapter 05): eight white shafts from the vertices of the stage.
 * White on purpose (architectural light), moving on the beat.
 */
export class Beams {
  readonly group = new THREE.Group();
  private beams: THREE.Mesh[] = [];
  private mat: THREE.ShaderMaterial;

  constructor() {
    const h = 22;
    const geo = new THREE.CylinderGeometry(1.5, 0.04, h, 28, 1, true);
    geo.translate(0, h / 2, 0); // apex at the fixture, opening upward
    this.mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      uniforms: { uOpacity: { value: 0 }, uTime: { value: 0 } },
      vertexShader: /* glsl */ `
        varying vec3 vN; varying vec3 vV; varying float vH;
        void main() {
          vH = uv.y;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vN = normalize(normalMatrix * normal);
          vV = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `
        uniform float uOpacity; uniform float uTime;
        varying vec3 vN; varying vec3 vV; varying float vH;
        void main() {
          float facing = pow(abs(dot(normalize(vN), normalize(vV))), 2.4); // soft edges
          float along = pow(1.0 - vH, 1.5) * smoothstep(0.0, 0.04, vH);   // fades with height
          float dust = 0.85 + 0.15 * sin(vH * 60.0 - uTime * 3.0);
          gl_FragColor = vec4(vec3(1.0, 0.98, 0.95) * 1.6, facing * along * dust * uOpacity);
          ${TAIL}
        }`,
    });
    const r = (ROUT + 0.75) / Math.cos(Math.PI / 8);
    for (let i = 0; i < 8; i++) {
      const a = Math.PI / 8 + (i / 8) * TAU;
      const pivot = new THREE.Group();
      pivot.position.set(Math.sin(a) * r, 0.1, Math.cos(a) * r);
      pivot.rotation.y = a;
      const m = new THREE.Mesh(geo, this.mat);
      m.renderOrder = 6;
      pivot.add(m);
      this.beams.push(m);
      this.group.add(pivot);
    }
    this.group.visible = false;
  }

  update(level: number, time: number, beat: number, scale: number) {
    this.group.visible = level > 0.01;
    if (!this.group.visible) return;
    this.group.scale.setScalar(scale);
    const hit = Math.pow(1 - (beat % 1), 3);
    this.mat.uniforms.uOpacity.value = level * (0.2 + 0.2 * hit);
    this.mat.uniforms.uTime.value = time;
    const bar = Math.floor(beat / 4);
    this.beams.forEach((b, i) => {
      // two alternating figures: fan out / cross in the centre
      const fig = bar % 2 === 0 ? 0.42 : -0.3;
      const sway = Math.sin(time * 0.6 + i * (TAU / 8)) * 0.12;
      b.rotation.x = fig + sway + (i % 2 ? 0.1 : -0.1) * Math.sin(beat * Math.PI * 0.5);
      b.rotation.z = Math.sin(time * 0.35 + i) * 0.08;
    });
  }
}

/**
 * The threshold inside the portal (chapter 03): octagonal ripples falling into the centre.
 * Child of the instrument, so it tilts with it.
 */
export function createMembrane() {
  const geo = new THREE.CircleGeometry((RIN - 0.05) / Math.cos(Math.PI / 8), 8, Math.PI / 8);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uLevel: { value: 0 }, uTime: { value: 0 } },
    vertexShader: /* glsl */ `varying vec2 vP; void main() { vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform float uLevel; uniform float uTime; varying vec2 vP;
      void main() {
        vec2 a = abs(vP);
        float d = max(max(a.x, a.y), (a.x + a.y) * 0.70710678) / ${(RIN).toFixed(2)}; // octagonal distance 0..1
        float rip = smoothstep(0.75, 1.0, sin(d * 46.0 + uTime * 5.0) * 0.5 + 0.5);
        float core = pow(1.0 - clamp(d, 0.0, 1.0), 2.2);
        float edge = smoothstep(1.0, 0.86, d);
        float a2 = (rip * 0.55 * d + core * 1.4) * edge * uLevel;
        gl_FragColor = vec4(vec3(1.0, 0.985, 0.97) * 1.8, a2);
        ${TAIL}
      }`,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = 0.2;
  mesh.renderOrder = 4;
  mesh.visible = false;
  return {
    mesh,
    update(level: number, time: number) {
      mesh.visible = level > 0.01;
      mat.uniforms.uLevel.value = level;
      mat.uniforms.uTime.value = time;
    },
  };
}

/**
 * The official stage photograph, inside the world: an octagonal window behind the instrument,
 * attached to the camera so it reads as a backdrop of light and never as a card.
 */
export function createBackdrop(url: string, onLoad?: () => void) {
  const tex = new THREE.TextureLoader().load(url, () => onLoad?.(), undefined, () => onLoad?.());
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthTest: true, depthWrite: false, fog: false,
    uniforms: { uMap: { value: tex }, uOpacity: { value: 0 }, uAspect: { value: 1280 / 505 }, uTime: { value: 0 }, uPush: { value: 0 } },
    vertexShader: /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap; uniform float uOpacity; uniform float uAspect; uniform float uTime; uniform float uPush;
      varying vec2 vUv;
      void main() {
        vec2 c = vUv - 0.5;
        vec2 a = abs(c) * 2.0;
        float oct = max(max(a.x, a.y), (a.x + a.y) * 0.70710678);
        float mask = smoothstep(1.0, 0.985, oct);
        // cover-fit the wide photograph inside the square, slow push-in
        vec2 uv = c * (0.92 - uPush * 0.08);
        uv.x /= uAspect; uv += 0.5; uv.y = uv.y * 0.9 + 0.02;
        vec3 col = texture2D(uMap, uv).rgb;
        float g = dot(col, vec3(0.299, 0.587, 0.114));
        col = mix(col, vec3(g), 0.72) * 0.4;
        float vig = smoothstep(1.05, 0.25, oct);
        gl_FragColor = vec4(col * vig, mask * uOpacity);
        ${TAIL}
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
  mesh.renderOrder = -10;
  mesh.frustumCulled = false;
  return {
    mesh,
    /** dist: distance from the camera; fovDeg: current fov — keeps the same apparent size */
    update(opacity: number, time: number, fovDeg: number, frac: number) {
      mesh.visible = opacity > 0.005;
      if (!mesh.visible) return;
      const dist = 60;
      const h = 2 * dist * Math.tan((fovDeg * Math.PI) / 360);
      mesh.position.set(0, h * 0.02, -dist);
      mesh.scale.setScalar(h * frac);
      mat.uniforms.uOpacity.value = clamp(opacity);
      mat.uniforms.uTime.value = time;
      mat.uniforms.uPush.value = 0.5 + 0.5 * Math.sin(time * 0.12);
    },
  };
}
