import {
  THREE, gsap, createStage, boot, reducedMotion,
  webglAvailable, noWebGLFallback, isMobile,
} from './_shared/engine/core.js';
import { createShowroom } from './tuktuk3d.js';

// ── Dati del regalo: per mettere l'IBAN vero si cambia solo qui ──
const REGALO = {
  intestatario: 'Massimo Morgante',
  iban: 'IT27 Y030 5801 6041 0057 1615 701',
  causale: 'Buon compleanno Massimo! Viaggio Vietnam, Laos e Cambogia',
};
const $ = (id) => document.getElementById(id);

// ── Suoni sintetizzati (nessun file) ──
let audio, muted = false;
function wake() {
  if (!audio) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    audio = new Ctx();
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
  drop: () => tone(900, 300, 0.25, 'sine'),
  thud: (n) => { tone(150 + n * 14, 50, 0.16, 'square', 0, 0.25); tone(600 + n * 40, 900 + n * 40, 0.09, 'triangle', 0.08); },
  quack: () => { tone(520, 340, 0.12, 'sawtooth'); tone(500, 300, 0.16, 'sawtooth', 0.15); },
  creak: () => tone(110, 190, 0.35, 'sawtooth', 0.1, 0.08),
  crash: () => {
    for (let i = 0; i < 10; i++) tone(120 + Math.random() * 500, 40, 0.2, i % 2 ? 'square' : 'sawtooth', i * 0.07, 0.18);
    tone(380, 130, 0.9, 'triangle', 0.6, 0.22);
  },
  horn: () => { tone(440, 440, 0.16, 'square'); tone(440, 440, 0.3, 'square', 0.22); },
  party: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, f, 0.22, 'triangle', i * 0.13, 0.22)),
};

$('mute').addEventListener('click', () => {
  muted = !muted;
  $('mute').setAttribute('aria-pressed', String(muted));
  $('mute').textContent = muted ? '🔇 Muto' : '🔊 Suoni';
  if (!muted) { wake(); sfx.click(); }
});

// ── Passi ──
const journey = { p: 0 };
function go(n) {
  [1, 2, 3].forEach((i) => { $('s' + i).hidden = i !== n; });
  document.querySelectorAll('.menu button').forEach((btn, i) => {
    if (i === n - 1) btn.setAttribute('aria-current', 'page'); else btn.removeAttribute('aria-current');
  });
  if (n !== 2) stop();
  gsap.to(journey, { p: (n - 1) / 2, duration: reducedMotion ? 0 : 1.6, ease: 'power2.inOut' });
  gsap.fromTo('#s' + n, { y: 30, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: reducedMotion ? 0 : 0.5 });
  window.scrollTo(0, 0);
}

document.querySelectorAll('.menu button').forEach((btn, i) => btn.addEventListener('click', () => { wake(); sfx.click(); go(i + 1); if (i === 1) loadBoard(); }));

const dialog = $('rsvp');
document.querySelectorAll('[data-open]').forEach((b) => b.addEventListener('click', () => { wake(); sfx.click(); dialog.showModal(); }));
$('close').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });

// ── 1. Presenza (Netlify Forms) ──
const form = document.querySelector('form[name=presenza]');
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
      ? `Confermato: ${n} ${n === 1 ? 'persona' : 'persone'}. Ci vediamo il 6 gennaio alle 11.30 da Quostro!`
      : 'Peccato! Ti pensiamo. Almeno aiutaci a caricare il tuk-tuk.';
    sfx.party();
    dialog.close();
    go(2);
  } catch {
    $('error').hidden = false;
  }
  $('send').disabled = false;
});
$('anyway').addEventListener('click', () => { $('thanks').textContent = 'Attenzione: la presenza non risulta ancora confermata.'; dialog.close(); go(2); });

