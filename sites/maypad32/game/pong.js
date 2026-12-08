// Missione 01: l'estratto di pong/c/game.c del repo PRG32 si scrive nel terminale e accanto si gioca.
// Stesse misure del codice: schermo 320 × 200, racchetta 64 × 8 a y = 188, palla 8 × 8.
// I numeri evidenziati nel codice si trascinano (o si cambiano con le frecce) e il Pong accanto cambia subito.
import { sfx } from './sfx.js';

export const CODE = `<span class="c">// examples/games/pong/c/game.c (excerpt)</span>
<span class="k">#include</span> <span class="s">"prg32.h"</span>

<span class="k">static int</span> paddle_x, ball_x, ball_y, ball_dx, ball_dy;

<span class="k">void</span> <span class="f">pong_c_init</span>(<span class="k">void</span>) {
    paddle_x = <span class="s">128</span>; ball_x = <span class="s">156</span>; ball_y = <span class="s">96</span>;
    ball_dx = <span class="s tw" data-k="bs">2</span>; ball_dy = <span class="s">1</span>;
}

<span class="k">void</span> <span class="f">pong_c_update</span>(<span class="k">void</span>) {
    uint32_t input = <span class="f">prg32_input_read</span>();
    <span class="k">if</span> (input &amp; PRG32_BTN_LEFT)  paddle_x -= <span class="s tw" data-k="ps">3</span>;
    <span class="k">if</span> (input &amp; PRG32_BTN_RIGHT) paddle_x += <span class="s tw" data-k="ps">3</span>;
    ball_x += ball_dx; ball_y += ball_dy;
    <span class="k">if</span> (<span class="f">prg32_sprite_hitbox</span>(ball_x, ball_y, <span class="s">8</span>, <span class="s">8</span>,
                            paddle_x, <span class="s">188</span>, <span class="s tw" data-k="pw">64</span>, <span class="s">8</span>))
        ball_dy = -<span class="s">1</span>;
}

<span class="k">void</span> <span class="f">pong_c_draw</span>(<span class="k">void</span>) {
    <span class="f">prg32_gfx_clear</span>(PRG32_COLOR_BLACK);
    <span class="f">prg32_gfx_rect</span>(paddle_x, <span class="s">188</span>, <span class="s tw" data-k="pw">64</span>, <span class="s">8</span>, PRG32_COLOR_WHITE);
    <span class="f">prg32_gfx_rect</span>(ball_x, ball_y, <span class="s">8</span>, <span class="s">8</span>, <span class="tw tw--c" data-k="bc">PRG32_COLOR_YELLOW</span>);
    <span class="f">prg32_gfx_text8</span>(<span class="s">8</span>, <span class="s">96</span>, <span class="s">"PONG C"</span>,
                    PRG32_COLOR_GREEN, PRG32_COLOR_BLACK);
}`;

export function typeCode(pre, reduce) {
  if (reduce) { pre.innerHTML = CODE; return Promise.resolve(); }
  let i = 0, done;
  const p = new Promise((r) => { done = r; });
  (function t() {
    for (let n = 0; n < 4 && i < CODE.length; n++) {   // quattro caratteri per colpo: ~4 secondi in tutto
      if (CODE[i] === '<') i = CODE.indexOf('>', i) + 1;
      else if (CODE[i] === '&') i = CODE.indexOf(';', i) + 1;
      else i += 1;
    }
    pre.innerHTML = `${CODE.slice(0, i)}<span class="cur"></span>`;
    pre.scrollTop = pre.scrollHeight;
    if (i < CODE.length) setTimeout(t, 12); else { pre.innerHTML = CODE; done(); }
  })();
  return p;
}

// parametri del Pong che il visitatore riscrive dal codice
export const TWEAKS = {
  pw: { min: 16, max: 160, step: 8, label: 'Larghezza della racchetta' },
  ps: { min: 1, max: 8, step: 1, label: 'Velocità della racchetta' },
  bs: { min: 1, max: 5, step: 1, label: 'Velocità della palla' },
  bc: { list: ['PRG32_COLOR_YELLOW', 'PRG32_COLOR_GREEN', 'PRG32_COLOR_WHITE'], label: 'Colore della palla' },
};
const BALL = { PRG32_COLOR_YELLOW: '#ffd23f', PRG32_COLOR_GREEN: '#5dff9b', PRG32_COLOR_WHITE: '#eef0ff' };

