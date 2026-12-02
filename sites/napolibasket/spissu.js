// Scheda giocatore — Marco Spissu #0
// Regia:
// 1. Il velo a strisce si apre (continua la transizione partita dalla card della home).
// 2. Il contorno neon sale lungo la sagoma, sfarfalla, poi il giocatore "esce" con un lampo di luce.
// 3. "Ascolta la presentazione": voce da speaker del palazzetto, barre di frequenza, sottotitoli parola per parola;
//    sul nome il titolo salta e il campo di particelle 3D esplode a tempo con la voce.
// 4. Medie ad anello, grafico partita per partita, la storia che si accende parola dopo parola.
import {
  THREE, gsap, ScrollTrigger, reducedMotion, isMobile, webglAvailable, smoothScroll, customCursor,
} from './_shared/engine/core.js';
import { initSound, audioContext, whenUnlocked, duckAmbience, soundOn } from './sound.js';
import { veilIn, veilOut, veilReset } from './transition.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const finePointer = window.matchMedia('(pointer: fine)').matches;
const CYAN = '#2bbcf0';

// Tempi delle parole della presentazione (secondi), dalla generazione della voce
const SCRIPT = [
  [['Signore', 0.384, 0.64], ['e', 0.72, 0.8], ['signori…', 0.88, 1.84]],
  [['in', 1.92, 2], ['regia,', 2.12, 2.64], ['con', 2.72, 2.8], ['il', 2.84, 2.88], ['numero', 2.96, 3.28], ['zero…', 3.36, 4.24]],
  [['mancino,', 4.48, 5.04], ['da', 5.12, 5.2], ['Sassari,', 5.28, 6]],
  [['il', 6.08, 6.24], ['playmaker', 6.36, 6.72], ['azzurro…', 6.8, 7.76]],
  [['Marco…', 7.84, 8.96], ['Spissu!', 9.04, 10.32]],
];
const CUE = { first: 7.84, last: 9.04 };

// Partite LBA 2026/27 dalla scheda ufficiale, dalla più recente
const GAMES = [
  ['sab 21 nov', '@', 'Dolomiti Energia Trentino', 'P', 24, 14, 0, 3, 9],
  ['dom 15 nov', 'vs', 'Pallacanestro Trieste', 'V', 25, 16, 3, 2, 19],
  ['dom 8 nov', '@', 'Longobardi Scafati', 'V', 31, 12, 2, 6, 15],
  ['dom 1 nov', 'vs', 'Umana Reyer Venezia', 'V', 27, 5, 0, 10, 4],
  ['dom 25 ott', '@', 'Bertram Derthona Tortona', 'V', 20, 11, 2, 9, 16],
  ['dom 18 ott', 'vs', 'Armani Olimpia Milano', 'P', 13, 3, 2, 3, 2],
  ['dom 11 ott', '@', 'Acqua S.Bernardo Cantù', 'V', 22, 6, 1, 4, 13],
  ['sab 3 ott', 'vs', 'UNA Hotels Reggio Emilia', 'V', 18, 12, 0, 3, 9],
  ['dom 27 set', '@', 'Maxima Roma', 'V', 17, 1, 2, 8, 5],
];

const lenis = smoothScroll();
customCursor();
initSound();
const name = splitName();
const field = webglAvailable() ? particleField() : null;
const voice = buildVoice();
buildGames();
scrollScenes();
magnetic();
backLinks();
intro();

