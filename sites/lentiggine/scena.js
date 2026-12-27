// La scena: il video vero, le lenti che fluttuano e gli occhiali indossati, tutto in un solo shader.
import { THREE, isMobile } from './_shared/engine/core.js';

// Sei lenti. tinta = colore del vetro; par = [luce che passa, contrasto, saturazione, forza della tinta]; tipo: 1 sfumata, 2 polarizzata
export const LENTI = {
  marrone: { nome: 'Marrone', hex: '#6b3a17', tinta: [0.76, 0.43, 0.22], par: [0.84, 1.28, 1.05, 0.50], tipo: 0 },
  verde: { nome: 'Verde', hex: '#35502b', tinta: [0.40, 0.66, 0.30], par: [0.92, 1.12, 0.85, 0.62], tipo: 0 },
  grigio: { nome: 'Grigio', hex: '#4a4d50', tinta: [0.56, 0.60, 0.65], par: [0.84, 1.08, 0.55, 0.66], tipo: 0 },
  ambra: { nome: 'Ambra', hex: '#e08a12', tinta: [1.0, 0.64, 0.10], par: [1.06, 1.30, 1.0, 0.45], tipo: 0 },
  sfumata: { nome: 'Sfumata', hex: '#7c4a3c', tinta: [0.66, 0.34, 0.30], par: [0.84, 1.12, 0.95, 0.62], tipo: 1 },
  polarizzata: { nome: 'Polarizzata', hex: '#1f3f4c', tinta: [0.46, 0.67, 0.73], par: [1.0, 1.40, 1.25, 0.42], tipo: 2 },
};
const VOLANO = isMobile ? ['verde', 'ambra', 'polarizzata', 'marrone'] : ['ambra', 'verde', 'polarizzata', 'marrone', 'grigio'];
const N = VOLANO.length;

