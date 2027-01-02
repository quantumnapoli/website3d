// "Carica il tuk-tuk": regole e fisica. Il disegno lo fa scena.js, le misure sono quelle del modello.
const HELP = 3; // i primi tre bagagli sono guidati: più lenti, con la sagoma e una presa più generosa

export function createGame({ cargo, rack, sfx, on }) {
  let stack = [], falling = [], item = null, deck = [], time = 0, playing = false;

  const lean = () => stack.reduce((n, b) => n + Math.abs(b.x - rack.x), 0) / Math.max(1, stack.length);
  const sway = (level) => (playing ? Math.sin(time * 2) * (level + 1) * Math.min(0.04, level * 0.00115 + lean() * 0.03) : 0);
  const top = () => rack.y + stack.reduce((n, b) => n + b.h, 0);

  function next() {
    if (!deck.length) deck = cargo.map((_, i) => [Math.random(), i]).sort((a, b) => a[0] - b[0]).map((c) => c[1]);
    const kind = deck.pop(), [name, w, h] = cargo[kind];
    item = { kind, name, w, h, x: rack.x, y: top() + 2.4, vy: 0, dropping: false, t: 0, side: Math.random() < 0.5 ? 1 : -1, ry: 0 };
    on.item(name);
  }

  // primo piano che non regge il peso di tutto quello che ha sopra
  function weak() {
    for (let i = 0; i < stack.length; i++) {
      const above = stack.slice(i), mass = above.reduce((n, b) => n + b.w * b.h, 0);
      const centre = above.reduce((n, b) => n + b.x * b.w * b.h, 0) / mass, base = i ? stack[i - 1] : rack;
      if (Math.abs(centre - base.x) > base.w / 2) return { level: i, side: Math.sign(centre - base.x) };
    }
    return null;
  }

  function collapse({ level, side }) {
    const score = stack.length - 1, culprit = stack.at(-1).name;
    let y = rack.y + stack.slice(0, level).reduce((n, b) => n + b.h, 0);
    falling = stack.slice(level).map((b, i) => {
      const o = { ...b, x: b.x + sway(level + i), y: y + b.h / 2, z: 0, vx: side * (0.8 + Math.random() * 1.6 + i * 0.25), vy: 1 + Math.random() * 2, vz: (Math.random() - 0.35) * 3, rz: 0, rx: 0, wz: -side * (1 + Math.random() * 3), wx: (Math.random() - 0.5) * 4 };
      y += b.h;
      return o;
    });
    stack = stack.slice(0, level); playing = false; item = null;
    sfx.crash(); navigator.vibrate?.([80, 40, 160]);
    on.over(score, culprit);
  }

  function land() {
    const it = item, level = stack.length, base = level ? stack[level - 1] : rack;
    it.x -= sway(level);
    const perfect = Math.abs(it.x - base.x) < 0.1;
    if (perfect) it.x = base.x;
    else if (level < HELP && Math.abs(it.x - base.x) < 0.5) it.x = base.x + (it.x - base.x) * 0.35;
    it.y = 0; it.hit = 2.2;
    stack.push(it); item = null;
    const w = weak();
    if (w) { collapse(w); return; }
    if (it.name === 'La papera') sfx.quack(); else sfx.thud(level);
    if (perfect) sfx.perfect(level); else if (lean() > 0.3) sfx.creak();
    navigator.vibrate?.(perfect ? [15, 30, 15] : 25);
    on.land(stack.length, perfect);
    next();
  }

  return {
    sway, top, HELP,
    // dove deve atterrare il prossimo bagaglio, finché dura l'aiuto
    get guide() {
      if (!playing || !item || stack.length >= HELP) return null;
      const x = (stack.length ? stack.at(-1).x : rack.x) + sway(stack.length);
      return { x, y: top() + item.h / 2, w: item.w, h: item.h, ready: !item.dropping && Math.abs(item.x - x) < 0.32 };
    },
    get stack() { return stack; }, get falling() { return falling; }, get item() { return item; }, get playing() { return playing; },
    start() { stack = []; falling = []; deck = []; time = 0; playing = true; next(); },
    clear() { stack = []; falling = []; item = null; playing = false; },
    drop() { if (playing && item && !item.dropping) { item.dropping = true; sfx.drop(); } },
    step(dt) {
      time += dt;
      if (playing && item) {
        if (!item.dropping) {
          item.t += dt * (stack.length < HELP ? 1.15 : 1.7 + stack.length * 0.09);
          item.x = rack.x + item.side * Math.cos(item.t) * (2.75 - item.w / 2); // entra sempre dal bordo
          item.y = top() + 2 + item.h / 2;
          item.rz = -item.side * Math.sin(item.t) * 0.07;
        } else {
          item.vy += 26 * dt; item.y -= item.vy * dt; item.rz *= 0.85;
          if (item.y <= top() + item.h / 2) { item.rz = 0; land(); }
        }
      }
      falling.forEach((b) => {
        b.vy -= 15 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.rz += b.wz * dt; b.rx += b.wx * dt;
        if (b.y < b.h / 2 && b.vy < 0) { b.y = b.h / 2; b.vy *= -0.38; b.vx *= 0.6; b.vz *= 0.6; b.wz *= 0.45; b.wx *= 0.45; if (Math.abs(b.vy) < 0.5) { b.vy = 0; b.rz *= 0.8; b.rx *= 0.8; } }
      });
    },
  };
}
