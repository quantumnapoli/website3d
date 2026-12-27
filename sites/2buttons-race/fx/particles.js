// Particelle: la simulazione è in Rust/WebAssembly (tools/2buttons-race/rust), qui c'è il ponte verso Three.js.
// Un solo disegno a istanze per fumo, spruzzi, scintille, detriti, gocce e fiamme: il blocco di memoria del modulo
// WASM va dritto sulla scheda video, già ordinato dal più lontano. Pioggia e neve girano invece solo nello shader.
import * as THREE from 'three';
import { G, GLSL, GLSL_FX } from './globals.js';
import { NO_REFLECT } from './surface.js';
import { createSmoke } from '../effects.js';

const col = new THREE.Color();

export function createParticles(scene, { mobile = false } = {}) {
  const old = createSmoke(scene, mobile ? 40 : 60);        // riserva finché il modulo non è pronto, o se manca WebAssembly
  let X = null, count = 0, mem = null, ptr = 0;
  const cap = mobile ? 1500 : 6000;
  const g = new THREE.InstancedBufferGeometry(), pl = new THREE.PlaneGeometry(1, 1);
  g.index = pl.index; g.setAttribute('position', pl.attributes.position);
  const buf = new THREE.InstancedInterleavedBuffer(new Float32Array(cap * 16), 16).setUsage(THREE.DynamicDrawUsage);
  ['aP', 'aC', 'aV', 'aK'].forEach((n, i) => g.setAttribute(n, new THREE.InterleavedBufferAttribute(buf, 4, i * 4)));
  g.instanceCount = 0;
  const mat = new THREE.ShaderMaterial({
    uniforms: { uG: { value: G } }, transparent: true, depthWrite: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: `attribute vec4 aP, aC, aV, aK; varying vec2 vU; varying vec4 vC; varying vec3 vW; varying vec4 vK; ${GLSL}
      void main() {
        vU = position.xy * 2.; vC = aC; vK = vec4(aV.w, aK.x, aK.y, aP.w); vec3 w = aP.xyz; float k = aV.w, s = aP.w;
        vec3 R = uG[1].xyz, U = uG[2].xyz;
        if (k > .5 && k < 1.5 || k > 2.5 && k < 3.5) { // allungate lungo la velocità
          vec3 v = aV.xyz, e = normalize(gCam - w); float l = length(v); vec3 d = v / max(l, .01); vec3 n = normalize(cross(d, e) + 1e-5);
          w += d * position.y * (s + l * (k < 2. ? .035 : .018)) + n * position.x * s;
        } else { float a = aK.x + (k > 1.5 && k < 2.5 ? gTime * 14. * sign(aK.x - 3.) : aK.x * .15 * (1. - aK.y)); float c = cos(a), z = sin(a); vec2 q = mat2(c, z, -z, c) * position.xy * s; w += R * q.x + U * q.y; }
        vW = w; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.);
        vC.a *= smoothstep(.5, 2.2, distance(w, gCam) - (k < .5 ? s * .35 : 0.));   // niente nuvole addosso all'obiettivo
      }`,
    fragmentShader: `varying vec2 vU; varying vec4 vC; varying vec3 vW; varying vec4 vK; ${GLSL} ${GLSL_FX}
      void main() {
        float k = vK.x, r = length(vU); vec4 o;
        if (k < .5) { // fumo, polvere, spruzzi: bordo mangiato dal rumore, luce del mondo e controluce
          float n = tbFbm(vU * 1.6 + vK.y * 7. + (1. - vK.z) * .8); float a = smoothstep(1., .15, r + (n - .45) * 1.1) * vC.a; if (a < .004) discard;
          vec3 v = normalize(vW - gCam); float top = .5 + .5 * vU.y;
          vec3 L = mix(uG[21].rgb, uG[20].rgb, .4 + .6 * top) * uG[18].y * .8 + uG[10].rgb * uG[18].x * (.16 + .55 * pow(max(dot(v, gSun), 0.), 5.));
          L += vec3(1., .9, .74) * tbMat(vW).w * .55 * (.55 + .45 * top);
          o = vec4(tbFx(vC.rgb * L * (.75 + .5 * n), vW) * a, a);
        } else if (k < 1.5) { // scintille: dal bianco all'arancio mentre si raffreddano
          float a = smoothstep(1., 0., abs(vU.x)) * smoothstep(1., .2, abs(vU.y)) * vC.a; o = vec4(mix(vC.rgb, vec3(1., .82, .55), vK.z * vK.z) * a * (3. + 16. * vK.z * vK.z), 0.);
        } else if (k < 2.5) { if (abs(vU.x) + abs(vU.y) * .8 > .85) discard; o = vec4(tbFx(vC.rgb * (uG[20].rgb * uG[18].y + uG[10].rgb * uG[18].x * .4 + tbMat(vW).w * .5), vW) * vC.a, vC.a);
        } else if (k < 3.5) { float a = smoothstep(1., .1, abs(vU.x)) * smoothstep(1., .3, abs(vU.y)) * vC.a; vec3 v = normalize(vW - gCam); o = vec4((vec3(.16, .19, .24) + uG[20].rgb * uG[18].y * .5 + uG[10].rgb * uG[18].x * pow(max(dot(v, gSun), 0.), 6.) * .6) * a, a * .35);
        } else { float n = tbFbm(vU * 1.8 + vec2(vK.y * 5., -gTime * 3.)); float a = smoothstep(1., .1, r + (n - .5) * 1.3) * vC.a; o = vec4(mix(vC.rgb * .6, vec3(1., .78, .38), vK.z * a) * a * 7., a * .25); }
        gl_FragColor = o;
      }`,
  });
  const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; mesh.renderOrder = 5; scene.add(mesh);
  if (mobile) mesh.layers.set(NO_REFLECT);
  fetch('media/particles.wasm').then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then((b) => WebAssembly.instantiate(b, {}))
    .then(({ instance }) => { X = instance.exports; mem = X.memory; ptr = X.out(); X.clear(); })
    .catch((e) => console.warn('Particelle WASM non disponibili, uso la versione semplice', e));
  const J = (k) => (Math.random() - 0.5) * k;
  const api = {
    mesh, scale: 1,
    get count() { return count; },
    emit(pos, o = {}) {
      if (!X) { old.emit(pos, o); return; }
      const { vel = [0, 0.3, 0], size = 0.3, grow = 1.5, life = 1.4, alpha = 0.35, color = '#c9ccd6', kind = 0 } = o;
      col.set(color);
      X.emit(kind, pos.x, pos.y, pos.z, vel[0] + J(0.4), vel[1] + Math.random() * 0.2, vel[2] + J(0.4), size, grow, life * (0.8 + Math.random() * 0.4), alpha, col.r, col.g, col.b);
    },
    /** n particelle insieme: { kind, vel, spread, up, size, life, alpha, color } */
    burst(n, pos, { kind = 1, vel = [0, 0, 0], spread = 3, up = 3, size = 0.03, grow = 0, life = 0.7, alpha = 1, color = '#ff8a2a' } = {}) {
      if (!X) return;
      col.set(color);
      X.burst(Math.max(1, Math.round(n * api.scale)), kind, pos.x, pos.y, pos.z, vel[0], vel[1], vel[2], size, grow, life, alpha, col.r, col.g, col.b, spread, up);
    },
    car(i, c) { if (X) X.car(i, c ? c.x : 1e6, c ? c.y || 0 : 0, c ? c.z : 0, c ? Math.cos(c.h) * c.v : 0, c ? -Math.sin(c.h) * c.v : 0); },
    clear() { if (X) X.clear(); },
    update(dt, cam) {
      old.update(dt, 0);
      if (!X) return;
      const c = cam ? cam.position : { x: 0, y: 0, z: 0 };
      const n = X.update(dt, c.x, c.y, c.z);
      count = Math.min(n, cap);
      // se sono troppe restano le più vicine (in fondo all'elenco)
      buf.array.set(new Float32Array(mem.buffer, ptr + (n - count) * 64, count * 16));
      buf.clearUpdateRanges(); buf.addUpdateRange(0, count * 16); buf.needsUpdate = true;
      g.instanceCount = count; mesh.visible = count > 0;
    },
  };
  return api;
}

