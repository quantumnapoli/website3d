// Stato del mondo condiviso da TUTTI gli shader del gioco (three.js e scritti a mano), in un solo blocco di 24 vec4.
// three.js clona le uniform di ogni materiale, ma un Float32Array resta lo stesso oggetto: basta scriverci una volta
// per fotogramma e telecamera, e ogni materiale della scena vede mondo, onda, nebbia e fari vicini.
// I pezzi `common`, `fog_*` e `lights_fragment_end` di three vengono sostituiti qui, prima di compilare qualunque
// materiale: così l'onda del bottone, la pioggia sulla nebbia e i fari delle torri toccano anche auto e cartelli.
import * as THREE from 'three';

export const G = new Float32Array(24 * 4);
export const set4 = (i, x, y, z, w) => { const k = i * 4; G[k] = x; G[k + 1] = y; G[k + 2] = z; if (w !== undefined) G[k + 3] = w; };
G[4 * 4 + 2] = 1e6;                          // nessuna onda in corso: tutto il mondo è già quello nuovo

export const GLSL = /* glsl */`
#ifndef TB_WORLD
#define TB_WORLD
uniform vec4 uG[24];
#define gCam uG[0].xyz
#define gTime uG[0].w
#define gFlash uG[15].y
#define gRain uG[15].x
#define gSun uG[9].xyz
// 1 dentro l'onda (mondo nuovo), 0 fuori (mondo di prima)
float tbMask(vec3 w) { return 1.0 - smoothstep(uG[4].z - 5.0, uG[4].z, distance(w.xz, uG[4].xy)); }
// x bagnato, y neve, z disegno tecnico, w fari accesi
vec4 tbMat(vec3 w) { return mix(uG[6], uG[5], tbMask(w)); }
float tbHash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float tbNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(tbHash(i), tbHash(i + vec2(1, 0)), f.x), mix(tbHash(i + vec2(0, 1)), tbHash(i + vec2(1, 1)), f.x), f.y);
}
float tbFbm(vec2 p) { float a = .5, s = 0.; for (int i = 0; i < 4; i++) { s += a * tbNoise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= .5; } return s; }
#endif`;

// effetti finali in coda a ogni materiale: disegno tecnico, nebbia con il sole dentro, fronte dell'onda
export const GLSL_FX = /* glsl */`
#ifndef TB_FX
#define TB_FX
float tbLine(vec2 p, float w) { vec2 d = fwidth(p); vec2 g = abs(fract(p - .5) - .5) / max(d, 1e-5); return (1. - smoothstep(w, w + 1., min(g.x, g.y))) * (1. - smoothstep(.25, .7, max(d.x, d.y))); }
vec3 tbBlueprint(vec3 c, vec3 w) {
  vec3 n = abs(normalize(cross(dFdx(w), dFdy(w)) + 1e-7));
  vec2 q = n.y > n.x && n.y > n.z ? w.xz : n.x > n.z ? w.zy : w.xy;
  float g = tbLine(q * .5, .2) * .32 + tbLine(q * .05, .7) * .9;
  float l = dot(c, vec3(.3, .55, .15));
  float hot = smoothstep(.55, 1.2, max(c.r, max(c.g, c.b)));
  return mix(vec3(.004, .014, .06) + vec3(.03, .10, .34) * min(l, 1.2) + vec3(.10, .34, .95) * g, c * .9, hot * .8);
}
vec3 tbFx(vec3 c, vec3 w) {
  float m = tbMask(w);
  float bp = mix(uG[6].z, uG[5].z, m);
  if (bp > .01) c = mix(c, tbBlueprint(c, w), bp);
  vec3 v = w - gCam; float d = length(v); vec3 vd = v / max(d, 1e-3);
  vec4 fg = mix(uG[8], uG[7], m);
  // nebbia più densa in basso; verso il sole prende il suo colore
  float f = 1. - exp(-pow(d * fg.w, 1.35) * mix(1., .55, clamp(vd.y * 4., 0., 1.)));
  float s = pow(max(dot(vd, gSun), 0.), 7.) * mix(uG[10].w, uG[9].w, m);
  c = mix(c, fg.rgb * (1. + gFlash * 1.6) + uG[10].rgb * s * .62, f);
  // fronte dell'onda: reticolo acceso che corre sul mondo, rosso o blu come il bottone premuto
  if (uG[4].w > .001) {
    float e = distance(w.xz, uG[4].xy) - uG[4].z;
    float band = smoothstep(-26., -1., e) * (1. - smoothstep(-1., 1.5, e));
    float grid = max(tbLine(w.xz * .5, .5), tbLine(vec2(w.y * .5 + .25, (w.x + w.z) * .35), .5));
    vec3 hue = uG[17].rgb;
    c += (hue * (grid * 3.2 + .25) * band * band + (hue + .35) * 5. * exp(-abs(e + 1.) * 1.1)) * uG[4].w;
  }
  return c;
}
#endif`;

