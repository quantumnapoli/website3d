// TEMPESTA — passata della superficie: un campo d'altezza in raymarching che è mare e, con uSea.w → 1, duna.
//
// È la stessa funzione H(x, z) che cambia forma: H = (1 − s)·onde + s·dune. Le onde vivono nel tempo, le dune no:
// quando il parametro "superficie" sale, il mare si ferma, le creste si allargano e il materiale passa da
// specchio d'acqua (Fresnel, riflesso del cielo, schiuma) a sabbia (diffusa, increspature, creste in luce).
//
// Onde: somma di treni direzionali con profilo exp(sin(x) − 1) (creste strette, cavi larghi) e trascinamento
// del dominio lungo la derivata, che affila le creste e fa interagire i treni tra loro. È una famiglia di
// tecniche nota (afl_ext, "Very fast procedural ocean", licenza MIT); qui le direzioni sono a ventaglio attorno
// al vento, la velocità di fase segue la dispersione in acqua profonda (ω = √(g·k)) e il numero di ottave
// scende con la distanza (le onde più corte del pixel non si calcolano).
//
// Riflesso: funzione analitica dell'atmosfera nella direzione riflessa più una lettura del target delle nubi
// nel punto dello schermo dove cade quella direzione (riflesso speculare delle nuvole e dei lampi).
import { glsl } from '../../_shared/engine/vol3/index.js';
import { atmosphere, clouds } from './atmosphere.glsl.js';