const VERT = 'void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }';
const FRAG = /* glsl */`
precision highp float;
#define N ${N}
uniform sampler2D uVid, uSdf, uRil, uAce;
uniform vec2 uRis; uniform float uDpr, uT, uTel, uAbb, uPieno, uGrana;
uniform vec4 uQuadro;            // inquadratura: scala x,y e origine x,y (coordinate del video)
uniform vec2 uSole; uniform vec3 uFondo;
uniform vec4 uDisco[N]; uniform vec3 uDInc[N]; uniform vec3 uDTin[N]; uniform vec4 uDPar[N]; uniform float uDTipo[N];
uniform vec4 uOcc;               // centro x,y  larghezza  rotazione
uniform float uOccA, uVia; uniform vec2 uCer; uniform vec2 uCen;
uniform vec3 uTinA, uTinB; uniform vec4 uParA, uParB; uniform vec2 uTipo;

float h21(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
float luma(vec3 c){ return dot(c, vec3(.299,.587,.114)); }
mat2 rot(float a){ float c=cos(a), s=sin(a); return mat2(c,-s,s,c); }

// parete continua sopra il fotogramma del telefono (il video 3:4 sta in basso)
vec3 parete(float x){
  vec3 c = vec3(0.); for(int i=0;i<4;i++) c += textureLod(uVid, vec2(mix(.10,.40,clamp(x,0.,1.)) + float(i)*.012, .955 - float(i)*.012), 5.).rgb;
  return c*.25;
}
vec3 mondo(vec2 p, float lod){
  vec2 uv = p/uRis*uQuadro.xy + uQuadro.zw; uv.y = abs(1.-uv.y);
  vec3 c = textureLod(uVid, clamp(uv, vec2(.002), vec2(.998)), lod).rgb;
  if(uTel>.5){ float k = smoothstep(.80,.97,uv.y); if(k>0.) c = mix(c, parete(uv.x)*(1.-.10*smoothstep(.95,1.6,uv.y)), k); }
  return c;
}
// riflessi del sole sull'acqua: danzano sulla scena, la lente polarizzata li spegne
float acqua(vec2 p){
  vec2 q = p/uRis.y*vec2(7.5, 10.5) + vec2(uT*.10, 0.); float t = uT*.8;
  q += .55*vec2(sin(q.y*1.35+t), cos(q.x*1.15-t*.8)); q += .32*vec2(sin(q.y*2.6-t*1.1), cos(q.x*2.3+t*.9));
  float a = 1.-abs(sin(q.x)*cos(q.y*.8+.6)), b = 1.-abs(sin(q.x*.7+q.y*.9+1.7));
  return pow(a,9.)*.75 + pow(b,14.)*.8*smoothstep(.2,.9,a);
}
vec3 vetro(vec3 c, vec3 tin, vec4 par, float tipo, float alto){
  float g = tipo>.5 && tipo<1.5 ? 1.-smoothstep(-.35,.62,alto) : 1.;
  float l = luma(c); vec3 o = mix(vec3(l), c, par.z); o = (o-.48)*par.y + .48;
  vec3 r = pow(clamp(l,0.,1.), 1.25)*tin*1.22; o = mix(o*mix(vec3(1.),tin,.78), r, par.w)*par.x;
  return mix(c*.98, clamp(o,0.,1.2), g);
}
void main(){
  vec2 p = vec2(gl_FragCoord.x, uRis.y*uDpr - gl_FragCoord.y)/uDpr;
  float px = 1./uDpr;
  // fuori dalle lenti: controluce
  float sfoca = uAbb*(uTel>.5?2.3:2.7);
  vec3 c = mondo(p, sfoca);
  if(uAbb>.001){
    vec3 b = mondo(p, 5.5); float lb = luma(b);
    float sm = 1.-smoothstep(.35,.95,luma(c)); c = mix(c, mix(vec3(luma(c)), c, .82)*(.90+.20*sm) + b*b*vec3(.10,.09,.05) + .05*sm, uAbb);
    c += vec3(1.,.95,.78)*min(acqua(p),1.4)*uAbb*.50*(.45+.6*smoothstep(1.,.3,luma(c)));
    c = mix(c, vec3(1.,.96,.84), uAbb*.10);
  }
  // lenti che fluttuano
  for(int i=0;i<N;i++){
    vec4 D = uDisco[i]; if(D.w<.01) continue;
    vec2 w = p - D.xy; float R = D.z; if(dot(w,w) > R*R*3.2) continue;
    vec3 I = uDInc[i];
    vec2 sq = rot(I.x)*(w - uSole*R*.62); sq.y /= I.y; float so = length(sq)/R;
    c *= mix(vec3(1.), mix(uDTin[i]*1.15, vec3(.32,.2,.06), smoothstep(.80,.97,so)*.35), (1.-smoothstep(.93,1.05,so))*.62*D.w);
    vec2 q = rot(I.x)*w; q.y /= I.y; q /= R; float r = length(q);
    float a = (1.-smoothstep(1.-1.6*px/R*1.4, 1., r))*D.w; if(a<=0.) continue;
    vec2 rif = w*(-.10 - .34*pow(r,7.));
    vec3 v = vetro(mondo(p+rif, 0.), uDTin[i], uDPar[i], uDTipo[i], -q.y);
    float bordo = smoothstep(.90,.985,r); vec2 nb = normalize(q+1e-4);
    float lu = dot(nb, normalize(-uSole)); 
    v = mix(v, uDTin[i]*.42, bordo*.55);
    v += vec3(1.,.97,.88)*bordo*(pow(max(lu,0.),3.)*.95 + pow(max(-lu,0.),5.)*.55);
    float fin = smoothstep(.13,.0,abs(length(q-vec2(.30,.42))-1.02))*smoothstep(-.1,-.75,q.y+q.x*.45);
    v += vec3(1.,.98,.92)*fin*.30*(1.-bordo);
    c = mix(c, v, a);
  }
  // occhiali indossati
  if(uOccA>.001){
    float S = uOcc.z/600.; vec2 q = rot(uOcc.w)*(p-uOcc.xy)/S + vec2(300.,130.);
    float w = max(.8*px/S, .02);
    vec2 qs = q - uSole*26.; vec2 us = vec2(qs.x/600., 1.-qs.y/260.);
    if(all(greaterThan(us,vec2(0.))) && all(lessThan(us,vec2(1.)))){
      vec3 s = textureLod(uSdf, us, 0.).rgb; float si=(.5-s.r)*16., le=(.5-s.g)*16.;
      float om = 1.-smoothstep(-5.,5.,si), ol = 1.-smoothstep(-4.,4.,le);
      vec3 tt = q.x < uVia*600. ? uTinB : uTinA;
      c *= mix(vec3(1.), mix(vec3(.42,.30,.14), mix(vec3(1.),tt,.45), ol), om*.62*uOccA);
    }
    vec2 u = vec2(q.x/600., 1.-q.y/260.);
    if(all(greaterThan(u,vec2(0.))) && all(lessThan(u,vec2(1.)))){
      vec3 s = texture(uSdf, u).rgb; float si=(.5-s.r)*16., le=(.5-s.g)*16.;
      float aSi = 1.-smoothstep(-w, w, si), aLe = 1.-smoothstep(-w, w, le);
      if(aLe>0.){
        vec2 cen = q.x>300. ? uCen : vec2(600.-uCen.x, uCen.y); vec2 l = (q-cen)/88.;
        float e = 1.-clamp(s.b*90./20.,0.,1.); 
        vec2 rif = -l*S*(5. + 30.*e*e);
        vec2 pp = p + rif;
        float onda = smoothstep(-.012,.012, uVia - (q.x+ (q.y-130.)*.35)/600.);
        vec3 m; // leggera dispersione al bordo
        m.r = mondo(pp + l*S*2.2*e, 0.).r; m.g = mondo(pp, 0.).g; m.b = mondo(pp - l*S*2.2*e, 0.).b;
        vec3 mA = m, mB = m; float ac = min(acqua(p),1.3)*uAbb*(.35+luma(m));
        mA += vec3(1.,.95,.8)*ac*(uTipo.x>1.5?0.:.55); mB += vec3(1.,.95,.8)*ac*(uTipo.y>1.5?0.:.55);
        vec3 v = mix(vetro(mA,uTinA,uParA,uTipo.x,l.y), vetro(mB,uTinB,uParB,uTipo.y,l.y), onda);
        v += vec3(1.,.97,.85)*.22*(1.-smoothstep(0.,.03,abs(uVia - (q.x+(q.y-130.)*.35)/600.)));
        v *= mix(.50,1.,smoothstep(0.,9.,s.b*90. ));                       // ombra della montatura sul vetro
        float ba = l.x*.75 + l.y*.9 + (uOcc.x/uRis.x-.5)*.9;
        v += vec3(1.,.98,.92)*(smoothstep(-.98,-.82,ba)*(1.-smoothstep(-.62,-.46,ba))*.10 + smoothstep(-.36,-.31,ba)*(1.-smoothstep(-.27,-.22,ba))*.06);
        c = mix(c, v, aLe*uOccA);
      }
      float cor = aSi*(1.-aLe);
      if(cor>0.){
        vec3 n; vec3 r = texture(uRil, u).rgb; n.xy = (r.rg-.5)*2.; n.z = sqrt(max(0.,1.-dot(n.xy,n.xy)));
        vec3 a = texture(uAce, vec2(q.x/640.+.02, .3+q.y/405.*.62)).rgb;
        vec3 L = normalize(vec3(-uSole*1.15, .62)), V = vec3(0.,0.,1.), Hh = normalize(L+V);
        float d = dot(n,L), sp = pow(max(dot(n,Hh),0.),52.), so = pow(max(dot(n,Hh),0.),7.);
        vec3 die = mondo(p, 5.);
        vec3 f = a*(.52 + .62*max(d,0.)) + a*a*so*.30;
        f += a*die*.22*(1.-r.b);                                            // il bordo sottile lascia passare la luce
        f += vec3(1.,.96,.86)*sp*.85;
        f += vec3(1.,.85,.6)*pow(max(dot(n,normalize(vec3(uSole,.35))),0.),9.)*.20;
        vec2 cq = vec2(abs(q.x-300.)+300., q.y) - uCer; 
        for(int k=0;k<2;k++){ vec2 z = cq - vec2(-3.5+7.*float(k),0.); float m = length(z*vec2(1.35,.72)); float am = 1.-smoothstep(2.6-w,2.6+w,m);
          f = mix(f, vec3(.86,.80,.66)*(.62+.5*dot(normalize(vec3(z*.30,1.)),L)) + vec3(.35)*smoothstep(1.5,.2,length(z+vec2(.6,1.2))), am); }
        c = mix(c, f, cor*uOccA);
      }
    }
  }
  c = mix(c, uFondo, uPieno);
  c += (h21(p + fract(uT)*61.)-.5)*uGrana*(1.-uPieno);
  gl_FragColor = vec4(c, 1.);
}`;

