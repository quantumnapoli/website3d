// Extra dell'esperienza: fantasma del giro migliore, obiettivi sbloccabili, modalità foto, linee di velocità,
// sterzo inclinando il telefono, qualità adattiva. Ognuno è indipendente: main.js li chiama nei punti giusti.
import * as THREE from 'three';

const GHOST_KEY = 'twobuttons-race-ghost-v1';
const ACH_KEY = 'twobuttons-race-achievements';

// ---------------------------------------------------------------------------------------------
// Fantasma: registra il giro (20 campioni al secondo); il giro più veloce torna in pista come auto trasparente
// ---------------------------------------------------------------------------------------------
export function createGhost(scene, { loadModel, createCar }) {
  let best = null;
  try { best = JSON.parse(localStorage.getItem(GHOST_KEY) || 'null'); } catch (e) { best = null; }
  const rec = { on: false, t0: 0, last: -1, pts: [] };
  let vis = null, visKey = '';
  const mat = new THREE.MeshStandardMaterial({ color: '#9fb4ff', emissive: '#2438d9', emissiveIntensity: 0.6, transparent: true, opacity: 0.32, depthWrite: false, roughness: 0.4 });

  async function ensureVis(key) {
    if (vis && visKey === key) return;
    if (vis) { scene.remove(vis.group); vis = null; }
    visKey = key;
    const tpl = await loadModel(key);
    if (visKey !== key) return;
    vis = createCar(scene, tpl, key, {});
    vis.group.traverse((o) => {
      if (o.isMesh) { o.material = mat; o.renderOrder = 3; o.castShadow = false; }
      if (o.isSprite || (o.isMesh && o.geometry && o.geometry.type === 'PlaneGeometry')) o.visible = false;
    });
    vis.group.visible = false;
  }
  return {
    get best() { return best; },
    /** inizio di un giro: t = tempo di gara */
    lapStart(t) { rec.on = true; rec.t0 = t; rec.last = -1; rec.pts = []; },
    stop() { rec.on = false; if (vis) vis.group.visible = false; },
    sample(t, c) {
      if (!rec.on) return;
      const lt = t - rec.t0;
      if (lt - rec.last < 0.05) return;
      rec.last = lt;
      rec.pts.push(+lt.toFixed(2), +c.x.toFixed(2), +c.z.toFixed(2), +(c.h + c.drift).toFixed(3), +(c.y || 0).toFixed(2));
    },
    /** giro chiuso: se è il migliore diventa il nuovo fantasma. Restituisce il distacco dal precedente migliore */
    lapDone(time, carKey) {
      const prev = best ? best.time : Infinity;
      if (rec.pts.length > 40 && time < prev) {
        best = { time, car: carKey, pts: rec.pts.slice() };
        try { localStorage.setItem(GHOST_KEY, JSON.stringify(best)); } catch (e) { /* spazio finito */ }
      }
      return isFinite(prev) ? time - prev : null;
    },
    /** posizione del fantasma al tempo di giro lt */
    update(lt, show) {
      if (!best || !show) { if (vis) vis.group.visible = false; return; }
      ensureVis(best.car);
      if (!vis) return;
      const P = best.pts, n = P.length / 5;
      if (lt > P[(n - 1) * 5]) { vis.group.visible = false; return; }
      let lo = 0, hi = n - 1;
      while (hi - lo > 1) { const m = (lo + hi) >> 1; if (P[m * 5] <= lt) lo = m; else hi = m; }
      const a = lo * 5, b = hi * 5;
      const f = P[b] > P[a] ? Math.min(1, Math.max(0, (lt - P[a]) / (P[b] - P[a]))) : 0;
      let dh = P[b + 3] - P[a + 3]; dh = Math.atan2(Math.sin(dh), Math.cos(dh));
      vis.group.position.set(P[a + 1] + (P[b + 1] - P[a + 1]) * f, P[a + 4] + (P[b + 4] - P[a + 4]) * f, P[a + 2] + (P[b + 2] - P[a + 2]) * f);
      vis.group.rotation.set(0, P[a + 3] + dh * f, 0);
      vis.group.visible = true;
    },
  };
}

// ---------------------------------------------------------------------------------------------
// Obiettivi: si sbloccano una volta sola per dispositivo, con una notifica in alto a destra
// ---------------------------------------------------------------------------------------------
export const ACHIEVEMENTS = {
  firstWin: ['First win', 'Beat the computer'],
  airtime: ['Airtime', 'More than 1.5 s in the air'],
  totaled: ['Totaled', 'Wreck your car (it happens)'],
  survivor: ['Survivor', 'Finish a race at over 80% damage'],
  ton: ['Top speed', 'Hit 250 km/h'],
  hotfixer: ['Hotfixer', 'Repair your car with a Hotfix'],
  sniper: ['Sniper', 'Hit a rival with a missile'],
  pitcrew: ['Pit crew', 'Get repaired in the pit lane'],
  cleanLap: ['Clean lap', 'A full lap without a scratch'],
  world: ['On the board', 'Post a lap to the world leaderboard'],
  photo: ['Photographer', 'Save a photo in photo mode'],
  explorer: ['Car collector', 'Drive 4 different cars'],
};
export function createAchievements(el) {
  let got = {};
  try { got = JSON.parse(localStorage.getItem(ACH_KEY) || '{}'); } catch (e) { got = {}; }
  const queue = [];
  let busy = false;
  const next = () => {
    if (busy || !queue.length) return;
    busy = true;
    const [name, desc] = ACHIEVEMENTS[queue.shift()];
    el.querySelector('.js-ach-name').textContent = name;
    el.querySelector('.js-ach-desc').textContent = desc;
    el.hidden = false;
    el.classList.remove('is-in'); void el.offsetWidth; el.classList.add('is-in');
    setTimeout(() => { el.classList.remove('is-in'); setTimeout(() => { el.hidden = true; busy = false; next(); }, 350); }, 2600);
  };
  return {
    get count() { return Object.keys(got).length; },
    has: (k) => !!got[k],
    unlock(k) {
      if (got[k] || !ACHIEVEMENTS[k]) return false;
      got[k] = Date.now();
      try { localStorage.setItem(ACH_KEY, JSON.stringify(got)); } catch (e) { /* niente */ }
      queue.push(k); next();
      return true;
    },
    /** contatore persistente (auto diverse guidate) */
    bump(set, v) {
      const key = `twobuttons-race-${set}`;
      let a = [];
      try { a = JSON.parse(localStorage.getItem(key) || '[]'); } catch (e) { a = []; }
      if (!a.includes(v)) { a.push(v); try { localStorage.setItem(key, JSON.stringify(a)); } catch (e) { /* niente */ } }
      return a.length;
    },
  };
}

