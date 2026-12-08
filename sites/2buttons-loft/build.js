// Il montaggio del mondo durante l'intro: da lontano si compone il prato, poi sale la pedana del loft con le pareti,
// infine spuntano gli oggetti dell'ufficio, ognuno dal suo punto d'appoggio, dal centro verso i bordi.
// Tutto avviene nel vertex shader di ogni materiale della scena (un uniform uBuild da 0 a 1): niente geometrie
// rifatte, niente costo dopo l'intro (con uBuild = 2 il ramo non si esegue).
//
// Ogni vertice sa da dove crescere e quando:
//  - le mesh unite da bake() portano l'attributo aBuild = (origine xyz nel sistema della mesh, codice);
//  - le mesh istanziate possono averlo per istanza (le doghe delle pareti);
//  - tutte le altre lo ricavano dalla posizione nel mondo della loro origine (stessa formula in JS e in GLSL).
// Codice w: < 1,5 posizione; 2 + d comparsa con rimbalzo; 12 + d crescita in altezza; 22 + d allargamento;
// 32 + d il prato, un disco che si allarga dal centro.
import * as THREE from 'three';

const C = [-1, -0.5]; // centro del loft in pianta (x, z)

export function createBuild({ XL, XR }) {
  const U = { value: 2 };
  const fx = (v) => v.toFixed(3);
  // ritardo di un oggetto in base al punto (stessa formula del GLSL)
  const hash = (x, z) => { const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return s - Math.floor(s); };
  function delayAt(x, y, z) {
    const inside = x > XL - 0.5 && x < XR + 0.5 && z > -6.1 && z < 6.0 && y > -0.24;
    const d = Math.hypot(x - C[0], z - C[1]);
    if (!inside) return 0.005 + 0.32 * Math.sqrt(Math.min(1, d / 170));
    return 0.5 + 0.34 * Math.min(1, d / 12) + 0.05 * Math.min(1, Math.max(0, y / 1.6)) + 0.04 * hash(x, z);
  }
  const wallD = (x) => 0.4 + 0.1 * Math.min(1, Math.max(0, (x - XL) / (XR - XL)));
  const tagOf = (o) => { for (let p = o; p; p = p.parent) if (p.userData && p.userData.build) return p.userData.build; return null; };
  const box = new THREE.Box3(), v = new THREE.Vector3();

  // codice per una mesh unita da bake (g è già nel sistema di root, cioè del mondo)
  function code(o, g) {
    g.computeBoundingBox();
    const b = g.boundingBox, cx = (b.min.x + b.max.x) / 2, cz = (b.min.z + b.max.z) / 2, y0 = b.min.y;
    const t = tagOf(o);
    if (t === 'lawn') return [0, y0, 0, 32];
    if (t === 'plaza') return [0, y0, 0, 22 + 0.08];
    if (t === 'floor') return [0, y0, 0, 22 + 0.33];
    if (t === 'base') return [cx, y0, cz, 12 + 0.3];
    if (t === 'wall') return [cx, y0, cz, 12 + wallD(cx)];
    return [cx, y0, cz, 2 + delayAt(cx, y0, cz)];
  }

  // le mesh rimaste fuori da bake con un'etichetta (prato, pavimento, LED, pareti istanziate)
  function tagLoose(root) {
    root.updateMatrixWorld(true);
    root.traverse((o) => {
      if (!o.isMesh || (o.geometry.attributes.aBuild && !o.isInstancedMesh)) return;
      const t = tagOf(o);
      if (!t) return;
      const g = o.geometry;
      if (o.isInstancedMesh) {
        g.computeBoundingBox();
        const a = new Float32Array(o.count * 4), m = new THREE.Matrix4();
        for (let i = 0; i < o.count; i++) {
          o.getMatrixAt(i, m); v.setFromMatrixPosition(m).applyMatrix4(o.matrixWorld);
          const w = t === 'wall' ? 12 + wallD(v.x) : 2 + delayAt(v.x, v.y, v.z);
          a.set([0, g.boundingBox.min.y, 0, w], i * 4);
        }
        g.setAttribute('aBuild', new THREE.InstancedBufferAttribute(a, 4));
        return;
      }
      // origine nel sistema della mesh
      let w, origin;
      if (t === 'lawn' || t === 'floor' || t === 'plaza' || t === 'glow') {
        origin = o.worldToLocal(v.set(0, o.getWorldPosition(new THREE.Vector3()).y, 0)).clone();
        w = t === 'lawn' ? 32 : t === 'glow' ? 22 + 0.3 : t === 'plaza' ? 22 + 0.08 : 22 + 0.33;
      } else {
        g.computeBoundingBox(); box.copy(g.boundingBox);
        origin = new THREE.Vector3((box.min.x + box.max.x) / 2, box.min.y, (box.min.z + box.max.z) / 2);
        const wp = o.localToWorld(origin.clone());
        w = t === 'base' ? 12 + 0.3 : t === 'wall' ? 12 + wallD(wp.x) : 2 + delayAt(wp.x, wp.y, wp.z);
      }
      const n = g.attributes.position.count, a = new Float32Array(n * 4);
      for (let i = 0; i < n; i++) a.set([origin.x, origin.y, origin.z, w], i * 4);
      g.setAttribute('aBuild', new THREE.BufferAttribute(a, 4));
    });
  }

  const HEAD = /* glsl */`
    uniform float uBuild;
    attribute vec4 aBuild;
    float loftBuildDelay(vec3 p) {
      bool inside = p.x > ${fx(XL - 0.5)} && p.x < ${fx(XR + 0.5)} && p.z > -6.1 && p.z < 6.0 && p.y > -0.24;
      float d = length(p.xz - vec2(${fx(C[0])}, ${fx(C[1])}));
      if (!inside) return 0.005 + 0.32 * sqrt(min(1.0, d / 170.0));
      float h = fract(sin(p.x * 12.9898 + p.z * 78.233) * 43758.5453);
      return 0.5 + 0.34 * min(1.0, d / 12.0) + 0.05 * clamp(p.y / 1.6, 0.0, 1.0) + 0.04 * h;
    }
  `;
  const BODY = /* glsl */`
    if (uBuild < 1.5) {
      float bw = aBuild.w;
      vec3 bO = bw > 1.5 ? aBuild.xyz : vec3(0.0);
      #ifdef USE_INSTANCING
        vec3 bP = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
      #else
        vec3 bP = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
      #endif
      float bm = 0.0, bd;
      if (bw > 31.5) { bm = 3.0; bd = bw - 32.0; }
      else if (bw > 21.5) { bm = 2.0; bd = bw - 22.0; }
      else if (bw > 11.5) { bm = 1.0; bd = bw - 12.0; }
      else if (bw > 1.5) bd = bw - 2.0;
      else bd = loftBuildDelay(bP);
      if (bm < 0.5) {
        float x = clamp((uBuild - bd) / 0.09, 0.0, 1.0), q = x - 1.0;
        float k = x <= 0.0 ? 0.0 : 1.0 + 2.4 * q * q * q + 1.4 * q * q;
        transformed = bO + (transformed - bO) * k;
      } else if (bm < 1.5) {
        float x = clamp((uBuild - bd) / 0.14, 0.0, 1.0);
        vec3 s = x <= 0.0 ? vec3(0.0) : vec3(1.0, 1.0 - pow(1.0 - x, 3.0), 1.0);
        transformed = bO + (transformed - bO) * s;
      } else if (bm < 2.5) {
        float x = clamp((uBuild - bd) / 0.3, 0.0, 1.0);
        transformed = bO + (transformed - bO) * (1.0 - pow(1.0 - x, 3.0));
      } else {
        // il prato: un disco che si allarga (i vertici oltre il raggio restano sul bordo)
        float x = clamp((uBuild - bd) / 0.32, 0.0, 1.0);
        float R = 170.0 * x * x + 0.001;
        vec2 q = transformed.xz - bO.xz;
        float r = length(q);
        if (r > R) { transformed.xz = bO.xz + q / r * R; transformed.y = bO.y; } // oltre il bordo: piatto
      }
    }
  `;
  const SKIP = (m) => m.isShaderMaterial || m.isRawShaderMaterial || m.isPointsMaterial || m.isLineBasicMaterial || m.isSpriteMaterial;
  const done = new WeakSet();
  // inietta il montaggio in tutti i materiali della scena (prima della prima compilazione)
  function patch(scene) {
    scene.traverse((o) => {
      if (!o.isMesh) return;
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
        if (!m || SKIP(m) || done.has(m)) continue;
        done.add(m);
        const prev = m.onBeforeCompile, prevKey = m.customProgramCacheKey.bind(m);
        m.onBeforeCompile = function (sh, r) {
          prev.call(this, sh, r);
          sh.uniforms.uBuild = U;
          sh.vertexShader = HEAD + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + BODY);
        };
        m.customProgramCacheKey = () => 'build|' + prevKey();
        m.needsUpdate = true;
      }
    });
  }

  // gli oggetti con uno shader proprio (schermi, ologramma, polvere) non sanno montarsi: restano nascosti
  // fino alla fine del montaggio, poi tornano com'erano. Il cielo resta (userData.buildKeep).
  let held = null;
  function hold(scene) {
    held = [];
    scene.traverse((o) => {
      if (!(o.isMesh || o.isPoints) || o.userData.buildKeep) return;
      const ms = Array.isArray(o.material) ? o.material : [o.material];
      if (!o.isPoints && !ms.some((m) => m && SKIP(m))) return;
      held.push([o, o.layers.mask]);
      o.layers.set(31);
    });
  }
  function release() {
    if (!held) return;
    for (const [o, mask] of held) o.layers.mask = mask;
    held = null;
  }

  return { uniform: U, code, tagLoose, patch, hold, release, delayAt, set(t) { U.value = t >= 1.06 ? 2 : Math.max(0, t); }, get t() { return U.value; } };
}