const carica = (u) => new Promise((ok, ko) => new THREE.TextureLoader().load(u, (t) => {
  t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter; ok(t);
}, undefined, ko));

export async function creaScena({ canvas, video, poster, stretto }) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: 'high-performance' });
  r.outputColorSpace = THREE.LinearSRGBColorSpace;
  const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.5);
  r.setPixelRatio(dpr);
  const cam = new THREE.Camera(), sc = new THREE.Scene();
  const imm = await carica(poster);
  imm.generateMipmaps = true; imm.minFilter = THREE.LinearMipmapLinearFilter; imm.needsUpdate = true;
  // il video entra nella texture solo quando il fotogramma cambia davvero
  const tv = new THREE.Texture(video); tv.colorSpace = THREE.NoColorSpace; tv.generateMipmaps = true; tv.minFilter = THREE.LinearMipmapLinearFilter; tv.magFilter = THREE.LinearFilter;
  const v2 = () => new THREE.Vector2(), v3 = () => new THREE.Vector3(), v4 = () => new THREE.Vector4();
  const u = {
    uVid: { value: imm }, uSdf: { value: null }, uRil: { value: null }, uAce: { value: null },
    uRis: { value: v2() }, uDpr: { value: dpr }, uT: { value: 0 }, uTel: { value: stretto ? 1 : 0 }, uAbb: { value: 0 }, uPieno: { value: 0 }, uGrana: { value: 0.022 },
    uQuadro: { value: v4() }, uSole: { value: new THREE.Vector2(0.5, 0.6) }, uFondo: { value: new THREE.Color('#f3c648').convertLinearToSRGB() },
    uDisco: { value: VOLANO.map(v4) }, uDInc: { value: VOLANO.map(v3) },
    uDTin: { value: VOLANO.map((k) => new THREE.Vector3(...LENTI[k].tinta)) }, uDPar: { value: VOLANO.map((k) => new THREE.Vector4(...LENTI[k].par)) }, uDTipo: { value: VOLANO.map((k) => LENTI[k].tipo) },
    uOcc: { value: v4() }, uOccA: { value: 0 }, uVia: { value: 1.3 }, uCer: { value: v2() }, uCen: { value: v2() },
    uTinA: { value: v3() }, uTinB: { value: v3() }, uParA: { value: v4() }, uParB: { value: v4() }, uTipo: { value: v2() },
  };
  const mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: u, depthTest: false, depthWrite: false });
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); q.frustumCulled = false; sc.add(q);

  const cache = new Map();
  const presa = (url) => { if (!cache.has(url)) cache.set(url, carica(url)); return cache.get(url); };
  let ordine = 0;
  async function montatura(id, acetato, dati) {
    const io = ++ordine;
    const [s, n, a] = await Promise.all([presa(`media/montature/${id}-sdf.webp`), presa(`media/montature/${id}-rilievo.webp`), presa(`media/acetato/${acetato}.webp`)]);
    if (io !== ordine) return;
    a.wrapS = a.wrapT = THREE.MirroredRepeatWrapping;
    u.uSdf.value = s; u.uRil.value = n; u.uAce.value = a; u.uCer.value.set(...dati.cerniera); u.uCen.value.set(...dati.c);
  }
  function lente(k, subito) {
    const l = LENTI[k];
    u.uTinA.value.copy(u.uTinB.value); u.uParA.value.copy(u.uParB.value); u.uTipo.value.x = u.uTipo.value.y;
    u.uTinB.value.set(...l.tinta); u.uParB.value.set(...l.par); u.uTipo.value.y = l.tipo;
    u.uVia.value = subito ? 1.3 : -0.3;
  }
  // inquadratura: a schermo largo copre tutto tenendo l'alto; sul telefono il video 3:4 poggia in basso
  function inquadra(w, h, zoom = 1, su = 0) {
    const Q = u.uQuadro.value;
    if (stretto) {
      const ar = 3 / 4, larg = Math.max(1, 1), sx = larg / zoom, sy = (h * ar) / w / zoom;
      Q.set(sx, sy, 0.5 - sx / 2, 1 - sy * (1 - su));
    } else {
      const ar = 16 / 9; const base = 0.90 / zoom; let sx = base, sy = base;
      if (w / h > ar) sy = base * (h / w) * ar; else sx = base * (w / h) / ar;
      const fx = 0.545, fy = 0.44 + (zoom - 1) * 0.6;
      Q.set(sx, sy, Math.min(1 - sx, Math.max(0, fx - sx * 0.52)), Math.min(1 - sy, Math.max(0.0, fy - 0.44 * sy / 0.9 - 0.02)));
    }
  }
  return {
    u, VOLANO, montatura, lente, inquadra, dpr,
    dimensioni(w, h) { r.setSize(w, h, false); u.uRis.value.set(w, h); },
    video() { if (video.readyState < 2) return; if (u.uVid.value !== tv) u.uVid.value = tv; tv.needsUpdate = true; },
    disegna() { r.render(sc, cam); },
  };
}
