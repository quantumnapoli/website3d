// Il mondo sott'acqua, su un solo canvas fisso: acqua, bolle e neve marina, parete di gorgonie, abisso con la torcia.
// Nessun modello finto accanto al video: gorgonie e roccia sono cresciute da un algoritmo (strumenti/gorgonie.py), rana
// pescatrice e calamaro sono scolpiti come campi di distanza e salvati in mappe di normali (strumenti/bake.html), così qui
// la luce della torcia li illumina davvero. Meduse, sifonoforo, braccia e tentacoli sono nastri di luce animati in GLSL.
import { THREE, createStage, loadTexture, isMobile, reducedMotion } from './_shared/engine/core.js';

const FOV = 40, CZ = 10, H = 2 * CZ * Math.tan((FOV / 2) * Math.PI / 180);
const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ss = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

// uniform condivisi da tutti i materiali
const U = {
  uT: { value: 0 }, uW: { value: 10 }, uH: { value: H },
  uTor: { value: new THREE.Vector3(0, 0, 0) },      // torcia: x, y, intensità
  uTr: { value: 1.5 },                              // raggio della torcia
  uImp: { value: new THREE.Vector4(0, 0, 0, 0) },   // impulso: x, y, raggio, forza
  uDpr: { value: 1 },
};
const COM = /* glsl */`
  uniform float uT,uW,uH,uTr,uDpr; uniform vec3 uTor; uniform vec4 uImp;
  float torcia(vec2 p){ vec2 d=p-uTor.xy; float r=dot(d,d)/(uTr*uTr); return uTor.z*(exp(-r*1.15)*.85+.15*exp(-r*.28)); }
  float impulso(vec2 p){ float d=distance(p,uImp.xy); float k=uImp.z-d; return uImp.w*smoothstep(-.5,.1,k)*exp(-max(k,0.)*.16); }
  float ha(float n){return fract(sin(n*91.345)*47453.5453);}
  float ha2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float no(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(ha2(i),ha2(i+vec2(1,0)),f.x),mix(ha2(i+vec2(0,1)),ha2(i+vec2(1,1)),f.x),f.y);}
`;
const mat = (o) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, ...o, uniforms: { ...U, ...(o.uniforms || {}) }, vertexShader: COM + o.vertexShader, fragmentShader: COM + o.fragmentShader });
const LUCE = { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor };
const PIENO = { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor };

/* ------------------------------------------------------------------ acqua: un quadro a tutto schermo */
function acqua() {
  const u = { uSu: { value: new THREE.Color() }, uGiu: { value: new THREE.Color() }, uFronte: { value: 0 }, uBuio: { value: 0 } };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat({
    ...PIENO, uniforms: u,
    vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,.999,1.); }',
    fragmentShader: /* glsl */`varying vec2 v; uniform vec3 uSu,uGiu; uniform float uFronte,uBuio;
      void main(){
        vec2 w=(v-.5)*vec2(uW,uH);
        float n=no(w*.42+vec2(uT*.03,-uT*.05))*.6+no(w*.95-vec2(uT*.05,0.))*.4;
        vec3 c=mix(uGiu,uSu,smoothstep(-.1,1.05,v.y+(n-.5)*.22));
        c*=.86+.28*n;
        // la torcia accende il pulviscolo: alone largo e morbido, con un cono appena leggibile
        float l=torcia(w)*uBuio; c+=vec3(.05,.145,.22)*l*(.55+.75*n); float nu=distance(w,uTor.xy)/uTr; c+=vec3(.10,.17,.21)*uTor.z*uBuio*exp(-nu*nu*5.)*(.5+.5*n);
        c+=vec3(.02,.12,.20)*impulso(w)*uBuio*(.4+.6*n)*smoothstep(1.6,0.,abs(distance(w,uImp.xy)-uImp.z));
        c+=(ha2(gl_FragCoord.xy+fract(uT))-.5)/190.;
        float a=smoothstep(0.,.34,uFronte*1.42-v.y+(n-.5)*.12*step(.001,uFronte)*step(uFronte,.999));
        gl_FragColor=vec4(max(c,0.)*a,a);
      }`,
  }));
  m.frustumCulled = false; m.renderOrder = -10; m.userData.u = u;
  return m;
}

/* ------------------------------------------------------------------ bolle e neve marina */
function punti(n, tipo) {
  const g = new THREE.BufferGeometry(), a = new Float32Array(n * 4), p = new Float32Array(n * 3);
  for (let i = 0; i < n * 4; i++) a[i] = Math.random();
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('s', new THREE.BufferAttribute(a, 4));
  const u = { uA: { value: 1 }, uScorri: { value: 0 }, uP: { value: new THREE.Vector3(99, 99, 0) }, uBuio: { value: 0 } };
  const bolle = tipo === 'bolle';
  const m = new THREE.Points(g, mat({
    ...PIENO, uniforms: u,
    vertexShader: /* glsl */`attribute vec4 s; varying float vA,vS; varying vec2 vP; uniform float uScorri,uBuio; uniform vec3 uP;
      void main(){ ${bolle ? /* glsl */`
        // tre piani: lontano, medio, vicino all'occhio; salgono in colonne, non a caso
        float pi=floor(s.w*3.); float z=mix(-5.,4.2,pi/2.); float col=floor(s.x*5.);
        float al=mix(1.5,.62,pi/2.)*uH; float y=mod(s.y*al*1.3+uT*(.35+.5*s.z)*(.7+pi*.3)+uScorri*(1.+pi*.6),al*1.3)-al*.65;
        float x=(ha(col+pi*7.)-.5)*uW*mix(1.45,.62,pi/2.)+(s.x*5.-col-.5)*.9+sin(uT*1.6+s.w*40.)*.07*(1.+pi*.4)+sin(y*1.1+col)*.22;
        vec3 q=vec3(x,y,z); vec2 d=q.xy-uP.xy; q.xy+=normalize(d+1e-4)*exp(-dot(d,d)*1.4)*.7*uP.z;
        float raggio=mix(.012,.062,pow(s.z,3.))*(1.+pi*.12); vA=mix(.5,.95,s.z)*(pi>1.5?.62:1.);` : /* glsl */`
        float z=mix(-6.,5.,s.w); float al=uH*1.6*(CZ_-z)/CZ_; float y=al*.5-mod(s.y*al+uT*(.05+.09*s.z)-uScorri*.9,al);
        vec3 q=vec3((s.x-.5)*uW*1.5*(CZ_-z)/CZ_+sin(uT*.3+s.z*30.)*.18,y,z); vec2 d=q.xy-uTor.xy; q.xy+=normalize(d+1e-4)*exp(-dot(d,d)*2.)*.16*uBuio;
        float raggio=.008+.020*s.z*s.z; float t=torcia(q.xy); vA=mix(.26,.035+1.15*t+.35*impulso(q.xy),uBuio)*(.35+.65*s.z);`}
        vS=s.z; vec4 mv=modelViewMatrix*vec4(q,1.); vP=q.xy; gl_Position=projectionMatrix*mv;
        gl_PointSize=max(1.4,raggio*2.*uDpr*projectionMatrix[1][1]*.5/-mv.z); }`.replace(/CZ_/g, CZ.toFixed(1)),
    fragmentShader: bolle ? /* glsl */`varying float vA,vS; varying vec2 vP; uniform float uA;
      void main(){ vec2 p=gl_PointCoord*2.-1.; p.y=-p.y; p.x*=1.+.06*sin(uT*5.+vS*50.); float r=length(p); if(r>1.) discard;
        float bordo=smoothstep(.62,.95,r)*smoothstep(1.,.93,r); float alto=smoothstep(-.4,1.,p.y);
        float lucc=smoothstep(.26,.05,distance(p,vec2(-.36,.42)))+.5*smoothstep(.13,.03,distance(p,vec2(.40,-.46)));
        float a=(bordo*(.25+.75*alto)+lucc*.95+.07)*vA*uA; gl_FragColor=vec4(vec3(.82,.96,1.)*a,a*.85); }`
      : /* glsl */`varying float vA,vS; varying vec2 vP; uniform float uA;
      void main(){ float r=length(gl_PointCoord-.5)*2.; float a=smoothstep(1.,.1,r)*vA*uA; gl_FragColor=vec4(vec3(.72,.88,1.)*a,a*.5); }`,
  }));
  m.frustumCulled = false; m.renderOrder = bolle ? 60 : 50; m.userData.u = u;
  return m;
}

