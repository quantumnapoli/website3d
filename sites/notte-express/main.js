// NOTTE EXPRESS — regia. Lo scroll è la notte: 19:40 → 07:12.
//  1. partenza: il video del treno in scrub; davanti fluttuano sei oggetti di bordo in 3D (oggetti.js)
//  2. treno:    la locomotiva attraversa lo schermo e trascina via video e oggetti; vista del treno intero con etichette, ogni
//               oggetto scende nella carrozza a cui appartiene; poi di profilo, le fiancate si alzano una dopo l'altra
//  3. dentro:   la camera entra da un finestrino: ristorante, bar, cabina. La mappa in basso dice sempre dove sei
//  4. viaggio:  il paesaggio riparte dal mare e arriva in montagna mentre il treno scorre sulla linea degli orari
//  5. cabine:   confronto fra tre sistemazioni; la scelta finisce sul biglietto
//  6. arrivo:   il treno frena, si stampa il biglietto
import { THREE, gsap, ScrollTrigger, createStage, smoothScroll, scrubVideo, loadTexture, dotTexture, webglAvailable, noWebGLFallback, reducedMotion, isMobile } from './_shared/engine/core.js';
import { creaTreno, creaTerreno, PASSO, WX, WIN, ZP } from './treno.js';
import { creaOggetti } from './oggetti.js';
import { U, ORE, caricaOre, usaOra, oraAttuale, corri, creaFondo, creaStanza, FOTO, FW, FH } from './paesaggio.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement, par = new URLSearchParams(location.search);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
const ss = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const RAD = Math.PI / 180;
const ferma = reducedMotion || par.has('nowebgl') || !webglAvailable();
const film = $('#film'), video = $('#video'), canvas = $('#gl');

root.classList.add('in-hero');
video.addEventListener('error', () => video.remove());
// il filmato si scarica intero e si legge dalla memoria: ogni spostamento è immediato, anche dove il server non serve intervalli
if (!ferma) { const f = isMobile ? 'media/treno-mobile.mp4' : 'media/treno.mp4'; fetch(f).then((r) => { if (!r.ok) throw 0; return r.blob(); }).then((b) => { video.src = URL.createObjectURL(b); }).catch(() => { video.src = f; }); }

/* ───────── ora, mappa del treno, menu ───────── */
let minuti = -1; const LUOGHI = [[0, 'Portomiglio'], [1215, 'Cala Brace'], [1265, 'Pian delle Vele'], [1480, 'Valdilume'], [1805, 'Lago Cenere'], [1872, 'Altabrina']];
function mostraOra(m) {
  const q = Math.round(m); if (q === minuti) return; minuti = q;
  const hh = Math.floor(q / 60) % 24, mm = q % 60;
  $('#cifre').textContent = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
  $('#luogo').textContent = LUOGHI.filter((l) => l[0] <= q).pop()[1];
}
const vociMappa = $$('#mappa button'); let qui = -2;
function mostraQui(i) { if (i === qui) return; qui = i; vociMappa.forEach((b, k) => b.setAttribute('aria-current', String(k === i))); }
const menu = $('#menu'), apriMenu = $('#apriMenu'), chiudi = (v) => { menu.classList.toggle('is-aperto', v); apriMenu.setAttribute('aria-expanded', String(v)); };
apriMenu.addEventListener('click', () => chiudi(!menu.classList.contains('is-aperto')));
window.addEventListener('keydown', (e) => { if (e.key === 'Escape') chiudi(false); });

/* ───────── biglietto (funziona anche senza WebGL) ───────── */
const AMB = { singola: ['1', 'Singola', ['11', '12', '13', '14', '15']], doppia: ['2', 'Doppia', ['21', '22', '23']], suite: ['2', 'Suite', ['24']] };
const big = { fori: [], x: 0, y: 0, stampato: -1 };
function biglietto() {
  const carta = $('#carta'), el = $('#biglietto'), posti = $('#bPosti'), timbro = $('#timbro');
  const scrivi = (id, t) => { const e = $(id); if (e.textContent === t) return; if (reducedMotion) { e.textContent = t; return; } gsap.fromTo(e, { yPercent: 0 }, { yPercent: -60, opacity: 0, duration: 0.14, onComplete: () => { e.textContent = t; gsap.fromTo(e, { yPercent: 60, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.24, ease: 'power3.out' }); } }); };
  const pulisci = () => { big.fori = []; carta.style.webkitMask = carta.style.mask = ''; gsap.set(timbro, { opacity: 0 }); $('#oblitera').textContent = 'Oblitera'; };
  function scegliPosto(p) { $$('button', posti).forEach((b) => b.setAttribute('aria-checked', String(b.textContent === p))); scrivi('#bPos', p); if (big.fori.length) pulisci(); }
  function scegli(a) {
    $$('#bCarrozze button').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.a === a)));
    const [c, n, ps] = AMB[a]; scrivi('#bCar', c); scrivi('#bAmb', n);
    posti.innerHTML = ''; ps.forEach((p) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'radio'); b.textContent = p; b.addEventListener('click', () => scegliPosto(p)); posti.appendChild(b); });
    scegliPosto(ps[0]); $$('.cab').forEach((c2) => c2.classList.toggle('is-scelta', c2.dataset.cab === a));
  }
  $$('#bCarrozze button').forEach((b) => b.addEventListener('click', () => scegli(b.dataset.a)));
  $$('[data-scegli]').forEach((b) => b.addEventListener('click', () => { scegli(b.dataset.scegli); $('#stato').textContent = `Hai scelto: ${AMB[b.dataset.scegli][1]}.`; vaiA(big.y1 ? big.y1() : $('#arrivo').offsetTop); }));
  function fora(x, y) {                                   // coordinate dentro la carta: foro vero, si vede il lago attraverso
    if (big.fori.length >= 3) big.fori.shift();
    big.fori.push([x, y]);
    const m = big.fori.map(([a, b]) => `radial-gradient(circle at ${a}px ${b}px, transparent 12.5px, #000 13px)`).join(',');
    carta.style.webkitMaskImage = carta.style.maskImage = m; carta.style.webkitMaskComposite = 'source-in'; carta.style.maskComposite = 'intersect';
    const r = carta.getBoundingClientRect(), c = document.createElement('i'); c.className = 'coriandolo'; document.body.appendChild(c);
    const px = r.left + x * (r.width / carta.offsetWidth), py = r.top + y * (r.height / carta.offsetHeight);
    gsap.set(c, { x: px, y: py });
    if (!reducedMotion) { gsap.to(c, { x: px + (Math.random() - 0.5) * 160, duration: 1.5, ease: 'none' }); gsap.to(c, { y: innerHeight + 60, duration: 1.5, ease: 'power2.in', onComplete: () => c.remove() }); gsap.to(c, { rotationX: 900, rotationY: 500, duration: 1.5, ease: 'none' }); } else c.remove();
    gsap.fromTo(el, { scale: 0.965 }, { scale: 1, duration: 0.7, ease: 'elastic.out(1, .4)' });
    gsap.fromTo(timbro, { opacity: 0, scale: 1.7 }, { opacity: 0.86, scale: 1, duration: 0.24, delay: 0.12, ease: 'power3.in' });
    $('#oblitera').textContent = 'Nuovo biglietto';
    $('#stato').textContent = 'Biglietto obliterato. È dimostrativo: nessuna prenotazione è stata fatta.';
  }
  $('#oblitera').addEventListener('click', () => { if (big.fori.length) { pulisci(); $('#stato').textContent = 'Nuovo biglietto pronto.'; if (!ferma) gsap.fromTo('#stampa .biglietto', { y: -carta.offsetHeight - 40 }, { y: 0, duration: 1.1, ease: 'steps(16)', onUpdate: () => { big.y = +gsap.getProperty(el, 'y'); } }); } else fora(carta.offsetWidth * 0.86, carta.offsetHeight * 0.24); });
  el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fora(carta.offsetWidth * (0.3 + 0.4 * Math.random()), carta.offsetHeight * 0.24); } });
  // trascinamento: il biglietto segue la mano e oscilla; un tocco fermo lo fora
  let g = null;
  el.addEventListener('pointerdown', (e) => { g = { id: e.pointerId, x: e.clientX, y: e.clientY, bx: big.x, by: big.y, mosso: 0, lx: e.clientX }; });
  window.addEventListener('pointermove', (e) => {
    if (!g || g.id !== e.pointerId) return;
    const dx = e.clientX - g.x, dy = e.clientY - g.y; g.mosso = Math.max(g.mosso, Math.hypot(dx, dy));
    if (g.mosso < 7) return;
    big.x = g.bx + dx; big.y = g.by + dy;
    gsap.to(el, { x: big.x, y: Math.max(-20, big.y), rotation: clamp((e.clientX - g.lx) * 0.9, -14, 14), duration: 0.35, ease: 'power3.out', overwrite: true }); g.lx = e.clientX;
  });
  const fine = (e) => {
    if (!g || g.id !== e.pointerId) return; const fermo = g.mosso < 7 && e.type === 'pointerup'; g = null;
    if (fermo) { const r = carta.getBoundingClientRect(); fora(clamp((e.clientX - r.left) * (carta.offsetWidth / r.width), 14, carta.offsetWidth - 14), clamp((e.clientY - r.top) * (carta.offsetHeight / r.height), 14, carta.offsetHeight - 14)); } else { big.x = big.y = 0; gsap.to(el, { x: 0, y: 0, rotation: 0, duration: 1.2, ease: 'elastic.out(1, .45)', overwrite: true }); }
  };
  window.addEventListener('pointerup', fine); window.addEventListener('pointercancel', fine);
  scegli('doppia');
}
biglietto();

