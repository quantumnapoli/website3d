// Lattazzurra: scena WebGL. La latta, il coperchio, l'interno e i pesci sono fotografie; il WebGL li piega, li muove e li illumina.
import * as THREE from 'three';

const TAU = Math.PI * 2, HL = 924 / 1536, XL = -.447, LUNGO = .905, T = .012, R0 = .046, POSTI = 19;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const tra = (v, a, b) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
const giroCorto = (a, b, t) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return a + d * t; };
const girato = (a) => { const c = Math.cos(a); return (c < 0 ? -1 : 1) * Math.max(.42, Math.min(1, Math.abs(c) * 3.5)); };
const seme = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const PRE = { transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor };
const RUMORE = `float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y);}
float fb(vec2 p){return n2(p)*.55+n2(p*2.1+7.)*.3+n2(p*4.3+3.)*.15;}`;

export class Scena {
  constructor(canvas, { stretto, calma }) {
    this.stretto = stretto; this.calma = calma;
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
    r.outputColorSpace = THREE.LinearSRGBColorSpace; r.autoClear = false; THREE.ColorManagement.enabled = false;
    this.sc = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(30, 1, 10, 9000);
    this.t = 0; this.passo = 0; this.apre = 0; this.pt = { x: 0, y: 0, px: -9e3, py: -9e3 };
    this.N = stretto ? 84 : 170; this.tex = {}; this.base = `media/${stretto ? 'p' : 't'}/`; this.caricatore = new THREE.TextureLoader();
  }
  immagine(n) {
    return this.tex[n] || (this.tex[n] = new Promise((ok, no) => this.caricatore.load(`${this.base}${n}.webp`, (t) => { t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; this.r.initTexture(t); ok(t); }, undefined, no)));
  }
  async prepara(avanza) {
    const nomi = ['bordo', 'vuota', 'coperchio', 'anello', 'pesci', 'stampa-alici']; let n = 0;
    const [bordo, vuota, coperchio, anello, pesci, stampa] = await Promise.all(nomi.map((k) => this.immagine(k).then((t) => { avanza?.(++n / nomi.length); return t; })));
    Object.assign(this, { bordo, vuota, coperchio, anello, pesci, stampa }); this.costruisci();
    Promise.all(['sgombro', 'tonno', 'sarde', 'sughi'].flatMap((k) => [this.immagine(`stampa-${k}`), this.immagine(`dentro-${k}`)])).catch(() => {});
  }
  piatto(tex, ordine, extra = {}) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, HL), new THREE.ShaderMaterial({ ...PRE, uniforms: { tx: { value: tex }, uA: { value: 1 } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform sampler2D tx;uniform float uA;varying vec2 v;void main(){vec4 c=texture2D(tx,v);c.rgb*=c.a;gl_FragColor=c*uA;}', ...extra }));
    m.renderOrder = ordine; m.frustumCulled = false; return m;
  }
  costruisci() {
    const { sc } = this;
    // fondo: colore pieno, onda che sale, mare vero
    this.fu = { uR: { value: new THREE.Vector2(1, 1) }, uT: { value: 0 }, c0: { value: new THREE.Color('#ff5b3a') }, c1: { value: new THREE.Color('#ff5b3a') }, uIri: { value: 0 }, uC: { value: new THREE.Vector2(.5, .5) }, uAlto: { value: -.2 }, uBasso: { value: -.2 }, tV: { value: null }, uV: { value: 0 }, uVa: { value: 1.896 }, cB: { value: new THREE.Color('#ffd02e') }, uLampo: { value: 0 } };
    const f = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: this.fu, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `
      uniform vec2 uR,uC;uniform float uT,uIri,uAlto,uBasso,uV,uVa,uLampo;uniform vec3 c0,c1,cB;uniform sampler2D tV;varying vec2 v;${RUMORE}
      float onda(float x,float t){return sin(x*5.+t*1.1)*.012+sin(x*11.-t*1.7)*.006+sin(x*2.1+t*.6)*.018;}
      void main(){float asp=uR.x/uR.y;vec2 p=(v-uC)*vec2(asp,1.);float d=length(p);float px=1.5/uR.y;
        vec3 c=mix(c0,c1,smoothstep(px,-px,d-uIri));
        float yA=uAlto+onda(v.x*asp,uT),yB=uBasso+onda(v.x*asp+3.,uT*1.1);
        c=mix(c,cB,smoothstep(px,-px,v.y-yB)*step(-.15,uBasso));
        float m=smoothstep(px,-px,v.y-yA)*smoothstep(-px,px,v.y-yB);
        if(m>0.){
          vec2 q=v;float r=asp/uVa;if(r>1.)q.y=(q.y-.5)/r+.5;else q.x=(q.x-.5)*r+.5;q+=vec2(n2(v*7.+uT*.4)-.5,n2(v*7.-uT*.3+9.)-.5)*.006;
          vec3 fin=mix(vec3(.02,.20,.52),vec3(.10,.62,.93),smoothstep(-.1,1.1,v.y+.25*(v.x-.5)));
          vec3 g=texture2D(tV,q).rgb;float l=dot(g,vec3(.3,.55,.15));vec3 vid=g*vec3(.55,.86,1.22)+vec3(0.,.015,.08);vid=mix(vid,fin*(.35+l*1.25),.35);
          float ray=pow(fb(vec2((v.x+v.y*.35)*6.-uT*.05,uT*.12)),2.2)*smoothstep(.05,1.,v.y);
          vec3 a=mix(fin+ray*.5,vid,uV);a+=uLampo*vec3(.5,.75,.85)*smoothstep(0.,1.,v.y);
          float ca=pow(1.-abs(fb(v*vec2(asp,1.)*4.+uT*.15)*2.-1.),7.);a+=ca*.10*v.y;
          float su=yA-v.y,gi=v.y-yB;a=mix(a,vec3(.62,.93,1.),smoothstep(.05,0.,su)*.55);a=mix(a,vec3(1.),smoothstep(.0065,.004,min(su,gi)));
          c=mix(c,a,m);}
        gl_FragColor=vec4(c,1.);}` }));
    f.renderOrder = -10; f.frustumCulled = false; sc.add(f);

    // latta
    const g = this.g = new THREE.Group(); sc.add(g);
    this.ombra = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.3), new THREE.ShaderMaterial({ ...PRE, uniforms: { uZ: { value: 0 }, uA: { value: 1 } }, vertexShader: 'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `
      varying vec2 p;uniform float uZ,uA;float b(vec2 q,vec2 s,float r){vec2 d=abs(q)-s+r;return length(max(d,0.))+min(max(d.x,d.y),0.)-r;}
      void main(){vec2 s=vec2(.485,.286);float k=smoothstep(.022,-.018,b(p-vec2(.004,-.012),s,.2))*.55,m=smoothstep(.10,-.07,b(p-vec2(.02,-.05-uZ*.1),s,.22))*.40,l=smoothstep(.30,-.2,b(p-vec2(.05,-.12-uZ*.2),s,.25))*.26;
      float a=1.-(1.-k)*(1.-m)*(1.-l);gl_FragColor=vec4(vec3(.05,.015,.07)*a,a)*uA;}` }));
    this.ombra.renderOrder = 2; g.add(this.ombra);
    this.mVuota = this.piatto(this.vuota, 3); this.mDentro = this.piatto(this.vuota, 4); this.mBordo = this.piatto(this.bordo, 9); g.add(this.mVuota, this.mDentro, this.mBordo);
    // olio
    const vernice = (blendSrc, blendDst, corpo, o) => { const q = this.piatto(this.vuota, o, { blendSrc, blendDst, uniforms: { tx: { value: this.vuota }, uF: { value: 0 }, uT: this.fu.uT, uP: { value: new THREE.Vector2() } }, fragmentShader: `
      uniform sampler2D tx;uniform float uF,uT;uniform vec2 uP;varying vec2 v;${RUMORE}
      void main(){float m=texture2D(tx,v).a;vec2 p=(v-vec2(.42,.55))*vec2(1.,.72);float d=length(p)+(n2(v*9.)-.5)*.07+(n2(v*22.+4.)-.5)*.02;float R=uF*.72;float w=smoothstep(0.,.012,R-d)*m;
      float men=smoothstep(.0,.006,R-d)*smoothstep(.022,.008,R-d)*step(uF,.995);vec2 q=v*vec2(1.66,1.)+uP*.035;${corpo}}` }); g.add(q); return q; };
    // l'olio filtra la luce (moltiplica) e poi riflette (somma)
    this.olio = vernice(THREE.DstColorFactor, THREE.ZeroFactor, 'float o=smoothstep(.0,.30,min(min(v.x-.05,.95-v.x)*1.66,min(v.y-.08,.92-v.y)));vec3 c=mix(vec3(.97,.74,.36),vec3(1.12,1.01,.74),o);c*=1.+.10*(n2(q*4.+uT*.08)-.5);gl_FragColor=vec4(mix(vec3(1.),c,w),1.);', 7);
    this.lustro = vernice(THREE.OneFactor, THREE.OneFactor, 'float e=n2(q*vec2(3.2,2.2)+vec2(uT*.06,-uT*.04)),e2=n2(q*vec2(11.,5.)-uT*.07);float s=smoothstep(.60,.92,e*.72+e2*.34)*.34;float b=exp(-pow((q.x*.75+q.y-.95-.05*sin(uT*.4)+(e2-.5)*.10)*9.,2.))*.20;gl_FragColor=vec4(vec3(1.,.95,.80)*(s+b+men*.7)*w,0.);', 7.2);
    // ombra del rotolo dentro la latta
    this.ombraR = this.piatto(this.vuota, 8, { uniforms: { tx: { value: this.vuota }, uX: { value: 0 }, uA: { value: 0 } }, fragmentShader: `uniform sampler2D tx;uniform float uX,uA;varying vec2 v;void main(){float m=texture2D(tx,v).a;float d=v.x-.5-uX;float a=(d<0.?exp(d/.05)*.72+exp(d/.16)*.25:.97)*m*uA;gl_FragColor=vec4(vec3(.03,.02,.05)*a,a);}` }); g.add(this.ombraR);

    // coperchio: striscia che si arrotola a spirale
    const cg = new THREE.PlaneGeometry(1, HL, 420, 1);
    this.cu = { tM: { value: this.coperchio }, tS: { value: this.stampa }, uF: { value: 0 }, uL: { value: 0 }, uAn: { value: 0 }, uP: { value: new THREE.Vector2() } };
    this.cop = new THREE.Mesh(cg, new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, uniforms: this.cu, vertexShader: `
      uniform float uF;varying vec2 v;varying float vTh,vS;varying vec3 vN;const float XL=${XL},T=${T},R0=${R0};
      void main(){v=uv;float s=position.x-XL,a=uF-s;vec3 p=position;vTh=0.;vN=vec3(0.,0.,1.);vS=s;
        if(a>0.&&uF>0.){float R=sqrt(R0*R0+uF*T/3.14159);float D=sqrt(max(R*R-a*T/3.14159,0.));float th=(R-D)*6.28318/T;float r=D;p.x=XL+uF-r*sin(th);p.z=R-r*cos(th);vTh=th;vN=vec3(-sin(th),0.,-cos(th));}
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`, fragmentShader: `
      uniform sampler2D tM,tS;uniform float uF,uL,uAn;uniform vec2 uP;varying vec2 v;varying float vTh,vS;varying vec3 vN;const float XL=${XL},T=${T},R0=${R0};
      float box(float x,float c,float w,float s){return smoothstep(w+s,w,abs(x-c));}
      void main(){vec4 m=texture2D(tM,v);if(m.a<.35)discard;float al=smoothstep(.35,.75,m.a);float L=dot(m.rgb,vec3(.333));vec3 c;
        float gr=(L-texture2D(tM,v,3.).g)*1.6;
        vec3 st=texture2D(tS,v).rgb;vec3 ink=st*clamp(.34+L*.92,0.,1.25)+clamp(L-.8,0.,1.)*.7;
        float gl=exp(-pow((v.x*.8+v.y*.6-.72-uP.x*.35)*5.,2.));ink+=gl*.10;
        if(vTh<=.0001){c=ink;float R=sqrt(R0*R0+uF*T/3.14159);float d=vS-uF;c*=1.-.62*exp(-max(d-R*.55,0.)/.035)*step(.001,uF);c*=1.-uL*.0;}
        else{vec3 n=vN;bool sotto=n.z>0.;if(!sotto){n=-n;}float ps=atan(n.x,n.z);
          float I=.40+.95*box(ps,-.62,.10,.16)+.42*box(ps,-.18,.22,.22)+.55*box(ps,.52,.05,.10)+.16*box(ps,1.0,.12,.2);I*=smoothstep(1.62,1.2,abs(ps))*.65+.35;
          I*=mix(.80,1.08,v.y);I+=gr*(.35+I*.6);
          vec3 oro=vec3(1.04,.93,.68);c=sotto?mix(vec3(I)*oro,vec3(I),smoothstep(.75,1.25,I)*.7):ink*(I*.9+.15);}
        gl_FragColor=vec4(c*al,al);}`, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }));
    this.cop.renderOrder = 10; this.cop.frustumCulled = false; this.cop.onBeforeRender = (r) => r.clearDepth(); g.add(this.cop);
    const ax0 = -.5 + .04711, ax1 = -.5 + .38116, ay0 = HL * (.5 - .6870), ay1 = HL * (.5 - .30257);
    const ag = new THREE.PlaneGeometry(ax1 - ax0, ay1 - ay0); const perno = -.408; ag.translate((ax0 + ax1) / 2 - perno, (ay0 + ay1) / 2, 0);
    this.linguetta = new THREE.Group(); this.linguetta.position.set(perno, 0, .004);
    this.ane = new THREE.Mesh(ag, new THREE.ShaderMaterial({ ...PRE, side: THREE.DoubleSide, uniforms: { tx: { value: this.anello }, uA: { value: 1 }, uS: { value: 0 } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform sampler2D tx;uniform float uA,uS;varying vec2 v;void main(){vec4 c=texture2D(tx,v,uS*3.);c.rgb=mix(c.rgb*1.06,vec3(.02,.02,.06),uS)*c.a;gl_FragColor=c*uA*mix(1.,.42,uS);}' }));
    this.ane.renderOrder = 12; const om = this.aneOmbra = this.ane.clone(); om.material = this.ane.material.clone(); om.material.uniforms.tx.value = this.anello; om.material.uniforms.uS.value = 1; om.renderOrder = 11; om.position.set(.006, -.011, -.002);
    this.linguetta.add(this.ane); this.lingOmbra = new THREE.Group(); this.lingOmbra.position.copy(this.linguetta.position); this.lingOmbra.add(om); g.add(this.linguetta, this.lingOmbra);

    // sale
    const ns = this.stretto ? 700 : 1500, sp = new Float32Array(ns * 3), sq = new Float32Array(ns * 3); let k = 0, j = 0;
    while (k < ns) { const x = seme(j++) * .9 - .45, y = seme(j++) * .52 - .26; const dx = Math.max(Math.abs(x) - .28, 0), dy = Math.max(Math.abs(y) - .10, 0); if (dx * dx + dy * dy > .0238) continue; sp.set([x, y, 0], k * 3); sq.set([seme(j++), .5 + seme(j++) ** 2 * 1.5, seme(j++) * 6.28], k * 3); k++; }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); sg.setAttribute('q', new THREE.BufferAttribute(sq, 3));
    this.sale = new THREE.Points(sg, new THREE.ShaderMaterial({ ...PRE, uniforms: { uS: { value: 0 }, uG: { value: 5 }, uA: { value: 1 } }, vertexShader: `attribute vec3 q;uniform float uS,uG;varying float r,al;void main(){float t=clamp((uS*1.45-q.x)/.42,0.,1.);vec3 p=position;p.z=(1.-t)*(1.-t)*1.1;p.x+=(1.-t)*(q.x-.5)*.5;p.y+=(1.-t)*.45;r=q.z+(1.-t)*9.;al=smoothstep(0.,.12,t);vec4 e=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*e;gl_PointSize=uG*q.y*(1.+(1.-t)*1.1);}`, fragmentShader: 'uniform float uA;varying float r,al;void main(){vec2 p=gl_PointCoord-.5;p=mat2(cos(r),-sin(r),sin(r),cos(r))*p;vec2 a=abs(p);float m=smoothstep(.36,.29,max(a.x,a.y*1.15));vec2 s=gl_PointCoord-.62;float o=smoothstep(.38,.1,length(s))*.4*(1.-m);float l=.80+.28*step(p.x,p.y)-.18*smoothstep(.05,.3,a.x+a.y-.25);gl_FragColor=vec4(vec3(l*.98,l,min(l*1.03,1.))*m,m*.94+o)*al*uA;}' }));
    this.sale.renderOrder = 6; this.sale.frustumCulled = false; g.add(this.sale);

    // pesci
    const vs = (coda) => `attribute vec3 iP;attribute vec4 iA;attribute vec4 iB;uniform float uT,uAz;varying vec2 v;varying vec4 b;varying float vx;void main(){v=uv;b=iB;vec3 p=position;vx=p.x;float c=smoothstep(.35,-.5,p.x);p.y+=sin(p.x*7.+uT*iB.w+iA.w*6.28)*(.004+.03*c*c)*iA.z*${coda};p.y*=iA.z>.5?1.:1.;p.xy*=iA.y;p.y*=iB.z;float s=sin(iA.x),k=cos(iA.x);p.xy=mat2(k,s,-s,k)*p.xy;p+=iP;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`;
    const fs = (corpo) => `uniform sampler2D tx,tM;uniform float uT,uAcqua,uOm;uniform vec2 uR;varying vec2 v;varying vec4 b;varying float vx;void main(){float riga=floor(fract(b.x)*8.);float l=floor(b.x);vec2 u=vec2(v.x,(7.-riga+clamp(v.y,.02,.98))/8.);vec4 c=texture2D(tx,u,b.y);c.a*=smoothstep(0.,.05,v.y)*smoothstep(1.,.95,v.y);${corpo}}`;
    const pg = new THREE.PlaneGeometry(1, 170 / 1024, 28, 1);
    const crea = (n, ordine, corpo, coda = '1.') => {
      const ig = new THREE.InstancedBufferGeometry(); ig.index = pg.index; ig.setAttribute('position', pg.attributes.position); ig.setAttribute('uv', pg.attributes.uv); ig.instanceCount = 0;
      const a = {}; for (const [q, d] of [['iP', 3], ['iA', 4], ['iB', 4]]) { a[q] = new THREE.InstancedBufferAttribute(new Float32Array(n * d), d); a[q].setUsage(THREE.DynamicDrawUsage); ig.setAttribute(q, a[q]); }
      const m = new THREE.Mesh(ig, new THREE.ShaderMaterial({ ...PRE, side: THREE.DoubleSide, uniforms: { tx: { value: this.pesci }, tM: { value: this.vuota }, uT: this.fu.uT, uAcqua: { value: 0 }, uOm: { value: 1 }, uR: this.fu.uR, uAz: { value: 0 } }, vertexShader: vs(coda), fragmentShader: fs(corpo) })); m.renderOrder = ordine; m.frustumCulled = false; m.a = a; return m;
    };
    const luce = `float y=v.y-.5;float gl=pow(max(0.,sin(vx*4.-uT*.9+b.w*3.+b.x*9.)),10.);c.rgb+=c.rgb*gl*.75*smoothstep(.3,.0,abs(y-.08));c.rgb=(c.rgb-.5)*1.10+.52;float pr=l*.25;vec3 blu=vec3(.05,.36,.72);c.rgb=mix(c.rgb,mix(c.rgb*vec3(.55,.88,1.12),blu,pr*.75),uAcqua);`;
    this.dietro = crea(this.N, 1, luce + 'c.rgb*=c.a;gl_FragColor=c;'); this.davanti = crea(this.N, 22, luce + 'c.rgb*=c.a;gl_FragColor=c;');
    this.ombre = crea(this.N, 21, 'float a=c.a*uOm*.30;gl_FragColor=vec4(vec3(.04,.01,.06)*a,a);'); sc.add(this.dietro, this.ombre, this.davanti);
    // pesci gia' in latta (coordinate della latta)
    this.dentroP = crea(20, 5, `vec2 q=vec2(b.y,b.w);c=texture2D(tx,u);c.a*=smoothstep(0.,.05,v.y)*smoothstep(1.,.95,v.y);float y=v.y-.5;c.rgb*=1.06-.62*smoothstep(.12,.46,abs(y));c.rgb=(c.rgb-.5)*1.32+.54;c.rgb*=c.a;gl_FragColor=c;`, '0.'); g.add(this.dentroP);
    this.dati = Array.from({ length: this.N }, (_, i) => ({ r: seme(i + 1), s: seme(i + 91), u: seme(i + 201), w: seme(i + 333), k: seme(i + 477), riga: i % 8, ex: 0, ey: 0 }));
    this.posti = Array.from({ length: POSTI }, (_, i) => { const orlo = Math.abs(i - (POSTI - 1) / 2) - (POSTI - 1) / 2 + 2; return { x: -.406 + i * .812 / (POSTI - 1), y: (seme(i + 5) - .5) * .014, a: (i % 2 ? 1 : -1) * Math.PI / 2 + (seme(i + 9) - .5) * .06, l: orlo > 1.5 ? .40 : orlo > .5 ? .468 : .515, riga: (i * 3 + 1) % 8 }; });
    this.disponi(POSTI);
  }
  disponi(quanti, pesi) {
    const { iP, iA, iB } = this.dentroP.a; let n = 0;
    for (let i = 0; i < POSTI; i++) { if (pesi ? pesi[i] < .995 : i >= quanti) continue; const p = this.posti[i]; iP.setXYZ(n, p.x, p.y, 0); iA.setXYZW(n, p.a, p.l, 0, 0); iB.setXYZW(n, p.riga / 8 + .01, 0, i % 2 ? 1 : -1, 0); n++; }
    this.dentroP.geometry.instanceCount = n; iP.needsUpdate = iA.needsUpdate = iB.needsUpdate = true;
  }
  misura(w, h) {
    this.w = w; this.h = h; const dpr = Math.min(devicePixelRatio || 1, this.stretto ? 1.6 : 1.75); this.r.setPixelRatio(dpr); this.r.setSize(w, h, false); this.fu.uR.value.set(w, h);
    const d = h / 2 / Math.tan(15 * Math.PI / 180); this.cam.aspect = w / h; this.cam.position.set(0, 0, d); this.cam.far = d * 3; this.cam.near = d * .05; this.cam.updateProjectionMatrix(); this.sale.material.uniforms.uG.value = (this.stretto ? 3.4 : 5.2) * dpr * Math.max(1, w / 1500);
  }
  // strada di ogni pesce in un istante: anello attorno alla latta, poi vortice in mare
  strada(d, t, mare, stringe, i) {
    const { w, h } = this, st = this.stretto;
    const fi = t * .34 + (i < 34 ? d.r * 5.3 : d.r * TAU), ra = 1 + (d.u - .5) * .42;
    const hx = w * (st ? .70 : .545) * ra * Math.cos(fi), hy = h * (st ? .30 : .40) * ra * Math.sin(fi) + (st ? h * .08 : 0) + (d.w - .5) * h * .16;
    const r = (.30 + .85 * Math.sqrt(d.r)) * (1 - stringe * .38), a = d.s * TAU + t * .42 / (.45 + r * .8);
    const mx = w * (st ? 0 : .10 * (1 - stringe)) + Math.max(w, h * .9) * .52 * r * Math.cos(a), my = h * .56 * r * Math.sin(a) + Math.sin(a * 2 + d.u * 5) * h * .05;
    return [lerp(hx, mx, mare), lerp(hy, my, mare), -Math.sin(fi)];
  }
  pesciVivi(S) {
    const { w, h, N } = this, { mare, stringe, m, attivi } = S; const L = { d: [this.dietro, 0], f: [this.davanti, 0], o: [this.ombre, 0] }; const pesi = []; const gx = this.g.position, ang = this.g.rotation.z, sc = this.g.scale.x;
    const metti = (o, x, y, z, a, l, on, fa, riga, bl, fl, ve) => { const [q, n] = o; fl = (fl < 0 ? -1 : 1) * Math.max(.5, Math.abs(fl)); q.a.iP.setXYZ(n, x, y, z); q.a.iA.setXYZW(n, a, l, on, fa); q.a.iB.setXYZW(n, riga, bl, fl, ve); o[1]++; };
    const u = Math.max(w, h * .62);
    for (let i = 0; i < N; i++) {
      const d = this.dati[i]; const primo = i < attivi; let vis = primo ? 1 : mare; if (vis <= 0) continue;
      const t = this.passo + d.k * .6; const [x0, y0, pr] = this.strada(d, t, mare, stringe, i), [x1, y1] = this.strada(d, t + .05, mare, stringe, i); let x = x0, y = y0 + S.sy, a = Math.atan2(y1 - y0, x1 - x0);
      if (!primo) y -= (1 - vis) * h * 1.25;
      // scappano dal puntatore
      const ddx = x + d.ex - this.pt.px, ddy = y + d.ey - this.pt.py, q = Math.hypot(ddx, ddy), rg = u * .12; const sp = q < rg ? (1 - q / rg) * rg * .9 : 0; d.ex = lerp(d.ex, ddx / (q + 1) * sp, .08); d.ey = lerp(d.ey, ddy / (q + 1) * sp, .08); x += d.ex; y += d.ey;
      const fuori = i < POSTI ? 1 - tra(tra(m, .385 + i * .0062, .475 + i * .0062), .1, .6) : 1; if (S.testo * fuori > 0 && !this.stretto) { const tx = (x + w * .335) / (w * .235), ty = (y - h * .0) / (h * .27), q2 = Math.hypot(tx, ty); if (q2 < 1.5) { const k = (Math.pow(q2 / 1.5, .28) * 1.5 / (q2 + .001) - 1) * S.testo * fuori * .8; x += tx * k * w * .235; y += ty * k * h * .27; } }
      // la frase e i pulsanti restano liberi
      if (S.libero > 0) { const alto = h * (this.stretto ? .04 : .10), corsia = h * (this.stretto ? .05 + d.k * .12 : .04 + d.k * .17); if (y < -alto) y = lerp(y, -alto - corsia * (1 - Math.exp((y + alto) / corsia)), S.libero); }
      const pf = mare > .5 ? (i % 5) / 4 : (pr < 0 ? .85 : 0); // 0 vicino, 1 lontano
      let l = lerp(pr < 0 ? .092 + d.w * .03 : .15 + d.w * .07, [.23, .155, .12, .09, .068][i % 5] * (.85 + d.w * .3), mare) * u * (this.stretto ? 1.35 : 1), bl = lerp(pr < 0 ? 1. : .1, [1.1, 0, .2, .7, 1.1][i % 5], mare);
      let fl = girato(a), z = 0, onda = 1;
      if (i < POSTI) {
        const p = tra(m, .385 + i * .0062, .475 + i * .0062); pesi[i] = p; if (p >= .995) continue;
        if (p > 0) { const o = this.posti[i], c = Math.cos(ang), s = Math.sin(ang), tx = gx.x + (o.x * c - o.y * s) * sc, ty = gx.y + (o.x * s + o.y * c) * sc, e = 1 - (1 - p) ** 2; x = lerp(x, tx, e) + Math.sin(p * Math.PI) * w * .05 * (i % 2 ? 1 : -1); y = lerp(y, ty, e); a = giroCorto(a, o.a + ang, tra(p, .1, .85)); l = lerp(l, o.l * sc, e); fl = lerp(fl, i % 2 ? 1 : -1, tra(p, .3, .9)); bl = lerp(bl, 0, e); onda = 1 - e; z = Math.sin(p * Math.PI) * 60; }
      } else if (m > .28) { const e = tra(m, .30 + d.r * .10, .47 + d.r * .10); if (e >= 1) continue; const v = d.u * 1.1 + .1; x += Math.cos(v) * w * 1.5 * e * e; y += Math.sin(v) * h * 1.5 * e * e; a = giroCorto(a, v, tra(e, 0, .5)); fl = girato(a); }
      if (Math.abs(x) > w * .5 + l * .6 || Math.abs(y) > h * .5 + l * .6) continue;
      const r = (d.riga + .06) / 8 + Math.round(pf * 3), ve = 7 + d.w * 5;
      if (pr < 0 && mare < .5) metti(L.d, x, y, 0, a, l, onda, d.s, r, bl, fl, ve); else { metti(L.f, x, y, z, a, l, onda, d.s, r, bl, fl, ve); if (S.ombra > 0 && L.o[1] < N) metti(L.o, x + l * .05, y - l * lerp(.16, .03, pesi[i] || 0), 0, a, l, onda, d.s, r, 2.6, fl, ve); }
    }
    for (const k in L) { const [q, n] = L[k]; q.geometry.instanceCount = n; q.a.iP.needsUpdate = q.a.iA.needsUpdate = q.a.iB.needsUpdate = true; q.visible = n > 0; }
    this.dietro.material.uniforms.uAcqua.value = this.davanti.material.uniforms.uAcqua.value = S.acqua; this.ombre.material.uniforms.uOm.value = S.ombra; return pesi;
  }
  // apre 0..1: prima l'anello si alza, poi il coperchio si arrotola
  coperchioA(v, alto = 0) {
    this.apre = v; const f = tra(v, 0, .13) * .999, F = clamp((v - .09) / .91) * LUNGO; this.cu.uF.value = F; const an = f * 1.75; this.linguetta.rotation.y = this.lingOmbra.rotation.y = -an; const s = 1 - tra(v, .11, .19); this.ane.material.uniforms.uA.value = s; this.aneOmbra.material.uniforms.uA.value = s * (1 - f * .9); this.linguetta.visible = this.lingOmbra.visible = s > .01;
    this.lingOmbra.scale.x = 1; this.ombraR.material.uniforms.uX.value = XL + F; this.ombraR.material.uniforms.uA.value = F > .001 ? 1 : 0; if (alto > 0) this.ombraR.material.uniforms.uA.value = 0;
    this.cop.position.z = alto * 1.2; this.linguetta.position.z = .004 + alto * 1.2; this.lingOmbra.position.z = .002 + alto * 1.2;
  }
  maniglia() { // dove sta il rotolo sullo schermo, per il comando in HTML
    const F = this.cu.uF.value, chiuso = this.apre < .06, x = chiuso ? -.21 : XL + F, v = new THREE.Vector3(x, 0, .06); this.g.updateMatrixWorld(); v.applyMatrix4(this.g.matrixWorld).project(this.cam); return { x: (v.x + 1) / 2 * this.w, y: (1 - v.y) / 2 * this.h, l: this.g.scale.x * LUNGO, r: this.g.rotation.z, s: this.g.scale.x };
  }
  disegna(S, dt) {
    const u = this.fu; this.t += dt; u.uT.value = this.t; this.passo += dt * (1 + S.corsa); const { w, h, g } = this;
    u.uAlto.value = S.alto; u.uBasso.value = S.basso; u.uIri.value = S.iride; u.uC.value.set(.5 + S.x / w, .5 + S.y / h); u.uLampo.value = S.lampo; u.uV.value = S.video;
    g.visible = S.latta; g.position.set(S.x, S.y, 0); const fl = this.calma ? 0 : 1; g.position.y += Math.sin(this.t * .8) * h * .006 * fl; g.rotation.set(-this.pt.y * .07 * fl, this.pt.x * .09 * fl, S.rot + Math.sin(this.t * .5) * .008 * fl); g.scale.setScalar(S.largo);
    this.cu.uP.value.set(this.pt.x, this.pt.y); this.lustro.material.uniforms.uP.value.set(this.pt.x, this.pt.y); this.cop.visible = S.coperchio; if (!S.coperchio) { this.linguetta.visible = this.lingOmbra.visible = false; this.ombraR.material.uniforms.uA.value = 0; } else this.coperchioA(S.apre, S.cala);
    const alici = S.dentro === 'alici'; this.mDentro.visible = !alici; if (!alici && this.pronti?.[S.dentro]) this.mDentro.material.uniforms.tx.value = this.pronti[S.dentro]; this.dentroP.visible = alici;
    this.olio.visible = this.lustro.visible = alici && S.olio > 0; this.olio.material.uniforms.uF.value = this.lustro.material.uniforms.uF.value = S.olio; this.sale.visible = S.sale > 0 && S.olio < 1; this.sale.material.uniforms.uS.value = S.sale; this.sale.material.uniforms.uA.value = 1 - tra(S.olio, .15, .8);
    const pesi = this.pesciVivi(S); if (alici) this.disponi(POSTI, S.m > .3 && S.m < 1 ? pesi : null);
    this.r.clear(); this.r.render(this.sc, this.cam);
  }
  async prodotto(k) { this.pronti ||= {}; if (k !== 'alici') { const [s, d] = await Promise.all([this.immagine(`stampa-${k}`), this.immagine(`dentro-${k}`)]); this.pronti[k] = d; this.cu.tS.value = s; } else this.cu.tS.value = this.stampa; }
  video(v) { const t = new THREE.VideoTexture(v); t.colorSpace = THREE.NoColorSpace; this.fu.tV.value = t; this.vel = v; v.addEventListener('loadeddata', () => { this.fu.uVa.value = v.videoWidth / v.videoHeight; this.vok = true; }, { once: true }); if (v.readyState >= 2) { this.fu.uVa.value = v.videoWidth / v.videoHeight; this.vok = true; } }
  colori(a, b) { this.fu.c0.value.set(a); this.fu.c1.value.set(b); }
}