// ── 2. Carica il tuk-tuk ──
const cv = $('tuk');
const ctx = cv.getContext('2d');
const W = 360, H = 460, ROOF = { x: W / 2, w: 140 }, ROOF_Y = 372, TARGET = 12;
// [icona, nome, larghezza, altezza, colore]
const CARGO = [
  ['🧳', 'Valigia di Massimo', 124, 40, '#d8221c'],
  ['🎒', 'Zaino di Alessia', 106, 40, '#1f7a6d'],
  ['🎒', 'Zaino di Andrea', 100, 40, '#2d5bbd'],
  ['🦆', 'La papera', 70, 40, '#ffd23f'],
  ['🥥', 'Cocco', 66, 40, '#8a5a3c'],
  ['🛏️', "L'amaca", 132, 30, '#ff9d2e'],
  ['🌀', 'Ventilatore', 82, 48, '#7b6fb0'],
  ['🍜', 'Scorte di noodles', 96, 36, '#c2410c'],
  ['😎', 'Massimo', 104, 48, '#ffe6a3'],
  ['🙂', 'Alessia', 100, 46, '#ffc2d1'],
  ['🙂', 'Andrea', 98, 46, '#b8e0ff'],
  ['🗿', 'Souvenir pesante', 72, 52, '#9a968c'],
];
const ratio = Math.min(window.devicePixelRatio || 1, 2);
cv.width = W * ratio; cv.height = H * ratio; ctx.scale(ratio, ratio);

let g = { playing: false, stack: [], item: null, falling: [], time: 0, cam: 0, deck: [] };
let best = 0;
try { best = +localStorage.getItem('tuktuk-record') || 0; } catch { /* navigazione privata */ }

const hud = () => {
  $('score').textContent = `${g.stack.length} ${g.stack.length === 1 ? 'caricato' : 'caricati'}`;
  $('best').textContent = `record ${best}`;
};

// la torre dondola: più è alta e storta, più si muove
const lean = () => g.stack.reduce((n, b) => n + Math.abs(b.x - ROOF.x), 0) / Math.max(1, g.stack.length);
const sway = (level) => Math.sin(g.time * 2) * (level + 1) * Math.min(2.4, level * 0.07 + lean() * 0.03);
const topY = () => ROOF_Y - g.stack.reduce((n, b) => n + b.h, 0);

function nextItem() {
  if (!g.deck.length) g.deck = CARGO.map((c) => [Math.random(), c]).sort((a, b) => a[0] - b[0]).map((c) => c[1]);
  const [icon, name, w, h, color] = g.deck.pop();
  g.item = { icon, name, w, h, color, x: W / 2, y: 0, dropping: false, vy: 0, phase: Math.random() < 0.5 ? 0 : Math.PI };
}

function start() {
  wake();
  $('sign').hidden = true;
  g = { playing: true, stack: [], item: null, falling: [], time: 0, cam: 0, deck: [] };
  nextItem();
  $('over').hidden = true;
  $('how').hidden = true;
  $('drop').disabled = false;
  sfx.horn();
  hud();
  $('arena').scrollIntoView({ block: 'nearest' });
}

function stop() {
  g.playing = false;
  g.item = null;
  $('over').hidden = false;
  $('drop').disabled = true;
}

function drop() {
  if (!g.playing || !g.item || g.item.dropping) return;
  g.item.dropping = true;
  sfx.drop();
}

// primo piano che non regge il peso di tutto quello che ha sopra
function weakLevel() {
  for (let i = 0; i < g.stack.length; i++) {
    const above = g.stack.slice(i);
    const mass = above.reduce((n, b) => n + b.w * b.h, 0);
    const centre = above.reduce((n, b) => n + b.x * b.w * b.h, 0) / mass;
    const base = i ? g.stack[i - 1] : ROOF;
    if (Math.abs(centre - base.x) > base.w / 2) return { level: i, side: Math.sign(centre - base.x) };
  }
  return null;
}

function land() {
  const it = g.item;
  const level = g.stack.length;
  it.x -= sway(level);
  g.stack.push(it);
  g.item = null;
  hud();
  const weak = weakLevel();
  if (weak) { collapse(weak); return; }
  if (it.icon === '🦆') sfx.quack(); else sfx.thud(level);
  if (lean() > 18) sfx.creak();
  navigator.vibrate?.(25);
  if (g.stack.length === TARGET) { sfx.horn(); sfx.party(); }
  nextItem();
}

