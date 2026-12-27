// I cinque mondi della stessa pista e l'onda che li scambia.
// Ogni mondo è solo un insieme di numeri (cielo, luce, nebbia, bagnato, neve, disegno tecnico): premere un bottone in
// pista scrive i numeri nuovi e fa partire un'onda dal punto toccato. Dentro l'onda gli shader leggono il mondo nuovo,
// fuori quello vecchio. Nessun caricamento, nessun materiale ricompilato.
import * as THREE from 'three';
import { G, set4, GLSL } from './fx/globals.js';

const c3 = (r, g, b) => [r, g, b];
// sole: azimut fisso verso +x, in faccia sul rettilineo principale (come nell'orizzonte cotto in Blender)
const SUN = (el) => { const a = 0.13; return [Math.cos(el) * Math.cos(a), Math.sin(el), Math.cos(el) * Math.sin(a)]; };

export const WORLDS = {
  night: {
    name: 'Night race', it: 'NOTTE', hue: c3(.35, .45, 1), wet: .42, snow: 0, print: 0, lamps: 1,
    fog: c3(.012, .016, .030), dens: .0019, grass: c3(.030, .062, .026),
    zenith: c3(.0012, .0020, .0060), mid: c3(.012, .018, .042), horizon: c3(.075, .055, .085), glow: .0,
    cloud: .5, cloudLit: c3(.085, .062, .080), cloudDark: c3(.004, .006, .012), stars: 1, aurora: 0,
    sun: SUN(.62), sunCol: c3(.40, .50, .80), sunI: .55, disk: 0, hemi: c3(.20, .25, .42), hemiG: c3(.05, .055, .05), hemiI: .55,
    env: .75, exposure: 1.3, rain: 0, snowfall: 0, grade: [1.02, .98, 1.06], sat: 1.08, contrast: 1.06, grip: 1,
  },
  sunset: {
    name: 'Golden hour', it: 'TRAMONTO', hue: c3(1, .28, .10), wet: .10, snow: 0, print: 0, lamps: .12,
    fog: c3(.40, .24, .19), dens: .0016, grass: c3(.075, .092, .026),
    zenith: c3(.055, .105, .27), mid: c3(.34, .27, .33), horizon: c3(1.05, .50, .22), glow: 1,
    cloud: .62, cloudLit: c3(1.5, .62, .30), cloudDark: c3(.22, .17, .25), stars: 0, aurora: 0,
    sun: SUN(.155), sunCol: c3(1.0, .56, .25), sunI: 5.2, disk: 1, hemi: c3(.42, .45, .70), hemiG: c3(.20, .13, .08), hemiI: 1.25,
    env: 1, exposure: .92, rain: 0, snowfall: 0, grade: [1.06, 1.0, .93], sat: 1.12, contrast: 1.05, grip: 1.03,
  },
  storm: {
    name: 'Thunderstorm', it: 'TEMPESTA', hue: c3(.12, .38, 1), wet: 1, snow: 0, print: 0, lamps: 1.05,
    fog: c3(.030, .044, .060), dens: .0040, grass: c3(.024, .046, .022),
    zenith: c3(.010, .015, .023), mid: c3(.020, .030, .043), horizon: c3(.050, .070, .088), glow: 0,
    cloud: 1, cloudLit: c3(.13, .165, .20), cloudDark: c3(.016, .024, .034), stars: 0, aurora: 0,
    sun: SUN(.9), sunCol: c3(.45, .62, .82), sunI: .35, disk: 0, hemi: c3(.30, .42, .55), hemiG: c3(.05, .06, .065), hemiI: .6,
    env: .9, exposure: 1.18, rain: 1, snowfall: 0, grade: [.94, 1.0, 1.08], sat: .92, contrast: 1.1, grip: .95,
  },
  winter: {
    name: 'Aurora', it: 'AURORA', hue: c3(.15, .95, .75), wet: .30, snow: 1, print: 0, lamps: .75,
    fog: c3(.050, .082, .112), dens: .0024, grass: c3(.40, .46, .55),
    zenith: c3(.002, .006, .018), mid: c3(.012, .030, .055), horizon: c3(.070, .115, .150), glow: 0,
    cloud: .18, cloudLit: c3(.05, .09, .11), cloudDark: c3(.01, .02, .03), stars: 1, aurora: 1,
    sun: SUN(.5), sunCol: c3(.45, .80, .85), sunI: 1.0, disk: 0, hemi: c3(.20, .46, .50), hemiG: c3(.16, .20, .26), hemiI: 1.0,
    env: 1, exposure: 1.0, rain: 0, snowfall: 1, grade: [.95, 1.02, 1.06], sat: 1.05, contrast: 1.04, grip: .94,
  },
  blueprint: {
    name: 'Source code', it: 'CODICE', hue: c3(.10, .45, 1), wet: .25, snow: 0, print: 1, lamps: .55,
    fog: c3(.004, .014, .060), dens: .0024, grass: c3(.02, .04, .10),
    zenith: c3(.002, .006, .028), mid: c3(.004, .014, .060), horizon: c3(.010, .040, .150), glow: 0,
    cloud: 0, cloudLit: c3(0, 0, 0), cloudDark: c3(0, 0, 0), stars: 0, aurora: 0,
    sun: SUN(.8), sunCol: c3(.5, .7, 1), sunI: 1.3, disk: 0, hemi: c3(.3, .5, 1), hemiG: c3(.1, .15, .3), hemiI: .9,
    env: .9, exposure: 1.05, rain: 0, snowfall: 0, grade: [1, 1, 1], sat: 1, contrast: 1, grip: 1,
  },
};
export const WORLD_KEYS = Object.keys(WORLDS);

