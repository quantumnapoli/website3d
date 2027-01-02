import { gsap, boot, reducedMotion, webglAvailable } from './_shared/engine/core.js';
import { createScene } from './scena.js';
import { createGame } from './gioco.js';

// ── Dati del regalo ──
const REGALO = {
  intestatario: 'The Best Italy',
  iban: 'IT46 U030 6909 6061 0000 0411 651',
  causale: 'Contributo Viaggio',
};
const $ = (id) => document.getElementById(id);
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { /* navigazione privata */ } } };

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
  perfect: (n) => [784, 988, 1319].forEach((f, i) => tone(f + n * 12, f + n * 12, 0.18, 'triangle', 0.06 + i * 0.07, 0.2)),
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
  $('mute').setAttribute('aria-label', muted ? 'Suoni spenti' : 'Suoni accesi');
  if (!muted) { wake(); sfx.click(); }
});

// ── Parole giganti: una lettera alla volta, sempre larghe quanto lo schermo ──
const words = [...document.querySelectorAll('.word')];
const split = (el, text) => el.replaceChildren(...[...text].map((c) => { const i = document.createElement('i'); i.textContent = c; return i; }));
words.forEach((w) => split(w, w.textContent));
function fit(w) {
  const vw = innerWidth, vh = innerHeight, tall = vw < vh;
  w.style.fontSize = '100px';
  // più lo schermo è stretto, più il carattere si stringe e cresce in altezza
  w.style.fontStretch = `${tall ? (w.children.length > 3 ? 50 : 62) : w.children.length > 3 ? 90 : 130}%`;
  const wide = w.scrollWidth || 1;
  w.style.fontSize = `${Math.min((vw * (tall ? 0.97 : 0.94)) / wide, (vh * (tall ? 0.46 : 0.84)) / 74) * 100}px`;
  // le parole lunghe, in verticale, si allungano
  w.style.scale = tall && w.children.length > 5 ? '1 1.9' : '';
}
const fitAll = () => { words.forEach(fit); view?.setRoom(copies.map((c) => c.offsetTop)); };
addEventListener('resize', fitAll);

