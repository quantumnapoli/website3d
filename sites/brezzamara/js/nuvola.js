// La nuvola: un solo sistema di goccioline per tutta la pagina.
// Esce dall'ugello, si apre e cade come nel video, poi ogni goccia trova posto in una figura (agrume, onda, legno, profumi, nome).
// Le posizioni sono calcolate nello shader da poche variabili: si può andare avanti e indietro con lo scroll senza salti.
import { THREE, createStage, isMobile } from '../_shared/engine/core.js';
import { gocce, gocceParola } from './disegni.js';

const N = isMobile ? 19000 : 45000;
const RUMORE = `float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}`;

const VERT = `attribute vec2 aA,aB; attribute vec3 cA,cB; attribute vec4 aR; attribute float aF;
uniform float uT,uFine,uS,uM,uTime,uDpr,uTriA,uTriB,uVel,uAlt,uAlA,uAlB; uniform vec2 uVp,uUg,uPt; uniform vec3 uLA[3],uLB[3],uSel,uSpr;
varying vec4 vC; varying float vM;
vec2 vortice(vec2 p,float r){ return vec2(sin(p.y*.011+uTime*.35+r*6.28),cos(p.x*.009-uTime*.3+r*9.)); }
vec2 vivo(vec2 p,float tri,float sc){ // ogni famiglia si muove a modo suo
  float r=aR.x*6.28; vec2 o=vec2(0.);
  if(aF<.5){ float k=fract(uTime*(.12+aR.y*.16)+aR.z); o=normalize(p+.001)*k*k*(aR.w>.8?26.:3.)*(1.+uSel.x*.8); }
  else if(aF<1.5){ o=vec2(cos(uTime*1.1+p.y*.016),sin(uTime*1.1+p.x*.018))*7.; }
  else { float a=sin(uTime*.22)*.07; o=vec2(p.x*cos(a)-p.y*sin(a),p.x*sin(a)+p.y*cos(a))-p; }
  o=mix(vec2(sin(uTime*.7+r),cos(uTime*.6+r*1.7))*1.1,o,tri)*sc; return o; }
void main(){
    // --- spruzzo
  float nato=aR.x*.9, eta=uT-nato, fuori=step(0.,eta)*step(nato,uFine); eta=max(eta,0.);
  float gitt=mix(.10,.74,pow(aR.y,.8))*max(uVp.x,620.); float d=gitt*(1.-exp(-eta*(4.6-1.6*aR.y)));
  float cono=(aR.z-.5)*2.; cono=sign(cono)*(pow(abs(cono),2.2)*.17+.055*abs(cono))+(fract(aR.x*91.7)-.5)*.055; vec2 sp=uUg+vec2(-cos(cono)*d,sin(cono)*d);
  float ap=smoothstep(.1,1.5,eta); sp+=vortice(sp*.8,aR.w)*ap*(16.+34.*aR.y); float peso=aR.w*aR.w; sp.y-=(eta*eta*22.+eta*44.)*(.25+peso*1.9)*uAlt; sp.x-=eta*10.;
  float aSp=fuori*(.42+.5*aR.z)*exp(-eta*.22)*smoothstep(0.,.07,eta);
  bool velo=aR.w>.994; 
  // --- figure
  float s=clamp(uS*1.7-aR.y*.7,0.,1.); s=s*s*(3.-2.*s); float m=clamp(uM*1.55-aR.x*.55,0.,1.); m=m*m*(3.-2.*m);
  int f=int(aF+.5); vec3 la=f==0?uLA[0]:f==1?uLA[1]:uLA[2], lb=f==0?uLB[0]:f==1?uLB[1]:uLB[2];
  vec2 pa=la.xy+aA*la.z+vivo(aA*la.z,uTriA,la.z/260.), pb=lb.xy+aB*lb.z+vivo(aB*lb.z,uTriB,lb.z/260.);
  float sc=mix(la.z,lb.z,m)/260.;
  if(aR.w>.90&&!velo){ float a=aR.x*6.28+uTime*.05*(aR.y-.3), q=1.02+aR.y*.55; vec2 al=vec2(cos(a),sin(a))*q; pa=mix(pa,la.xy+al*la.z,uAlA); pb=mix(pb,lb.xy+al*lb.z,uAlB); }
  vec2 fi=mix(pa,pb,m); float vm=sin(3.14159*m); fi+=vortice(fi*.7,aR.z)*vm*(90.+150.*aR.y)*uVel+vec2(0.,vm*50.*(aR.x-.5));
  vec2 p=mix(sp,fi,s); float vs=sin(3.14159*s); p+=vortice(p*.6,aR.z)*vs*(60.+130.*aR.y);
  // il puntatore scosta le gocce
  vec2 dp=p-uPt; float dd=length(dp); p+=dp/max(dd,1.)*42.*pow(max(0.,1.-dd/120.),2.)*s;
  float z=(aR.z-.5)*mix(260.,9.*sc,s);
  vec3 cf=mix(cA,cB,m); float tri=mix(uTriA,uTriB,m); float selT=uSel.x+uSel.y+uSel.z, sel=f==0?uSel.x:f==1?uSel.y:uSel.z; float aSel=mix(1.,mix(.28,1.,sel),selT*tri);
  float alone=aR.w>.90&&!velo?.5:1.;
  vC=vec4(mix(uSpr,cf*mix(1.,f==0?.86:.94,tri),smoothstep(.0,.38,s)),mix(aSp,.94*alone*aSel,s));
  float dim=mix(1.05+1.5*aR.y*aR.y*aR.x+peso*1.3,(1.4+1.15*aR.z)*clamp(sqrt(sc),.8,1.25),s); vM=0.;
  if(velo){ vM=1.; dim=mix(60.+eta*120.,40.,s)*(.6+aR.x); vC.a=fuori*.085*exp(-eta*.7)*(1.-s)*smoothstep(0.,.12,eta); }
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,z,1.); gl_PointSize=dim*uDpr*(1.+z*.0012); if(vC.a<.004)gl_Position=vec4(2.,2.,2.,1.);
}`;
const FRAG = `varying vec4 vC; varying float vM; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=vM>.5?exp(-d*d*4.5)-.011:1.-smoothstep(.55,1.,d); gl_FragColor=vec4(vC.rgb,vC.a*a); if(gl_FragColor.a<.003)discard; }`;

