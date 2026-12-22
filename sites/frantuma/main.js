// FRANTUMA: regia.
// Una sola tela. Ogni fotogramma: scena 3D attiva → pagina "sotto" (intonaco, 3D, testi, foto, video) → olio che la rifrange.
import * as THREE from 'three';
import { gsap, ScrollTrigger, smoothScroll, reducedMotion, isMobile, webglAvailable } from './_shared/engine/core.js';
import { Olio, OLI } from './olio.js';
import { Specchio } from './specchio.js';
import { Macina } from './macina.js';
import { Frutto } from './frutto.js';
import { Bottiglia } from './bottiglia.js';
import { plaster, leafShadow, skyEnv } from './materia.js';

const $ = (s) => document.querySelector(s), root = document.documentElement, Q = new URLSearchParams(location.search);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t, sm = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
const map = (v, a, b, c, d) => lerp(c, d, clamp((v - a) / (b - a)));
const pausa = () => new Promise((r) => setTimeout(r, 0));

const fermo = () => { document.querySelectorAll('.solo-fermo').forEach((i) => { i.src = i.dataset.src; }); root.classList.remove('gl'); $('#carico')?.remove(); document.querySelectorAll('.in-gl').forEach((e) => e.classList.remove('in-gl')); };
const webgl2 = () => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } };

if (reducedMotion || Q.has('nowebgl') || !webglAvailable() || !webgl2()) fermo();
else avvia().catch((e) => { console.error(e); fermo(); });