/* ------------------------------------------------------------------ pesci: corpo compresso, pinne, coda biforcuta */
function geoPesce(alto = 1) {
  const pos = [], nor = [], idx = [], N = 14, R = 8;
  const pr = (t) => alto * (0.155 * Math.pow(Math.sin(Math.PI * Math.pow(clamp(t * 0.955 + 0.02), 0.60)), 1.02) + 0.010);
  for (let i = 0; i <= N; i++) {
    const t = i / N, h = pr(t), w = h * 0.42;
    for (let j = 0; j < R; j++) { const a = (j / R) * 6.2832; pos.push(0.5 - t * 0.84, Math.cos(a) * h, Math.sin(a) * w); nor.push(0.15 * (0.5 - t), Math.cos(a) * 0.55, Math.sin(a)); }
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < R; j++) { const a = i * R + j, b = i * R + (j + 1) % R; idx.push(a, b, a + R, b, b + R, a + R); }
  const tri = (...v) => { const k = pos.length / 3; v.forEach(([x, y]) => { pos.push(x, y * alto, 0); nor.push(0, 0.3, 0.9); }); idx.push(k, k + 1, k + 2); };
  tri([-0.30, 0.02], [-0.60, 0.19], [-0.405, 0.022]); tri([-0.30, -0.02], [-0.405, -0.022], [-0.60, -0.19]); tri([-0.30, 0.02], [-0.415, 0.0], [-0.30, -0.02]); tri([-0.36, 0.03], [-0.415, 0.0], [-0.36, -0.03]);
  tri([0.16, 0.12], [0.06, 0.20], [-0.02, 0.12]); tri([0.08, 0.13], [-0.06, 0.185], [-0.22, 0.05]); tri([-0.02, -0.11], [-0.17, -0.175], [-0.22, -0.05]); tri([0.16, -0.12], [0.02, -0.21], [0.08, -0.12]);
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx);
  return g;
}
function banco(n, tipo) { // tipo: 'rosa' (castagnole sulla barriera) | 'lanterna' (abisso)
  const g = geoPesce(tipo === 'rosa' ? 0.98 : 0.92), s = new Float32Array(n * 4);
  for (let i = 0; i < n * 4; i++) s[i] = Math.random();
  g.setAttribute('s', new THREE.InstancedBufferAttribute(s, 4)); g.instanceCount = n;
  const u = { uO: { value: new THREE.Vector3() }, uC: { value: new THREE.Vector4(0, 0, 4, 1.4) }, uG: { value: 0.3 }, uE: { value: 0 }, uF: { value: new THREE.Color() } };
  const rosa = tipo === 'rosa';
  const m = new THREE.Mesh(g, mat({
    ...PIENO, side: THREE.DoubleSide, depthTest: true, depthWrite: true, uniforms: u,
    vertexShader: /* glsl */`attribute vec4 s; varying vec3 vN,vL; varying vec2 vP; varying float vZ,vS; uniform vec3 uO; uniform vec4 uC; uniform float uG;
      vec3 via(float t){ ${rosa ? /* glsl */`
        // stazionano controcorrente: poca strada, piccoli scarti
        return vec3(uC.x+(s.x-.5)*uC.z+sin(t*.22+s.y*20.)*.35+sin(t*.6+s.z*9.)*.08, uC.y+(s.y-.5)*uC.w+sin(t*.31+s.x*17.)*.18, (s.z-.5)*3.4);` : /* glsl */`
        // un nastro di pesci che attraversa la scena e ondeggia
        float k=fract(s.x+t*.016); float L=uC.z; float x=(k-.5)*L; float o=sin(k*9.+t*.25)*.42+sin(k*4.-t*.17)*.5;
        return vec3(uC.x+x, uC.y+o+(s.y-.5)*uC.w*(.5+.5*sin(k*3.14)), (s.z-.5)*2.6);`} }
      void main(){ float t=uT*${rosa ? '1.' : '1.'}; vec3 a=via(t),b=via(t+.12); vec3 f=b-a; ${rosa ? 'f.x=-abs(f.x)-.02; f.y*=.5;' : ''} 
        ${rosa ? 'vec2 e=a.xy+uO.xy-uTor.xy; float sp=exp(-dot(e,e)*.8)*.5*uTor.z;' : 'vec2 e=a.xy+uO.xy-uTor.xy; float sp=exp(-dot(e,e)*.42)*1.25*uTor.z; f.xy+=normalize(e+1e-4)*sp*.09;'}
        a.xy+=normalize(e+1e-4)*sp; f=normalize(f+vec3(1e-4,0.,(s.w-.5)*.03));
        vec3 r=normalize(cross(f,vec3(0,1,0))); vec3 up=cross(r,f); vec3 p=position; float c=.5-p.x;
        p.z+=sin(c*5.2-t*(${rosa ? '7.' : '8.5'}+s.w*3.)+s.x*40.)*.085*c*c;
        float g=uG*(.7+.6*s.w); vec3 q=a+(f*p.x+up*p.y+r*p.z)*g+uO; vN=f*normal.x+up*normal.y+r*normal.z; vL=position; vP=q.xy; vS=s.y;
        vec4 mv=modelViewMatrix*vec4(q,1.); vZ=-mv.z; gl_Position=projectionMatrix*mv; }`,
    fragmentShader: /* glsl */`varying vec3 vN,vL; varying vec2 vP; varying float vZ,vS; uniform float uE; uniform vec3 uF;
      void main(){ vec3 n=normalize(vN); float su=n.y*.5+.5; ${rosa ? /* glsl */`
        float t=torcia(vP); vec3 vero=mix(vec3(1.,.52,.42),vec3(.93,.30,.36),su)*(.55+.6*su); vero=mix(vero,vec3(1.,.80,.36),smoothstep(-.30,-.5,vL.x)*.8);
        vec3 spento=mix(vec3(.10,.17,.36),vec3(.20,.34,.60),su); float occ=smoothstep(.028,.020,distance(vL.xy,vec2(.40,.028)));
        vec3 c=mix(spento,vero*1.25,clamp(t*1.5,0.,1.)); c=mix(c,vec3(.02),occ); c=mix(c,uF,smoothstep(8.6,12.5,vZ)*.75); gl_FragColor=vec4(c,1.);` : /* glsl */`
        float t=torcia(vP)+.35*uE; float arg=pow(clamp(1.-abs(n.y),0.,1.),2.); vec3 c=vec3(.006,.014,.03)+(vec3(.10,.17,.22)+vec3(.45,.66,.75)*arg)*t*.85*(.4+.6*su);
        float occ=smoothstep(.034,.024,distance(vL.xy,vec2(.40,.02))); c=mix(c,vec3(.0),occ*.8); c+=vec3(.5,.8,.9)*smoothstep(.013,.006,distance(vL.xy,vec2(.408,.028)))*t;
        // fotofori: due file di puntini azzurri lungo il ventre
        vec2 q=vec2((vL.x+.36)*19.,(vL.y+.052)*30.); vec2 id=floor(q); vec2 fq=fract(q)-.5; float fila=step(-1.5,id.y)*step(id.y,.5)*step(0.,id.x)*step(id.x,14.);
        float e=.16+uE*2.4+impulso(vP)*3.2+t*.8; float ondo=.55+.45*sin(uT*3.+vS*30.-id.x*.5);
        c+=vec3(.32,.78,1.)*fila*smoothstep(.36,.05,length(fq))*e*ondo; gl_FragColor=vec4(c,1.);`} }`,
  }));
  m.frustumCulled = false; m.userData.u = u;
  return m;
}