const FONDO = `precision highp float; varying vec2 vU; uniform float uRiv,uTri,uTime,uVert; uniform vec2 uVp,uC,uF; uniform vec3 uC0,uC1; ${RUMORE}
void main(){ vec2 p=vU*uVp; vec2 w=vec2(n2(p*.003+uTime*.05),n2(p*.003+9.-uTime*.04))*150.; float n=n2(p*.0036+w*.012+uTime*.04)*.5+n2(p*.009+w*.02-uTime*.05)*.32+n2(p*.024+w*.03)*.18;
 float d=(1.-vU.y)*.66+length(p-uC)/length(uVp)*.3; float a=smoothstep(0.,.42,uRiv*1.62-d-(n-.5)*.46); if(a<.004)discard;
 float x=mix(vU.x,1.-vU.y,uVert)+(n-.5)*.16; vec3 t=mix(vec3(.972,.945,.728),vec3(.800,.914,.906),smoothstep(.20,.48,x)); t=mix(t,vec3(.914,.776,.592),smoothstep(.56,.84,x)); t+=(1.-smoothstep(0.,.8,length(vU-vec2(.5,.62))))*.05;
 float g=length((p-uF)/uVp.y); vec3 q=mix(uC0,uC1,smoothstep(.05,1.05,g+(n-.5)*.34)); vec3 c=mix(q,t,uTri); c+=(h(p+fract(uTime))-.5)*.012; gl_FragColor=vec4(c,a); }`;

