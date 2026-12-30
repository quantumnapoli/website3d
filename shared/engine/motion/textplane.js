// TextPlane: una riga di testo SDF nello spazio 3D, che può ribaltarsi (cambio parola) ed essere cancellata
// da un cursore a blocchi. Sta dentro la scena, quindi le card le passano davanti e dietro.
import * as THREE from 'three';
import { SDF_GLSL } from './sdf.js';

export class TextPlane {
  constructor({ sdf, height = 0.6, color = '#0b0b0d', block = '#3461ff' }) {
    this.h = height;
    this.uniforms = {
      uSdf: { value: sdf.texture }, uSize: { value: new THREE.Vector2(sdf.aspect * height, height) }, uFlip: { value: 1 }, uFrom: { value: 0 },
      uErase: { value: 0 }, uColor: { value: new THREE.Color(color) }, uBlock: { value: new THREE.Color(block) }, uCols: { value: Math.max(3, Math.round(sdf.aspect * 1.5)) }, uOpacity: { value: 1 },
    };
    const mat = new THREE.ShaderMaterial({
      uniforms: this.uniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: `uniform vec2 uSize; uniform float uFlip, uFrom; varying vec2 vUv;
      void main() { vUv = uv; vec2 p = position.xy * uSize; // si apre dal bordo alto (uFrom 1) o basso (uFrom -1)
        p.y = (p.y - uFrom * uSize.y * 0.5) * uFlip + uFrom * uSize.y * 0.5; p.x *= 1.0 + (1.0 - uFlip) * 0.16;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 0.0, 1.0); }`,
      fragmentShader: `precision highp float; uniform sampler2D uSdf; uniform vec3 uColor, uBlock; uniform float uErase, uCols, uOpacity; varying vec2 vUv;
      ${SDF_GLSL}
      void main() {
        float a = sdfText(uSdf, vUv, 0.0);
        vec3 col = uColor;
        if (uErase > 0.0) { // il cursore salta da un blocco al successivo: davanti pieno, dietro vuoto
          float c = floor(vUv.x * uCols);
          float head = uErase * (uCols + 2.0);
          if (c < head - 2.0) a = 0.0; else if (c < head) { a = 1.0; col = uBlock; }
        }
        if (a * uOpacity < 0.01) discard;
        gl_FragColor = vec4(col, a * uOpacity);
        #include <colorspace_fragment>
      }`,
    });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
  }
}
