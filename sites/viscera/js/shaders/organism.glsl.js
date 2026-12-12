// VISCERA — l'organismo: metaball in raymarching.
//
// Tecnica. Ogni cellula è una sfera (xyz, raggio) calcolata sulla CPU dall'albero delle divisioni
// (js/colony.js). Lo shader ne fa l'unione morbida (smin polinomiale cubico): quando una figlia si
// allontana dalla madre il ponte che le unisce si assottiglia e si stacca, cioè una mitosi.
// Lo sphere tracing parte dalla sfera di contenimento (i pixel fuori escono subito) e ha un numero di
// passi fissato dal livello di qualità.
//
// Bordo. La passata vive a risoluzione ridotta, ma la sagoma no: lungo il raggio si tiene il punto di
// massimo avvicinamento alla superficie e la sua distanza, divisa per il gradiente dell'SDF e misurata in
// pixel della passata. Quel numero (0 dentro, 1, 2, 3… fuori) va nel canale alfa: è un campo di distanza,
// quindi si interpola bene in bilineare, e la composizione a piena risoluzione ne ricava la copertura con
// una soglia larga un pixel di schermo. I raggi che sfiorano la sagoma (fino a qualche pixel) vengono
// ombreggiati nel punto di massimo avvicinamento: il colore del lembo si estende oltre il bordo e la
// soglia non pesca mai nel vuoto. Colpito e sfiorato seguono lo stesso percorso: nessun salto tra i due.
//
// Materiale. Una membrana traslucida attorno a un mezzo che assorbe:
//  · membrana: Fresnel (linea sottile sul lembo), film sottile iridescente la cui fase dipende
//    dall'angolo e da uno spessore che scorre lento sulla superficie, riflesso bagnato;
//  · spessore: la lunghezza del raggio dentro il corpo si ricava dalle corde analitiche delle cellule
//    (più un campione dell'SDF per i ponti). Con quella il corpo passa da chiaro e trasparente nei lembi
//    sottili a profondo dove è spesso;
//  · interno: nuclei, organelli, filamenti, vasi e la membrana di ogni singola cellula non sono geometria
//    ma integrali analitici lungo il raggio. Ognuno è attenuato dall'assorbimento del tratto di corpo che
//    lo separa dalla superficie (più rosso e blu che verde) e sfocato in proporzione: i vicini sono netti
//    e chiari, i lontani tenui, verdi e morbidi. I cuori dei nuclei superano 1 in HDR: sono loro a far
//    scattare il bloom.
//
// Uscite (due bersagli): 0 → rgb colore premoltiplicato per l'alfa interna, a = distanza dal bordo in pixel;
//                        1 → r = distanza lungo il raggio (per la profondità), g = alfa interna (dissoluzione),
//                            b = luce dell'acqua dell'ecosistema (la composizione la tinge).
import { glsl } from '../../_shared/engine/vol3/index.js';
import { HEAD, WATER } from './common.glsl.js';

