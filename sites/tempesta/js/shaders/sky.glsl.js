// TEMPESTA — passata del cielo (risoluzione ridotta): nuvole volumetriche in raymarching e aurora.
//
// Uscita: rgb = luce diffusa dalle nubi lungo il raggio (già attenuata, "premoltiplicata") più l'aurora vista
// attraverso le nubi; a = trasmittanza. La composizione fa: colore = rgb + a × (atmosfera oppure superficie).
// Così lo stesso target serve sia per il cielo sia per le nubi viste dall'alto, sopra il mare.
//
// Raymarching:
//  - il raggio viene tagliato sullo strato [base, cima] e, se guarda in basso, sulla superficie;
//  - i passi sono distribuiti in modo quadratico (fitti vicino, radi lontano) con uno sfasamento per pixel
//    preso da una piastrella 3×3: il filtro 3×3 che segue lo scioglie esattamente (vedi jitter3);
//  - per ogni campione denso si marcia verso il sole con pochi campioni a passo crescente (ombra propria);
//  - legge di Beer più un termine di scattering multiplo approssimato (la luce non muore mai del tutto) e
//    il termine "powder" che scurisce i bordi rivolti alla luce;
//  - integrazione che conserva l'energia (Hillaire): S × (1 − e^(−σ·dt)) pesato dalla trasmittanza;
//  - i lampi sono due luci puntiformi dentro la nube: ogni campione ne riceve la luce con caduta quadratica.
import { glsl } from '../../_shared/engine/vol3/index.js';
import { atmosphere, clouds } from './atmosphere.glsl.js';