// rende trascinabili i numeri del codice: trascina in orizzontale, frecce, o clic sul colore
export function bindTweaks(pre, params, onTweak) {
  const els = Array.from(pre.querySelectorAll('.tw'));
  const sync = (k) => {
    els.filter((e) => e.dataset.k === k).forEach((e) => {
      e.textContent = String(params[k]);
      if (TWEAKS[k].list) e.setAttribute('aria-valuetext', params[k]);
      else { e.setAttribute('aria-valuenow', String(params[k])); }
      e.classList.remove('is-hit'); void e.offsetWidth; e.classList.add('is-hit');
    });
  };
  const set = (k, v) => {
    const T = TWEAKS[k];
    if (T.list) { params[k] = v; } else {
      v = Math.max(T.min, Math.min(T.max, Math.round(v / T.step) * T.step));
      if (v === params[k]) return;
      params[k] = v;
    }
    sync(k);
    onTweak?.(k, params[k]);
  };
  els.forEach((e) => {
    const k = e.dataset.k, T = TWEAKS[k];
    e.tabIndex = 0;
    e.setAttribute('role', T.list ? 'button' : 'slider');
    e.setAttribute('aria-label', T.label);
    if (!T.list) { e.setAttribute('aria-valuemin', String(T.min)); e.setAttribute('aria-valuemax', String(T.max)); e.setAttribute('aria-valuenow', String(params[k])); }
    let x0 = null, v0 = 0;
    e.addEventListener('pointerdown', (ev) => {
      if (T.list) { set(k, T.list[(T.list.indexOf(params[k]) + 1) % T.list.length]); return; }
      x0 = ev.clientX; v0 = params[k]; e.setPointerCapture(ev.pointerId); e.classList.add('is-drag');
    });
    e.addEventListener('pointermove', (ev) => { if (x0 != null) set(k, v0 + ((ev.clientX - x0) / 10) * T.step); });
    const up = () => { x0 = null; e.classList.remove('is-drag'); };
    e.addEventListener('pointerup', up); e.addEventListener('pointercancel', up);
    e.addEventListener('keydown', (ev) => {
      if (T.list && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); set(k, T.list[(T.list.indexOf(params[k]) + 1) % T.list.length]); }
      if (T.list) return;
      if (ev.key === 'ArrowRight' || ev.key === 'ArrowUp') { ev.preventDefault(); ev.stopPropagation(); set(k, params[k] + T.step); }
      if (ev.key === 'ArrowLeft' || ev.key === 'ArrowDown') { ev.preventDefault(); ev.stopPropagation(); set(k, params[k] - T.step); }
    });
  });
  pre.classList.add('is-live');
}

export function createPong(canvas, { onPoint, onMiss, onWin } = {}) {
  const W = 320, H = 200;
  const g = canvas.getContext('2d');
  const P = { pw: 64, ps: 3, bs: 2, bc: 'PRG32_COLOR_YELLOW' };
  let px = 128, bx = 156, by = 96, dx = 2, dy = 1, hits = 0, best = 0, running = false, dir = 0, tx = null, wait = 0, won = false;
  const keys = new Set();

  function reset() { bx = 156; by = 60; dx = (Math.random() < 0.5 ? 1 : -1) * P.bs; dy = 1; wait = 50; }
  function step() {
    if (tx != null) px += Math.max(-P.ps - 1, Math.min(P.ps + 1, tx - P.pw / 2 - px));
    px += dir * P.ps;
    px = Math.max(0, Math.min(W - P.pw, px));
    if (wait > 0) { wait -= 1; return; }
    bx += dx; by += dy * P.bs;
    if (bx <= 0 || bx >= W - 8) { dx = -dx; bx = Math.max(0, Math.min(W - 8, bx)); sfx.pong(false); }
    if (by <= 0) { dy = 1; by = 0; sfx.pong(false); }
    // prg32_sprite_hitbox(ball_x, ball_y, 8, 8, paddle_x, 188, 64, 8)
    if (dy > 0 && bx < px + P.pw && bx + 8 > px && by + 8 > 188 && by < 196) {
      dy = -1; by = 180;
      dx = Math.max(-P.bs - 1, Math.min(P.bs + 1, Math.round((bx + 4 - (px + P.pw / 2)) / 10))) || (dx > 0 ? 1 : -1);
      hits += 1; best = Math.max(best, hits);
      sfx.pong(true);
      onPoint?.(hits);
      if (hits >= 3 && !won) { won = true; onWin?.(); }
    }
    if (by > H) { hits = 0; onMiss?.(); reset(); }
  }
  function draw() {
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    g.font = '8px "Press Start 2P", ui-monospace, monospace'; g.textBaseline = 'top';
    g.fillStyle = '#5dff9b'; g.fillText('PONG C', 8, 96);
    g.fillStyle = '#eef0ff'; g.fillText(`RALLY ${hits}  BEST ${best}`, 8, 8);
    g.fillStyle = '#eef0ff'; g.fillRect(px | 0, 188, P.pw, 8);
    g.fillStyle = BALL[P.bc]; g.fillRect(bx | 0, by | 0, 8, 8);
    if (!running) {
      g.fillStyle = 'rgba(0,0,0,.7)'; g.fillRect(70, 120, 180, 40);
      g.fillStyle = '#ffd23f'; g.textAlign = 'center'; g.fillText('TOCCA PER GIOCARE', 160, 136); g.textAlign = 'left';
    }
  }
  let acc = 0, last = 0, raf = 0, visible = false;
  function loop(now) {
    raf = 0;
    if (!visible) return;
    acc += Math.min(100, now - (last || now)); last = now;
    while (acc >= 16.6) { if (running) step(); acc -= 16.6; }
    draw();
    raf = requestAnimationFrame(loop);
  }
  const start = () => { if (!running) { running = true; reset(); } };
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible && !raf) { last = 0; raf = requestAnimationFrame(loop); }
  }).observe(canvas);
  const toX = (e) => { const r = canvas.getBoundingClientRect(); return ((e.clientX - r.left) / r.width) * W; };
  canvas.addEventListener('pointerdown', (e) => { start(); tx = toX(e); });
  canvas.addEventListener('pointermove', (e) => { if (running) tx = toX(e); });
  window.addEventListener('keydown', (e) => {
    if (!visible) return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      start(); keys.add(e.key); tx = null; dir = (keys.has('ArrowRight') ? 1 : 0) - (keys.has('ArrowLeft') ? 1 : 0);
      e.preventDefault();
    }
  });
  window.addEventListener('keyup', (e) => { keys.delete(e.key); dir = (keys.has('ArrowRight') ? 1 : 0) - (keys.has('ArrowLeft') ? 1 : 0); });
  draw();
  return { params: P, redraw: draw };
}
