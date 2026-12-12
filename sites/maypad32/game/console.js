// Il gioco che gira sullo schermo 3D della console: "Bug blaster".
// Il joystick muove la barra, A-B-C-D sparano ai bug, L e R fanno lo scatto laterale. I bit si raccolgono.
// Senza input per qualche secondo torna in attract mode e gioca da solo.
const W = 320, H = 224;
const font = (px) => `${px}px "Press Start 2P", ui-monospace, monospace`;
const COL = { bit1: '#22e4ff', bit0: '#ff2bd6', bug: '#ff4766', ship: '#ffd23f', laser: '#fff6b0', grid: '#3a147a', sun: '#ff2bd6' };

export function createConsoleGame({ onEvent } = {}) {
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');

  let x = W / 2, vx = 0, dir = 0, idle = 99, score = 0, combo = 1, power = 1, lastDraw = 0, laser = 0, laserX = 0, cool = 0, flash = 0, shake = 0;
  const items = Array.from({ length: 11 }, (_, i) => spawn({}, i));
  const parts = [];
  const trail = [];
  function spawn(o, i = 0) {
    o.x = 16 + Math.random() * (W - 32);
    o.y = 18 - Math.random() * 200 - i * 6;
    o.v = 26 + Math.random() * 34;
    o.bug = Math.random() < 0.34;
    o.d = Math.random() < 0.5 ? '1' : '0';
    o.wob = Math.random() * 6;
    return o;
  }
  const playing = () => idle < 7;
  function boom(px, py, color, n = 14) {
    for (let i = 0; i < n; i++) parts.push({ x: px, y: py, vx: (Math.random() - 0.5) * 160, vy: (Math.random() - 0.8) * 140, life: 0.6, c: color });
  }

  function fire() {
    idle = 0;
    if (cool > 0) return false;
    cool = 0.16; laser = 0.12; laserX = x;
    // il primo bug sopra la barra, nella colonna del laser
    let hit = null;
    for (const o of items) if (o.bug && Math.abs(o.x - x) < 12 && o.y < H - 24 && (!hit || o.y > hit.y)) hit = o;
    if (hit) {
      boom(hit.x, hit.y, COL.bug, 18);
      spawn(hit);
      score += 25 * combo; combo = Math.min(8, combo + 1); shake = 0.15;
      onEvent?.('kill', 25 * combo);
    } else onEvent?.('shot', 0);
    return true;
  }
  function dash(d) {
    idle = 0;
    for (let i = 0; i < 6; i++) trail.push({ x: x + d * i * 8, life: 0.25 });
    x = Math.max(24, Math.min(W - 24, x + d * 70));
    onEvent?.('dash', 0);
  }

  function update(dt) {
    idle += dt; cool = Math.max(0, cool - dt); laser = Math.max(0, laser - dt); flash = Math.max(0, flash - dt * 2); shake = Math.max(0, shake - dt);
    let target = null;
    if (!playing()) {
      // attract mode: insegue il bit più vicino e spara ai bug in colonna
      let best = null;
      for (const o of items) if (o.y > 40 && (!best || o.y > best.y)) best = o;
      if (best) { target = best.x; if (best.bug && Math.abs(best.x - x) < 10 && Math.random() < 0.08) fire(); }
      idle = Math.max(idle, 7);
    }
    if (target != null) vx += (target - x) * 9 * dt - vx * 6 * dt;
    else vx += dir * 1400 * dt - vx * 9 * dt;
    x = Math.max(24, Math.min(W - 24, x + vx * dt));
    for (const o of items) {
      o.y += o.v * dt;
      if (o.y > H - 30 && o.y < H - 14 && Math.abs(o.x - x) < 26) {
        if (o.bug) {
          combo = 1; flash = 1; shake = 0.3; boom(o.x, o.y, COL.bug, 10);
          if (playing()) onEvent?.('hurt', 0);
        } else {
          score += 10 * combo; boom(o.x, o.y, o.d === '1' ? COL.bit1 : COL.bit0, 8);
          if (playing()) onEvent?.('bit', 10 * combo);
        }
        spawn(o);
      } else if (o.y > H + 10) spawn(o);
    }
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i]; p.life -= dt; p.vy += 300 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.life <= 0) parts.splice(i, 1);
    }
    for (let i = trail.length - 1; i >= 0; i--) { trail[i].life -= dt; if (trail[i].life <= 0) trail.splice(i, 1); }
  }

  function draw(t, dt) {
    update(Math.min(0.05, dt));
    if (t - lastDraw < 1 / 30) return false;   // lo schermo LCD si ridisegna a 30 fps
    lastDraw = t;
    g.save();
    if (shake > 0) g.translate((Math.random() - 0.5) * 6, (Math.random() - 0.5) * 6);
    g.fillStyle = '#05051a'; g.fillRect(-4, -4, W + 8, H + 8);
    if (power <= 0.01) { g.restore(); return true; }
    g.globalAlpha = power;
    // orizzonte synthwave
    g.strokeStyle = COL.grid; g.lineWidth = 1;
    const hz = 140;
    for (let i = 0; i < 7; i++) { const y = hz + ((i * 12 + t * 16) % 84); g.beginPath(); g.moveTo(0, y | 0); g.lineTo(W, y | 0); g.stroke(); }
    for (let i = -9; i <= 9; i++) { g.beginPath(); g.moveTo(W / 2 + i * 9, hz); g.lineTo(W / 2 + i * 50, H); g.stroke(); }
    g.fillStyle = COL.sun;
    for (let i = 0; i < 9; i++) { const y = 70 + i * 8; const w = Math.sqrt(Math.max(0, 46 * 46 - (y - 108) ** 2)) * 2; g.fillRect(W / 2 - w / 2, y, w, 5 - i * 0.4); }
    // bit e bug
    for (const o of items) {
      if (o.y < 18) continue;
      if (o.bug) {
        const k = Math.floor(t * 6 + o.wob) % 2;
        g.fillStyle = COL.bug;
        g.fillRect(o.x - 6, o.y - 4, 12, 8); g.fillRect(o.x - 8 - k, o.y - 6, 3, 3); g.fillRect(o.x + 5 + k, o.y - 6, 3, 3);
        g.fillRect(o.x - 8, o.y + 3 + k, 3, 3); g.fillRect(o.x + 5, o.y + 3 + k, 3, 3);
        g.fillStyle = '#05051a'; g.fillRect(o.x - 3, o.y - 2, 2, 2); g.fillRect(o.x + 1, o.y - 2, 2, 2);
      } else {
        g.fillStyle = o.d === '1' ? COL.bit1 : COL.bit0;
        g.font = font(10); g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(o.d, o.x, o.y);
      }
    }
    // laser
    if (laser > 0) {
      g.fillStyle = COL.laser; g.globalAlpha = power * (laser / 0.12);
      g.fillRect(laserX - 2, 18, 4, H - 40);
      g.globalAlpha = power;
    }
    for (const tr of trail) { g.globalAlpha = power * tr.life * 3; g.fillStyle = COL.ship; g.fillRect(tr.x - 20, H - 22, 40, 6); }
    g.globalAlpha = power;
    g.fillStyle = flash > 0 && Math.floor(t * 20) % 2 ? COL.bug : COL.ship;
    g.fillRect(x - 22, H - 22, 44, 6); g.fillRect(x - 3, H - 27, 6, 5);
    for (const p of parts) { g.fillStyle = p.c; g.globalAlpha = power * Math.min(1, p.life * 3); g.fillRect(p.x - 2, p.y - 2, 4, 4); }
    g.globalAlpha = power;
    // barra in alto
    g.fillStyle = 'rgba(5,5,26,.9)'; g.fillRect(0, 0, W, 18);
    g.font = font(8); g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillStyle = '#eef0ff';
    g.fillText(`1UP ${String(score).padStart(6, '0')}`, 8, 10);
    g.textAlign = 'right';
    if (combo > 1) { g.fillStyle = COL.ship; g.fillText(`x${combo}`, W - 8, 10); } else { g.fillStyle = '#5dff9b'; g.fillText('MAYPAD32', W - 8, 10); }
    if (!playing() && Math.floor(t * 2) % 2 === 0) {
      g.textAlign = 'center'; g.font = font(13);
      g.fillStyle = '#000'; g.fillText('PRESS A', W / 2 + 2, 44);
      g.fillStyle = COL.ship; g.fillText('PRESS A', W / 2, 42);
    }
    g.globalAlpha = 1;
    g.fillStyle = 'rgba(0,0,0,.18)';
    for (let y = 0; y < H; y += 3) g.fillRect(0, y, W, 1);
    g.restore();
    return true;
  }

  return {
    canvas: c,
    draw,
    fire,
    dash,
    setDir: (d) => { dir = d; if (d) idle = 0; },
    setPower: (v) => { power = v; },
    get score() { return score; },
    get playing() { return playing(); },
  };
}