// ==================================================================
// Contorno neon della sagoma (dal canale alfa del ritaglio), come nelle card della home
// ==================================================================
function drawNeon(target, img, w, h, { thick = 5, blur = 18, color = CYAN } = {}) {
  const mk = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
  const [sil, s] = mk();
  s.drawImage(img, 0, 0, w, h);
  s.globalCompositeOperation = 'source-in';
  s.fillStyle = '#fff'; s.fillRect(0, 0, w, h);
  const [ring, r] = mk();
  for (let a = 0; a < 24; a++) {
    const t = (a / 24) * Math.PI * 2;
    r.drawImage(sil, Math.cos(t) * thick, Math.sin(t) * thick);
  }
  r.globalCompositeOperation = 'destination-out';
  r.drawImage(sil, 0, 0);
  const [tint, tc] = mk();
  tc.drawImage(ring, 0, 0);
  tc.globalCompositeOperation = 'source-in';
  tc.fillStyle = color; tc.fillRect(0, 0, w, h);
  target.width = w; target.height = h;
  const o = target.getContext('2d');
  o.shadowColor = color;
  o.shadowBlur = blur * 2; o.drawImage(tint, 0, 0);
  o.shadowBlur = blur; o.drawImage(tint, 0, 0);
  o.shadowBlur = 0;
  o.globalCompositeOperation = 'lighter';
  o.globalAlpha = 0.85; o.drawImage(ring, 0, 0);
}

function loadImg(img) {
  if (img.complete && img.naturalWidth) return Promise.resolve(img);
  return new Promise((res) => {
    img.addEventListener('load', () => res(img), { once: true });
    img.addEventListener('error', () => res(null), { once: true });
  });
}

function splitName() {
  const out = {};
  $$('[data-name]').forEach((el) => {
    const txt = el.textContent.trim();
    el.textContent = '';
    el.setAttribute('aria-hidden', 'true');
    out[el.dataset.name] = [...txt].map((ch) => {
      const s = document.createElement('span'); s.className = 'c'; s.textContent = ch; el.appendChild(s); return s;
    });
  });
  return out;
}

// ==================================================================
// Ingresso
// ==================================================================
async function intro() {
  const fig = $('.ph__fig'), img = $('.ph__img'), neon = $('.ph__neon');
  const ok = await loadImg(img);
  if (ok) drawNeon(neon, ok, 720, 1046, { thick: 6, blur: 18 });
  await (document.fonts ? document.fonts.ready.catch(() => {}) : Promise.resolve());
  ScrollTrigger.refresh();
  if (reducedMotion) {
    veilIn();
    gsap.set(neon, { opacity: 0.55 });
    voice.autoStart();
    return;
  }
  const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
  gsap.set(neon, { clipPath: 'inset(100% 0% 0% 0%)', opacity: 1 });
  gsap.set(img, { clipPath: 'inset(100% 0% 0% 0%)' });
  // lo stemma lampeggia, le lame si aprono e la scheda si costruisce sotto di loro
  tl.add(veilIn(), 0)
    .from('.ph__num', { scale: 1.25, autoAlpha: 0, duration: 1.6, ease: 'expo.out' }, 0.2)
    .from('.nav', { y: -30, autoAlpha: 0, duration: 0.8 }, 0.3)
    .to(neon, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1, ease: 'power2.inOut' }, 0.45)
    .to(neon, { keyframes: { opacity: [1, 0.15, 1, 0.3, 1] }, duration: 0.45, ease: 'none' }, 1.3)
    .fromTo(img, { clipPath: 'inset(100% 0% 0% 0%)', filter: 'brightness(3) saturate(0)' },
      { clipPath: 'inset(0% 0% 0% 0%)', filter: 'brightness(1) saturate(1)', duration: 1.1, ease: 'power3.inOut' }, 1.6)
    .to(neon, { opacity: 0.6, duration: 0.8 }, 2.4)
    .from(name.first, { yPercent: 110, autoAlpha: 0, duration: 0.9, stagger: 0.04, ease: 'expo.out' }, 0.9)
    .from(name.last, { yPercent: 120, rotation: 8, autoAlpha: 0, duration: 1.1, stagger: 0.05, ease: 'expo.out' }, 1.05)
    .from('.ph__back, [data-in]', { y: 30, autoAlpha: 0, duration: 0.9, stagger: 0.1 }, 1.4)
    .from('.ph__chips li', { y: 20, autoAlpha: 0, duration: 0.6, stagger: 0.06 }, 1.6)
    .add(() => gsap.to(neon, { opacity: 0.95, duration: 1.6, ease: 'sine.inOut', repeat: -1, yoyo: true }))
    // la presentazione parte da sola quando il giocatore è uscito dalla sagoma
    .add(() => voice.autoStart(), 2.4);
  if (field) field.reveal(tl, 0.6);

  // parallasse col puntatore
  if (finePointer) {
    const fx = gsap.quickTo(fig, 'x', { duration: 0.9, ease: 'power3' });
    const fy = gsap.quickTo(fig, 'y', { duration: 0.9, ease: 'power3' });
    const nx = gsap.quickTo('.ph__num', 'x', { duration: 1.2, ease: 'power3' });
    window.addEventListener('pointermove', (e) => {
      const px = e.clientX / window.innerWidth - 0.5, py = e.clientY / window.innerHeight - 0.5;
      fx(px * 26); fy(py * 10); nx(px * -50);
      if (field) field.look(px, py);
    });
  } else if (!reducedMotion) {
    gsap.to(fig, { y: -10, duration: 3, ease: 'sine.inOut', repeat: -1, yoyo: true });
  }
}