// ── Classifica condivisa ──
function showBoard(rows) {
  $('board').replaceChildren(...rows.map(({ nome, punti }) => {
    const li = document.createElement('li');
    const n = document.createElement('span'), p = document.createElement('b');
    n.textContent = nome; p.textContent = punti;
    li.append(n, p);
    return li;
  }));
  $('board-msg').textContent = rows.length ? '' : 'Ancora nessun nome: il primo posto è tuo.';
}
async function board(entry) {
  const res = await fetch('/api/classifica', entry && { method: 'POST', body: JSON.stringify(entry) });
  if (!res.ok) throw new Error(res.status);
  showBoard(await res.json());
}
const loadBoard = () => board().catch(() => { $('board-msg').textContent = 'Classifica non disponibile al momento.'; });
let lastScore = 0;
$('sign').addEventListener('submit', async (e) => {
  e.preventDefault();
  const nome = $('player').value.trim();
  if (!nome) return;
  $('save').disabled = true;
  try {
    await board({ nome, punti: lastScore });
    try { localStorage.setItem('tuktuk-nome', nome); } catch { /* ignora */ }
    $('sign').hidden = true;
    $('result').textContent = `${nome}, ${lastScore} in classifica. Guarda qui sotto.`;
    sfx.party();
  } catch {
    $('result').textContent = 'Punteggio non salvato. Riprova.';
  }
  $('save').disabled = false;
});

function collapse({ level, side }) {
  const score = g.stack.length - 1;
  let y = ROOF_Y - g.stack.slice(0, level).reduce((n, b) => n + b.h, 0);
  g.falling = g.stack.splice(level).map((b, i) => {
    y -= b.h;
    return { ...b, x: b.x + sway(level + i), y, vx: side * (60 + Math.random() * 120 + i * 14), vy: -80 - Math.random() * 160, a: 0, va: side * (1 + Math.random() * 4) };
  });
  g.playing = false;
  sfx.crash();
  navigator.vibrate?.([80, 40, 160]);
  const record = score > best;
  if (record) { best = score; try { localStorage.setItem('tuktuk-record', best); } catch { /* ignora */ } }
  const last = g.falling.at(-1).name;
  const verdict = score >= TARGET ? 'Il tuk-tuk era pronto a partire. Era.' : score >= 7 ? 'Mezzo trasloco riuscito.' : "Così in Cambogia ci arriva solo l'autista.";
  $('result').textContent = `Patatrac! Colpa di: ${last}. ${score} caricati${record ? ', nuovo record!' : '.'} ${verdict}`;
  $('play').textContent = 'Ricarica';
  lastScore = score;
  $('sign').hidden = score < 1;
  if (!$('player').value) {
    let saved = '';
    try { saved = localStorage.getItem('tuktuk-nome') || ''; } catch { /* ignora */ }
    $('player').value = saved || form.elements.nome.value.trim().split(' ')[0].slice(0, 18);
  }
  $('drop').disabled = true;
  hud();
  // lascia vedere il crollo prima di coprire la scena
  setTimeout(() => { if (!g.playing) $('over').hidden = false; }, 1400);
}