export const skyFrag = ({ steps = 36, light = 4, aurora = 18, sub = 4, fine = 32 } = {}) => /* glsl */ `
#define STEPS ${steps}
#define SUB ${sub}
#define FINE ${fine}
#define LIGHT ${light}
#define AURORA ${aurora}
varying vec2 vUv;
uniform float uFar;
uniform float uSteps;      // passi effettivi (≤ STEPS): la qualità adattiva può ridurli senza ricompilare
uniform vec3 uAmbTop;
uniform vec3 uAmbBot;
uniform vec3 uTint;        // albedo del mezzo: bianco per le nubi, ocra per la polvere
uniform vec4 uFlashA;      // xyz = posizione del lampo, w = intensità
uniform vec4 uFlashB;
uniform vec3 uFlashCol;
uniform float uAurora;
uniform float uAurT;
uniform vec4 uRain;        // x = pioggia 0..1, yz = inclinazione delle colonne (m in pianta per m di caduta), w = tempo
${glsl.color}
${glsl.cameraRay}
${atmosphere}
${clouds}

vec4 marchClouds(vec3 ro, vec3 rd, float tMax, float jit){
  float ry = abs(rd.y) < 1e-4 ? (rd.y < 0. ? -1e-4 : 1e-4) : rd.y;
  float tA = (uSlab.x - ro.y) / ry, tB = (uSlab.y - ro.y) / ry;
  float t0 = max(min(tA, tB), 0.), t1 = min(max(tA, tB), tMax);
  if (t1 <= t0) return vec4(0., 0., 0., 1.);
  float span = t1 - t0;
  float thick = uSlab.y - uSlab.x;
  float cosT = dot(rd, uSunDir);
  float phase = .44 + .7 * pow(.5 + .5 * cosT, 5.) + 1.3 * pow(max(cosT, 0.), 56.);
  vec3 L = uSunDir;
  float hy = L.y / thick;
  vec3 col = vec3(0.);
  float T = 1.;
  float n = min(uSteps, float(STEPS));
  for (int i = 0; i < STEPS; i++){
    if (float(i) >= n) break;
    float u = (float(i) + jit) / n;
    float t = t0 + span * u * (.1 + .9 * u);
    float dt = span * (.1 + 1.8 * u) / n;
    vec3 p = ro + rd * t;
    vec3 w = weather(p.xz);
    float h = (p.y - uSlab.x) / thick;
    float prof = cloudProfile(h, w.y, w.x);
    if (prof * w.x < .004) continue;
    mat2 R = mat2(1., 0., 0., 1.);
    vec3 q = p;
    if (w.z != 0.){ R = rot2(w.z); q.xz = uVortex.xy + R * (p.xz - uVortex.xy); }
    q += uWindOff;
    float low = texture(uNoise, q * vec3(4.1e-5, 8e-5, 4.1e-5) + vec3(.13, .5, .71)).a;
    float cov = clamp(w.x + (low - .5) * .6 * (1. - .6 * w.x), 0., 1.);
    float d = cloudBase(q, prof, cov);
    if (d <= 0.) continue;
    float det = texture(uNoise, q * 1.07e-3 + vec3(0., uShape.w * 4., 0.)).g;
    float er = (1. - det) * uShape.z * (1. - .55 * d);
    d = clamp((d - er) / (1. - er), 0., 1.);
    if (d <= .002) continue;
    vec2 lr = R * L.xz;
    vec3 Lq = vec3(lr.x, L.y, lr.y);
    float od = 0.;
    float s = 90., seg = 130.;
    for (int k = 0; k < LIGHT; k++){
      float pf = cloudProfile(h + hy * s, w.y, w.x);
      if (pf > .004) od += cloudBase(q + Lq * s, pf, cov) * seg;
      s *= 2.3; seg *= 2.1;
    }
    float dens = cloudDense(w.y);
    float tau = od * uSlab.w * dens;
    float beer = exp(-tau) + .3 * exp(-tau * .16);
    float powder = 1. - exp(-d * 5. - tau * 1.5);
    vec3 sun = uSunCol * beer * phase * mix(1., powder, .55 * (1. - max(cosT, 0.)));
    vec3 amb = mix(uAmbBot, uAmbTop, clamp(h * 1.15, 0., 1.)) * (.55 + .45 * exp(-d * 2.5));
    vec3 fa = p - uFlashA.xyz, fb = p - uFlashB.xyz;
    vec3 flash = uFlashCol * (uFlashA.w / (1. + dot(fa, fa) * 9e-6) + uFlashB.w / (1. + dot(fb, fb) * 9e-6));
    vec3 S = (sun + amb + flash) * uTint;
    S = fogMix(S, rd, 1. - exp(-t * uFogK));
    float Ts = exp(-d * uSlab.w * dens * dt);
    col += T * S * (1. - Ts);
    T *= Ts;
    if (T < .015){ T = 0.; break; }
  }
  return vec4(col, T);
}

// Colonne di pioggia sotto la base delle nubi: quattro tende a distanza crescente dalla camera. Il disegno è
// letto nel mondo (masse larghe × strisce fini, inclinate dal vento), quindi resta fermo mentre la camera avanza.
// Restituisce rgb = luce delle colonne (premoltiplicata), a = trasmittanza.
vec4 rainShafts(vec3 ro, vec3 rd, float tMax){
  vec3 col = vec3(0.);
  float T = 1.;
  float hd = max(length(rd.xz), .08);
  vec3 dark = uAmbBot * .9 + uAir * .35;
  for (int k = 0; k < 4; k++){
    float fk = float(k);
    float t = (700. + 1500. * fk * (1. + .7 * fk)) / hd;
    if (t > tMax) break;
    vec3 p = ro + rd * t;
    float h = p.y / uSlab.x;
    if (h > 1.1) continue;
    vec2 q = p.xz - uRain.yz * (uSlab.x - p.y);
    float cov = weather(q).x;
    float n = texture(uNoise, vec3(q * 1.7e-4 + vec2(0., uRain.w), .31)).a;
    float f = texture(uNoise, vec3(q * 2.1e-3, .64)).b;
    float d = smoothstep(.45, .8, n + (cov - .7) * .8) * (.5 + .5 * f);
    d *= (1. - smoothstep(.85, 1.1, h)) * (.45 + .55 * clamp(h, 0., 1.));
    float a = d * uRain.x * .62;
    col += T * a * fogMix(dark, rd, 1. - exp(-t * uFogK));
    T *= 1. - a;
  }
  return vec4(col, T);
}

// Nastro periodico (periodo 1, centro in d = 0, d = distanza dal centro in periodi, 0..0,5) di larghezza s0,
// già mediato su una finestra larga W: gaussiana allargata che conserva l'energia; quando la finestra copre
// il periodo intero diventa la media. È il filtro analitico che toglie il tratteggio dalle tende lontane.
float ribbon(float d, float s0, float W){
  float s2 = min(s0 * s0 + W * W * (1. / 12.), .25);
  float k = .5 / s2;
  return s0 * inversesqrt(s2) * (exp(-d * d * k) + exp(-(1. - d) * (1. - d) * k) + exp(-(1. + d) * (1. + d) * k));
}

// Aurora: il raggio attraversa una pila di quote; a ogni quota si legge lo stesso disegno in pianta (nastri
// sottili e sinuosi). Poiché il disegno è lo stesso a tutte le quote, i nastri diventano tende verticali; un
// rumore più fine, stirato, disegna i raggi. Verde in basso, viola in cima.
// Verso l'orizzonte una quota e un pixel coprono più di un nastro: lì il nastro si legge già mediato sul tratto
// di disegno che il campione rappresenta (passo di quota lungo il raggio + impronta del pixel), invece di essere
// campionato a caso. Le tende lontane si fondono in un chiarore continuo, come accade davvero.
vec3 aurora(vec3 ro, vec3 rd, float jit){
  vec3 acc = vec3(0.);
  float ry = max(rd.y, .03);
  float px = length(fwidth(rd));                       // angolo di un pixel del target (rd non porta sfasamento)
  vec2 along = rd.xz / ry;                             // spostamento in pianta per metro di quota
  vec2 dA = normalize(rd.xz + 1e-6), dP = vec2(-dA.y, dA.x);
  float dAlt = 15000. / float(AURORA);
  for (int i = 0; i < AURORA; i++){
    float f = (float(i) + jit) / float(AURORA);
    float alt = 7000. + 15000. * f;
    float t = (alt - ro.y) / ry;
    vec2 xz = (ro.xz + rd.xz * t) * 1.1e-4;
    // nastri sinuosi (analitici: nessuna sfaccettatura), che si ripetono in profondità e ondeggiano piano
    float a1 = xz.x * .55 + uAurT * .021, a2 = xz.x * 1.43 - uAurT * .033 + 1.7, a3 = xz.x * 3.7 + uAurT * .05;
    float w = xz.y * .42 + .5 * sin(a1) + .26 * sin(a2) + .11 * sin(a3);
    vec2 gw = vec2(.275 * cos(a1) + .3718 * cos(a2) + .407 * cos(a3), .42);   // gradiente del disegno
    // tratto di disegno coperto dal campione: passo di quota + pixel (di lato, e in profondità stirato da 1/ry)
    float foot = t * px * 1.1e-4;
    float W = abs(dot(gw, along)) * dAlt * 1.1e-4 + foot * (abs(dot(gw, dP)) + abs(dot(gw, dA)) / ry);
    float d = abs(fract(w) - .5);
    float band = ribbon(d, .0521, W) + .1 * ribbon(d, .158, W);
    // raggi: rumore fine stirato lungo il nastro; si spengono dove il campione copre più di un raggio
    float rays = texture(uNoise, vec3(xz.x * .34 + uAurT * .004, w * .21, .61)).b;
    float Wx = abs(along.x) * dAlt * 1.1e-4 + foot * (abs(dP.x) + abs(dA.x) / ry);
    band *= mix(.75, .3 + 1.45 * rays * rays, (1. - smoothstep(.05, .22, Wx)) / (1. + t * 3e-5));
    float prof = smoothstep(0., .1, f) * exp(-f * 2.6);
    vec3 c = mix(vec3(.08, 1., .42), vec3(.5, .16, 1.), smoothstep(.12, .8, f));
    acc += c * band * prof;
  }
  return acc * (6.5 / float(AURORA)) * smoothstep(.03, .22, rd.y);
}

// Sfasamento del raymarching: una piastrella 3×3 con i nove valori (k + ½)/9. Qualunque finestra 3×3 del target
// li contiene tutti una volta sola, quindi il filtro 3×3 che segue (skyFilterFrag) restituisce esattamente la
// media di nove raggi sfasati: dove la nube è continua non resta alcun retino (con un rumore "quasi uniforme"
// come l'interleaved gradient noise restava un tratteggio diagonale, visibile a scala piena).
const float JIT3[9] = float[9](0., 5., 7., 3., 8., 1., 6., 2., 4.);
float jitter3(vec2 fc){
  ivec2 c = ivec2(fc) % 3;
  return (JIT3[c.x + c.y * 3] + .5) / 9.;
}

void main(){
  vec3 ro = rayOrigin(), rd = rayDir(vUv);
  float jit = jitter3(gl_FragCoord.xy);
  float tMax = uFar;
  if (rd.y < -1e-4) tMax = min(tMax, ro.y / -rd.y);
  vec4 res = marchClouds(ro, rd, tMax, jit);
  if (uAurora > .01 && rd.y > .03 && res.a > .01) res.rgb += res.a * aurora(ro, rd, jit) * uAurora;
  if (uRain.x > .01 && ro.y < uSlab.x){
    vec4 sh = rainShafts(ro, rd, tMax);
    float under = 1. - smoothstep(.7, 1., ro.y / uSlab.x);
    sh = mix(vec4(0., 0., 0., 1.), sh, under);
    res = vec4(sh.rgb + sh.a * res.rgb, sh.a * res.a);
  }
  gl_FragColor = res;
}
`;
