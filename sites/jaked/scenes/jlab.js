// 02 — J-LAB · INSIDE THE SECOND SKIN
// Ambiente 3D navigabile in due "scale": il costume (anatomia) e la trama (fibre instanziate, gocce, elasticità).
// Lo scroll guida le fasi A-E; ENTER THE LAB passa all'esplorazione libera (rotazione, zoom, hotspot, modalità).
import * as THREE from 'three';
import { studioEnv, projectTo, declutterHotspots, isMobile, isTouch, reducedMotion, disposeTree } from '../lib/gl.js';
import { buildSuit } from '../models/suit.js';
import { buildWeave } from '../models/weave.js';

const gsap = window.gsap;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ph = (p, a, b) => clamp((p - a) / (b - a));
const ease = (t) => t * t * (3 - 2 * t);
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
/** interpolazione morbida tra chiavi [p, valore] ordinate */
function keys(p, k) {
  if (p <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++) if (p <= k[i][0]) { const t = ease((p - k[i - 1][0]) / (k[i][0] - k[i - 1][0])); return k[i - 1][1] + (k[i][1] - k[i - 1][1]) * t; }
  return k[k.length - 1][1];
}

function lights(scene, strength = 1) {
  scene.add(new THREE.HemisphereLight(0x8fb4ff, 0x05070b, 0.35 * strength));
  const key = new THREE.DirectionalLight(0xcfe2ff, 2.4 * strength); key.position.set(-3, 4, 4); scene.add(key);
  const rim = new THREE.DirectionalLight(0xF36B10, 3.2 * strength); rim.position.set(4, 1.5, -3); scene.add(rim);
  const fill = new THREE.DirectionalLight(0x35D9FF, 0.9 * strength); fill.position.set(-4, -1, -2); scene.add(fill);
  return { key, rim, fill };
}

