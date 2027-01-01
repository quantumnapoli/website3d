import {
  THREE, gsap, createStage, boot, reducedMotion,
  webglAvailable, noWebGLFallback, particles, isMobile, dotTexture,
} from './_shared/engine/core.js';

// ── Dati del regalo: per mettere l'IBAN vero si cambia solo qui ──
const REGALO = {
  intestatario: 'Massimo Morgante',
  iban: 'IT00 X000 0000 0000 0000 0000 000', // segnaposto volutamente non valido
  causale: 'Buon compleanno Massimo! Viaggio Laos e Cambogia',
};
const $ = (id) => document.getElementById(id);

// ── Suoni sintetizzati (nessun file) ──
let audio, muted = false, buzzGain;
function wake() {
  if (!audio) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    audio = new Ctx();
    // ronzio continuo, muto finché non ci sono zanzare
    const osc = audio.createOscillator(), lfo = audio.createOscillator(), depth = audio.createGain();
    buzzGain = audio.createGain();
    buzzGain.gain.value = 0;
    osc.type = 'sawtooth'; osc.frequency.value = 520;
    lfo.frequency.value = 11; depth.gain.value = 45;
    lfo.connect(depth).connect(osc.frequency);
    osc.connect(buzzGain).connect(audio.destination);
    osc.start(); lfo.start();
  }
  audio.resume();
}
function tone(from, to, dur, type = 'square', delay = 0, vol = 0.15) {
  if (!audio || muted) return;
  const t = audio.currentTime + delay;
  const o = audio.createOscillator(), g = audio.createGain();
  o.type = type;
  o.frequency.setValueAtTime(from, t);
  o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(audio.destination);
  o.start(t); o.stop(t + dur);
}
const sfx = {
  click: () => tone(500, 800, 0.08, 'triangle'),
  splat: () => { tone(260, 40, 0.14, 'square', 0, 0.25); tone(1400, 200, 0.06, 'sawtooth'); },
  ouch: () => tone(700, 180, 0.35, 'sawtooth', 0, 0.2),
  gecko: () => { tone(300, 140, 0.2); tone(220, 90, 0.3, 'square', 0.2); },
  party: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, f, 0.22, 'triangle', i * 0.13, 0.22)),
};
const buzz = (n) => { if (buzzGain) buzzGain.gain.setTargetAtTime(muted ? 0 : Math.min(n, 5) * 0.012, audio.currentTime, 0.05); };

$('mute').addEventListener('click', () => {
  muted = !muted;
  $('mute').setAttribute('aria-pressed', String(muted));
  $('mute').textContent = muted ? '🔇 Muto' : '🔊 Suoni';
  if (muted) buzz(0); else { wake(); sfx.click(); }
});

// ── Passi ──
const journey = { p: 0 };
function go(n) {
  [1, 2, 3].forEach((i) => { $('s' + i).hidden = i !== n; });
  document.querySelectorAll('.steps li').forEach((li, i) => {
    if (i === n - 1) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
  });
  if (n !== 2) stop();
  gsap.to(journey, { p: (n - 1) / 2, duration: reducedMotion ? 0 : 1.6, ease: 'power2.inOut' });
  gsap.fromTo('#s' + n, { y: 30, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: reducedMotion ? 0 : 0.5 });
  window.scrollTo(0, 0);
}

// ── 1. Presenza (Netlify Forms) ──
const form = document.querySelector('form');
const people = $('people');
const setPeople = (v) => { people.value = Math.max(1, Math.min(20, v || 1)); };
$('minus').addEventListener('click', () => { wake(); sfx.click(); setPeople(+people.value - 1); });
$('plus').addEventListener('click', () => { wake(); sfx.click(); setPeople(+people.value + 1); });
form.addEventListener('change', () => {
  const no = form.elements.presenza.value === 'No';
  $('people-box').hidden = no;
  people.disabled = no;
});

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  wake();
  $('send').disabled = true;
  $('error').hidden = true;
  const yes = form.elements.presenza.value === 'Sì';
  const body = new URLSearchParams(new FormData(form));
  if (!yes) body.set('persone', '0');
  try {
    const res = await fetch('/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body });
    if (!res.ok) throw new Error(res.status);
    const n = +body.get('persone');
    $('thanks').textContent = yes
      ? `Confermato: ${n} ${n === 1 ? 'persona' : 'persone'}. Vi aspettiamo!`
      : 'Peccato! Ti pensiamo. Almeno salvaci dalle zanzare.';
    sfx.party();
    go(2);
  } catch {
    $('error').hidden = false;
  }
  $('send').disabled = false;
});
$('anyway').addEventListener('click', () => { $('thanks').textContent = 'Attenzione: la presenza non risulta ancora confermata.'; go(2); });

