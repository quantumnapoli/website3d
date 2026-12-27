// Scena di prodotto: un oggetto vero, fondo pieno, luce da studio, ombra morbida a terra.
// Il colore cambia con un cerchio che si allarga sullo schermo: lo stesso cerchio tinge il fondo (CSS) e l'oggetto (shader).
import * as THREE from 'three';
import { GLTFLoader } from './_shared/vendor/three-addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from './_shared/vendor/three-addons/libs/meshopt_decoder.module.js';

export { THREE };
export const gsap = window.gsap, ScrollTrigger = window.ScrollTrigger;
gsap.registerPlugin(ScrollTrigger);
export const fermo = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const liscia = (x) => { x = lim(x); return x * x * x * (x * (x * 6 - 15) + 10); };
export const mix = (a, b, t) => a + (b - a) * t;
export const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* luce: pannelli morbidi da studio, senza pareti visibili nel riflesso */
function studio(renderer, pannelli) {
  const s = new THREE.Scene(); s.background = new THREE.Color(0.32, 0.32, 0.32);
  for (const [x, y, z, w, h, f] of pannelli) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })); m.material.color.setScalar(f); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
  }
  const g = new THREE.PMREMGenerator(renderer), t = g.fromScene(s, 0.035).texture; g.dispose(); return t;
}

/* ombra di contatto: l'oggetto visto da sotto, sfocato */
function contatto(renderer, scene, lato, alto) {
  const N = 512, rt = () => new THREE.WebGLRenderTarget(N, N), A = rt(), B = rt(), g = new THREE.Group();
  const cam = new THREE.OrthographicCamera(-lato / 2, lato / 2, lato / 2, -lato / 2, 0, alto); cam.rotation.x = Math.PI / 2; g.add(cam);
  const piano = new THREE.Mesh(new THREE.PlaneGeometry(lato, lato).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ map: A.texture, transparent: true, depthWrite: false, toneMapped: false })); piano.scale.y = -1; piano.renderOrder = -1; g.add(piano);
  const dm = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: 'varying float d;void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);d=gl_Position.z*.5+.5;}', fragmentShader: 'varying float d;void main(){float a=1.-d;gl_FragColor=vec4(0.,0.,0.,a*a*a);}' });
  const sc = new THREE.Scene(), oc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), sf = new THREE.ShaderMaterial({ uniforms: { t: { value: null }, p: { value: new THREE.Vector2() } }, depthTest: false, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'uniform sampler2D t;uniform vec2 p;varying vec2 u;void main(){vec4 s=vec4(0.);float w=0.;for(int i=-7;i<=7;i++){float f=float(i),k=exp(-f*f/22.);s+=texture2D(t,u+p*f)*k;w+=k;}gl_FragColor=s/w;}' });
  sc.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), sf)); scene.add(g);
  const passa = (da, a, x, y) => { sf.uniforms.t.value = da.texture; sf.uniforms.p.value.set(x, y); renderer.setRenderTarget(a); renderer.render(sc, oc); };
  return { g, piano, aggiorna(forza, sfoca, colore) {
    piano.visible = false; if (forza < 0.01) return;
    const om = scene.overrideMaterial, ca = renderer.shadowMap.autoUpdate; scene.overrideMaterial = dm; renderer.shadowMap.autoUpdate = false;
    renderer.setRenderTarget(A); renderer.clear(); renderer.render(scene, cam); scene.overrideMaterial = om;
    for (const k of [sfoca, sfoca * 0.45]) { passa(A, B, k / N, 0); passa(B, A, 0, k / N); }
    renderer.setRenderTarget(null); renderer.shadowMap.autoUpdate = ca; piano.material.opacity = forza; piano.visible = true;
  } };
}

