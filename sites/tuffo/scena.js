// Materiali, geometrie e shader della scena: fondo con l'onda, acqua "ad acquario", cola, lattina, scatola.
import { THREE, isMobile } from './_shared/engine/core.js';
import { VERSIONI, PY0, PY1, RED, disegnaLogo } from './versioni.js';

export const CAN_R = 0.5, CM = 1.35, LY0 = 0.2, LY1 = 2.46, Z_FRONT = 2.4;
const col = (c) => new THREE.Color(c);
const FULL_VS = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
const NOISE = /* glsl */`
  float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
  float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }`;
const quad = (mat, order) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); m.frustumCulled = false; m.renderOrder = order; return m; };

// ---------- ambiente: softbox da studio + rimbalzo colorato dal basso ----------
export function makeEnv(r, sotto, muro) {
  const env = new THREE.Scene();
  env.add(new THREE.Mesh(new THREE.SphereGeometry(30, 32, 16), new THREE.MeshBasicMaterial({ color: col(muro).lerp(col('#1a1b1f'), 0.72), side: THREE.BackSide })));
  const panel = (w, h, pos, rot, c, k) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: col(c).multiplyScalar(k), side: THREE.DoubleSide }));
    m.position.set(...pos); m.rotation.set(...rot); env.add(m);
  };
  panel(16, 7, [0, 12, 2], [Math.PI / 2, 0, 0], '#ffffff', 5);
  panel(2.4, 18, [-11, 3, 4], [0, Math.PI / 2, 0], '#ffffff', 7);
  panel(1.1, 18, [-6, 3, 10], [0, Math.PI * 0.8, 0], '#ffffff', 5);
  panel(3, 18, [11, 3, -1], [0, -Math.PI / 2, 0], '#ffffff', 5);
  panel(22, 3, [0, 1, 14], [0, Math.PI, 0], '#ffffff', 1.3);
  panel(40, 40, [0, -3.5, 0], [-Math.PI / 2, 0, 0], sotto, 1.2);
  const pm = new THREE.PMREMGenerator(r), tex = pm.fromScene(env, 0.025).texture; pm.dispose();
  return tex;
}

// ---------- fondo: colore pieno, onda del marchio, cambio di colore portato dall'onda ----------
export const bgU = {
  uA: { value: col(RED) }, uB: { value: col('#fff') }, uRa: { value: col('#fff') }, uRs: { value: col('#fff') }, uS: { value: 0 },
  uTime: { value: 0 }, uAspect: { value: 1 }, uRy: { value: -0.2 }, uRo: { value: 1 }, uPh: { value: 0 }, uTail: { value: 0 }, uG: { value: new THREE.Vector2(0, 0) },
};
export const bg = quad(new THREE.ShaderMaterial({
  uniforms: bgU, depthTest: false, depthWrite: false, vertexShader: FULL_VS,
  fragmentShader: /* glsl */`
    varying vec2 vUv; uniform vec3 uA,uB,uRa,uRs; uniform float uS,uTime,uAspect,uRy,uRo,uPh,uTail; uniform vec2 uG;
    float hash(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
    // l'onda è lo spazio tra due curve di ampiezza diversa: larga in cresta e nel cavo, stretta dove si incrociano
    float ribbon(float x,float y,float amp,float ph){
      float t=x*1.25+ph; float a=amp*sin(t), b=amp*.42*sin(t-.42);
      float e=.0022; return smoothstep(-e,e,y-min(a,b))*(1.-smoothstep(-e,e,y-max(a,b)))*smoothstep(.0,.012,abs(a-b)+(amp>.2?.012:0.)); }
    vec3 lit(vec3 c, vec2 p){
      float L=dot(c,vec3(.3,.5,.2)); float d=length((p-uG)*vec2(.8,1.));
      vec3 g=c+(vec3(1.)-c)*.10*exp(-d*d*1.3)*(1.-L)*step(.02,L)+vec3(.035,.026,.012)*exp(-d*d*1.4)*step(L,.02);
      return g*mix(1.,.80,smoothstep(.7,2.3,d)); }
    void main(){
      vec2 p=vUv*2.-1.; p.x*=uAspect;
      vec3 c=lit(uA,p);
      float r=ribbon(p.x,p.y-uRy-.05*sin(uTime*.25),.42*mix(1.,uTail>0.?smoothstep(-.42,1.05,p.x):smoothstep(.35,-1.1,p.x),abs(uTail)),uPh+uTime*.06);
      c=mix(c,uRa*(.93+.07*p.x/uAspect),r*uRo);
      if(uS>0.){
        float x=p.x/max(uAspect,.75)*1.6;
        float ed=mix(-2.2,2.3,uS)+.36*sin(x*1.15+uS*2.2-.5);
        float m=smoothstep(.003,-.003,p.y-ed);
        c=mix(c,lit(uB,p),m);
        float th=.05+.26*abs(sin(x*.8+uS*1.5+.4));
        float b1=ed-.16, b2=b1-th; float e=.003;
        float k=smoothstep(e,-e,p.y-b1)*smoothstep(-e,e,p.y-b2);
        c=mix(c,uRs,k*(1.-smoothstep(.86,1.,uS)));
      }
      c+=(hash(gl_FragCoord.xy)-.5)/255.;
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`,
}), -100);