// gocce grandi, vicine all'obiettivo: rovesciano l'immagine che hanno dietro, come le gocce vere
const GV = `attribute vec4 aG; uniform float uTime,uDpr,uVia,uSoffio; uniform vec2 uVp; uniform float uScr; varying float vB,vA; varying vec2 vP; varying float vD;
void main(){ float r=aG.w; vec2 p=(aG.xy-.5)*uVp; p.x+=sin(uTime*(.16+r*.12)+r*40.)*16.; p.y+=cos(uTime*(.13+r*.1)+r*70.)*20.+uScr*(80.+aG.z*4.6); p.x-=uSoffio*(60.+300.*r);
 vD=aG.z*uDpr; vB=smoothstep(34.,70.,aG.z)+smoothstep(12.,7.,aG.z)*.5; vA=uVia; vec4 q=projectionMatrix*modelViewMatrix*vec4(p,aG.z*2.2-60.,1.); vP=q.xy/q.w*.5+.5; gl_Position=q; gl_PointSize=vD; if(vA<.01)gl_Position=vec4(2.,2.,2.,1.); }`;
const GF = `uniform sampler2D uTex; uniform vec4 uCov; uniform vec2 uVp; varying float vB,vA; varying vec2 vP; varying float vD; uniform float uDpr;
void main(){ vec2 g=gl_PointCoord*2.-1.; float r=length(g); float bo=mix(.05+1.4/vD,.42,clamp(vB,0.,1.)); float a=1.-smoothstep(1.-bo,1.,r); if(a<.01)discard;
 vec2 dir=g*vec2(1.,-1.); float cur=r*r; vec2 s=vP-dir*(.16+.24*cur)*vec2(uVp.y/uVp.x,1.); vec2 uv=(s-.5)*uCov.xy+uCov.zw; uv=clamp(uv,.01,.99); vec3 c=texture2D(uTex,uv).rgb;
 float fuoco=exp(-dot(dir-vec2(.34,-.36),dir-vec2(.34,-.36))*2.6); c=c*vec3(1.2,.98,.72)*.9+vec3(.80,.45,.17)*(.16+.80*fuoco); c*=1.-.5*smoothstep(.6,1.,r)*(.6-dir.x*.35+dir.y*.35); c+=vec3(1.,.88,.66)*pow(max(0.,dot(normalize(vec2(.6,-.8)),dir)),3.)*smoothstep(.45,.86,r)*(1.-smoothstep(.9,1.,r))*.62;
 float l=length(dir-vec2(-.42,.46)); c+=vec3(1.,.97,.88)*(1.-smoothstep(.05,mix(.17,.5,vB),l))*mix(.95,.3,vB); gl_FragColor=vec4(c,a*vA*mix(.96,.62,clamp(vB,0.,1.))); }`;