// ── 2. Zanzare ──
const arena = $('arena');
const family = [...document.querySelectorAll('.family li')];
const DURATION = 20;
let bugs = [], playing = false, time = 0, next = 0, gecko = 0, score = 0;

const hud = () => {
  $('time').textContent = `${Math.ceil(Math.max(0, DURATION - time))} s`;
  $('score').textContent = `${score} ${score === 1 ? 'schiacciata' : 'schiacciate'}`;
};

function spawn(isGecko) {
  const w = arena.clientWidth, h = arena.clientHeight;
  const el = document.createElement('button');
  el.type = 'button';
  el.className = 'bug';
  el.textContent = isGecko ? '🦎' : '🦟';
  el.setAttribute('aria-label', isGecko ? 'Geco' : 'Zanzara');
  const left = Math.random() < 0.5;
  const target = Math.floor(Math.random() * 3);
  const bug = isGecko
    ? { el, gecko: true, x: left ? -20 : w + 20, y: h * 0.35, vx: left ? 90 : -90, vy: 0 }
    : { el, target, x: Math.random() * w, y: -20, tx: (target + 0.5) * w / 3, ty: h - 70, speed: 60 + time * 5, ph: Math.random() * 6 };
  el.addEventListener('pointerdown', (e) => { e.preventDefault(); hit(bug); });
  el.addEventListener('click', (e) => { if (e.detail === 0) hit(bug); }); // tastiera
  arena.append(el);
  bugs.push(bug);
}

const remove = (bug) => { bug.el.remove(); bugs = bugs.filter((b) => b !== bug); };

function hit(bug) {
  if (!playing || !bugs.includes(bug)) return;
  const s = document.createElement('span');
  s.className = 'splat';
  s.textContent = bug.gecko ? '😢' : '💥';
  s.style.left = bug.x + 'px'; s.style.top = bug.y + 'px';
  arena.append(s);
  gsap.to(s, { scale: 1.6, autoAlpha: 0, duration: 0.5, onComplete: () => s.remove() });
  if (bug.gecko) { score = Math.max(0, score - 3); sfx.gecko(); } else { score++; sfx.splat(); }
  navigator.vibrate?.(30);
  remove(bug);
  hud();
}

function bite(bug) {
  const li = family[bug.target];
  li.bites = (li.bites || 0) + 1;
  li.querySelector('span').textContent = li.bites > 2 ? '😭' : '😫';
  li.querySelector('i').textContent = `${li.bites} ${li.bites === 1 ? 'puntura' : 'punture'}`;
  gsap.fromTo(li, { x: -8 }, { x: 0, duration: 0.4, ease: 'elastic.out(2, 0.2)' });
  sfx.ouch();
  remove(bug);
}

function start() {
  wake();
  stop();
  family.forEach((li) => { li.bites = 0; li.querySelector('span').textContent = '😴'; li.querySelector('i').textContent = ''; });
  playing = true; time = 0; next = 0; gecko = 5; score = 0;
  $('over').hidden = true;
  $('how').hidden = true;
  hud();
  arena.scrollIntoView({ block: 'nearest' });
}

function stop() {
  playing = false;
  bugs.forEach((b) => b.el.remove());
  bugs = [];
  buzz(0);
  $('over').hidden = false;
}

function finish() {
  stop();
  const total = family.reduce((n, li) => n + li.bites, 0);
  const worst = family.reduce((a, b) => (b.bites > a.bites ? b : a));
  family.forEach((li) => { if (!li.bites) li.querySelector('span').textContent = '🥳'; });
  $('result').textContent = total === 0
    ? `Zero punture! ${score} zanzare spiaccicate: sei la guardia del corpo di famiglia.`
    : total <= 4
      ? `${score} schiacciate, ${total} a segno. ${worst.dataset.name} si gratta ma ti perdona.`
      : `${total} punture. ${worst.dataset.name} vuole parlare con te.`;
  $('play').textContent = 'Rivincita';
  sfx.party();
}

gsap.ticker.add((_, delta) => {
  if (!playing) return;
  const dt = Math.min(delta / 1000, 0.05);
  time += dt; next -= dt; gecko -= dt;
  if (next <= 0) { spawn(false); next = 0.95 - (time / DURATION) * 0.55; }
  if (gecko <= 0) { spawn(true); gecko = 6; }
  [...bugs].forEach((b) => {
    if (b.gecko) {
      b.x += b.vx * dt;
      if (b.x < -40 || b.x > arena.clientWidth + 40) remove(b);
    } else {
      const dx = b.tx - b.x, dy = b.ty - b.y, d = Math.hypot(dx, dy) || 1;
      b.x += (dx / d) * b.speed * dt + Math.sin(time * 6 + b.ph) * 110 * dt;
      b.y += (dy / d) * b.speed * dt;
      if (d < 18) { bite(b); return; }
    }
    b.el.style.transform = `translate(${b.x}px, ${b.y}px)`;
  });
  buzz(bugs.filter((b) => !b.gecko).length);
  hud();
  if (time >= DURATION) finish();
});
document.addEventListener('visibilitychange', () => { if (document.hidden) audio?.suspend(); else audio?.resume(); });
$('play').addEventListener('click', start);
$('to-gift').addEventListener('click', () => { wake(); sfx.party(); go(3); });
$('again').addEventListener('click', () => go(2));

