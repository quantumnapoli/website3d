// Scena di prodotto apribile: fondo pieno, luce da studio, gusci che si sciolgono sotto il dito e lama di luce.
// I gusci hanno un taglio nello shader: dove il taglio passa spariscono e si vede l'interno, che è geometria vera.
import * as THREE from 'three';
export { THREE };
export const gsap = window.gsap, ScrollTrigger = window.ScrollTrigger; gsap.registerPlugin(ScrollTrigger);
export const fermo = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
export const liscia = (x) => { x = lim(x); return x * x * x * (x * (x * 6 - 15) + 10); };
export const fra = (t, a, b) => liscia((t - a) / (b - a));
export const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];

export function creaScena({ fov = 26 }) {
  const canvas = $('#gl'), tel = matchMedia('(max-width: 760px)').matches;
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  r.toneMapping = THREE.NeutralToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(fov, 1, 0.02, 60); cam.position.z = 10; scene.background = new THREE.Color();

  /* studio: strisce nette, così il lucido disegna la forma */
  const studio = (tinta) => { const s = new THREE.Scene(), g = new THREE.PMREMGenerator(r), tc = new THREE.Color(tinta); s.background = tc.clone().multiplyScalar(0.45).addScalar(0.05); for (const [x, y, z, w, h, f, t] of [[0, 7, 2, 9, 3.2, 9], [-7, 1.5, 3, 1.6, 8, 8], [7, 0, 2.5, 1.1, 9, 6], [0, -7, 2, 10, 5, 1.1, 1], [2.5, 3, 8, 5, 2.4, 1.5], [0, 2, -8, 12, 4, 2]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })); m.material.color.setScalar(f); if (t) m.material.color.copy(tc).multiplyScalar(f); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); } const t = g.fromScene(s, 0.012).texture; g.dispose(); return t; };
  const sole = new THREE.DirectionalLight(0xffffff, 1.7); sole.position.set(-3, 6, 6); sole.castShadow = true; sole.shadow.mapSize.setScalar(tel ? 1024 : 2048); sole.shadow.radius = 5; sole.shadow.bias = -0.0005; sole.shadow.normalBias = 0.012; Object.assign(sole.shadow.camera, { left: -3.6, right: 3.6, top: 3.6, bottom: -3.6, near: 1, far: 18 }); scene.add(sole, sole.target);

  /* maschera liquida: il puntatore lascia una macchia che scorre, si arriccia e si richiude */
  const N = tel ? 160 : 256, rt = () => new THREE.WebGLRenderTarget(N, N, { type: THREE.HalfFloatType, depthBuffer: false }); let A = rt(), B = rt();
  const um = { t: { value: null }, a: { value: new THREE.Vector2(-9, -9) }, b: { value: new THREE.Vector2(-9, -9) }, R: { value: 0.12 }, asp: { value: 1 }, k: { value: 0 }, dt: { value: 0.016 }, su: { value: 0 } };
  const sm = new THREE.ShaderMaterial({ uniforms: um, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `uniform sampler2D t;uniform vec2 a,b;uniform float R,asp,k,dt,su;varying vec2 u;
    float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    float ps(vec2 p){return n(p*3.2+k*.25)+.5*n(p*7.-k*.35);}
    void main(){vec2 p=vec2(u.x*asp,u.y);float e=.02;vec2 w=vec2(ps(p+vec2(0,e))-ps(p-vec2(0,e)),ps(p-vec2(e,0))-ps(p+vec2(e,0)))/(2.*e)*.055*dt;w.x/=asp;
      vec2 q=u-w,o=vec2(1./${N}.);float s=texture2D(t,q).r*.6+(texture2D(t,q+vec2(o.x,0)).r+texture2D(t,q-vec2(o.x,0)).r+texture2D(t,q+vec2(0,o.y)).r+texture2D(t,q-vec2(0,o.y)).r)*.1; s*=exp(-dt*1.05);
      vec2 A=vec2(a.x*asp,a.y),B=vec2(b.x*asp,b.y),d=B-A;float l=clamp(dot(p-A,d)/max(dot(d,d),1e-6),0.,1.);float g=smoothstep(R*1.7,R*.2,distance(p,A+d*l)+(ps(p*2.)-.75)*R*.55)*su; gl_FragColor=vec4(max(s,g),0,0,1);}` });
  const sq = new THREE.Scene(), oc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); sq.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), sm));
  const U = { uM: { value: null }, uR: { value: new THREE.Vector2(1, 1) }, uMs: { value: 1 }, uL: { value: -9 }, uG: { value: new THREE.Color(0xffffff) }, uGf: { value: 0 } };

  /* il taglio: maschera di schermo + lama lungo l'asse del pezzo */
  const taglia = (m, { lama = true } = {}) => { m.alphaToCoverage = true; m.customProgramCacheKey = () => 'taglio' + lama; m.onBeforeCompile = (s) => { Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vY;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvY=position.y;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vY;uniform sampler2D uM;uniform vec2 uR;uniform float uMs,uL,uGf;uniform vec3 uG;')
      .replace('#include <map_fragment>', `#include <map_fragment>\nfloat mk=texture2D(uM,gl_FragCoord.xy/uR).r*uMs,fm=max(fwidth(mk),1e-4);float a1=1.-smoothstep(.42-fm,.42+fm,mk);float dl=${lama ? 'uL-vY' : '-9.'},fl=max(fwidth(vY),1e-4);float a2=1.-smoothstep(-fl,fl,dl);diffuseColor.a=a1*a2;if(diffuseColor.a<.02)discard;`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance+=uG*uGf*(exp(-abs(dl)*42.)*2.2+exp(-abs(dl)*7.)*.35)+diffuseColor.rgb*smoothstep(.2,.42,mk)*.55;`); }; return m; };
  /* quello che resta del guscio dopo la lama: solo il contorno, come ai raggi X */
  const spettro = new THREE.ShaderMaterial({ uniforms: { ...U, k: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, vertexShader: 'varying vec3 n,v;varying float y;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-p.xyz;y=position.y;gl_Position=projectionMatrix*p;}', fragmentShader: 'varying vec3 n,v;varying float y;uniform float uL,k;uniform vec3 uG;void main(){float d=uL-y;if(d<0.)discard;float f=pow(1.-abs(dot(normalize(n),normalize(v))),2.6);float g=abs(fract(y*14.)-.5),w=fwidth(y*14.);float r=smoothstep(w*1.6,0.,g)*.16;gl_FragColor=vec4(uG*(f*.85+r+exp(-d*5.)*.18)*k,1.);}' });

  let W = 1, H = 1, tetto = Math.min(devicePixelRatio || 1, 2);
  const misura = () => { W = innerWidth; H = canvas.clientHeight || innerHeight; r.setPixelRatio(tetto); r.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); r.getDrawingBufferSize(U.uR.value); um.asp.value = W / H; };
  misura(); addEventListener('resize', () => { if (innerWidth !== W || Math.abs(innerHeight - H) > 120) misura(); });
  const S = { r, studio(h) { const v = scene.environment; scene.environment = studio(h); v?.dispose(); }, neutro: studio('#8d9096'), scene, cam, sole, U, um, spettro, tel, taglia, get W() { return W; }, get H() { return H; },
    /* x,y in pixel; raggio in frazione d'altezza */
    macchia(x, y, x0, y0, raggio, forza, dt) { um.b.value.set(x / W, 1 - y / H); um.a.value.set(x0 / W, 1 - y0 / H); um.R.value = raggio; um.su.value = forza; um.dt.value = Math.min(dt, 0.05); um.k.value += um.dt.value; um.t.value = A.texture; r.setRenderTarget(B); r.render(sq, oc); r.setRenderTarget(null); [A, B] = [B, A]; U.uM.value = A.texture; } };
  let t0 = 0, q = 0, lenti = 0; S.ritmo = () => { const t = performance.now(), d = t - t0; t0 = t; if (d > 250) return; q++; if (d > 26) lenti++; if (q >= 50) { if (lenti > 25 && tetto > 1) { tetto = Math.max(1, tetto - 0.35); misura(); } q = lenti = 0; } };
  return S;
}

/* tempo: 0 all'inizio della prima sezione, 1 all'inizio della seconda, e così via */
export function orologio(sez) {
  let p = []; const calcola = () => { p = sez.map((s) => s.getBoundingClientRect().top + scrollY); p.push(document.documentElement.scrollHeight - innerHeight); }; calcola(); ScrollTrigger.addEventListener('refresh', calcola); addEventListener('load', calcola);
  return (y) => { let i = 0; while (i < p.length - 2 && y >= p[i + 1]) i++; return i + lim((y - p[i]) / Math.max(1, p[i + 1] - p[i])); };
}
export function pose(chiavi, t) { let i = 0; while (i < chiavi.length - 2 && t > chiavi[i + 1][0]) i++; const [a, A] = chiavi[i], [b, B] = chiavi[i + 1], k = liscia((t - a) / (b - a)), o = {}; for (const c in A) o[c] = mix(A[c], B[c], k); return o; }
export function scorri() {
  let l = null; if (!fermo && window.Lenis) { l = new window.Lenis({ lerp: 0.1 }); l.on('scroll', ScrollTrigger.update); gsap.ticker.add((t) => l.raf(t * 1000)); gsap.ticker.lagSmoothing(0); }
  $$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => { const d = $(a.getAttribute('href')); if (d) { e.preventDefault(); const o = (+a.dataset.salto || 0) * innerHeight; l ? l.scrollTo(d, { duration: 1.8, offset: o }) : scrollTo(0, d.offsetTop + o); d.setAttribute('tabindex', '-1'); d.focus({ preventScroll: true }); } })); return l;
}