// ── Scena ──
const story = $('story'), copies = [...document.querySelectorAll('.copy')];
const LAST = copies.length - 1;
const view = webglAvailable() ? createScene($('gl'), { lines: $('lines') }) : null;
let u = 0, mode = 'story', shownAt = -1;
const target = () => Math.max(0, Math.min(1, scrollY / (story.offsetHeight - innerHeight))) * LAST;
const luminance = (hex) => [1, 3, 5].reduce((n, i, k) => n + (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2 * [0.21, 0.72, 0.07][k], 0);
const root = document.documentElement.style;
const shade = (hex, by) => `#${[1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) + (255 - parseInt(hex.slice(i, i + 2), 16)) * by).toString(16).padStart(2, '0')).join('')}`;

function paint(hex) {
  const dark = luminance(hex) < 0.16;
  root.setProperty('--bg', hex);
  root.setProperty('--fg', dark ? '#fff4dc' : '#0d1f1a');
  root.setProperty('--word', shade(hex, dark ? 0.2 : innerWidth < innerHeight ? 0.78 : 0.4));
}

function tick(time, delta) {
  if ($('arrivo').open) return; // la mappa copre tutto: la scena sotto riposa
  const dt = Math.min(delta / 1000, 0.05);
  u += (target() - u) * (reducedMotion ? 1 : 1 - Math.exp(-dt * 7));
  const playing = mode === 'game';
  game.step(dt);
  if (playing) coach();
  if (view) paint(view.frame(time, dt, u, playing ? game : null));
  words.slice(0, LAST + 1).forEach((w, i) => {
    const d = Math.abs(u - i), side = Math.sign(u - i) || 1, on = !playing && d < 0.62;
    w.style.visibility = on ? 'visible' : 'hidden';
    if (on) [...w.children].forEach((c, n) => { const t = Math.max(0, Math.min(1, (d - 0.2 - n * 0.022) / 0.26)); c.style.transform = `translateY(${-side * t * t * 108}%)`; });
  });
  copies.forEach((c, i) => {
    const d = Math.abs(u - i), o = playing ? 0 : Math.max(0, Math.min(1, (0.4 - d) / 0.16));
    c.style.opacity = o; c.style.visibility = o > 0.02 ? 'visible' : 'hidden';
  });
  const at = playing || Math.abs(u - 2) < 0.5 ? 2 : u > LAST - 0.5 ? 3 : u < 0.5 ? 0 : -1;
  if (at !== shownAt) { shownAt = at; document.querySelectorAll('.bar nav button').forEach((b, i) => (i === at ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'))); }
}

// dito o mouse sul mezzo: si gira; un tocco secco suona il clacson
let from = null, moved = 0;
story.addEventListener('pointerdown', (e) => { if (e.target.closest('button, a')) return; from = e.clientX; moved = 0; });
addEventListener('pointermove', (e) => { if (from === null || !view) return; view.dragging = true; view.rotate((e.clientX - from) * 0.008); moved += Math.abs(e.clientX - from); from = e.clientX; });
const release = (e) => { if (from === null) return; from = null; if (view) view.dragging = false; if (e.type === 'pointerup' && moved < 6) { wake(); sfx.horn(); view?.bounce(); } };
addEventListener('pointerup', release); addEventListener('pointercancel', release);

// ── Navigazione ──
const dialog = $('rsvp');
function go(where) {
  wake(); sfx.click();
  if (dialog.open) dialog.close();
  if (where === 'arrivo') { openMap(); return; }
  if (where === 'gioca') { enter(); return; }
  if (mode === 'game') leave();
  if (where === 'rsvp') { $('done').hidden = true; form.hidden = false; dialog.showModal(); }
  if (where === 'regalo') scrollTo({ top: story.offsetHeight, behavior: reducedMotion ? 'auto' : 'smooth' });
}
document.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => {
  // dalla prima schermata la risposta arriva già scelta
  if (b.dataset.answer) { form.elements.presenza.value = b.dataset.answer; form.dispatchEvent(new Event('change')); }
  go(b.dataset.go);
}));
$('close').addEventListener('click', () => dialog.close());

// ── Conferma ──
const form = document.querySelector('form[name=presenza]'), people = $('people');
const setPeople = (v) => { wake(); sfx.click(); people.value = Math.max(1, Math.min(20, v || 1)); };
$('minus').addEventListener('click', () => setPeople(+people.value - 1));
$('plus').addEventListener('click', () => setPeople(+people.value + 1));
form.addEventListener('change', () => { const no = form.elements.presenza.value === 'No'; $('people-box').hidden = no; people.disabled = no; });
form.addEventListener('submit', async (e) => {
  e.preventDefault(); wake();
  $('send').disabled = true; $('error').hidden = true;
  const yes = form.elements.presenza.value === 'Sì', body = new URLSearchParams(new FormData(form));
  if (!yes) body.set('persone', '0');
  try {
    const n = +body.get('persone');
    const res = await fetch('/api/presenze', { method: 'POST', body: JSON.stringify({ nome: body.get('nome'), viene: yes, persone: n, sito: body.get('sito') }) });
    if (!res.ok) throw new Error(res.status);
    // copia di riserva nei moduli di Netlify
    fetch('/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body }).catch(() => {});
    $('thanks').textContent = yes ? 'Ci vediamo il 6 gennaio!' : 'Peccato, ci mancherai.';
    $('thanks-more').textContent = yes ? `Confermato: ${n} ${n === 1 ? 'persona' : 'persone'}, alle 11.30 da Quostro. Intanto, ci aiuti con i bagagli?` : 'Puoi comunque aiutarci a caricare i bagagli.';
    if (!store.get('tuktuk-nome')) { const primo = body.get('nome').trim().split(/\s+/)[0].slice(0, 18); store.set('tuktuk-nome', primo); $('player').value = primo; }
    $('done-map').hidden = !yes;
    form.hidden = true; $('done').hidden = false; $('thanks').focus(); sfx.party();
  } catch { $('error').hidden = false; }
  $('send').disabled = false;
});

// ── Come arrivare ──
const LUOGO = 'FOQUS, Via Portacarrese a Montecalvario 69, Napoli';
const VIE = {
  toledo: { pin: 'Metro Toledo', title: 'Metro Linea 1, fermata Toledo', m: 360, steps: ['Esci su Via Toledo e scendi verso Piazza del Plebiscito per 70 metri.', 'Gira a destra in Via Portacarrese a Montecalvario.', 'Sali sempre dritto fino al civico 69.'], note: "L'uscita Montecalvario è più vicina, ma nei festivi può essere chiusa: conta su quella di Via Toledo." },
  augusteo: { pin: 'Funicolare Augusteo', title: 'Funicolare Centrale, fermata Augusteo', m: 530, steps: ['Esci su Via Toledo e vai verso Piazza Dante per 250 metri.', 'Gira a sinistra in Via Portacarrese a Montecalvario.', 'Sali sempre dritto fino al civico 69.'], note: 'Controlla gli orari del 6 gennaio sul sito ANM.' },
  montesanto: { pin: 'Montesanto', title: 'Cumana, Linea 2 o Funicolare, fermata Montesanto', m: 1050, steps: ['Da Piazza Montesanto prendi Via Portamedina e Via Pignasecca, fino a Piazza Carità.', 'Segui Via Toledo verso Piazza del Plebiscito per 275 metri.', 'Gira a destra in Via Portacarrese a Montecalvario e sali fino al civico 69.'], note: 'Controlla gli orari del 6 gennaio sui siti di EAV, Trenitalia e ANM.' },
  garage: { pin: 'Super Garage', title: 'In auto, garage in Via Shelley 11', m: 400, to: 'Via Shelley 11, Napoli', steps: ['Lascia la macchina prima dei vicoli, per esempio al Super Garage.', 'Da Via San Giacomo sali su Via Toledo e gira a destra.', "Dopo 55 metri gira a sinistra in Via Portacarrese a Montecalvario e sali fino al civico 69."], note: 'Prima di partire verifica che il garage sia aperto il 6 gennaio e se la ZTL è attiva. In taxi, fatti lasciare su Via Toledo, angolo Via Portacarrese.' },
};
let map = null, via = 'toledo';
function showRoute(name) {
  via = name;
  const r = VIE[name];
  document.querySelectorAll('[data-via]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.via === name)));
  $('pin-start').textContent = r.pin; $('via-title').textContent = r.title; $('via-note').textContent = r.note;
  const total = document.createElement('li'); total.className = 'totale'; total.textContent = `${r.m >= 1000 ? `${(r.m / 1000).toFixed(1).replace('.', ',')} km` : `${r.m} metri`} a piedi, circa ${Math.round(r.m / 62)} minuti`;
  $('via-steps').replaceChildren(...r.steps.map((s) => { const li = document.createElement('li'); li.textContent = s; return li; }), total);
  $('via-link').href = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(r.to || LUOGO)}&travelmode=${r.to ? 'driving' : 'transit'}`;
  map?.show(name);
}
async function openMap() {
  $('arrivo').showModal(); showRoute(via);
  if (!view) { $('arrivo').classList.add('senza'); return; }
  try {
    if (!map) { const { createMap } = await import('./mappa.js'); map = await createMap($('mappa-gl'), [$('pin-here'), $('pin-start'), $('nord')]); map.show(via); $('arrivo').classList.add('pronta'); }
    if ($('arrivo').open) map.play(true);
  } catch (e) { console.warn('Mappa non disponibile', e); $('arrivo').classList.add('senza'); }
}
document.querySelectorAll('[data-via]').forEach((b) => b.addEventListener('click', () => { wake(); sfx.click(); showRoute(b.dataset.via); }));
$('arrivo').addEventListener('close', () => map?.play(false));
$('arrivo-close').addEventListener('click', () => $('arrivo').close());

// ── Elenco delle risposte: ?partecipanti=1 ──
async function loadGuests() {
  const password = $('lista-password').value.trim() || store.get('lista-password') || '';
  const lock = (on) => { $('lista-login').hidden = !on; $('lista-body').hidden = on; $('lista-refresh').hidden = on; };
  if (!password) { lock(true); $('lista-password').focus(); return; }
  $('lista-refresh').disabled = true; $('lista-msg').textContent = 'Carico le risposte…';
  try {
    const res = await fetch('/api/presenze', { headers: { Authorization: `Bearer ${encodeURIComponent(password)}` } });
    if (res.status === 401) { store.set('lista-password', ''); $('lista-password').value = ''; lock(true); $('lista-msg').textContent = 'Password errata. Riprova.'; $('lista-password').focus(); return; }
    if (!res.ok) throw new Error(res.status);
    const rows = await res.json(), yes = rows.filter((r) => r.viene), no = rows.filter((r) => !r.viene);
    const total = yes.reduce((n, r) => n + r.persone, 0), day = new Intl.DateTimeFormat('it', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
    const fill = (id, list) => $(id).replaceChildren(...(list.length ? list : [null]).map((r) => {
      const li = document.createElement('li');
      if (!r) { li.textContent = 'Nessuno, per ora.'; return li; }
      const who = document.createElement('span'), when = document.createElement('small');
      who.textContent = r.nome; when.textContent = day.format(r.quando); who.append(when); li.append(who);
      if (r.viene) { const n = document.createElement('b'); n.textContent = r.persone; n.setAttribute('aria-label', `${r.persone} ${r.persone === 1 ? 'persona' : 'persone'}`); li.append(n); }
      return li;
    }));
    fill('lista-si', yes); fill('lista-no', no);
    $('tot-si').textContent = yes.length; $('tot-no').textContent = no.length;
    $('lista-msg').textContent = `${total} ${total === 1 ? 'persona' : 'persone'} in tutto, da ${yes.length} ${yes.length === 1 ? 'conferma' : 'conferme'}.`;
    store.set('lista-password', password); lock(false);
  } catch { $('lista-msg').textContent = 'Elenco non disponibile al momento. Riprova.'; } finally { $('lista-refresh').disabled = false; }
}
const query = new URLSearchParams(location.search);
if (['partecipanti', 'partecipante'].some((k) => query.get(k) === '1')) { $('lista').showModal(); loadGuests(); }
if (query.get('mappa') === '1') openMap();
$('lista-refresh').addEventListener('click', loadGuests);
$('lista-login').addEventListener('submit', (e) => { e.preventDefault(); loadGuests(); });
$('lista-close').addEventListener('click', () => $('lista').close());

// ── Gioco a schermo intero ──
const TARGET = 12, count = $('count');
let best = +store.get('tuktuk-record') || 0, lastScore = 0, sheetTimer = 0, gameId = '';
function score(n) {
  split(count, String(n)); fit(count); count.style.visibility = 'visible';
  if (!reducedMotion) gsap.fromTo(count.children, { yPercent: 70, scaleY: 0.6 }, { yPercent: 0, scaleY: 1, duration: 0.9, ease: 'elastic.out(1, 0.45)', stagger: 0.05 });
}
function flash(text, hold = 0.7) {
  $('flash').textContent = text;
  gsap.fromTo('#flash', { opacity: 1, scale: reducedMotion ? 1 : 0.5 }, { scale: 1, duration: 0.6, ease: 'elastic.out(1, 0.5)', overwrite: true });
  gsap.to('#flash', { opacity: 0, delay: hold, duration: 0.25 });
}
// istruzioni: guidano i primi tre bagagli, poi lasciano giocare
const COACH = ['Impila i bagagli: tocca quando sono sopra la sagoma.', 'Così! Il prossimo va sopra, sulla sagoma.', 'Ultimo aiuto: centra la sagoma.', 'Adesso senza aiuto, più in alto che puoi!'];
let coachText = '';
function coach() {
  const n = game.stack.length, g = game.guide, text = g?.ready ? 'Tocca ora!' : COACH[Math.min(n, 3)];
  if (text !== coachText) { coachText = text; $('coach').textContent = text; $('coach').classList.toggle('ora', !!g?.ready); }
  $('tap').classList.toggle('quiet', !game.playing || n > game.HELP);
}
const game = createGame({
  cargo: view ? view.CARGO : [['', 1, 1]], rack: view ? view.RACK : { x: 0, y: 0, w: 1 }, sfx,
  on: {
    item(name) { $('item').textContent = name; },
    land(n, perfect) {
      score(n); view.bounce(0.9);
      $('live').textContent = `${n} caricati`;
      if (n === TARGET) { sfx.horn(); sfx.party(); flash('Si parte!'); } else if (perfect) flash('Perfetto');
    },
    over(n, culprit) {
      view.shake(0.22); view.bounce(1.6);
      $('item').textContent = ''; lastScore = n;
      const record = n > best;
      if (record) { best = n; store.set('tuktuk-record', n); }
      $('verdict').textContent = `${n} ${n === 1 ? 'bagaglio' : 'bagagli'}${record ? ', è il tuo record' : ''}`;
      $('blame').textContent = `Ha tradito: ${culprit}.${record ? '' : ` Il tuo record è ${best}.`}`;
      gameId = `${Date.now()}-${[...crypto.getRandomValues(new Uint8Array(4))].map((b) => b.toString(16).padStart(2, '0')).join('')}`;
      $('sign').hidden = true; $('rename').hidden = true; $('board-msg').textContent = '';
      const nome = store.get('tuktuk-nome') || $('player').value.trim();
      $('player').value = nome;
      // nome già noto: il punteggio parte da solo, mentre la torre sta ancora crollando
      if (n > 0 && nome) saveScore(); else { $('sign').hidden = n < 1; loadBoard(); }
      sheetTimer = setTimeout(() => {
        $('result').hidden = false; showMine();
        if (!reducedMotion) gsap.fromTo('#result', { yPercent: 100, xPercent: -50, x: 0 }, { yPercent: 0, duration: 0.9, ease: 'back.out(1.3)' });
      }, 1700);
    },
  },
});
function start() { clearTimeout(sheetTimer); $('result').hidden = true; game.start(); count.style.visibility = 'hidden'; flash('Impila!', 1.8); $('live').textContent = COACH[0]; sfx.horn(); $('tap').focus({ preventScroll: true }); }
function enter() {
  if (!view) return;
  mode = 'game'; document.body.classList.add('locked'); $('game').hidden = false; $('mute').style.visibility = 'hidden';
  view.warm(); view.enter(true); start();
}
function leave() {
  clearTimeout(sheetTimer); mode = 'story'; game.clear(); view.enter(false);
  $('game').hidden = true; $('result').hidden = true; count.style.visibility = 'hidden'; $('mute').style.visibility = '';
  document.body.classList.remove('locked');
}
$('tap').addEventListener('pointerdown', (e) => { e.preventDefault(); wake(); game.drop(); });
$('tap').addEventListener('keydown', (e) => { if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat) { e.preventDefault(); wake(); game.drop(); } });
$('again').addEventListener('click', () => { wake(); start(); });
$('quit').addEventListener('click', () => { sfx.click(); leave(); });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && mode === 'game') leave(); });

// ── Classifica condivisa ──
// la lista scorre da sola fino alla riga di chi gioca
const showMine = () => { const b = $('board'), li = b.querySelector('.io'); b.scrollTop = li ? li.offsetTop - b.offsetTop - b.clientHeight / 2 + li.offsetHeight / 2 : 0; };
async function board(entry) {
  const id = gameId;
  const res = await fetch('/api/classifica', entry && { method: 'POST', body: JSON.stringify(entry) });
  if (!res.ok) throw new Error(res.status);
  const rows = await res.json();
  if (id !== gameId) return null; // nel frattempo è finita un'altra partita
  const me = $('player').value.trim().toLowerCase();
  $('board').replaceChildren(...rows.map(({ nome, punti }) => {
    const li = document.createElement('li'), n = document.createElement('span'), p = document.createElement('b');
    n.textContent = nome; p.textContent = punti; li.append(n, p); li.classList.toggle('io', !!me && nome.toLowerCase() === me);
    return li;
  }));
  showMine();
  $('board-msg').textContent = rows.length ? '' : 'Ancora nessun nome: il primo posto è tuo.';
  return rows;
}
const loadBoard = () => board().catch(() => { $('board-msg').textContent = 'Classifica non disponibile al momento.'; });
async function saveScore() {
  const nome = $('player').value.trim(), id = gameId;
  $('save').disabled = true; $('board-msg').textContent = 'Salvo il punteggio…';
  try {
    const rows = await board({ nome, punti: lastScore, id });
    if (!rows) return;
    store.set('tuktuk-nome', nome); $('sign').hidden = true; $('rename').hidden = false;
    const mine = rows.find((r) => r.nome.toLowerCase() === nome.toLowerCase());
    $('board-msg').textContent = !mine ? `Salvato, ${nome}. Per entrare nei primi venti ne servono ${rows.at(-1).punti + 1}.` : mine.punti > lastScore ? `${nome}, in classifica resta il tuo ${mine.punti}.` : `${nome}, sei in classifica!`;
  } catch { if (id === gameId) { $('sign').hidden = false; $('board-msg').textContent = 'Punteggio non salvato. Riprova.'; } } finally { $('save').disabled = false; }
}
$('sign').addEventListener('submit', (e) => { e.preventDefault(); if ($('player').value.trim()) { wake(); sfx.click(); saveScore(); } });
$('rename').addEventListener('click', () => { $('rename').hidden = true; $('sign').hidden = false; $('player').focus(); $('player').select(); });

// ── Bonifico ──
$('holder').textContent = REGALO.intestatario; $('iban').textContent = REGALO.iban; $('reason').textContent = REGALO.causale;
document.querySelectorAll('[data-copy]').forEach((b) => b.addEventListener('click', async () => {
  const iban = b.dataset.copy === 'iban';
  try { await navigator.clipboard.writeText(iban ? REGALO.iban.replace(/\s/g, '') : REGALO.causale); $('copied').textContent = `${iban ? 'IBAN copiato' : 'Causale copiata'}. Grazie di cuore!`; b.textContent = 'Copiato'; setTimeout(() => { b.textContent = 'Copia'; }, 2000); wake(); sfx.party(); view?.bounce(); } catch { getSelection().selectAllChildren($(b.dataset.copy)); $('copied').textContent = 'Testo selezionato: copialo dal menu.'; }
}));

document.addEventListener('visibilitychange', () => { if (document.hidden) audio?.suspend(); else audio?.resume(); });
history.scrollRestoration = 'manual';
boot([document.fonts?.load("900 100px 'Anybody'")], { onReady: () => { fitAll(); gsap.ticker.add(tick); } });
