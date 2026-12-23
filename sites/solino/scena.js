// Scena WebGL di Solino: camicie piegate che scorrono, poi una camicia che si spiega davvero.
// La camicia aperta è una maglia fitta con la foto sopra: il vertex shader la piega lungo tre linee
// (maniche dietro, fondo dietro) avvolgendola su un piccolo cilindro, come la tela vera.
import * as THREE from 'three';
const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mor = (t) => t * t * (3 - 2 * t), tra = (a, b, v) => mor(lim((v - a) / (b - a)));
export const RP = 1718 / 2870, RA = 2454 / 3224;       // proporzioni piegata / aperta
const PIEGA_X = 0.2925 * RA, ALT_P = (2 * PIEGA_X) / RP;  // piegata alta ALT_P quando l'aperta è alta 1
const vert = `
varying vec2 vUv; varying vec3 vP; uniform float uA,uB,uAx,uBy,uOnda,uT,uPancia;
vec2 piega(float s,float h,float t,float r){ if(s<=0.||t<=.0001) return vec2(s,h); float L=r*t; float f=min(s/r,t); vec2 c=vec2(r*sin(f),-r*(1.-cos(f))); vec2 tg=vec2(cos(f),-sin(f)); if(s>L) c+=(s-L)*tg; return c+h*vec2(sin(f),cos(f)); }
void main(){ vUv=uv; vec3 p=position; float lato=sign(p.x);
  float mossa=sin(p.y*9.+uT*3.1+p.x*4.)*.5+sin(p.x*13.-uT*2.3+p.y*5.)*.5;
  float h=uOnda*mossa*(.25+1.6*smoothstep(-.1,.5,-p.y)+smoothstep(.15,.4,abs(p.x)));
  h+=uPancia*(1.-pow(abs(p.x)*3.4,2.));
  vec2 a=piega(abs(p.x)-uAx,h,uA,.011); p.x=lato*(uAx+a.x); 
  vec2 b=piega(uBy-p.y,a.y,uB,.03); p.y=uBy-b.x; p.z=b.y;
  vec4 w=modelMatrix*vec4(p,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
const frag = `
precision highp float; varying vec2 vUv; varying vec3 vP; uniform sampler2D uM; uniform float uOp,uNero,uPassata; uniform vec3 uL;
void main(){ vec4 c=texture2D(uM,vUv); if(uPassata<.5){ if(c.a<.5) discard; c.rgb/=c.a; c.a=1.; } else if(c.a<.02||c.a>=.5) discard; vec3 n=normalize(cross(dFdx(vP),dFdy(vP))); if(n.z<0.) n=-n;
  float d=max(dot(n,normalize(uL)),0.); float base=normalize(uL).z; float l=1.+(d-base)*1.15; vec3 col=c.rgb*clamp(l,.3,1.35);
  vec3 r=reflect(-normalize(uL),n); float s=pow(max(r.z,0.),14.)-pow(max(2.*base*base-1.,0.),14.); float lu=dot(c.rgb,vec3(.33)); col+=max(s,0.)*c.a*mix(.05,.12,uNero)*(1.-lu); col=mix(col,1.-exp(-col*2.6),smoothstep(.8,1.05,lu)*.55);
  if(!gl_FrontFacing) col*=.72; gl_FragColor=vec4(col,c.a)*uOp; }`;
export async function creaScena(canvas, nomi, { leggera = false } = {}) {
  const r = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'high-performance' });
  r.outputColorSpace = THREE.LinearSRGBColorSpace; r.setClearColor(0, 0);
  const sc = new THREE.Scene(), fov = 30, dist = 0.5 / Math.tan(fov * Math.PI / 360), cam = new THREE.PerspectiveCamera(fov, 1, 0.1, 10); cam.position.z = dist;
  const L = new THREE.TextureLoader();
  const tex = (u) => new Promise((ok) => L.load(u, (t) => { t.premultiplyAlpha = true; t.colorSpace = THREE.NoColorSpace; t.anisotropy = Math.min(8, r.capabilities.getMaxAnisotropy()); ok(t); }, undefined, () => ok(null)));
  const luce = new THREE.Vector3(-0.35, 0.45, 1);
  const mat = (m, o = {}) => new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: frag, transparent: true, side: THREE.DoubleSide, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: { uM: { value: m }, uA: { value: 0 }, uB: { value: 0 }, uAx: { value: PIEGA_X }, uBy: { value: -9 }, uOnda: { value: 0 }, uT: { value: 0 }, uPancia: { value: 0 }, uOp: { value: 1 }, uNero: { value: 0 }, uPassata: { value: 0 }, uL: { value: luce }, ...o } });
  // ombra morbida: gradiente disegnato una volta sola
  const oc = document.createElement('canvas'); oc.width = 128; oc.height = 192; { const x = oc.getContext('2d'); x.filter = 'blur(15px)'; x.fillStyle = '#000'; x.fillRect(32, 36, 64, 120); }
  const ombraT = new THREE.CanvasTexture(oc), ombraM = () => new THREE.MeshBasicMaterial({ map: ombraT, transparent: true, depthWrite: false, opacity: 0.4 });
  const gP = new THREE.PlaneGeometry(RP * ALT_P, ALT_P, leggera ? 14 : 28, leggera ? 20 : 40), gA = new THREE.PlaneGeometry(RA, 1, leggera ? 120 : 200, leggera ? 150 : 240), gO = new THREE.PlaneGeometry(1, 1);
  const piegate = await Promise.all(nomi.map((n) => tex(`media/piegata-${n}.webp`))), aperte = {}; const attese = nomi.map((n) => tex(`media/aperta-${n}.webp`).then((t) => { aperte[n] = t; }));
  // due passate: prima il pieno (scrive la profondità), poi i soli bordi sfumati sopra ciò che sta dietro
  const orli = (mesh) => { const m2 = mesh.material.clone(); m2.uniforms = { ...mesh.material.uniforms, uPassata: { value: 1 } }; m2.depthWrite = false; const o = new THREE.Mesh(mesh.geometry, m2); o.renderOrder = 2; mesh.add(o); return mesh; };
  const P = nomi.map((n, i) => { const g = new THREE.Group(), m = new THREE.Mesh(gP, mat(piegate[i])), o = new THREE.Mesh(gO, ombraM()); m.material.uniforms.uNero.value = n === 'nero' ? 1 : 0; m.material.uniforms.uPancia.value = 0.035; o.position.set(-0.035, -0.05, -0.12); o.scale.set(RP * ALT_P * 1.95, ALT_P * 1.6, 1); g.add(o, orli(m)); sc.add(g); return { g, m, o }; });
  const A = orli(new THREE.Mesh(gA, mat(null))), gAp = new THREE.Group(), oA = new THREE.Mesh(gO, ombraM()); oA.position.set(-0.04, -0.06, -0.16); gAp.add(oA, A); sc.add(gAp); gAp.visible = false; oA.renderOrder = -1; P.forEach((p) => { p.o.renderOrder = -1; });
  let W = 1, H = 1;
  const misura = () => { W = canvas.clientWidth || innerWidth; H = canvas.clientHeight || innerHeight; r.setPixelRatio(Math.min(devicePixelRatio, leggera ? 2 : 1.75)); r.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); };
  misura(); addEventListener('resize', misura);
  let ultima = null;
  // s: { q: posizione nel nastro, vel, apri: 0..1, uomo: 0..1, colore, meta: {x,y,h}, op, t, px, py }
  function disegna(s) {
    const asp = W / H, stretto = asp < 0.8; luce.set(-0.35 + s.px * 0.7, 0.45 - s.py * 0.5, 1);
    const hP = stretto ? Math.min(0.49, (0.76 * asp) / RP) : Math.min(0.87, (0.4 * asp) / RP), sP = hP / ALT_P, cx = stretto ? 0.03 * asp : 0.115 * asp, cy = stretto ? 0.05 : -0.035;
    const inNastro = s.apri <= 0;
    P.forEach((p, i) => {
      const d = i - s.q; p.g.visible = nomi[i] === s.colore && (inNastro ? Math.abs(d) < 1.15 : s.apri < 0.3); if (!p.g.visible) return;
      const e = inNastro ? d : 0, a = tra(0, 0.3, s.apri);
      p.g.position.set((cx * (1 - a)) + e * asp * 1.06, cy * (1 - a) + Math.sin(s.t * 0.9 + i) * 0.006 - Math.abs(e) * 0.05, (1 - Math.min(1, Math.abs(e))) * 0.02);
      p.g.rotation.set(-0.05 + s.py * 0.1 + Math.sin(s.t * 0.7 + i) * 0.012, e * -1.15 + s.px * 0.16 + a * Math.PI / 2, e * -0.16 + (stretto ? -0.03 : -0.055) * (1 - a) + s.vel * 0.05);
      p.g.scale.setScalar(sP); p.m.material.uniforms.uT.value = s.t; p.m.material.uniforms.uOnda.value = Math.min(0.02, Math.abs(s.vel) * 0.02); p.o.material.opacity = 0.42 * (1 - a);
    });
    gAp.visible = s.apri >= 0.3 && s.op > 0.002; if (gAp.visible) {
      const u = A.material.uniforms, t = aperte[s.colore]; if (!t) { gAp.visible = false; } else {
        if (ultima !== s.colore) { u.uM.value = t; u.uNero.value = s.colore === 'nero' ? 1 : 0; ultima = s.colore; }
        const f = tra(0.3, 0.5, s.apri), b = tra(0.42, 0.72, s.apri), m = tra(0.64, 1, s.apri);
        u.uBy.value = 0.5 - ALT_P + 0.03; u.uB.value = Math.PI * (1 - b); u.uA.value = Math.PI * (1 - m); u.uT.value = s.t;
        u.uOnda.value = 0.022 * Math.sin(Math.PI * lim((s.apri - 0.42) / 0.58)) + 0.0035; u.uOp.value = s.op; u.uPancia.value = 0.02;
        const hA = stretto ? Math.min(0.62, 0.9 * asp / RA) : 0.86, sA = sP + (hA - sP) * tra(0.42, 0.72, s.apri), k = mor(s.uomo), sc2 = sA + (s.meta.h - sA) * k, su = -(0.5 - ALT_P / 2) * (1 - b) * sA;
        const yA = (stretto ? 0.07 : -0.03 * tra(0.3, 0.72, s.apri)) ;
        gAp.position.set(s.meta.x * k, (su + yA) * (1 - k) + s.meta.y * k, 0); gAp.scale.setScalar(sc2);
        gAp.rotation.set((-0.04 + s.py * 0.1) * (1 - k), (-Math.PI / 2 * (1 - f) + s.px * 0.2 * (1 - k)), Math.sin(s.t * 0.8) * 0.012 * (1 - k));
        oA.scale.set(0.95 + 0.55 * m, 1.1 + 0.55 * b, 1); oA.position.y = 0.09 - 0.12 * b; oA.material.opacity = 0.36 * s.op * f * (1 - k);
      }
    }
    r.render(sc, cam);
  }
  return { disegna, pronte: Promise.all(attese), misura };
}
