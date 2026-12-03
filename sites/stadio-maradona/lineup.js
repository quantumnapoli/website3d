// Formazione del giorno: editor (modulo, undici titolari, panchina), schieramento delle figurine sul prato
// e presentazione dello speaker ("Con il numero 8… Scott!" e la curva che risponde col cognome).
// La formazione vive in localStorage e nel link (#xi=433:1,17,…;p=12,14,…), così si può condividere.
// Le voci sono in media/audio/formazione.mp3, una sola traccia con tutte le clip (indice in formazione.json).
import * as THREE from 'three';

/* ---------- moduli ----------
 * u = profondità da 0 (propria porta) a 1 (metà campo); v = -1..1 da sinistra a destra di chi attacca.
 * L'ordine delle caselle è sempre portiere → difesa → centrocampo → attacco. */
const GK = [0.06, 0];
export const MODULI = {
  '433': { label: '4-3-3', slots: [GK, [0.3, -0.75], [0.26, -0.27], [0.26, 0.27], [0.3, 0.75], [0.52, -0.45], [0.48, 0], [0.52, 0.45], [0.8, -0.7], [0.86, 0], [0.8, 0.7]] },
  '4231': { label: '4-2-3-1', slots: [GK, [0.3, -0.75], [0.26, -0.27], [0.26, 0.27], [0.3, 0.75], [0.46, -0.25], [0.46, 0.25], [0.66, -0.65], [0.68, 0], [0.66, 0.65], [0.87, 0]] },
  '352': { label: '3-5-2', slots: [GK, [0.27, -0.5], [0.25, 0], [0.27, 0.5], [0.55, -0.85], [0.5, -0.4], [0.46, 0], [0.5, 0.4], [0.55, 0.85], [0.83, -0.25], [0.83, 0.25]] },
  '442': { label: '4-4-2', slots: [GK, [0.3, -0.75], [0.26, -0.27], [0.26, 0.27], [0.3, 0.75], [0.52, -0.75], [0.5, -0.25], [0.5, 0.25], [0.52, 0.75], [0.83, -0.25], [0.83, 0.25]] },
  '3421': { label: '3-4-2-1', slots: [GK, [0.27, -0.5], [0.25, 0], [0.27, 0.5], [0.52, -0.8], [0.48, -0.25], [0.48, 0.25], [0.52, 0.8], [0.7, -0.35], [0.7, 0.35], [0.87, 0]] },
};
// formazione di esempio, NON ufficiale: serve solo a riempire il campo la prima volta
const ESEMPIO = { mod: '433', xi: [1, 17, 4, 13, 22, 8, 68, 11, 7, 19, 21] };
const BENCH_MAX = 12;
const ORDER = { POR: 0, DIF: 1, CEN: 2, ATT: 3 };
const KEY = 'casa-azzurra:xi';

const HALF = 105 / 2, HALF_W = 34;
/** casella → coordinate sul prato (metà campo verso la Curva A, si attacca verso +x) */
const toWorld = ([u, v]) => ({ x: -HALF + 2 + u * (HALF - 4), z: v * (HALF_W - 8) });

