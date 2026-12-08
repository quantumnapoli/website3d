// Boot giocabile: mentre i file si caricano davvero si gioca a Bit catcher sullo schermo della scheda (320 × 224).
// boot.progress(p) e boot.ok(i) li chiama main.js col carico reale; boot.ready() mostra PRESS START.
import { sfx } from './sfx.js';

const W = 320, H = 224;
const C = { bg: '#05051a', grid: '#2a0f5c', cyan: '#22e4ff', mag: '#ff2bd6', gold: '#ffd23f', red: '#ff4766', fg: '#eef0ff', dim: '#6d70a8', green: '#5dff9b' };

export function createBoot({ auto = 5200 } = {}) {
  const root = document.querySelector('.boot');
  const cv = root.querySelector('.boot-lcd');
  const g = cv.getContext('2d');
  const meter = root.querySelector('.boot-meter i');
  const logs = Array.from(root.querySelectorAll('[data-log]'));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const bot = navigator.webdriver === true;   // nei test automatici il boot non aspetta

  let p = 0, shownP = 0, isReady = false, want = false, started = false;
  let resolveStart;
  const startP = new Promise((r) => { resolveStart = r; });

  // ---- stato del gioco ----
  const pad = { x: W / 2, w: 48, tx: null, dir: 0 };
  let items = [];
  let score = 0, lives = 3, spawn = 0, t0 = performance.now(), last = t0, flash = 0, hurtT = 0;
  const stars = Array.from({ length: 40 }, () => ({ x: Math.random() * W, y: Math.random() * H, s: Math.random() }));

  const font = (px) => `${px}px "Press Start 2P", ui-monospace, monospace`;
  function txt(s, x, y, col, px = 8, align = 'center') {
    g.font = font(px); g.textAlign = align; g.textBaseline = 'middle';
    g.fillStyle = '#000'; g.fillText(s, x + 1, y + 1);
    g.fillStyle = col; g.fillText(s, x, y);
  }

  function update(dt, now) {
    const el = (now - t0) / 1000;
    // barra: segue i tasti o il puntatore
    if (pad.tx != null) pad.x += (pad.tx - pad.x) * Math.min(1, dt * 18);
    pad.x += pad.dir * 230 * dt;
    pad.x = Math.max(pad.w / 2 + 4, Math.min(W - pad.w / 2 - 4, pad.x));
    if (el < 1.6) return;
    spawn -= dt;
    if (spawn <= 0) {
      const bug = Math.random() < Math.min(0.32, 0.12 + el * 0.008);
      items.push({ x: 14 + Math.random() * (W - 28), y: 24, v: 46 + Math.random() * 40 + el * 2.2, bug, d: Math.random() < 0.5 ? '1' : '0' });
      spawn = Math.max(0.32, 0.85 - el * 0.02);
    }
    for (const it of items) {
      it.y += it.v * dt;
      if (!it.hit && it.y > H - 30 && it.y < H - 14 && Math.abs(it.x - pad.x) < pad.w / 2 + 6) {
        it.hit = true;
        if (it.bug) { lives = Math.max(0, lives - 1); hurtT = 0.4; sfx.hurt(); if (lives === 0) { lives = 3; score = Math.floor(score / 2); } }
        else { score += 10; flash = 0.15; sfx.blip(); }
      }
    }
    items = items.filter((it) => !it.hit && it.y < H + 10);
    flash = Math.max(0, flash - dt);
    hurtT = Math.max(0, hurtT - dt);
  }

  function draw(now) {
    const el = (now - t0) / 1000;
    g.fillStyle = hurtT > 0 && Math.floor(hurtT * 20) % 2 ? '#2a0010' : C.bg;
    g.fillRect(0, 0, W, H);
    // stelle e pavimento a griglia (synthwave)
    for (const s of stars) {
      s.y += (0.2 + s.s * 0.6); if (s.y > H) { s.y = 0; s.x = Math.random() * W; }
      g.fillStyle = s.s > 0.7 ? C.cyan : C.dim; g.fillRect(s.x | 0, s.y | 0, 1, 1);
    }
    g.strokeStyle = C.grid; g.lineWidth = 1;
    const hz = H - 60;
    for (let i = 0; i < 8; i++) { const y = hz + ((i * 9 + el * 12) % 72) * (i / 8 + 0.3); if (y < H) { g.beginPath(); g.moveTo(0, y | 0); g.lineTo(W, y | 0); g.stroke(); } }
    for (let i = -8; i <= 8; i++) { g.beginPath(); g.moveTo(W / 2 + i * 10, hz); g.lineTo(W / 2 + i * 60, H); g.stroke(); }

    if (el < 1.6) {
      // splash di accensione
      const k = Math.min(1, el / 0.6);
      txt('MAYpad32', W / 2, H / 2 - 18, C.fg, 16);
      g.fillStyle = C.mag; g.fillRect(W / 2 - 70, H / 2 + 2, 140 * k, 3);
      txt('RISC-V · ESP32-C6', W / 2, H / 2 + 20, C.cyan, 8);
      return;
    }
    // oggetti
    for (const it of items) {
      const x = it.x | 0, y = it.y | 0;
      if (it.bug) {
        g.fillStyle = C.red;
        g.fillRect(x - 5, y - 3, 10, 7); g.fillRect(x - 3, y - 6, 6, 3);
        g.fillRect(x - 8, y - 2, 2, 1); g.fillRect(x + 6, y - 2, 2, 1); g.fillRect(x - 8, y + 2, 2, 1); g.fillRect(x + 6, y + 2, 2, 1);
        g.fillStyle = '#000'; g.fillRect(x - 3, y - 1, 2, 2); g.fillRect(x + 1, y - 1, 2, 2);
      } else {
        g.fillStyle = it.d === '1' ? C.cyan : C.mag; g.fillRect(x - 6, y - 6, 12, 12);
        txt(it.d, x + 0.5, y + 1, '#05051a', 8);
      }
    }
    // barra
    g.fillStyle = flash > 0 ? C.fg : C.gold;
    g.fillRect((pad.x - pad.w / 2) | 0, H - 20, pad.w, 6);
    g.fillStyle = C.mag; g.fillRect((pad.x - pad.w / 2) | 0, H - 14, pad.w, 2);
    // HUD dell'LCD
    g.fillStyle = 'rgba(5,5,26,.85)'; g.fillRect(0, 0, W, 16);
    txt(`SCORE ${String(score).padStart(4, '0')}`, 6, 9, C.fg, 8, 'left');
    txt('♥'.repeat(lives), W / 2, 9, C.red, 8);
    txt(isReady ? 'READY' : `LOAD ${String(Math.round(shownP * 100)).padStart(3, ' ')}%`, W - 6, 9, isReady ? C.green : C.cyan, 8, 'right');
    if (el < 3.2) txt('BIT CATCHER', W / 2, 48, C.gold, 12);
    if (el < 3.2) txt('prendi i bit, evita i bug', W / 2, 66, C.fg, 6);
    if (isReady && Math.floor(now / 450) % 2 === 0) {
      g.fillStyle = 'rgba(5,5,26,.88)'; g.fillRect(W / 2 - 92, H / 2 - 24, 184, 46);
      g.strokeStyle = C.gold; g.strokeRect(W / 2 - 92 + 0.5, H / 2 - 24 + 0.5, 183, 45);
      txt('PRESS START', W / 2, H / 2 - 7, C.gold, 12);
      txt('A · INVIO · TOCCA', W / 2, H / 2 + 11, C.fg, 6);
    }
  }

  let alive = true;
  function frame(now) {
    if (!alive) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    shownP += (p - shownP) * Math.min(1, dt * 6);
    meter.style.transform = `scaleX(${shownP.toFixed(4)})`;
    update(dt, now);
    draw(now);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // ---- comandi ----
  const keys = new Set();
  const syncDir = () => { pad.dir = (keys.has('r') ? 1 : 0) - (keys.has('l') ? 1 : 0); if (pad.dir) pad.tx = null; };
  function onKey(e) {
    if (started) return;
    const down = e.type === 'keydown';
    if (e.key === 'ArrowLeft') { down ? keys.add('l') : keys.delete('l'); syncDir(); e.preventDefault(); }
    else if (e.key === 'ArrowRight') { down ? keys.add('r') : keys.delete('r'); syncDir(); e.preventDefault(); }
    else if (down && (e.key === 'Enter' || e.key === ' ' || e.key.toLowerCase() === 'a')) { e.preventDefault(); go(); }
  }
  window.addEventListener('keydown', onKey);
  window.addEventListener('keyup', onKey);
  const toX = (e) => { const r = cv.getBoundingClientRect(); return ((e.clientX - r.left) / r.width) * W; };
  cv.addEventListener('pointermove', (e) => { pad.tx = toX(e); });
  cv.addEventListener('pointerdown', (e) => { pad.tx = toX(e); if (isReady) go(); });
  root.querySelectorAll('[data-dir]').forEach((b) => {
    const d = Number(b.dataset.dir);
    const on = (e) => { e.preventDefault(); pad.tx = null; pad.dir = d; };
    const off = () => { pad.dir = 0; };
    b.addEventListener('pointerdown', on);
    b.addEventListener('pointerup', off);
    b.addEventListener('pointerleave', off);
    b.addEventListener('pointercancel', off);
  });
  root.querySelectorAll('[data-start]').forEach((b) => b.addEventListener('click', () => go(true)));

  function go(force) {
    if (started) return;
    if (!isReady && !force) return;
    if (!isReady) { want = true; return; }
    started = true;
    alive = false;
    sfx.start();
    window.removeEventListener('keydown', onKey);
    window.removeEventListener('keyup', onKey);
    resolveStart({ score });
  }

  let autoT = 0;
  return {
    started: startP,
    progress(v) { p = Math.max(p, Math.min(1, v)); },
    ok(i, label = 'OK') {
      const li = logs[i];
      if (!li || li.classList.contains('ok')) return;
      li.classList.add('ok');
      li.querySelector('b').textContent = label;
      sfx.tick();
    },
    ready() {
      if (isReady) return;
      isReady = true;
      p = 1;
      root.classList.add('is-ready');
      logs.forEach((_, i) => this.ok(i, i === 4 ? '0' : 'OK'));
      if (want || bot) { setTimeout(() => go(), bot ? 50 : 300); return; }
      autoT = setTimeout(() => go(), reduce ? 1500 : auto);
    },
    // con un bersaglio: la foto della scheda vola dove compare la console 3D e ci si dissolve dentro.
    // Senza: CRT che si spegne, la scena si richiude in una riga, poi in un punto
    // onLand: chiamata quando la foto arriva, per far comparire la console 3D dal lampo
    exit(target, onLand) {
      clearTimeout(autoT);
      const gsap = window.gsap;
      return new Promise((r) => {
        const crt = root.querySelector('.boot-crt');
        if (!gsap || reduce || bot) { root.remove(); r(); return; }
        const pad = root.querySelector('.boot-pad');
        const t = target?.();
        if (t && pad) {
          const a = pad.getBoundingClientRect();
          const fly = pad.cloneNode(true);
          fly.classList.add('boot-fly');
          fly.querySelectorAll('button').forEach((b) => b.remove());
          const lcd = fly.querySelector('canvas');
          lcd?.getContext('2d').drawImage(cv, 0, 0);
          Object.assign(fly.style, { position: 'fixed', left: `${a.left}px`, top: `${a.top}px`, width: `${a.width}px`, margin: 0, zIndex: 9001, transformOrigin: '50% 50%' });
          document.body.appendChild(fly);
          pad.style.visibility = 'hidden';
          const k = (t.width * 0.86) / a.width;
          const dx = t.left + t.width / 2 - (a.left + a.width / 2), dy = t.top + t.height / 2 - (a.top + a.height / 2);
          gsap.timeline({ onComplete: () => { fly.remove(); root.remove(); r(); } })
            .to(root, { autoAlpha: 0, duration: 0.5, ease: 'power2.out' }, 0)
            .to(fly, { x: dx, y: dy, scale: k, rotation: -6, duration: 0.85, ease: 'power3.inOut' }, 0.05)
            .fromTo(fly, { filter: 'brightness(1) saturate(1)' }, { filter: 'brightness(3.2) saturate(0)', duration: 0.16, ease: 'power2.in', immediateRender: false }, 0.64)   // da 'none' GSAP partirebbe da brightness(0): foto nera
            .call(() => onLand?.(), null, 0.78)
            .to(fly, { autoAlpha: 0, scale: k * 1.1, duration: 0.22, ease: 'power2.out' }, 0.8);
          return;
        }
        gsap.timeline({ onComplete: () => { root.remove(); r(); } })
          .to(crt, { scaleY: 0.012, duration: 0.28, ease: 'power3.in' })
          .to(crt, { scaleX: 0, duration: 0.22, ease: 'power3.in' })
          .to(root, { autoAlpha: 0, duration: 0.45, ease: 'power2.out' }, '-=0.05');
      });
    },
  };
}