// ── 3. Regalo ──
$('holder').textContent = REGALO.intestatario;
$('iban').textContent = REGALO.iban;
$('reason').textContent = REGALO.causale;
$('warn').hidden = !REGALO.iban.startsWith('IT00');
document.querySelectorAll('.copy').forEach((b) => b.addEventListener('click', async () => {
  const value = b.dataset.copy === 'iban' ? REGALO.iban.replace(/\s/g, '') : REGALO.causale;
  try {
    await navigator.clipboard.writeText(value);
    $('copied').textContent = 'Copiato. Grazie di cuore!';
    wake(); sfx.party();
  } catch {
    getSelection().selectAllChildren($(b.dataset.copy));
    $('copied').textContent = 'Testo selezionato: copialo dal menu.';
  }
}));

// ── Sfondo 3D: Angkor in controluce e lanterne ──
function buildScene() {
  const stage = createStage({ fov: 40, cameraPosition: [0, 0.6, 14], toneMapping: THREE.NoToneMapping });
  const { scene, camera } = stage;
  scene.fog = new THREE.Fog(0x2b1c4d, 14, 34);
  const sun = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTexture(), color: 0xff7a3d, transparent: true, depthWrite: false, fog: false }));
  sun.scale.set(16, 16, 1); sun.position.set(0, -2.2, -8); scene.add(sun);

  const stone = new THREE.MeshBasicMaterial({ color: 0x0c0d26 });
  const temple = new THREE.Group();
  const box = (w, h, x, y) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 1), stone); m.position.set(x, y, 0); temple.add(m); };
  const profile = [[0.62, 0], [0.7, 0.35], [0.55, 0.45], [0.62, 0.8], [0.46, 0.9], [0.5, 1.2], [0.32, 1.35], [0.34, 1.55], [0.14, 1.75], [0, 2.15]]
    .map(([x, y]) => new THREE.Vector2(x, y));
  const tower = new THREE.LatheGeometry(profile, 12);
  [[0, 1.25, 1], [-1.9, 0.85, 0.8], [1.9, 0.85, 0.8], [-3.5, 0.45, 0.62], [3.5, 0.45, 0.62]].forEach(([x, y, s]) => {
    const t = new THREE.Mesh(tower, stone); t.position.set(x, y, 0); t.scale.set(s, s, s); temple.add(t);
    box(1.4 * s, y, x, y / 2);
  });
  box(9.4, 0.5, 0, 0.25); box(11, 0.25, 0, 0);
  temple.scale.setScalar(isMobile ? 0.55 : 1); temple.position.set(0, -4.6, 0); scene.add(temple);

  const lanternGeo = new THREE.CylinderGeometry(0.2, 0.14, 0.38, 10, 1, true);
  const lanternMat = new THREE.MeshBasicMaterial({ color: 0xffb04a, side: THREE.DoubleSide });
  const glowMat = new THREE.SpriteMaterial({ map: dotTexture(), color: 0xff8a2a, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending });
  const lanterns = Array.from({ length: isMobile ? 20 : 44 }, () => {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(lanternGeo, lanternMat));
    const glow = new THREE.Sprite(glowMat); glow.scale.set(1.2, 1.2, 1); g.add(glow);
    g.position.set((Math.random() - 0.5) * (isMobile ? 11 : 24), Math.random() * 18 - 6, -Math.random() * 10 + 3);
    g.scale.setScalar(0.5 + Math.random() * 0.6);
    g.userData = { v: 0.15 + Math.random() * 0.35, ph: Math.random() * 6 };
    scene.add(g);
    return g;
  });
  const stars = particles({ count: isMobile ? 200 : 500, spread: [40, 22, 6], size: 0.07, color: 0xfff3dc });
  stars.position.set(0, 4, -12); scene.add(stars);

  stage.onFrame((t, dt, pointer) => {
    if (!reducedMotion) lanterns.forEach((l) => {
      l.position.y += l.userData.v * dt;
      l.position.x += Math.sin(t * 0.6 + l.userData.ph) * dt * 0.12;
      if (l.position.y > 13) l.position.y = -7;
    });
    camera.position.set(pointer.sx * 0.5, 0.6 + journey.p * 3, 14 - journey.p * 2);
    camera.lookAt(0, journey.p * 2.4, 0);
  });
}
if (webglAvailable()) buildScene(); else noWebGLFallback();
boot([]);