// ---------------------------------------------------------------------------------------------
// Cielo e orizzonte: una cupola, due insiemi di parametri (nuovo e vecchio mondo)
// ---------------------------------------------------------------------------------------------
const SKY_N = 7;
function skyParams(w, out) {
  out.set([...w.zenith, w.stars, ...w.mid, w.aurora, ...w.horizon, w.glow, ...w.cloudLit, w.cloud, ...w.cloudDark, w.disk, ...w.sunCol, w.lamps, w.snow, w.print, w.rain, 0]);
}
const SKY_FRAG = /* glsl */`
  varying vec3 vD; uniform vec4 uNew[${SKY_N}], uOld[${SKY_N}]; uniform sampler2D uLine; uniform float uEnv;
  ${GLSL}
  vec3 skyOf(vec3 d, vec4 P[${SKY_N}]) {
    float y = max(d.y, 0.);
    float s = max(dot(d, gSun), 0.);
    vec3 col = mix(P[2].rgb, P[1].rgb, smoothstep(0., .16, y));
    col = mix(col, P[0].rgb, smoothstep(.08, .62, y));
    // alone del sole: largo e basso sull'orizzonte, più il disco
    col += P[5].rgb * P[2].w * (pow(s, 5.) * .30 * exp(-y * 3.5) + pow(s, 48.) * .9 + pow(s, 420.) * 3.);
    // stelle
    if (P[0].w > .01) {
      vec2 uv = vec2(atan(d.z, d.x) * 210., d.y * 330.); vec2 id = floor(uv), f = fract(uv) - .5;
      float h = tbHash(id);
      col += step(.985, h) * (1. - smoothstep(.04, .24, length(f + (tbHash(id + 3.) - .5) * .4))) * smoothstep(.05, .3, y) * P[0].w * (.35 + 2.2 * pow(tbHash(id + 7.), 5.)) * (.75 + .25 * sin(gTime * 3. + h * 900.));
    }
    // aurora: tende verticali che ondeggiano
    if (P[1].w > .01) {
      float a = atan(d.z, d.x);
      for (int i = 0; i < 3; i++) {
        float fi = float(i);
        float x = a * (2.2 + fi * .7) + fi * 2.1;
        float w = tbFbm(vec2(x * 1.3 + gTime * .05, fi * 7. + gTime * .03)) ;
        float base = .16 + fi * .11 + (w - .45) * .5;
        float t = (y - base) * 3.4;
        float ray = .45 + .8 * tbNoise(vec2(x * 26. + w * 14., gTime * .6 + fi));
        float curt = smoothstep(0., .10, t) * exp(-max(t, 0.) * 2.6) * ray * smoothstep(.30, .62, tbNoise(vec2(x * .8 + gTime * .04, fi * 3.)));
        col += mix(vec3(.10, 1., .55), vec3(.55, .22, 1.), clamp(t * 1.1, 0., 1.)) * curt * P[1].w * (.62 - fi * .13);
      }
    }
    // nuvole su un piano alto: il lato verso il sole prende la sua luce
    if (P[3].w > .01 && d.y > .004) {
      vec2 p = d.xz / (d.y + .09) * 1.15 + vec2(gTime * .012, gTime * .005);
      float n = tbFbm(p), n2 = tbFbm(p * 2.7 + 9.);
      float dens = smoothstep(1. - P[3].w * .78, 1.22 - P[3].w * .5, n * 1.25 + n2 * .32);
      float lit = clamp((tbFbm(p - gSun.xz * .22) - n) * -2.4 + .45, 0., 1.);
      vec3 cc = mix(P[4].rgb, P[3].rgb, lit * (.35 + .65 * exp(-y * 2.2))) + P[5].rgb * P[2].w * pow(s, 14.) * .55 * (1. - dens * .6);
      cc += gFlash * vec3(.55, .65, .95) * (.25 + n2) * .9;
      col = mix(col, cc, dens * smoothstep(.004, .07, d.y));
    }
    if (P[4].w > .01) col += P[5].rgb * smoothstep(.99945, .99965, s) * 34. * P[4].w;
    // orizzonte: montagne e città cotte in Blender (finestre, distanza, luce radente, sagoma)
    float el = degrees(asin(clamp(d.y, -1., 1.)));
    if (el < 14.4 && uEnv < .5) {
      float u = fract(atan(d.z, d.x) / 6.2831853 + .5), v = (el + 1.5) / 16.;
      float lod = max(0., log2(length(fwidth(d)) * float(textureSize(uLine, 0).x) / 6.2831853));
      vec4 L = textureLod(uLine, vec2(u, v), min(lod, 3.));
      vec3 haze = mix(P[2].rgb, P[1].rgb, .35);
      vec3 rock = mix(vec3(.10, .095, .09), vec3(.62, .68, .76), P[6].x * smoothstep(.0, .4, L.g + v * .5));
      vec3 lc = rock * (P[5].rgb * L.b * (P[2].w * 3.2 + .35) + haze * .8);
      lc += vec3(1., .72, .38) * L.r * P[5].w * 1.15 * (1. - L.g);
      lc = mix(lc, haze + P[5].rgb * P[2].w * pow(s, 6.) * .4, clamp(L.g * .85 + .12 + P[6].z * .45, 0., 1.));
      col = mix(col, lc, L.a);
      if (P[6].y > .01) col += vec3(.12, .45, 1.) * smoothstep(.1, .5, fwidth(L.a) * 1.2) * P[6].y * .8;
    }
    if (P[6].y > .01) {
      vec2 g = vec2(atan(d.z, d.x) * 57.2958 / 5., el / 5.); vec2 fw = fwidth(g); fw.x = min(fw.x, .1);
      vec2 l = abs(fract(g - .5) - .5) / fw;
      col += vec3(.05, .20, .70) * (1. - smoothstep(.4, 1.4, min(l.x, l.y))) * smoothstep(80., 40., el) * .5 * P[6].y;
    }
    return col;
  }
  void main() {
    vec3 d = normalize(vD);
    float m = uEnv > .5 ? 1. : tbMask(gCam + vec3(d.x, 0., d.z) / max(length(d.xz), .05) * (420. + 900. * max(d.y, 0.)));
    vec3 col = m > .999 ? skyOf(d, uNew) : m < .001 ? skyOf(d, uOld) : mix(skyOf(d, uOld), skyOf(d, uNew), m);
    if (uG[4].w > .001 && uEnv < .5) col += uG[17].rgb * m * (1. - m) * 6. * uG[4].w;
    if (uEnv > .5 && d.y < 0.) col = mix(col, uG[7].rgb * .5 + .004, smoothstep(0., -.08, d.y));
    gl_FragColor = vec4(col, 1.);
    #include <colorspace_fragment>
  }`;

