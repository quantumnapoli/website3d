// Capitoli 01-02 e 06: il terreno.
// 1) griglia architettonica di migliaia di segmenti (LineSegments) deformata in GPU: onda, apertura a gradoni, scavo
// 2) superficie solida dello scavo con la stessa funzione di quota
// 3) suolo urbano procedurale (strade, marciapiedi, piazze) che si espande per raggio nel capitolo 06
import * as THREE from 'three';

export const TU = {
  uOpen: { value: 0 },
  uWave: { value: 0 },
  uWavePhase: { value: 0 },
  uReveal: { value: 0 },
  uGridAlpha: { value: 0 },
  uCut: { value: 0 },
  uCityR: { value: 0 },
  uGround: { value: 0 },
  uNight: { value: 0 },
  uFogDensity: { value: 0.004 },
  uFogColor: { value: new THREE.Color('#080A0D') },
  uAccent: { value: new THREE.Color('#FF5A1F') },
};

const TERRAIN_GLSL = /* glsl */ `
uniform float uOpen;
uniform float uWave;
uniform float uWavePhase;
float vfTerr(vec2 p) {
  float d = max(abs(p.x), abs(p.y));
  float o = uOpen * 3.0;
  float y = 0.0;
  y -= 4.0 * smoothstep(24.6, 23.4, d) * smoothstep(0.0, 1.0, clamp(o, 0.0, 1.0));
  y -= 4.0 * smoothstep(21.6, 20.4, d) * smoothstep(0.0, 1.0, clamp(o - 1.0, 0.0, 1.0));
  y -= 4.0 * smoothstep(18.6, 17.4, d) * smoothstep(0.0, 1.0, clamp(o - 2.0, 0.0, 1.0));
  float r = length(p);
  y += uWave * 1.5 * sin(r * 0.3 - uWavePhase) * exp(-r * 0.016) * smoothstep(2.0, 10.0, r);
  return y;
}
`;