/* ───────── spostamenti lunghi: si chiude la porta della carrozza, si salta, si riapre ───────── */
function vaiA(y) {
  const L = window.__lenis, salta = () => (L ? L.scrollTo(y, { immediate: true, force: true }) : window.scrollTo(0, y));
  if (ferma || reducedMotion) { window.scrollTo(0, y); return; }
  if (Math.abs(y - scrollY) < innerHeight * 1.6) { L ? L.scrollTo(y, { duration: 1.2 }) : window.scrollTo({ top: y, behavior: 'smooth' }); return; }
  if ($('.porta')) return;
  const p = document.createElement('div'); p.className = 'porta'; p.innerHTML = '<i></i><i></i>'; document.body.appendChild(p);
  gsap.timeline({ onComplete: () => p.remove() }).fromTo(p.children, { xPercent: (i) => (i ? 101 : -101) }, { xPercent: 0, duration: 0.42, ease: 'power3.in' }).add(salta).to(p.children, { xPercent: (i) => (i ? 101 : -101), duration: 0.62, ease: 'power3.inOut' }, '+=0.28');
}
document.addEventListener('click', (e) => { const a = e.target.closest?.('a[href^="#"]'), t = a && $(a.getAttribute('href')); if (!t) return; e.preventDefault(); e.stopPropagation(); chiudi(false); vaiA(t.getBoundingClientRect().top + scrollY); }, true);

if (ferma) paginaFerma(); else avvia().catch((e) => { console.warn('NOTTE EXPRESS: scena non disponibile', e); paginaFerma(); });

function paginaFerma() {
  noWebGLFallback(); root.classList.add('ferma'); root.classList.remove('in-hero');
  $('#attesa')?.remove();
}