export function createWorlds(renderer, scene, { key, hemi, mobile = false } = {}) {
  const line = new THREE.TextureLoader().load(`media/world/skyline${mobile ? '-s' : ''}.webp`);
  line.wrapS = THREE.RepeatWrapping; line.minFilter = THREE.LinearMipmapLinearFilter; line.premultiplyAlpha = false; line.colorSpace = THREE.NoColorSpace;
  const uni = { uG: { value: G }, uNew: { value: new Float32Array(SKY_N * 4) }, uOld: { value: new Float32Array(SKY_N * 4) }, uLine: { value: line }, uEnv: { value: 0 } };
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, uniforms: uni,
    vertexShader: 'varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: SKY_FRAG,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(20, 48, 24), mat);
  sky.renderOrder = -1; sky.frustumCulled = false;
  sky.onBeforeRender = (r, s, c) => { sky.matrixWorld.copyPosition(c.matrixWorld); };   // il cielo non si avvicina mai
  scene.add(sky);

  // ambienti per i riflessi: uno per mondo, preparati con lo stesso cielo più le file di fari
  const envs = {};
  function buildEnv(k) {
    if (envs[k]) return envs[k];
    const w = WORLDS[k], save = { g: G.slice(), n: uni.uNew.value.slice() };
    skyParams(w, uni.uNew.value); set4(7, ...w.fog, w.dens); set4(9, ...w.sun, 0); set4(4, 0, 0, 1e6, 0); uni.uEnv.value = 1;
    const s = new THREE.Scene(); const m = new THREE.Mesh(new THREE.SphereGeometry(60, 48, 24), mat); m.renderOrder = -1; s.add(m);
    if (w.lamps > .05) {
      const white = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, .93, .8).multiplyScalar(16 * w.lamps), fog: false });
      for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + .3; const p = new THREE.Mesh(new THREE.PlaneGeometry(6, 2.6), white); p.position.set(Math.cos(a) * 40, 23, Math.sin(a) * 40); p.lookAt(0, 0, 0); s.add(p); }
    }
    // i pannelli LED dei muri: due strisce basse nei colori del logo
    for (const [col, y] of [['#ff304f', 1.6], ['#2438d9', .7]]) s.add(Object.assign(new THREE.Mesh(new THREE.CylinderGeometry(44, 44, .7, 40, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(1.6), side: THREE.BackSide, fog: false })), {}).translateY(y));
    const pm = new THREE.PMREMGenerator(renderer);
    envs[k] = pm.fromScene(s, .015).texture;
    pm.dispose();
    uni.uEnv.value = 0; uni.uNew.value.set(save.n); G.set(save.g);
    return envs[k];
  }

  const S = { cur: 'night', prev: 'night', t: 9, wave: null, flash: 0, flashT: 4, mixK: 1 };
  const cur = {};                                      // valori interpolati per luci e post-produzione
  const NUM = ['sunI', 'hemiI', 'env', 'exposure', 'rain', 'snowfall', 'sat', 'contrast', 'grip', 'wet', 'lamps', 'print', 'snow'], VEC = ['sun', 'sunCol', 'hemi', 'hemiG', 'grade'];
  const from = {};
  const snap = (o, w) => { NUM.forEach((n) => { o[n] = w[n]; }); VEC.forEach((n) => { o[n] = [...w[n]]; }); };
  snap(cur, WORLDS.night); snap(from, WORLDS.night);
  function write(w, i) { set4(i ? 6 : 5, w.wet, w.snow, w.print, w.lamps); set4(i ? 8 : 7, ...w.fog, w.dens); skyParams(w, i ? uni.uOld.value : uni.uNew.value); set4(i ? 19 : 16, ...w.grass, 0); }
  write(WORLDS.night, 0); write(WORLDS.night, 1);
  scene.environment = buildEnv('night');

  const api = {
    sky, cur, state: S, buildEnv, onThunder: null,
    get key() { return S.cur; },
    get def() { return WORLDS[S.cur]; },
    /** cambio immediato (menu, inizio gara) */
    set(k) {
      S.cur = S.prev = k; S.t = 9; S.wave = null; S.mixK = 1;
      write(WORLDS[k], 0); write(WORLDS[k], 1); snap(cur, WORLDS[k]); snap(from, WORLDS[k]);
      set4(4, 0, 0, 1e6, 0); scene.environment = buildEnv(k);
    },
    /** l'onda parte da (x, z): il mondo k si allarga da lì */
    press(k, x, z, hue) {
      write(WORLDS[S.cur], 1); S.prev = S.cur; S.cur = k; write(WORLDS[k], 0);
      snap(from, cur); S.t = 0; S.wave = { x, z }; S.mixK = 0; S.swapped = false;
      set4(17, ...(hue || WORLDS[k].hue), 0);
      buildEnv(k);
    },
    update(dt, t) {
      G[3] = t; S.t += dt;
      const w = WORLDS[S.cur];
      if (S.wave) {
        const u = S.t, r = 6 + u * 46 + u * u * 120;            // parte piano, poi scappa oltre l'orizzonte
        set4(4, S.wave.x, S.wave.z, r, Math.max(0, 1 - Math.max(0, u - 2.2) / .9));
        if (r > 3200) { S.wave = null; set4(4, 0, 0, 1e6, 0); }
      }
      S.mixK = Math.min(1, S.t / 1.15);
      const k = S.mixK * S.mixK * (3 - 2 * S.mixK);
      NUM.forEach((n) => { cur[n] = from[n] + (w[n] - from[n]) * k; });
      VEC.forEach((n) => { for (let i = 0; i < 3; i++) cur[n][i] = from[n][i] + (w[n][i] - from[n][i]) * k; });
      if (!S.swapped && k > .35) { scene.environment = buildEnv(S.cur); S.swapped = true; }
      // fulmini: due o tre lampi ravvicinati, il tuono arriva dopo
      S.flash = Math.max(0, S.flash - dt * 5.5);
      if (cur.rain > .6) {
        S.flashT -= dt;
        if (S.flashT <= 0) { S.flash = .6 + Math.random() * .6; if (Math.random() < .45) S.flashT = .09 + Math.random() * .1; else { S.flashT = 3.5 + Math.random() * 6; if (api.onThunder) api.onThunder(.6 + Math.random() * 1.6); } }
      }
      set4(15, cur.rain, S.flash, cur.snowfall, cur.env);
      const sn = Math.hypot(...cur.sun);
      set4(9, cur.sun[0] / sn, cur.sun[1] / sn, cur.sun[2] / sn, w.glow);
      set4(18, cur.sunI + S.flash * 2.2, cur.hemiI + S.flash * 1.2, 0, 0); set4(20, ...cur.hemi, 0); set4(21, ...cur.hemiG, 0);
      set4(10, cur.sunCol[0], cur.sunCol[1], cur.sunCol[2], WORLDS[S.prev].glow);
      if (key) { key.color.setRGB(...cur.sunCol); key.intensity = cur.sunI + S.flash * 2.2; }
      if (hemi) { hemi.color.setRGB(...cur.hemi); hemi.groundColor.setRGB(...cur.hemiG); hemi.intensity = cur.hemiI + S.flash * 1.2; }
      scene.environmentIntensity = cur.env;
    },
  };
  return api;
}
