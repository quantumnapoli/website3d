// LightWriter: una parola a tratto unico scritta da due punte di luce che partono dai due capi e si incontrano.
// Il tratto è fatto di dischi istanziati (nessuna giunta visibile), l'alone di sprite additivi vicino alla punta.
import * as THREE from 'three';

/** Campiona tracciati SVG in punti equidistanti. strokes: elenco di attributi "d". */
export function samplePaths(strokes, step = 1.4) {
  const pts = [];
  let s = 0;
  strokes.forEach((d) => {
    const el = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    el.setAttribute('d', d);
    const len = el.getTotalLength();
    const n = Math.max(2, Math.ceil(len / step));
    for (let i = 0; i <= n; i++) { const p = el.getPointAtLength((i / n) * len); pts.push([p.x, p.y, s + (i / n) * len]); }
    s += len;
  });
  return { pts, length: s };
}

export class LightWriter {
  constructor({ strokes, radius = 8, center = [150, 60], scale = 0.01, colorA = '#3461ff', colorB = '#ff3b47', ink = '#fff', glow = 5 }) {
    const { pts, length } = samplePaths(strokes);
    this.length = length;
    this.group = new THREE.Group();
    const n = pts.length;
    const off = new Float32Array(n * 3);
    pts.forEach((p, i) => { off[i * 3] = (p[0] - center[0]) * scale; off[i * 3 + 1] = -(p[1] - center[1]) * scale; off[i * 3 + 2] = p[2] / length; });
    this.uniforms = {
      uHead: { value: 0 }, uR: { value: radius * scale }, uA: { value: new THREE.Color(colorA) }, uB: { value: new THREE.Color(colorB) },
      uInk: { value: new THREE.Color(ink) }, uCool: { value: 0 }, uGlow: { value: glow }, uAmp: { value: 1 },
    };
    const inst = (geo) => { const g = new THREE.InstancedBufferGeometry(); g.index = geo.index; g.setAttribute('position', geo.attributes.position); g.setAttribute('aO', new THREE.InstancedBufferAttribute(off, 3)); g.instanceCount = n; return g; };
    // s misura la distanza dalla punta più vicina: 0 = punta, cresce verso il tratto già scritto
    const common = /* glsl */`
      attribute vec3 aO; uniform float uHead, uR, uGlow;
      varying float vAge, vSide; varying vec2 vQ;
      void main() {
        float half_ = uHead * 0.5;
        float fromStart = half_ - aO.z, fromEnd = half_ - (1.0 - aO.z);
        float age = max(fromStart, fromEnd);
        vSide = fromStart > fromEnd ? 0.0 : 1.0; vAge = age; vQ = position.xy;`;
    this.body = new THREE.Mesh(inst(new THREE.CircleGeometry(1, 28)), new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      vertexShader: `${common}
        float r = uR * smoothstep(0.0, 0.004, age);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(aO.xy + position.xy * r, 0.0, 1.0);
        if (age <= 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      }`,
      fragmentShader: `uniform vec3 uA, uB, uInk; uniform float uCool; varying float vAge, vSide; varying vec2 vQ;
      void main() { vec3 tip = mix(uA, uB, vSide) * 1.6; float k = max(smoothstep(0.02, 0.2, vAge), uCool); gl_FragColor = vec4(mix(tip, uInk, k), 1.0);
      #include <colorspace_fragment>
      }`,
    }));
    this.halo = new THREE.Mesh(inst(new THREE.PlaneGeometry(2, 2)), new THREE.ShaderMaterial({
      uniforms: this.uniforms, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
      vertexShader: `${common}
        gl_Position = projectionMatrix * modelViewMatrix * vec4(aO.xy + position.xy * uR * uGlow, 0.0, 1.0);
        if (age <= 0.0 || age > 0.24) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      }`,
      fragmentShader: `uniform vec3 uA, uB; uniform float uCool, uAmp; varying float vAge, vSide; varying vec2 vQ;
      void main() { float d = 1.0 - min(1.0, length(vQ)); float a = d * d * d * 0.085 * exp(-vAge * 16.0) * (1.0 - uCool) * uAmp; gl_FragColor = vec4(mix(uA, uB, vSide) * a, a);
      #include <colorspace_fragment>
      }`,
    }));
    this.body.frustumCulled = this.halo.frustumCulled = false;
    this.halo.renderOrder = 5;
    this.group.add(this.body, this.halo);
  }

  /** head 0..1 = quanto è scritto; cool 0..1 = quanto la luce si è spenta. */
  set(head, cool = 0) { this.uniforms.uHead.value = head; this.uniforms.uCool.value = cool; }
}
