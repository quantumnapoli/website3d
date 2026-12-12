// VISCERA — la pelle cellulare: un tassello di Worley ombreggiato come una membrana di cellule a cupola.
// È condivisa dal fondo del tunnel e dalla scala dei materiali autorigeneranti: le due inquadrature
// mostrano la stessa superficie, e il passaggio dall'una all'altra può essere una dissolvenza breve.
//
// cells() restituisce distanza dal sito più vicino, dal secondo, e il vettore verso il sito: con quello
// la normale della cupola è analitica (nessuna differenza finita, un solo giro di nove celle).
export const SKIN = /* glsl */ `
vec4 cells(vec2 p, float t, out vec2 id){
  vec2 i = floor(p), f = fract(p);
  float d1 = 8., d2 = 8.; vec2 v1 = vec2(0.); id = i;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++){
    vec2 g = vec2(float(x), float(y));
    vec2 o = hash22(i + g);
    o = .5 + .36 * sin(t * .22 + 6.2831 * o);          /* i siti respirano: la pelle non è mai ferma */
    vec2 r = g + o - f; float d = dot(r, r);
    if (d < d1){ d2 = d1; d1 = d; v1 = r; id = i + g; } else if (d < d2) d2 = d;
  }
  return vec4(sqrt(d1), sqrt(d2), v1);
}

/* colore della pelle in uv, vista lungo rd; fresh = 1 per tessuto appena nato (più chiaro, nuclei accesi) */
vec3 skin(vec2 uv, float scale, vec3 rd, float t, float fresh, out float edge){
  vec2 id; vec4 c = cells(uv * scale, t, id);
  edge = c.y - c.x;
  float dome = smoothstep(0., .55, edge);
  vec3 n = normalize(vec3(-c.zw * 1.7 * (1. - dome * .65), 1.));
  float ndv = max(dot(n, -rd), 0.);
  vec3 L = normalize(vec3(-.4, .5, .75));
  float dif = max(dot(n, L), 0.);
  float h = hash12(id + 3.7);
  vec3 body = mix(DEEP * .34, BIO * (.075 + .12 * fresh), dome * (.55 + .45 * h));
  vec3 col = body * (.22 + .78 * dif);
  col += mix(BIO, WHITE, .3) * smoothstep(.075, 0., edge) * (.17 + .5 * fresh);   /* giunzioni tra cellule */
  float nuc = exp(-dot(c.zw, c.zw) / .011);
  col += BIO * nuc * (.16 + .95 * h * h * h + 2.2 * fresh);                             /* nuclei */
  col += thinFilm(ndv, 2.2 + h) * pow(1. - ndv, 2.4) * .16;
  col += WHITE * pow(max(dot(n, normalize(L - rd)), 0.), 90.) * .32;
  return col;
}
`;