export function createLineup({ roster, squad, sound, camera, paint = () => {}, onStart = () => {}, onEnd = () => {} }) {
  const byNum = new Map(roster.map((p) => [p.numero, p]));
  const sorted = [...roster].sort((a, b) => ORDER[a.ruolo] - ORDER[b.ruolo] || a.numero - b.numero);
  const state = { mod: ESEMPIO.mod, xi: [...ESEMPIO.xi], bench: [], custom: false };
  let arranged = false;

  /* ---------- stato: validazione, salvataggio, link ---------- */
  function fixBench() {
    const xi = new Set(state.xi);
    state.bench = state.bench.filter((n) => byNum.has(n) && !xi.has(n)).slice(0, BENCH_MAX);
    // senza una panchina scelta: i primi dodici della rosa che non giocano, portieri compresi
    if (!state.bench.length) state.bench = sorted.filter((p) => !xi.has(p.numero)).slice(0, BENCH_MAX).map((p) => p.numero);
  }
  function valid(mod, xi) {
    return MODULI[mod] && Array.isArray(xi) && xi.length === 11 && new Set(xi).size === 11 && xi.every((n) => byNum.has(n));
  }
  function load(src) {
    if (!src || !valid(src.mod, src.xi)) return false;
    state.mod = src.mod; state.xi = [...src.xi]; state.bench = Array.isArray(src.bench) ? [...src.bench] : []; state.custom = !!src.custom;
    fixBench();
    return true;
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* memoria non disponibile: resta nel link */ }
  }
  /** #xi=433:1,17,4,…;p=12,14,… */
  function toHash() { return `xi=${state.mod}:${state.xi.join(',')};p=${state.bench.join(',')}`; }
  function fromHash(h) {
    const m = /(?:^|[#&])xi=(\d{3,4}):([\d,]+)(?:;p=([\d,]*))?/.exec(h || '');
    if (!m) return false;
    const nums = (s) => (s ? s.split(',').filter(Boolean).map(Number) : []);
    return load({ mod: m[1], xi: nums(m[2]), bench: nums(m[3]), custom: true });
  }
  function shareUrl() { return `${location.origin}${location.pathname}#${toHash()}`; }
  let fromLink = fromHash(location.hash);
  if (!fromLink) {
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { saved = null; }
    if (!load(saved)) fixBench();
  }

  /* ---------- schieramento sul prato ---------- */
  function positions() {
    const map = {};
    MODULI[state.mod].slots.forEach((s, i) => { const w = toWorld(s); map[state.xi[i]] = { x: w.x, z: w.z, s: 2.2 }; });
    // panchina: fila ordinata lungo la linea laterale dal lato tribune, davanti alle panchine vere
    const n = state.bench.length;
    state.bench.forEach((num, i) => { map[num] = { x: -HALF * 0.55 + (i - (n - 1) / 2) * 2.1, z: HALF_W - 4.5, s: 0.95 }; });
    // chi è in tribuna resta fuori dal campo, dietro la porta della Curva B: non si vede durante la presentazione
    sorted.forEach((p) => { if (!map[p.numero]) map[p.numero] = { x: HALF + 7 + (p.numero % 4) * 1.6, z: -6 + (p.numero % 7) * 2, s: 0.0001 }; });
    return map;
  }
  function deploy(dur = 1.8) { squad.arrange(positions(), dur); arranged = true; }
  function undeploy(dur = 1.4) { squad.arrange(null, dur); squad.highlight(null); arranged = false; }

  /* ---------- camera della presentazione ---------- */
  const cam = { eye: new THREE.Vector3(), look: new THREE.Vector3(), fov: 50, k: 1.6 };
  const curLook = new THREE.Vector3(), dir = new THREE.Vector3();
  function shot(eye, look, fov = null, k = 1.6) {
    cam.eye.copy(eye); cam.look.copy(look); if (fov) cam.fov = fov; cam.k = k;
  }
  const portrait = () => camera.aspect < 1;
  const overview = () => shot(new THREE.Vector3(-8, portrait() ? 34 : 24, portrait() ? 48 : 44), new THREE.Vector3(-28, 0, 0), portrait() ? 70 : 48, 0.9);
  function playerShot(num) {
    const c = positions()[num];
    // di tre quarti dal lato della tribuna, un po' più indietro in verticale
    const back = portrait() ? 13 : 9;
    shot(new THREE.Vector3(c.x - back * 0.55, 3.2, c.z + back), new THREE.Vector3(c.x, 2.6, c.z), portrait() ? 64 : 42, 2.2);
  }
  const benchShot = () => shot(new THREE.Vector3(-HALF * 0.55, portrait() ? 5 : 3.6, HALF_W + (portrait() ? 18 : 10)), new THREE.Vector3(-HALF * 0.55, 1.2, HALF_W - 4.5), portrait() ? 74 : 56, 1.4);

  /* ---------- presentazione ---------- */
  let active = false, run = 0, timers = [], sprite = null, clips = null;
  const call = document.getElementById('call');
  const wait = (ms, id) => new Promise((res) => { timers.push(setTimeout(() => res(id === run), ms)); });
  function caption(num, title, sub = '') {
    if (!call) return;
    call.innerHTML = num != null ? `<em>${num}</em><b>${title}</b>${sub ? `<span>${sub}</span>` : ''}` : `<b>${title}</b>${sub ? `<span>${sub}</span>` : ''}`;
    call.classList.remove('is-on'); void call.offsetWidth; call.classList.add('is-on');
  }
  /** suona la clip (se c'è) e restituisce quanto dura, in ms */
  function say(id, fallback, opts) {
    const c = clips && clips[id];
    if (c && sprite) { sound.clip(sprite, c[0], c[1], opts); return c[1] * 1000; }
    return fallback;
  }
  async function present() {
    if (active) stop(false);
    active = true;
    const id = ++run;
    onStart();
    if (!sound.on) sound.toggle(); // la presentazione è fatta di voci: si accende l'audio (il pulsante Suono lo spegne)
    if (!clips) {
      try {
        const [j, buf] = await Promise.all([fetch('media/audio/formazione.json').then((r) => r.json()), sound.loadSprite('media/audio/formazione.mp3')]);
        clips = j.clip; sprite = buf;
      } catch { clips = {}; }
      if (id !== run) return;
    }
    deploy(1.6);
    overview();
    caption(null, 'Formazione del giorno', `${MODULI[state.mod].label}${state.custom ? '' : ' · esempio, non ufficiale'}`);
    paint('Formazione', MODULI[state.mod].label);
    sound.roar(0.5, 4);
    if (!(await wait(1500, id))) return;
    if (!(await wait(say('benvenuto', 4200, { gain: 1.5 }) + 300, id))) return;
    for (let i = 0; i < 11; i++) {
      const p = byNum.get(state.xi[i]);
      playerShot(p.numero);
      squad.highlight(p.numero);
      caption(p.numero, p.cognome, [p.nome, ROLE_IT[p.ruolo]].filter(Boolean).join(' · '));
      paint(`${p.numero} ${p.cognome}`, ROLE_IT[p.ruolo]);
      if (!(await wait(700, id))) return;
      const d = say(`a${p.numero}`, 1700, { gain: 1.5 });
      if (!(await wait(d - 120, id))) return;
      // la curva risponde: coro col cognome e boato
      const dc = say(`c${p.numero}`, 1200, { gain: 1.25, duck: false });
      sound.roar(0.75, 2.2);
      if (!(await wait(dc + 450, id))) return;
    }
    squad.highlight(null);
    benchShot();
    caption(null, 'A disposizione', `${state.bench.length} in panchina`);
    paint('Panchina', `${state.bench.length} giocatori`);
    if (!(await wait(1200, id))) return;
    if (!(await wait(say('panchina', 2600, { gain: 1.5 }) + 200, id))) return;
    for (const num of state.bench) {
      const p = byNum.get(num);
      squad.highlight(num);
      caption(num, p.cognome, ROLE_IT[p.ruolo]);
      // in panchina solo il coro, più veloce
      const dc = say(`c${num}`, 900, { gain: 1.1, duck: false });
      if (!(await wait(Math.max(dc, 800) + 150, id))) return;
    }
    squad.highlight(null);
    overview();
    caption(null, 'Forza Napoli', 'Sempre');
    paint('Forza Napoli', 'Sempre');
    if (!(await wait(900, id))) return;
    const df = say('forza', 2200, { gain: 1.6 });
    sound.roar(1, 7);
    if (!(await wait(df + 1800, id))) return;
    stop(true);
  }
  /** ferma la presentazione; finished = arrivata in fondo */
  function stop(finished = false) {
    if (!active) return;
    active = false; run++;
    timers.forEach(clearTimeout); timers = [];
    squad.highlight(null);
    if (call) call.classList.remove('is-on');
    onEnd(finished);
  }
  function update(dt) {
    if (!active) return;
    const a = 1 - Math.exp(-dt * cam.k);
    camera.position.lerp(cam.eye, a);
    camera.getWorldDirection(dir);
    curLook.copy(camera.position).addScaledVector(dir, camera.position.distanceTo(cam.look));
    curLook.lerp(cam.look, a);
    camera.lookAt(curLook);
    if (Math.abs(camera.fov - cam.fov) > 0.05) { camera.fov += (cam.fov - camera.fov) * a; camera.updateProjectionMatrix(); }
  }

  /* ---------- editor ---------- */
  const pop = document.getElementById('xipop');
  let pick = -1; // casella selezionata nel mini campo
  function renderEditor() {
    if (!pop) return;
    const mods = Object.entries(MODULI).map(([k, m]) => `<button type="button" class="mini${k === state.mod ? ' mini--on' : ''}" data-mod="${k}" aria-pressed="${k === state.mod}">${m.label}</button>`).join('');
    const slots = MODULI[state.mod].slots.map(([u, v], i) => {
      const p = byNum.get(state.xi[i]);
      return `<button type="button" class="xi__slot${i === pick ? ' is-pick' : ''}" data-slot="${i}" style="left:${((v + 1) / 2) * 84 + 8}%;top:${(1 - (u - 0.06) / 0.81) * 76 + 12}%" aria-pressed="${i === pick}" aria-label="${p.numero} ${p.cognome}, tocca per cambiarlo"><em>${p.numero}</em><span>${p.cognome}</span></button>`;
    }).join('');
    const xi = new Set(state.xi), bench = new Set(state.bench);
    const list = sorted.map((p) => {
      const tag = xi.has(p.numero) ? 'campo' : bench.has(p.numero) ? 'panchina' : 'tribuna';
      return `<li><button type="button" class="xi__p is-${tag}" data-num="${p.numero}"><em>${p.numero}</em><span>${p.cognome}</span><small>${tag}</small></button></li>`;
    }).join('');
    pop.querySelector('.xi__mods').innerHTML = mods;
    pop.querySelector('.xi__pitch').innerHTML = slots;
    pop.querySelector('.xi__list').innerHTML = list;
    pop.querySelector('.xi__note').textContent = pick >= 0
      ? `Scegli chi gioca al posto di ${byNum.get(state.xi[pick]).cognome}.`
      : state.custom ? `Panchina: ${state.bench.length} su ${BENCH_MAX}. Tocca un giocatore fuori dal campo per spostarlo tra panchina e tribuna.` : 'Formazione di esempio, non ufficiale: tocca un giocatore sul campo per cambiarlo.';
  }
  function changed() {
    state.custom = true; fixBench(); save(); renderEditor();
    if (arranged) deploy(1.2);
  }
  if (pop) {
    pop.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.mod) { state.mod = b.dataset.mod; pick = -1; changed(); return; }
      if (b.dataset.slot) { const i = +b.dataset.slot; pick = pick === i ? -1 : i; renderEditor(); return; }
      if (b.dataset.num) {
        const n = +b.dataset.num;
        if (pick >= 0) {
          const j = state.xi.indexOf(n);
          if (j >= 0) [state.xi[pick], state.xi[j]] = [state.xi[j], state.xi[pick]]; // scambio di posto tra titolari
          else { const out = state.xi[pick]; state.xi[pick] = n; state.bench = state.bench.map((x) => (x === n ? out : x)); }
          pick = -1; changed();
        } else if (!state.xi.includes(n)) {
          if (state.bench.includes(n)) state.bench = state.bench.filter((x) => x !== n);
          else if (state.bench.length < BENCH_MAX) state.bench.push(n);
          state.custom = true;
          // una panchina vuota si riempirebbe da sola: ne resta almeno uno
          if (!state.bench.length) state.bench.push(n);
          save(); renderEditor(); if (arranged) deploy(1.2);
        }
      }
    });
    renderEditor();
  }

  return {
    state, present, stop, update, deploy, undeploy, renderEditor, shareUrl, toHash, fromLink,
    get active() { return active; }, get arranged() { return arranged; },
    clearLinkFlag() { fromLink = false; },
  };
}

const ROLE_IT = { POR: 'Portiere', DIF: 'Difensore', CEN: 'Centrocampista', ATT: 'Attaccante' };