// ---------------------------------------------------------------------------------------------
// Sterzo inclinando il telefono (giroscopio). Su iPhone serve il permesso, chiesto al tocco del pulsante.
// ---------------------------------------------------------------------------------------------
export function createTilt() {
  const st = { on: false, steer: 0, zero: null };
  const onOri = (e) => {
    // in orizzontale l'inclinazione utile è beta, in verticale gamma
    const land = Math.abs(window.orientation || (screen.orientation && screen.orientation.angle) || 0) === 90;
    let v = land ? e.beta : e.gamma;
    if (v == null) return;
    const angle = (screen.orientation && screen.orientation.angle) ?? window.orientation ?? 0;
    if (land && angle === 90) v = -v;
    if (st.zero === null) st.zero = v;
    st.steer = Math.max(-1, Math.min(1, -(v - st.zero) / 22));
  };
  return {
    get on() { return st.on; },
    get steer() { return st.steer; },
    async toggle() {
      if (st.on) { st.on = false; window.removeEventListener('deviceorientation', onOri); return false; }
      try {
        if (typeof DeviceOrientationEvent !== 'undefined' && DeviceOrientationEvent.requestPermission) {
          const r = await DeviceOrientationEvent.requestPermission();
          if (r !== 'granted') return false;
        }
      } catch (e) { return false; }
      st.zero = null; st.on = true;
      window.addEventListener('deviceorientation', onOri);
      return true;
    },
    recenter() { st.zero = null; },
  };
}

// ---------------------------------------------------------------------------------------------
// Qualità adattiva: se i fotogrammi sono lenti abbassa la risoluzione, se c'è margine la rialza
// ---------------------------------------------------------------------------------------------
export function createAdaptive(renderer, { min = 0.6, max = 1.5, steps = 3, onStep = () => {} } = {}) {
  // sotto la risoluzione minima si tolgono gli effetti, un gradino alla volta (onStep); non si torna indietro da soli
  let step = 0, bad = 0, acc = 0, n = 0, ratio = Math.min(max, window.devicePixelRatio || 1), cool = 0;
  return {
    get ratio() { return ratio; },
    /** qualità dalle impostazioni: limiti della risoluzione di rendering */
    get step() { return step; },
    setRange(lo, hi) { step = 0; min = lo; max = hi; ratio = Math.min(max, Math.max(min, ratio)); renderer.setPixelRatio(ratio); },
    frame(dtReal) {
      // un fotogramma lunghissimo è la scheda in secondo piano o un caricamento; sei di fila sono una scheda video in affanno
      if (dtReal > 0.25) { if (++bad < 6) return; dtReal = 0.25; } else bad = 0;
      acc += dtReal; n++; cool -= dtReal;
      if (acc < 2) return;
      const avg = acc / n; acc = 0; n = 0;
      if (cool > 0) return;
      let r = ratio;
      if (avg > 1 / 20 && step < steps) { step++; r = Math.max(min, ratio - 0.4); onStep(step); if (r !== ratio) { ratio = r; renderer.setPixelRatio(r); } cool = 1.5; return; }
      if (avg > 1 / 40 && ratio > min) r = Math.max(min, ratio - 0.2);
      else if (avg < 1 / 58 && ratio < Math.min(max, window.devicePixelRatio || 1)) r = Math.min(max, ratio + 0.1);
      else if (avg > 1 / 40 && step < steps) { step++; cool = 2.5; onStep(step); return; }
      if (r !== ratio) { ratio = r; renderer.setPixelRatio(r); cool = 3; }
    },
  };
}

/** foto: copia del canvas con il logo in basso a destra */
export function snapshot(canvas, logoImg) {
  const c = document.createElement('canvas');
  c.width = canvas.width; c.height = canvas.height;
  const g = c.getContext('2d');
  g.drawImage(canvas, 0, 0);
  if (logoImg && logoImg.naturalWidth) {
    const w = Math.round(c.width * 0.1), h = w * logoImg.naturalHeight / logoImg.naturalWidth;
    g.globalAlpha = 0.92; g.drawImage(logoImg, c.width - w - c.width * 0.025, c.height - h - c.width * 0.025, w, h);
  }
  return c.toDataURL('image/jpeg', 0.9);
}
