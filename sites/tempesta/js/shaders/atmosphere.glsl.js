// TEMPESTA — atmosfera analitica e campo delle nubi: blocchi GLSL condivisi dalle passate (cielo, superficie,
// composizione). Tutti i colori arrivano già calcolati dalla CPU (js/look.js) a partire dai parametri del
// simulatore: gli shader non decidono la palette, la applicano.

/** Gradiente di scattering: orizzonte lattiginoso (percorso ottico lungo), zenit più saturo, alone attorno al sole. */
export const atmosphere = /* glsl */ `
uniform vec3 uSunDir;    // luce principale: sole di giorno, luna di notte
uniform vec3 uSunCol;
uniform vec3 uDiscDir;   // posizione del sole (anche sotto l'orizzonte, quando la luce principale è la luna)
uniform vec3 uZenith;
uniform vec3 uHorizon;
uniform vec3 uGlow;      // diffusione in avanti attorno al sole
uniform float uFogK;     // estinzione dell'aria (1/m): foschia, pioggia, polvere
uniform vec3 uAir;       // colore dell'aria vicina (in ombra sotto un temporale, chiara col sereno)

vec3 atmosphere(vec3 rd){
  float y = max(rd.y, 0.);
  float mu = max(dot(rd, uDiscDir), 0.);
  vec3 c = mix(uHorizon, uZenith, 1. - exp(-y * 3.4));
  float band = exp(-y * 6.5);                       // vicino all'orizzonte l'aria è più spessa: l'alone si allarga
  float m2 = mu * mu, m4 = m2 * m2;
  c += uGlow * (m4 * mu * (.22 + .78 * band) + pow(mu, 80.) * 1.1);
  return c;
}
/** Colore dell'aria all'orizzonte nella direzione del raggio: è il colore verso cui tutto sfuma in lontananza. */
vec3 hazeColor(vec3 rd){
  return atmosphere(normalize(vec3(rd.x, .015, rd.z)));
}
/** Foschia: da vicino tinge col colore dell'aria locale, in lontananza con quello del cielo all'orizzonte.
 *  Così sotto un temporale l'aria resta scura mentre in fondo, oltre la nube, l'orizzonte può essere in luce. */
vec3 fogMix(vec3 col, vec3 rd, float fog){
  return mix(col, mix(uAir, hazeColor(rd), fog * fog), fog);
}
`;

/**
 * Campo delle nubi. La densità in un punto nasce da tre cose:
 *  1. una "mappa meteo" analitica in pianta (weather): copertura di fondo, cella temporalesca circolare,
 *     vortice con occhio, muro dell'occhio e due bracci a spirale logaritmica;
 *  2. un profilo verticale dentro lo strato [base, cima] (base piatta, cima arrotondata, torri dove c'è sviluppo);
 *  3. il rumore 3D: masse a bassa frequenza che spostano la copertura, Perlin-Worley per la forma,
 *     Worley fine per erodere i bordi (solo nella passata del cielo).
 * Nel vortice il dominio del rumore viene ruotato di un angolo che dipende dal logaritmo della distanza dal
 * centro: le strutture del rumore si allineano ai bracci e ruotano con loro.
 */