// ==================================================================
// Campo di particelle 3D attorno al giocatore: pulsa con la voce
// ==================================================================
function particleField() {
  const canvas = $('#gl');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.5));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.1, 100);
  camera.position.set(0, 0, 12);

  const N = isMobile ? 1400 : 2600;
  const pos = new Float32Array(N * 3), seed = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    // anello inclinato attorno alla sagoma + polvere sparsa
    const ringP = i < N * 0.6;
    const a = Math.random() * Math.PI * 2;
    const r = ringP ? 3.4 + Math.random() * 1.6 : 2 + Math.random() * 9;
    pos[i * 3] = Math.cos(a) * r;
    pos[i * 3 + 1] = ringP ? (Math.random() - 0.5) * 0.8 + Math.sin(a) * 0.9 : (Math.random() - 0.5) * 10;
    pos[i * 3 + 2] = Math.sin(a) * r * (ringP ? 0.5 : 0.6);
    seed[i] = Math.random();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
  const uni = { uTime: { value: 0 }, uAmp: { value: 0 }, uBurst: { value: 0 }, uAlpha: { value: 0 }, uPx: { value: renderer.getPixelRatio() } };
  const mat = new THREE.ShaderMaterial({
    uniforms: uni, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `
      attribute float seed; uniform float uTime, uAmp, uBurst, uPx; varying float vS;
      void main() {
        vec3 p = position;
        float a = uTime * (0.08 + seed * 0.06);
        p.xz = mat2(cos(a), -sin(a), sin(a), cos(a)) * p.xz;
        p *= 1.0 + uBurst * (0.6 + seed) + uAmp * 0.12 * seed;
        p.y += sin(uTime * 0.7 + seed * 40.0) * 0.12;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = (2.0 + seed * 3.0) * (1.0 + uAmp * 1.6) * uPx * (10.0 / -mv.z);
        gl_Position = projectionMatrix * mv; vS = seed;
      }`,
    fragmentShader: `
      uniform float uAlpha, uAmp; varying float vS;
      void main() {
        float d = length(gl_PointCoord - 0.5); if (d > 0.5) discard;
        vec3 c = mix(vec3(0.17, 0.74, 0.94), vec3(1.0), vS * 0.5 + uAmp * 0.3);
        gl_FragColor = vec4(c, (1.0 - d * 2.0) * uAlpha * (0.35 + vS * 0.65));
      }`,
  });
  const pts = new THREE.Points(geo, mat);
  pts.position.set(isMobile ? 0 : 3.2, isMobile ? 1.4 : -0.4, 0);
  pts.rotation.x = 0.18;
  scene.add(pts);

  let lx = 0, ly = 0, tx = 0, ty = 0, visible = true;
  ScrollTrigger.create({ trigger: '.ph', start: 'top top', end: 'bottom top', onToggle: (s) => { visible = s.isActive; } });
  gsap.to(uni.uAlpha, { value: 0.25, ease: 'none', scrollTrigger: { trigger: '.ph', start: 'top top', end: 'bottom top', scrub: true } });
  gsap.ticker.add((t) => {
    if (!visible) return;
    uni.uTime.value = t;
    lx += (tx - lx) * 0.05; ly += (ty - ly) * 0.05;
    pts.rotation.y = lx * 0.4; pts.rotation.x = 0.18 + ly * 0.2;
    renderer.render(scene, camera);
  });
  window.addEventListener('resize', () => {
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix();
  });
  return {
    reveal: (tl, at) => tl.fromTo(uni.uAlpha, { value: 0 }, { value: 1, duration: 2, ease: 'power2.out' }, at),
    look: (x, y) => { tx = x; ty = y; },
    amp: (v) => { uni.uAmp.value = v; },
    burst: () => gsap.fromTo(uni.uBurst, { value: 0.9 }, { value: 0, duration: 1.8, ease: 'expo.out' }),
  };
}

