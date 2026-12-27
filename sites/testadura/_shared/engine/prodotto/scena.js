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

/* studio: x, y, z, larghezza, altezza, forza, 1 = tinta */
export const LUCI = [[0, 7, 2, 9, 3.2, 9], [-7, 1.5, 3, 1.6, 8, 8], [7, 0, 2.5, 1.1, 9, 6], [0, -7, 2, 10, 5, 1.1, 1], [2.5, 3, 8, 5, 2.4, 1.5], [0, 2, -8, 12, 4, 2]];
export function creaScena({ fov = 26, luci = LUCI, ombra = 3.6, alfa = false }) {
  const canvas = $('#gl'), tel = matchMedia('(max-width: 760px)').matches;
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: alfa, powerPreference: 'high-performance' });
  r.toneMapping = THREE.NeutralToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(fov, 1, 0.02, 60); cam.position.z = 10; scene.background = alfa ? null : new THREE.Color();

  /* studio: strisce nette, così il lucido disegna la forma */
  const studio = (tinta) => { const s = new THREE.Scene(), g = new THREE.PMREMGenerator(r), tc = new THREE.Color(tinta); s.background = tc.clone().multiplyScalar(0.45).addScalar(0.05); for (const [x, y, z, w, h, f, t] of luci) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })); m.material.color.setScalar(f); if (t) m.material.color.copy(tc).multiplyScalar(f); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); } const t = g.fromScene(s, 0.012).texture; g.dispose(); return t; };
  const sole = new THREE.DirectionalLight(0xffffff, 1.7); sole.position.set(-3, 6, 6); sole.castShadow = true; sole.shadow.mapSize.setScalar(tel ? 1024 : 2048); sole.shadow.radius = 5; sole.shadow.bias = -0.0005; sole.shadow.normalBias = 0.012; Object.assign(sole.shadow.camera, { left: -ombra, right: ombra, top: ombra, bottom: -ombra, near: 1, far: 18 }); scene.add(sole, sole.target);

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
  let t0 = 0, q = 0, lenti = 0; S.ritmo = () => { const t = performance.now(), d = t - t0; t0 = t; if (d > 250) return; q++; if (d > 26) lenti++; if (q >= 50) { if (lenti > 25) { if (tetto > 1) { tetto = Math.max(1, tetto - 0.35); misura(); } else S.lento?.(); } q = lenti = 0; } };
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