export function mountJLab(gl, { section, lang }) {
  const env = studioEnv(gl.renderer);
  const detail = isMobile ? 0.6 : 1;

  // ---------- scala 1: il costume ----------
  const suitScene = new THREE.Scene();
  suitScene.environment = env;
  lights(suitScene);
  const suitCam = new THREE.PerspectiveCamera(30, 1, 0.01, 60);
  const suit = buildSuit('kneeskin', { color: '#16213a', accent: '#F36B10', texture: 'solid', detail });
  const pivot = new THREE.Group();
  pivot.add(suit.group);
  suitScene.add(pivot);
  suit.setDissolveEdge(0x35D9FF);

  // ---------- scala 2: la trama ----------
  const weaveScene = new THREE.Scene();
  weaveScene.environment = env;
  lights(weaveScene, 1.05);
  const weaveCam = new THREE.PerspectiveCamera(34, 1, 0.01, 60);
  const weave = buildWeave({ n: isMobile ? 10 : 14, pitch: 0.18, detail });
  const wRoot = new THREE.Group();
  wRoot.add(weave.group);
  weaveScene.add(wRoot);

  // micro-particelle in sospensione: danno la scala microscopica
  const specks = (() => {
    const n = isMobile ? 120 : 320;
    const g = new THREE.BufferGeometry();
    const a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = (Math.random() - 0.5) * 6; a[i * 3 + 1] = (Math.random() - 0.5) * 6; a[i * 3 + 2] = Math.random() * 3 - 0.6; }
    g.setAttribute('position', new THREE.BufferAttribute(a, 3));
    const c = document.createElement('canvas'); c.width = c.height = 32;
    const x = c.getContext('2d'); const gr = x.createRadialGradient(16, 16, 0, 16, 16, 16);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 32, 32);
    const m = new THREE.PointsMaterial({ size: 0.02, map: new THREE.CanvasTexture(c), color: 0x9fd8ff, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending });
    return new THREE.Points(g, m);
  })();
  weaveScene.add(specks);

  // ---------- gocce: shader di trasmissione (rifrazione e riflessione) ----------
  const drops = [];
  const dropGeo = new THREE.SphereGeometry(1, isMobile ? 32 : 48, isMobile ? 20 : 32);
  const dropMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff, roughness: 0.02, metalness: 0, transmission: 1, thickness: 0.5, ior: 1.33,
    envMapIntensity: 1.6, specularIntensity: 1, clearcoat: 1, clearcoatRoughness: 0.02, attenuationColor: new THREE.Color(0xbfe9ff), attenuationDistance: 1.4,
  });
  const dropGroup = new THREE.Group();
  weave.group.add(dropGroup);
  const maxDrops = isMobile ? 10 : 18;
  const half = weave.size / 2 * 0.82;
  function spawnDrop(x, y, fromAbove = true) {
    if (drops.length >= maxDrops) { const old = drops.shift(); dropGroup.remove(old.mesh); }
    const r = 0.06 + Math.random() * 0.08;
    const mesh = new THREE.Mesh(dropGeo, dropMat);
    const d = { mesh, r, x, y, vx: 0, vy: 0, s: 0, z: fromAbove ? 1.4 : 0, wob: 0 };
    mesh.position.set(x, y, weave.surfaceZ + d.z);
    dropGroup.add(mesh); drops.push(d);
    gsap.to(d, { s: 1, duration: 0.5, ease: 'back.out(2)' });
    gsap.to(d, { z: 0, duration: fromAbove ? 0.7 : 0.01, ease: 'bounce.out', onComplete: () => { d.wob = 1; } });
    return d;
  }
  // le gocce iniziali stanno nella porzione di trama inquadrata dalla camera
  const view = Math.min(half, 0.8);
  for (let i = 0; i < maxDrops * 0.9; i++) spawnDrop((Math.random() - 0.5) * 2 * view, (Math.random() - 0.5) * 2 * view, false);
  dropGroup.visible = false;

  // ---------- stato ----------
  const S = {
    p: 0, z: 1, yaw: 0, pitch: 0.06, dist: isMobile ? 6.2 : 3.9, dragYaw: 0, dragPitch: 0,
    split: 0, sep: 0, spread: 0, stretch: 0, drops: 0, unravel: 0, wRotX: -0.35, wRotY: 0.25, wDist: 1.05,
    free: false, mode: 'product', freeDist: 0, freeW: 0, phase: 0,
  };
  // yaw finale della fase A: la zona da esplorare (fianco) guarda la camera
  const aW = suit.anchors.weave;
  const yawFace = -Math.atan2(aW.normal.x, aW.normal.z);

  // ---------- hotspot ----------
  const hsWrap = section.querySelector('.hotspots[data-scene="jlab"]');
  const card = section.querySelector('.hotspot-card');
  const HS = [
    { a: 'chest', k: { it: 'Vestibilità', en: 'Fit' }, t: { it: 'Massima vestibilità e durata nel tempo.', en: 'Maximum fit and long-lasting wear.' } },
    { a: 'hip', k: { it: 'Tecno tessuti', en: 'Techno fabrics' }, t: { it: 'Tecno tessuti bi-elastici, sviluppati e validati in J-LAB.', en: 'Bi-elastic techno fabrics, developed and validated in J-LAB.' } },
    { a: 'knee', k: { it: 'Ingegneria tessile', en: 'Textile engineering' }, t: { it: 'Ingegneria tessile avanzata: materiali evoluti e design innovativo.', en: 'Advanced textile engineering: advanced materials and innovative design.' } },
    { a: 'back', k: { it: 'Test', en: 'Testing' }, t: { it: 'Test idrodinamici e meccanici: l’innovazione diventa know-how proprietario.', en: 'Hydrodynamic and mechanical testing: innovation becomes proprietary know-how.' } },
  ];
  const hsEls = HS.map((h, i) => {
    const b = document.createElement('button');
    b.className = 'hs'; b.type = 'button';
    b.innerHTML = `<span class="hs__dot"></span><span class="hs__lbl mono">0${i + 1} · <span class="hs__k"></span></span>`;
    b.addEventListener('click', () => openCard(h));
    hsWrap.appendChild(b);
    return b;
  });
  function labelHotspots() { hsEls.forEach((b, i) => { b.querySelector('.hs__k').textContent = HS[i].k[lang()]; b.setAttribute('aria-label', HS[i].k[lang()]); }); }
  labelHotspots();
  function openCard(h) {
    card.querySelector('.hotspot-card__k').textContent = h.k[lang()];
    card.querySelector('.hotspot-card__t').textContent = h.t[lang()];
    card.hidden = false;
    gsap.fromTo(card, { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 0.35, ease: 'power3.out' });
  }
  card.querySelector('.hotspot-card__x').addEventListener('click', () => { card.hidden = true; });

  // ---------- interazione: trascinamento, gocce, zoom ----------
  const pin = section.querySelector('.jlab__pin');
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const hit = new THREE.Vector3();
  const pointerLocal = new THREE.Vector3(999, 999, 0);
  let dragging = false, lx = 0, ly = 0, moved = 0;
  const onDown = (e) => {
    if (e.target.closest('button, a')) return;
    dragging = true; moved = 0; lx = e.clientX; ly = e.clientY;
  };
  const onMove = (e) => {
    ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
    if (!dragging) return;
    const dx = e.clientX - lx, dy = e.clientY - ly; lx = e.clientX; ly = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
    if (S.free || Math.abs(dx) > Math.abs(dy)) {
      S.dragYaw += dx * 0.008;
      if (S.free) S.dragPitch = clamp(S.dragPitch + dy * 0.005, -0.9, 0.9);
    }
  };
  const onUp = (e) => {
    if (dragging && moved < 6 && S.drops > 0.5 && !e.target.closest('button, a')) {
      // tap: nuova goccia nel punto toccato
      if (localPoint(e.clientX, e.clientY)) spawnDrop(clamp(pointerLocal.x, -half, half), clamp(pointerLocal.y, -half, half));
    }
    dragging = false;
  };
  pin.addEventListener('pointerdown', onDown);
  window.addEventListener('pointermove', onMove, { passive: true });
  window.addEventListener('pointerup', onUp);
  pin.addEventListener('wheel', (e) => {
    if (!S.free) return;
    e.preventDefault();
    zoomBy(e.deltaY > 0 ? 1 : -1);
  }, { passive: false });
  // pizzico (due dita) in modalità libera
  const touches = new Map(); let pinch0 = 0;
  pin.addEventListener('touchstart', (e) => { if (S.free && e.touches.length === 2) pinch0 = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY); }, { passive: true });
  pin.addEventListener('touchmove', (e) => {
    if (!S.free || e.touches.length !== 2 || !pinch0) return;
    const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
    if (Math.abs(d - pinch0) > 24) { zoomBy(d < pinch0 ? 1 : -1); pinch0 = d; }
  }, { passive: true });
  touches.clear();
  function zoomBy(dir) {
    if (S.mode === 'product' || S.mode === 'wire') S.freeDist = clamp(S.freeDist + dir * 0.35, -2.2, 1.6);
    else S.freeW = clamp(S.freeW + dir * 0.18, -0.6, 1.6);
  }

  function localPoint(cx, cy) {
    ndc.set((cx / innerWidth) * 2 - 1, -(cy / innerHeight) * 2 + 1);
    ray.setFromCamera(ndc, weaveCam);
    weave.group.updateMatrixWorld();
    const inv = new THREE.Matrix4().copy(weave.group.matrixWorld).invert();
    const lr = ray.ray.clone().applyMatrix4(inv);
    plane.constant = -weave.surfaceZ;
    if (lr.intersectPlane(plane, hit)) { pointerLocal.copy(hit); return true; }
    return false;
  }

  // ---------- render ----------
  const tmpV = new THREE.Vector3(), tmpN = new THREE.Vector3(), camTarget = new THREE.Vector3(), orbitPos = new THREE.Vector3(), path = new THREE.Vector3();
  let aspect = 1;
  const layer = {
    order: 5, active: false,
    resize(w, h) { aspect = w / h; suitCam.aspect = aspect; weaveCam.aspect = aspect; suitCam.updateProjectionMatrix(); weaveCam.updateProjectionMatrix(); },
    update(t, dt, p) {
      // ----- costume: orbita e zoom verso il tessuto -----
      const idle = reducedMotion ? 0 : t * 0.12;
      const zIn = clamp(S.z / 0.62);
      pivot.rotation.y = S.yaw + S.dragYaw + (S.free ? 0 : idle * (1 - zIn) * 0.6);
      pivot.rotation.x = S.free ? S.dragPitch * 0.5 : 0;
      pivot.position.y = Math.sin(t * 0.6) * 0.03 * (1 - zIn);
      const mx = reducedMotion ? 0 : p.sx * 0.18, my = reducedMotion ? 0 : p.sy * 0.1;
      const dist = S.dist + (S.free ? S.freeDist : 0);
      orbitPos.set(Math.sin(mx) * dist, 0.18 + Math.sin(S.pitch + my) * dist, Math.cos(mx) * dist);
      // percorso del dolly: lungo la normale della zona del fianco, fino a sfiorare il tessuto
      pivot.updateMatrixWorld(true);
      tmpV.copy(aW.pos); suit.group.localToWorld(tmpV);
      tmpN.copy(aW.normal).transformDirection(suit.group.matrixWorld);
      const dz = THREE.MathUtils.lerp(dist, 0.16, easeInOut(zIn));
      path.copy(tmpV).addScaledVector(tmpN, dz);
      const k = ease(zIn);
      suitCam.position.lerpVectors(orbitPos, path, k);
      camTarget.set(0, 0.1, 0).lerp(tmpV, k);
      suitCam.lookAt(camTarget);
      suitCam.fov = THREE.MathUtils.lerp(isMobile ? 34 : 30, 22, k); suitCam.updateProjectionMatrix();
      // il costume si apre in fibre mentre la camera ci entra; alla fine si "sfila" verso lo showroom
      const dis = Math.max(ph(S.z, 0.48, 0.78), S.unravel);
      suit.setDissolve(dis);
      // bordo azzurro quando la camera entra nelle fibre, arancio quando il costume si sfila verso lo showroom
      const edgeK = S.unravel > 0 ? 1 : 0;
      if (edgeK !== S.edgeK) { S.edgeK = edgeK; suit.setDissolveEdge(edgeK ? 0xF36B10 : 0x35D9FF); }

      // ----- trama -----
      const wz = ph(S.z, 0.45, 1);
      weave.setDissolve(1 - ease(ph(S.z, 0.45, 0.82)));
      weave.uniforms.uTime.value = t;
      weave.uniforms.uSplit.value = S.split;
      weave.layout(S.sep, S.spread, t);
      const st = S.stretch;
      weave.group.scale.set(1 + st * 0.6, 1 - st * 0.24, 1 - st * 0.35);
      wRoot.rotation.x = S.wRotX + (S.free ? S.dragPitch : 0) * (S.mode === 'fabric' || S.mode === 'water' ? 1 : 0);
      wRoot.rotation.y = S.wRotY + (S.free && (S.mode === 'fabric' || S.mode === 'water') ? S.dragYaw : 0) + (reducedMotion ? 0 : Math.sin(t * 0.2) * 0.05);
      const wd = THREE.MathUtils.lerp(7, S.wDist + (S.free ? S.freeW : 0), easeInOut(wz));
      weaveCam.position.set(mx * 0.6, my * 0.5, wd);
      weaveCam.lookAt(0, 0, 0);
      specks.rotation.z = t * 0.01;

      // ----- gocce -----
      dropGroup.visible = S.drops > 0.01;
      if (dropGroup.visible) {
        if (!isTouch) localPoint(p.cx, p.cy);
        drops.forEach((d) => {
          const dx = d.x - pointerLocal.x, dy = d.y - pointerLocal.y; const dd = Math.hypot(dx, dy);
          const R = 0.32;
          if (dd < R && dd > 1e-4) { const f = (1 - dd / R) * 0.9; d.vx += (dx / dd) * f * dt * 6; d.vy += (dy / dd) * f * dt * 6; d.wob = Math.min(1, d.wob + dt * 3); }
          d.vx *= 0.92; d.vy *= 0.92; d.x += d.vx * dt * 2; d.y += d.vy * dt * 2;
          if (Math.abs(d.x) > half) { d.x = Math.sign(d.x) * half; d.vx *= -0.4; }
          if (Math.abs(d.y) > half) { d.y = Math.sign(d.y) * half; d.vy *= -0.4; }
          d.wob *= 0.96;
          const w = Math.sin(t * 14 + d.r * 40) * 0.08 * d.wob;
          const s = d.r * d.s * S.drops;
          d.mesh.scale.set(s * (1 + w), s * (1 - w), s * 0.62);
          d.mesh.position.set(d.x, d.y, weave.surfaceZ + s * 0.42 + d.z);
        });
      }

      // ----- hotspot -----
      const showHS = (S.free ? (S.mode === 'product' || S.mode === 'wire') : (S.p > 0.11 && S.p < 0.29)) && S.z < 0.1;
      hsWrap.classList.toggle('is-on', showHS);
      if (showHS) {
        // durante lo scroll gli hotspot non scendono sull'interfaccia in basso: pannello delle note su mobile
        // (sta sotto al prodotto), barra delle fasi su desktop
        const floor = !S.free && section.querySelector(isMobile ? '.jlab__notes .note.is-on' : '.jlab__phases');
        const lim = floor ? floor.getBoundingClientRect().top - 18 : Infinity;
        const wds = hsEls.map((el) => el.offsetWidth), items = [];
        HS.forEach((h, i) => {
          const a = suit.anchors[h.a];
          tmpV.copy(a.pos); suit.group.localToWorld(tmpV);
          tmpN.copy(a.normal).transformDirection(suit.group.matrixWorld);
          const facing = tmpN.dot(orbitPos.clone().sub(tmpV).normalize());
          const s = projectTo(tmpV, suitCam);
          const el = hsEls[i];
          el.style.transform = `translate3d(${s.x}px, ${s.y}px, 0)`;
          const flip = s.x + wds[i] > window.innerWidth - 8 && s.x > window.innerWidth - s.x;
          el.classList.toggle('is-flip', flip);
          const off = facing < 0.15 || s.y > lim;
          el.classList.toggle('is-hidden', off);
          el.tabIndex = off ? -1 : 0;
          items.push({ el, x: s.x, y: s.y, w: wds[i], flip, off });
        });
        declutterHotspots(items);
      }
    },
    render(r) {
      const showSuit = S.z < 0.8 || S.unravel > 0;
      const showWeave = S.z > 0.45;
      if (showSuit) r.render(suitScene, suitCam);
      if (showWeave) { r.clearDepth(); r.render(weaveScene, weaveCam); }
    },
  };
  gl.add(layer);

  // ---------- narrativa guidata dallo scroll ----------
  const phases = [...section.querySelectorAll('.jlab__phases li')];
  const notes = [...section.querySelectorAll('.note')];
  // la barra delle fasi e le note le aggiorna main.js (funziona anche senza WebGL)
  function setPhase(i) { S.phase = i; }
  void phases; void notes;

  const yaw0 = yawFace - Math.PI * 1.5;
  function setProgress(P) {
    S.p = P;
    if (S.free) return;
    // ingresso: dalla macro del tessuto (match cut con il video) al costume intero
    const back = ph(P, 0.0, 0.1), into = ph(P, 0.3, 0.42), out = ph(P, 0.9, 0.98);
    S.z = P < 0.3 ? 1 - ease(back) : P < 0.9 ? ease(into) : 1 - ease(out);
    // A: rotazione e prospettiva
    const a = ph(P, 0.08, 0.3);
    S.yaw = THREE.MathUtils.lerp(yaw0, yawFace, easeInOut(a));
    S.pitch = 0.06 + Math.sin(a * Math.PI) * 0.22;
    if (P > 0.3) S.dragYaw *= 0.9;
    // C: le fibre si separano e si ricompongono
    const c = ph(P, 0.44, 0.6);
    S.split = Math.sin(c * Math.PI);
    S.sep = Math.sin(c * Math.PI) * 0.8;
    S.spread = Math.sin(c * Math.PI) * 0.35;
    // inquadrature per fase: B macro radente → C si allontana e mostra la trama che si apre →
    // D vista inclinata ravvicinata per le gocce → E frontale e larga, per vedere il tessuto che si allunga
    const mob = isMobile ? 1.55 : 1;
    S.wDist = keys(P, [[0.42, 1.05], [0.47, 1.6], [0.53, 2.7], [0.6, 2.4], [0.66, 1.75], [0.74, 1.75], [0.81, 4.6], [0.98, 4.6]]) * (P > 0.44 ? mob : 1);
    S.wRotX = keys(P, [[0.42, -0.35], [0.53, -0.85], [0.6, -0.6], [0.66, -1.0], [0.74, -1.0], [0.8, -0.1], [0.98, -0.1]]);
    S.wRotY = keys(P, [[0.42, 0.25], [0.53, 0.8], [0.6, 0.5], [0.66, 0.15], [0.74, 0.1], [0.8, 0], [0.98, 0]]);
    // D: gocce
    S.drops = ph(P, 0.6, 0.64) * (1 - ph(P, 0.74, 0.78));
    // E: elasticità
    const e = ph(P, 0.76, 0.9);
    S.stretch = Math.sin(e * Math.PI) * (e < 0.5 ? 1 : 1);
    // uscita: il costume si sfila in fibre dopo la fine del pin, mentre il prodotto dello showroom
    // si ricompone (setOut, guidato da main.js): una sola dissolvenza incrociata, mai uno schermo vuoto
    setPhase(P < 0.3 ? 0 : P < 0.42 ? 1 : P < 0.6 ? 2 : P < 0.76 ? 3 : 4);
  }

  // ---------- modalità libera (ENTER THE LAB) ----------
  const ui = section.querySelector('.lab-ui');
  const modeBtns = [...ui.querySelectorAll('[data-mode]')];
  const enterBtn = section.querySelector('[data-lab="enter"]');
  const exitBtn = ui.querySelector('[data-lab="exit"]');
  let saved = null;
  function setMode(m) {
    S.mode = m;
    modeBtns.forEach((b) => b.setAttribute('aria-checked', String(b.dataset.mode === m)));
    suit.setWire(m === 'wire');
    const target = m === 'product' || m === 'wire' ? 0 : 1;
    gsap.to(S, { z: target, duration: 1.4, ease: 'power3.inOut' });
    gsap.to(S, { drops: m === 'water' ? 1 : 0, split: m === 'fabric' ? 0.35 : 0, sep: m === 'fabric' ? 0.25 : 0, stretch: 0, duration: 1 });
    S.dragYaw = 0; S.dragPitch = 0; S.freeDist = 0; S.freeW = 0;
  }
  function enter(lenis) {
    if (S.free) return;
    saved = { z: S.z, drops: S.drops, split: S.split, sep: S.sep, stretch: S.stretch };
    S.free = true;
    lenis && lenis.stop();
    document.documentElement.classList.add('is-lab');
    ui.hidden = false;
    gsap.fromTo(ui, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.5 });
    setMode(S.z > 0.5 ? (S.drops > 0.5 ? 'water' : 'fabric') : 'product');
    modeBtns.find((b) => b.dataset.mode === S.mode).focus();
  }
  function exit(lenis) {
    if (!S.free) return;
    S.free = false;
    suit.setWire(false);
    document.documentElement.classList.remove('is-lab');
    gsap.to(ui, { autoAlpha: 0, duration: 0.3, onComplete: () => { ui.hidden = true; } });
    card.hidden = true;
    gsap.to(S, { ...saved, dragYaw: 0, dragPitch: 0, freeDist: 0, freeW: 0, duration: 1.1, ease: 'power3.inOut', onComplete: () => setProgress(S.p) });
    lenis && lenis.start();
    enterBtn.focus();
  }
  modeBtns.forEach((b) => b.addEventListener('click', () => setMode(b.dataset.mode)));
  ui.querySelectorAll('[data-zoom]').forEach((b) => b.addEventListener('click', () => zoomBy(b.dataset.zoom === 'in' ? -1 : 1)));

  return {
    layer, setProgress, enter, exit, exitBtn, enterBtn, state: S, labelHotspots,
    setActive(v) { layer.active = v; },
    setOut(v) { S.unravel = v; },
    dispose() { disposeTree(suitScene); disposeTree(weaveScene); gl.remove(layer); },
  };
}