// ==================================================================
// Presentazione audio: barre di frequenza + sottotitoli parola per parola
// ==================================================================
function buildVoice() {
  const btn = $('[data-voice]'), label = $('[data-voice-label]'), audio = $('[data-audio]');
  const sub = $('[data-sub]');
  const bars = $('.voice__bars'), g = bars.getContext('2d');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const sizeBars = () => { bars.width = bars.clientWidth * dpr; bars.height = bars.clientHeight * dpr; };
  sizeBars();
  window.addEventListener('resize', sizeBars);
  let an = null, data = null, wired = false, phrase = -1, fired = {};

  function draw(t) {
    const W = bars.width, H = bars.height, n = 32, bw = W / n;
    g.clearRect(0, 0, W, H);
    let sum = 0;
    if (an && !audio.paused) an.getByteFrequencyData(data);
    for (let i = 0; i < n; i++) {
      let v;
      if (an && !audio.paused) { v = data[Math.floor(i * (data.length * 0.7) / n)] / 255; sum += v; }
      else if (!audio.paused && speaking(audio.currentTime)) { v = 0.25 + 0.6 * Math.abs(Math.sin(t * 9 + i * 1.7) * Math.sin(t * 5.3 + i * 0.6)); sum += v; }
      else v = 0.08 + 0.06 * Math.sin(t * 2 + i * 0.5);
      const h = Math.max(3 * dpr, v * H);
      g.fillStyle = i % 4 === 0 ? '#ffffff' : CYAN;
      g.globalAlpha = 0.35 + v * 0.65;
      g.fillRect(i * bw + bw * 0.2, (H - h) / 2, bw * 0.6, h);
    }
    g.globalAlpha = 1;
    if (field) field.amp(!audio.paused ? Math.min(1, (sum / n) * 2.2) : 0);
    if (!audio.paused) subtitles(audio.currentTime);
  }
  gsap.ticker.add(draw);

  function subtitles(t) {
    let p = -1;
    SCRIPT.forEach((ws, i) => { if (t >= ws[0][1] - 0.15) p = i; });
    if (p !== phrase) {
      phrase = p;
      sub.innerHTML = p < 0 ? '' : SCRIPT[p].map(([w]) => `<span class="sw">${w}</span>`).join(' ');
      if (p >= 0 && !reducedMotion) gsap.from($$('.sw', sub), { y: 24, autoAlpha: 0, duration: 0.35, stagger: 0.04, ease: 'power3.out' });
    }
    if (p >= 0) $$('.sw', sub).forEach((el, i) => {
      const [, s, e] = SCRIPT[p][i];
      el.classList.toggle('on', t >= s);
      el.classList.toggle('now', t >= s && t <= e + 0.08);
    });
    // momenti chiave: il nome salta a tempo con lo speaker
    if (t >= CUE.first && !fired.first) { fired.first = true; jump(name.first, 0.5); }
    if (t >= CUE.last && !fired.last) {
      fired.last = true; jump(name.last, 1);
      if (field) field.burst();
      if (!reducedMotion) {
        gsap.fromTo('.ph__neon', { opacity: 1, filter: 'brightness(2.2)' }, { opacity: 0.7, filter: 'brightness(1)', duration: 1.4, ease: 'power2.out' });
        gsap.fromTo('.ph__num', { WebkitTextStrokeColor: 'rgba(160,230,255,1)', scale: 1.06 }, { WebkitTextStrokeColor: 'rgba(120,215,255,.32)', scale: 1, duration: 1.6, ease: 'power2.out' });
      }
    }
  }
  function jump(chs, k) {
    if (reducedMotion) return;
    gsap.timeline()
      .to(chs, { yPercent: -18 * k, scaleY: 1 + 0.12 * k, color: '#2bbcf0', duration: 0.22, stagger: 0.035, ease: 'power2.out' })
      .to(chs, { yPercent: 0, scaleY: 1, color: '#f4f8ff', duration: 0.9, stagger: 0.035, ease: 'elastic.out(1, .4)', clearProps: 'color' }, 0.22);
  }
  function setState(playing) {
    btn.setAttribute('aria-pressed', String(playing));
    label.textContent = playing ? 'Pausa' : (audio.currentTime > 0 && !audio.ended ? 'Riprendi la presentazione' : 'Ascolta la presentazione');
  }
  function speaking(t) { return SCRIPT.some((ws) => ws.some(([, s, e]) => t >= s && t <= e)); }
  // la voce passa dal contesto audio del sito (analizzatore per barre e particelle) solo se il contesto è attivo:
  // collegata a un contesto sospeso resterebbe muta
  function wire() {
    if (wired) return true;
    const ctx = audioContext();
    if (!ctx || ctx.state !== 'running') return false;
    const src = ctx.createMediaElementSource(audio);
    an = ctx.createAnalyser(); an.fftSize = 256; an.smoothingTimeConstant = 0.7;
    data = new Uint8Array(an.frequencyBinCount);
    src.connect(an); an.connect(ctx.destination);
    wired = true; return true;
  }
  let plain = false; // in riproduzione senza contesto audio: non va più collegata
  function play() {
    if (!plain) wire();
    if (audio.ended || audio.currentTime === 0) { fired = {}; phrase = -1; audio.currentTime = 0; }
    return audio.play();
  }
  btn.addEventListener('click', async () => {
    const ctx = audioContext();
    if (ctx && ctx.state !== 'running') { try { await ctx.resume(); } catch (e) { /* resta sospeso */ } }
    if (audio.paused) play().catch(() => {}); else audio.pause();
  });
  audio.addEventListener('play', () => { setState(true); duckAmbience(true); btn.classList.remove('is-waiting'); });
  audio.addEventListener('pause', () => { setState(false); duckAmbience(false); });
  audio.addEventListener('ended', () => {
    duckAmbience(false);
    setState(false);
    gsap.to(sub, { autoAlpha: 0, duration: 0.6, delay: 1.2, onComplete: () => { sub.innerHTML = ''; gsap.set(sub, { autoAlpha: 1 }); phrase = -1; } });
  });
  // avvio automatico appena la scheda si è costruita. Se il browser blocca l'audio senza un gesto
  // (es. pagina aperta da un link esterno), parte al primo tocco, clic o tasto.
  async function autoStart() {
    if (!soundOn()) return;
    const ctx = audioContext();
    if (ctx && ctx.state !== 'running') {
      try { await Promise.race([ctx.resume(), new Promise((r) => setTimeout(r, 400))]); } catch (e) { /* bloccato */ }
    }
    if (ctx && ctx.state === 'running') { play().catch(() => {}); return; }
    try { plain = true; await audio.play(); return; } catch (e) { plain = false; }
    btn.classList.add('is-waiting');
    label.textContent = 'Tocca per ascoltare';
    whenUnlocked().then(() => { if (audio.paused && audio.currentTime === 0) play().catch(() => {}); });
  }
  return { audio, autoStart };
}

