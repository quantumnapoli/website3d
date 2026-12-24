// PASSOLEGNO — la stanza vera. La foto fa da scena; le doghe sono geometria con la fotografia del legno sopra, nella stessa prospettiva della foto.
// Luce, ombre e riflessi della finestra sul pavimento posato vengono dal pavimento della foto (luce.webp), non da una luce inventata.
import * as THREE from 'three';
import { posa, caso } from './schemi.js';

// camera ricavata dai punti di fuga della foto (1800 × 1200): focale, orizzonte, altezza dell'occhio in metri
const F = 920, CX = 900, CY = 517, FW = 1800, FH = 1200, ALT = 1.15, SP = 0.015;
const D1 = [0.787, -0.617], D2 = [-0.617, -0.787], ANG = [0.42, -6.08]; // direzioni dei muri e angolo in fondo, piano xz
const AREA = [-0.32, -0.3, 4.72, 4.62];
const inMondo = (u, v) => [ANG[0] - u * D1[0] - v * D2[0], ANG[1] - u * D1[1] - v * D2[1]];
const lisc = (t) => t * t * (3 - 2 * t);

const VOLO = /* glsl */`
  attribute vec3 iPos; attribute vec4 iAssi; attribute vec4 iForma; attribute vec4 iCaso; attribute vec2 iStato;
  uniform float uTempo, uDestra, uBordo; uniform vec2 uMouse, uVia;
  mat3 ruota(vec3 a, float g){ float c=cos(g), s=sin(g), k=1.-c; return mat3(c+a.x*a.x*k, a.x*a.y*k+a.z*s, a.x*a.z*k-a.y*s, a.y*a.x*k-a.z*s, c+a.y*a.y*k, a.y*a.z*k+a.x*s, a.z*a.x*k+a.y*s, a.z*a.y*k-a.x*s, c+a.z*a.z*k); }
  // t=0 fuori campo in alto, t=1 incastrata. Negli ultimi istanti scende e scivola contro la vicina.
  void vola(float t, out vec3 p, out mat3 R, out float alto){
    float a = clamp(t/.84, 0., 1.), b = smoothstep(.84, 1., t), k = 1.-a; k = k*k*(1.6-.6*k);
    vec3 lungo = vec3(iAssi.x, 0., iAssi.y);
    vec3 arrivo = iPos + vec3(0., .055*(1.-b), 0.) + lungo*.07*(1.-b)*step(.0001, 1.-t);
    vec3 via = vec3(uVia.x+uVia.y*iCaso.x, ${ALT.toFixed(2)}+.95+.7*iCaso.y, -1.25-1.5*iCaso.z);
    vec3 mezzo = mix(iPos, via, .5) + vec3((iCaso.y-.5)*.9, .55+.5*iCaso.x, (iCaso.w-.5)*.7);
    if(iCaso.z>uDestra || iPos.x>.6){ via = vec3(uBordo+(uDestra<0.?.4:.8)*iCaso.x, uDestra<0. ? 1.15+1.15*iCaso.y : .95+.42*iCaso.y, -1.35-.75*iCaso.w); mezzo = mix(iPos, via, .5) + vec3(0., (uDestra<0.?.4:.2)+.3*iCaso.y, 0.); } // una parte entra da destra, ad altezza d'occhio
    float q = 1.-k; p = k*k*via + 2.*k*q*mezzo + q*q*arrivo;
    float su = smoothstep(0., .25, k);
    p += su*vec3(uMouse.x*.09*(iCaso.x+.3), sin(uTempo*.9+iCaso.w*30.)*.028 - uMouse.y*.05*iCaso.y, cos(uTempo*.7+iCaso.x*30.)*.02);
    vec3 asse = normalize(vec3(iCaso.x-.5, .35*(iCaso.y-.5), iCaso.z-.35));
    R = ruota(asse, k*(1.5+1.5*iCaso.w)*(iCaso.y>.5?1.:-1.) + su*.05*sin(uTempo*.6+iCaso.z*20.));
    p.y += iStato.y; alto = p.y;
  }`;