/** steps = passi del primo raggio; octaves = treni d'onda; sub = raggi per texel; subSteps = passi di ogni raggio in più. */
export const surfaceFrag = ({ steps = 26, octaves = 11, sub = 3, subSteps = 10 } = {}) => /* glsl */ `
#define MSTEPS ${steps}
#define OCT ${octaves}
#define SUB ${sub}
#define SSTEPS ${subSteps}
varying vec2 vUv;
uniform sampler2D tSky;
uniform mat4 uViewProj;
uniform vec4 uSea;        // x = altezza delle onde (m), y = trascinamento (creste affilate), z = tempo delle onde, w = superficie 0 acqua → 1 sabbia
uniform vec4 uWind;       // xy = direzione del vento in pianta (x, z), z = intensità 0..1, w = pioggia 0..1
uniform vec3 uAmbTop;
uniform vec3 uAmbBot;
uniform vec3 uSeaCol;     // colore del corpo d'acqua (già illuminato)
uniform vec3 uSssCol;     // luce che attraversa le creste
uniform vec3 uSandCol;
uniform vec3 uFlashCol;
uniform float uFlashAmb;
uniform float uFarS;
uniform float uPix;       // angolo di un pixel (rad)
uniform float uFoam;
${glsl.hash}
${glsl.cameraRay}
${atmosphere}
${clouds}

// ventaglio di direzioni attorno al vento (coseno e seno di angoli fissi, niente trigonometria nel ciclo)
const vec2 FAN[12] = vec2[12](
  vec2(1., 0.), vec2(.921, .389), vec2(.955, -.296), vec2(.764, .645), vec2(.825, -.565), vec2(.980, .199),
  vec2(.540, .841), vec2(.697, -.717), vec2(.878, .479), vec2(.362, -.932), vec2(.992, -.125), vec2(.622, .783));

// altezza del mare in metri; n = numero di ottave. nrm restituisce l'altezza normalizzata 0..1 (per la schiuma)
float seaH(vec2 p, int n, out float nrm){
  float k = .07;                 // numero d'onda di partenza: onda lunga da ~90 m
  float a = 1., sum = 0., wsum = 0.;
  float drag = uSea.y * 5.5;
  for (int i = 0; i < OCT; i++){
    if (i >= n) break;
    vec2 f = FAN[i];
    vec2 d = vec2(uWind.x * f.x - uWind.y * f.y, uWind.y * f.x + uWind.x * f.y);
    float x = dot(d, p) * k - uSea.z * sqrt(9.81 * k) + float(i) * 1.7;
    float w = exp(sin(x) - 1.);
    float dx = w * cos(x);
    sum += w * a; wsum += a;
    p -= d * dx * a * drag;
    a *= .78; k *= 1.42;
  }
  nrm = sum / wsum;
  return (nrm - .42) * 2.4 * uSea.x;
}

// profilo di una duna trasversale: salita dolce sopravento, discesa ripida sottovento
float duneProfile(float s){
  return s < .72 ? .5 - .5 * cos(3.14159 * s / .72) : .5 - .5 * cos(3.14159 * (1. - s) / .28);
}
float duneH(vec2 p, out float crest){
  vec2 q = vec2(dot(p, uWind.xy), dot(p, vec2(-uWind.y, uWind.x)));
  float n1 = texture(uNoise, vec3(q * 9e-4, .21)).a;
  float n2 = texture(uNoise, vec3(q * 3.7e-3 + .37, .57)).a;
  float big = duneProfile(fract(q.x / 230. + (n1 - .5) * 2.4 + q.y * 6e-4));
  float small = duneProfile(fract(q.x / 52. + (n2 - .5) * 2.2));
  crest = big;
  return big * big * (3. + 13. * n1) + small * 2.2 * n2;
}

float H(vec2 p, int n, out float nrm){
  float h = 0.; nrm = 0.;
  float s = uSea.w;
  if (s < .999) h += (1. - s) * seaH(p, n, nrm);
  if (s > .001){ float c; h += s * duneH(p, c); nrm = mix(nrm, c, s); }
  return h;
}

// Colore della superficie nel punto che il raggio tocca a distanza t (foschia compresa).
vec3 shade(vec3 ro, vec3 rd, float t){
  float s = uSea.w;
  vec3 p = ro + rd * t;

  // normale per differenze finite; il passo cresce con la distanza (un pixel copre sempre più mare)
  float foot = t * uPix / max(-rd.y, .04);
  // ottave utili: l'ultima deve avere una lunghezza d'onda di almeno quattro pixel
  int n = int(clamp(1. + 1.98 * log2(22.4 / max(foot, .01)), 2., float(OCT)));
  float e = max(.06, foot * .6);
  float n0, n1;
  float h0 = H(p.xz, n, n0);
  float hx = H(p.xz + vec2(e, 0.), n, n1), hz = H(p.xz + vec2(0., e), n, n1);
  vec3 N = normalize(vec3(h0 - hx, e, h0 - hz));
  // in lontananza le normali si appiattiscono verso la media (niente sfarfallio all'orizzonte)
  N = normalize(mix(N, vec3(0., 1., 0.), max(smoothstep(uFarS * .05, uFarS * .7, t) * .85, smoothstep(2.5, 16., foot))));
  // increspature del vento, più corte del campo d'altezza: due letture del rumore fine che scorrono col vento
  if (s < .999){
    vec2 rq = p.xz * .19 + uWind.xy * uSea.z * .11;
    vec2 tilt = vec2(texture(uNoise, vec3(rq, .21)).b, texture(uNoise, vec3(rq.yx + 17.3, .68)).b) - .5;
    float micro = (.035 + .1 * uWind.z) * (1. - smoothstep(.08, .6, foot)) * (1. - s);
    N = normalize(N + vec3(tilt.x, 0., tilt.y) * micro);
  }

  // visto dall'alto (un pixel copre molte onde) restano il colore medio e le ombre delle nubi
  n0 = mix(n0, .42, smoothstep(2.5, 16., foot));
  float shadow = cloudShadow(p);
  float ndl = max(dot(N, uSunDir), 0.);
  vec3 col;

  // ---------- acqua ----------
  if (s < .999){
    float fres = .02 + .98 * pow(1. - max(dot(N, -rd), 0.), 5.);
    vec3 rr = reflect(rd, N);
    rr.y = abs(rr.y) + .02;
    rr = normalize(rr);
    vec3 refl = atmosphere(rr);
    // nubi riflesse: dove cade la direzione riflessa nello schermo
    vec4 cp = uViewProj * vec4(rr, 0.);
    vec2 suv = cp.xy / max(cp.w, 1e-4) * .5 + .5;
    float inside = step(0., cp.w) * smoothstep(0., .08, suv.x) * (1. - smoothstep(.92, 1., suv.x)) * smoothstep(0., .05, suv.y) * (1. - smoothstep(.9, 1., suv.y));
    // quattro letture attorno al punto: il mare non è uno specchio, il riflesso delle nubi è sfocato e stirato
    suv = clamp(suv, 0., 1.);
    vec4 sk = (texture2D(tSky, suv + vec2(.035, .02)) + texture2D(tSky, suv - vec2(.035, .02)) + texture2D(tSky, suv + vec2(-.012, .075)) + texture2D(tSky, suv - vec2(-.012, .075))) * .25;
    // fuori schermo: stima dalla copertura (cielo coperto → riflesso grigio)
    vec4 est = vec4(mix(uAmbBot, uAmbTop, .5) * uSlab.z * .8, 1. - uSlab.z * .8);
    sk = mix(est, sk, inside * .75);
    refl = refl * sk.a + sk.rgb;
    // sole: lobo speculare, più largo col mare mosso
    float gl = max(dot(rr, uSunDir), 0.);
    float wide = smoothstep(.6, 6., foot);   // lontano il pixel media molte faccette: resta solo il lobo largo
    vec3 spec = uSunCol * shadow * (pow(gl, 900.) * 9. * (1. - wide) + pow(gl, 90.) * .28);
    // corpo d'acqua e luce che passa nelle creste controsole
    vec3 body = uSeaCol * (.55 + .45 * shadow);
    float toSun = max(dot(normalize(vec3(rd.x, 0., rd.z)), normalize(vec3(uSunDir.x, 0., uSunDir.z) + 1e-5)), 0.);
    body += uSssCol * smoothstep(.45, 1., n0) * (.25 + .75 * toSun * toSun) * shadow;
    col = mix(body, refl, fres) + spec * fres * 3.;
    // schiuma: sulle creste oltre una soglia che scende col vento, rotta da un rumore stirato lungo il vento
    vec2 fq = vec2(dot(p.xz, uWind.xy), dot(p.xz, vec2(-uWind.y, uWind.x)));
    float fn = texture(uNoise, vec3(fq * vec2(.006, .021), .43 + uSea.z * .01)).b;
    float fn2 = texture(uNoise, vec3(fq * vec2(.05, .13), .77)).g;
    float fn3 = texture(uNoise, vec3(p.xz * .0021, .12 + uSea.z * .004)).a;   // a chiazze: non tutte le creste frangono
    float foam = smoothstep(1.04 - uFoam * .5, 1.12 - uFoam * .3, n0 + (fn - .5) * .3 + (fn3 - .5) * .32) * (.4 + .6 * fn2);
    foam += uFoam * uFoam * smoothstep(.6, .92, fn) * smoothstep(.35, .7, fn3) * .4 * fn2;   // strisce di schiuma nel vento forte
    // in lontananza le creste sono più strette di un pixel: resta la frazione media di schiuma, senza righe
    float far = smoothstep(.6, 5., foot);
    foam = mix(foam, uFoam * uFoam * .16 * (.6 + .8 * fn3), far);
    vec3 foamCol = (uAmbTop * 1.25 + uSunCol * .11 * shadow * (.4 + .6 * ndl));
    col = mix(col, foamCol, clamp(foam, 0., 1.));
    // pioggia: la superficie perde lucentezza e si copre di una grana chiara
    col = mix(col, (col + uAmbTop * .5) * .78, uWind.w * .5);
  }

  // ---------- sabbia ----------
  if (s > .001){
    vec2 q = vec2(dot(p.xz, uWind.xy), dot(p.xz, vec2(-uWind.y, uWind.x)));
    // increspature fini perpendicolari al vento, solo da vicino
    float near = 1. - smoothstep(30., 220., t);
    float wob = texture(uNoise, vec3(q * .011, .3)).a;
    float rip = sin(q.x * 7.5 + wob * 26. + sin(q.y * .45) * 1.2);
    vec3 Ns = normalize(N + vec3(uWind.x, 0., uWind.y) * rip * .13 * near);
    float nl = max(dot(Ns, uSunDir), 0.);
    float grain = texture(uNoise, vec3(q * .19, .7)).b;
    vec3 alb = uSandCol * (.82 + .3 * grain * near + .1 * wob);
    // la sabbia rimanda la luce anche verso il sole (retroriflessione): le creste controluce si accendono
    float back = pow(1. - max(dot(Ns, -rd), 0.), 3.);
    // ombra propria delle dune: pochi campioni verso il sole, a passo crescente (ombre lunghe col sole basso)
    float own = 1.;
    if (uSunDir.y > .01){
      float sd = 5., cz;
      for (int k = 0; k < 5; k++){
        vec3 sp = p + uSunDir * sd;
        own = min(own, clamp((sp.y + .4 - s * duneH(sp.xz, cz)) / (sd * .09) + .5, 0., 1.));
        sd *= 2.2;
      }
    }
    own = mix(1., own, s);
    vec3 sand = alb * (uSunCol * shadow * own * (nl * .72 + back * .07) + mix(uAmbBot, uAmbTop, Ns.y * .5 + .5) * .52);
    // velo di sabbia che corre a filo delle creste
    float salt = texture(uNoise, vec3(q * vec2(.004, .03) + vec2(-uSea.z * .09, 0.), .15)).b;
    sand += uSandCol * (uSunCol * .05 + uAmbTop * .4) * smoothstep(.55, .95, salt) * uWind.z * smoothstep(.2, .9, n0);
    // il passaggio da acqua a sabbia parte dalle creste
    float k = smoothstep(0., 1., s * 1.7 - (1. - n0) * .7);
    col = s > .999 ? sand : mix(col, sand, k);
  }

  col += uFlashCol * uFlashAmb * (.02 + .05 * N.y);

  // foschia: verso il colore dell'aria all'orizzonte, lo stesso che la composizione usa per il cielo
  float fog = 1. - exp(-t * uFogK);
  fog = max(fog, smoothstep(uFarS * .45, uFarS, t));
  return fogMix(col, rd, fog);
}

// Ogni texel lancia SUB raggi, uno sopra l'altro a distanza di 1/SUB di texel. Il primo marcia dall'inizio; ogni
// raggio successivo passa più in alto del precedente, quindi non può toccare la superficie prima di lui: riparte
// da dove quello si è fermato e di solito arriva in un passo. Se invece scavalca una cresta e atterra molto più
// lontano (un profilo d'onda o di duna attraversa il texel) si calcola anche il suo colore, altrimenti vale
// quello del raggio prima. Senza, a bassa risoluzione i profili delle creste uscivano a gradini e le strisce di
// luce più sottili di un texel, tra una cresta e l'altra, a perline.
void main(){
  vec3 ro = rayOrigin(), rd = rayDir(vUv);
  if (rd.y > -4e-4){ gl_FragColor = vec4(0.); return; }
  float s = uSea.w;
  float hMax = mix(uSea.x * 1.45, 19., s), hMean = mix(0., 4., s);
  float slope = mix(.5, .62, s);
  float dv = dFdy(vUv.y) / float(SUB);      // distanza tra due raggi, in uv
  float da = uPix / float(SUB);             // la stessa distanza, in radianti
  float t = max((ro.y - hMax) / -rd.y, 0.);
  vec3 acc = vec3(0.), last = vec3(0.);
  for (int k = 0; k < SUB; k++){
    vec3 rk = rd;
    if (k > 0){
      // lontano, dove le creste sono alte meno di quattro texel, un raggio basta (e la foschia fa il resto)
      if (t * uPix > hMax * .25){ acc += last; continue; }
      rk = rayDir(vUv + vec2(0., dv * float(k)));
      if (rk.y > -4e-4){ acc += last; continue; }       // sopra l'orizzonte: vale il raggio prima
    }
    float t0 = t, nrm = 0.;
    bool hit = false;
    int steps = k == 0 ? MSTEPS : SSTEPS;
    for (int i = 0; i < MSTEPS; i++){
      if (i >= steps || t > uFarS) break;
      vec3 p = ro + rk * t;
      float dy = p.y - H(p.xz, 5, nrm);
      if (dy < .0015 * t + .01){ hit = true; break; }
      t += dy / (-rk.y + slope);
    }
    if (!hit) t = max(t, (ro.y - hMean) / -rk.y);
    // su un mare piatto il raggio più alto atterra più lontano di circa t·da/(−rd.y): oltre quattro volte tanto
    // vuol dire che ha scavalcato qualcosa
    if (k == 0 || t - t0 > 4. * t0 * da / max(-rk.y, .02)) last = shade(ro, rk, t);
    acc += last;
  }
  gl_FragColor = vec4(acc / float(SUB), 1.);
}
`;
