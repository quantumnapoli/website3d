// MAYPAD32 — lo strato "videogioco": boot giocabile, HUD (punteggio, chip, livello), effetti sonori 8 bit
// sintetizzati (Web Audio, nessun file), chip da raccogliere, messaggi a comparsa, codice Konami, menu del titolo.
import { gsap, reducedMotion } from './_shared/engine/core.js';

// ---------------- sprite in pixel art (mappe di caratteri → SVG) ----------------
const PAL = { g: '#c6c7cb', s: '#1747c4', w: '#e4e4e4', k: '#17181b', m: '#ff3df2', d: '#6b6d73', y: '#f5b700', l: '#fff3b0', o: '#b97a00', r: '#e8321e', R: '#ffffff', b: '#0b0b10' };
const PAD = [
  '..gggggggggggggg..',
  '.ggggssssssssgggg.',
  '.ggkgswssssssggmg.',
  '.gkkkssssssssgggg.',
  '.ggkgssssssssgmgg.',
  '.ggggssssssssgggg.',
  '.ggggssssssssgggg.',
  '.gdgdggggggggdgdg.',
  '.gggggggggggggggg.',
  '..gggg......gggg..',
];
const FEET = [['...kk........kk...', '..................'], ['..................', '....kk......kk....']];
const COIN = ['..yyyy..', '.yyllyy.', 'yyllyyoy', 'yylyyyoy', 'yylyyyoy', 'yyyyyooy', '.yyyooy.', '..yyyy..'];
const BUG = ['.r....r.', '..rrrr..', '.rRrrRr.', 'rrrrrrrr', '.rrrrrr.', 'r.r..r.r'];