function block(b, x, y, angle = 0) {
  ctx.save();
  ctx.translate(x, y + b.h / 2);
  ctx.rotate(angle);
  ctx.fillStyle = b.color;
  ctx.strokeStyle = '#1c1a18';
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.roundRect(-b.w / 2, -b.h / 2, b.w, b.h, 10); ctx.fill();
  const shine = ctx.createLinearGradient(0, -b.h / 2, 0, b.h / 2);
  shine.addColorStop(0, 'rgba(255,255,255,.45)'); shine.addColorStop(0.35, 'rgba(255,255,255,0)'); shine.addColorStop(1, 'rgba(0,0,0,.28)');
  ctx.fillStyle = shine; ctx.fill(); ctx.stroke();
  // cinghie
  ctx.fillStyle = 'rgba(28,26,24,.35)';
  ctx.fillRect(-b.w / 2 + 11, -b.h / 2, 6, b.h); ctx.fillRect(b.w / 2 - 17, -b.h / 2, 6, b.h);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const person = ['Massimo', 'Alessia', 'Andrea'].includes(b.name);
  ctx.font = person ? "700 17px 'Oswald', sans-serif" : `${Math.min(28, b.h - 8)}px sans-serif`;
  ctx.fillStyle = '#1c1a18';
  ctx.fillText(person ? `${b.icon} ${b.name}` : b.icon, 0, 1);
  ctx.restore();
}

function backdrop() {
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#241a4d'); sky.addColorStop(0.45, '#b9456b'); sky.addColorStop(0.75, '#ff9d3d'); sky.addColorStop(1, '#ffd27a');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  const shift = g.cam * 0.25;
  ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); ctx.arc(W / 2, 330 + shift, 62, 0, Math.PI * 2); ctx.fill();
  // le torri di Angkor in controluce
  ctx.fillStyle = '#2a1538';
  [[180, 150, 30], [118, 112, 24], [242, 112, 24], [62, 78, 19], [298, 78, 19]].forEach(([x, h, w]) => {
    const base = 428 + shift;
    ctx.beginPath(); ctx.moveTo(x - w, base);
    ctx.bezierCurveTo(x - w, base - h * 0.5, x - w * 0.5, base - h * 0.75, x, base - h);
    ctx.bezierCurveTo(x + w * 0.5, base - h * 0.75, x + w, base - h * 0.5, x + w, base);
    ctx.fill();
  });
  ctx.fillRect(0, 418 + shift, W, H);
}

function tuktuk() {
  ctx.strokeStyle = '#1c1a18'; ctx.lineWidth = 3;
  const box = (x, y, w, h, r, color) => { ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); ctx.stroke(); };
  box(110, 381, 8, 36, 2, '#1c1a18'); box(236, 381, 8, 36, 2, '#1c1a18');
  box(ROOF.x - ROOF.w / 2, ROOF_Y, ROOF.w, 12, 6, '#d8221c');
  box(88, 410, 176, 30, 10, '#1f7a6d');
  box(264, 400, 34, 40, 14, '#d8221c');
  ctx.font = '26px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#1c1a18'; ctx.fillText('🧑‍✈️', 228, 398);
  [120, 278].forEach((x) => {
    ctx.fillStyle = '#1c1a18'; ctx.beginPath(); ctx.arc(x, 442, 16, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffe6a3'; ctx.beginPath(); ctx.arc(x, 442, 6, 0, Math.PI * 2); ctx.fill();
  });
}

function frame(dt) {
  g.time += dt;
  const it = g.item;
  if (g.playing && it) {
    if (!it.dropping) {
      it.x = W / 2 + Math.sin(g.time * (1.7 + g.stack.length * 0.09) + it.phase) * (W / 2 - it.w / 2 - 8);
      it.y = topY() - 120 - it.h;
    } else {
      it.vy += 1600 * dt;
      it.y += it.vy * dt;
      if (it.y >= topY() - it.h) { it.y = topY() - it.h; land(); }
    }
  }
  g.cam += (Math.max(0, 250 - topY()) - g.cam) * Math.min(1, dt * 5);
  g.falling.forEach((b) => { b.vy += 900 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.va * dt; });

  backdrop();
  ctx.save();
  ctx.translate(0, g.cam);
  ctx.fillStyle = '#5a3a34'; ctx.fillRect(0, 452, W, 200);
  tuktuk();
  let y = ROOF_Y;
  g.stack.forEach((b, i) => { y -= b.h; block(b, b.x + sway(i), y); });
  g.falling.forEach((b) => block(b, b.x, b.y, b.a));
  ctx.restore();
  if (g.item) {
    const iy = g.item.y + g.cam;
    if (!g.item.dropping) {
      ctx.strokeStyle = '#fff6e6'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(g.item.x, 0); ctx.lineTo(g.item.x, iy); ctx.stroke();
    }
    block(g.item, g.item.x, iy);
    ctx.fillStyle = '#fff6e6'; ctx.textAlign = 'center'; ctx.font = "700 24px 'Caveat', cursive";
    ctx.fillText(g.item.name, W / 2, 20);
  }
}