export const clouds = /* glsl */ `
uniform highp sampler3D uNoise;
uniform vec4 uSlab;     // x = base (m), y = cima (m), z = copertura, w = estinzione (1/m)
uniform vec4 uShape;    // x = turbolenza, y = sviluppo verticale, z = erosione, w = tempo di evoluzione
uniform vec3 uWindOff;  // spostamento accumulato dal vento (m)
uniform vec4 uStorm;    // xy = centro in pianta (x, z), z = raggio (m), w = intensità
uniform vec4 uVortex;   // xy = centro in pianta (x, z), z = raggio dell'occhio (m), w = intensità
uniform float uVortSpin;

mat2 rot2(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }

// x = copertura locale, y = sviluppo verticale, z = angolo di torsione del dominio
vec3 weather(vec2 xz){
  float cov = uSlab.z, tall = uShape.y, twist = 0.;
  float ds = length(xz - uStorm.xy) / uStorm.z;
  float s = (1. - smoothstep(.38, 1., ds)) * uStorm.w;
  cov = mix(cov, 1., s * .93);
  tall = mix(tall, 1., s);
  if (uVortex.w > .001){
    vec2 d = xz - uVortex.xy;
    float r = length(d) / uVortex.z;                   // distanza in raggi dell'occhio
    float lr = log(r + .25);
    float arms = .5 + .5 * cos(2. * atan(d.y, d.x) - 5. * lr + uVortSpin);
    float eye = smoothstep(.78, 1.3, r);
    float wall = exp(-(r - 1.8) * (r - 1.8) * 1.5);    // muro dell'occhio
    float reach = 1. - smoothstep(7., 15., r);
    float cv = eye * mix(mix(.34, .96, arms) * reach + uSlab.z * (1. - reach), 1., wall);
    float tv = mix(mix(.3, .62, arms), 1., wall);
    cov = mix(cov, cv, uVortex.w);
    tall = mix(tall, tv, uVortex.w);
    twist = (-2.5 * lr + uVortSpin * .5) * uVortex.w * reach;
  }
  return vec3(cov, tall, twist);
}

float cloudProfile(float h, float tall){
  float top = mix(.2, 1., tall);
  return smoothstep(0., .07, h) * (1. - smoothstep(top * .45, top, h));
}
// Profilo per il raymarching. Con molta copertura resta quello dello strato (base piatta, cima che cala).
// Dove la copertura è bassa (cumuli isolati) diventa una campana senza tratti piatti, con il massimo a un
// quarto dell'altezza: il rumore supera la soglia solo vicino al massimo, quindi è il rumore a decidere sia il
// fondo sia la cima di ogni nube (fondo appena curvo, cupola sopra, spessore che va a zero ai bordi). Con il
// profilo dello strato una nube isolata prendeva fondo e cima dal taglio dello strato: una lastra rettangolare.
float cloudProfile(float h, float tall, float cov){
  float top = mix(.2, 1., tall);
  float slab = smoothstep(0., .07, h) * (1. - smoothstep(top * .45, top, h));
  float x = sqrt(clamp(h / top, 0., 1.));
  return mix(4. * x * (1. - x), slab, smoothstep(.2, .45, cov));
}

// forma senza erosione: una lettura sola, serve per la luce (cammino verso il sole) e per le ombre sul mare
float cloudBase(vec3 q, float prof, float cov){
  float b = texture(uNoise, q * 1.9e-4 + vec3(0., uShape.w, 0.)).r;
  return clamp((b * prof - (1. - cov)) / max(cov, 1e-3), 0., 1.);
}
// le nubi a grande sviluppo verticale portano più acqua: sono più dense (e quindi più scure sotto e dentro)
float cloudDense(float tall){ return .55 + 1.75 * tall * tall; }

// ombra delle nubi su un punto della superficie: si risale verso il sole fino a metà strato e si legge la forma
float cloudShadow(vec3 p){
  float mid = mix(uSlab.x, uSlab.y, .3);
  vec3 pc = p + uSunDir * ((mid - p.y) / max(uSunDir.y, .12));
  vec3 w = weather(pc.xz);
  float prof = cloudProfile(.3, w.y);
  vec3 q = pc;
  if (w.z != 0.) q.xz = uVortex.xy + rot2(w.z) * (pc.xz - uVortex.xy);
  q += uWindOff;
  float low = texture(uNoise, q * vec3(4.1e-5, 8e-5, 4.1e-5) + vec3(.13, .5, .71)).a;
  float cov = clamp(w.x + (low - .5) * .6 * (1. - .6 * w.x), 0., 1.);
  float d = cloudBase(q, prof, cov);
  return exp(-d * uSlab.w * cloudDense(w.y) * (uSlab.y - uSlab.x) * .3 * (.4 + .6 * w.y));
}
`;
