// Il chicco di caffè: forma (dorso bombato, pancia piatta, solco a S) e materia che cambia con la tostatura.
// Lo stesso chicco lavora nel tamburo dal vivo e ha prodotto le immagini fisse di media/ (stessa luce, stessi colori).
import * as THREE from 'three';

// 0 = crudo, 1 = bruciato. I colori seguono la temperatura del chicco: vedi GRADI in tostatura.js
const TINTE = [[0, '#8e967a'], [0.2, '#a5a27b'], [0.36, '#c3a468'], [0.48, '#a67a4a'], [0.6, '#785239'], [0.7, '#573a2a'], [0.8, '#3f2a20'], [0.9, '#2b1b15'], [1, '#151212']];

const MEZZA_LUNG = 1, MEZZA_LARG = 0.71;
const curva = (x) => 0.055 * Math.sin(x * 2.6 + 0.35); // la linea del solco
function punto(u, v, o) {
  // u gira attorno all'asse lungo (0 = centro della pancia), v va da una punta all'altra
  const s = u < 0 ? -1 : 1, a = Math.PI * s * Math.pow(Math.abs(u), 1.55), t = Math.PI * v;
  const x = -Math.cos(t), r = Math.pow(Math.sin(t), 0.94);
  const y = Math.sin(a) * r, z = -Math.cos(a) * r;
  const X = x * MEZZA_LUNG, Y = y * MEZZA_LARG * (1 + 0.05 * x);
  let Z = z >= 0 ? 0.47 * z : -0.27 * Math.pow(-z, 0.62) * Math.pow(r + 1e-6, 0.3);
  if (z < 0) {
    const d = Y - curva(X), fine = 1 - Math.pow(Math.abs(X), 5);
    Z += (0.15 * Math.exp(-(d * d) / 0.0032) + 0.045 * Math.exp(-(d * d) / 0.03)) * fine;
  }
  Z += 0.05 * X * X - 0.02; // il chicco è appena arcuato
  return o.set(X, Y, Z);
}

export function geometriaChicco(giro = 48, lungo = 26) {
  const pos = [], nor = [], idx = [], p = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), e = 1e-3;
  for (let j = 0; j <= lungo; j++) for (let i = 0; i <= giro; i++) {
    const u = (i / giro) * 2 - 1, v = 0.004 + (j / lungo) * 0.992;
    punto(u, v, p); pos.push(p.x, p.y, p.z);
    const du = u > 1 - e ? -e : e, dv = v > 0.99 ? -e : e;
    punto(u + du, v, a).sub(p).multiplyScalar(1 / du); punto(u, v + dv, b).sub(p).multiplyScalar(1 / dv);
    a.cross(b).normalize(); if (a.lengthSq() < 0.5 || !isFinite(a.x)) a.copy(p).normalize();
    if (a.dot(p) < 0 && Math.abs(p.z) > 0.12 && p.z > 0) a.negate();
    nor.push(a.x, a.y, a.z);
  }
  for (let j = 0; j < lungo; j++) for (let i = 0; i < giro; i++) {
    const k = j * (giro + 1) + i; idx.push(k, k + 1, k + giro + 1, k + 1, k + giro + 2, k + giro + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx);
  // orienta le facce come le normali
  const n = g.attributes.normal, P = g.attributes.position, A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
  const m = Math.floor(idx.length / 6) * 3; A.fromBufferAttribute(P, idx[m]); B.fromBufferAttribute(P, idx[m + 1]); C.fromBufferAttribute(P, idx[m + 2]);
  B.sub(A).cross(C.sub(A)); if (B.dot(new THREE.Vector3().fromBufferAttribute(n, idx[m])) < 0) for (let i = 0; i < idx.length; i += 3) { const t = idx[i]; idx[i] = idx[i + 1]; idx[i + 1] = t; }
  g.setIndex(idx); g.computeBoundingSphere();
  return g;
}

const RUMORE = /* glsl */`
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
            mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}`;