async function avvia() {
  root.classList.add('gl');
  history.scrollRestoration = 'manual'; scrollTo(0, 0);
  const canvas = $('#gl'), video = $('#video');
  // il nome in testata compare dopo la macina e sparisce davanti alla scritta della bottiglia
  ScrollTrigger.create({ trigger: '#macina', start: 'top+=16% top', endTrigger: 'body', end: 'max', toggleClass: { targets: root, className: 'oltre' } });
  ScrollTrigger.create({ trigger: '#bottiglia', start: 'top 25%', endTrigger: 'body', end: 'max', toggleClass: { targets: root, className: 'finale' } });

  // ───────── caricamento: l'oliva rotola quanto è vero il caricamento ─────────
  const oliva = $('#oliva'), linea = $('#linea'), piano = oliva.parentElement; let vero = 0, mostrato = 0, finito = false;
  const rotola = () => { mostrato += (vero - mostrato) * .13; const L = piano.clientWidth; linea.style.transform = `scaleX(${mostrato})`; oliva.style.transform = `translateX(${mostrato * L}px) rotate(${mostrato * L / 19}rad)`; if (!finito) requestAnimationFrame(rotola); }; rotola();
  const passi = 7; const passo = async (v) => { vero += 1 / passi; await pausa(); return v; };

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', depth: false, stencil: false });
  renderer.autoClear = false; renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.debug.checkShaderErrors = Q.has('debug');
  await Promise.all([document.fonts.load('40px "Gasoek One"'), document.fonts.load('500 40px "Familjen Grotesk"'), document.fonts.load('700 40px "Familjen Grotesk"')]); await passo();
  const glyphs = await (await fetch('fonts/glifi.json')).json(); await passo();
  const env = skyEnv(renderer), intonaco = plaster(isMobile ? 256 : 512); await passo();
  const fronde = leafShadow(); await passo();

  const olio = new Olio(renderer, { rows: isMobile ? 150 : 200, hd: true }), specchio = new Specchio();
  const macina = new Macina({ env, plaster: intonaco, leaves: fronde, glyphs, mobile: isMobile || innerWidth < innerHeight * .85 }); await passo();
  const frutto = new Frutto({ env, mobile: macina.mobile }), bottiglia = new Bottiglia({ env, plaster: intonaco, leaves: fronde, mobile: macina.mobile, calce: macina.calce });
  specchio.collect();

  // ───────── livelli sotto l'olio ─────────
  const QV = /* glsl */`varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
  const fondoU = { uPl: { value: intonaco }, uLv: { value: fronde }, uS: { value: 0 }, uSz: { value: new THREE.Vector2() }, uT: { value: 0 } };
  const fondo = specchio.mesh(/* glsl */`varying vec2 vUv; uniform sampler2D uPl, uLv; uniform vec2 uSz; uniform float uS, uT;
    void main(){ vec2 p = vec2(vUv.x * uSz.x, (1.0 - vUv.y) * uSz.y + uS) / 900.0; vec4 a = texture2D(uPl, p * 1.1), b = texture2D(uPl, p * 3.7 + .3);
      vec3 c = vec3(.949, .937, .902) * (.925 + .13 * a.r + .05 * (b.r - .5));
      vec2 q = p * vec2(.62, .52) + vec2(sin(uT * .5) * .008 + .1, cos(uT * .37) * .006 + (a.g - .5) * .006); float l = texture2D(uLv, q).r;
      float z = smoothstep(.35, .95, sin(p.y * 2.3 + p.x * 1.4 + .8) * .5 + .5); c *= mix(vec3(1.0), mix(vec3(.80, .815, .80), vec3(1.0), l), z);
      gl_FragColor = vec4(c, 1.0); }`, -10, fondoU);
  fondo.visible = true;
  const treU = { uT: { value: null }, uO: { value: 1 }, uUv: { value: new THREE.Vector4(0, 0, 1, 1) } };
  const tre = specchio.mesh(/* glsl */`varying vec2 vUv; uniform sampler2D uT; uniform vec4 uUv; uniform float uO;
    vec3 neutral(vec3 c){ float x = min(c.r, min(c.g, c.b)), o = x < .08 ? x - 6.25 * x * x : .04; c -= o; float p = max(c.r, max(c.g, c.b)); const float S = .76; if (p < S) return c; float d = 1.0 - S, n = 1.0 - d * d / (p + d - S); c *= n / p; float g = 1.0 - 1.0 / (.15 * (p - n) + 1.0); return mix(c, vec3(n), g); }
    void main(){ vec4 t = texture2D(uT, uUv.xy + vUv * uUv.zw); vec3 c = neutral(t.rgb / max(t.a, 1e-4)); c = mix(12.92 * c, 1.055 * pow(max(c, 0.0), vec3(.41667)) - .055, step(.0031308, c)); gl_FragColor = vec4(clamp(c, 0.0, 1.0) * t.a, t.a) * uO; }`, 0, treU);

  // video: una texture aggiornata solo quando arriva un fotogramma nuovo
  const vit = video._gl; const vt = new THREE.Texture(video); vt.colorSpace = THREE.NoColorSpace; vt.minFilter = vt.magFilter = THREE.LinearFilter; vt.generateMipmaps = false;
  let filmOk = false, film = 0, chiesto = false;
  const poster = new Image(); poster.onload = () => { if (filmOk) return; const p = new THREE.Texture(poster); p.colorSpace = THREE.NoColorSpace; p.needsUpdate = true; vit.q.material.uniforms.uT.value = p; vit.ar = poster.naturalWidth / poster.naturalHeight; vit.ready = true; };
  const primo = () => { if (video.readyState < 2) return; if (!filmOk) { video.width = video.videoWidth; video.height = video.videoHeight; } filmOk = true; vit.ar = video.videoWidth / video.videoHeight; vit.q.material.uniforms.uT.value = vt; vit.ready = true; vt.needsUpdate = true; };
  // il film si scarica intero (blob): così ogni salto dello scrub è locale, anche su server senza richieste parziali
  const chiediFilm = () => { if (chiesto) return; chiesto = true; poster.src = video.poster; fetch(isMobile ? video.dataset.mobile : video.dataset.src).then((r) => (r.ok ? r.blob() : Promise.reject(r.status))).then((b) => { video.src = URL.createObjectURL(b); video.preload = 'auto'; video.load(); if (isMobile) video.play().then(() => video.pause()).catch(() => {}); }).catch(() => { /* resta il poster */ }); };
  video.addEventListener('loadeddata', primo); video.addEventListener('seeked', primo);

  // ───────── misure ─────────
  let W = 1, H = 1, VH = 1, dpr = 1, qual = Q.has('q') ? +Q.get('q') : 1; const base = Math.min(devicePixelRatio || 1, isMobile ? 1.25 : 1.5);
  const sez = {}; const ids = ['macina', 'olio', 'filo', 'raccolti', 'pane', 'bottiglia'];
  const mk = (samples) => new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType, samples, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false });
  const rt3 = mk(4), sotto = new THREE.WebGLRenderTarget(8, 8, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, generateMipmaps: false }); sotto.texture.colorSpace = THREE.NoColorSpace; treU.uT.value = rt3.texture;
  const misura = () => { ids.forEach((id) => { const r = $('#' + id).getBoundingClientRect(); sez[id] = { top: r.top + scrollY, h: r.height }; }); };
  function dimensiona(testi = true) {
    W = canvas.clientWidth; H = canvas.clientHeight; VH = innerHeight; dpr = base * qual;
    renderer.setPixelRatio(1); const w = Math.round(W * dpr), h = Math.round(H * dpr); renderer.setSize(w, h, false); rt3.setSize(w, h); sotto.setSize(w, h); olio.size(w, h);
    specchio.dpr = base; specchio.size(W, H); fondo.scale.set(W, H, 1); fondoU.uSz.value.set(W, H);
    const a = W / H; macina.resize(a); frutto.resize(a); bottiglia.resize(a); if (testi) specchio.rasterize(); misura();
  }
  dimensiona(); await passo();
  // le scene si compilano durante il caricamento, non al primo passaggio
  renderer.setRenderTarget(rt3); renderer.setClearColor(0x000000, 0);
  if (renderer.extensions.has('KHR_parallel_shader_compile')) await Promise.race([Promise.all([[macina.scene, macina.camera], [frutto.scene, frutto.camera], [bottiglia.scene, bottiglia.camera]].map((a) => renderer.compileAsync(...a))), new Promise((r) => setTimeout(r, 5000))]);
  await passo();

  // ───────── scroll ─────────
  const lenis = smoothScroll(); let y = 0, yv = 0;
  const vai = (t, d = 1.6) => (lenis ? lenis.scrollTo(t, { duration: d }) : scrollTo(0, t));
  let rw = 0, last = [innerWidth, innerHeight];
  addEventListener('resize', () => { clearTimeout(rw); rw = setTimeout(() => { const n = [innerWidth, innerHeight]; const soloBarra = isMobile && n[0] === last[0] && Math.abs(n[1] - last[1]) < 140; last = n; if (soloBarra) { VH = innerHeight; misura(); return; } dimensiona(); ScrollTrigger.refresh(); }, 120); });
  // titoli schiacciati che si alzano: la stessa pressa, al contrario
  gsap.utils.toArray('.grande').forEach((el) => gsap.fromTo(el, { scaleY: .06, transformOrigin: '50% 100%' }, { scaleY: 1, ease: 'power2.out', scrollTrigger: { trigger: el, start: 'top 96%', end: 'top 52%', scrub: true } }));

  // ───────── il gesto ─────────
  const palco = $('#macina .fermo'), premi = $('#premi'), premiT = $('#premiT'), anello = $('#anello'), conto = $('#conto'), contoN = $('#contoN'), contoT = $('#contoT'), aiuto = $('#premiAiuto');
  const G = { giu: false, press: 0, piena: false, fermo: 0, olive: 0, auto: 0 }; let ritardo = 0, tocco = null;
  const inizia = () => { if (y > sez.macina.h - VH * 1.2) return; if (!G.giu) { G.giu = true; palco.classList.add('giu'); suona(true); } };
  const smetti = () => { clearTimeout(ritardo); G.auto = 0; if (G.giu) { G.giu = false; palco.classList.remove('giu'); suona(false); } };
  palco.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse' || e.button) return; if (G.piena && e.target.closest('#premi')) return; e.preventDefault(); premi.focus({ preventScroll: true }); inizia(); });
  addEventListener('pointerup', (e) => { if (e.pointerType === 'mouse') smetti(); }); addEventListener('blur', smetti);
  // touch: si preme restando fermi; appena il dito scorre in verticale vince lo scroll
  palco.addEventListener('touchstart', (e) => { if (e.touches.length > 1) return smetti(); const t = e.touches[0]; tocco = { x: t.clientX, y: t.clientY }; clearTimeout(ritardo); ritardo = setTimeout(inizia, e.target.closest('#premi') ? 20 : 130); }, { passive: true });
  palco.addEventListener('touchmove', (e) => { const t = e.touches[0]; if (tocco && Math.abs(t.clientY - tocco.y) > 12) { smetti(); tocco = null; } }, { passive: true });
  ['touchend', 'touchcancel'].forEach((n) => addEventListener(n, () => { tocco = null; smetti(); }, { passive: true }));
  palco.addEventListener('contextmenu', (e) => e.preventDefault());
  let tasto = false;
  premi.addEventListener('keydown', (e) => { if (e.key !== ' ' && e.key !== 'Enter') return; if (G.piena) return; e.preventDefault(); tasto = true; inizia(); });
  premi.addEventListener('keyup', (e) => { if (e.key !== ' ' && e.key !== 'Enter') return; if (tasto) { e.preventDefault(); tasto = false; smetti(); } });
  premi.addEventListener('blur', () => { if (tasto) { tasto = false; smetti(); } });
  // attivazione da tecnologia assistiva (clic senza pressione) o pulsante diventato "scorri"
  premi.addEventListener('click', (e) => { if (G.piena) return vai(sez.olio.top + VH * .05, 1.8); if (e.detail === 0 && !G.giu) { inizia(); G.auto = 3.2; } });

  // ───────── suono dell'olio (solo se l'audio è acceso) ─────────
  let sfx = null; const audioOn = () => !!(window.w3dAudio && window.w3dAudio.on);
  const suono = () => { if (!sfx) { sfx = new Audio('media/sfx-olio.mp3'); sfx.loop = true; sfx.volume = 0; } return sfx; };
  function suona(on, forza = .5) { if (on) { if (!audioOn()) { setTimeout(() => { if (G.giu && audioOn()) suona(true); }, 350); return; } const s = suono(); if (s.paused) { s.currentTime = Math.random() * 3; s.play().catch(() => {}); } gsap.to(s, { volume: forza, duration: .25, overwrite: true }); } else if (sfx) gsap.to(sfx, { volume: 0, duration: .5, overwrite: true, onComplete: () => sfx.pause() }); }
  const colpo = () => { if (!audioOn() || G.giu) return; suona(true, .38); clearTimeout(colpo.t); colpo.t = setTimeout(() => !G.giu && suona(false), 900); };

  macina.onCrush = (n) => {
    if (!G.giu) return; G.olive++; contoN.textContent = G.olive; contoT.textContent = G.olive === 1 ? 'oliva franta' : 'olive frante';
    if (G.olive === 1) { conto.hidden = false; aiuto.hidden = true; } if (G.olive % 3 === 0 && navigator.vibrate && isMobile) navigator.vibrate(12);
  };

  // ───────── puntatore: solco nell'olio, olive spostate ─────────
  const P = { x: 0, y: 0, sx: 0, sy: 0 }, raggio = new THREE.Raycaster(), nv = new THREE.Vector2(); let pl = null;
  const muovi = (cx, cy, tipo) => {
    const nx = cx / W * 2 - 1, ny = 1 - cy / H * 2; if (tipo === 'mouse') { P.x = cx / innerWidth * 2 - 1; P.y = 1 - cy / innerHeight * 2; }
    olio.touch(cx / W, 1 - cy / H); toccato = performance.now();
    if (y < sez.macina.h - VH && !G.giu) { if (pl) { raggio.setFromCamera(nv.set(nx, ny), macina.camera); macina.poke(raggio.ray, (nx - pl[0]) * 14, -(ny - pl[1]) * 10); } pl = [nx, ny]; } else pl = null;
  };
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') muovi(e.clientX, e.clientY, 'mouse'); }, { passive: true });
  addEventListener('touchstart', (e) => { olio.release(); const t = e.touches[0]; muovi(t.clientX, t.clientY); }, { passive: true });
  addEventListener('touchmove', (e) => { const t = e.touches[0]; muovi(t.clientX, t.clientY); }, { passive: true });
  addEventListener('touchend', () => olio.release(), { passive: true }); document.addEventListener('mouseleave', () => olio.release());

  // ───────── i tre raccolti ─────────
  const mesi = gsap.utils.toArray('.mese'), schede = gsap.utils.toArray('.scheda'), tasti = gsap.utils.toArray('.scelta button'); let mese = -1, onda = 0;
  const luce = (el, v) => { (el._gl ? [el] : [...el.querySelectorAll('[data-gl]')]).forEach((x) => { gsap.to(x._gl, { opacity: v, duration: v ? .5 : .25, delay: v ? .18 : 0, overwrite: true }); }); el.toggleAttribute('aria-hidden', !v); };
  function scegli(k, da = null, subito = false) {
    if (k === mese) return; const prima = mese; mese = k;
    mesi.forEach((el, i) => { if (i === k) { luce(el, 1); gsap.fromTo(el, { scaleY: subito ? 1 : .05, transformOrigin: '50% 100%' }, { scaleY: 1, duration: .95, delay: .12, ease: 'elastic.out(1,.62)', overwrite: true }); } else if (i === prima) { gsap.to(el, { scaleY: .04, transformOrigin: '50% 100%', duration: .28, ease: 'power3.in', overwrite: true }); luce(el, 0); } else el._gl.opacity = 0; });
    schede.forEach((el, i) => luce(el, i === k ? 1 : 0)); tasti.forEach((b, i) => b.setAttribute('aria-pressed', String(i === k)));
    frutto.go(k); if (subito) return; const r = (da || tasti[k]).getBoundingClientRect(); olio.pour(k, clamp((r.left + r.width / 2) / W, .02, .98), clamp(1 - (r.top + r.height / 2) / H, .03, .97)); onda = 1; colpo();
  }
  const punti = [.16, .47, .78]; let clicMese = 0, preferito = 0;
  tasti.forEach((b, i) => b.addEventListener('click', () => { clicMese = performance.now() + 1500; preferito = i; scegli(i, b); vai(sez.raccolti.top + (sez.raccolti.h - VH) * punti[i], 1.1); }));
  scegli(0, null, true);

  // ───────── finale ─────────
  const fine = $('#fine'), fineT = $('#fineT'), rifallo = $('#rifallo'); let fineOn = false, etichetta = '';
  rifallo.addEventListener('click', () => {
    colpo(); olio.level = 1.5; rif = 1; const o = G.olive; G.press = 0; G.piena = false; G.olive = 0; contoN.textContent = '0'; conto.hidden = true; aiuto.hidden = false; premiT.innerHTML = 'Tieni<br>premuto'; premi.classList.remove('piena'); macina.count = 0;
    setTimeout(() => { if (lenis) lenis.scrollTo(0, { immediate: true, force: true }); else scrollTo(0, 0); preferito = 0; olio.setKind(0); mese = -1; scegli(0, null, true); macina.o.forEach((x) => macina.drop(x, true)); setTimeout(() => { rif = 0; premi.focus({ preventScroll: true }); }, 350); }, 900);
  });
  let rif = 0;

  // filo d'olio lungo la pagina: punti presi dagli elementi veri
  const el = { ulivo: $('.f-ulivo'), mani: $('.f-mani'), pane: $('.f-pane'), tu: $('.t-ulivo') };
  function filo() {
    const u = $('.f-ulivo').getBoundingClientRect(), m = el.mani.getBoundingClientRect(), p = el.pane.getBoundingClientRect(), A = W / H; const top = sez.pane.top - y;
    const pt = isMobile ? [[.88, top - H * .1], [.84, u.top + u.height * .4], [.92, u.bottom - 20], [.93, m.top - W * .34], [.52, m.top - W * .15], [.13, m.top + 20], [.30, m.top + m.height * .3], [.90, m.bottom - 40], [.90, m.bottom + H * .14], [.70, p.top - H * .02], [.52, p.top + p.height * .5]]
      : [[.60, top - H * .1], [.555, u.top + u.height * .25], [.585, u.top + u.height * .72], [.72, m.top - 20], [.655, m.top + m.height * .55], [.56, m.bottom + 10], [.40, p.top + 10], [(p.left + p.width * .55) / W, p.top + p.height * .5]];
    // curva morbida (Catmull-Rom) attraverso i punti
    const k = pt.map(([x, yy]) => [x * A, 1 - yy / H]), out = [], n = k.length, c = (a, b, d, e, t) => .5 * (2 * b + (d - a) * t + (2 * a - 5 * b + 4 * d - e) * t * t + (3 * b - a - 3 * d + e) * t * t * t);
    for (let i = 0; i < n - 1; i++) { const a = k[Math.max(0, i - 1)], b = k[i], d = k[i + 1], e = k[Math.min(n - 1, i + 2)]; for (let j = 0; j < 3; j++) { const t = j / 3; out.push([c(a[0], b[0], d[0], e[0], t), lerp(b[1], d[1], t)]); } } out.push(k[n - 1]);
    return { pt: out, fine: p };
  }

  // ───────── un fotogramma ─────────
  let mano = 0, toccato = 0, muto = false, liv = -.4, vivo = false, tempo = 0, etaFuori = 0;
  const v3 = new THREE.Vector3();
  function quadro(dt) {
    tempo += dt; const ny = scrollY; yv = (ny - y) / Math.max(dt, .001); y = ny; P.sx += (P.x - P.sx) * Math.min(1, dt * 4); P.sy += (P.y - P.sy) * Math.min(1, dt * 4);
    const pr = (id) => (y - sez[id].top) / Math.max(1, sez[id].h - VH), pM = pr('macina'), pF = pr('filo'), pR = pr('raccolti'), pB = pr('bottiglia');
    const vis = (id, m = 0) => y + H + m > sez[id].top && y - m < sez[id].top + sez[id].h;
    if (y > sez.macina.h * .9) chiediFilm();
   

    // pressione
    if (G.giu && pM > .85) smetti();
    if (G.auto > 0) { G.auto -= dt; if (G.auto <= 0) smetti(); }
    if (G.giu) { G.press = Math.min(1, G.press + dt / 5.4 * clamp(macina.om / 1.5)); G.fermo = 0; } else { G.fermo += dt; if (G.fermo > 7 && pM < .12 && G.press > 0) G.press = Math.max(0, G.press - dt / 5); }
    if (G.press >= 1 && !G.piena) { G.piena = true; premiT.textContent = 'Scorri'; premi.classList.add('piena'); smetti(); } if (G.piena && G.press < .55) { G.piena = false; premiT.innerHTML = 'Tieni<br>premuto'; premi.classList.remove('piena'); }
    const scr = map(pM, .10, .80, 0, 1), press = Math.max(G.press, scr); anello.style.strokeDashoffset = 1 - press;

    // ── dove deve stare l'olio ──
    let L = -.4, blob = null, prof = 1, path = 0; const O = sez.olio.top, eF = map(y, sez.filo.top - VH * .55, sez.filo.top + (sez.filo.h - VH) * .13, 0, 1), eP = map(y, sez.pane.top - VH * .62, sez.pane.top + VH * .02, 0, 1), eB = map(y, sez.bottiglia.top - VH * .72, sez.bottiglia.top + VH * .02, 0, 1);
    if (y < O) L = lerp(-.36, 1.5, Math.pow(press, .92)); else if (y < sez.filo.top - VH * .6) L = 1.5; else if (eF < 1) L = lerp(1.5, -.4, sm(eF)); else if (pF < .84) L = -.4;
    else if (pR < .96 && eP <= 0) L = lerp(-.4, isMobile ? .60 : .64, sm(map(pF, .84, 1.0, 0, 1))) + onda * .13; else if (eP < 1) L = lerp(isMobile ? .60 : .64, -.4, sm(eP));
    else if (eB > 0) L = lerp(-.4, 1.5, sm(eB)); prof = 1 + .22 * map(y, O + VH, O + VH * 2, 0, 1) * (1 - eF);
    path = y > sez.pane.top - VH * .5 && y < sez.bottiglia.top ? 1 : 0; onda *= Math.exp(-dt * 1.9);
    const mo = bottiglia.mouthUv(), A = W / H; let bf = 0, bs = 0;
    if (pB > .10 && !rif) { // tutto l'olio dello schermo torna nel collo della bottiglia
      const k = clamp((pB - .10) / .46), R = lerp(Math.hypot(A, 1) * .78, 0, Math.pow(sm(k), .62)); const cx = lerp(.5, mo[0], sm(k * 1.5)), cy = lerp(.5, mo[1] + .10, sm(k * 1.35)); blob = [cx * A, cy, R]; if (k >= 1) L = -.4; bf = sm(map(pB, .24, .60, 0, 1)); bs = map(pB, .20, .26, 0, 1) * (1 - map(pB, .57, .61, 0, 1)); if (k > .985) blob[2] = 0;
    }
    if (rif) { L = 1.5; blob = null; }
    const rapido = Math.abs(L - liv) > .5 ? 9 : 5.5; liv += (L - liv) * Math.min(1, dt * rapido); olio.level = liv;
    const U = olio.sim; U.uBlob.value.set(blob ? blob[0] : 0, blob ? blob[1] : 0, blob ? blob[2] : 9, blob ? 1 : 0); U.uPathOn.value = 0;
    const dy = y - (quadro.y ?? y); quadro.y = y;
    // fuori dai raccolti, a schermo asciutto, l'olio torna quello scelto (o quello verde di ottobre)
    if (eP >= 1 && liv < -.3 && olio.kind !== preferito) olio.setKind(preferito);
    if (path) { const f = filo(), n = f.pt.length, larg = isMobile ? .019 : .020; for (let i = 0; i < n; i++) U.uPath.value[i].set(f.pt[i][0], f.pt[i][1], larg * (1.05 + .22 * Math.sin(i * 1.7))); U.uPathN.value = n; U.uPathOn.value = 1; U.uShift.value = -dy / H;
      // la testa della goccia sta a due terzi dello schermo e si allarga quando arriva sul pane
      const h = .30, ult = f.pt[n - 1]; let hy = Math.max(h, ult[1]), hx = ult[0]; for (let i = 0; i < n - 1; i++) { const a = f.pt[i], b = f.pt[i + 1]; if (hy <= a[1] && hy >= b[1]) { hx = lerp(a[0], b[0], (a[1] - hy) / Math.max(1e-4, a[1] - b[1])); break; } } const su = clamp((ult[1] - h) / .36); U.uDrop.value.set(hx, hy, lerp(.040, isMobile ? .125 : .205, sm(su)), 0); }
    else if (pB <= .1) U.uShift.value = 0;
    if (blob && blob[2] < .5 && pB < .60) { const n = 2; U.uPath.value[0].set(blob[0], blob[1], .016); U.uPath.value[1].set(mo[0] * A, mo[1] - .004, .010); U.uPathN.value = n; U.uPathOn.value = 1; U.uDrop.value.set(mo[0] * A, mo[1] - .004, .004, 0); }
    if (pB > .605) U.uPathOn.value = 0;
    olio.comp.uDepth.value = prof; olio.comp.uWave.value += ((y > sez.raccolti.top - VH * .5 ? (isMobile ? .016 : .034) : isMobile ? .045 : .07) - olio.comp.uWave.value) * Math.min(1, dt * 3); olio.comp.uScroll.value = 0;

    // ── scena 3D attiva (una sola) ──
    const vM = vis('macina'), vR = vis('raccolti') && !vM, vB = vis('bottiglia', H * .2); let att = null, id = null;
    if (vM) { att = macina; id = 'macina'; } else if (vB) { att = bottiglia; id = 'bottiglia'; } else if (vR) { att = frutto; id = 'raccolti'; }
    if (vM) macina.update(dt, { hold: G.giu, scroll: clamp(yv / VH * 1.5, -3, 3) * (pM < 1 ? 1 : 0), press, px: P.sx, py: P.sy });
    if (vR) { const k = pR < .33 ? 0 : pR < .645 ? 1 : 2; if (performance.now() > clicMese && pR > -.3 && (k !== mese || (olio.kind !== k && !olio.dyeOn)) && eP < .6) { if (k === mese) olio.pour(k, .5, .1); else scegli(k); } frutto.update(dt, { p: pR, px: P.sx, py: P.sy }); }
    if (vB) { const la = map(pB, .62, .78, 0, 1), key = `${olio.kind}|${G.olive}`; if (key !== etichetta) { etichetta = key; bottiglia.set({ kind: olio.kind, olives: G.olive, hands: G.olive > 0, olio: OLI[olio.kind] }); fineT.textContent = G.olive > 0 ? 'L’hai fatto tu. È scritto sull’etichetta.' : 'L’hai fatto scorrendo. Con le mani viene meglio.'; }
      bottiglia.update(dt, { fill: rif ? 0 : bf, stream: bs, label: la, cork: map(pB, .76, .88, 0, 1), zoom: map(pB, .74, .97, 0, 1), px: P.sx, py: P.sy }); }
    const f = pB > .84 && !rif; if (f !== fineOn) { fineOn = f; gsap.to(fine, { autoAlpha: f ? 1 : 0, y: f ? 0 : 24, duration: .5, ease: 'power3.out' }); }
    tre.visible = !!att;
    if (att) { const r = $(`#${id} .fermo`).getBoundingClientRect(); tre.position.set(0, -r.top, 0); tre.scale.set(W, H, 1); tre.renderOrder = att === frutto ? 10 : 0; }

    // ── film ──
    if (vis('filo', H * .4) && filmOk) { film += (map(pF, -.12, 1.02, 0, 1) - film) * Math.min(1, dt * 9); const t = film * Math.max(0, video.duration - .06); if (!video.seeking && Math.abs(video.currentTime - t) > 1 / 40) video.currentTime = t; }
    const sA = $('.s-filo__a')._gl, sB = $('.s-filo__b')._gl; sA.opacity = map(pF, .10, .18, 0, 1) * (1 - map(pF, .86, .94, 0, 1)); sB.opacity = map(pF, .36, .46, 0, 1) * (1 - map(pF, .86, .94, 0, 1));

    if (vR && mese >= 0) { const c = schede[mese].getBoundingClientRect(); olio.comp.uCalm.value.set(c.left / W - .02, 1 - c.bottom / H - .02, c.right / W + .02, 1 - c.top / H + .02); } else olio.comp.uCalm.value.set(2, 2, 3, 3);
    fondoU.uS.value = y; fondoU.uT.value = tempo;
    specchio.sync(); if (vit.q.visible) vit.q.scale.y = Math.max(vit.q.scale.y, H);
    const attivo = liv > -.36 || !!path || (!!blob && blob[2] > 0) || U.uPathOn.value > 0;
    // la mola lascia la scia nell'olio che la copre
    if (vM && liv > -.1 && Math.abs(macina.om) > .15 && !olio.muove()) { v3.set(Math.cos(macina.theta) * 1.78, 1.5, Math.sin(macina.theta) * 1.78).project(macina.camera); olio.scia(v3.x * .5 + .5, v3.y * .5 + .5, .34); }
    // se nessuno tocca, una mano invisibile mostra il gesto: solchi lenti sull'olio fermo
    else if (liv > 1.2 && !vB && y > O - VH * .9 && y < sez.filo.top - VH * .5 && !olio.muove() && performance.now() - toccato > 1600) { mano += dt; const c = mano % 5.2; if (c < 3.1) { const k = c / 3.1, g = Math.floor(mano / 5.2) % 3; olio.scia(g === 1 ? .86 - .74 * k : .1 + .8 * k, .5 + [.24, -.22, .1][g] + .17 * Math.sin(k * 7 + g * 2), .8, .058); } else olio.scia(null); }
    else olio.scia(null);
    olio.update(dt, attivo, muto);
    if (muto) return;
    // il render si ferma se non cambia niente: niente 3D, niente olio, pagina ferma
    const mosso = Math.abs(yv) > 1 || att || attivo || olio.comp.uAny.value > .5 || vis('filo'); etaFuori = mosso ? 0 : etaFuori + 1; if (etaFuori > 40 && etaFuori % 3) return;
    if (att) { renderer.setRenderTarget(rt3); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(att.scene, att.camera); }
    renderer.setRenderTarget(sotto); renderer.render(specchio.scene, specchio.cam); olio.render(sotto.texture, null);
  }

  // ───────── qualità adattiva ─────────
  const livelli = [1, .85, .7, .56]; let iq = 0, media = 16, conta = 0; const fissa = Q.has('q');
  const adatta = (ms) => { if (fissa || ms > 400) return; media += (ms - media) * .05; if (++conta < 70) return; if (media > 24 && iq < livelli.length - 1) { iq++; qual = livelli[iq]; conta = 0; media = 16; if (iq === 2 && macina.sun.shadow.mapSize.x > 1024) { macina.sun.shadow.mapSize.set(1024, 1024); macina.sun.shadow.map?.dispose(); macina.sun.shadow.map = null; } dimensiona(false); } };
  let t0 = performance.now(), manuale = false;
  gsap.ticker.add(() => { if (!vivo || document.hidden || manuale) { t0 = performance.now(); return; } const t = performance.now(), ms = t - t0; t0 = t; adatta(ms); quadro(Math.min(ms / 1000, .1)); });
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); vivo = false; lenis?.destroy(); fermo(); });
  document.fonts.ready.then(() => specchio.rasterize());

  // ───────── si apre: la linea cede, l'oliva cade, dietro piovono le altre ─────────
  while (mostrato < .985) await new Promise((r) => setTimeout(r, 30)); finito = true; ScrollTrigger.refresh(); misura();
  vivo = true; const carico = $('#carico'), LL = piano.clientWidth;
  gsap.timeline({ onComplete: () => carico.remove() })
    .to(linea, { rotation: 9, transformOrigin: '0% 50%', duration: .22, ease: 'power2.in' }, 0)
    .to(oliva, { x: LL + 60, y: innerHeight * .7, rotation: '+=420', duration: .62, ease: 'power2.in' }, .08)
    .to(linea, { y: innerHeight * .7, rotation: 40, duration: .6, ease: 'power2.in' }, .16)
    .fromTo(carico, { clipPath: 'inset(0% 0% 0% 0%)' }, { clipPath: 'inset(100% 0% 0% 0%)', duration: .6, ease: 'power3.inOut' }, .3);

  if (Q.has('prova')) window.__fr = { G, olio, macina, frutto, bottiglia, specchio, sez, quadro, renderer, get livello() { return liv; }, get y() { return y; }, manuale: (v) => { manuale = v; }, avanza: (n = 1, dt = 1 / 60) => { for (let i = 0; i < n; i++) { muto = i < n - 1; quadro(dt); } muto = false; }, inizia, smetti, scegli, vai };
}
