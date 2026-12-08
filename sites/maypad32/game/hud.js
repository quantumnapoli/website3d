// HUD della partita: punteggio, record (solo nel browser), vite, bit nascosti, trofei, Konami code.
import { sfx } from './sfx.js';

const HI_KEY = 'maypad32-hi';
const $ = (s, r = document) => r.querySelector(s);
const pad6 = (n) => String(Math.max(0, Math.floor(n))).padStart(6, '0');

const state = { score: 0, hi: 0, lives: 3, bits: 0, totalBits: 0, god: false, shown: 0 };
try { state.hi = parseInt(localStorage.getItem(HI_KEY), 10) || 0; } catch { /* storage non disponibile */ }

const el = {
  score: $('[data-hud="score"]'),
  hi: $('[data-hud="hi"]'),
  world: $('[data-hud="world"]'),
  lives: $('[data-hud="lives"]'),
  bits: $('[data-hud="bits"]'),
  toasts: $('.toasts'),
};
const done = new Set();
const listeners = [];

function render() {
  el.score.textContent = pad6(state.shown);
  el.hi.textContent = pad6(Math.max(state.hi, state.shown));
  const l = state.god ? '∞' : '♥'.repeat(state.lives) + '♡'.repeat(Math.max(0, 3 - state.lives));
  el.lives.textContent = l;
  el.lives.setAttribute('aria-label', state.god ? 'Vite infinite' : `${state.lives} vite`);
  el.bits.textContent = `${state.bits}/${state.totalBits}`;
}

// il punteggio mostrato rincorre quello vero, come nei cabinati
let raf = 0;
function roll() {
  const diff = state.score - state.shown;
  if (Math.abs(diff) < 1) { state.shown = state.score; render(); raf = 0; return; }
  state.shown += Math.ceil(Math.abs(diff) * 0.12) * Math.sign(diff);
  render();
  raf = requestAnimationFrame(roll);
}

export const hud = {
  state,
  add(points, at) {
    state.score += points;
    if (state.score > state.hi) {
      state.hi = state.score;
      try { localStorage.setItem(HI_KEY, String(state.hi)); } catch { /* storage non disponibile */ }
    }
    if (!raf) raf = requestAnimationFrame(roll);
    if (at) popText(`+${points}`, at.x, at.y);
    listeners.forEach((fn) => fn(state));
  },
  world(name) { if (el.world.textContent !== name) el.world.textContent = name; },
  hurt(at) {
    if (state.god) return;
    state.lives -= 1;
    sfx.hurt();
    if (at) popText('-1 ♥', at.x, at.y, '#ff4766');
    if (state.lives <= 0) {
      state.lives = 3;
      toast('Continue', 'Vite finite: ricarica gratis, è una demo', '♥');
    }
    render();
  },
  onChange(fn) { listeners.push(fn); },
  achieve(id, title, points = 250, icon = '★') {
    if (done.has(id)) return false;
    done.add(id);
    sfx.achieve();
    toast('Achievement unlocked', title, icon);
    hud.add(points);
    return true;
  },
  has: (id) => done.has(id),
  toast,
  burst,
  popText,
};

export function toast(kicker, text, icon = '★') {
  const t = document.createElement('div');
  t.className = 'toast';
  t.innerHTML = `<i aria-hidden="true"></i><div><small></small><b></b></div>`;
  t.querySelector('i').textContent = icon;
  t.querySelector('small').textContent = kicker;
  t.querySelector('b').textContent = text;
  el.toasts.appendChild(t);
  const g = window.gsap;
  if (g) {
    g.fromTo(t, { x: 60, opacity: 0 }, { x: 0, opacity: 1, duration: 0.45, ease: 'back.out(2)' });
    g.to(t, { x: 60, opacity: 0, duration: 0.35, delay: 3.2, ease: 'power2.in', onComplete: () => t.remove() });
  } else setTimeout(() => t.remove(), 3600);
  while (el.toasts.children.length > 3) el.toasts.firstChild.remove();
}

export function popText(text, x, y, color) {
  const p = document.createElement('div');
  p.className = 'pop';
  p.textContent = text;
  if (color) p.style.color = color;
  p.style.left = `${x}px`;
  p.style.top = `${y}px`;
  document.body.appendChild(p);
  p.animate([{ transform: 'translate(-50%, 0)', opacity: 1 }, { transform: 'translate(-50%, -60px)', opacity: 0 }], { duration: 900, easing: 'steps(8)' }).onfinish = () => p.remove();
}

const COLS = ['#22e4ff', '#ff2bd6', '#ffd23f', '#7b2cff', '#5dff9b'];
export function burst(x, y, n = 24) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) n = 6;
  for (let i = 0; i < n; i++) {
    const p = document.createElement('div');
    p.className = 'px';
    p.style.background = COLS[i % COLS.length];
    p.style.left = `${x}px`;
    p.style.top = `${y}px`;
    document.body.appendChild(p);
    const a = Math.random() * Math.PI * 2;
    const d = 50 + Math.random() * 140;
    p.animate([
      { transform: 'translate(-50%, -50%)', opacity: 1 },
      { transform: `translate(calc(-50% + ${Math.cos(a) * d}px), calc(-50% + ${Math.sin(a) * d + 40}px))`, opacity: 0 },
    ], { duration: 700 + Math.random() * 500, easing: 'cubic-bezier(.2,.8,.2,1)' }).onfinish = () => p.remove();
  }
}

// ---- bit nascosti ----
export function initBits() {
  const bits = Array.from(document.querySelectorAll('.bit'));
  state.totalBits = bits.length;
  render();
  bits.forEach((b) => b.addEventListener('click', () => {
    if (b.classList.contains('is-got')) return;
    b.classList.add('is-got');
    state.bits += 1;
    const r = b.getBoundingClientRect();
    const at = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    sfx.bit();
    burst(at.x, at.y, 18);
    hud.add(100, at);
    render();
    if (state.bits === state.totalBits) hud.achieve('bits', `Tutti gli ${state.totalBits} bit raccolti`, 1000, '01');
  }));
}

// ---- Konami code: ↑↑↓↓←→←→BA ----
export function initKonami(onUnlock) {
  const code = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
  let i = 0;
  window.addEventListener('keydown', (e) => {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    i = k === code[i] ? i + 1 : (k === code[0] ? 1 : 0);
    if (i === code.length) {
      i = 0;
      state.god = !state.god;
      document.documentElement.classList.toggle('god', state.god);
      render();
      if (state.god) {
        sfx.fanfare();
        burst(innerWidth / 2, innerHeight / 2, 60);
        hud.achieve('konami', 'Konami code: vite infinite', 3000, '↑↑');
      }
      onUnlock?.(state.god);
    }
  });
}

render();