/* ------------------------------------------------------------------ nastri di luce: tentacoli, filamenti, braccia */
function nastri({ n, seg = 28, via, spesso, frag, uniforms = {}, blend = LUCE }) {
  const a = [], ix = [];
  for (let i = 0; i < n; i++) for (let j = 0; j <= seg; j++) {
    a.push(j / seg, -1, i, j / seg, 1, i);
    if (j < seg) { const k = (i * (seg + 1) + j) * 2; ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); g.setIndex(ix);
  const m = new THREE.Mesh(g, mat({
    ...blend, side: THREE.DoubleSide, uniforms,
    vertexShader: /* glsl */`varying float vU,vL,vI; varying vec2 vP; ${via}
      void main(){ float u=position.x,id=position.z; vec3 a=via(u,id),b=via(u+.012,id); vec4 A=modelViewMatrix*vec4(a,1.),B=modelViewMatrix*vec4(b,1.);
        vP=(modelMatrix*vec4(a,1.)).xy; vec2 d=normalize(B.xy-A.xy+vec2(1e-6,0.)); float w=${spesso}; A.xy+=vec2(-d.y,d.x)*position.y*w; vU=u; vL=position.y; vI=id; gl_Position=projectionMatrix*A; }`,
    fragmentShader: /* glsl */`varying float vU,vL,vI; varying vec2 vP; ${frag}`,
  }));
  m.frustumCulled = false;
  return m;
}
const alone = (col) => {
  const u = { uE: { value: 0 }, uCol: { value: new THREE.Color(col) } };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat({ ...LUCE, uniforms: u, vertexShader: 'varying vec2 v; void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec2 v; uniform float uE; uniform vec3 uCol; void main(){ float r=length(v); float g=pow(max(1.-r,0.),3.2)*.55+.5*exp(-r*r*70.); gl_FragColor=vec4(uCol*g*uE,g*uE*.2); }' }));
  m.userData.u = u; return m;
};