export function buildTerrain(profile) {
  const group = new THREE.Group();
  group.name = 'terreno';

  // ---------- griglia ----------
  const s = profile.terrainStep, ext = profile.terrainExtent;
  const n = Math.round(ext / s);
  const pos = [], major = [];
  for (let i = -n; i <= n; i++) {
    const c = i * s;
    const isMajor = Math.abs(Math.round(c)) % 6 === 0 ? 1 : 0;
    for (let j = -n; j < n; j++) {
      const a = j * s, b = (j + 1) * s;
      pos.push(a, 0, c, b, 0, c); major.push(isMajor, isMajor);
      pos.push(c, 0, a, c, 0, b); major.push(isMajor, isMajor);
    }
  }
  const gg = new THREE.BufferGeometry();
  gg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  gg.setAttribute('aMajor', new THREE.Float32BufferAttribute(major, 1));
  const gridMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, toneMapped: false,
    uniforms: { ...TU, uExtent: { value: ext } },
    vertexShader: /* glsl */ `
      ${TERRAIN_GLSL}
      attribute float aMajor;
      varying float vMajor; varying vec3 vW; varying float vSlope; varying float vDepth;
      void main() {
        vec3 p = position;
        float y = vfTerr(p.xz);
        vSlope = abs(vfTerr(p.xz + vec2(0.9, 0.0)) - y) + abs(vfTerr(p.xz + vec2(0.0, 0.9)) - y);
        p.y = y + 0.06;
        vMajor = aMajor; vW = p;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        vDepth = -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uReveal; uniform float uGridAlpha; uniform float uCut; uniform float uExtent; uniform float uCityR;
      uniform float uFogDensity; uniform vec3 uAccent;
      varying float vMajor; varying vec3 vW; varying float vSlope; varying float vDepth;
      void main() {
        float r = length(vW.xz);
        vec3 col = mix(vec3(0.42, 0.46, 0.52), vec3(0.95, 0.95, 0.93), vMajor * 0.7);
        float a = uGridAlpha * (0.22 + 0.45 * vMajor);
        a *= smoothstep(uExtent, uExtent * 0.4, r);
        a *= smoothstep(uReveal, uReveal - 16.0, r);
        float cut = clamp(vSlope * 0.9, 0.0, 1.0) * uCut;
        col = mix(col, uAccent, cut);
        a = max(a, cut * uGridAlpha * 0.9);
        float fog = 1.0 - exp(-pow(uFogDensity * vDepth, 2.0));
        a *= 1.0 - fog;
        if (a < 0.003) discard;
        gl_FragColor = vec4(col, a);
      }`,
  });
  const grid = new THREE.LineSegments(gg, gridMat);
  grid.frustumCulled = false;
  grid.renderOrder = 2;
  grid.name = 'griglia';
  group.add(grid);

  // ---------- superficie dello scavo ----------
  const seg = profile.pitSegments;
  const pg = new THREE.PlaneGeometry(52, 52, seg, seg).rotateX(-Math.PI / 2);
  pg.deleteAttribute('uv');
  const pitMat = new THREE.MeshStandardMaterial({ color: 0x1b1e22, roughness: 0.95, metalness: 0.0 });
  pitMat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, TU);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\n${TERRAIN_GLSL}\nvarying float vPitY;`)
      .replace('#include <beginnormal_vertex>', /* glsl */ `
        float e = 0.35;
        float h0 = vfTerr(position.xz);
        vec3 objectNormal = normalize(vec3(h0 - vfTerr(position.xz + vec2(e, 0.0)), e, h0 - vfTerr(position.xz + vec2(0.0, e))));
        #ifdef USE_TANGENT
          vec3 objectTangent = vec3(tangent.xyz);
        #endif`)
      .replace('#include <begin_vertex>', 'vec3 transformed = vec3(position.x, h0, position.z); vPitY = h0;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uGround; uniform vec3 uFogColor; varying float vPitY;')
      .replace('#include <color_fragment>', /* glsl */ `#include <color_fragment>
        diffuseColor.rgb *= 0.75 + 0.25 * smoothstep(-12.0, 0.0, vPitY);`)
      .replace('#include <opaque_fragment>', /* glsl */ `#include <opaque_fragment>
        gl_FragColor.rgb = mix(uFogColor, gl_FragColor.rgb, uGround);`);
  };
  const pit = new THREE.Mesh(pg, pitMat);
  pit.receiveShadow = true;
  pit.name = 'scavo';
  group.add(pit);

  // ---------- suolo urbano ----------
  const groundMat = new THREE.MeshStandardMaterial({ color: 0x24272b, roughness: 0.92, metalness: 0.0 });
  groundMat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, TU);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vGW;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvGW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', /* glsl */ `#include <common>
        uniform float uCityR; uniform float uGround; uniform float uNight; uniform vec3 uFogColor; uniform vec3 uAccent;
        varying vec3 vGW;
        float gLine(float v, float w) { return 1.0 - smoothstep(0.0, w, abs(v)); }`)
      .replace('void main() {', 'void main() {\n  if (max(abs(vGW.x), abs(vGW.z)) < 25.95) discard;')
      .replace('#include <color_fragment>', /* glsl */ `#include <color_fragment>
        float P = 52.0, ST = 12.0;
        vec2 q = mod(vGW.xz + P * 0.5 + ST * 0.5, P);
        float street = max(step(q.x, ST), step(q.y, ST));
        float walk = max(step(q.x, ST + 2.4), step(q.y, ST + 2.4)) - street;
        float center = step(max(abs(vGW.x), abs(vGW.z)), 34.0); // piazza pedonale attorno a VERTEX
        street *= 1.0 - center; walk *= 1.0 - center;
        vec2 pv = fract(vGW.xz / 3.0);
        float paving = gLine(pv.x - 0.5, 0.03) + gLine(pv.y - 0.5, 0.03);
        vec3 asphalt = vec3(0.075, 0.08, 0.088);
        vec3 plaza = vec3(0.2, 0.205, 0.21) - paving * 0.025;
        vec3 walkC = vec3(0.3, 0.3, 0.29);
        vec3 c = mix(plaza, asphalt, street);
        c = mix(c, walkC, walk);
        // mezzeria tratteggiata e bordi stradali
        float laneX = step(q.y, ST) * gLine(q.y - ST * 0.5, 0.12) * step(0.5, fract(vGW.x / 6.0));
        float laneZ = step(q.x, ST) * gLine(q.x - ST * 0.5, 0.12) * step(0.5, fract(vGW.z / 6.0));
        float lane = max(laneX, laneZ) * (1.0 - step(q.x, ST) * step(q.y, ST)) * (1.0 - center);
        c = mix(c, vec3(0.75), lane * 0.6);
        float r = length(vGW.xz);
        float inCity = smoothstep(uCityR, uCityR - 18.0, r);
        diffuseColor.rgb = mix(vec3(0.05, 0.055, 0.062), c, inCity);
        vec3 gEmit = vec3(0.0);
        float edge = (max(gLine(q.x - ST, 0.16), gLine(q.y - ST, 0.16)) + max(gLine(q.x, 0.16), gLine(q.y, 0.16))) * (1.0 - center);
        gEmit += vec3(1.0, 0.72, 0.45) * edge * uNight * 0.55 * inCity;
        gEmit += vec3(0.9, 0.92, 1.0) * lane * uNight * 0.5 * inCity;
        gEmit += uAccent * (1.0 - smoothstep(0.0, 2.2, abs(r - uCityR))) * step(2.0, uCityR) * 1.6 * (1.0 - uNight);`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += gEmit;')
      .replace('#include <opaque_fragment>', '#include <opaque_fragment>\n gl_FragColor.rgb = mix(uFogColor, gl_FragColor.rgb, uGround);');
  };
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600, 1, 1).rotateX(-Math.PI / 2), groundMat);
  ground.receiveShadow = true;
  ground.name = 'suolo';
  ground.position.y = -0.02;
  group.add(ground);

  const dispose = () => { [gg, pg, ground.geometry].forEach((g) => g.dispose()); [gridMat, pitMat, groundMat].forEach((m) => m.dispose()); };
  return { group, grid, pit, ground, dispose };
}