/* regia comune: testi a tempo, puntatore, caricamento, pagina senza WebGL. crea(S, avanza) rende una funzione (t, tt, dt, pt) chiamata a ogni fotogramma */
export function avvia({ crea, ...opz }) {
  const html = document.documentElement, avanza = async (x) => { $('#attesa i').style.transform = `scaleX(${x})`; await new Promise((r) => setTimeout(r, 0)); };
  const via = async () => {
    await avanza(0.15); const S = creaScena(opz), pt = { x: -999, y: -999, x0: -999, y0: -999, t: -1e9, vivo: false, giu: false, nx: 0, ny: 0, sx: 0, sy: 0, rot: 0, vr: 0 }; S.pt = pt; S.avanza = avanza; S.stretto = () => S.W < S.H * 0.8;
    const muovi = (e) => { if (pt.giu && e.type === 'pointermove') pt.vr = (e.clientX - pt.x) * 0.55; if (!pt.vivo || performance.now() - pt.t > 600) { pt.x0 = e.clientX; pt.y0 = e.clientY; } pt.x = e.clientX; pt.y = e.clientY; pt.nx = e.clientX / S.W * 2 - 1; pt.ny = 1 - e.clientY / S.H * 2; pt.t = performance.now(); pt.vivo = true; };
    addEventListener('pointermove', muovi, { passive: true }); addEventListener('pointerdown', (e) => { pt.giu = true; muovi(e); }, { passive: true }); for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { pt.giu = false; });
    /* mezza vista in unità di scena alla distanza d */
    S.larg = (d) => { const h = Math.tan(S.cam.fov * Math.PI / 360) * d; return [h * S.cam.aspect, h]; }; S.vai = scorri();
    const f = await crea(S, avanza), passo = orologio($$('.s')); const corsa = ScrollTrigger.create({ start: 0, end: 'max' }); S.forza = null; S.passo = passo;
    const testi = $$('.q').map((e) => ({ e, da: +e.dataset.da, a: +e.dataset.a, on: null, r: $$('h1,h2,p,.tinte,form,.gesto', e) }));
    let tp = performance.now(), tt = 0; const giro = () => {
      const ora = performance.now(), dt = Math.min(0.05, (ora - tp) / 1000); tp = ora; tt += dt; if (document.hidden) return; S.ritmo(); const t = S.t = S.forza ?? passo(corsa.scroll()), k = fermo ? 1 : 1 - Math.exp(-dt * 5); pt.sx += (pt.nx - pt.sx) * k; pt.sy += (pt.ny - pt.sy) * k; pt.rot += pt.vr * Math.min(dt, 0.033); pt.vr *= Math.exp(-dt * 3.2); if (!pt.giu && ora - pt.t > 1400) pt.rot += (Math.round(pt.rot / 6.2832) * 6.2832 - pt.rot) * (1 - Math.exp(-dt * 1.6));
      f(t, fermo ? 0 : tt, dt, pt);
      for (const q of testi) { const on = t >= q.da && t <= q.a; if (on === q.on) continue; const primo = q.on === null; q.on = on; if (fermo) { gsap.set(q.e, { autoAlpha: +on }); continue; } gsap.to(q.e, { autoAlpha: +on, duration: on ? 0.5 : 0.3, overwrite: true }); if (on) gsap.fromTo(q.r, { y: 40 }, { y: 0, duration: 0.9, ease: 'power4.out', stagger: 0.07, overwrite: true, delay: primo ? 0.2 : 0 }); }
    };
    S.r.compile(S.scene, S.cam); window.__t = S; giro(); giro(); await avanza(1); html.classList.remove('attesa'); ScrollTrigger.refresh(); gsap.ticker.add(giro); S.pronta?.();
  };
  const m = $('#modulo'); m?.addEventListener('submit', (e) => { e.preventDefault(); const c = $('input[type=email]', m), ok = c.checkValidity() && c.value; $('#esito').textContent = ok ? 'Ci siamo. Questa è una demo: la tua email non è stata inviata.' : 'Scrivi un indirizzo email completo, per esempio nome@esempio.it.'; c.setAttribute('aria-invalid', !ok); if (!ok) c.focus(); });
  const senza = () => { html.classList.add('senza'); html.classList.remove('attesa'); const i = new Image(); i.id = 'fermo'; i.alt = ''; i.src = 'media/fermo.webp'; document.body.prepend(i); };
  let gl = null; try { gl = document.createElement('canvas').getContext('webgl2'); } catch {} if (gl) via().catch((e) => { console.error(e); senza(); }); else senza();
}
/* gruppo di colori a scelta singola, da tastiera e da tocco */
export function tinte(el, voci, scegli) { let ora = 0; const b = voci.map(([nome, c], i) => { const x = document.createElement('button'); x.type = 'button'; x.setAttribute('role', 'radio'); x.setAttribute('aria-label', nome); x.style.setProperty('--c', c); x.onclick = () => vai(i); el.append(x); return x; }); const vai = (i, sub) => { ora = i; b.forEach((x, j) => { x.setAttribute('aria-checked', j === i); x.tabIndex = j === i ? 0 : -1; }); scegli(i, sub); }; el.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); vai((ora + d + voci.length) % voci.length); b[ora].focus(); } }); vai(0, true); return vai; }
/* rumore 3D per fumi, dune e onde: da incollare negli shader */
export const RUMORE = `float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float no(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*no(p);p=p*2.03+vec3(7.1,3.7,1.3);a*=.5;}return s;}`;