gsap.ticker.add((_, delta) => { if (!$('s2').hidden) frame(Math.min(delta / 1000, 0.05)); });
cv.addEventListener('pointerdown', (e) => { e.preventDefault(); drop(); });
$('drop').addEventListener('click', drop);
addEventListener('keydown', (e) => { if (e.code === 'Space' && g.playing) { e.preventDefault(); drop(); } });
$('drop').disabled = true;
hud();
loadBoard();
document.addEventListener('visibilitychange', () => { if (document.hidden) audio?.suspend(); else audio?.resume(); });
$('play').addEventListener('click', start);
$('to-gift').addEventListener('click', () => { wake(); sfx.party(); go(3); });
$('again').addEventListener('click', () => go(2));

// ── 3. Regalo: il tuk-tuk in 3D ──
const CAPTIONS = [[0, 'Il nostro mezzo · scorri per girarlo ↓'], [0.22, 'Un faro per le notti a Luang Prabang'], [0.48, 'Si gira!'], [0.62, 'Cosa ci portiamo'], [0.93, 'Manca solo un pezzo di strada']];
let showroom = null;
if (webglAvailable()) {
  showroom = createShowroom({ canvas: $('show3d'), track: $('track'), stage: $('stage'), onBounce: () => { wake(); sfx.horn(); } });
  gsap.ticker.add((time) => {
    if ($('s3').hidden || $('track').getBoundingClientRect().bottom < 0) return;
    const p = showroom.frame(time);
    const text = CAPTIONS.findLast(([from]) => p >= from)[1];
    if ($('caption').textContent !== text) $('caption').textContent = text;
  });
} else $('track').hidden = true;
document.querySelectorAll('.swatches button').forEach((b) => b.addEventListener('click', () => {
  document.querySelectorAll('.swatches button').forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
  showroom?.setColor(b.dataset.color);
}));
$('to-bank').addEventListener('click', () => $('bank-card').scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' }));

// ── Bonifico ──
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

// ── Sfondo 3D: ritagli di carta che cadono al sole ──
function buildScene() {
  const stage = createStage({ fov: 40, cameraPosition: [0, 0, 14], toneMapping: THREE.NoToneMapping });
  const { scene, camera } = stage;
  const geo = new THREE.PlaneGeometry(0.34, 0.5);
  const mats = [0xd8221c, 0xffe6a3, 0xece6da, 0x1c1a18].map((color) => new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }));
  const scraps = Array.from({ length: isMobile ? 14 : 40 }, (_, i) => {
    const m = new THREE.Mesh(geo, mats[i % mats.length]);
    m.position.set((Math.random() - 0.5) * (isMobile ? 9 : 24), Math.random() * 16 - 8, -Math.random() * 8 + 1);
    m.scale.setScalar(0.4 + Math.random() * 0.8);
    m.userData = { v: 0.4 + Math.random() * 0.9, r: Math.random() * 3 };
    m.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
    scene.add(m);
    return m;
  });
  stage.onFrame((t, dt, pointer) => {
    if (!reducedMotion) scraps.forEach((s) => {
      s.position.y -= s.userData.v * dt;
      s.rotation.x += s.userData.r * dt; s.rotation.y += dt;
      if (s.position.y < -9) s.position.y = 9;
    });
    camera.position.set(pointer.sx * 0.5, journey.p * 1.5, 14 - journey.p * 2);
    camera.lookAt(0, journey.p * 1.5, 0);
  });
}
if (webglAvailable()) buildScene(); else noWebGLFallback();
boot([]);