/* ------------------------------------------------------------------ medusa a corona (Atolla) */
function medusa() {
  const G = new THREE.Group(), u = { uE: { value: 0 }, uK: { value: 0 } };
  const K = /* glsl */`uniform float uK; vec3 campana(float v,float a){ float k=uK; float solco=exp(-pow((v-.66)*17.,2.)); 
      float r=sin(v*1.50)*(1.-.20*k*v)-solco*.05; float y=cos(v*1.62)*.60-.05-solco*.045-.16*k*v*v;
      float lb=smoothstep(.80,1.,v); r+=lb*.075*abs(sin(a*10.)); y-=lb*(.05+.09*abs(sin(a*10.)))*(1.-.4*k); return vec3(cos(a)*r,y,sin(a)*r); }`;
  const g = new THREE.PlaneGeometry(1, 1, 120, 44);
  const cupola = new THREE.Mesh(g, mat({
    ...LUCE, side: THREE.DoubleSide, uniforms: u,
    vertexShader: K + /* glsl */`varying vec3 vN; varying vec2 vV,vP; void main(){ float a=uv.x*6.28318,v=uv.y; vec3 p=campana(v,a),dv=campana(v+.01,a)-p,da=campana(v,a+.01)-p; 
      vN=normalize(normalMatrix*cross(da,dv)); vV=vec2(a,v); vP=(modelMatrix*vec4(p,1.)).xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
    fragmentShader: /* glsl */`varying vec3 vN; varying vec2 vV,vP; uniform float uE; void main(){ float a=vV.x,v=vV.y; float f=pow(1.-abs(normalize(vN).z),1.9); float t=torcia(vP); float im=impulso(vP); float e=uE+im;
      float coste=pow(abs(cos(a*10.)),26.)*smoothstep(.10,.5,v)*.42+pow(abs(cos(a*5.)),60.)*.2; float solco=exp(-pow((v-.66)*30.,2.)); float bordo=smoothstep(.94,1.,v);
      // sotto la torcia e' rosso scuro; da sola fa una corona blu che gira
      vec3 c=vec3(.75,.085,.075)*(t*.95+.05)*(.16+f*.95+coste*.55+solco*.35);
      c+=vec3(.95,.45,.35)*bordo*t*.5; c+=vec3(.05,.22,.42)*(f*.42+bordo*.35)*(.32+e*.75);
      float giro=pow(.5+.5*sin(a*2.-uT*4.6),5.); float punti=pow(abs(cos(a*10.)),9.)*exp(-pow((v-.80)*15.,2.));
      c+=vec3(.25,.72,1.)*(punti*(.16+e*(.55+2.6*giro))+exp(-pow((v-.80)*9.,2.))*giro*e*.55+coste*e*.32*giro);
      gl_FragColor=vec4(c,dot(c,vec3(.1))); }`,
  }));
  const stomaco = new THREE.Mesh(new THREE.SphereGeometry(0.34, 24, 16), mat({ ...LUCE, uniforms: u,
    vertexShader: 'varying vec3 vN; varying vec2 vP; void main(){ vN=normalize(normalMatrix*normal); vec3 p=position*vec3(1.,.62,1.)+vec3(0.,.12,0.); vP=(modelMatrix*vec4(p,1.)).xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }',
    fragmentShader: 'varying vec3 vN; varying vec2 vP; uniform float uE; void main(){ float z=max(normalize(vN).z,0.); vec3 c=vec3(.62,.04,.05)*z*(torcia(vP)*1.1+.05+.16*uE); gl_FragColor=vec4(c,.0); }' }));
  const tent = nastri({ n: 23, seg: 36, uniforms: u,
    via: K + /* glsl */`vec3 via(float u,float id){ float a=(id+.5)/22.*6.28318; float lungo=step(21.5,id); if(lungo>.5) a=1.1; vec3 o=campana(.95,a); vec3 d=normalize(vec3(cos(a),0.,sin(a)));
        float L=mix(1.25+.55*ha(id),4.6,lungo); float s=u*L; vec3 p=o+d*(sin(min(s*1.5,1.57))*.24*(1.-.35*uK))+vec3(0.,-s,0.); float am=.02+.12*u*L*.45; 
        p.x+=sin(s*2.6-uT*1.5+id*1.7)*am; p.z+=cos(s*2.1-uT*1.2+id*2.3)*am; return p; }`,
    spesso: 'mix(.024,.006,u)*(id>21.5?1.25:1.)',
    frag: /* glsl */`uniform float uE; void main(){ float b=1.-vL*vL; float t=torcia(vP); float e=uE+impulso(vP); float on=pow(.5+.5*sin(vU*16.-uT*5.-vI*.6),6.);
      vec3 c=vec3(.85,.20,.16)*t*.85+vec3(.10,.32,.55)*(.16+e*.45)+vec3(.35,.8,1.)*on*e*1.2; gl_FragColor=vec4(c*b*(1.-vU*.85),0.); }` });
  const al = alone(0x2a8cff); al.scale.setScalar(4.6); al.position.y = -0.1;
  G.add(al, stomaco, cupola, tent);
  G.userData = { u, tick(t, vel) { const f = (t * (0.42 + vel * 0.25)) % 1; u.uK.value = f < 0.28 ? ss(0, 0.28, f) : 1 - ss(0.28, 1, f); al.userData.u.uE.value = 0.05 + u.uE.value * 0.55; } };
  return G;
}

/* ------------------------------------------------------------------ sifonoforo: una spirale di colonie */
function sifonoforo(mob) {
  const G = new THREE.Group(), u = { uE: { value: 0 }, uQ: { value: 0.5 }, uFase: { value: 9 } };
  const S = /* glsl */`uniform float uFase; vec3 S(float u){ float a=2.55-u*7.4; float r=mix(1.30,.42,u)*(1.+.035*sin(u*22.-uT*.9)); return vec3(cos(a)*r*1.22+.02*sin(u*30.+uT),sin(a)*r+.05*sin(u*13.-uT*.7),sin(a*1.3+uT*.2)*.35); }`;
  const ONDA = /* glsl */`uniform float uE,uQ,uFase; float onda(float u){ float d=abs(u-uQ); return exp(-pow((d-uFase*.55)*7.,2.))*exp(-uFase*.55); }`;
  const stelo = nastri({ n: 1, seg: 220, uniforms: u, via: S + 'vec3 via(float u,float id){return S(u);}', spesso: '.021*smoothstep(0.,.02,u)*(1.-.5*u)',
    frag: ONDA + /* glsl */`void main(){ float b=1.-vL*vL; float t=torcia(vP),im=impulso(vP); float n=pow(abs(sin(vU*190.)),6.); vec3 c=vec3(1.,.55,.40)*t*.7+vec3(.15,.55,.9)*(.17+.55*uE+.75*im)*(.35+n)+vec3(.40,.85,1.)*onda(vU)*2.2; gl_FragColor=vec4(c*b,0.); }` });
  const nt = mob ? 60 : 104;
  const tent = nastri({ n: nt, seg: 22, uniforms: u,
    via: S + `vec3 via(float u,float id){ float k=(id+.5)/${nt}.; k=.13+k*.87; vec3 o=S(k); float L=(.42+1.05*ha(id)*ha(id+9.))*(1.-.30*k); float s=u*L; vec3 p=o+vec3(sin(s*5.-uT*1.1+id)*.05*u-.10*u*u,-s,cos(s*4.-uT+id)*.05*u); return p; }`,
    spesso: '.0072*(1.-.4*u)',
    frag: ONDA + /* glsl */`void main(){ float b=1.-vL*vL; float k=.13+(vI+.5)/${nt}.*.87; float t=torcia(vP),im=impulso(vP); float pt=pow(abs(sin(vU*28.+vI)),18.)*step(.25,vU); float o=onda(k);
      vec3 c=vec3(1.,.55,.42)*t*(.42+pt*1.3)+vec3(.20,.66,1.)*((.10+.42*uE+im)*(.5+pt*1.8)+o*(1.+pt*3.)); gl_FragColor=vec4(c*b*(1.-vU*.75),0.); }` });
  // campane natatorie e brattee: quadretti orientati, disegnati nello shader
  const nb = 26 + (mob ? 40 : 66), g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute('i', new THREE.InstancedBufferAttribute(Float32Array.from({ length: nb }, (_, i) => i), 1)); g.instanceCount = nb;
  const camp = new THREE.Mesh(g, mat({ ...LUCE, side: THREE.DoubleSide, uniforms: u,
    vertexShader: S + /* glsl */`attribute float i; varying vec2 v,vP; varying float vK,vB; void main(){ float nu=step(i,25.5); float k=nu>.5?.004+floor(i*.5)*.0082:.13+(i-26.)/${nb - 26}.*.86; vec3 o=S(k),q=S(k+.004); vec2 d=normalize(q.xy-o.xy); vec2 n=vec2(-d.y,d.x)*(mod(i,2.)*2.-1.);
      float pu=.5+.5*sin(uT*2.4-floor(i*.5)*.5); float g=nu>.5?mix(.085,.11,pu)*smoothstep(-1.,5.,i):.040+.022*ha(i); vec2 ax=normalize(n-d*.35); vec2 ay=vec2(-ax.y,ax.x); vec2 l=(ax*(position.x+1.)+ay*position.y*.72)*g; o.xy+=l; v=position.xy; vK=k; vB=nu; vP=(modelMatrix*vec4(o,1.)).xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(o,1.); }`,
    fragmentShader: ONDA + /* glsl */`varying vec2 v,vP; varying float vK,vB; void main(){ float w=mix(.35,1.,smoothstep(-1.,.1,v.x)); float r=length(vec2(v.x,v.y/w)); if(r>1.) discard; float f=smoothstep(1.,.80,r)*(.16+.34*r*r*r+.30*smoothstep(-.6,1.,v.x)); float in_=vB*smoothstep(.30,.05,length((v-vec2(.35,0.))/vec2(1.,.6)))*.35;
      float t=torcia(vP),im=impulso(vP); vec3 c=(f+in_)*(vec3(1.,.80,.72)*t*.60+vec3(.14,.52,.92)*(.18+.58*uE+.85*im+1.9*onda(vK))); gl_FragColor=vec4(c,0.); }` }));
  camp.frustumCulled = false; const al = alone(0x1f7fd8); al.scale.set(5, 4.4, 1);
  G.add(al, tent, stelo, camp);
  G.userData = { u, S: (k, t) => { const a = 2.55 - k * 7.4, r = lerp(1.3, 0.42, k); return [Math.cos(a) * r * 1.22, Math.sin(a) * r]; }, tick(t, dt) { u.uFase.value = Math.min(9, u.uFase.value + dt * 0.9); al.userData.u.uE.value = 0.05 + u.uE.value * 0.28; } };
  return G;
}

/* ------------------------------------------------------------------ rana e calamaro: rilievi illuminati dal vivo */
function rilievo({ tn, tm, extra, vert = '', uniforms }) {
  return new THREE.Mesh(new THREE.PlaneGeometry(2, 2, 28, 14), mat({
    ...PIENO, uniforms: { ...uniforms, tN: { value: tn }, tM: { value: tm } },
    vertexShader: /* glsl */`varying vec2 v; varying vec3 vP; void main(){ v=uv; vec3 p=position; ${vert} vec4 w=modelMatrix*vec4(p,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: /* glsl */`varying vec2 v; varying vec3 vP; uniform sampler2D tN,tM; uniform float uE,uG,uRot; ${extra}`,
  }));
}
function rana(tn, tm) {
  const G = new THREE.Group(), u = { uE: { value: 0 }, uG: { value: 1 }, uRot: { value: 0 }, uEs: { value: new THREE.Vector3() }, uVis: { value: 0 } };
  const ex = -0.5486, ey = 0.592; // esca nel quadro [-1,1]
  const corpo = rilievo({ tn, tm, uniforms: u, vert: 'float k=smoothstep(.0,1.,p.x); p.y+=sin(uT*1.5-p.x*2.6)*.035*k; p.x+=sin(uT*1.5-p.x*2.)*.012*k;',
    extra: /* glsl */`uniform vec3 uEs; uniform float uVis; void main(){ vec4 N=texture2D(tN,v); if(N.a<.02) discard; vec3 m=texture2D(tM,v).rgb; vec3 n=normalize(N.rgb*2.-1.); float id=m.b*5.; float ao=m.g*m.g;
      vec3 P=vec3(vP.xy,(m.r-.5)*1.8*uG); float dente=smoothstep(3.6,3.9,id)*(1.-smoothstep(4.2,4.5,id)); float occhio=smoothstep(2.6,2.9,id)*(1.-smoothstep(3.1,3.4,id)); float pinna=smoothstep(1.4,1.8,id)*(1.-smoothstep(2.2,2.5,id));
      vec3 al=mix(vec3(.175,.105,.082),vec3(.10,.07,.07),no(v*46.)); al=mix(al,vec3(.78,.86,.86),dente); al=mix(al,vec3(.02,.03,.04),occhio);
      vec3 Le=uEs-P; float d2=dot(Le,Le)/(uG*uG); Le=normalize(Le); float de=max(dot(n,Le)*.82+.18,0.)/(1.+d2*5.2); vec3 V=vec3(0,0,1);
      vec3 ce=vec3(.30,.86,1.)*(uE*4.2+.42); vec3 c=al*ce*de*ao*2.1; c+=ce*pow(max(dot(n,normalize(Le+V)),0.),mix(26.,70.,dente+occhio))*ao*.34/(1.+d2*3.2);
      vec3 T=vec3(uTor.xy,1.9); vec3 Lt=normalize(T-P); float t=torcia(P.xy); c+=al*vec3(1.05,1.,.92)*max(dot(n,Lt),0.)*t*ao*3.4; c+=vec3(.75,.9,1.)*pow(max(dot(n,normalize(Lt+V)),0.),30.)*t*ao*.30;
      float im=impulso(P.xy); float r=pow(1.-n.z,2.6); c+=vec3(.05,.24,.44)*r*(.07+1.5*im+.16*uE)*ao; c+=al*vec3(.35,.75,1.)*im*(.35+.65*max(n.y,0.))*ao*2.4; c+=vec3(.30,.7,1.)*pinna*im*.10;
      c+=vec3(.6,.9,1.)*occhio*pow(max(n.y*.6+n.z*.6-n.x*.4,0.),20.)*(t+uE*.4);
      c+=smoothstep(4.6,4.9,id)*vec3(.55,.97,1.)*(.55+uE*1.8); gl_FragColor=vec4(c*N.a,N.a); }` });
  const al = alone(0x3fc8ff); al.scale.setScalar(1.7); al.position.set(ex, ey, 0.05);
  const fili = nastri({ n: 7, seg: 20, uniforms: u, via: `vec3 via(float u,float id){ float a=1.9+id*.38; float L=.14+.10*ha(id); vec3 o=vec3(${ex},${ey},.06); return o+vec3(cos(a)*u*L+sin(u*5.-uT*2.+id)*.02*u,sin(a)*u*L+cos(u*4.-uT*1.6+id*2.)*.02*u,0.); }`, spesso: '.0055*(1.-.6*u)',
    frag: 'uniform float uE; void main(){ float b=1.-vL*vL; gl_FragColor=vec4(vec3(.35,.88,1.)*b*(.25+uE*1.1)*(1.-vU*.6),0.); }' });
  G.add(corpo, al, fili);
  G.userData = { u, tick(t) { const s = G.scale.x; u.uG.value = s; u.uEs.value.set(G.position.x + ex * s, G.position.y + ey * s, 0.42 * s); al.userData.u.uE.value = 0.32 + u.uE.value * 1.15 + Math.sin(t * 2.3) * 0.04; } };
  return G;
}
function calamaro(tn, tm, seme) {
  const G = new THREE.Group(), u = { uE: { value: 0 }, uG: { value: 1 }, uRot: { value: 0 }, uSe: { value: seme }, uV: { value: 0 } };
  const corpo = rilievo({ tn, tm, uniforms: u, vert: 'float k=smoothstep(.15,.9,p.x); p.y+=sin(uT*3.+p.x*3.)*.02*k;',
    extra: /* glsl */`uniform float uSe,uV; void main(){ vec4 N=texture2D(tN,v); if(N.a<.02) discard; vec3 m=texture2D(tM,v).rgb; vec3 n=normalize(N.rgb*2.-1.); float cr=cos(uRot),sr=sin(uRot); n.xy=mat2(cr,sr,-sr,cr)*n.xy; float id=m.b*5.,ao=m.g; vec2 P=vP.xy;
      float occhio=smoothstep(2.6,2.9,id); float t=torcia(P),im=impulso(P),e=uE+im; float cro=smoothstep(.62,.80,no(v*62.+uSe))*.8; vec3 al=mix(vec3(.62,.24,.20),vec3(.30,.05,.07),cro); al=mix(al,vec3(.03,.05,.07),occhio);
      vec3 L=normalize(vec3(uTor.xy-P,1.5)); vec3 c=al*(max(dot(n,L),0.)*t*1.9+.03)*ao; float r=pow(1.-n.z,1.7); c+=vec3(.14,.50,.95)*r*(.10+.8*e)*ao; c+=vec3(.8,.95,1.)*pow(max(dot(n,normalize(L+vec3(0,0,1))),0.),40.)*t*.5;
      // fotofori: centinaia di puntini blu
      vec2 q=v*58.; vec2 iq=floor(q); vec2 of=vec2(ha2(iq+uSe),ha2(iq+uSe+7.))*.6-.3; float on=step(.60,ha2(iq+3.1)); float p=smoothstep(.26,.02,length(fract(q)-.5-of))*on*(1.-occhio); float sc=.5+.5*sin(uT*(3.+4.*ha2(iq))+ha2(iq)*40.);
      c+=vec3(.22,.62,1.)*p*(.14+e*2.6*sc+t*.25)*ao; c+=vec3(.4,.8,1.)*occhio*r*(e+.2); gl_FragColor=vec4(c*N.a,N.a); }` });
  const br = nastri({ n: 10, seg: 22, uniforms: u, blend: LUCE,
    via: /* glsl */`uniform float uV; vec3 via(float u,float id){ float lu=step(7.5,id); float k=lu>.5?(id-8.)*2.-1.:(id/7.)*2.-1.; float L=lu>.5?.86:.44+.08*ha(id); vec3 o=vec3(-.62,-.045+k*.055,0.); float ap=mix(.24,.05,uV)*k; float s=u*L; return o+vec3(-s*cos(ap*1.6),s*ap*(1.+u)+sin(s*7.-uT*2.6+id*1.3)*.035*u*(1.-uV*.7)-.02*u,0.); }`,
    spesso: '(id>7.5?mix(.010,.007,u)+.016*smoothstep(.80,.93,u)*smoothstep(1.02,.95,u):mix(.021,.003,u))',
    frag: /* glsl */`uniform float uE; void main(){ float b=1.-vL*vL; float t=torcia(vP),e=uE+impulso(vP); float pt=pow(abs(sin(vU*34.+vI)),14.); float cima=smoothstep(.86,.97,vU)*step(vI,2.5); vec3 c=vec3(.80,.28,.24)*t*.6+vec3(.10,.34,.70)*(.14+e*.5)+vec3(.35,.8,1.)*(pt*e*1.1+cima*(.35+e*3.)); gl_FragColor=vec4(c*b,0.); }` });
  G.add(br, corpo);
  G.userData = { u, tick() { u.uG.value = G.scale.x; u.uRot.value = G.rotation.z; } };
  return G;
}

/* ------------------------------------------------------------------ barriera: roccia e gorgonie su piu' piani */
function barriera(tex, mob) {
  const G = new THREE.Group(), [r, a, b, c] = tex;
  const piano = (t, { x, y, z, s, rot = 0, sx = 1, neb = 0, sf = 0, base = false }, ordine) => {
    const u = { tX: { value: t }, uNeb: { value: neb }, uF: { value: colF }, uSf: { value: sf } };
    const g = new THREE.PlaneGeometry(1, 1, 1, base ? 1 : 10); if (!base) g.translate(0, 0.5, 0);
    const m = new THREE.Mesh(g, mat({ ...PIENO, uniforms: u,
      vertexShader: `varying vec2 v,vP; void main(){ v=uv; vec3 p=position; ${base ? '' : 'float k=uv.y*uv.y; p.x+=(sin(uT*.55+' + (x * 1.7).toFixed(2) + ')*.045+sin(uT*1.3+uv.y*3.)*.008)*k;'} vec4 w=modelMatrix*vec4(p,1.); vP=w.xy; gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: /* glsl */`varying vec2 v,vP; uniform sampler2D tX; uniform float uNeb,uSf; uniform vec3 uF; void main(){ vec4 t=texture2D(tX,v,uSf); ${base ? 't.a*=smoothstep(.0,.15,v.y)*smoothstep(1.,.88,v.y);' : ''} if(t.a<.01) discard; float lu=dot(t.rgb,vec3(.35,.5,.15)); 
        // senza luce il rosso diventa blu ardesia; sotto la torcia tornano i colori veri
        vec3 sp=mix(vec3(.012,.035,.13),vec3(.20,.42,.80),lu*1.05); float k=clamp(torcia(vP)*1.35,0.,1.); vec3 c=mix(sp,t.rgb*vec3(1.06,1.0,1.0)+.012,k); c=mix(c,uF,uNeb*(1.-k*.55)); gl_FragColor=vec4(c*t.a,t.a); }` }));
    m.position.set(x, y, z); m.scale.set(s * sx, s, 1); m.rotation.z = rot; m.renderOrder = ordine; G.add(m); return m;
  };
  const colF = new THREE.Color(); G.userData.colF = colF;
  G.userData.disponi = (W) => {
    while (G.children.length) { const m = G.children.pop(); m.geometry.dispose(); m.material.dispose(); m.parent = null; }
    const k = mob ? 0.62 : 1, X = W / 2;
    if (mob) {
      piano(r, { x: X + 0.2, y: 0.9, z: -6, s: 12, neb: 0.8, sf: 3, base: true }, 1);
      piano(b, { x: X * 0.1, y: -0.6, z: -4, s: 4.0, rot: 0.25, neb: 0.62, sf: 1.5 }, 2);
      piano(r, { x: X + 0.55, y: 0.4, z: -1.6, s: 7.4, neb: 0.22, base: true }, 3);
      piano(a, { x: X * 0.72, y: -0.3, z: -0.6, s: 3.7, rot: 0.5, neb: 0.1 }, 4);
      piano(c, { x: X * 1.0, y: 1.25, z: -0.2, s: 2.7, rot: 0.85, sx: -1, neb: 0.04 }, 5);
      piano(b, { x: X * 0.2, y: -1.5, z: 0.6, s: 2.5, rot: 0.16, neb: 0 }, 6);
      return;
    }
    piano(r, { x: X * 0.66, y: 1.2, z: -8, s: 19, neb: 0.84, sf: 3, base: true }, 1);
    piano(c, { x: X * 0.20, y: -2.2, z: -6, s: 5.6, rot: 0.16, neb: 0.72, sf: 2 }, 2);
    piano(a, { x: X * 0.72, y: 0.2, z: -5, s: 6.0, rot: 0.42, neb: 0.66, sf: 1.5 }, 2);
    piano(r, { x: X * 0.98, y: -0.2, z: -1.8, s: 10.4, neb: 0.2, base: true }, 3);
    piano(b, { x: X * 0.42, y: -3.0, z: -1.2, s: 4.7, rot: 0.34, neb: 0.12 }, 4);
    piano(a, { x: X * 0.66, y: -1.35, z: -0.8, s: 4.9, rot: 0.52, sx: -1, neb: 0.07 }, 5);
    piano(c, { x: X * 0.90, y: 0.55, z: -0.4, s: 4.0, rot: 0.66, neb: 0.03 }, 6);
    piano(b, { x: X * 0.98, y: -2.7, z: 0.9, s: 3.5, rot: 0.5, sx: -1, neb: 0 }, 8);
    piano(a, { x: X * 0.30, y: -4.6, z: 3.4, s: 3.0, rot: -0.1, neb: 0.1, sf: 3.4 }, 9);
  };
  return G;
}

/* ================================================================== regia del canvas */
export async function mondo(el, avanza = () => {}) {
  const mob = isMobile;
  const stage = createStage({ canvas: el, fov: FOV, cameraPosition: [0, 0, CZ], toneMapping: THREE.NoToneMapping });
  const { scene, camera, renderer } = stage;
  const nomi = ['rana-n', 'rana-m', 'calamaro-n', 'calamaro-m', 'roccia', 'gorgonia-1', 'gorgonia-2', 'gorgonia-3'];
  const T = {};
  await Promise.all(nomi.map((n) => loadTexture(`media/${n}.webp`, { srgb: false }).then((t) => { if (t) { t.premultiplyAlpha = false; t.anisotropy = 4; } T[n] = t; avanza(); })));

  const H2O = acqua(), bolle = punti(mob ? 60 : 150, 'bolle'), neve = punti(mob ? 220 : 620, 'neve'); scene.add(H2O, bolle, neve);
  const parete = barriera([T.roccia, T['gorgonia-1'], T['gorgonia-2'], T['gorgonia-3']], mob); scene.add(parete);
  const rosa = banco(mob ? 26 : 64, 'rosa'); rosa.renderOrder = 7; rosa.userData.u.uG.value = mob ? 0.23 : 0.29; scene.add(rosa);
  const abisso = new THREE.Group(); scene.add(abisso);
  const lant = banco(mob ? 60 : 150, 'lanterna'); lant.renderOrder = 10; scene.add(lant);
  const A = {
    lanterna: { g: lant, u: lant.userData.u },
    sifonoforo: { g: sifonoforo(mob) }, medusa: { g: medusa() }, rana: { g: rana(T['rana-n'], T['rana-m']) },
  };
  const piccole = [medusa(), medusa()], cal = Array.from({ length: mob ? 4 : 6 }, (_, i) => calamaro(T['calamaro-n'], T['calamaro-m'], i * 3.7));
  A.calamari = { g: cal[0] };
  const ordina = (g, o) => g.traverse((m) => { m.renderOrder = o; });
  piccole.forEach((g) => { ordina(g, 9); abisso.add(g); });
  [['sifonoforo', 11], ['medusa', 13], ['rana', 15]].forEach(([k, o]) => { const g = A[k].g; g.children.forEach((m, i) => { m.renderOrder = o + i * 0.1; }); A[k].u = g.userData.u; abisso.add(g); });
  cal.forEach((g, i) => { g.children.forEach((m, j) => { m.renderOrder = 17 + i * 0.2 + j * 0.1; }); abisso.add(g); });

  let W = 10; const V = new THREE.Vector2();
  const casa = {};
  const disponi = () => {
    W = H * camera.aspect; U.uW.value = W; renderer.getDrawingBufferSize(V); U.uDpr.value = V.y; U.uTr.value = mob ? 1.05 : 1.55;
    parete.userData.disponi(W);
    const P = mob
      ? { lanterna: [0, 0.35], sifonoforo: [0.62, 1.15, 0.62], medusa: [-0.85, 0.72, 0.44], rana: [0.42, -0.72, 1.12], calamari: [-0.70, -0.72, 0.36] }
      : { lanterna: [W * 0.02, -0.55], sifonoforo: [W * 0.27, 1.55, 1.12], medusa: [-W * 0.035, 1.05, 0.80], rana: [W * 0.28, -1.15, 2.05], calamari: [-W * 0.03, -1.35, 0.62] };
    Object.entries(P).forEach(([k, v]) => { casa[k] = v; });
    lant.userData.u.uC.value.set(P.lanterna[0], P.lanterna[1], W * 1.5, mob ? 0.8 : 1.2); lant.userData.u.uG.value = mob ? 0.27 : 0.36;
    rosa.userData.u.uC.value.set(mob ? 0 : W * 0.12, mob ? 1.4 : 0.6, mob ? 3.4 : W * 0.5, mob ? 2.4 : 4.4);
    A.sifonoforo.g.position.set(P.sifonoforo[0], P.sifonoforo[1], -0.4); A.sifonoforo.g.scale.setScalar(P.sifonoforo[2]);
    st.med.x = P.medusa[0]; st.med.y = P.medusa[1]; st.ran.x = P.rana[0]; st.ran.y = P.rana[1];
    cal.forEach((g, i) => { const c = st.cal[i]; c.hx = P.calamari[0] + ((i % 3) - 1) * (mob ? 0.62 : 1.05) + (i > 2 ? 0.4 : 0); c.hy = P.calamari[1] + (Math.floor(i / 3) - 0.5) * -(mob ? 0.62 : 0.85) + Math.sin(i * 5) * 0.15; c.x = c.hx; c.y = c.hy; c.s = P.calamari[2] * (0.72 + 0.4 * ((i * 0.37) % 1)); });
  };
  const st = {
    fronte: 0, su: new THREE.Color(), giu: new THREE.Color(), bar: null, abi: null, scorri: 0, bolleA: 1,
    tor: { x: 0, y: 0, z: 0 }, mira: null, ultimo: -9, press: false, imp: { t: 9 },
    med: { x: 0, y: 0, vx: 0, vy: 0, e: 0 }, ran: { x: 0, y: 0, e: 0, v: 0, z: 0 }, sif: { e: 0 }, lan: { e: 0 }, cal: cal.map(() => ({ x: 0, y: 0, vx: 0, vy: 0, a: 0.5, e: 0, hx: 0, hy: 0, s: 1 })),
  };
  disponi(); stage.onResize(disponi); H2O.userData.u.uSu.value = st.su; H2O.userData.u.uGiu.value = st.giu; rosa.userData.u.uF.value = parete.userData.colF;

  const ordineAuto = ['medusa', 'rana', 'sifonoforo', 'calamari', 'lanterna'];
  const centro = (k) => k === 'medusa' ? [st.med.x, st.med.y] : k === 'rana' ? [st.ran.x - 0.35 * casa.rana[2], st.ran.y + 0.1] : k === 'calamari' ? [casa.calamari[0], casa.calamari[1]] : k === 'lanterna' ? [mob ? -0.2 : -W * 0.17, casa.lanterna[1]] : [casa.sifonoforo[0], casa.sifonoforo[1]];
  let vicino = null, tv = 0; const api = {
    H, stato: st, W: () => W, alTrovato: null, alVicino: null,
    // coordinate schermo -> mondo (piano z=0)
    punta(cx, cy) { st.ptr = [(cx / innerWidth - 0.5) * W, (0.5 - cy / innerHeight) * H]; st.ultimo = U.uT.value; st.mira = null; },
    lascia() { st.ultimo = -9; },
    vai(k) { st.mira = k; st.miraT = U.uT.value; },
    impulso(k) { const c = k ? centro(k) : [st.tor.x, st.tor.y]; st.imp = { x: c[0], y: c[1], t: 0 }; st.sifParti = true; },
    attivo: (v) => stage.setActive(v), stage, parti: { A, cal, piccole, neve, H2O, parete, rosa, lant }, trovaCentro: centro,
  };

  stage.onFrame((t, dt) => {
    if (reducedMotion) t *= 0.25;
    U.uT.value = t;
    const abi = st.abi !== null && Math.abs(st.abi) < 1.25, bar = st.bar !== null && Math.abs(st.bar) < 1.25;
    H2O.visible = st.fronte > 0.001; H2O.userData.u.uFronte.value = st.fronte;
    const buio = st.abi === null ? 0 : ss(-0.9, -0.1, st.abi); H2O.userData.u.uBuio.value = Math.max(buio, bar ? 0.35 : 0);
    bolle.visible = st.bolleA > 0.01; bolle.userData.u.uA.value = st.bolleA; bolle.userData.u.uScorri.value = st.scorri * 2.2;
    neve.visible = st.fronte > 0.02; neve.userData.u.uA.value = ss(0.05, 0.7, st.fronte); neve.userData.u.uScorri.value = st.scorri * 2.2; neve.userData.u.uBuio.value = buio;

    /* ---- torcia: dal puntatore, da un animale scelto, o da sola */
    let mx, my; const libero = t - st.ultimo > 2.6;
    if (st.mira && t - st.miraT < 7) { const c = centro(st.mira); mx = c[0] + Math.cos(t * 0.9) * 0.22; my = c[1] + Math.sin(t * 1.2) * 0.16; }
    else if (st.ptr && !libero) [mx, my] = st.ptr;
    else if (abi) { const k = ordineAuto[Math.floor(t / 3.6) % ordineAuto.length], c = centro(k); mx = c[0] + Math.sin(t * 1.1) * 0.35; my = c[1] + Math.cos(t * 0.8) * 0.28; }
    else { mx = W * (mob ? 0.12 : 0.2) + Math.sin(t * 0.42) * W * (mob ? 0.24 : 0.17); my = (mob ? 1.1 : 0.1) + Math.sin(t * 0.63) * (mob ? 1.1 : 1.7); }
    const in_ = 1 - Math.exp(-dt * (libero || st.mira ? 1.9 : 9)); const ox = st.tor.x, oy = st.tor.y;
    st.tor.x += (mx - st.tor.x) * in_; st.tor.y += (my - st.tor.y) * in_; st.tor.z += ((abi || bar ? 1 : 0) - st.tor.z) * Math.min(1, dt * 3);
    U.uTor.value.set(st.tor.x, st.tor.y, st.tor.z); const vt = Math.hypot(st.tor.x - ox, st.tor.y - oy) / Math.max(dt, 0.004);

    /* ---- impulso */
    st.imp.t += dt; const it = st.imp.t; U.uImp.value.set(st.imp.x || 0, st.imp.y || 0, it * 5.4, it < 7 ? Math.exp(-it * 0.42) * 1.15 * (1 - ss(5, 7, it)) : 0);

    /* ---- barriera */
    parete.visible = rosa.visible = bar;
    if (bar) { parete.position.y = st.bar * -H * -1.12; parete.position.x = -stage.pointer.sx * 0.12; rosa.userData.u.uO.value.set(parete.position.x * 1.8, parete.position.y * 1.15, 0); parete.children.forEach((m) => { m.position.x = (m.userData.x ??= m.position.x) - stage.pointer.sx * (m.position.z + 6) * 0.03; }); parete.userData.colF.copy(st.giu).lerp(st.su, 0.55); }

    /* ---- abisso */
    abisso.visible = lant.visible = abi; if (!abi) return;
    const oy2 = st.abi * H * 1.12; abisso.position.y = oy2; lant.userData.u.uO.value.set(0, oy2, 0);
    const { tor } = st, D = (x, y) => Math.hypot(tor.x - x, tor.y - oy2 - y), imp = (x, y) => { const d = Math.hypot((st.imp.x || 0) - x, (st.imp.y || 0) - y); return it < 7 && it * 5.4 > d ? Math.exp(-(it - d / 5.4) * 0.55) : 0; };
    const vai = (v, a, k) => v + (a - v) * (1 - Math.exp(-dt * k));
    // medusa: e' attratta, si avvicina e fa girare la corona
    { const m = st.med, d = D(m.x, m.y), e = Math.max(ss(1.7, 0.4, d), imp(m.x, m.y)); m.e = vai(m.e, e, e > m.e ? 5 : 0.9); const [hx, hy] = casa.medusa, ap = ss(2.6, 0.9, d) * 0.6; const tx = lerp(hx, tor.x, ap) + Math.sin(t * 0.3) * 0.18, ty = lerp(hy, tor.y - oy2 + 0.15, ap) + Math.sin(t * 0.47) * 0.14;
      m.vx = vai(m.vx, (tx - m.x) * 0.9, 1.6); m.vy = vai(m.vy, (ty - m.y) * 0.9, 1.6); m.x += m.vx * dt; m.y += m.vy * dt; const g = A.medusa.g; g.position.set(m.x, m.y, 0.6); g.scale.setScalar(casa.medusa[2] * (1 + 0.12 * m.e)); g.rotation.set(0.42 + Math.sin(t * 0.4) * 0.08, t * 0.12, clamp(-m.vx * 0.55, -0.6, 0.6) - 0.12); A.medusa.u.uE.value = m.e; g.userData.tick(t, m.e); }
    piccole.forEach((g, i) => { const x = (i ? -0.12 : 0.08) * W + Math.sin(t * 0.1 + i * 2) * 0.4, y = (i ? 2.7 : -0.2) + Math.sin(t * 0.17 + i) * 0.3; g.visible = !(mob && i); g.position.set(x * (mob ? 1.6 : 1.5), y, -5); g.scale.setScalar(mob ? 0.34 : 0.46); g.rotation.set(0.4, t * 0.1, i ? 0.3 : -0.25); g.userData.u.uE.value = 0.10 + 0.8 * imp(x, y); g.userData.tick(t + i * 0.6, 0); });
    // sifonoforo: l'onda di luce parte dal punto toccato e corre lungo la colonia
    { const g = A.sifonoforo.g, [cx, cy, s] = casa.sifonoforo; let best = 9, q = 0.5; for (let k = 0; k <= 1; k += 0.05) { const [x, y] = g.userData.S(k); const d = D(cx + x * s, cy + y * s); if (d < best) { best = d; q = k; } }
      const u = A.sifonoforo.u, e = Math.max(ss(1.1, 0.25, best), imp(cx, cy)); st.sif.e = vai(st.sif.e, e, e > st.sif.e ? 3 : 0.7); u.uE.value = st.sif.e; if ((best < 0.55 && u.uFase.value > 2.1) || st.sifParti) { u.uQ.value = q; u.uFase.value = 0; st.sifParti = false; } g.rotation.z = Math.sin(t * 0.13) * 0.10; g.position.y = cy + Math.sin(t * 0.25) * 0.08; g.userData.tick(t, dt); }
    // rana: accende l'esca e viene avanti piano; se la torcia si agita, si ritira
    { const r = st.ran, d = D(r.x - 0.3 * casa.rana[2], r.y), e = Math.max(ss(2.3, 0.7, d), imp(r.x, r.y)); r.e = vai(r.e, e, e > r.e ? 2.4 : 0.6); r.paura = vai(r.paura || 0, d < 2 ? ss(5, 14, vt) : 0, vt > 5 ? 6 : 0.7); r.z = vai(r.z, r.e * (1 - r.paura) - r.paura * 0.6, 0.9); const [hx, hy, s] = casa.rana; r.x = hx - r.z * (mob ? 0.12 : 0.55) + Math.sin(t * 0.21) * 0.1; r.y = hy + Math.sin(t * 0.5) * 0.07;
      const g = A.rana.g; g.position.set(r.x, r.y, 0); g.scale.setScalar(s * (1 + r.z * 0.13)); A.rana.u.uE.value = r.e * (0.85 + 0.15 * Math.sin(t * 7) * Math.sin(t * 3.1)); g.userData.tick(t); }
    // calamari: scappano a reazione, lampeggiano e poi tornano in formazione
    let eC = 0; st.cal.forEach((c, i) => { const dx = c.x - tor.x, dy = c.y - (tor.y - oy2), d = Math.hypot(dx, dy) || 1, ti = ss(1.25, 0.35, d) * Math.min(1, 0.35 + vt * 0.25); const hx = c.hx + Math.sin(t * 0.35 + i * 1.3) * 0.3, hy = c.hy + Math.sin(t * 0.5 + i * 2.1) * 0.16;
      c.vx += (dx / d * ti * 15 + (hx - c.x) * 0.9) * dt; c.vy += (dy / d * ti * 11 + (hy - c.y) * 0.9) * dt; const fr = Math.exp(-dt * 1.5); c.vx *= fr; c.vy *= fr; c.x += c.vx * dt; c.y += c.vy * dt; if (mob && c.y < -1.15) { c.y = -1.15; c.vy = Math.abs(c.vy) * 0.4; } const v = Math.hypot(c.vx, c.vy);
      let a = 0.42 + Math.sin(t * 0.4 + i) * 0.16; if (v > 0.35) { a = Math.atan2(c.vy, c.vx) - 0.12; } let da = ((a - c.a + Math.PI * 3) % (Math.PI * 2)) - Math.PI; c.a += da * (1 - Math.exp(-dt * (v > 0.35 ? 6 : 1.3))); const e = Math.max(ss(1.5, 0.4, d), ss(0.5, 2, v), imp(c.x, c.y)); c.e = vai(c.e, e, e > c.e ? 9 : 0.8); eC = Math.max(eC, ss(1.2, 0.4, d));
      const g = cal[i]; g.position.set(c.x, c.y, 0.3 + (i % 3) * 0.25); g.rotation.z = c.a; g.scale.setScalar(c.s); g.userData.u.uE.value = c.e; g.userData.u.uV.value = vai(g.userData.u.uV.value, ss(0.3, 1.6, v), 5); g.userData.tick(); });
    st.lan.e = vai(st.lan.e, imp(0, casa.lanterna[1]) * 0.8, 3); lant.userData.u.uE.value = st.lan.e;

    /* ---- chi sta illuminando la torcia? */
    if (Math.abs(st.abi) < 0.12) {
      const c = [['medusa', D(st.med.x, st.med.y) / 0.95], ['rana', D(st.ran.x - 0.2 * casa.rana[2], st.ran.y) / (mob ? 0.8 : 1.35)], ['sifonoforo', D(casa.sifonoforo[0], casa.sifonoforo[1]) / (casa.sifonoforo[2] * 1.35)], ['calamari', st.cal.reduce((m, k) => Math.min(m, D(k.x, k.y)), 9) / 0.75], ['lanterna', Math.abs(tor.y - oy2 - casa.lanterna[1]) / 0.5 + 0.35]].sort((a, b) => a[1] - b[1])[0];
      const k = st.mira && t - st.miraT > 0.8 && t - st.miraT < 7 ? st.mira : c[1] < 1 ? c[0] : null; if (k !== vicino) { vicino = k; tv = t; } else if (k && t - tv > 0.3 && api.alVicino) api.alVicino(k);
    }
  });
  return api;
}