export function materialeChicco({ env = null, envIntensity = 1 } = {}) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, metalness: 0, envMap: env, envMapIntensity: envIntensity });
  const tinte = TINTE.map((t) => new THREE.Color(t[1])), soglie = TINTE.map((t) => t[0]);
  m.onBeforeCompile = (s) => {
    s.uniforms.uTinte = { value: tinte }; s.uniforms.uSoglie = { value: soglie };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aDato; varying vec3 vO; varying vec3 vDato;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position; vDato=aDato;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vO; varying vec3 vDato; uniform vec3 uTinte[9]; uniform float uSoglie[9]; ${RUMORE}
      vec3 tinta(float g){vec3 c=uTinte[0];for(int i=1;i<9;i++)c=mix(c,uTinte[i],smoothstep(uSoglie[i-1],uSoglie[i],g));return c;}
      float solco(vec3 p){return p.y-.055*sin(p.x*2.6+.35);}
      float gR,gSolco,gVicino,gPelle,gForza;
      float rilievo(vec3 q){return vn(q*vec3(2.4,3.2,3.2))*.040+vn(q*vec3(7.,13.,13.)+3.)*.016*gForza+vn(q*vec3(24.,36.,36.))*.0042*gForza;}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 q=vO+vDato.y*17.; float g=vDato.x;
        float d=solco(vO)+(vn(q*vec3(7.,7.,7.))-.5)*.035; float pancia=smoothstep(.02,-.08,vO.z)*(1.-smoothstep(.82,1.,abs(vO.x)));
        gSolco=exp(-d*d/.0011)*pancia; gVicino=exp(-d*d/.010)*pancia;
        float largo=vn(q*vec3(2.2,3.,3.)), rughe=vn(q*vec3(7.,13.,13.)+3.), fine=vn(q*vec3(24.,36.,36.));
        gForza=mix(.55,1.,smoothstep(.2,.45,g))*mix(1.,.55,smoothstep(.62,.88,g));
        // la tostatura non è uniforme: ogni chicco e ogni zona corrono un po' più avanti o indietro
        float macchia=(largo-.5)*.09+(rughe-.5)*.05+(vDato.y-.5)*.075;
        float bordo=smoothstep(.62,1.,abs(vO.x))*.035;
        vec3 c=tinta(clamp(g+macchia*smoothstep(.02,.3,g)+bordo*smoothstep(.3,.6,g),0.,1.));
        c*=.90+.20*mix(rughe,fine,.5);
        // pellicola argentea nel solco: chiara nel crudo, paglierina nel tostato, bruciata alla fine
        vec3 pelle=mix(vec3(.60,.58,.40),vec3(.40,.30,.20),smoothstep(.3,.6,g)); pelle=mix(pelle,c*.7,smoothstep(.68,.95,g));
        gPelle=smoothstep(.25,.8,gSolco)*(.45+.75*fine);
        c*=1.-.62*gVicino*(1.-gSolco);
        c=mix(c,pelle*(.55+.6*rughe),clamp(gPelle,0.,1.)*mix(.55,.82,smoothstep(.0,.4,g)));
        c*=1.-.72*exp(-d*d/.00016)*pancia;
        gR=mix(.62,.70,smoothstep(.2,.5,g)); gR=mix(gR,.47,smoothstep(.6,.84,g)); gR=mix(gR,.36,smoothstep(.84,.92,g)); gR=mix(gR,.82,smoothstep(.95,1.,g));
        gR+=(fine-.5)*.22+(largo-.5)*.14; gR=clamp(mix(gR,.92,gVicino*.8),.2,1.);
        diffuseColor.rgb=c*mix(1.,.30,vDato.z); }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gR;')
      .replace('#include <normal_fragment_maps>', `
      { vec3 q=vO+vDato.y*17.; vec3 sx=dFdx(-vViewPosition), sy=dFdy(-vViewPosition), ox=dFdx(vO), oy=dFdy(vO);
        float b0=rilievo(q), bx=rilievo(q+ox)-b0, by=rilievo(q+oy)-b0; float scala=length(sx)/max(1e-5,length(ox));
        vec3 r1=cross(sy,normal), r2=cross(normal,sx); float det=dot(sx,r1);
        vec3 gr=sign(det)*(bx*r1+by*r2)*scala*1.25; normal=normalize(abs(det)*normal-gr); }`)
      .replace('#include <aomap_fragment>', `
        float occl=(1.-.75*vDato.z)*(1.-.8*gVicino*(1.-.5*gPelle)); reflectedLight.indirectDiffuse*=occl; reflectedLight.indirectSpecular*=occl; reflectedLight.directSpecular*=occl;`);
  };
  return m;
}

/** Una manciata: InstancedMesh con per ogni chicco (tostatura, seme, ombra). */
export function creaManciata(n, geo, mat) {
  const g = geo.clone(), dato = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); dato.setUsage(THREE.DynamicDrawUsage);
  for (let i = 0; i < n; i++) dato.setXYZ(i, 0, (i * 0.61803) % 1, 0);
  g.setAttribute('aDato', dato);
  const mesh = new THREE.InstancedMesh(g, mat, n); mesh.frustumCulled = false; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  return { mesh, dato };
}

/** Luce da studio: due pannelli caldi e uno freddo in un ambiente scuro. */
export function ambiente(renderer, { chiaro = 0 } = {}) {
  const s = new THREE.Scene(); s.background = new THREE.Color().setRGB(0.02 + chiaro, 0.018 + chiaro * 0.98, 0.016 + chiaro * 0.93);
  const pan = (w, h, x, y, z, c, f) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(f), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  pan(7, 3, -3, 6, 3, '#ffe2bd', 9); pan(2.2, 6, 7, 1.5, 1.5, '#ffd0a0', 5); pan(5, 1.4, 0, -6, 3, '#ffb27a', 0.8); pan(1.4, 5, -7, 0, -2, '#dfe6ff', 3);
  const p = new THREE.PMREMGenerator(renderer), t = p.fromScene(s, 0.03).texture; p.dispose(); return t;
}