export function creaNuvola({ poster, famiglia }) {
  const stage = createStage({ fov: 34, far: 6000, toneMapping: THREE.NoToneMapping }), { scene, camera, renderer } = stage;
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // i colori degli shader sono già quelli dello schermo
  const dpr = renderer.getPixelRatio(), v3 = () => new THREE.Vector3(), v2 = () => new THREE.Vector2();

  // --- forme
  const terzo = Math.ceil(N / 3), trio = ['fetta', 'onda', 'anelli'].map((k) => gocce(k, terzo));
  const unisci = () => { const pos = new Float32Array(N * 2), col = new Float32Array(N * 3); for (let i = 0; i < N; i++) { const g = trio[i % 3], k = (i / 3) | 0; pos.set(g.pos.subarray(k * 2, k * 2 + 2), i * 2); col.set(g.col.subarray(k * 3, k * 3 + 3), i * 3); } return { pos, col }; };
  const forme = [unisci(), ...['limone', 'conchiglia', 'rosmarino', 'fico', 'pigna'].map((k) => gocce(k, N)), gocceParola('Brezzamara', N, famiglia, '#fff1d6')]
    .map((g) => ({ p: new THREE.BufferAttribute(g.pos, 2), c: new THREE.BufferAttribute(g.col, 3) }));
  const geo = new THREE.BufferGeometry(), R = new Float32Array(N * 4), F = new Float32Array(N); const caso = Math.random;
  for (let i = 0; i < N * 4; i++) R[i] = caso(); for (let i = 0; i < N; i++) F[i] = i % 3;
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); geo.setAttribute('aR', new THREE.BufferAttribute(R, 4)); geo.setAttribute('aF', new THREE.BufferAttribute(F, 1));
  let da = -1, a = -1; const vesti = (i, j) => { if (i !== da) { geo.setAttribute('aA', forme[i].p); geo.setAttribute('cA', forme[i].c); da = i; } if (j !== a) { geo.setAttribute('aB', forme[j].p); geo.setAttribute('cB', forme[j].c); a = j; } }; vesti(0, 1);

  const U = { uT: { value: -1 }, uFine: { value: .9 }, uS: { value: 0 }, uM: { value: 0 }, uTime: { value: 0 }, uDpr: { value: dpr }, uTriA: { value: 1 }, uTriB: { value: 0 }, uVel: { value: 1 }, uAlt: { value: 1 }, uAlA: { value: 1 }, uAlB: { value: 1 }, uVp: { value: v2() }, uUg: { value: v2() }, uPt: { value: new THREE.Vector2(1e5, 1e5) }, uLA: { value: [v3(), v3(), v3()] }, uLB: { value: [v3(), v3(), v3()] }, uSel: { value: v3() }, uSpr: { value: new THREE.Color().setRGB(.965, .915, .79) } };
  const punti = new THREE.Points(geo, new THREE.ShaderMaterial({ uniforms: U, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthTest: false, depthWrite: false })); punti.frustumCulled = false; punti.renderOrder = 3; scene.add(punti);

  const UF = { uRiv: { value: 0 }, uTri: { value: 1 }, uTime: U.uTime, uVert: { value: isMobile ? 1 : 0 }, uVp: U.uVp, uC: { value: v2() }, uF: { value: v2() }, uC0: { value: new THREE.Color() }, uC1: { value: new THREE.Color() } };
  const fondo = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: UF, vertexShader: 'varying vec2 vU; void main(){ vU=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: FONDO, transparent: true, depthTest: false, depthWrite: false })); fondo.frustumCulled = false; fondo.renderOrder = 1; scene.add(fondo);

  // --- gocce grandi: x, y, diametro in px, caso. Tre piani di profondità.
  const G = isMobile || innerWidth / innerHeight < .82 ? [[.13, .80, 24, .2], [.27, .69, 12, .7], [.06, .58, 46, .4], [.36, .88, 9, .5], [.95, .90, 58, .1], [.22, .62, 7, .9], [.40, .76, 8, .3], [.84, .84, 10, .6]]
    : [[.07, .80, 30, .2], [.17, .90, 11, .7], [.30, .86, 20, .4], [.44, .74, 14, .9], [.52, .88, 38, .1], [.57, .60, 9, .5], [.61, .36, 24, .3], [.55, .16, 13, .8], [.40, .11, 54, .6], [.23, .07, 9, .15], [.05, .30, 82, .55], [.93, .82, 60, .35], [.90, .52, 12, .75], [.97, .30, 22, .05], [.36, .70, 7, .65], [.48, .40, 8, .25], [.80, .92, 10, .45]];
  const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(G.length * 3), 3)); gg.setAttribute('aG', new THREE.BufferAttribute(new Float32Array(G.flat()), 4));
  const UG = { uTex: { value: poster }, uCov: { value: new THREE.Vector4(1, 1, .5, .5) }, uVp: U.uVp, uTime: U.uTime, uDpr: U.uDpr, uVia: { value: 1 }, uSoffio: { value: 0 }, uScr: { value: 0 } };
  const grandi = new THREE.Points(gg, new THREE.ShaderMaterial({ uniforms: UG, vertexShader: GV, fragmentShader: GF, transparent: true, depthTest: false, depthWrite: false })); grandi.frustumCulled = false; grandi.renderOrder = 2; scene.add(grandi);

  const misura = (w, h) => { U.uVp.value.set(w, h); camera.position.set(0, 0, h / 2 / Math.tan((34 * Math.PI) / 360)); };
  misura(innerWidth, innerHeight); stage.onResize(misura);
  return { stage, U, UF, UG, vesti, punti, grandi, fondo };
}