// ---------------------------------------------------------------------------------------------
// Pioggia e neve: un cubo di gocce che segue la telecamera, posizione calcolata nel vertex shader
// ---------------------------------------------------------------------------------------------
export function createWeather(scene, { mobile = false } = {}) {
  const n = mobile ? 900 : 5200, g = new THREE.InstancedBufferGeometry(), pl = new THREE.PlaneGeometry(1, 1), r = new Float32Array(n * 4);
  for (let i = 0; i < r.length; i++) r[i] = Math.random();
  g.index = pl.index; g.setAttribute('position', pl.attributes.position); g.setAttribute('aR', new THREE.InstancedBufferAttribute(r, 4)); g.instanceCount = n;
  const mat = new THREE.ShaderMaterial({
    uniforms: { uG: { value: G }, uCam: { value: new THREE.Vector3() }, uK: { value: 0 }, uT: { value: 0 } }, transparent: true, depthWrite: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: `attribute vec4 aR; uniform vec3 uCam; uniform float uK, uT; varying vec2 vU; varying float vA; varying vec3 vW; ${GLSL}
      void main() {
        float snow = step(uG[15].x, uG[15].z); vec3 B = vec3(44., 22., 44.); vec3 v = mix(vec3(3., -24., 1.5), vec3(1.6, -2.1, .7), snow) * (.8 + .4 * aR.w);
        vec3 p = aR.xyz * B + v * uT; p += snow * vec3(sin(uT * .9 + aR.w * 40.), 0., cos(uT * .7 + aR.w * 60.)) * .8;
        p = mod(p - gCam + B * .5, B) - B * .5 + gCam;
        vec3 rel = v - uCam, e = normalize(gCam - p); vec3 d = normalize(rel); vec3 n = normalize(cross(d, e) + 1e-5);
        float dist = distance(p, gCam); float len = mix(length(rel) * .022, .05 + length(rel) * .008, snow), wd = mix(.011, .045, snow) * (.7 + .6 * aR.w) * max(1., dist * .07);
        vec3 w = p + d * position.y * len + n * position.x * wd;
        vW = w; vU = position.xy * 2.; vA = step(aR.w, uK) * smoothstep(1., 3.5, dist) * smoothstep(22., 14., dist) * step(.05, p.y) * tbMask(p) * mix(.30, .8, snow);
        gl_Position = vA < .01 ? vec4(2., 2., 2., 1.) : projectionMatrix * viewMatrix * vec4(w, 1.);
      }`,
    fragmentShader: `varying vec2 vU; varying float vA; varying vec3 vW; ${GLSL}
      void main() { float a = smoothstep(1., .1, abs(vU.x)) * smoothstep(1., .3, abs(vU.y)) * vA; vec3 c = uG[20].rgb * uG[18].y * .9 + vec3(1., .92, .8) * tbMat(vW).w * .42 + gFlash * .8; gl_FragColor = vec4(c * a, a * .5); }`,
  });
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = 6; m.layers.set(NO_REFLECT); scene.add(m);
  return { mesh: m, update(t, k, vel) { mat.uniforms.uT.value = t; mat.uniforms.uK.value = k; mat.uniforms.uCam.value.copy(vel); m.visible = k > 0.01; } };
}