export async function creaScena({ tinta, scuro = 0x0b0b0c, ruvido = 1, fov = 24, pannelli, luce = 2.1, ambiente = 0.9, ombra = 0.55, dettaglio = 0.85, doppia = false, avanza }) {
  const canvas = $('#gl'), tel = matchMedia('(max-width: 760px)').matches;
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  r.toneMapping = THREE.NeutralToneMapping; r.setClearColor(0, 0); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(fov, 1, 0.05, 40); cam.position.set(0, 0, 5);
  scene.environment = studio(r, pannelli || [[0, 6, 1, 7, 5, 5.5], [-6, 2, 3, 3, 6, 4.2], [6, 1.5, 1, 2, 7, 3.4], [0, 1, 7, 6, 2, 0.9], [2, 3, -6, 6, 3, 3]]); scene.environmentIntensity = ambiente;
  const sole = new THREE.DirectionalLight(0xffffff, luce); sole.position.set(-1.6, 3.6, 2.6); sole.castShadow = true; sole.shadow.mapSize.set(tel ? 1024 : 2048, tel ? 1024 : 2048); sole.shadow.radius = 7; sole.shadow.bias = -0.0004; sole.shadow.normalBias = 0.006;
  Object.assign(sole.shadow.camera, { left: -1.2, right: 1.2, top: 1.2, bottom: -1.2, near: 0.5, far: 9 }); scene.add(sole, sole.target);
  const rimbalzo = new THREE.HemisphereLight(0xffffff, tinta, 0.5); scene.add(rimbalzo);

  /* file: modello e tre texture, con avanzamento vero */
  const dir = `media/${tel ? 'p' : 'g'}/`; let fatti = 0; const uno = (p) => p.then((x) => { avanza?.(++fatti / 4); return x; });
  const tx = (n) => uno(new THREE.TextureLoader().loadAsync(dir + n + '.webp').then((t) => { t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = tel ? 4 : 8; return t; }));
  const gl = new GLTFLoader(); gl.setMeshoptDecoder(MeshoptDecoder);
  const [glb, c, n, orm] = await Promise.all([uno(gl.loadAsync('media/modello.glb')), tx('c'), tx('n'), tx('orm')]);

  /* un materiale solo: la maschera (canale blu) dice cosa prende il colore; il cerchio porta il colore nuovo */
  const U = { uA: { value: new THREE.Color(tinta) }, uB: { value: new THREE.Color(tinta) }, uC: { value: new THREE.Vector3(0, 0, -1) }, uN: { value: new THREE.Color(scuro) }, uD: { value: dettaglio }, uX: { value: 1e9 }, uF: { value: 0 } };
  const mat = new THREE.MeshPhysicalMaterial({ map: c, normalMap: n, aoMap: orm, roughnessMap: orm, metalnessMap: orm, roughness: ruvido, metalness: 1, side: doppia ? THREE.DoubleSide : THREE.FrontSide });
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uA,uB,uN,uC;uniform float uD,uX,uF;').replace('#include <map_fragment>', `vec4 tx=texture2D(map,vMapUv);
      vec3 tin=mix(uA,uB,max(step(distance(gl_FragCoord.xy,uC.xy),uC.z),step(uX,gl_FragCoord.x))); diffuseColor.rgb=mix(mix(uN*(.6+tx.r*1.6),tin*(.42+tx.r*1.4),uF),tin*pow(max(tx.r*1.6,.02),uD),tx.b);`);
  };
  const fodera = mat.clone(); fodera.onBeforeCompile = (s) => { mat.onBeforeCompile(s); s.uniforms.uF = { value: 1 }; };
  const pezzi = {}, corpo = new THREE.Group(), perno = new THREE.Group(); perno.add(corpo); scene.add(perno);
  for (const o of [...glb.scene.children]) { o.traverse((m) => { if (m.isMesh) { m.material = o.name.startsWith('fodera') ? fodera : mat; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; } }); pezzi[o.name] = o; o.userData.p0 = o.position.clone(); corpo.add(o); }
  const terra = contatto(r, scene, 3.2, 0.9);

  let W = 1, H = 1, dpr = 1, tetto = Math.min(devicePixelRatio || 1, 2);
  const misura = () => { W = innerWidth; H = canvas.clientHeight || innerHeight; dpr = tetto; r.setPixelRatio(dpr); r.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); };
  misura(); addEventListener('resize', () => { if (innerWidth !== W || Math.abs(innerHeight - H) > 120) misura(); });
  const S = { THREE, r, scene, cam, sole, perno, corpo, pezzi, mat, U, terra, tel, forzaOmbra: ombra, sfoca: 5, colore: tinta,
    get W() { return W; }, get H() { return H; },
    disegna() { terra.aggiorna(S.forzaOmbra, S.sfoca); r.render(scene, cam); },
    /* il cerchio: x,y in pixel dello schermo; tinge fondo e oggetto insieme */
    colora(hex, x = W / 2, y = H / 2, durata = 1.1) {
      if (hex === S.colore) return; S.colore = hex; S._t?.progress(1);
      const f = $('#fondo'), g = $('#fondo2'), R = Math.hypot(Math.max(x, W - x), Math.max(y, H - y)) + 4, o = { r: 0 };
      g.style.background = hex; U.uB.value.set(hex); document.documentElement.style.setProperty('--tinta', hex); $('meta[name=theme-color]').content = hex;
      const fine = () => { f.style.background = hex; g.style.clipPath = 'circle(0px at 0 0)'; U.uA.value.set(hex); U.uC.value.z = -1; rimbalzo.groundColor.set(hex); };
      if (fermo || !durata) return fine();
      S._t = gsap.to(o, { r: R, duration: durata, ease: 'power3.inOut', onUpdate() { g.style.clipPath = `circle(${o.r}px at ${x}px ${y}px)`; U.uC.value.set(x * dpr, (H - y) * dpr, o.r * dpr); }, onComplete: fine });
    },
    /* taglio verticale: a sinistra di x un colore, a destra l'altro, su fondo e oggetto */
    taglio(a, b, x) {
      const f = $('#fondo'), g = $('#fondo2'), k = a + b + Math.round(x * 2); if (S._k === k) return; S._k = k;
      f.style.background = a; g.style.background = b; g.style.clipPath = `inset(0 0 0 ${Math.max(0, x)}px)`; U.uA.value.set(a); U.uB.value.set(b); U.uX.value = x * dpr; rimbalzo.groundColor.set(x > W / 2 ? a : b); $('meta[name=theme-color]').content = x > W / 2 ? a : b;
    },
    /* tinta continua, senza passaggi */
    tinta(hex) { S.colore = hex; $('#fondo').style.background = hex; U.uA.value.set(hex); U.uB.value.set(hex); rimbalzo.groundColor.set(hex); $('meta[name=theme-color]').content = hex; },
    /* punto del modello -> pixel sullo schermo */
    schermo(v) { const p = v.clone().project(cam); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H]; } };
  /* qualità: se i fotogrammi sono lenti scende la densità, mai l'oggetto */
  let t0 = 0, q = 0, lenti = 0; S.ritmo = () => { const t = performance.now(), d = t - t0; t0 = t; if (d > 250) return; q++; if (d > 26) lenti++; if (q >= 50) { if (lenti > 25 && tetto > 1) { tetto = Math.max(1, tetto - 0.35); misura(); } q = lenti = 0; } };
  return S;
}

/* percorso: ogni sezione ha una posa; fra una e l'altra si passa con una pausa al centro */
export function percorso(sez, pose, sosta = 0.3) {
  let punti = []; const calcola = () => { punti = sez.map((s) => { const b = s.getBoundingClientRect(), t = b.top + scrollY, h = b.height, v = innerHeight; return [t, Math.max(t, t + h - v)]; }); };
  calcola(); ScrollTrigger.addEventListener('refresh', calcola); addEventListener('load', calcola);
  const chiavi = Object.keys(pose[0]);
  return (y) => {
    let i = 0; while (i < punti.length - 1 && y > punti[i][1]) { if (y < punti[i + 1][0]) break; i++; }
    const o = {}, a = pose[i], fine = punti[i][1]; let t = 0, b = a;
    if (y > fine && pose[i + 1]) { b = pose[i + 1]; const x = (y - fine) / Math.max(1, punti[i + 1][0] - fine); t = liscia((x - sosta * 0.3) / (1 - sosta * 0.6)); }
    for (const k of chiavi) o[k] = mix(a[k], b[k], t);
    o.i = i + (t > 0.5 ? 1 : 0); o.dentro = lim((y - punti[i][0]) / Math.max(1, fine - punti[i][0])); o.t = t; o.da = i; return o;
  };
}

/* scorrimento morbido e ancore */
export function scorri() {
  if (fermo || !window.Lenis) return null;
  const l = new window.Lenis({ lerp: 0.1 }); l.on('scroll', ScrollTrigger.update); gsap.ticker.add((t) => l.raf(t * 1000)); gsap.ticker.lagSmoothing(0);
  $$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => { const d = $(a.getAttribute('href')); if (d) { e.preventDefault(); l.scrollTo(d, { duration: 1.4 }); d.setAttribute('tabindex', '-1'); d.focus({ preventScroll: true }); } })); return l;
}

/* titoli: ogni riga sale da dietro una linea invisibile */
export function righe(el) {
  const testo = el.textContent.trim(); el.setAttribute('aria-label', testo); el.innerHTML = testo.split(/\s+/).map((p) => `<span class="m" aria-hidden="true"><span>${p}</span></span>`).join(' '); return $$('.m > span', el);
}
export function entrate() {
  $$('[data-t]').forEach((h) => { const p = righe(h); if (fermo) return; gsap.set(p, { yPercent: 115 }); ScrollTrigger.create({ trigger: h.closest('.s'), start: 'top 24%', end: h.closest('.s').nextElementSibling ? 'bottom 86%' : 'bottom -50%', onToggle: (s) => gsap.to(p, { yPercent: s.isActive ? 0 : (s.direction > 0 ? -115 : 115), duration: 0.9, ease: 'power4.out', stagger: 0.035, overwrite: true }) }); });
  if (!fermo) $$('[data-e]').forEach((e) => { gsap.set(e, { autoAlpha: 0, y: 14 }); ScrollTrigger.create({ trigger: e.closest('.s'), start: 'top 24%', end: e.closest('.s').nextElementSibling ? 'bottom 86%' : 'bottom -50%', onToggle: (s) => gsap.to(e, { autoAlpha: s.isActive ? 1 : 0, y: s.isActive ? 0 : 14, duration: 0.7, ease: 'power3.out', delay: s.isActive ? 0.12 : 0, overwrite: true }) }); });
}