export async function creaStanza(canvas, { mobile = false, legno = 'naturale', schema = 'italiana', nitidezza = 1.5 } = {}) {
  const R = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance' });
  R.setClearColor(0, 0); const dpr = Math.min(devicePixelRatio || 1, mobile ? 1.6 : nitidezza); R.setPixelRatio(dpr); R.autoClear = true;
  const scena = new THREE.Scene(), cam = new THREE.Camera(); cam.position.set(0, ALT, 0); cam.updateMatrixWorld();
  const tl = new THREE.TextureLoader(), tex = async (n, srgb, mip) => { const t = await tl.loadAsync(`media/${n}.webp`); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.flipY = false; t.generateMipmaps = !!mip; t.minFilter = mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.anisotropy = 4; return t; };
  const tavole = new Map();
  const caricaLegno = (n) => { if (!tavole.has(n)) tavole.set(n, (async () => {
    const im = new Image(); im.src = `media/legno-${n}.webp`; await im.decode(); const c = document.createElement('canvas'), w = 256, h = mobile ? 768 : 1536; c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }), dati = new Uint8Array(w * h * 4 * 8);
    for (let i = 0; i < 8; i++) { x.drawImage(im, i * 256, 0, 256, 1536, 0, 0, w, h); dati.set(x.getImageData(0, 0, w, h).data, i * w * h * 4); }
    const t = new THREE.DataArrayTexture(dati, w, h, 8); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = Math.min(12, R.capabilities.getMaxAnisotropy()); t.needsUpdate = true; return t;
  })()); return tavole.get(n); };
  const [foto, luce, masch, l0] = await Promise.all([tex(mobile ? 'stanza-p' : 'stanza', true, true), tex('luce', false, true), tex('maschere', false, false), caricaLegno(legno)]);

  const U = {
    uFoto: { value: foto }, uLuce: { value: luce }, uMasch: { value: masch }, uA: { value: l0 }, uB: { value: l0 }, uOnda: { value: 1 },
    uRett: { value: new THREE.Vector4() }, uSchermo: { value: new THREE.Vector2(1, 1) }, uDpr: { value: dpr }, uTaglio: { value: new THREE.Vector4(-999, -999, 99999, 40) },
    uMuro: { value: new THREE.Color(1, 1, 1) }, uTinta: { value: 0 }, uTempo: { value: 0 }, uDestra: { value: mobile ? -1 : 0.62 }, uBordo: { value: 2.9 }, uMouse: { value: new THREE.Vector2() }, uVia: { value: new THREE.Vector2(0, 1) }, uLucido: { value: 0.75 }, uSfoca: { value: 1.2 },
  };
  const COMUNE = /* glsl */`
    uniform sampler2D uFoto, uLuce, uMasch; uniform vec4 uRett, uTaglio; uniform vec2 uSchermo; uniform float uDpr;
    vec2 pixel(){ vec2 p = gl_FragCoord.xy/uDpr; return vec2(p.x, uSchermo.y-p.y); }
    vec2 suFoto(vec2 p){ return (p-uRett.xy)/uRett.zw; }
    // bordo a denti di spina: destra (z), alto (y), basso (x negativo = spento)
    float denti(float s){ float a=uTaglio.w; return abs(fract(s/(2.*a))-.5)*2.*a; }
    float dentro(vec2 p){ float d = min(uTaglio.z-denti(p.y)-p.x, p.y-uTaglio.y-denti(p.x)); if(uTaglio.x>0.) d=min(d, uTaglio.x-p.y-denti(p.x)); return clamp(d*.72*uDpr+.5, 0., 1.); }
  `;
  /* la foto, con la parete che si puo' ridipingere */
  const sfondo = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: U, depthTest: false, depthWrite: false, transparent: true,
    vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: COMUNE + /* glsl */`
      uniform vec3 uMuro; uniform float uTinta;
      void main(){ vec2 p=pixel(), f=suFoto(p); float a=dentro(p)*step(0.,f.x)*step(f.x,1.)*step(0.,f.y)*step(f.y,1.); if(a<=0.) discard;
        vec3 c=texture2D(uFoto,f).rgb; float m=texture2D(uMasch,f).g; float y=dot(c,vec3(.2126,.7152,.0722))/.30;
        vec3 v=uMuro*min(y,1.)+ (vec3(1.)-uMuro*.45)*clamp((y-1.)*.42,0.,1.); c=mix(c, v, m*uTinta);
        gl_FragColor=vec4(c,1.); 
        #include <colorspace_fragment>
        gl_FragColor.a=a; gl_FragColor.rgb*=a; }` }));
  sfondo.material.blending = THREE.CustomBlending; sfondo.material.blendSrc = THREE.OneFactor; sfondo.material.blendDst = THREE.OneMinusSrcAlphaFactor;
  sfondo.frustumCulled = false; sfondo.renderOrder = -1; scena.add(sfondo);

  /* una doga: tavola + linguetta (il maschio dell'incastro) */
  function geoDoga() {
    const P = [], N = [], T = [], I = [];
    const scatola = (x0, x1, y0, y1, z0, z1, tipo) => { // x,z in frazioni o metri secondo il tipo
      const f = [[[x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0],[0,1,0]],[[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1],[0,-1,0]],[[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1],[0,0,1]],[[x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0],[0,0,-1]],[[x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],[1,0,0]],[[x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0],[-1,0,0]]];
      for (const [a, b, c, d, n] of f) { const o = P.length / 3; for (const v of [a, b, c, d]) { P.push(...v); N.push(...n); T.push(tipo); } I.push(o, o + 1, o + 2, o, o + 2, o + 3); }
    };
    scatola(-0.5, 0.5, 0, 1, -0.5, 0.5, 0); scatola(-0.485, 0.485, 0.3, 0.58, 0.5, 0.546, 1);
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('tipo', new THREE.Float32BufferAttribute(T, 1)); g.setIndex(I); return g;
  }
  const MAX = 620, attr = (n, d) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(MAX * n), n); if (d) a.setUsage(THREE.DynamicDrawUsage); return a; };
  const aPos = attr(3), aAssi = attr(4), aForma = attr(4), aCaso = attr(4), aStato = attr(2, true);
  const gD = geoDoga(), gO = new THREE.InstancedBufferGeometry(); gO.setAttribute('position', new THREE.Float32BufferAttribute([-1,0,-1, 1,0,-1, 1,0,1, -1,0,1], 3)); gO.setIndex([0,1,2,0,2,3]);
  for (const g of [gD, gO]) { g.setAttribute('iPos', aPos); g.setAttribute('iAssi', aAssi); g.setAttribute('iForma', aForma); g.setAttribute('iCaso', aCaso); g.setAttribute('iStato', aStato); }

  const doghe = new THREE.Mesh(gD, new THREE.ShaderMaterial({ uniforms: U, side: THREE.DoubleSide, transparent: true,
    vertexShader: VOLO + /* glsl */`
      attribute float tipo; varying vec3 vN, vM, vL; varying vec4 vC, vF; varying float vAlto, vTipo, vOrd;
      void main(){ float t=iStato.x; vec3 p; mat3 R; float alto; vola(t,p,R,alto);
        vec3 l=vec3(position.x*iForma.x, position.y*${SP}, position.z*iForma.y); if(tipo>.5) l.z = iForma.y*.5 + (position.z-.5)*.13; 
        vec3 A=vec3(iAssi.x,0.,iAssi.y), B=vec3(iAssi.z,0.,iAssi.w); float x=l.x+iForma.z*l.z;
        vec3 o=R*(A*x+B*l.z+vec3(0.,l.y,0.)); vec3 m=p+o; vM=m; vL=vec3(l.x,position.y,l.z);
        vN=R*(A*normal.x+B*normal.z+vec3(0.,normal.y,0.)); vC=iCaso; vF=iForma; vAlto=alto; vTipo=tipo+normal.y*10.; vOrd=iPos.y+iForma.w;
        gl_Position = t<=0. ? vec4(2.,2.,2.,1.) : projectionMatrix*viewMatrix*vec4(m,1.); }`,
    fragmentShader: COMUNE + /* glsl */`
      precision highp sampler2DArray; uniform sampler2DArray uA, uB; uniform float uOnda, uLucido, uSfoca;
      varying vec3 vN, vM, vL; varying vec4 vC, vF; varying float vAlto, vTipo, vOrd;
      vec3 legno(sampler2DArray s, vec2 uv){ return texture(s, vec3(uv, floor(vC.x*7.999))).rgb; }
      void main(){ vec2 p=pixel(), f=suFoto(p); float aria=smoothstep(.004,.12,vAlto);
        float m=texture2D(uMasch,f).r*step(0.,f.x)*step(f.x,1.)*step(f.y,1.)*dentro(p); float a=mix(m,1.,smoothstep(.02,.2,vAlto)); if(a<.004) discard;
        float su=vTipo-floor(vTipo/10.+.5)*10.; bool sopra=vTipo>5., sotto=vTipo<-5.;
        vec2 uv=vec2(vL.z/vF.y+.5, vL.x/(vF.x+vF.y*abs(vF.z))+.5); if(vC.y>.5) uv.y=1.-uv.y; if(vC.z>.5) uv.x=1.-uv.x;
        float w=smoothstep(0.,.12,uOnda*1.12-vF.w); vec3 c = w<=0. ? legno(uA,uv) : w>=1. ? legno(uB,uv) : mix(legno(uA,uv),legno(uB,uv),w);
        c*=.93+.15*vC.w; float grana=dot(c,vec3(.33));
        if(!sopra){ // fianchi e rovescio: strato nobile sopra, multistrato chiaro sotto
          vec3 ply=mix(vec3(.60,.43,.27),vec3(.44,.29,.165),step(.5,fract(vL.y*4.5+.1)))*(.9+.3*grana); if(sotto) ply=mix(vec3(dot(c,vec3(.33))),c,.75)*vec3(.92,.86,.78);
          c = vL.y>.72 && !sotto && su<.5 ? c*.9 : ply; if(su>.5) c=vec3(.60,.44,.28); }
        else { // spigolo vivo appena smussato: la fuga si assottiglia con la distanza
          float dx=(vF.x*.5-abs(vL.x))*(vF.z==0.?1.:.707), dz=vF.y*.5-abs(vL.z), d=min(dx,dz), fw=max(fwidth(d),.0003), largo=.0013;
          float r=(1.-smoothstep(largo-fw*.5, largo+fw, d))*clamp(largo*2.2/fw,.12,1.); c*=1.-.62*r; }
        // sul pavimento: la luce della foto. In volo: finestra radente piu' il chiaro del soffitto
        vec2 fl=clamp(f,vec2(.004),vec2(.996)); vec2 sg=vec2((vC.x-.5)*.008,(vC.y-.5)*.013)*smoothstep(.62,.85,f.y);
        float S=texture2D(uLuce,fl).r, G=textureLod(uLuce,fl+sg,uSfoca).g*.5;
        vec3 giu=c*min(S/.47,1.28)*1.12 + G*uLucido*vec3(.86,.94,1.)*(.55+1.1*grana);
        vec3 n=normalize(vN), v=normalize(vec3(0.,${ALT},0.)-vM), L=normalize(vec3(-.42,.36,-.83)); float nl=max(dot(n,L),0.), h=pow(max(dot(n,normalize(L+v)),0.),46.);
        vec3 volo=c*(.5+.24*max(n.y,0.)+.05*max(-n.y,0.)+.13*max(-n.x,0.)+1.15*nl)*1.08 + h*.2*(sopra?1.:.25)*vec3(.9,.96,1.)*(.6+grana);
        gl_FragColor=vec4(mix(giu,volo,aria),1.);
        #include <colorspace_fragment>
        gl_FragColor=vec4(gl_FragColor.rgb*a,a); }` }));
  /* ombra di ogni doga in volo, piu' larga e tenue quanto piu' e' alta */
  const ombre = new THREE.Mesh(gO, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, side: THREE.DoubleSide,
    vertexShader: VOLO + /* glsl */`varying vec2 vQ, vH; varying float vS, vK; void main(){ vec3 p; mat3 R; float alto; vola(iStato.x,p,R,alto);
      vec3 A=R*vec3(iAssi.x,0.,iAssi.y), B=R*vec3(iAssi.z,0.,iAssi.w); vec2 a2=A.xz, b2=B.xz; float la=max(length(a2),.25), lb=max(length(b2),.3); a2=normalize(a2+1e-4); b2=vec2(-a2.y,a2.x);
      vS=.012+alto*.34; vH=vec2(iForma.x*.5*la, iForma.y*.5*lb+alto*.02); vQ=position.xz*(vH+vS); vK=(iStato.x<=0.||iStato.x>=1.&&iStato.y<=0.)?0.:.3/(1.+alto*2.2)*smoothstep(.001,.02,alto);
      vec3 m=vec3(p.x,${(SP + 0.001).toFixed(4)},p.z)+vec3(.24,0.,.42)*alto*.55; m.xz+=a2*vQ.x+b2*vQ.y; gl_Position=vK<=0.?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(m,1.); }`,
    fragmentShader: COMUNE + /* glsl */`varying vec2 vQ, vH; varying float vS, vK; void main(){ vec2 p=pixel(), f=suFoto(p); vec2 q=smoothstep(vH+vS, max(vH-vS,vec2(0.)), abs(vQ)); float a=q.x*q.y*vK*texture2D(uMasch,f).r*dentro(p)*step(f.y,1.); if(a<.003) discard; gl_FragColor=vec4(.05*a,.045*a,.06*a,a); }` }));
  for (const m of [doghe, ombre]) { m.frustumCulled = false; m.material.blending = THREE.CustomBlending; m.material.blendSrc = THREE.OneFactor; m.material.blendDst = THREE.OneMinusSrcAlphaFactor; }
  doghe.renderOrder = 1; ombre.renderOrder = 2; scena.add(doghe, ombre);

  /* ── stato della posa ── */
  const X = { schema, legno, n: 0, posate: 0, area: 21, pronto: true };
  let D = [], T, meta, quando, W = 1, H = 1, sporco = true, orol = 0;
  function componi(tipo) {
    X.schema = tipo; D = posa(tipo, ...AREA).filter((d) => { const [x, z] = inMondo(d.x, d.y); return z < -1.5 + d.L * 0.5 && Math.abs(F * x / z) < 1040 - F * d.L * 0.42 / z; }).map((d) => ({ ...d, o: 0 })); let mn = 9, mx = -9;
    D.forEach((d, i) => { d.o = d.y + d.x * 0.42 + caso(i) * 0.3; mn = Math.min(mn, d.o); mx = Math.max(mx, d.o); }); D.forEach((d) => { d.o = (d.o - mn) / (mx - mn); }); D.sort((a, b) => a.o - b.o);
    if (D.length > MAX) D.length = MAX; X.n = D.length; X.area = Math.round(D.reduce((s, d) => s + d.L * d.W, 0)); T = new Float32Array(X.n); meta = new Float32Array(X.n); quando = new Float32Array(X.n);
    D.forEach((d, i) => { const [x, z] = inMondo(d.x, d.y), as = (a, b) => [-a * D1[0] - b * D2[0], -a * D1[1] - b * D2[1]]; d.X = x; d.Z = z;
      aPos.setXYZ(i, x, 0, z); aAssi.setXYZW(i, ...as(d.ax, d.ay), ...as(d.wx, d.wy)); aForma.setXYZW(i, d.L, d.W, d.shear, d.o); aCaso.setXYZW(i, caso(i + 1), caso(i + 201), caso(i + 401), caso(i + 601)); });
    for (const a of [aPos, aAssi, aForma, aCaso]) a.needsUpdate = true; gD.instanceCount = gO.instanceCount = X.n;
  }
  componi(schema);

  const DUR = 0.17; // quante doghe stanno in aria insieme
  const aScroll = (p, i) => { const t = (p * (1 + DUR) - D[i].o) / DUR; return t < 0 ? 0 : t > 1 ? 1 : t; };
  X.misura = (w, h) => { W = w; H = h; R.setSize(w, h, false); U.uSchermo.value.set(w, h); sporco = true; };
  /** Inquadratura: rettangolo dello schermo da coprire con la foto, punto della foto da tenere, ingrandimento. */
  X.inquadra = (x, y, w, h, fx = 0.5, fy = 0.6, z = 1) => {
    const s = Math.max(w / FW, h / FH) * z, X0 = Math.min(x, Math.max(x + w - FW * s, x + w / 2 - fx * FW * s)), Y0 = Math.min(y, Math.max(y + h - FH * s, y + h / 2 - fy * FH * s));
    U.uRett.value.set(X0, Y0, FW * s, FH * s); const cx = X0 + CX * s, cy = Y0 + CY * s, n = 0.12, f = 40;
    cam.projectionMatrix.set(2 * s * F / W, 0, 1 - 2 * cx / W, 0, 0, 2 * s * F / H, 2 * cy / H - 1, 0, 0, 0, -(f + n) / (f - n), -2 * f * n / (f - n), 0, 0, -1, 0); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); X.s = s; sporco = true;
  };
  X.taglio = (destra, alto, basso, dente) => { U.uTaglio.value.set(basso, alto, destra, dente); sporco = true; };
  X.parete = (hex, k = 1) => { if (hex) U.uMuro.value.set(hex); U.uTinta.value = k; sporco = true; };
  X.finitura = (lucido, sfoca) => { U.uLucido.value = lucido; U.uSfoca.value = sfoca; sporco = true; };
  X.via = (x, l) => { U.uVia.value.set(x, l); sporco = true; };
  X.bordo = (x) => { U.uBordo.value = x; };
  X.mouse = (x, y) => U.uMouse.value.set(x, y);
  X.scorri = (p) => { for (let i = 0; i < X.n; i++) { meta[i] = aScroll(p, i); quando[i] = 0; } };
  X.ora = () => { T.set(meta); sporco = true; };
  X.tutte = (v, onda = 0.9) => { for (let i = 0; i < X.n; i++) if (meta[i] !== v) { meta[i] = v; quando[i] = orol + D[i].o * onda; } };
  X.prossime = (n) => { let k = 0; for (let i = 0; i < X.n && k < n; i++) if (meta[i] < 1) { meta[i] = 1; quando[i] = orol + k * 0.07; k++; } return k; };
  X.vicino = (u, v, r) => { let k = 0; for (let i = 0; i < X.n; i++) if (meta[i] < 1 && Math.hypot(D[i].x - u, D[i].y - v) < r) { meta[i] = 1; quando[i] = orol + k * 0.045; k++; } return k; };
  X.conta = () => { let k = 0; for (let i = 0; i < X.n; i++) k += meta[i] >= 1; return k / X.n; };
  /** Da pixel dello schermo al pavimento, in metri nel sistema della stanza. */
  X.aTerra = (px, py) => { const r = U.uRett.value, fx = (px - r.x) / X.s, fy = (py - r.y) / X.s; if (fy < CY + 60) return null; const z = -F * ALT / (fy - CY), x = (fx - CX) / F * -z, dx = x - ANG[0], dz = z - ANG[1]; return [-(dx * D1[0] + dz * D1[1]), -(dx * D2[0] + dz * D2[1])]; };
  X.aSchermo = (u, v) => { const [x, z] = inMondo(u, v), r = U.uRett.value; return [r.x + (CX + F * x / -z) * X.s, r.y + (CY + F * ALT / -z) * X.s]; };
  X.cambiaSchema = (tipo) => { if (tipo === X.schema || X.lavora) return; X.lavora = true; X.tutte(0, 0.35); setTimeout(() => { componi(tipo); X.tutte(1, 1.0); X.lavora = false; }, 900); };
  X.subito = (tipo) => { componi(tipo); meta.fill(1); T.fill(1); sporco = true; };
  let onda = null; X.cambiaLegno = async (n, sec = 1.5) => { X.legno = n; const t = await caricaLegno(n); if (X.legno !== n) return; if (onda) { U.uA.value = U.uB.value; } U.uB.value = t; if (!sec) { U.uA.value = t; U.uOnda.value = 1; sporco = true; return; } U.uOnda.value = 0; onda = { t: 0, sec }; };
  X.anticipa = caricaLegno;

  X.disegna = (dt, forza) => {
    orol += dt; let aria = false, vel = dt / 0.62;
    for (let i = 0; i < X.n; i++) { let d = meta[i] - T[i]; if (d && orol >= quando[i]) { const m = quando[i] ? vel : vel * 5; T[i] += d > m ? m : d < -m ? -m : d; sporco = true; } if (T[i] > 0 && T[i] < 1) aria = true;
      let salto = 0; if (onda) { const w = (U.uOnda.value * 1.12 - D[i].o) / 0.12; if (w > 0 && w < 1) salto = Math.sin(w * Math.PI) * 0.09; } aStato.setXY(i, T[i], salto); }
    if (onda) { onda.t += dt / onda.sec; U.uOnda.value = Math.min(1, onda.t); if (onda.t >= 1) { onda = null; U.uA.value = U.uB.value; } sporco = true; }
    if (!sporco && !aria && !forza) return false; aStato.needsUpdate = true; U.uTempo.value += dt; R.render(scena, cam); sporco = false; return true;
  };
  return X;
}
export { lisc };