function svgFrom(rows) {
  const w = rows[0].length, h = rows.length;
  let r = '';
  rows.forEach((row, y) => { for (let x = 0; x < w; x++) { const c = row[x]; if (PAL[c]) r += `<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${PAL[c]}"/>`; } });
  return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" shape-rendering="crispEdges">${r}</svg>`)}")`;
}
/** Disegna una mappa di caratteri su un contesto 2D (per il boot). */
function blit(ctx, rows, x, y, s = 1) {
  rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) { const c = PAL[row[i]]; if (c) { ctx.fillStyle = c; ctx.fillRect(Math.round(x + i * s), Math.round(y + j * s), Math.ceil(s), Math.ceil(s)); } } });
}
export const SPRITES = {
  pad: [svgFrom([...PAD, ...FEET[0]]), svgFrom([...PAD, ...FEET[1]])],
  coin: svgFrom(COIN),
};

// ---------------- audio 8 bit ----------------
const SND_KEY = 'may32-snd';
const readPref = () => { try { return localStorage.getItem(SND_KEY); } catch { return null; } };
const writePref = (v) => { try { localStorage.setItem(SND_KEY, v); } catch { /* niente storage */ } };

function makeAudio() {
  const AC = window.AudioContext || window.webkitAudioContext;
  let ctx = null, out = null;
  let on = readPref() !== 'off';
  const buttons = Array.from(document.querySelectorAll('.hud-snd'));
  const paint = () => buttons.forEach((b) => {
    const live = on && !!ctx;
    b.setAttribute('aria-pressed', String(live));
    const t = b.querySelector('.hud-snd-t');
    if (t) t.textContent = live ? 'On' : 'Off';
  });
  const ensure = () => {
    if (!AC || ctx) return;
    try {
      ctx = new AC();
      out = ctx.createGain();
      out.gain.value = 0.5;
      out.connect(ctx.destination);
    } catch { ctx = null; }
    paint();
  };
  // una nota quadra con inviluppo corto (e slide di frequenza opzionale)
  const tone = (f, dur, { type = 'square', vol = 0.07, to = 0, at = 0 } = {}) => {
    if (!ctx || !on) return;
    const t = ctx.currentTime + at;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + dur + 0.02);
  };
  const seq = (notes, step, opts) => notes.forEach((f, i) => f && tone(f, step * 1.1, { ...opts, at: i * step }));
  const FX = {
    coin: () => { tone(988, 0.07); tone(1319, 0.26, { at: 0.07 }); },
    jump: () => tone(260, 0.16, { to: 720, vol: 0.05 }),
    hit: () => { tone(320, 0.22, { type: 'sawtooth', to: 70, vol: 0.06 }); },
    select: () => tone(660, 0.06, { vol: 0.05 }),
    unlock: () => seq([523, 659, 784, 1047, 1319], 0.06, { vol: 0.05 }),
    clear: () => { seq([784, 988, 1175, 1568], 0.09, { vol: 0.06 }); tone(1568, 0.5, { at: 0.4, vol: 0.05, type: 'triangle' }); },
    start: () => { seq([523, 0, 659, 784, 1047, 0, 784, 1047], 0.075, { vol: 0.06 }); tone(1047, 0.6, { at: 0.62, type: 'triangle', vol: 0.07 }); tone(262, 0.6, { at: 0.62, type: 'triangle', vol: 0.06 }); },
    over: () => seq([523, 494, 466, 440, 415, 392, 370, 349], 0.13, { vol: 0.05, type: 'triangle' }),
    tick: () => tone(1760, 0.03, { vol: 0.03 }),
    power: () => seq([392, 523, 659, 784, 659, 784, 1047], 0.05, { vol: 0.05 }),
  };
  const api = {
    get on() { return on && !!ctx; },
    /** Da chiamare dentro un gesto dell'utente: crea il contesto audio se il suono è voluto. */
    unlock() { if (on) ensure(); if (ctx && ctx.state === 'suspended') ctx.resume(); },
    set(v) { on = v; writePref(v ? 'on' : 'off'); if (v) ensure(); paint(); },
    fx(name) { const f = FX[name]; if (f && ctx && on) { if (ctx.state === 'suspended') ctx.resume(); f(); } },
  };
  buttons.forEach((b) => b.addEventListener('click', () => { api.set(!api.on); if (api.on) api.fx('select'); }));
  paint();
  return api;
}

// ---------------- boot: un mini platform mentre la pagina carica ----------------
function runBoot({ audio, onExit }) {
  const root = document.getElementById('boot');
  const crt = root.querySelector('.boot-crt');
  const canvas = root.querySelector('.boot-c');
  const ctx = canvas.getContext('2d');
  const bar = root.querySelector('.boot-bar');
  const pctEl = root.querySelector('.boot-pct b');
  const startBtn = root.querySelector('.boot-start');
  const skipBtn = root.querySelector('.boot-skip');
  const scoreEl = root.querySelector('.boot-score b');
  const modeEl = root.querySelector('.boot-mode');
  // stato iniziale (serve quando l'intro viene rigiocata)
  root.hidden = false;
  root.classList.remove('is-playing');
  gsap.set(crt, { clearProps: 'transform' });
  startBtn.disabled = true;
  startBtn.textContent = 'Press start';
  modeEl.textContent = 'Demo';
  root.querySelector('.boot-pct').firstChild.textContent = 'Caricamento ';

  let W = 320, H = 180, S = 1, ground = 150;
  const resize = () => {
    const r = canvas.getBoundingClientRect();
    S = Math.max(1.4, Math.min(r.height / 180, r.width / 130));
    W = Math.ceil(r.width / S);
    H = Math.ceil(r.height / S);
    canvas.width = W;
    canvas.height = H;
    ground = H - 28;
    ctx.imageSmoothingEnabled = false;
  };
  resize();
  window.addEventListener('resize', resize);

  // fondale: stelle e una città di chip (rettangoli con i piedini) in parallasse
  const stars = Array.from({ length: 70 }, () => ({ x: Math.random(), y: Math.random() * 0.7, p: Math.random() * 6 }));
  const city = [];
  for (let x = 0; x < 900;) { const w = 18 + Math.random() * 34; city.push({ x, w, h: 14 + Math.random() * 46 }); x += w + 6 + Math.random() * 16; }

  const P = { x: 34, y: 0, vy: 0, air: false, jumps: 0, inv: 0 };
  const ents = [];
  let speed = 78, dist = 0, spawnIn = 1.2, coinIn = 0.6, chips = 0, playing = false, last = performance.now(), alive = true, shake = 0;
  let progress = 0, shown = 0, ready = false, readyAt = 0, lastInput = 0, exiting = false;
  const t0 = performance.now();

  const jump = () => {
    if (P.jumps >= 2) return;
    P.vy = P.jumps ? -220 : -265;
    P.air = true;
    P.jumps++;
    audio.fx('jump');
  };
  const input = (e) => {
    if (exiting) return;
    audio.unlock();
    lastInput = performance.now();
    if (!playing) { playing = true; root.classList.add('is-playing'); modeEl.textContent = 'Player 1'; }
    jump();
    if (e && e.cancelable) e.preventDefault();
  };
  const onKey = (e) => {
    if (exiting) return;
    if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') { if (document.activeElement === startBtn && e.code === 'Space') return; input(e); }
    else if (e.code === 'Enter' && ready) { e.preventDefault(); start(); }
    else if (e.code === 'Escape') skip();
  };
  canvas.addEventListener('pointerdown', input);
  window.addEventListener('keydown', onKey);

  const hit = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

  const step = (now) => {
    if (!alive) return;
    const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
    last = now;
    const pw = PAD[0].length, ph = PAD.length + 2;

    // logica
    speed = Math.min(150, speed + dt * 2.2);
    dist += speed * dt;
    spawnIn -= dt;
    coinIn -= dt;
    if (spawnIn <= 0) { ents.push({ k: 'bug', x: W + 10, y: ground - 12, w: 16, h: 12, f: 0 }); spawnIn = 1.1 + Math.random() * 1.3; }
    if (coinIn <= 0) {
      const n = 3 + Math.floor(Math.random() * 3), hgt = 18 + Math.random() * 34;
      for (let i = 0; i < n; i++) ents.push({ k: 'coin', x: W + 10 + i * 16, y: ground - 22 - hgt * Math.sin((i / (n - 1 || 1)) * Math.PI), w: 12, h: 12 });
      coinIn = 1.6 + Math.random() * 1.8;
    }
    // demo: se nessuno gioca, il personaggio salta da solo
    if (!playing && !P.air) {
      const nb = ents.find((e) => e.k === 'bug' && e.x > P.x + pw - 2 && e.x - (P.x + pw) < 16 + speed * 0.1);
      if (nb) jump();
    }
    P.vy += 820 * dt;
    P.y += P.vy * dt;
    if (P.y >= ground - ph) { P.y = ground - ph; P.vy = 0; P.air = false; P.jumps = 0; }
    P.inv = Math.max(0, P.inv - dt);
    const box = { x: P.x + 2, y: P.y + 1, w: pw - 4, h: ph - 2 };
    for (let i = ents.length - 1; i >= 0; i--) {
      const e = ents[i];
      e.x -= speed * dt * (e.k === 'bug' ? 1.15 : 1);
      e.f = (e.f || 0) + dt;
      if (e.x < -30) { ents.splice(i, 1); continue; }
      if (!hit(box, e)) continue;
      if (e.k === 'coin') { chips++; ents.splice(i, 1); audio.fx('coin'); }
      else if (!P.inv) { P.inv = 1.1; chips = Math.max(0, chips - 1); shake = 0.3; audio.fx('hit'); }
    }
    shake = Math.max(0, shake - dt);

    // caricamento: la barra insegue il progresso reale, in almeno 1,6 s
    const minT = Math.min(1, (now - t0) / 1600);
    const target = Math.min(progress, minT);
    shown += (target - shown) * Math.min(1, dt * 6);
    if (target >= 1 && shown > 0.995) shown = 1;
    bar.style.setProperty('--p', shown.toFixed(3));
    pctEl.textContent = String(Math.round(shown * 100));
    if (shown >= 1 && !ready) {
      ready = true;
      readyAt = now;
      startBtn.disabled = false;
      root.querySelector('.boot-pct').firstChild.textContent = 'Pronto ';
      if (!playing) startBtn.focus({ preventScroll: true });
    }
    // nessuno tocca niente: la partita parte da sola dopo qualche secondo (come la demo di un cabinato)
    if (ready && !exiting && now - Math.max(readyAt, lastInput) > (playing ? 9000 : 4500)) start(true);
    scoreEl.textContent = String(chips);

    // disegno
    const ox = shake ? Math.round((Math.random() - 0.5) * 4) : 0;
    ctx.setTransform(1, 0, 0, 1, ox, 0);
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#050510');
    g.addColorStop(0.65, '#0a1a5c');
    g.addColorStop(1, '#2a0a52');
    ctx.fillStyle = g;
    ctx.fillRect(-4, 0, W + 8, H);
    stars.forEach((s) => {
      const a = 0.4 + 0.6 * Math.abs(Math.sin(now / 700 + s.p));
      ctx.fillStyle = `rgba(228,228,228,${a.toFixed(2)})`;
      ctx.fillRect(Math.floor(((s.x * W - dist * 0.05) % W + W) % W), Math.floor(s.y * (ground - 20)), 1, 1);
    });
    const span = 900;
    city.forEach((c) => {
      const x = Math.floor(((c.x - dist * 0.3) % span + span) % span) - 40;
      if (x > W + 4) return;
      const top = ground - c.h;
      ctx.fillStyle = '#0f2280';
      ctx.fillRect(x, top, c.w, c.h);
      ctx.fillStyle = '#1747c4';
      for (let py = top + 4; py < ground - 3; py += 5) { ctx.fillRect(x - 2, py, 2, 2); ctx.fillRect(x + c.w, py, 2, 2); }
      ctx.fillStyle = 'rgba(255,61,242,.55)';
      ctx.fillRect(x + 3, top + 3, 3, 3);
    });
    // terreno
    ctx.fillStyle = '#0b0b10';
    ctx.fillRect(-4, ground, W + 8, H - ground);
    ctx.fillStyle = '#ff3df2';
    ctx.fillRect(-4, ground, W + 8, 2);
    ctx.fillStyle = '#1747c4';
    for (let x = -((dist * 1) % 16); x < W; x += 16) ctx.fillRect(Math.floor(x), ground + 6, 8, 2);
    for (let x = -((dist * 1) % 24); x < W; x += 24) ctx.fillRect(Math.floor(x) + 6, ground + 13, 4, 2);
    // entità
    ents.forEach((e) => {
      if (e.k === 'coin') {
        const w = Math.max(2, Math.round(Math.abs(Math.cos(now / 160 + e.x * 0.05)) * 12));
        ctx.save();
        ctx.translate(Math.round(e.x + 6), Math.round(e.y));
        ctx.scale(w / 12, 1);
        blit(ctx, COIN, -6, 0, 1.5);
        ctx.restore();
      } else blit(ctx, BUG, e.x, e.y + (Math.floor(e.f * 8) % 2), 2);
    });
    if (!(P.inv && Math.floor(now / 80) % 2)) {
      const feet = P.air ? FEET[0] : FEET[Math.floor(dist / 9) % 2];
      blit(ctx, [...PAD, ...feet], P.x, Math.round(P.y), 1);
    }
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);

  let resolveDone;
  const done = new Promise((r) => (resolveDone = r));
  const close = (jingle) => {
    if (exiting) return;
    exiting = true;
    window.removeEventListener('keydown', onKey);
    if (jingle) audio.fx('start');
    startBtn.textContent = 'Ready!';
    // spegnimento da tubo catodico: la riga, poi il punto. Il punto è dove si riaccende l'LCD del titolo.
    const tl = gsap.timeline({ delay: jingle ? 0.55 : 0.05, onComplete: () => { alive = false; root.hidden = true; window.removeEventListener('resize', resize); } });
    tl.to(crt, { scaleY: 0.006, duration: 0.24, ease: 'power3.in' })
      .to(crt, { scaleX: 0, duration: 0.2, ease: 'power3.in' })
      .add(() => { onExit({ chips }); resolveDone({ chips }); }, '-=0.06');
  };
  const start = (auto) => { if (!ready) return; if (!auto) audio.unlock(); close(!auto); };
  const skip = () => { audio.unlock(); close(false); };
  startBtn.addEventListener('click', () => start(false));
  skipBtn.addEventListener('click', skip);

  return {
    done,
    setProgress(p) { progress = Math.max(progress, Math.min(1, p)); },
    skipNow() { close(false); },
  };
}

// ---------------- API del gioco ----------------
export function initGame() {
  const html = document.documentElement;
  html.style.setProperty('--coin', SPRITES.coin);
  document.querySelectorAll('[data-sprite="pad"]').forEach((el) => {
    el.style.backgroundImage = SPRITES.pad[0];
    if (!reducedMotion) {
      let f = 0;
      setInterval(() => { f ^= 1; el.style.backgroundImage = SPRITES.pad[f]; }, 260);
    }
  });

  const audio = makeAudio();
  const scoreEls = Array.from(document.querySelectorAll('[data-score]'));
  const chipEls = Array.from(document.querySelectorAll('[data-chips]'));
  const worldEl = document.querySelector('.hud-world b');
  const chipIco = document.querySelector('.hud-chips .chip-ico');
  const chipBox = document.querySelector('.hud-chips b');
  const toasts = document.querySelector('.toasts');
  const state = { score: 0, shown: 0, chips: 0, total: 32 };

  const paintScore = () => { const s = String(Math.round(state.shown)).padStart(6, '0'); scoreEls.forEach((el) => { el.textContent = s; }); };
  const addScore = (n) => {
    state.score += n;
    gsap.to(state, { shown: state.score, duration: 0.8, ease: 'power2.out', onUpdate: paintScore, overwrite: true });
  };
  const paintChips = () => {
    const c = String(state.chips).padStart(2, '0');
    chipEls.forEach((el) => { el.textContent = c; });
    if (chipBox) { chipBox.classList.add('is-bump'); gsap.fromTo(chipBox, { y: -4 }, { y: 0, duration: 0.4, ease: 'bounce.out', onComplete: () => chipBox.classList.remove('is-bump') }); }
  };

  const toast = (text, variant = '') => {
    const el = document.createElement('p');
    el.className = 'toast' + (variant ? ' toast--' + variant : '');
    el.textContent = text;
    toasts.appendChild(el);
    gsap.timeline({ onComplete: () => el.remove() })
      .from(el, { y: -30, autoAlpha: 0, scale: 0.7, duration: 0.35, ease: 'back.out(2.4)' })
      .to(el, { autoAlpha: 0, y: -16, duration: 0.3, delay: 1.7, ease: 'power2.in' });
  };
  const pop = (x, y, text) => {
    const el = document.createElement('span');
    el.className = 'pop';
    el.textContent = text;
    document.body.appendChild(el);
    gsap.fromTo(el, { x: x - 20, y: y - 10, autoAlpha: 1 }, { y: y - 70, autoAlpha: 0, duration: 0.9, ease: 'power2.out', onComplete: () => el.remove() });
  };

  /** Raccoglie un chip (un bottone nella pagina o un chip della mappa): vola nel contatore dell'HUD. */
  const grab = (el, { auto = false } = {}) => {
    if (!el || el.classList.contains('is-got')) return false;
    el.classList.add('is-got');
    if (!auto) audio.unlock();
    audio.fx('coin');
    const r = el.getBoundingClientRect();
    const fly = document.createElement('i');
    fly.className = 'chip-ico';
    Object.assign(fly.style, { position: 'fixed', left: '0', top: '0', zIndex: 72, width: '30px', height: '30px', pointerEvents: 'none' });
    document.body.appendChild(fly);
    const to = (chipIco || chipBox || document.body).getBoundingClientRect();
    gsap.set(fly, { x: r.left + r.width / 2 - 15, y: r.top + r.height / 2 - 15 });
    gsap.to(fly, { x: to.left + to.width / 2 - 15, y: to.top + to.height / 2 - 15, scale: 0.55, duration: 0.65, ease: 'power3.in', onComplete: () => {
      fly.remove();
      state.chips = Math.min(state.total, state.chips + 1);
      paintChips();
      if (state.chips === state.total) { toast('Perfect 32! Tutti i chip', 'pink'); audio.fx('clear'); addScore(3200); }
    } });
    gsap.to(el, { scale: 0, autoAlpha: 0, duration: 0.25, ease: 'back.in(2)' });
    pop(r.left + r.width / 2, r.top, '+50');
    addScore(50);
    return true;
  };
  document.querySelectorAll('[data-chip]').forEach((el) => el.addEventListener('click', () => grab(el)));

  let world = '';
  const setWorld = (label) => {
    if (!label || label === world || !worldEl) return;
    world = label;
    worldEl.textContent = label;
    gsap.fromTo(worldEl, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.3, ease: 'steps(3)' });
  };

  // ---- codice Konami: ↑↑↓↓←→←→ B A ----
  const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'KeyB', 'KeyA'];
  let kpos = 0;
  window.addEventListener('keydown', (e) => {
    kpos = e.code === KONAMI[kpos] ? kpos + 1 : e.code === KONAMI[0] ? 1 : 0;
    if (kpos < KONAMI.length) return;
    kpos = 0;
    audio.unlock();
    html.classList.toggle('cheat');
    audio.fx('power');
    toast(html.classList.contains('cheat') ? 'Cheat attivo · +3200' : 'Cheat spento', 'cyan');
    if (html.classList.contains('cheat')) addScore(3200);
    window.dispatchEvent(new CustomEvent('may32:cheat'));
    if (!reducedMotion) {
      const cols = ['#ff3df2', '#f5b700', '#23d3ff', '#e4e4e4', '#6a00ff', '#e8321e'];
      for (let i = 0; i < 70; i++) {
        const c = document.createElement('i');
        c.className = 'confetti';
        c.style.left = Math.random() * 100 + 'vw';
        c.style.background = cols[i % cols.length];
        document.body.appendChild(c);
        gsap.to(c, { y: window.innerHeight + 40, x: (Math.random() - 0.5) * 160, rotation: Math.random() * 720, duration: 1.4 + Math.random() * 1.4, delay: Math.random() * 0.4, ease: 'power1.in', onComplete: () => c.remove() });
      }
    }
  });

  // ---- menu del titolo: selezione con ↑ ↓ e lettere che scorrono al passaggio (effetto 041) ----
  const menu = Array.from(document.querySelectorAll('.title-menu li'));
  let sel = 0;
  const select = (i, sound = true) => {
    sel = (i + menu.length) % menu.length;
    menu.forEach((li, j) => li.classList.toggle('is-sel', j === sel));
    if (sound) audio.fx('select');
  };
  select(0, false);
  menu.forEach((li, i) => {
    const t = li.querySelector('[data-hover-text]');
    const text = t.textContent;
    t.innerHTML = Array.from(text).map((ch) => (ch === ' ' ? '<span class="lt">&nbsp;<i>&nbsp;</i></span>' : `<span class="lt">${ch}<i aria-hidden="true">${ch}</i></span>`)).join('');
    t.setAttribute('aria-label', text);
    const letters = t.querySelectorAll('.lt');
    let busy = false;
    const roll = (from) => {
      if (busy || reducedMotion) return;
      busy = true;
      gsap.to(letters, { yPercent: 100, duration: 0.5, ease: 'back.out(2)', stagger: { each: 0.025, from }, onComplete: () => { gsap.set(letters, { yPercent: 0 }); busy = false; } });
    };
    li.addEventListener('mouseover', (e) => {
      if (sel !== i) select(i);
      const idx = Array.prototype.indexOf.call(letters, e.target.closest('.lt'));
      roll(idx >= 0 ? idx : 0);
    });
    // variante touch: il dito che tocca la voce fa partire la stessa onda dalla prima lettera
    li.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') { select(i, false); roll(0); } });
    li.querySelector('a').addEventListener('focus', () => select(i, false));
  });
  const hero = document.querySelector('.mit-hero');
  window.addEventListener('keydown', (e) => {
    if (!menu.length || !document.getElementById('boot').hidden) return;
    const r = hero.getBoundingClientRect();
    if (r.bottom < window.innerHeight * 0.5) return;
    if (e.code === 'ArrowDown' || e.code === 'ArrowUp') {
      if (kpos >= 2 && kpos <= 4) return;   // lascia passare il Konami
      if (r.top > -20) e.preventDefault();
      select(sel + (e.code === 'ArrowDown' ? 1 : -1));
    } else if (e.code === 'Enter' && !document.activeElement.closest('a, button')) {
      menu[sel].querySelector('a').click();
    }
  });

  return { audio, addScore, toast, pop, grab, setWorld, state, runBoot: (opts) => runBoot({ audio, ...opts }) };
}
