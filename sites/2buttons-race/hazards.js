// Imprevisti: la pista cambia durante la gara. Uno alla volta, annunciato qualche secondo prima.
// Ponte che si apre subito dopo la rampa (si passa solo saltando), ghiaccio, frana con massi sulla carreggiata,
// tratto che sparisce a intermittenza, tornado che attraversa la pista. Online li decide l'host.
import * as THREE from 'three';
import { ROAD_W, WALL_LAT, ZONES, pointAt } from './track-data.js';
import { crashKick } from './car-sim.js';

export const HAZARDS = {
  bridge: { label: 'Bridge opening: jump it!', s0: 559, s1: 579, dur: 16 },
  ice: { label: 'Ice on the track', s0: 690, s1: 850, dur: 16 },
  slide: { label: 'Landslide ahead', s: 990, dur: 18 },
  vanish: { label: 'The track is vanishing', s0: 1196, s1: 1228, dur: 15 },
  tornado: { label: 'Tornado!', s: 1500, dur: 14 },
};
const KINDS = Object.keys(HAZARDS);
const WARN = 2.5;

// nastro lungo la pista fra s0 e s1, largo da latA a latB, appena sopra l'asfalto
function ribbon(T, s0, s1, latA, latB, y = 0.03, step = 2) {
  const L = T.length, p = {}, q = {};
  const n = Math.max(1, Math.ceil(((s1 - s0 + L) % L) / step));
  const pos = [], uv = [], idx = [];
  for (let k = 0; k <= n; k++) {
    const s = s0 + ((s1 - s0 + L) % L) * k / n;
    pointAt(T, s, latA, p); pointAt(T, s, latB, q);
    pos.push(p.x, y, p.z, q.x, y, q.z);
    uv.push(0, k / n, 1, k / n);
    if (k < n) { const j = k * 2; idx.push(j, j + 1, j + 2, j + 1, j + 3, j + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

export function createHazards(scene, T, { smoke, onEvent = () => {} }) {
  const L = T.length;
  const group = new THREE.Group();
  scene.add(group);
  const p = {};
  const W = ROAD_W / 2 + 2.5;

  // ---- materiali condivisi ----
  const abyssTex = canvasTexture(256, 512, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, '#ffcf5a'); g.addColorStop(0.04, '#000000'); g.addColorStop(0.5, '#020206'); g.addColorStop(0.96, '#000000'); g.addColorStop(1, '#ffcf5a');
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    // strisce di pericolo sui bordi d'ingresso e d'uscita
    for (let k = 0; k < 16; k++) { x.fillStyle = k % 2 ? '#ffcf5a' : '#111'; x.fillRect(k * 16, 0, 16, 18); x.fillRect(k * 16, h - 18, 16, 18); }
  });
  const iceTex = canvasTexture(512, 512, (x, w, h) => {
    x.fillStyle = 'rgba(190, 230, 255, 0.55)'; x.fillRect(0, 0, w, h);
    for (let k = 0; k < 260; k++) {
      x.strokeStyle = `rgba(255,255,255,${0.15 + Math.random() * 0.35})`; x.lineWidth = 1 + Math.random() * 2;
      const a = Math.random() * w, b = Math.random() * h, l = 10 + Math.random() * 60, ang = Math.random() * Math.PI;
      x.beginPath(); x.moveTo(a, b); x.lineTo(a + Math.cos(ang) * l, b + Math.sin(ang) * l); x.stroke();
    }
  });
  iceTex.repeat.set(1, 12);
  const rockMat = new THREE.MeshStandardMaterial({ color: '#5b5249', roughness: 0.95, flatShading: true });
  const twisterTex = canvasTexture(256, 256, (x, w, h) => {
    x.fillStyle = 'rgba(0,0,0,0)'; x.clearRect(0, 0, w, h);
    for (let k = 0; k < 40; k++) {
      x.strokeStyle = `rgba(200,205,215,${0.1 + Math.random() * 0.35})`; x.lineWidth = 2 + Math.random() * 8;
      const y = Math.random() * h; x.beginPath(); x.moveTo(0, y); x.bezierCurveTo(w * 0.3, y - 30, w * 0.7, y + 30, w, y + (Math.random() - 0.5) * 20); x.stroke();
    }
  });
  twisterTex.repeat.set(2, 1);

  let active = null;      // { kind, t, objs, … }
  let nextT = 15, warnT = -1, pending = null;

  function clearZones() { ZONES.length = 0; }
  function stop() {
    if (!active) return;
    active.objs.forEach((o) => group.remove(o));
    clearZones();
    active = null;
  }

  function start(kind) {
    stop();
    const H = HAZARDS[kind];
    const a = { kind, t: 0, dur: H.dur, objs: [], zone: null, rocks: [] };
    const add = (o) => { group.add(o); a.objs.push(o); return o; };
    if (kind === 'bridge' || kind === 'vanish') {
      const m = add(new THREE.Mesh(ribbon(T, H.s0, H.s1, W, -W, 0.04, 1), new THREE.MeshBasicMaterial({ map: abyssTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })));
      m.renderOrder = 2;
      a.abyss = m;
      a.zone = { s0: H.s0, s1: H.s1, gap: false };
      // lampeggianti ai lati
      for (const side of [1, -1]) for (const s of [H.s0, H.s1]) {
        pointAt(T, s, side * (W + 0.8), p);
        const post = add(new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 1.6, 8), new THREE.MeshStandardMaterial({ color: '#222' })));
        post.position.set(p.x, 0.8, p.z);
        const lamp = add(new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 8), new THREE.MeshBasicMaterial({ color: '#ffb000' })));
        lamp.position.set(p.x, 1.75, p.z);
        (a.lamps ||= []).push(lamp);
      }
    }
    if (kind === 'ice') {
      const m = add(new THREE.Mesh(ribbon(T, H.s0, H.s1, ROAD_W / 2 + 1, -ROAD_W / 2 - 1, 0.035, 3), new THREE.MeshStandardMaterial({ map: iceTex, transparent: true, opacity: 0, roughness: 0.05, metalness: 0.3, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })));
      m.renderOrder = 2;
      a.ice = m;
      a.zone = { s0: H.s0, s1: H.s1, grip: 1 };
    }
    if (kind === 'slide') {
      // massi su metà carreggiata (a caso), cadono dall'alto
      const side = Math.random() < 0.5 ? 1 : -1;
      for (let k = 0; k < 8; k++) {
        const r = 0.9 + Math.random() * 1.3;
        const s = H.s + k * 4.5 + Math.random() * 3, lat = side * (1 + Math.random() * (ROAD_W / 2 - 0.5));
        pointAt(T, s, lat, p);
        const m = add(new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), rockMat));
        m.position.set(p.x, 22 + k * 3, p.z);
        m.rotation.set(Math.random() * 3, Math.random() * 3, 0);
        a.rocks.push({ m, x: p.x, z: p.z, r, vy: 0, landed: false, s, lat });
      }
    }
    if (kind === 'tornado') {
      const tw = new THREE.Group();
      for (let k = 0; k < 5; k++) {
        const h = 6, r0 = 1.2 + k * 1.3, r1 = 2.2 + k * 1.6;
        const cone = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, h, 24, 1, true), new THREE.MeshBasicMaterial({ map: twisterTex, transparent: true, opacity: 0.55 - k * 0.05, side: THREE.DoubleSide, depthWrite: false }));
        cone.position.y = h * k + h / 2;
        tw.add(cone);
      }
      add(tw);
      a.twister = tw;
      a.lat = -WALL_LAT - 10; a.dir = 1;
    }
    if (a.zone) ZONES.push(a.zone);
    active = a;
  }

  const tmp = new THREE.Vector3();
  return {
    group,
    get active() { return active && active.kind; },
    get state() { return active; },
    /** tratto interessato (annunciato o in corso), per la minimappa */
    get span() {
      const kind = pending || (active && active.kind);
      if (!kind) return null;
      const H = HAZARDS[kind];
      return H.s0 !== undefined ? { s0: H.s0, s1: H.s1, warn: !!pending } : { s0: H.s - 15, s1: H.s + 40, warn: !!pending };
    },
    /** l'host (o il gioco in locale) annuncia un imprevisto */
    announce(kind) { pending = kind; warnT = WARN; onEvent({ type: 'warn', kind, label: HAZARDS[kind].label }); },
    reset() { stop(); pending = null; warnT = -1; nextT = 14 + Math.random() * 6; },
    update(dt, t, players, { racing, auto }) {
      // programma: un imprevisto ogni 20-30 s (online lo sceglie solo l'host: auto = false per l'ospite)
      if (racing && auto && !active && !pending) {
        nextT -= dt;
        if (nextT <= 0) {
          const kind = KINDS[Math.floor(Math.random() * KINDS.length)];
          this.announce(kind);
          onEvent({ type: 'schedule', kind });
        }
      }
      if (pending) {
        warnT -= dt;
        if (warnT <= 0) { start(pending); pending = null; nextT = 20 + Math.random() * 10; }
      }
      if (!active) return;
      const a = active;
      a.t += dt;
      const fadeIn = Math.min(1, a.t / 1.2), fadeOut = Math.min(1, (a.dur - a.t) / 1.2);
      const k = Math.max(0, Math.min(fadeIn, fadeOut));
      if (a.lamps) a.lamps.forEach((l, i) => { l.visible = Math.sin(t * 9 + i) > 0; });
      if (a.kind === 'bridge') {
        // il buco si apre dal centro verso i bordi, come due ante
        a.abyss.material.opacity = k;
        a.zone.gap = k > 0.6;
      }
      if (a.kind === 'vanish') {
        // a intermittenza: 3 s c'è, 2,5 s no (con un tremolio prima di sparire)
        const ph = (a.t % 5.5);
        const gone = ph > 3 && a.t < a.dur - 1;
        const flick = ph > 2.4 && ph <= 3 ? (Math.sin(t * 40) > 0 ? 1 : 0.2) : (gone ? 1 : 0);
        a.abyss.material.opacity = flick;
        a.zone.gap = gone;
      }
      if (a.kind === 'ice') {
        a.ice.material.opacity = 0.85 * k;
        a.zone.grip = 1 - 0.72 * k;
      }
      if (a.kind === 'slide') {
        for (const r of a.rocks) {
          if (!r.landed) {
            r.vy -= 22 * dt; r.m.position.y += r.vy * dt; r.m.rotation.x += dt * 3;
            if (r.m.position.y <= r.r * 0.6) {
              r.m.position.y = r.r * 0.6; r.landed = true;
              for (let j = 0; j < 4; j++) smoke.emit(r.m.position, { size: 1.6, grow: 2.2, life: 1.8, alpha: 0.3, color: '#7b6a55', vel: [(Math.random() - 0.5) * 4, 1.5, (Math.random() - 0.5) * 4] });
              onEvent({ type: 'rock' });
            }
          }
          if (a.t > a.dur - 1.2) r.m.position.y -= dt * 3;   // alla fine sprofondano
        }
        // urti con i massi (solo per le auto di questo browser)
        for (const pl of players) {
          if (pl.kind === 'remote') continue;
          const c = pl.sim;
          for (const r of a.rocks) {
            if (!r.landed) continue;
            const dx = c.x - r.x, dz = c.z - r.z, d = Math.hypot(dx, dz), min = r.r + 1.1;
            if (d < min && c.y < r.r * 1.2) {
              c.x += dx / d * (min - d); c.z += dz / d * (min - d);
              if (Math.abs(c.v) > 8) {
                const fx = Math.cos(c.h), fz = -Math.sin(c.h);
                c.impact = { x: 2, y: 0.5, z: ((dx * -fz + dz * fx) / d) * -0.8, str: Math.min(1, Math.abs(c.v) / 30) };
                crashKick(c, Math.min(0.7, Math.abs(c.v) / 45), Math.random() < 0.5 ? 1 : -1);
                c.hitWall = Math.max(c.hitWall, 0.8);
              }
              c.v *= 0.5;
            }
          }
        }
      }
      if (a.kind === 'tornado') {
        const H = HAZARDS.tornado;
        // attraversa la pista avanti e indietro
        a.lat += a.dir * dt * 7;
        if (Math.abs(a.lat) > WALL_LAT + 8) a.dir *= -1;
        pointAt(T, H.s, a.lat, p);
        a.twister.position.set(p.x, 0, p.z);
        a.twister.rotation.y += dt * 4;
        a.twister.scale.setScalar(0.2 + 0.8 * k);
        a.twister.children.forEach((c, i) => { c.material.map.offset.x += dt * (0.6 + i * 0.1); });
        if (Math.random() < 0.8) smoke.emit(tmp.set(p.x + (Math.random() - 0.5) * 6, 0.5, p.z + (Math.random() - 0.5) * 6), { size: 1.2, grow: 1.5, life: 1.2, alpha: 0.25, color: '#8f8a80', vel: [(Math.random() - 0.5) * 8, 6, (Math.random() - 0.5) * 8] });
        for (const pl of players) {
          if (pl.kind === 'remote') continue;
          const c = pl.sim;
          const dx = c.x - p.x, dz = c.z - p.z, d = Math.hypot(dx, dz);
          if (d < 16 && k > 0.5) {
            const f = (1 - d / 16);
            // vortice: spinta tangente e verso l'esterno, l'auto gira e si solleva
            c.pushX += (-dz / d * 9 + dx / d * 4) * f * dt * 3;
            c.pushZ += (dx / d * 9 + dz / d * 4) * f * dt * 3;
            c.spinV += f * dt * 5;
            if (d < 6 && !c.air && c.shield <= 0) { c.vy = 4 + f * 4; c.air = true; c.y += 0.05; }
          }
        }
      }
      if (a.t >= a.dur) { stop(); onEvent({ type: 'end' }); }
    },
  };
}