// ==================================================================
// Ultime partite: grafico (colonne = punti, linea = valutazione) e tabella
// ==================================================================
function buildGames() {
  const chrono = [...GAMES].reverse();
  const maxPt = Math.max(...chrono.map((g) => g[5]));
  $('[data-bars]').innerHTML = chrono.map((g) => `
    <li class="bar${g[3] === 'P' ? ' is-lost' : ''}">
      <span class="bar__pt">${g[5]}</span>
      <span class="bar__col" style="height: calc((100% - 104px) * ${(g[5] / maxPt).toFixed(3)})"></span>
      <span class="bar__opp"><b>${g[2].split(' ').pop()}</b><span>${g[0].split(' ').slice(1).join(' ')}</span></span>
      <span class="sr-only">${g[0]}, ${g[1]} ${g[2]}: ${g[5]} punti, ${g[3] === 'V' ? 'vinta' : 'persa'}</span>
    </li>`).join('');
  const pts = chrono.map((g, i) => [((i + 0.5) / 9) * 900, 300 - (g[8] / 20) * 250]);
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
  $('[data-line]').setAttribute('d', d);
  $('[data-area]').setAttribute('d', `${d} L${pts[8][0]},320 L${pts[0][0]},320 Z`);
  $('[data-games]').innerHTML = GAMES.map((g) => `
    <tr><td>${g[0]}</td><td>${g[1]} ${g[2]}</td><td><span class="res ${g[3] === 'V' ? 'v' : 'p'}">${g[3] === 'V' ? 'Vinta' : 'Persa'}</span></td>
    <td>${g[4]}</td><td>${g[5]}</td><td>${g[6]}</td><td>${g[7]}</td><td>${g[8]}</td></tr>`).join('');
}

