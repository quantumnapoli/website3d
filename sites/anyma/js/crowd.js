// Dentro la Sphere: gradinate ripide che scendono verso il palco e il pubblico in controluce davanti allo schermo.
// Ogni spettatore è un solo punto (sprite) con la sagoma di testa e spalle disegnata nel frammento: migliaia di
// persone a costo quasi nullo. Il bordo superiore delle sagome prende la luce dello schermo; qualcuno alza le
// braccia, qualcuno filma con il telefono (lo schermo acceso è rivolto verso di noi).
// Scala reale: 1 unità ≈ 6,5 m, una fila ogni ~1,1 m, un posto ogni ~0,6 m; gradinate a 27°, pista con ~2 persone al m².
import * as THREE from 'three';
import { rng } from './glsl.js';
import { GROUND_Y, SPHERE_R } from './vegas.js';

// posto della camera tra le gradinate e pendenza delle file verso il palco
export const SEAT = new THREE.Vector3(0, -1.6, 3.2);
const ROW0 = 2.85, ROW1 = -3.5, FLOOR = GROUND_Y;
const rowY = (z) => -1.8 - (ROW0 + 0.05 - z) * 0.5;

export function createCrowd({ tier = 'high' } = {}) {
  const R = rng(7);
  const low = tier === 'low';
  const sx = low ? 0.13 : 0.092, sz = low ? 0.2 : 0.17;
  const P = [], A = [];
  const LIM = SPHERE_R - 0.7;
  // gradinate: archi centrati sul palco (z = −10)
  for (let z0 = ROW0; z0 > ROW1; z0 -= sz) {
    const D = z0 + 10;
    for (let x = -D * 0.9; x <= D * 0.9; x += sx) {
      const z = -10 + Math.sqrt(D * D - x * x);
      const y = rowY(z);
      if (x * x + y * y + z * z > LIM * LIM || Math.abs(x) > 8.5) continue;
      if (R() < 0.05) continue; // posto vuoto
      const stand = R() < 0.45 ? 0.055 : 0;
      P.push(x + (R() - 0.5) * 0.02, y + 0.14 + stand + (R() - 0.5) * 0.012, z + (R() - 0.5) * 0.02);
      const r = R();
      A.push(r < 0.035 ? 1 : r < 0.08 ? 2 : 0, R());
    }
  }
  // pista: pubblico in piedi davanti al palco
  const ga = low ? 2200 : 6000;
  for (let i = 0; i < ga; i++) {
    const z = -3.8 - R() * 5.3;
    const w = Math.sqrt(Math.max(0, LIM * LIM - FLOOR * FLOOR - z * z)) - 0.4;
    const x = (R() * 2 - 1) * w;
    P.push(x, FLOOR + 0.22 + (R() - 0.5) * 0.02, z);
    const r = R();
    A.push(r < 0.05 ? 1 : r < 0.22 ? 2 : 0, R());
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('aArm', new THREE.Float32BufferAttribute(A, 2));
  const u = {
    uRim: { value: new THREE.Color('#5fb6ff') }, uScreen: { value: new THREE.Color('#cfe6ff') },
    uViewH: { value: 900 }, uTime: { value: 0 }, uOn: { value: 1 },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms: u,
    vertexShader: /* glsl */`
      uniform float uViewH, uTime;
      attribute vec2 aArm;
      varying vec2 vArm; varying float vFar;
      void main(){
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        float s = uViewH * projectionMatrix[1][1] * 0.5 * 0.1 / -mv.z;
        gl_PointSize = min(s, 220.0);
        vArm = aArm; vFar = clamp(s / 6.0, 0.0, 1.0);
      }`,
    fragmentShader: /* glsl */`
      uniform vec3 uRim, uScreen; uniform float uTime, uOn;
      varying vec2 vArm; varying float vFar;
      float seg(vec2 p, vec2 a, vec2 b, float r){ vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0); return length(pa - ba * h) - r; }
      float smin(float a, float b, float k){ float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0); return mix(b, a, h) - k * h * (1.0 - h); }
      void main(){
        vec2 p = gl_PointCoord;
        // sagoma: testa, collo, spalle (distanze con segno, negative dentro)
        // testa leggermente ovale, collo corto, spalle che scendono morbide (fuse tra loro)
        float head = length((p - vec2(0.5, 0.35)) * vec2(1.0, 0.86)) - 0.118;
        float neck = seg(p, vec2(0.5, 0.42), vec2(0.5, 0.6), 0.05);
        vec2 q = (p - vec2(0.5, 0.9)) / vec2(0.4, 0.34);
        float sh = (length(q) - 1.0) * 0.3;
        float body = smin(smin(head, neck, 0.03), sh, 0.06);
        // braccio: telefono o mano alzata che segue il tempo
        float wave = sin(uTime * 3.14159 + vArm.y * 6.28) * 0.04;
        vec2 hand = vArm.x > 1.5 ? vec2(0.86 + wave, 0.12) : vec2(0.71, 0.19);
        float arm = vArm.x > 0.5 ? smin(seg(p, vec2(0.76, 0.66), hand, 0.032), length(p - hand) - 0.036, 0.02) : 1.0;
        body = smin(body, arm, 0.04);
        if (body > 0.0) {
          // telefono: piccolo schermo acceso sopra la mano
          if (vArm.x > 0.5 && vArm.x < 1.5) {
            vec2 d = abs(p - vec2(0.7, 0.1)) - vec2(0.045, 0.07);
            if (max(d.x, d.y) > 0.0) discard;
            gl_FragColor = vec4(uScreen * 1.8 * uOn, 1.0);
            #include <colorspace_fragment>
            return;
          }
          discard;
        }
        // controluce: il bordo superiore della sagoma prende la luce dello schermo
        float rim = smoothstep(-0.025, 0.0, body) * (1.0 - smoothstep(0.2, 0.8, p.y));
        // la massa del pubblico prende la luce diffusa dello schermo, i bordi in alto un controluce netto
        vec3 col = vec3(0.003, 0.004, 0.008) + uRim * (rim * mix(0.45, 0.9, vFar) + 0.03 * (1.0 - p.y * 0.6)) * uOn;
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const people = new THREE.Points(g, mat);
  people.frustumCulled = false;

  // gradinate e pista: superfici scure che non sporgono fuori dalla sfera
  const surf = new THREE.ShaderMaterial({
    uniforms: u, side: THREE.DoubleSide,
    vertexShader: /* glsl */`varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */`
      uniform vec3 uRim; uniform float uOn;
      varying vec3 vW;
      void main(){
        if (length(vW) > ${(SPHERE_R - 0.08).toFixed(2)}) discard;
        // gradini: linee sottili di luce di cortesia
        float step1 = smoothstep(0.93, 0.97, fract(vW.z / 0.17));
        vec3 col = vec3(0.002, 0.003, 0.005) + uRim * (0.01 + 0.05 * smoothstep(2.0, -9.0, vW.z)) * uOn + vec3(0.35, 0.5, 0.8) * step1 * 0.02 * uOn;
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const slopeLen = Math.hypot(ROW0 - ROW1, rowY(ROW1) - rowY(ROW0));
  const slope = new THREE.Mesh(new THREE.PlaneGeometry(24, slopeLen + 0.4), surf);
  slope.position.set(0, (rowY(ROW0) + rowY(ROW1)) / 2 - 0.02, (ROW0 + ROW1) / 2);
  slope.rotation.x = -Math.PI / 2 - Math.atan2(rowY(ROW0) - rowY(ROW1), ROW0 - ROW1); // scende verso il palco
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(24, 24), surf);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, FLOOR, -6);
  // palco: un blocco scuro con una linea LED sul fronte
  const stage = new THREE.Mesh(new THREE.BoxGeometry(6.5, 0.3, 1.2), new THREE.MeshBasicMaterial({ color: '#020306' }));
  stage.position.set(0, FLOOR + 0.15, -9.75);
  const strip = new THREE.Mesh(new THREE.BoxGeometry(6.5, 0.025, 0.02), new THREE.MeshBasicMaterial({ color: new THREE.Color('#2bb2fc').multiplyScalar(3), toneMapped: false }));
  strip.position.set(0, FLOOR + 0.24, -9.14);

  const group = new THREE.Group();
  group.add(slope, floor, stage, strip, people);
  return {
    group, u, count: P.length / 3,
    update({ t, viewH, rim, screen, on }) {
      u.uTime.value = t;
      u.uViewH.value = viewH;
      u.uRim.value.copy(rim);
      u.uScreen.value.copy(screen);
      u.uOn.value = on;
    },
  };
}