/* ═════════════════════════ scena ═════════════════════════ */
async function avvia() {
  const lite = isMobile, suf = lite ? '-m' : '';
  /* caricamento: l'avanzamento è reale e il binario del tabellone si riempie */
  let fatti = 0, tot = 0; const barra = $('#attesaBarra');
  const conta = (p) => { tot++; return Promise.resolve(p).finally(() => { fatti++; barra.style.transform = `scaleX(${fatti / tot})`; }); };
  const T = (u, o) => conta(loadTexture(u, o));
  const stage = createStage({ canvas, fov: 28, near: 0.05, far: 400, dprMax: 1.5, exposure: 1.02 });
  const { renderer, scene, camera, pointer } = stage;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
  const an = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  const fonti = conta(Promise.all(['40px "Stint Ultra Expanded"', '40px "Stint Ultra Condensed"', '600 16px "Schibsted Grotesk"'].map((f) => document.fonts.load(f, 'NOTTE EXPRESS').catch(() => {}))));
  const oreP = caricaOre(['tramonto', 'notte', 'alba'], suf, (u) => T(u), an);
  const [legno, velluto, marmo, prof, fRis, fBar, fCab] = await Promise.all([
    T('media/t-legno.jpg'), T('media/t-velluto.jpg'), T('media/t-marmo.jpg'), T('media/t-profondita.png', { srgb: false }),
    T('media/ristorante.webp'), T('media/bar.webp'), T('media/cabina.webp'),
    fonti,
    conta(new Promise((r) => { if (video.readyState >= 2) return r(); video.addEventListener('loadeddata', r, { once: true }); video.addEventListener('error', r, { once: true }); setTimeout(r, 4500); })),
  ]);
  const ore = await oreP;
  $('#attesaNota').textContent = 'In carrozza, si parte';
  usaOra(ore, 'tramonto');

  /* ── mondo ── */
  const fondo = creaFondo(); scene.add(fondo);
  const FU = fondo.material.uniforms;
  // ambiente per i riflessi: lo stesso tramonto che si vede fuori, più morbido alle spalle della camera
  {
    const s = new THREE.Scene(), m = new THREE.ShaderMaterial({
      side: THREE.BackSide, uniforms: { t: { value: ore.tramonto.far }, h: { value: ORE.tramonto.hor } },
      vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform sampler2D t; uniform float h; varying vec3 d; void main(){ vec3 n = normalize(d); float az = atan(n.x, -n.z); float el = n.y;
        vec2 uv = vec2(0.5 + az * 0.30, h + 0.012 + max(el, 0.0) * 0.40); vec3 c = texture2D(t, uv).rgb; float l = dot(c, vec3(0.33));
        c *= 1.0 + 7.0 * pow(l, 4.0); float front = smoothstep(-0.3, 0.5, n.z);
        vec3 z = mix(vec3(0.30, 0.34, 0.50), vec3(0.10, 0.12, 0.22), smoothstep(0.2, 1.0, el));
        c = mix(c, c * 0.75 * vec3(0.95, 0.85, 0.95), front); c = mix(c, z, smoothstep(0.35, 0.8, el));
        // sagome basse e terreno
        float hill = 0.035 + 0.03 * sin(az * 5.0) + 0.018 * sin(az * 17.0 + 1.0); c = mix(c, vec3(0.035, 0.026, 0.028), smoothstep(hill + 0.01, hill - 0.01, el) * step(0.0, el));
        if (el < 0.0) c = mix(vec3(0.05, 0.038, 0.034), vec3(0.10, 0.07, 0.05), smoothstep(-0.05, -0.8, el));
        gl_FragColor = vec4(c, 1.0); }`,
    });
    s.add(new THREE.Mesh(new THREE.SphereGeometry(10, 48, 32), m));
    const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(s, 0.006).texture; pm.dispose(); m.dispose();
  }
  scene.environmentIntensity = 1;
  const sole = new THREE.DirectionalLight(0xff9a50, 3.4); sole.castShadow = true; sole.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(sole.shadow.camera, { left: -13, right: 13, top: 10, bottom: -10, near: 1, far: 60 }); sole.shadow.bias = -0.0004; sole.shadow.normalBias = 0.03; sole.shadow.radius = 5;
  const fronte = new THREE.DirectionalLight(0xc0a8d0, 0.55); fronte.position.set(3, 7, 12);
  scene.add(sole, sole.target, fronte, fronte.target);

  const treno = creaTreno({ tex: { legno, velluto, marmo }, lite }); scene.add(treno.root);
  const og = creaOggetti({ renderer, lite });
  const terra = creaTerreno(lite); scene.add(terra);
  // il video resta visibile a sinistra della locomotiva: fondo e terreno si disegnano solo a destra del suo taglio
  const taglio = { value: -1e5 };
  terra.traverse((o) => { if (o.isMesh) { const m = o.material; m.onBeforeCompile = (s) => { s.uniforms.uTg = taglio; s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform float uTg;\nvoid main() {\nif (gl_FragCoord.x < uTg) discard;'); }; } });

  const vert = () => innerWidth / innerHeight < 0.82;
  // scritte nel paesaggio, dietro al treno
  const sfondoScritte = new THREE.Group(); scene.add(sfondoScritte);
  function insegna(txt, font, x, larg, y, col = 0xf6e3bf) {
    const c = document.createElement('canvas'); let g = c.getContext('2d'); const px = lite ? 200 : 300; g.font = `${px}px "${font}"`;
    const w = g.measureText(txt).width; c.width = Math.ceil(w + 20); c.height = Math.ceil(px * 0.86); g = c.getContext('2d'); g.font = `${px}px "${font}"`; g.fillStyle = '#fff'; g.textBaseline = 'alphabetic'; g.fillText(txt, 10, px * 0.78);
    const t = new THREE.CanvasTexture(c); t.anisotropy = an; t.colorSpace = THREE.SRGBColorSpace;
    const h = (larg * c.height) / c.width;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(larg, h), new THREE.MeshBasicMaterial({ map: t, color: col, transparent: true, toneMapped: false, depthWrite: false }));
    m.position.set(x, y + h / 2, -6.4); m.renderOrder = -7; m.userData.y = y + h / 2; m.userData.h = h; sfondoScritte.add(m); return m;
  }
  const scritte = [];
  ['CORRIDOIO', 'CABINE', 'BAR', 'RISTORANTE'].forEach((n, i) => scritte.push(insegna(n, !vert() && (i === 1 || i === 2) ? 'Stint Ultra Expanded' : 'Stint Ultra Condensed', i * PASSO, vert() ? [7, 5.6, 3.6, 7.2][i] : [8.9, 12.6, 7.2, 9.8][i], 4.62)));

  // scintille e polvere che passano davanti all'obiettivo
  const NS = lite ? 40 : 110, sg = new THREE.InstancedBufferGeometry(); { const p = new THREE.PlaneGeometry(1, 1); sg.index = p.index; sg.setAttribute('position', p.attributes.position); sg.setAttribute('uv', p.attributes.uv); const s = new Float32Array(NS * 4); for (let i = 0; i < NS * 4; i++) s[i] = Math.random(); sg.setAttribute('s', new THREE.InstancedBufferAttribute(s, 4)); sg.instanceCount = NS; }
  const pU = { uT: { value: 0 }, uX: { value: 0 }, uA: { value: 1 } };
  const scie = new THREE.Mesh(sg, new THREE.ShaderMaterial({
    uniforms: pU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    vertexShader: `attribute vec4 s; uniform float uT, uX; varying vec2 vU; varying float vF; void main(){ vU = uv; float sp = 15.0 + s.x * 16.0; float x = mod(s.y * 46.0 + uT * sp - uX, 46.0) - 23.0; float bassa = step(0.62, s.w);
      vec3 p = vec3(uX + x, mix(0.4 + s.z * 5.6, 0.02 + s.z * 0.5, bassa), mix(2.0 + s.w * 7.0, 1.0, bassa)); vF = mix(0.30, 1.0, bassa) * (0.35 + 0.65 * s.x);
      gl_Position = projectionMatrix * viewMatrix * vec4(p + vec3(position.x * mix(0.55, 0.8, bassa), position.y * 0.022, 0.0), 1.0); }`,
    fragmentShader: `uniform float uA; varying vec2 vU; varying float vF; void main(){ float a = smoothstep(0.0, 0.7, vU.x) * smoothstep(1.0, 0.92, vU.x) * smoothstep(0.5, 0.0, abs(vU.y - 0.5)); gl_FragColor = vec4(vec3(1.0, 0.62, 0.28), a * vF * uA); }`,
  })); scie.frustumCulled = false; scie.renderOrder = 8; scene.add(scie);

  /* ── stanze fotografiche in fila: ristorante, bar, cabina (verso la testa del treno) ── */
  const PASSO_S = 4.72, ZF = ZP - 0.045 - 0.345, NOMI_S = ['ristorante', 'bar', 'cabina'], CAR_S = [3, 2, 1];
  const interni = new THREE.Group(); scene.add(interni);
  const stanze = NOMI_S.map((n, k) => { const s = creaStanza(n, [fRis, fBar, fCab][k], prof, lite); s.position.x = -k * PASSO_S; interni.add(s); return s; });
  const XF = (k) => CAR_S[k] * PASSO + WX[1];                      // finestrino d'ingresso di ogni carrozza
  function agganciaA(k) { const u = stanze[k].userData; interni.position.set(XF(k) - u.cx + k * PASSO_S, WIN.y - u.cy, ZF); interni.userData.k = k; }
  agganciaA(0);
  const paratie = new THREE.Group(); interni.add(paratie);
  { // paratie tra una stanza e l'altra: passano davanti alla camera
    const w = PASSO_S - FW + 0.05, gL = treno.M.legnoS.clone(); gL.emissiveIntensity = 0.16; gL.userData = {};
    const ott = treno.M.ottone.clone(); ott.color.set(0xf2cd8c); ott.metalness = 0.75; ott.emissive.set(0x9c7a44); ott.userData = {};
    for (let k = -1; k < 3; k++) {
      const g = new THREE.Group(); g.position.set(-(k + 0.5) * PASSO_S, 0, 0);
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, FH + 0.4, 0.5), gL); b.position.z = 0.27; const u = b.geometry.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 0.7, u.getY(i) * 2); g.add(b);
      for (const s of [-1, 1]) { const f = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, FH + 0.4, 14), ott); f.position.set(s * (w / 2 - 0.012), 0, 0.515); g.add(f); const f2 = new THREE.Mesh(new THREE.BoxGeometry(0.012, FH + 0.4, 0.012), ott); f2.position.set(s * (w / 2 - 0.16), 0, 0.522); g.add(f2); }
      const lum = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.5), treno.M.alone); lum.position.set(0, 0.2, 0.62); g.add(lum);
      const ap = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.3, 18), treno.M.luce); ap.position.set(0, 0.2, 0.585); g.add(ap); for (const s of [-1, 1]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.035, 18), ott); c.position.set(0, 0.2 + s * 0.165, 0.585); g.add(c); }
      paratie.add(g);
    }
  }
  const pul = new THREE.Points((() => { const g = new THREE.BufferGeometry(), n = lite ? 50 : 130, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { p[i * 3] = -PASSO_S * 2 - 1.8 + Math.random() * (PASSO_S * 2 + 3.6); p[i * 3 + 1] = (Math.random() - 0.5) * 1.7; p[i * 3 + 2] = 0.2 + Math.random() * 0.8; } g.setAttribute('position', new THREE.BufferAttribute(p, 3)); return g; })(), new THREE.PointsMaterial({ map: dotTexture(), size: 0.011, transparent: true, opacity: 0.42, depthWrite: false, color: 0xffd9a0, blending: THREE.AdditiveBlending }));
  pul.renderOrder = 9; interni.add(pul);

  /* ── linee del tempo ── */
  const cam = { x: 0, y: 2.3, z: 6.6, tx: 0, ty: 2.3, tz: 0, f: 28, r: 0 };
  const ap = { a0: 0, a1: 0, a2: 0, a3: 0, vetro: 0.34, testo: 0, targa: 0 };
  const TT = 11.9, OF = 1.9, INT0 = 4.05, INT1 = 5.35;              // T totale della sezione treno; ritardo dovuto alla vista intera
  const FIN = { H: 0.55 }, F1 = 43.6, TF = Math.tan((F1 / 2) * RAD), ZIN = ZF + FIN.H / TF;
  let tlT, tlD; const X0 = 0.4, X1 = PASSO * 3, TA = 6.6, TB = 9.95;           // tratto percorso a velocità costante
  const R = { x: 0, y: 0, H: 1, l0: 0, l1: 1, l2: 1, b0: 0, b1: 0, b2: 0 };
  function componi() {
    const v = vert(), a = innerWidth / innerHeight;
    Object.assign(cam, { x: -27.6, y: 2.3, z: 6.6, tx: -27.6, ty: 2.3, tz: 0, f: 28, r: 0 }); Object.assign(ap, { a0: 0, a1: 0, a2: 0, a3: 0, vetro: 0.34, testo: 0, targa: 0 });
    tlT = gsap.timeline({ paused: true, defaults: { ease: 'none' } });
    const P = v ? { q: { x: -31.2, y: 1.6, z: 7.2, tx: -19.9, ty: 3.55, tz: -0.8, f: 54 }, q2: { x: -30.6, y: 1.9, z: 8.0, tx: -19.4, ty: 3.65, tz: -0.8, f: 54 }, i: { x: -58, y: 23, z: 7, tx: 2, ty: 3.6, tz: 4.1, f: 42 }, i2: { x: -57, y: 22.8, z: 7.2, tx: 3, ty: 3.5, tz: 4.2, f: 42 }, dx: -6.2, y: 3.5, z: 11.2, tx: 1.0, ty: 2.75, f: 50 }
      : { q: { x: -30.6, y: 1.35, z: 7.4, tx: -17.2, ty: 2.75, tz: -0.6, f: 34 }, q2: { x: -29.6, y: 1.6, z: 8.2, tx: -16.6, ty: 2.8, tz: -0.6, f: 34 }, i: { x: -14.4, y: 6.0, z: 34.5, tx: 1.2, ty: 8.4, tz: 0, f: 51 }, i2: { x: -13.4, y: 6.0, z: 35, tx: 2.0, ty: 8.4, tz: 0, f: 51 }, dx: 0, y: 2.75, z: a < 1.5 ? 17.5 : 15.2, tx: 0, ty: 2.72, f: 28 };
    tlT.to(cam, { x: -10.5, tx: -10.5, duration: 1.45, ease: 'power1.inOut' }, 0.1)
      .to(cam, { ...P.q, duration: 1.15, ease: 'power2.inOut' }, 1.55)
      .to(cam, { ...P.q2, duration: 0.5, ease: 'sine.inOut' }, 2.7)
      .to(cam, { ...P.i, duration: 0.9, ease: 'power2.inOut' }, 3.2)
      .to(cam, { ...P.i2, duration: 1.25, ease: 'sine.inOut' }, 4.1)
      .to(cam, { x: X0 + P.dx, y: P.y, z: P.z, tx: X0 + P.tx, ty: P.ty, tz: 0, f: P.f, duration: TA - 5.35, ease: 'power2.inOut' }, 5.35)
      .to(cam, { x: X1 + P.dx, tx: X1 + P.tx, duration: TB - TA }, TA)
      .to(cam, { x: XF(0), y: WIN.y, z: v ? 9 : 9.6, tx: XF(0), ty: WIN.y, tz: 0, f: v ? 40 : 28, duration: 0.95, ease: 'power2.inOut' }, TB)
      .to(cam, { z: ZIN, f: F1, duration: 1.0, ease: 'power2.inOut' }, 9.0 + OF)
      .to(ap, { a0: 1, duration: 1.0, ease: 'power2.inOut' }, 4.05 + OF).to(ap, { a1: 1, duration: 0.95, ease: 'power2.inOut' }, 4.65 + OF).to(ap, { a2: 1, duration: 0.95, ease: 'power2.inOut' }, 5.45 + OF).to(ap, { a3: 1, duration: 0.95, ease: 'power2.inOut' }, 6.55 + OF)
      .to(ap, { a3: 0, duration: 0.72, ease: 'power2.in' }, TB + 0.05)
      .to(ap, { vetro: 0.82, duration: 0.4 }, 8.35 + OF).to(ap, { vetro: 0, duration: 0.6 }, 9.0 + OF)
      .to(ap, { testo: 1, duration: 0.25 }, 2.2).to(ap, { testo: 0, duration: 0.2 }, 5.3)
      .to(ap, { targa: 1, duration: 0.12 }, 4.4 + OF).to(ap, { targa: 0, duration: 0.12 }, TB - 0.05).to(ap, { duration: 0.001 }, TT - 0.001);
    // interni: coordinate della foto (metri), H = metà altezza inquadrata
    const H = Math.min(0.93, 1.69 / a), lim = Math.max(0, FW / 2 - H * a - 0.07), u = stanze.map((s) => s.userData), S = PASSO_S;
    const px = (k, v2) => -k * S + clamp(v2, -lim, lim);
    Object.assign(R, { x: u[0].cx, y: u[0].cy, H: FIN.H, l0: 0, l1: 1, l2: 1, b0: 0, b1: 0, b2: 0.86 });
    tlD = gsap.timeline({ paused: true, defaults: { ease: 'none' } });
    tlD.to(R, { x: px(0, v ? 0.0 : 0), y: 0, H, duration: 1.0, ease: 'power2.inOut' }, 0).to(R, { l0: 1, duration: 0.05 }, 0.45)
      .to(R, { x: px(0, v ? -0.26 : -0.06), duration: 0.8, ease: 'sine.inOut' }, 1.0).to(R, { x: px(0, v ? 0.22 : 0.03), duration: 0.9, ease: 'sine.inOut' }, 1.8)
      .to(R, { x: px(1, v ? 0.75 : 0.06), duration: 0.9, ease: 'power2.inOut' }, 2.7)
      .to(R, { x: px(1, v ? 0.0 : 0), duration: 0.8, ease: 'sine.inOut' }, 3.6).to(R, { l1: 0, duration: 0.05 }, 4.35).to(R, { x: px(1, v ? -0.6 : -0.06), duration: 0.8, ease: 'sine.inOut' }, 4.4).to(R, { l1: 1, duration: 0.05 }, 5.0)
      .to(R, { x: px(2, v ? 1.1 : 0.06), duration: 0.9, ease: 'power2.inOut' }, 5.2)
      .to(R, { x: px(2, v ? 0.1 : 0), duration: 0.8, ease: 'sine.inOut' }, 6.1).to(R, { b2: 0, duration: 0.7, ease: 'power2.inOut' }, 6.35).to(R, { l2: 0, duration: 0.05 }, 7.05)
      .to(R, { x: px(2, v ? -0.9 : -0.05), duration: 0.75, ease: 'sine.inOut' }, 6.95)
      .to(R, { x: -2 * S + u[2].cx, y: u[2].cy, H: 0.22, duration: 1.15, ease: 'power2.inOut' }, 7.85).to(R, { duration: 0.001 }, 8.999);
  }
  componi();

  /* ── avanzamento delle sezioni ── */
  const st = { h: 0, t: 0, d: 0, v: 0, a: 0, T: 0, D: 0, V: 0, A: 0 };
  window.__lenis = smoothScroll();
  const tr = (el, start, end, k) => ScrollTrigger.create({ trigger: el, start, end, onUpdate: (s) => { st[k] = s.progress; }, onRefresh: (s) => { st[k] = s.progress; } });
  const sH = tr('#partenza', 'top top', 'bottom bottom', 'h'), sT = tr('#treno', 'top bottom', 'bottom bottom', 't'), sD = tr('#dentro', 'top bottom', 'bottom bottom', 'd'), sV = tr('#viaggio', 'top bottom', 'bottom bottom', 'v'), sA = tr('#arrivo', 'top bottom', 'bottom bottom', 'a');
  const yT = (T) => sT.start + (sT.end - sT.start) * (T / TT), yD = (D) => sD.start + (sD.end - sD.start) * (D / 9);
  function ancore() { const top = $('#dentro').offsetTop; [['ristorante', 1.25], ['bar', 4.0], ['cabina', 7.2]].forEach(([id, D]) => { $('#' + id).style.top = yD(D) - top + 'px'; }); const t0 = $('#treno').offsetTop; $('#treno-intero').style.top = yT(5.12) - t0 + 'px'; $('#treno-dentro').style.top = yT(TA + 0.5) - t0 + 'px'; }
  big.y1 = () => sA.start + (sA.end - sA.start) * 0.9;
  ScrollTrigger.addEventListener('refresh', ancore);
  if (video.isConnected) scrubVideo(video, '#partenza', { start: 'top top', end: 'bottom top' });

  const posVideo = (h) => (vert() ? lerp(0.52, 0.70, ss(0, 1, h)) : 0.5);

  /* ── stato delle stanze ── */
  const mano = [{ l: null, b: null }, { l: null, b: null }, { l: null, b: null }];
  const vivo = [{ l: 0, b: 0 }, { l: 1, b: 0 }, { l: 1, b: 0.86 }];
  let stanza = -1, tuffo = null, vel = 1;
  const tirante = $('#tirante'), prese = $$('.presalamp'), tall = $$('.talloncino'), comandi = $('#comandi');
  const lampadaDi = (k) => (mano[k].l !== null ? mano[k].l : R['l' + k]), tendaDi = (k) => (mano[k].b !== null ? mano[k].b : R['b' + k]);
  const cambiaLampada = () => { if (stanza >= 0) mano[stanza].l = lampadaDi(stanza) > 0.5 ? 0 : 1; };
  const cambiaTenda = () => { if (stanza >= 0) mano[stanza].b = tendaDi(stanza) > 0.4 ? 0 : 0.86; };
  $('#cLampada').addEventListener('click', cambiaLampada); $('#cTenda').addEventListener('click', cambiaTenda);
  prese.forEach((p) => p.addEventListener('click', cambiaLampada));
  { let g = null; tirante.addEventListener('pointerdown', (e) => { if (stanza < 0) return; g = { y: e.clientY, b: tendaDi(stanza), m: 0 }; tirante.setPointerCapture(e.pointerId); e.preventDefault(); });
    tirante.addEventListener('pointermove', (e) => { if (!g || stanza < 0) return; const dy = e.clientY - g.y; g.m = Math.max(g.m, Math.abs(dy)); mano[stanza].b = clamp(g.b + dy / altezzaVetro, 0, 0.88); vivo[stanza].b = mano[stanza].b; });
    const f = () => { if (g && g.m < 5) cambiaTenda(); g = null; }; tirante.addEventListener('pointerup', f); tirante.addEventListener('pointercancel', () => { g = null; });
    tirante.addEventListener('keydown', (e) => { if (stanza < 0) return; const d = { ArrowDown: 0.1, ArrowUp: -0.1, Home: -1, End: 1 }[e.key]; if (d) { e.preventDefault(); mano[stanza].b = clamp(tendaDi(stanza) + d, 0, 0.88); } else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); cambiaTenda(); } }); }
  let altezzaVetro = 300;

  /* ── tuffo in una carrozza toccata ── */
  const vai = (y) => { const L = window.__lenis; L ? L.scrollTo(y, { immediate: true, force: true }) : window.scrollTo(0, y); };
  function entra(car) {
    const k = CAR_S.indexOf(car); if (k < 0 || tuffo) return;
    tuffo = { k, car, t: 0, da: { ...cam }, ap: [ap.a0, ap.a1, ap.a2, ap.a3], fase: 0 };
    document.body.style.overflow = 'hidden';
  }

  /* ── cartello, scelta e presa del treno ── */
  const INFO = [['Corridoio', 'Le porte delle cabine singole, il posto per i bagagli e il personale di bordo.'], ['Cabine', 'Tre doppie e una suite: letto già fatto, bagno privato e un finestrino per ciascuna.'], ['Bar', 'Aperitivo e ultimo bicchiere al banco di marmo, con il pianoforte dal vivo.'], ['Ristorante', 'Quattro tavoli al finestrino. Cena servita e colazione al mattino.']];
  const VISTE = ['Guarda da vicino', 'Entra in cabina', 'Entra al bar', 'Entra al ristorante'];
  const presa = $('#presa'), cart = $('#cartello'), gesto = $('#gesto'); let att = -1;
  function attiva(i) {
    if (i === att) return; att = i; const [n, t] = INFO[i];
    const el = [$('#cNome'), $('#cTesto'), $('#cNum')];
    gsap.timeline({ overwrite: true }).to(el, { yPercent: -30, opacity: 0, duration: 0.14, stagger: 0.02 }).add(() => { el[0].textContent = n; el[1].textContent = t; el[2].textContent = `Carrozza ${i + 1} di 4: ${n}`; $('#cEntra').textContent = VISTE[i]; zoom.v = 0; }).fromTo(el, { yPercent: 40, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.32, stagger: 0.03, ease: 'power3.out' });
  }
  const zoom = { v: 0, s: 0 };            // il corridoio non ha una stanza fotografica: ci si avvicina alla carrozza 3D
  $('#cEntra').addEventListener('click', () => { if (att === 0) { zoom.v = zoom.v ? 0 : 1; $('#cEntra').textContent = zoom.v ? 'Torna al treno' : VISTE[0]; } else entra(att); });
  const vaiCar = (i) => { const T = TA + (TB - TA) * clamp((i * PASSO - X0) / (X1 - X0)); const L = window.__lenis; L ? L.scrollTo(yT(T), { duration: 1.4 }) : window.scrollTo({ top: yT(T), behavior: 'smooth' }); };
  vociMappa.forEach((b) => b.addEventListener('click', () => { const c = +b.dataset.c, k = CAR_S.indexOf(c); if (tuffo) return; if (st.D > 0.4) { k < 0 ? vaiA(yT(TA + 0.1)) : window.__lenis ? window.__lenis.scrollTo(yD([1.4, 4.0, 7.2][k]), { duration: 1.8 }) : window.scrollTo(0, yD([1.4, 4.0, 7.2][k])); } else vaiCar(c); }));
  window.addEventListener('keydown', (e) => { if (st.T > 6.2 && st.T < TB && !tuffo && (e.key === 'ArrowRight' || e.key === 'ArrowLeft') && !e.target.closest?.('[role=slider],[role=radiogroup]')) { e.preventDefault(); vaiCar(clamp(att + (e.key === 'ArrowRight' ? 1 : -1), 0, 3)); } });
  const ray = new THREE.Raycaster(), pv = new THREE.Vector2(), pianoZ = new THREE.Plane(new THREE.Vector3(0, 0, 1), -1.3), hit = new THREE.Vector3();
  const suTreno = (cx, cy) => { pv.set((cx / innerWidth) * 2 - 1, 1 - (cy / innerHeight) * 2); ray.setFromCamera(pv, camera); if (!ray.ray.intersectPlane(pianoZ, hit) || hit.y < 0.3 || hit.y > 4.4) return -1; const i = Math.round(hit.x / PASSO); return i >= 0 && i <= 3 ? i : -1; };
  { let g = null, inerzia = null;
    const metri = () => { ray.setFromCamera(pv.set(0, 0), camera); const a = ray.ray.intersectPlane(pianoZ, new THREE.Vector3()); ray.setFromCamera(pv.set(0.2, 0), camera); const b = ray.ray.intersectPlane(pianoZ, new THREE.Vector3()); return a && b ? Math.abs(b.x - a.x) / (0.1 * innerWidth) : 0.01; };
    const sposta = (dx, m) => { const dT = (-dx * m) / ((X1 - X0) / (TB - TA)); const T = clamp(g ? g.T + dT : st.t * TT + dT, TA, TB - 0.06); vai(yT(T)); return T; };
    presa.addEventListener('pointerdown', (e) => { if (e.target.closest('button,a') || e.button) return; inerzia?.kill(); if (st.t * TT < 6.1 || st.t * TT > TB + 0.05) return; g = { id: e.pointerId, x: e.clientX, y: e.clientY, T: clamp(st.t * TT, TA, TB), m: metri(), mosso: 0, v: 0, lx: e.clientX, lt: performance.now(), orizz: e.pointerType === 'mouse' }; });
    window.addEventListener('pointermove', (e) => {
      if (!g || g.id !== e.pointerId) { if (e.pointerType === 'mouse' && st.T > 6.2 && st.T < TB) presa.classList.toggle('is-su', suTreno(e.clientX, e.clientY) > 0); return; }
      const dx = e.clientX - g.x, dy = e.clientY - g.y; g.mosso = Math.max(g.mosso, Math.hypot(dx, dy));
      if (!g.orizz) { if (g.mosso < 9) return; if (Math.abs(dx) > Math.abs(dy) * 1.2) g.orizz = true; else { g = null; return; } }
      if (g.mosso < 5) return; presa.classList.add('is-presa'); gesto.dataset.fatto = '1';
      const n = performance.now(); g.v = lerp(g.v, (e.clientX - g.lx) / Math.max(1, n - g.lt), 0.5); g.lx = e.clientX; g.lt = n; sposta(dx, g.m);
    });
    const su = (e) => { if (!g || g.id !== e.pointerId) return; const q = g; g = null; presa.classList.remove('is-presa');
      if (q.mosso < 7 && e.type === 'pointerup') { const c = suTreno(e.clientX, e.clientY); if (c === att && c === 0) $('#cEntra').click(); else if (c > 0) entra(c); else if (c === 0) vaiCar(0); return; }
      if (performance.now() - q.lt < 90 && Math.abs(q.v) > 0.15) { const o = { d: 0 }; const T0 = clamp(st.t * TT, TA, TB); inerzia = gsap.to(o, { d: q.v * 420, duration: 0.95, ease: 'power3.out', onUpdate: () => vai(yT(clamp(T0 - (o.d * q.m) / ((X1 - X0) / (TB - TA)), TA, TB - 0.06))) }); } };
    window.addEventListener('pointerup', su); window.addEventListener('pointercancel', su);
    window.addEventListener('wheel', () => inerzia?.kill(), { passive: true });
  }

  $('#partenza').addEventListener('click', (e) => { if (!e.target.closest('a,button') && og.tocca((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2)) window.w3dAudio?.on && window.w3dAudio.sfx?.('tick'); });

  /* ── vista intera: etichette ancorate al tetto, oggetti che scendono nelle carrozze ── */
  const eti = $$('#etichette li'), CX = [-15.2, 0, PASSO, PASSO * 2, PASSO * 3];
  const tScende = (e) => INT0 + 0.05 + e * 0.13, DUR = 0.62;
  const ndc = new THREE.Vector3(), ndc2 = new THREE.Vector3();
  function discesa(i, o) {
    if (st.T < 1.7 || tuffo) return null; const e = o.car + 1, p = clamp((st.T - tScende(e) - (o.id === 'tazza' ? 0.1 : 0)) / DUR); if (st.T > INT1 + 0.25) return { p: 1, x: 0, y: 0, s: 0, alto: 0 };
    ndc.set(CX[e] + (o.id === 'tazza' ? 3 : 0), 3.9, 0).project(camera); ndc2.set(CX[e], 1.0, 0).project(camera); const hN = Math.abs(ndc.y - ndc2.y);
    return { p, x: ndc.x, y: ndc.y - hN * 0.25, s: hN * (vert() ? 1.5 : 2.3), alto: hN * 1.05 };
  }

  /* ── rumore del treno ── */
  let rumore = null; const volR = { v: 0 };
  function suono() {
    const on = !!window.w3dAudio?.on;
    if (on && !rumore) { rumore = new Audio('media/sfx-treno.mp3'); rumore.loop = true; rumore.volume = 0; }
    if (!rumore) return;
    const obv = on && !document.hidden ? (st.A > 0.05 ? 0.05 * vel : st.D > 0 || (tuffo && tuffo.fase) ? 0.1 : 0.055) : 0;
    volR.v += (obv - volR.v) * 0.04; rumore.volume = clamp(volR.v);
    if (on && rumore.paused && obv > 0) rumore.play().catch(() => {}); if (!on && !rumore.paused && volR.v < 0.004) rumore.pause();
  }

  /* ── ciclo ── */
  const v3 = new THREE.Vector3(), nasoX = -22.33; let ombraX = 1e9, ombraL = false, galleriaT = -99, qualita = 0, mediaMs = 16, conta60 = 0, W = innerWidth, Hh = innerHeight;
  const aperto = [0, 0, 0, 0];
  const proietta = (x, y, z) => { v3.set(x, y, z).project(camera); return [(v3.x * 0.5 + 0.5) * W, (0.5 - v3.y * 0.5) * Hh]; };
  const vis = (el, v) => { const q = v > 0.01; if (q !== el._v) { el._v = q; el.style.visibility = q ? 'visible' : 'hidden'; } if (q) { const o = Math.round(v * 100) / 100; if (o !== el._o) { el._o = o; el.style.opacity = o; } } };
  function camEsterno(c) {
    camera.fov = c.f; camera.position.set(c.x, c.y, c.z); camera.up.set(Math.sin(c.r), Math.cos(c.r), 0); camera.lookAt(c.tx, c.ty, c.tz);
  }
  function camInterno(x, y, H, trem) { const vx = interni.position.x, vy = interni.position.y; camera.fov = F1; camera.up.set(0, 1, 0); camera.position.set(vx + x + trem[0], vy + y + trem[1], ZF + H / TF); camera.rotation.set(0, 0, trem[2]); }

  // gli oggetti si disegnano dopo la scena principale, sullo stesso canvas
  let disegna = false, soloOggetti = true, coperto = false;
  gsap.ticker.add(() => { if (!disegna || coperto || document.hidden) return; renderer.autoClear = false; if (soloOggetti) renderer.clear(); renderer.clearDepth(); renderer.render(og.scene, og.camera); renderer.autoClear = true; });
  const secC = $('#cabine'), heroEl = $('#hero'), fissoP = $('.partenza__fisso'), intero = $('#intero'), mappaEl = $('#mappa'), vgT = $('.viaggio__testa'), vgO = $('#orario'), vgLi = $$('#orario li'), vociMenu = $$('#menu a'); let vgAtt = -9, menuAtt = -9, t0 = -1, suCarta = null; const testa = $('.testa');

  let pronto = false;
  stage.onFrame((t, dt) => {
    if (!pronto) return;
    const k = par.has('fermo') ? 1 : 1 - Math.exp(-dt * 14);
    st.T += (st.t * TT - st.T) * k; st.V += (st.v - st.V) * k; st.D += (st.d * 9 - st.D) * k; st.A += (st.a - st.A) * k;
    if (Math.abs(st.T - st.t * TT) < 0.0005) st.T = st.t * TT;
    const inHero = st.T < 0.02 && !tuffo;
    root.classList.toggle('in-hero', st.T < 1.2);
    const D = clamp(st.D, 0, 9), nT = Math.min(st.T, TT);

    /* partenza */
    if (t0 < 0) t0 = t; const h = clamp(st.h);
    if (st.T < 2) { const m = 1 - ss(0.3, 0.72, h); vis(heroEl, m); heroEl.style.transform = `translate3d(0, ${(-h * Hh * 0.22).toFixed(1)}px, 0)`; fissoP.style.setProperty('--velo', m.toFixed(2)); if (vert() && video.isConnected) video.style.objectPosition = posVideo(h) * 100 + '% 50%'; }
    { const r = secC.getBoundingClientRect(); coperto = r.top <= 0 && r.bottom >= Hh; const c = r.top < 46 && r.bottom > 46; if (c !== suCarta) { suCarta = c; testa.classList.toggle('su-carta', c); if (c) { menuAtt = 3; vociMenu.forEach((a, i) => a.classList.toggle('is-on', i === 3)); } } }
    if (st.T < INT1 + 0.4 && !coperto) disegna = og.muovi(t, Math.min(dt, 0.033), { h, entra: par.has('fermo') ? 9 : (t - t0 - 0.75) / 1.7, vento: ss(0.1, 1.45, st.T), discesa, pointer, touch: lite }) > 0; else disegna = false;
    soloOggetti = inHero;
    film.style.visibility = st.T > 1.75 ? 'hidden' : 'visible';
    stage.setActive(!inHero && !coperto); if (inHero) { camEsterno(cam); mostraOra(1180); mostraQui(-1); vis(mappaEl, 0); vis(intero, 0); suono(); return; } canvas.style.visibility = coperto ? 'hidden' : 'visible'; if (coperto) { suono(); return; }

    /* camera */
    tlT.time(nT); tlD.time(D);
    vel = st.A > 0.12 ? 1 - ss(0.12, 0.55, st.A) : 1;
    let dentro = nT >= TT - 0.005, foto = false, buio = 0, tun = 0, ora = 'tramonto', kR = -1;
    const sc = 0.5 + 0.5 * Math.min(1, vel), trem = [Math.sin(t * 7.3) * 0.0022 * sc + pointer.sx * 0.045, (Math.sin(t * 11.7) + Math.sin(t * 23.0) * 0.6) * 0.0024 * vel + pointer.sy * 0.022, Math.sin(t * 3.1) * 0.0011 * vel];
    aperto[0] = ap.a0; aperto[1] = ap.a1; aperto[2] = ap.a2; aperto[3] = ap.a3; let vetro = ap.vetro, kv = 0;
    // galleria tra una stanza e l'altra
    const g1 = clamp((D - 2.45) / 1.35) * 3, g2 = clamp((D - 4.95) / 1.35) * 3; tun = g1 > 0 && g1 < 3 ? g1 : g2 > 0 && g2 < 3 ? g2 : 0;
    ora = D < 3.12 ? 'tramonto' : D < 5.62 ? 'notte' : 'alba';
    // il viaggio riparte dal mare: tre gallerie portano dall'alba al tramonto, poi alla notte e di nuovo all'alba
    const V = st.V, vp = clamp((V - 0.29) / 0.63) * 5;
    if (V > 0 && D > 8.9) { const g0 = clamp((V - 0.03) / 0.2) * 3, g3 = clamp((vp - 2.05) / 0.7) * 3, g4 = clamp((vp - 3.25) / 0.7) * 3; tun = [g0, g3, g4].find((q) => q > 0 && q < 3) || 0; ora = g0 < 1.5 ? 'alba' : g3 < 1.5 ? 'tramonto' : g4 < 1.5 ? 'notte' : 'alba'; }

    if (tuffo) {
      const q = tuffo; q.t += dt; const A = 2.9, B = 1.5, a = clamp(q.t / A), c = cam;
      kv = q.k; const oraK = ORE_S[q.k];
      if (q.fase === 0) {
        const m1 = ss(0, 0.5, a), m2 = ss(0.36, 1, a); agganciaA(q.k); const d = q.da, xf = XF(q.k);
        Object.assign(c, { x: lerp(d.x, xf, m1), tx: lerp(d.tx, xf, m1), y: lerp(d.y, WIN.y, m1), ty: lerp(d.ty, WIN.y, m1), tz: 0, z: lerp(lerp(d.z, 9.4, m1), ZIN, m2), f: lerp(lerp(d.f, 30, m1), F1, m2), r: 0 });
        q.ap.forEach((v, i) => { aperto[i] = i === q.car ? v * (1 - ss(0.04, 0.42, a)) : v; });
        vetro = a < 0.42 ? lerp(0.34, 0.85, ss(0.1, 0.4, a)) : 0.85 * (1 - ss(0.46, 0.86, a)); foto = a > 0.43;
        if (oraK !== 'tramonto') { tun = a * 1.7; ora = a > 0.62 ? oraK : 'tramonto'; } else { tun = 0; ora = 'tramonto'; }
        if (a >= 1) { q.fase = 1; q.t = 0; document.body.style.overflow = ''; vai(yD(D_IN(q.k))); st.D = D_IN(q.k); st.d = st.D / 9; st.T = TT; st.t = 1; ScrollTrigger.update(); }
        dentro = false;
      }
      if (q.fase === 1) { dentro = true; ora = oraK; const b = clamp(q.t / B); tun = oraK === 'tramonto' ? 0 : 1.7 + b * 1.3; if (b >= 1) tuffo = null; }
    }
    usaOra(ore, ora);
    for (let i = 0; i < 4; i++) if (treno.apri(i, aperto[i])) ombraX = 1e9;

    if (dentro) {
      let x = R.x, y = R.y, H = R.H;
      if (tuffo) { const b = ss(0, 1, tuffo.t / 1.5), u = stanze[tuffo.k].userData; x = lerp(-tuffo.k * PASSO_S + u.cx, x, b); y = lerp(u.cy, y, b); H = lerp(FIN.H, H, b); }
      camInterno(x, y, H, trem); kR = clamp(Math.round(-x / PASSO_S), 0, 2); foto = true;
    } else {
      if (!tuffo) { agganciaA(0); if (nT > 8.76 + OF) foto = true; }
      camera.near = 0.05; const c = cam, z = ss(9 + OF, TT, nT);
      zoom.s += ((nT > TA - 0.5 && nT < TA + 1.4 && !tuffo ? zoom.v : 0) - zoom.s) * Math.min(1, dt * 3.2); if (zoom.s > 0.001) { const q = zoom.s * zoom.s * (3 - 2 * zoom.s); c.z = lerp(c.z, vert() ? 5.4 : 6.1, q); c.y = lerp(c.y, 2.35, q); c.ty = lerp(c.ty, 2.3, q); const m = (Math.sin(t * 0.22) * 2.2 + pointer.sx * 1.2) * q; c.x = lerp(c.x, m, q); c.tx = lerp(c.tx, m * 0.8, q); c.f = lerp(c.f, vert() ? 58 : 36, q); }
      c.x += (pointer.sx * 0.5) * (1 - z) * (tuffo ? 0 : 1); c.y += pointer.sy * 0.22 * (1 - z) * (tuffo ? 0 : 1);
      if (tuffo || z > 0) { c.x += trem[0] * (tuffo ? ss(0.6, 1, tuffo.t / 2.9) : z); c.y += trem[1] * (tuffo ? ss(0.6, 1, tuffo.t / 2.9) : z); }
      c.y += Math.sin(t * 9.0) * 0.004;
      FU.uYaw.value = -Math.atan2(c.tx - c.x, c.z - c.tz) * 0.82;                 // il panorama gira meno della camera: il bordo specchiato del cielo resta sempre fuori campo
      camEsterno(c); kR = tuffo ? tuffo.k : 0;
    }
    camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    const cx = camera.position.x;

    /* esterno */
    treno.root.visible = terra.visible = fondo.visible = scie.visible = !dentro;
    sfondoScritte.visible = !dentro && nT > 5.4;
    interni.visible = foto; paratie.visible = dentro;
    if (!dentro) {
      buio = tun > 0 ? (tun < 1 ? ss(0.35, 1, tun) : 1 - ss(2, 2.7, tun)) : 0;
      const sera = ss(4.2 + OF, 9 + OF, nT) * 0.45;       // il sole scende mentre si guardano le carrozze
      U.uTint.value.setRGB(1 - sera * 0.45, 1 - sera * 0.62, 1 - sera * 0.4);
      scene.environmentIntensity = (1 - sera * 0.4) * (1 - buio * 0.88); sole.intensity = 3.4 * (1 - sera * 0.9) * (1 - buio); fronte.intensity = 0.55 * (1 - buio * 0.7);
      const largaV = nT > 3.4 && nT < 5.9 && !tuffo; if (largaV !== ombraL) { ombraL = largaV; const q = largaV ? 44 : 13; Object.assign(sole.shadow.camera, { left: -q, right: q }); sole.shadow.camera.updateProjectionMatrix(); ombraX = 1e9; }
      const cxS = largaV ? 15 : Math.round((tuffo ? tuffo.car * PASSO : cam.tx) / 3) * 3; if (Math.abs(cxS - ombraX) > 2.5) { ombraX = cxS; sole.target.position.set(cxS, 1.5, 0); sole.position.set(cxS - 9, 13, -20); sole.target.updateMatrixWorld(); renderer.shadowMap.needsUpdate = true; }
      treno.illumina(cx + (cam.tx - cam.x) * 0.9, aperto);
      treno.vetroMat.opacity = vetro; treno.lampo.value = 0.5 * vel * (1 - buio); treno.lampX.value += dt * 26 * vel;
      treno.gira(dt * 15 * vel);
      terra.userData.t.offset.x = (terra.userData.t.offset.x - (dt * 24 * vel) / terra.userData.tile) % 1;
      terra.userData.macchie.forEach((m, i) => { m.material.opacity = lerp(0.2, 0.62, aperto[i]); });
      treno.carrozze.forEach((c2, i) => { if (c2.userData.interno) c2.userData.interno.visible = (Math.abs(c2.position.x - cx) < 34 || aperto[i] > 0) && !(foto && i === (tuffo ? tuffo.car : 3)); });
      pU.uT.value = t; pU.uX.value = cx; pU.uA.value = 0.55 * vel;
      // taglio dietro il muso
      if (nT < 1.75 && !tuffo) { const p = v3.set(nasoX + 3.0, 2.3, 1.45).project(camera).x; FU.uClip.value = p; taglio.value = (p * 0.5 + 0.5) * renderer.domElement.width; } else { FU.uClip.value = -9; taglio.value = -1e5; }
      FU.uLift.value = vert() ? 0.12 : 0.14;
      scritte.forEach((m, i) => { const e = ss(0.15, 0.95, aperto[i]); m.material.opacity = ss(0.25, 0.8, e) * (tuffo ? 1 - ss(0.02, 0.3, tuffo.t / 2.9) : 1); m.visible = m.material.opacity > 0.01; m.position.y = m.userData.y - (1 - e) * (m.userData.h + 0.6); m.position.x = i * PASSO + (vert() ? 4.1 : 0) + (vert() ? cam.tx - 1 - i * PASSO : cx - i * PASSO) * (vert() ? 0.42 : 0.1); });
    } else { U.uTint.value.setRGB(1, 1, 1); if (ora === 'tramonto') { const s = ss(0, 2.6, D) * 0.4; U.uTint.value.setRGB(1 - s * 0.35, 1 - s * 0.55, 1 - s * 0.3); } scene.environmentIntensity = 0.5; if (tun === 0) { // gallerie brevi mentre si resta fermi a guardare
        if (t - galleriaT > 26 && !par.has('fermo') && vel > 0.99 && D > 0.6 && D < 7.4) galleriaT = t; const q = (t - galleriaT) / 2.6; if (q > 0 && q < 1 && D > 0.4 && D < 7.7) tun = q * 3; } }
    U.uTun.value = tun; corri(dt, vel);

    /* stanze */
    if (foto) {
      const scuro = tun > 0 ? (tun < 1 ? ss(0.3, 0.95, tun) : 1 - ss(2.05, 2.7, tun)) : 0;
      stanze.forEach((s, i) => {
        const v = Math.abs(i - (-(camera.position.x - interni.position.x) / PASSO_S)) < 0.95; s.visible = v; if (!v) return;
        const u = s.userData, o = ORE[ora];
        vivo[i].l += (lampadaDi(i) - vivo[i].l) * Math.min(1, dt * 9); vivo[i].b += (tendaDi(i) - vivo[i].b) * Math.min(1, dt * 5.5);
        const tremola = vivo[i].l > 0.02 && vivo[i].l < 0.9 ? 0.75 + 0.25 * Math.sin(t * 70) : 1 - 0.012 * Math.sin(t * 19) * vel;
        u.su.uL.value = vivo[i].l * tremola; u.gu.uB.value = vivo[i].b < 0.004 ? 0 : vivo[i].b;
        u.su.uCielo.value.setRGB(...o.cielo); u.su.uLuce.value = (1 - scuro) * (1 - vivo[i].b * 0.75) * (ora === 'notte' ? 0.8 : 1) * (1 - 0.1 * (0.5 + 0.5 * Math.sin(t * 8.3)) * vel); if (scuro) u.su.uCielo.value.multiplyScalar(1 - scuro * 0.9);
        u.gu.uK.value = lerp(0.66, 0.5, ss(7.9, 9, D)); u.gu.uRefl.value = o.refl * (1 - ss(8.4, 9, D)); v3.set(u.cx, u.cy, -0.012).add(s.position).add(interni.position); u.gu.uC.value.copy(v3);
        const lx = camera.position.x - interni.position.x - s.position.x; u.su.uPar.value.set(-clamp(lx, -0.6, 0.6) * 0.016, -(camera.position.y - interni.position.y) * 0.03);
      });
      pul.position.x = Math.sin(t * 0.2) * 0.05; pul.position.y = Math.sin(t * 0.13) * 0.06; pul.material.opacity = 0.4 * vivo[kR].l;
    }

    /* testi e comandi */
    const tg = ap.targa * (tuffo ? 0 : 1); vis(intero, ap.testo * (tuffo ? 0 : 1)); vis(cart, tg); vis(gesto, gesto.dataset.fatto || zoom.v ? 0 : tg);
    if (ap.testo > 0 && ap.testo < 1) intero.style.transform = `translate3d(${(1 - ap.testo) * (nT < 4 ? 60 : -60)}px,0,0)`;
    { const on = nT > INT0 - 0.05 && nT < INT1 + 0.3 && !tuffo, v = vert(); let yPrec = 1e4; eti.forEach((el, i) => { const a = on ? ss(tScende(i) + 0.12, tScende(i) + 0.36, nT) * (1 - ss(INT1 - 0.03, INT1 + 0.12, nT)) : 0; vis(el, a); if (!a) return; const [px, py] = proietta(CX[i], v ? 3.2 : 4.15, v ? 1.4 : 0);
      if (v) { const lx = W - 156, ly = Math.min(py, i ? yPrec - 58 : 1e4); yPrec = ly; el.style.setProperty('--l', Math.hypot(lx - px, ly - py).toFixed(0) + 'px'); el.style.setProperty('--r', Math.atan2(ly - py, lx - px).toFixed(3) + 'rad'); el.style.transform = `translate3d(${lx.toFixed(1)}px, ${(ly - 16).toFixed(1)}px, 0)`; }
      else { const y0 = LD[i] * Hh; el.style.setProperty('--h', Math.max(70, py - y0).toFixed(0) + 'px'); el.style.transform = `translate3d(calc(${px.toFixed(1)}px - ${i === 4 ? 100 : 0}%), ${y0.toFixed(1)}px, 0)`; } }); }
    attiva(clamp(Math.round(cam.tx / PASSO), 0, 3));
    const inD = dentro || D > 0; vis(mappaEl, tuffo ? 1 : inD ? 1 - ss(8.0, 8.4, D) : ss(5.45, 5.8, nT)); mostraQui(tuffo ? tuffo.car : inD ? CAR_S[kR] : nT > 5.9 ? att : -1);
    const AT = [[1.0, 2.55], [3.45, 5.05], [6.0, 7.75]]; let nuova = -1; const pronta = dentro && !(tuffo && tuffo.t < 1.1);
    AT.forEach(([a, b], i) => { const v = pronta ? ss(a - 0.2, a, D) * (1 - ss(b, b + 0.2, D)) : 0; vis(tall[i], v); if (v > 0) tall[i].style.transform = `translate3d(0, ${(1 - v) * 40}px, 0)`; if (v > 0.5) nuova = i; });
    if (nuova !== stanza) { if (stanza >= 0) { mano[stanza].l = mano[stanza].b = null; } stanza = nuova; }
    vis(comandi, nuova >= 0 ? 1 : 0); const inV = nuova >= 0 ? 'visible' : 'hidden'; if (tirante._s !== inV) { tirante._s = inV; tirante.style.visibility = inV; }
    if (nuova >= 0) {
      const u = stanze[nuova].userData, ox = interni.position.x + stanze[nuova].position.x, oy = interni.position.y; const [, ya] = proietta(ox + u.cx, oy + u.cy + u.wh / 2, ZF), [, yb] = proietta(ox + u.cx, oy + u.cy - u.wh / 2, ZF); altezzaVetro = yb - ya;
      const [r0] = proietta(ox + u.cx, oy, ZF), mpx = altezzaVetro / u.wh, rx = clamp(r0, 64, W - 64); u.gu.uAn.value = (rx - r0) / mpx; tirante.style.transform = `translate3d(${rx}px, ${ya + altezzaVetro * (vivo[nuova].b + 0.066)}px, 0)`;
      const lOn = lampadaDi(nuova) > 0.5, bOn = tendaDi(nuova) > 0.4; $('#cLampada').setAttribute('aria-pressed', String(lOn)); $('#cTenda').setAttribute('aria-pressed', String(bOn)); tirante.setAttribute('aria-valuenow', String(Math.round(tendaDi(nuova) * 100)));
      prese.forEach((p, i) => { const l = u.lampade[i]; if (!l || (nuova === 2 && i === 1)) { p.style.visibility = 'hidden'; return; } const [lx, ly] = proietta(ox + l[0], oy + l[1], ZF); p.style.visibility = 'visible'; p.style.transform = `translate3d(${lx}px, ${ly}px, 0)`; });
    } else prese.forEach((p) => { if (p.style.visibility !== 'hidden') p.style.visibility = 'hidden'; });

    /* viaggio */
    const vv = ss(0.04, 0.12, V) * (st.A > 0 ? 0 : 1); vis(vgT, vv); vis(vgO, ss(0.04, 0.1, V)); if (V > 0 && V < 1.01) { fissoV.style.setProperty('--vg', ss(0.05, 0.24, V).toFixed(2)); vgO.style.transform = `translate3d(0, ${((1 - ss(0.03, 0.15, V)) * 100).toFixed(1)}%, 0)`;
      if (W <= 760) { $('#vgFatto').style.transform = `scaleY(${vp / 5})`; $('#vgTreno').style.top = vp * 20 + '%'; } else { const w = vp * 20; $('#vgFatto').style.transform = `scaleX(${w / 100})`; $('#vgTreno').style.left = w + '%'; }
      const i = Math.floor(vp + 0.12); if (i !== vgAtt) { vgAtt = i; vgLi.forEach((l, k2) => { l.classList.toggle('is-fatta', k2 <= i); l.classList.toggle('is-on', k2 === i); }); } }

    /* arrivo */
    const s = ss(0.2, 0.56, st.A), at = $('#arrivoTesta'); vis(at, ss(0.1, 0.2, st.A)); at.style.transform = `translate3d(0,${(1 - ss(0.1, 0.22, st.A)) * -40}px,0)`; vis($('.feritoia'), ss(0.13, 0.19, st.A)); vis($('.banco'), ss(0.46, 0.56, st.A));
    if (s !== big.stampato) { big.stampato = s; const h2 = $('#carta').offsetHeight + 40, n = 22; $('#stampa').style.setProperty('visibility', s > 0 ? 'visible' : 'hidden'); $('#carta').parentElement.style.translate = `0 ${-h2 * (1 - Math.floor(s * n + 0.0001) / n)}px`; }

    /* ora e linea */
    let mi; const oreD = [[0, 1258], [0.8, 1265], [2.5, 1310], [3.45, 1480], [5.0, 1500], [6.0, 1805], [7.7, 1850], [9, 1868]];
    if (inD) { let i = 0; while (i < oreD.length - 2 && D > oreD[i + 1][0]) i++; mi = lerp(oreD[i][1], oreD[i + 1][1], clamp((D - oreD[i][0]) / (oreD[i + 1][0] - oreD[i][0]))); } else mi = lerp(1188, 1258, clamp((nT - 1) / (TT - 1)));
    mostraOra(mi); { const m = V > 0.2 ? (st.A > 0 || suCarta ? 3 : 2) : inD ? 1 : nT > 1.5 ? 0 : -1; if (m !== menuAtt) { menuAtt = m; vociMenu.forEach((a, i) => a.classList.toggle('is-on', i === m)); } }
    suono();

    /* qualità adattiva */
    if (!par.has('fermo')) { mediaMs += (dt * 1000 - mediaMs) * 0.05; if (++conta60 > 70) { conta60 = 0; if (mediaMs > 25 && qualita < 3) { qualita++; renderer.setPixelRatio([1.5, 1.15, 0.9, 0.7][qualita] * (lite ? 0.9 : 1) > devicePixelRatio ? Math.min(devicePixelRatio, 1.5) * [1, 0.85, 0.7, 0.6][qualita] : [1.5, 1.15, 0.9, 0.7][qualita]); stage.resize(); if (qualita === 3) scie.visible = false; } } }
  });
  // altezza delle etichette (frazione dello schermo)
  const LD = [0.46, 0.46, 0.46, 0.515, 0.40], fissoV = $('.viaggio__fisso');
  const ORE_S = ['tramonto', 'notte', 'alba'], D_IN = (k) => [1.3, 4.0, 6.5][k];
  let largo = innerWidth;
  stage.onResize((w, h) => { W = w; Hh = h; og.misura(w, h); if (Math.abs(w - largo) > 2 || !lite) { largo = w; componi(); } });

  /* ── primo disegno di tutto (compila gli shader prima di aprire) ── */
  interni.visible = true; camEsterno({ x: 14, y: 2.6, z: 15, tx: 14, ty: 2.6, tz: 0, f: 40, r: 0 }); camera.updateProjectionMatrix(); sole.position.set(5, 13, -20); renderer.shadowMap.needsUpdate = true; renderer.compile(scene, camera); renderer.render(scene, camera); renderer.render(og.scene, og.camera);
  ombraX = 1e9; pronto = true;
  ScrollTrigger.refresh(); [sH, sT, sD, sV, sA].forEach((s, i) => { st['htdva'[i]] = s.progress; }); st.T = st.t * TT; st.V = st.v; st.D = st.d * 9; st.A = st.a; ancore();
  root.classList.add('is-ready');
  // il tabellone si apre come una porta di carrozza: il binario pieno diventa la linea del treno
  gsap.timeline({ onComplete: () => $('#attesa')?.remove() })
    .to('.attesa__tab', { y: -30, opacity: 0, duration: 0.35, ease: 'power2.in', delay: 0.25 })
    .fromTo('#attesa', { clipPath: 'inset(0% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 100%)', duration: 0.95, ease: 'power3.inOut' }, 0.45)
    .from('#hero > *', { y: 36, opacity: 0, duration: 0.9, stagger: 0.12, ease: 'power3.out' }, 0.75);
  window.__notte = { st, cam, ap, R, yT, yD, yV: (v) => sV.start + (sV.end - sV.start) * v, og, P: () => componi, yA: (a) => sA.start + (sA.end - sA.start) * a, entra, ricomponi: componi, pronto: () => pronto, stage, treno, interni, stanze, vivo, tuffo: () => tuffo, renderer };
}