export const organismFragment = ({ maxCells, steps }) => /* glsl */ `
precision highp float;
#define MAX_CELLS ${maxCells}
#define STEPS ${steps}
layout(location = 1) out highp vec4 oAux;
uniform vec4 uCells[MAX_CELLS];   /* xyz centro, w raggio */
uniform vec4 uLinks[MAX_CELLS];   /* xyz centro della cellula collegata, w forza del legame */
uniform int uCount;
uniform float uK;                 /* morbidezza dell'unione */
uniform float uTube;              /* ponti vascolari tra cellule (topologia ramificata) */
uniform float uTime;
uniform float uGlow;              /* emissione dei nuclei */
uniform float uIri;               /* iridescenza */
uniform float uDetail;            /* organelli per cellula (0..3, frazionario: l'ultimo sfuma) */
uniform float uInside;            /* 1 = camera dentro l'organismo */
uniform float uProx;              /* 1 = camera a contatto con la membrana */
uniform float uDissolve;          /* finale: 0 integro, 1 dissolto */
uniform float uPix;               /* ampiezza angolare di un pixel della passata */
uniform vec4 uTouch;              /* rigonfiamento verso il puntatore: xyz centro, w raggio */
uniform vec4 uRipple;             /* onda del contatto: xyz centro, w ampiezza */
uniform vec4 uBound;              /* sfera di contenimento */
uniform float uWater;             /* presenza dell'acqua dell'ecosistema (0 fuori da quella scala) */
varying vec2 vUv;
${HEAD}
${WATER}
${glsl.color}

const vec3 SIGMA = vec3(.95, .2, .55);   /* assorbimento del citoplasma per unità di lunghezza */
const float BAND = 3.6;                  /* pixel oltre la sagoma in cui il colore del lembo viene esteso */

float smin(float a, float b, float k){ float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * h * k * (1. / 6.); }
float sdCapsule(vec3 p, vec3 a, vec3 b, float r){ vec3 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0., 1.); return length(pa - ba * h) - r; }

/* Cellule e ponti che il raggio del pixel può incontrare: li sceglie main() prima di marciare. Una cellula
   più lontana dal raggio del suo raggio + la morbidezza dell'unione non sposta la superficie lungo quel
   raggio (lo smin polinomiale vale esattamente min oltre la distanza k), quindi saltarla non cambia
   l'immagine. Rende poco nei grappoli compatti (quasi tutte le cellule restano a portata), di più nelle
   forme ramificate, dove cellule e ponti sono distanti tra loro. */
int nSel = 0, nTube = 0;
int sel[MAX_CELLS];
int selTube[MAX_CELLS];

float map(vec3 p){
  float d = 1e3;
  for (int j = 0; j < MAX_CELLS; j++){
    if (j >= nSel) break;
    vec4 c = uCells[sel[j]];
    d = smin(d, length(p - c.xyz) - c.w, uK);
  }
  for (int j = 0; j < MAX_CELLS; j++){
    if (j >= nTube) break;
    vec4 c = uCells[selTube[j]]; vec4 l = uLinks[selTube[j]];
    d = smin(d, sdCapsule(p, c.xyz, l.xyz, .2 * uTube * l.w * min(c.w, 1.)), uK * .6);
  }
  if (uTouch.w > .001) d = smin(d, length(p - uTouch.xyz) - uTouch.w, uK * 1.3);
  /* respiro della membrana: tre onde lente, ampiezza piccola rispetto al passo */
  d += .016 * sin(p.x * 4.1 + uTime * .9) * sin(p.y * 3.7 - uTime * .7) * sin(p.z * 4.3 + uTime * .6);
  /* onda che parte dal punto di contatto */
  float rl = length(p - uRipple.xyz);
  d += uRipple.w * sin(rl * 13. - uTime * 5.) * exp(-rl * 1.5);
  return d;
}

/* gradiente dell'SDF (non normalizzato: la lunghezza dice quanto il campo sottostima la distanza vera) */
vec3 gradient(vec3 p){
  const float h = .012;
  const vec2 e = vec2(1., -1.) * h;
  return (e.xyy * map(p + e.xyy) + e.yyx * map(p + e.yyx) + e.yxy * map(p + e.yxy) + e.xxx * map(p + e.xxx)) / (4. * h * h);
}

/* distanza minima tra il raggio e un segmento; tRay è il punto del raggio più vicino, s la posizione sul segmento */
float raySegment(vec3 ro, vec3 rd, vec3 a, vec3 b, out float tRay, out float s){
  vec3 ab = b - a, ao = ro - a;
  float d1 = dot(ab, ab), d2 = dot(ab, rd), d3 = dot(ab, ao), d4 = dot(rd, ao);
  s = clamp((d3 - d2 * d4) / max(d1 - d2 * d2, 1e-5), 0., 1.);
  tRay = s * d2 - d4;
  return length(a + ab * s - ro - rd * tRay);
}

/* dove sta un organello dentro la sua cellula: funzione pura di cellula, indice e tempo */
vec3 organelle(float i, float j, float t){
  float a = i * 2.4 + j * 2.09 + t * (.11 + .03 * j);
  float z = sin(i * 1.3 + j * 1.9 + t * .07);
  float s = sqrt(max(1. - z * z, 0.));
  return vec3(cos(a) * s, z * .9, sin(a) * s) * (.5 + .09 * j);
}

void main(){
  vec3 v = viewDir(vUv);
  vec3 ro = rayOrigin(), rd = worldDir(v);
  /* luce dell'acqua dell'ecosistema: varia lentamente, la si calcola qui a risoluzione ridotta */
  float wl = uWater > 0. ? waterLight(rd, uTime) * uWater : 0.;
  /* il mezzo si calcola solo quando serve (camera a contatto o dentro): nell'hero non costa nulla */
  float through = max(uProx * .9, uInside);
  vec3 col = vec3(0.);
  float edge = 8., tOut = 400., alpha = 1.;
  if (uInside > .999){ gl_FragColor = vec4(col, edge); oAux = vec4(tOut, 1., wl, 1.); return; }

  vec3 oc = ro - uBound.xyz;
  float b = dot(oc, rd), h = b * b - (dot(oc, oc) - uBound.w * uBound.w);
  if (h > 0. && uDissolve < .999){
    h = sqrt(h);
    /* cellule e ponti a portata del raggio (vedi map) */
    float marg = uK + .12 + abs(uRipple.w);
    for (int i = 0; i < MAX_CELLS; i++){
      if (i >= uCount) break;
      vec4 c = uCells[i];
      vec3 w = c.xyz - ro;
      float tca = dot(w, rd), rr = c.w + marg;
      if (dot(w, w) - tca * tca < rr * rr){ sel[nSel] = i; nSel++; }
      if (uTube > .001 && i > 0){
        float tr, sr; vec4 l = uLinks[i];
        float reach = .2 * uTube * l.w * min(c.w, 1.) + uK * .6 + .12 + abs(uRipple.w);
        if (raySegment(ro, rd, c.xyz, l.xyz, tr, sr) < reach){ selTube[nTube] = i; nTube++; }
      }
    }
    float t = max(-b - h, 0.), tMax = -b + h;
    float best = 1e3, tS = t;                /* massimo avvicinamento alla superficie, in pixel, e dove */
    float gz = 1e3, tG = t;                  /* un lobo sfiorato prima di colpirne uno più lontano */
    float prev = 1e3, prev2 = 1e3, tPrev = t;
    bool hit = false, gone = false;
    for (int i = 0; i < STEPS; i++){
      float d = map(ro + rd * t);
      float px = d / (max(t, 1e-3) * uPix);
      if (px > prev && prev < gz){ gz = prev; tG = tPrev; }      /* minimo locale appena superato */
      prev2 = prev; prev = px; tPrev = t;
      if (px < best){ best = px; tS = t; }
      if (px < .5){ hit = true; break; }
      /* passo minimo di tre quarti di pixel: i raggi radenti non si fermano a contare i millesimi */
      t += max(d * .92, .75 * uPix * t);
      if (t > tMax){ gone = true; break; }
    }
    /* passi finiti mentre il raggio si stava ancora avvicinando a qualcosa: è la superficie dietro un lobo
       sfiorato, non il vuoto */
    if (!hit && !gone && prev < prev2 && prev < 6.){ hit = true; tS = tPrev; best = 0.; }
    vec3 p = ro + rd * tS;
    vec3 g = vec3(0., 0., 1.);
    if (best < BAND * 1.6){
      g = gradient(p);
      edge = max(best, 0.) / clamp(length(g), .3, 1.6);
      if (hit) edge = min(edge, .5);         /* un raggio che colpisce è dentro, comunque sia il gradiente */
      tOut = tS;
    }
    if (edge < BAND){
      vec3 ns = normalize(g);
      /* micro-rilievo cellulare: gradiente di un rumore fine sommato alla normale */
      vec3 qn = p * 7.;
      float n0 = vnoise(qn);
      vec3 gr = vec3(vnoise(qn + vec3(.12, 0., 0.)), vnoise(qn + vec3(0., .12, 0.)), vnoise(qn + vec3(0., 0., .12))) - n0;
      vec3 n = normalize(ns - gr * .5);
      float ndv = clamp(dot(n, -rd), 0., 1.);

      /* ── interno: una sola passata sulle cellule dà lo spessore attraversato e ciò che si vede dentro ── */
      float Lsum = 0., tExit = tS;
      vec3 inside = vec3(0.);
      for (int i = 0; i < MAX_CELLS; i++){
        if (i >= uCount) break;
        vec4 c = uCells[i];
        vec3 w = c.xyz - ro;
        float tca = dot(w, rd);
        float d2 = max(dot(w, w) - tca * tca, 0.);
        float r = c.w, r2 = r * r + 1e-5;
        float hc = sqrt(max(r2 - d2, 0.));                 /* mezza corda del raggio nella cellula */
        Lsum += 2. * hc;
        float pres = smoothstep(.08, .5, r);               /* cellula appena nata: ancora vuota */
        /* nucleo, organelli e filamenti stanno dentro la sfera della cellula: se il raggio non la
           attraversa non c'è nulla da sommare (è la gran parte delle cellule, per ogni pixel) */
        if (hc > 0.){
          tExit = max(tExit, tca + hc);
          float s = max(tca - tS, 0.);                     /* quanto corpo c'è davanti al nucleo */
          vec3 att = exp(-SIGMA * s) * pres;
          float blur = 1. + .45 * s;
          float soft = clamp(s * .45, 0., 1.);             /* 0 nitido (vicino), 1 sfocato (lontano) */
          /* nucleo: una sfera luminosa con il suo involucro e un nucleolo. Vicino ha il lembo netto
             (emissione proporzionale alla corda), lontano diventa una macchia morbida */
          float rn = r * .27 * (1. + .2 * s);
          float xn2 = d2 / (rn * rn);
          float nuc = mix(pow(max(1. - xn2, 0.), .75), exp(-xn2 * 1.4) * .8, soft);
          /* cromatina: una grana che appartiene al nucleo, visibile solo da vicino */
          if (xn2 < 1.) nuc *= mix(.62 + .76 * vnoise((ro + rd * tca - c.xyz) / rn * 2.6 + float(i) * 7.3), 1., soft);
          float env = exp(-pow((sqrt(xn2) - 1.) / mix(.06, .3, soft), 2.)) * (1. - .8 * soft) * .6;
          float core = exp(-xn2 / (.07 * blur)) / blur;
          float halo = 1. / (1. + xn2 * 1.6);               /* luce diffusa attorno al nucleo */
          float x2 = d2 / r2;
          float fill = max(1. - x2, 0.); fill *= fill;      /* …che si spegne verso la membrana */
          /* la membrana della singola cellula vista attraverso il corpo: una linea al lembo, nulla al centro */
          float ring = (1. / sqrt(max(1. - x2, .02)) - 1.) * smoothstep(1., .95, x2);
          inside += att * (BIO * nuc * uGlow * .42 + mix(BIO, WHITE, .5) * env * (.12 + .16 * uGlow)
                         + mix(BIO, WHITE, .6) * core * uGlow * 2.4
                         + BIO * halo * fill * (.03 + .09 * uGlow) + mix(BIO, WHITE, .3) * ring * .035);
          /* organelli e filamenti del citoscheletro */
          for (int j = 0; j < 3; j++){
            float fj = float(j);
            if (fj >= uDetail) break;
            float wj = clamp(uDetail - fj, 0., 1.);
            vec3 o = c.xyz + organelle(float(i), fj, uTime) * r;
            vec3 wo = o - ro;
            float to = dot(wo, rd);
            float do2 = max(dot(wo, wo) - to * to, 0.);
            float so = max(to - tS, 0.), bo = 1. + .3 * so;
            float rr = r * (.095 - .018 * fj) * bo;
            float xo2 = do2 / (rr * rr), fo2 = clamp(so * .45, 0., 1.);
            /* vescicole: piene o cave a seconda dell'indice; nette da vicino, morbide da lontano */
            float ves = mix(sqrt(max(1. - xo2, 0.)), exp(-xo2 * 1.4) * .8, fo2);
            float shell = exp(-pow((sqrt(xo2) - .82) / mix(.16, .4, fo2), 2.));
            inside += exp(-SIGMA * so) * pres * wj * mix(BIO, WHITE, .35) * mix(ves, shell, step(.5, fj) * step(fj, 1.5)) * (.42 + .22 * uGlow) / bo;
            float tf, sf;
            float df = raySegment(ro, rd, c.xyz, o, tf, sf);
            float sfd = max(tf - tS, 0.);
            float wf = max(r * .013, uPix * tf * .8) * (1. + .45 * sfd);
            inside += exp(-SIGMA * sfd) * pres * wj * BIO * exp(-df * df / (wf * wf)) * (.14 + .1 * uGlow) * (1. - .45 * sf);
          }
        }
        if (i > 0){
          float ts, ss; vec4 l = uLinks[i];
          float ds = raySegment(ro, rd, c.xyz, l.xyz, ts, ss);
          float sv = max(ts - tS, 0.), bv = 1. + .45 * sv;
          float wv = max(.032, uPix * ts) * bv;
          /* vasi sottili, percorsi da un segnale che va dalla madre alla figlia */
          float sig = .45 + .55 * pow(.5 + .5 * sin(ss * 7. + uTime * 1.6 + float(i)), 3.);
          inside += exp(-SIGMA * sv) * pres * BIO * exp(-ds * ds / (wv * wv)) * l.w * sig * (.24 + uGlow * .3) / bv;
        }
      }
      /* spessore: corde analitiche; nei ponti tra cellule (fuori da ogni sfera) decide un campione dell'SDF */
      float L = min(Lsum, max(tExit - tS, 0.));
      float dIn = -map(p + rd * .3);
      L = max(L, (.3 + dIn) * smoothstep(0., .08, dIn));

      vec3 T = exp(-SIGMA * L);                            /* ciò che resta della luce dopo aver attraversato il corpo */
      vec3 Ld = normalize(vec3(-.45, .8, .5));
      float wrap = .45 + .55 * (dot(n, Ld) * .5 + .5);
      /* il mezzo: trasparente dove ce n'è poco, verde profondo dove il raggio ne attraversa molto */
      float dens = 1. - exp(-L * .75);
      col = DEEP * .5 * dens * wrap;
      /* granuli del citoplasma a due profondità: scorrono l'uno sull'altro quando lo sguardo si sposta */
      float g1 = vnoise((p + rd * min(L * .25, .4)) * 8. + vec3(0., uTime * .03, 0.));
      float g2 = vnoise((p + rd * min(L * .6, 1.4)) * 5.5 - vec3(uTime * .02));
      col += BIO * dens * (.05 * smoothstep(.56, .9, g1) * exp(-SIGMA.g * L * .25) + .035 * smoothstep(.52, .88, g2) * exp(-SIGMA.g * L * .6));
      col += inside;

      /* la membrana: Fresnel (una linea sottile sul lembo, non un alone) */
      float F = .025 + .975 * pow(1. - ndv, 5.);
      col += mix(BIO, WHITE, .45) * F * .8;
      /* parete di fondo vista attraverso il corpo: netta e chiara dove il corpo è sottile, verde e poi
         invisibile dove è spesso. È il gradiente che fa leggere lo spessore */
      col += mix(BIO, WHITE, .3) * pow(1. - ndv, 2.4) * .34 * T;
      /* film sottile: la fase dipende dall'angolo e da uno spessore che scorre lento sulla superficie */
      float ft = 2.1 + 2.7 * vnoise(p * .9 + vec3(0., uTime * .05, 0.));
      float fo = 1.6 * vnoise(p * .55 - vec3(uTime * .03));
      vec3 film = .5 + .5 * cos(6.28318 * (ft * ndv + fo + vec3(0., .33, .67)));
      col += film * (.05 + .95 * pow(1. - ndv, 3.)) * .52 * uIri;
      vec3 hv = normalize(Ld - rd);
      float sp = max(dot(ns, hv), 0.);
      col += WHITE * (pow(sp, 520.) * 1.3 + pow(sp, 48.) * .035);     /* riflesso bagnato: piccolo e netto */

      /* bordi interni: il raggio ha sfiorato un lobo davanti e ne ha colpito uno dietro. Il lembo del lobo
         davanti copre il pixel in proporzione a quanto è passato vicino: stessa rampa della sagoma esterna,
         stesso colore che ha un lembo visto di taglio (Fresnel pieno, film a incidenza radente) */
      if (hit && gz < 1.5){
        vec3 pg = ro + rd * tG;
        float fg = 1.6 * vnoise(pg * .55 - vec3(uTime * .03));
        vec3 rim = mix(BIO, WHITE, .45) * .8 + mix(BIO, WHITE, .3) * .34
                 + (.5 + .5 * cos(6.28318 * (fg + vec3(0., .33, .67)))) * .52 * uIri;
        col = mix(col, rim, clamp(1.5 - gz, 0., 1.));
      }

      /* finale: erosione della superficie con un fronte luminoso */
      if (uDissolve > 0.){
        float nz = vnoise(p * 1.9 + 3.) * .7 + vnoise(p * 6.) * .3;
        float m = smoothstep(uDissolve * 1.25 - .22, uDissolve * 1.25, nz);
        col = col * m + BIO * 5. * m * (1. - m);
        alpha = m;
      }
      /* a contatto con la membrana lo sguardo la attraversa: il corpo diventa il mezzo */
      if (through > 0.){ col = mix(col, interior(v, uTime), through); alpha = mix(alpha, 1., through); }
    }
  }
  gl_FragColor = vec4(col, edge);
  oAux = vec4(tOut, alpha, wl, 1.);
}
`;