// ==================================================================
// Scene allo scroll
// ==================================================================
function scrollScenes() {
  if (reducedMotion) {
    $$('.ring').forEach((r) => { $('.ring__fill', r).style.strokeDashoffset = 327 * (1 - r.dataset.ring / r.dataset.max); });
    return;
  }
  // hero: il giocatore scende e il numero si allontana
  gsap.to('.ph__fig', { yPercent: 12, ease: 'none', scrollTrigger: { trigger: '.ph', start: 'top top', end: 'bottom top', scrub: true } });
  gsap.to('.ph__num', { yPercent: -30, autoAlpha: 0.3, ease: 'none', scrollTrigger: { trigger: '.ph', start: 'top top', end: 'bottom top', scrub: true } });
  gsap.to('.pl-bg img', { scale: 1.2, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: true } });

  $$('.pl-head').forEach((h) => gsap.from(h.children, {
    y: 50, autoAlpha: 0, duration: 1, stagger: 0.1, ease: 'expo.out', scrollTrigger: { trigger: h, start: 'top 82%' },
  }));

  // anelli delle medie
  const fmt = (v, dec) => v.toLocaleString('it-IT', { minimumFractionDigits: dec, maximumFractionDigits: dec });
  $$('.ring').forEach((r, i) => {
    const val = +r.dataset.ring, max = +r.dataset.max, el = $('strong', r);
    const dec = String(val).includes('.') ? 1 : 0, suf = el.dataset.suffix || '';
    const o = { v: 0 };
    el.textContent = fmt(0, dec) + suf;
    const tl = gsap.timeline({ scrollTrigger: { trigger: '.avg__list', start: 'top 80%' }, delay: i * 0.1 });
    tl.from(r, { scale: 0.6, autoAlpha: 0, duration: 0.8, ease: 'back.out(1.6)' })
      .fromTo($('.ring__fill', r), { strokeDashoffset: 327 }, { strokeDashoffset: 327 * (1 - val / max), duration: 1.6, ease: 'power3.out' }, 0.1)
      .to(o, { v: val, duration: 1.6, ease: 'power3.out', onUpdate: () => { el.textContent = fmt(o.v, dec) + suf; } }, 0.1);
  });

  // grafico partite
  const chartTl = gsap.timeline({ scrollTrigger: { trigger: '[data-chart]', start: 'top 75%' } });
  chartTl.from('.bar__col', { scaleY: 0, duration: 0.9, stagger: 0.07, ease: 'power3.out' })
    .from('.bar__pt', { y: 20, autoAlpha: 0, duration: 0.5, stagger: 0.07 }, 0.3)
    .from('.bar__opp', { autoAlpha: 0, duration: 0.5, stagger: 0.05 }, 0.2);
  const line = $('[data-line]');
  const len = line.getTotalLength();
  gsap.set(line, { strokeDasharray: len, strokeDashoffset: len });
  chartTl.to(line, { strokeDashoffset: 0, duration: 1.6, ease: 'power2.inOut' }, 0.4)
    .from('[data-area]', { autoAlpha: 0, duration: 1 }, 1.2);
  gsap.from('.gtab tbody tr', { x: 60, autoAlpha: 0, duration: 0.6, stagger: 0.05, ease: 'power3.out', scrollTrigger: { trigger: '.gtab', start: 'top 85%' } });

  // storia: la frase si accende parola per parola con lo scroll
  const lead = $('[data-words]');
  lead.setAttribute('aria-label', lead.textContent);
  const words = lead.textContent.split(/\s+/).map((w) => { const s = document.createElement('span'); s.className = 'w'; s.textContent = w; return s; });
  lead.textContent = '';
  words.forEach((w, i) => { lead.appendChild(w); if (i < words.length - 1) lead.appendChild(document.createTextNode(' ')); });
  [...lead.children].forEach((w) => w.setAttribute('aria-hidden', 'true'));
  gsap.fromTo(words, { opacity: 0.14 }, { opacity: 1, stagger: 0.1, ease: 'none', scrollTrigger: { trigger: lead, start: 'top 80%', end: 'bottom 45%', scrub: true } });
  gsap.from('.story__steps li', { y: 70, rotationX: -25, autoAlpha: 0, duration: 0.9, stagger: 0.09, ease: 'power3.out', transformPerspective: 900, scrollTrigger: { trigger: '.story__steps', start: 'top 82%' } });
  gsap.fromTo('.story__num', { yPercent: 20 }, { yPercent: -20, ease: 'none', scrollTrigger: { trigger: '.story', start: 'top bottom', end: 'bottom top', scrub: true } });
  gsap.from('.pl-end > *', { y: 40, autoAlpha: 0, duration: 0.9, stagger: 0.1, ease: 'power3.out', scrollTrigger: { trigger: '.pl-end', start: 'top 80%' } });
}

function backLinks() {
  $$('[data-back]').forEach((a) => a.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey) return;
    e.preventDefault();
    if (voice.audio && !voice.audio.paused) voice.audio.pause();
    veilOut(a.href, 'Napoli Basket');
  }));
  veilReset();
}

function magnetic() {
  if (!finePointer || reducedMotion) return;
  $$('.magnetic').forEach((el) => {
    const xTo = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'power3' });
    const yTo = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'power3' });
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      xTo((e.clientX - r.left - r.width / 2) * 0.25);
      yTo((e.clientY - r.top - r.height / 2) * 0.35);
    });
    el.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
  });
}

void lenis;