const C = THREE.ShaderChunk;
C.common += '\n' + GLSL;
C.fog_pars_vertex = '#ifdef USE_FOG\n varying vec3 vTbW;\n#endif';
C.fog_vertex = '#ifdef USE_FOG\n vTbW = uG[0].xyz + mat3(uG[1].xyz, uG[2].xyz, uG[3].xyz) * mvPosition.xyz;\n#endif';
C.fog_pars_fragment = '#ifdef USE_FOG\n varying vec3 vTbW;\n uniform vec3 fogColor; uniform float fogDensity;\n' + GLSL_FX + '\n#endif';
C.fog_fragment = '#ifdef USE_FOG\n gl_FragColor.rgb = tbFx(gl_FragColor.rgb, vTbW);\n#endif';
// i quattro fari di torre più vicini illuminano auto e oggetti (diffuso, speculare e riflesso sul trasparente)
C.lights_fragment_end = /* glsl */`
#if defined( USE_FOG ) && defined( STANDARD ) && defined( RE_Direct ) && ! defined( TB_NO_LAMPS )
{
  float tbK = mix(uG[6].w, uG[5].w, tbMask(vTbW));
  for (int i = 0; i < 4; i++) {
    vec4 lp = uG[11 + i];
    if (lp.w * tbK < .003) continue;
    vec3 dl = lp.xyz - vTbW; float d2 = dot(dl, dl);
    IncidentLight tl; tl.visible = true;
    tl.direction = normalize((viewMatrix * vec4(dl, 0.)).xyz);
    tl.color = vec3(1., .9, .74) * lp.w * tbK * 3.4 / (1. + d2 * d2 / 3.4e6);
    RE_Direct(tl, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight);
  }
}
#endif
` + C.lights_fragment_end;
for (const k in THREE.ShaderLib) { const u = THREE.ShaderLib[k].uniforms; if (u) u.uG = { value: G }; }

const e = new THREE.Vector3(), f = new THREE.Vector3(), g = new THREE.Vector3();
/** Prima di ogni render: posizione e assi della telecamera che sta per disegnare. */
export function useCamera(cam) {
  cam.updateMatrixWorld();
  const m = cam.matrixWorld.elements;
  set4(0, m[12], m[13], m[14]);
  cam.matrixWorld.extractBasis(e, f, g);
  set4(1, e.x, e.y, e.z); set4(2, f.x, f.y, f.z); set4(3, g.x, g.y, g.z);
}

let lamps = [];
export function setLamps(list) { lamps = list.filter((l) => l.k); }
const near = [];
/** I quattro fari più vicini al punto seguito dalla telecamera; la forza sfuma, così il cambio non si nota. */
export function nearLamps(x, z) {
  near.length = 0;
  for (const l of lamps) near.push([Math.hypot(l.x - x, l.z - z), l]);
  near.sort((a, b) => a[0] - b[0]);
  const lim = near[4] ? near[4][0] : 400;
  for (let i = 0; i < 4; i++) {
    if (!near[i]) { set4(11 + i, 0, 0, 0, 0); continue; }
    const [d, l] = near[i];
    set4(11 + i, l.x, 30.5, l.z, l.k * Math.min(1, Math.max(0, (lim - d) / 30)) * (1 - THREE.MathUtils.smoothstep(d, 220, 320)));
  }
}
