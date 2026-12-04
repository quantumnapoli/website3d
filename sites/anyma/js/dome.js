// La cupola LED vista da dentro: una sfera rovesciata il cui frammento è quantizzato in "pixel" rotondi.
// Il contenuto è generativo: un occhio che si apre, la pupilla che si dilata fino a diventare un tunnel
// di anelli, poi lo schermo si spegne cella per cella.
import * as THREE from 'three';
import { SNOISE, HASH } from './glsl.js';

export function createDome(radius = 12) {
  const u = {
    uL: { value: 0 }, uTime: { value: 0 }, uOn: { value: 0 }, uGain: { value: 0 },
    uBlue: { value: new THREE.Color('#2bb2fc') }, uSteel: { value: new THREE.Color('#c0ccda') },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms: u, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */`
      uniform float uL, uTime, uOn, uGain;
      uniform vec3 uBlue, uSteel;
      varying vec3 vDir;
      ${SNOISE}
      ${HASH}
      const float PI = 3.14159265;
      vec3 content(vec3 d, vec2 cell){
        float t = uTime;
        vec3 E = normalize(vec3(0.0, 0.3, -1.0));
        vec3 X = normalize(cross(vec3(0.0, 1.0, 0.0), E));
        vec3 Y = cross(E, X);
        float front = dot(d, E);
        vec2 q = vec2(dot(d, X), dot(d, Y)) / 0.62;
        float r = length(q);
        float a = atan(q.y, q.x);
        // fondo: bande di scansione e rumore freddo
        vec3 bg = vec3(0.01, 0.02, 0.05) + uBlue * 0.05 * (0.5 + 0.5 * snoise(vec3(d * 2.5 + t * 0.05)));
        bg += uBlue * 0.12 * smoothstep(0.92, 1.0, sin(d.y * 18.0 - t * 1.4));
        // apertura delle palpebre e dilatazione
        float blink = smoothstep(0.985, 1.0, sin(t * 0.8));
        float open = smoothstep(0.04, 0.3, uL) * (1.0 - blink * 0.92);
        float dil = smoothstep(0.42, 0.72, uL);
        float lid = 0.5 * open * (1.0 - q.x * q.x);
        float inEye = step(abs(q.y), lid) * step(abs(q.x), 1.0) * step(0.0, front);
        // iride: anelli e fibre radiali
        float pupilR = mix(0.13, 2.4, dil * dil);
        float irisR = max(0.4, pupilR + 0.27);
        float fib = 0.5 + 0.5 * snoise(vec3(a * 6.0, r * 5.0, t * 0.2));
        vec3 iris = mix(uBlue, uSteel, smoothstep(pupilR, irisR, r)) * (0.55 + 0.65 * fib);
        iris *= 0.75 + 0.35 * sin(r * 70.0 - t * 2.0);
        vec3 sclera = vec3(0.6, 0.68, 0.78) * (0.55 + 0.25 * snoise(vec3(q * 3.0, 1.0))) * (1.0 - r * 0.45);
        vec3 eye = mix(sclera, iris, step(r, irisR));
        eye = mix(eye, vec3(0.0), step(r, pupilR));
        eye += vec3(1.0) * smoothstep(0.06, 0.0, length(q - vec2(-0.08, 0.1)));
        vec3 col = mix(bg, eye, inEye);
        // tunnel: dentro la pupilla dilatata, anelli che corrono verso chi guarda
        float ang = acos(clamp(front, -1.0, 1.0));
        float rings = smoothstep(0.55, 1.0, sin(ang * 26.0 + t * 4.0 + sin(atan(dot(d, Y), dot(d, X)) * 3.0) * 0.6));
        vec3 tun = mix(uBlue, vec3(1.0), rings * 0.6) * rings * (0.5 + 0.5 * ang / PI) * 1.4;
        col = mix(col, tun + bg * 0.4, smoothstep(0.6, 0.78, uL) * (1.0 - step(0.0, front) * step(r, pupilR) * (1.0 - dil)));
        // spegnimento: le celle si chiudono in ordine casuale
        float off = smoothstep(0.82, 0.97, uL);
        col *= step(off, hash21(cell) * 0.98 + 0.01);
        return col;
      }
      void main(){
        vec3 d = normalize(vDir);
        float lat = asin(clamp(d.y, -1.0, 1.0));
        float lon = atan(d.x, -d.z);
        vec2 cs = vec2(PI / 150.0);
        vec2 g = vec2(lon, lat) / cs;
        vec2 cell = floor(g);
        vec2 f = fract(g) - 0.5;
        vec2 cc = (cell + 0.5) * cs;
        vec3 cd = vec3(cos(cc.y) * sin(cc.x), sin(cc.y), -cos(cc.y) * cos(cc.x));
        vec3 col = content(cd, cell);
        float dotm = smoothstep(0.5, 0.28, length(f));
        col = col * (dotm * 1.15 + 0.06);
        gl_FragColor = vec4(col * uOn * (1.0 + uGain), 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 96, 64), mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = -5;
  mesh.userData.u = u;
  return mesh;
}