// ---------- pelo dell'acqua ----------
const rtOpts = { type: THREE.HalfFloatType, colorSpace: THREE.LinearSRGBColorSpace, samples: isMobile ? 2 : 4 };
export const reflRT = new THREE.WebGLRenderTarget(4, 4, rtOpts), uwRT = new THREE.WebGLRenderTarget(4, 4, rtOpts);
const N_RIP = 6;
export const surfU = {
  uTime: { value: 0 }, uCol: { value: col(RED) }, uDeep: { value: col('#7a0008') }, uSky: { value: col(RED) }, uRefl: { value: reflRT.texture }, uRes: { value: new THREE.Vector2(1, 1) },
  uRip: { value: Array.from({ length: N_RIP }, () => new THREE.Vector4(0, 0, -99, 0)) }, uCan: { value: new THREE.Vector4(0, 0, 0.012, 0) },
  uSun: { value: new THREE.Vector3(-0.35, 0.8, 0.5).normalize() }, uCalm: { value: 1 }, uOp: { value: 1 }, uCut: { value: -2 },
};
export const surface = new THREE.Mesh(new THREE.PlaneGeometry(80, 40), new THREE.ShaderMaterial({
  uniforms: surfU, transparent: true, depthWrite: false,
  vertexShader: 'varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
  fragmentShader: NOISE + /* glsl */`
    varying vec3 vW; uniform vec3 uCol,uDeep,uSky,uSun; uniform sampler2D uRefl; uniform vec2 uRes; uniform float uCalm,uOp,uCut;
    uniform float uTime; uniform vec4 uRip[${N_RIP}]; uniform vec4 uCan;
    float hgt(vec2 p){
      float t=uTime;
      float h=.022*sin(.9*p.x+1.1*t)+.016*sin(1.3*p.y-.9*t+.4*p.x)+.009*sin(2.7*p.x+2.1*p.y+1.7*t)+.005*sin(5.1*p.x-3.3*p.y+2.9*t)+.003*sin(9.*p.x+7.*p.y-4.*t);
      h*=uCalm;
      vec2 d=p-uCan.xy; float r=length(d);
      h+=uCan.z*sin(r*12.-t*3.2)*exp(-(r-.5)*1.3)*smoothstep(.42,.62,r);
      for(int i=0;i<${N_RIP};i++){ vec4 R=uRip[i]; float age=t-R.z; if(age<0.||age>5.) continue;
        float rr=length(p-R.xy); float fr=age*1.7; float e=exp(-pow((rr-fr)*2.,2.))*exp(-age*.75);
        h+=R.w*e*sin((rr-fr)*11.); }
      return h; }
    void main(){
      vec2 suv=gl_FragCoord.xy/uRes; if(suv.y*2.-1.<uCut) discard;
      vec2 p=vW.xz; float e=.015; float h0=hgt(p);
      vec3 N=normalize(vec3(-(hgt(p+vec2(e,0.))-h0)/e,1.,-(hgt(p+vec2(0.,e))-h0)/e));
      vec3 V=normalize(cameraPosition-vW); float NdV=max(dot(N,V),0.);
      float F=clamp((.04+.96*pow(1.-NdV,5.))*1.25+.12,0.,1.);
      vec4 refl=texture2D(uRefl,suv+vec2(N.x*.06,N.z*.09));
      float dist=length(vW.xz-cameraPosition.xz);
      vec3 rc=mix(uSky,refl.rgb/max(refl.a,.001),refl.a*mix(.62,1.,uCalm));
      vec3 body=mix(uCol*1.12,uDeep,.18+.25*smoothstep(5.,9.,dist));
      vec3 colr=mix(body,rc,F);
      vec3 H=normalize(uSun+V);
      colr+=vec3(1.)*pow(max(dot(N,H),0.),320.)*2.4*uCalm;
      colr+=vec3(1.)*smoothstep(.55,.9,noise(p*9.+uTime*.6))*smoothstep(.986,1.,dot(N,H))*.6*uCalm;
      float a=mix(.78,.97,F); a*=1.-smoothstep(12.,30.,dist);
      colr=mix(colr,uSky,smoothstep(7.,26.,dist)*.9);
      gl_FragColor=vec4(colr,a*uOp);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
}));
surface.rotation.x = -Math.PI / 2; surface.position.set(0, 0, Z_FRONT - 20); surface.renderOrder = 2;

// ---------- vetro frontale: la parte sommersa, rifratta ----------
const BUB = /* glsl */`
  float bubbles(vec2 p,float sp,float dens,float t){
    p.y-=t*sp; vec2 id=floor(p); vec2 f=fract(p)-.5; float hs=hash(id); if(hs<dens) return 0.;
    vec2 o=vec2(hash(id+3.1)-.5,hash(id+7.7)-.5)*.6; o.x+=sin(t*2.+hs*20.)*.08;
    float r=.05+.12*hash(id+1.3); float d=length(f-o);
    float ring=smoothstep(r,r-.025,d)-smoothstep(r-.03,r-.06,d); float hi=smoothstep(r*.45,0.,length(f-o-vec2(-.35,.35)*r));
    return ring*.55+hi*.7; }`;
export const frontU = {
  uTime: { value: 0 }, uL1: { value: -0.2 }, uL2: { value: -0.4 }, uUW: { value: uwRT.texture }, uAspect: { value: 1 }, uCol: { value: col(RED) }, uDeep: { value: col('#7a0008') }, uOp: { value: 1 }, uCut: { value: -2 },
};
export const front = quad(new THREE.ShaderMaterial({
  uniforms: frontU, transparent: true, depthTest: false, depthWrite: false, vertexShader: FULL_VS,
  fragmentShader: NOISE + BUB + /* glsl */`
    varying vec2 vUv; uniform float uTime,uL1,uL2,uAspect,uOp,uCut; uniform sampler2D uUW; uniform vec3 uCol,uDeep;
    void main(){
      vec2 ndc=vUv*2.-1.; float x=ndc.x*uAspect; if(ndc.y<uCut) discard;
      float edge=uL2+.006*sin(x*5.+uTime*1.3)+.004*sin(x*11.-uTime*1.9)+.002*sin(x*23.+uTime*3.);
      float d=ndc.y-edge; float men=exp(-abs(d)*140.);
      if(d>0.){ if(men<.02) discard; gl_FragColor=vec4(vec3(1.),men*.6*uOp);
        #include <colorspace_fragment>
        return; }
      float depth=clamp(-d/max(1.+edge,.2),0.,1.);
      float ys=uL1-(-d)*.66;
      vec2 wob=vec2(sin(ndc.y*26.+uTime*2.1)*.0035+sin(ndc.y*8.-uTime*.9)*.005+sin(x*3.+uTime)*.002,0.);
      vec4 uw=texture2D(uUW,vec2(vUv.x+wob.x,ys*.5+.5));
      vec3 water=mix(uCol*1.08,uDeep,smoothstep(0.,1.,depth*1.15));
      float rays=pow(max(0.,sin(x*2.6+ndc.y*1.3+sin(uTime*.35)*.7)*sin(x*6.1-ndc.y*.7+uTime*.27)),3.);
      water+=(uCol+.25)*rays*.16*(1.-depth);
      float c=noise(vec2(x*4.,ndc.y*9.)+uTime*vec2(.15,.35))*noise(vec2(x*9.-uTime*.3,ndc.y*15.));
      water+=(uCol+.5)*smoothstep(.2,.6,c)*.22*(1.-smoothstep(0.,.5,depth));
      vec3 colr=mix(water,uw.rgb/max(uw.a,.001)*mix(vec3(1.),uCol*1.3+.2,.4),clamp(uw.a,0.,1.)*(1.-depth*.5)*.9);
      colr+=vec3(1.)*(bubbles(vec2(x*10.,ndc.y*10.),.9,.86,uTime)+bubbles(vec2(x*18.+4.,ndc.y*18.),1.6,.8,uTime)*.7)*(.5+.5*(1.-depth))*.8;
      colr=mix(colr,vec3(1.),men*.75); colr=mix(colr,colr*1.18,exp(d*24.)*.5);
      gl_FragColor=vec4(colr,.97*uOp);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
}), 5);

// ---------- liquido che sale a schermo intero (cambio di lattina) ----------
export const wipeU = { uTop: { value: -3 }, uBot: { value: -3 }, uTime: { value: 0 }, uAspect: { value: 1 }, uCol: { value: col(RED) }, uDeep: { value: col('#7a0008') } };
export const wipe = quad(new THREE.ShaderMaterial({
  uniforms: wipeU, transparent: true, depthTest: false, depthWrite: false, vertexShader: FULL_VS,
  fragmentShader: NOISE + /* glsl */`
    varying vec2 vUv; uniform float uTop,uBot,uTime,uAspect; uniform vec3 uCol,uDeep;
    void main(){
      vec2 ndc=vUv*2.-1.; float x=ndc.x*uAspect;
      float wt=uTop+.10*sin(x*1.4+uTime*1.7)+.03*sin(x*3.7-uTime*4.)+.012*sin(x*15.+uTime*7.);
      float wb=uBot+.10*sin(x*1.3-uTime*1.5)+.03*sin(x*4.1+uTime*4.);
      if(ndc.y>wt||ndc.y<wb) discard;
      float dt=wt-ndc.y; vec3 c=mix(uCol*1.12,uDeep,smoothstep(0.,1.9,dt));
      float n=noise(vec2(x*4.,ndc.y*8.)+uTime*.6)*noise(vec2(x*8.,ndc.y*14.)-uTime*.4); c+=(uCol+.2)*smoothstep(.3,.7,n)*.12;
      c=mix(c,vec3(1.),exp(-dt*60.)*.85); c=mix(c,c*.8,exp(-(ndc.y-wb)*40.)*.6);
      for(int k=0;k<2;k++){ float s=k==0?9.:17.; vec2 g=vec2(x*s,ndc.y*s-uTime*(3.+float(k)*2.)); vec2 id=floor(g),f=fract(g)-.5; float hs=hash(id+float(k)*9.);
        if(hs>.74){ float r=.06+.14*hash(id+2.); float d=length(f-vec2(hash(id+5.)-.5,hash(id+8.)-.5)*.5); c+=(smoothstep(r,r-.03,d)-smoothstep(r-.03,r-.07,d))*.5+smoothstep(r*.4,0.,length(f-vec2(hash(id+5.)-.5,hash(id+8.)-.5)*.5-vec2(-.3,.3)*r))*.6; } }
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
}), 20);

// ---------- dentro la cola: fondo ambrato dietro la lattina, velo + schiuma + bollicine davanti ----------
export const colaU = { uTop: { value: -3 }, uBot: { value: -3 }, uTime: { value: 0 }, uAspect: { value: 1 }, uP: { value: 0 } };
const COLA_EDGE = /* glsl */`
  varying vec2 vUv; uniform float uTop,uBot,uTime,uAspect,uP;
  float eT(float x){ return uTop+.07*sin(x*1.5+uTime*1.1)+.025*sin(x*4.2-uTime*2.)+.008*sin(x*13.+uTime*4.); }
  float eB(float x){ return uBot+.07*sin(x*1.4-uTime*1.0)+.025*sin(x*4.6+uTime*2.1); }`;
export const colaBack = quad(new THREE.ShaderMaterial({
  uniforms: colaU, depthTest: false, depthWrite: false, vertexShader: FULL_VS,
  fragmentShader: NOISE + BUB + COLA_EDGE + /* glsl */`
    void main(){
      vec2 p=vUv*2.-1.; float x=p.x*uAspect; float t=eT(x),b=eB(x); if(p.y>t||p.y<b) discard;
      float d=clamp((t-p.y)/2.4,0.,1.);
      vec3 c=mix(vec3(.15,.017,.004),vec3(.010,.002,.0015),smoothstep(0.,.9,d));
      vec2 q=vec2(x*.75-.25,p.y-.35-uP*.2); float g=exp(-dot(q,q)*1.5);
      c+=vec3(.80,.13,.012)*g*.42;
      float a=atan(x-.3,2.2-p.y); float rays=noise(vec2(a*9.+uTime*.12,1.))*noise(vec2(a*21.-uTime*.2,4.));
      c+=vec3(1.,.24,.03)*pow(rays,1.7)*.5*(1.-d);
      float s=noise(vec2(x*1.6+noise(vec2(p.y*2.-uTime*.15,x))*1.4,p.y*2.4-uTime*.22)); c*=.72+.62*s;
      c+=vec3(1.,.42,.14)*(bubbles(vec2(x*22.,p.y*22.),2.2,.72,uTime)*.35+bubbles(vec2(x*36.+3.,p.y*36.),3.4,.7,uTime)*.22);
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
}), -90);
export const colaFront = quad(new THREE.ShaderMaterial({
  uniforms: colaU, transparent: true, depthTest: false, depthWrite: false, vertexShader: FULL_VS,
  fragmentShader: NOISE + BUB + COLA_EDGE + /* glsl */`
    float foam(vec2 p){ vec2 i=floor(p),f=fract(p); float m=9.,m2=9.; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y); vec2 o=vec2(hash(i+g),hash(i+g+7.)); float d=length(g+o-f); if(d<m){m2=m;m=d;}else if(d<m2)m2=d; } return smoothstep(.62,.12,m)*.6+smoothstep(.0,.16,m2-m)*.4; }
    void main(){
      vec2 p=vUv*2.-1.; float x=p.x*uAspect; float t=eT(x),b=eB(x); if(p.y>t+.05||p.y<b) discard;
      float d=t-p.y;
      float bl=bubbles(vec2(x*5.,p.y*5.),1.1,.80,uTime)+bubbles(vec2(x*9.+2.,p.y*9.),1.7,.76,uTime)*.8+bubbles(vec2(x*15.+5.,p.y*15.),2.5,.72,uTime)*.6;
      vec4 c=vec4(mix(vec3(.15,.018,.004),vec3(.02,.004,.002),clamp(d*.55,0.,1.)),.18+.34*clamp(d*.5,0.,1.));
      c.rgb+=vec3(1.,.66,.36)*bl*.8; c.a=max(c.a,min(1.,bl)*.85);
      float h=.11+.05*noise(vec2(x*3.,uTime*.5)); float k=1.-smoothstep(h*.55,h*1.25,d+.03*noise(vec2(x*14.,uTime)));
      float f1=foam(vec2(x*30.,p.y*30.-uTime*.3)),f2=foam(vec2(x*62.+9.,p.y*62.-uTime*.5));
      vec3 fo=mix(vec3(.50,.24,.09),vec3(.98,.80,.56),f1*.6+f2*.4);
      float top=smoothstep(.05,.0,-d+.02*noise(vec2(x*20.,uTime*.8)));
      c=mix(c,vec4(fo,1.),k*top);
      if(d<0.) c.a*=top;
      c=mix(c,vec4(1.,.72,.42,1.),exp(-(p.y-b)*70.)*.8);
      gl_FragColor=c;
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
}), 30);

// ---------- condensa: mappa delle normali procedurale (gocce e scie) ----------
export function dropletNormalMap(W = isMobile ? 512 : 1024, H = isMobile ? 512 : 1024, n = isMobile ? 520 : 1500) {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  const dot = (x, y, r) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.6, 'rgba(255,255,255,.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  for (let i = 0; i < n; i++) { const r = 1 + Math.pow(Math.random(), 3.4) * 9, x = Math.random() * W, y = Math.random() * H; dot(x, y, r); if (x < r) dot(x + W, y, r); if (x > W - r) dot(x - W, y, r); }
  for (let i = 0; i < 22; i++) {
    const x = Math.random() * W, y0 = Math.random() * H * 0.7, len = 60 + Math.random() * 200, w = 2 + Math.random() * 3;
    const gr = g.createLinearGradient(0, y0, 0, y0 + len); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(255,255,255,.8)');
    g.fillStyle = gr; g.fillRect(x - w / 2, y0, w, len); dot(x, y0 + len, w * 1.8);
  }
  const src = g.getImageData(0, 0, W, H).data, out = new Uint8Array(W * H * 4), S = 3.2;
  const h = (x, y) => src[(((y + H) % H) * W + ((x + W) % W)) * 4] / 255;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const dx = (h(x + 1, y) - h(x - 1, y)) * S, dy = (h(x, y + 1) - h(x, y - 1)) * S, l = Math.hypot(dx, dy, 1), i = (y * W + x) * 4;
    out[i] = (-dx / l * 0.5 + 0.5) * 255; out[i + 1] = (dy / l * 0.5 + 0.5) * 255; out[i + 2] = (1 / l * 0.5 + 0.5) * 255; out[i + 3] = 255;
  }
  const t = new THREE.DataTexture(out, W, H, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 8; t.repeat.set(2, 1.6);
  return t;
}

// ---------- lattina slim: profilo rilevato dalle foto (diametro 1, altezza 2,69) ----------
const lathe = (pts, seg = isMobile ? 64 : 96) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);
const stampato = (geo) => { const p = geo.attributes.position, uv = geo.attributes.uv; for (let i = 0; i < p.count; i++) uv.setY(i, (p.getY(i) - PY0) / (PY1 - PY0)); return geo; };
const P_LOW = [[0.449, PY0], [0.457, 0.122], [0.466, 0.134], [0.482, 0.157], [0.494, 0.18], [0.5, LY0]];
const P_NECK = [[0.5, LY1], [0.498, 2.479], [0.493, 2.494], [0.482, 2.516], [0.47, 2.539], [0.461, 2.562], [0.456, 2.583], [0.455, PY1]];
const G = {
  low: stampato(lathe(P_LOW)), cyl: stampato(lathe([[0.5, LY0], [0.5, LY1]])), neck: stampato(lathe(P_NECK)), tutto: stampato(lathe([...P_LOW, ...P_NECK])),
  foot: lathe([[0, 0.12], [0.16, 0.11], [0.27, 0.075], [0.34, 0.025], [0.365, 0.004], [0.385, 0.002], [0.41, 0.018], [0.43, 0.05], [0.441, 0.085], [0.449, PY0]]),
  rim: lathe([[0.455, PY1], [0.463, 2.612], [0.467, 2.63], [0.467, 2.655], [0.459, 2.676], [0.446, 2.684], [0.433, 2.677], [0.425, 2.65], [0.418, 2.62], [0.405, 2.606], [0.39, 2.612], [0.384, 2.62], [0, 2.62]]),
  innerNeck: lathe(P_NECK.map(([r, y]) => [r - 0.012, y])),
};
const tabShape = new THREE.Shape(); tabShape.absellipse(0, 0, 0.16, 0.085, 0, Math.PI * 2, false, 0);
const hole = new THREE.Path(); hole.absellipse(0.06, 0, 0.055, 0.04, 0, Math.PI * 2, true, 0); tabShape.holes.push(hole);
G.tab = new THREE.ExtrudeGeometry(tabShape, { depth: 0.008, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.006, bevelSegments: 2, curveSegments: 32 }); G.tab.rotateX(-Math.PI / 2);
G.rivet = new THREE.CylinderGeometry(0.022, 0.026, 0.014, 24);
G.score = new THREE.TorusGeometry(0.11, 0.004, 6, 48, Math.PI * 1.4); G.score.rotateX(Math.PI / 2);

export function materiali(dropN) {
  const metal = new THREE.MeshPhysicalMaterial({ color: 0xdfe4ea, metalness: 1, roughness: 0.2, clearcoat: 0.4, clearcoatRoughness: 0.2, normalMap: dropN, normalScale: new THREE.Vector2(0.25, 0.25), side: THREE.DoubleSide });
  const tab = new THREE.MeshPhysicalMaterial({ color: 0xc9cfd6, metalness: 1, roughness: 0.28 });
  const stampa = (map) => new THREE.MeshPhysicalMaterial({ map, metalness: 0.38, roughness: 0.36, clearcoat: 1, clearcoatRoughness: 0.06, clearcoatNormalMap: dropN, clearcoatNormalScale: new THREE.Vector2(0.9, 0.9), normalMap: dropN, normalScale: new THREE.Vector2(0.16, 0.16) });
  const nudo = new THREE.MeshPhysicalMaterial({ color: 0xd8dde3, metalness: 1, roughness: 0.27, clearcoat: 0.3, clearcoatRoughness: 0.3 });
  const dentro = new THREE.MeshStandardMaterial({ color: 0x9aa0a8, metalness: 0.9, roughness: 0.42, side: THREE.BackSide });
  return { metal, tab, stampa, nudo, dentro };
}

// completa = true: pezzi separabili (anatomia); altrimenti versione leggera per le file di lattine
export function makeCan(M, stampa, completa) {
  const root = new THREE.Group(), inner = new THREE.Group(); inner.position.y = -CM; root.add(inner);
  const foot = new THREE.Group(), lid = new THREE.Group(), tab = new THREE.Group(), pr = [];
  const print = (g, par) => { const m = new THREE.Mesh(g, stampa); pr.push(m); par.add(m); return m; };
  foot.add(new THREE.Mesh(G.foot, M.metal)); lid.add(new THREE.Mesh(G.rim, M.metal));
  const score = new THREE.Mesh(G.score, M.tab); score.position.set(0, 2.623, -0.18); score.rotation.y = Math.PI * 0.8; lid.add(score);
  const tm = new THREE.Mesh(G.tab, M.tab); tm.position.x = 0.07; tab.add(tm, new THREE.Mesh(G.rivet, M.tab)); tab.position.y = 2.634; tab.rotation.y = Math.PI / 2;
  inner.add(foot, lid, tab);
  const can = { root, inner, foot, lid, tab, pr, setStampa(m) { pr.forEach((x) => { x.material = m; }); } };
  if (completa) {
    print(G.low, foot); can.cyl = print(G.cyl, inner); print(G.neck, inner);
    const bare = new THREE.Group(); bare.visible = false; can.bare = bare;
    const h = LY1 - LY0, ym = (LY0 + LY1) / 2, cil = (r, m) => { const x = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 96, 1, true), m); x.position.y = ym; return x; };
    const ring = (y, r, m) => { const g = new THREE.TorusGeometry(r, 0.008, 8, 96); g.rotateX(Math.PI / 2); const x = new THREE.Mesh(g, m); x.position.y = y; return x; };
    bare.add(cil(CAN_R, M.nudo), cil(CAN_R - 0.012, M.dentro), new THREE.Mesh(G.innerNeck, M.dentro), ring(LY0, CAN_R - 0.006, M.nudo), ring(PY1, 0.45, M.nudo));
    foot.add(ring(LY0, CAN_R - 0.006, M.metal)); inner.add(bare);
  } else print(G.tutto, inner);
  return can;
}

// ---------- scatola da 12: cartone rosso, fronte tagliato a onda, marchio e onda bianca ----------
export function makeBox() {
  const W = 6.35, H = 2.86, D = 2.25, T = 0.05, g = new THREE.Group();
  const tex = (w, h, paint) => {
    const c = document.createElement('canvas'); c.width = 1600; c.height = Math.round(1600 * h / w); const x = c.getContext('2d'), k = 1600 / w;
    x.fillStyle = '#e00010'; x.fillRect(0, 0, c.width, c.height); paint(x, k, c.width, c.height);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  };
  const mat = (map) => new THREE.MeshStandardMaterial({ map: map || null, color: map ? 0xffffff : col('#d5000e'), roughness: 0.55, metalness: 0, side: THREE.DoubleSide });
  const rosso = mat(), bordo = new THREE.MeshStandardMaterial({ color: 0xf2e6dc, roughness: 0.8 });
  // bordo superiore del fronte: la stessa onda del marchio
  const wave = (u) => 1.32 + 0.34 * Math.sin(u * 4.6 + 2.3);
  const fs = new THREE.Shape(); fs.moveTo(-W / 2, 0); fs.lineTo(W / 2, 0); for (let i = 0; i <= 60; i++) { const u = 1 - i / 60; fs.lineTo((u - 0.5) * W, wave(u)); }
  const fg = new THREE.ExtrudeGeometry(fs, { depth: T, bevelEnabled: false });
  const ft = tex(W, 2, (x, k, w, h) => {
    const y = (v) => h - v * k;
    x.fillStyle = '#fff'; x.beginPath(); for (let i = 0; i <= 80; i++) { const u = i / 80; x.lineTo(u * w, y(wave(u) - 0.1)); } for (let i = 80; i >= 0; i--) { const u = i / 80; x.lineTo(u * w, y(wave(u) - 0.16 - 0.2 * Math.pow(Math.sin(u * 3.14 * 1.5 + 0.4), 2))); } x.fill();
    x.save(); x.translate(w * 0.235, y(0.56)); disegnaLogo(x, 2.35 * k, '#fff'); x.restore();
    x.font = `400 ${0.4 * k}px Gloock, serif`; x.textAlign = 'right'; x.fillText('12 lattine', w - 0.3 * k, y(0.4));
  });
  ft.wrapS = ft.wrapT = THREE.ClampToEdgeWrapping; ft.repeat.set(1 / W, 1 / 2); ft.offset.set(0.5, 0);
  const f = new THREE.Mesh(fg, [mat(ft), bordo]); f.position.z = D / 2 - T; g.add(f);
  const box = (w, h, d, m, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); g.add(b); return b; };
  box(W, T, D, rosso, 0, T / 2, 0); box(W, H, T, rosso, 0, H / 2, -D / 2 + T / 2);
  const ss = new THREE.Shape(); ss.moveTo(-D / 2, 0); ss.lineTo(D / 2, 0); ss.lineTo(D / 2, wave(0)); ss.bezierCurveTo(D / 2 - 0.5, wave(0) + 0.1, 0.1, H, -0.3, H); ss.lineTo(-D / 2, H); ss.closePath();
  const sx = new THREE.Mesh(new THREE.ExtrudeGeometry(ss, { depth: T, bevelEnabled: false }), [rosso, bordo]); sx.rotation.y = -Math.PI / 2; sx.position.x = -W / 2 + T; g.add(sx);
  const ss2 = ss.clone(); const dx = new THREE.Mesh(new THREE.ExtrudeGeometry(ss2, { depth: T, bevelEnabled: false }), [rosso, bordo]); dx.rotation.y = -Math.PI / 2; dx.position.x = W / 2; dx.scale.set(1, 1, 1); g.add(dx);
  // coperchio incernierato dietro
  const lt = tex(W, D, (x, k, w, h) => { x.save(); x.translate(w / 2, h / 2); disegnaLogo(x, w * 0.5, '#fff'); x.restore(); });
  const lid = new THREE.Group(), lm = new THREE.Mesh(new THREE.BoxGeometry(W, T, D), [bordo, bordo, mat(lt), rosso, bordo, bordo]); lm.position.set(0, 0, D / 2); lid.add(lm); lid.position.set(0, H + T / 2, -D / 2); g.add(lid);
  return { g, lid, W, H, D, slot: (i) => new THREE.Vector3((i % 6 - 2.5) * 1.035, T + CM, i < 6 ? 0.53 : -0.53) };
}

// ---------- gocce sospese: vetro finto (bordo, riflesso, luce che passa) ----------
export const vetro = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, uniforms: { uC: { value: col('#fff') } },
  vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 mv=modelViewMatrix*instanceMatrix*vec4(position,1.); vN=normalize(normalMatrix*mat3(instanceMatrix)*normal); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }',
  fragmentShader: `varying vec3 vN; varying vec3 vV; uniform vec3 uC; void main(){ vec3 n=normalize(vN); float f=1.-max(dot(n,vV),0.);
    float hi=smoothstep(.93,.985,dot(n,normalize(vec3(-.45,.6,.65)))), lo=smoothstep(.55,1.,dot(n,normalize(vec3(.5,-.75,.35))));
    float rim=smoothstep(.45,.95,f); vec3 c=mix(uC*1.1+.12,uC*.35,rim*.75)+hi+lo*.35; gl_FragColor=vec4(c,.10+rim*.55+hi*.9+lo*.4);
    #include <colorspace_fragment>
  }`,
});

// ---------- schizzi: corona attorno alla lattina + getto ----------
export class Burst {
  constructor(n, scene) {
    this.n = n; this.t0 = -99; this.o = new THREE.Vector3(); this.p = 1;
    this.d = Array.from({ length: n }, (_, i) => {
      const ring = i < n * 0.5, a = Math.random() * Math.PI * 2, sp = ring ? 1.6 + Math.random() * 2.2 : 2.5 + Math.random() * Math.random() * 6;
      return ring ? { vx: Math.cos(a) * sp, vz: Math.sin(a) * sp * 0.7, vy: 2.4 + Math.random() * 3, ox: Math.cos(a) * 0.48, oz: Math.sin(a) * 0.48, s: 0.5 + Math.random() * 1.2, dl: Math.random() * 0.08 }
        : { vx: (Math.random() - 0.5) * sp * 0.9, vz: (Math.random() - 0.5) * 2, vy: sp, ox: (Math.random() - 0.5) * 0.6, oz: (Math.random() - 0.5) * 0.4, s: 0.35 + Math.random() * Math.random() * 1.8, dl: Math.random() * 0.15 };
    });
    this.pos = new Float32Array(n * 3); this.al = new Float32Array(n);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('aA', new THREE.BufferAttribute(this.al, 1)); g.setAttribute('aS', new THREE.BufferAttribute(Float32Array.from(this.d, (d) => d.s), 1));
    this.mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { uColor: { value: new THREE.Color() }, uScale: { value: 1 } },
      vertexShader: 'attribute float aA; attribute float aS; varying float vA; uniform float uScale; void main(){ vA=aA; vec4 mv=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mv; gl_PointSize=aS*uScale*(60./-mv.z); }',
      fragmentShader: `varying float vA; uniform vec3 uColor; void main(){ vec2 p=gl_PointCoord*2.-1.; float r=dot(p,p); if(r>1.) discard;
        float rim=smoothstep(.35,1.,r); float hi=smoothstep(.5,0.,length(p-vec2(-.35,-.4)));
        vec3 c=mix(uColor*1.25+.06,uColor*.55,rim)+hi*1.1+smoothstep(.45,.1,length(p-vec2(.3,.5)))*.18; gl_FragColor=vec4(c,vA*(1.-smoothstep(.85,1.,r))*.95);
        #include <colorspace_fragment>
      }`,
    });
    this.pts = new THREE.Points(g, this.mat); this.pts.frustumCulled = false; this.pts.renderOrder = 6; this.pts.visible = false; scene.add(this.pts);
  }
  fire(t, x, z, power, color) { this.t0 = t; this.o.set(x, 0, z); this.p = power; this.mat.uniforms.uColor.value.set(color); }
  update(t) {
    const tt0 = t - this.t0, on = tt0 < 1.95; this.pts.visible = on; if (!on) return;
    for (let i = 0; i < this.n; i++) {
      const d = this.d[i], tt = tt0 - d.dl; if (tt <= 0 || tt > 1.7) { this.al[i] = 0; this.pos[i * 3 + 1] = -99; continue; }
      const P = this.p, y = d.vy * P * tt - 4.9 * tt * tt;
      this.pos[i * 3] = this.o.x + d.ox + d.vx * P * tt * 0.6; this.pos[i * 3 + 1] = y; this.pos[i * 3 + 2] = this.o.z + d.oz + d.vz * P * tt * 0.6;
      const f = Math.min(1, Math.max(0, (tt - 1.1) / 0.6)); this.al[i] = y < -0.02 ? 0 : Math.min(1, tt * 14) * (1 - f * f * (3 - 2 * f));
    }
    this.pts.geometry.attributes.position.needsUpdate = true; this.pts.geometry.attributes.aA.needsUpdate = true;
  }
}
