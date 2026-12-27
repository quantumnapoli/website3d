// Showroom Two Buttons: una sala circolare fuori dal circuito, con tutte le auto sulle pedane girevoli in cerchio,
// il nome di ogni auto sulla parete dietro, maxischermi con i lavori del portfolio fra una pedana e l'altra,
// pavimento lucido con il logo al centro e un grande portone aperto verso la pista.
// Si gira dentro trascinando (mouse o dito), con le frecce o con i pulsanti; un clic su un'auto la porta in primo
// piano. La camera sta vicino al centro e guarda verso la pedana scelta.
import * as THREE from 'three';
import { gsap } from './_shared/engine/core.js';
import { portfolioReel } from './track-ads.js';

// fuori dalla zona degli alberi e dal circuito
export const GARAGE_POS = new THREE.Vector3(0, 0, 372);
const R_WALL = 19, H_WALL = 9, R_BAY = 11.5, POD_H = 0.3;
const SLOTS = 9;                         // 8 pedane + il portone verso la pista (in direzione -z)
const DOOR = -Math.PI / 2;
const FONT = 'Gatega, "Helvetica Neue", Arial, sans-serif';
const bayAngle = (k) => DOOR + (k + 1) * (Math.PI * 2 / SLOTS);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

function canvasTex(w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return { x: c.getContext('2d'), t, w, h };
}

function floorTexture(logoImg) {
  const T = canvasTex(1024, 1024);
  const draw = () => {
    const { x } = T;
    x.fillStyle = '#0b0c10'; x.fillRect(0, 0, 1024, 1024);
    // cerchi concentrici e raggi: la pista delle pedane
    x.strokeStyle = 'rgba(243,242,238,0.08)'; x.lineWidth = 3;
    for (let r = 60; r < 512; r += 54) { x.beginPath(); x.arc(512, 512, r, 0, Math.PI * 2); x.stroke(); }
    for (let k = 0; k < 36; k++) {
      const a = k / 36 * Math.PI * 2;
      x.beginPath(); x.moveTo(512 + Math.cos(a) * 140, 512 + Math.sin(a) * 140); x.lineTo(512 + Math.cos(a) * 512, 512 + Math.sin(a) * 512); x.stroke();
    }
    x.strokeStyle = 'rgba(255,48,79,0.55)'; x.lineWidth = 5; x.beginPath(); x.arc(512, 512, 128, 0, Math.PI * 2); x.stroke();
    x.strokeStyle = 'rgba(36,56,217,0.7)'; x.lineWidth = 5; x.beginPath(); x.arc(512, 512, 118, 0, Math.PI * 2); x.stroke();
    if (logoImg && logoImg.naturalWidth) {
      const w = 190, h = w * logoImg.naturalHeight / logoImg.naturalWidth;
      x.save(); x.translate(512, 512); x.rotate(Math.PI); x.globalAlpha = 0.9; x.drawImage(logoImg, -w / 2, -h / 2, w, h); x.restore();
    }
    T.t.needsUpdate = true;
  };
  draw();
  if (logoImg && !logoImg.complete) logoImg.addEventListener('load', draw, { once: true });
  return T.t;
}

/** pannello sulla parete dietro la pedana: numero, nome dell'auto, anno */
function namePanel(k, name, year) {
  const T = canvasTex(1024, 384);
  const draw = () => {
    const { x } = T;
    x.fillStyle = '#0a0b10'; x.fillRect(0, 0, 1024, 384);
    x.fillStyle = k % 2 ? '#2438d9' : '#ff304f'; x.fillRect(0, 0, 1024, 8);
    x.fillStyle = '#8d8c88'; x.font = `400 44px ${FONT}`; x.textBaseline = 'alphabetic'; x.textAlign = 'left';
    x.fillText(String(k + 1).padStart(2, '0') + (year ? ` · ${year}` : ''), 48, 110);
    let size = 128;
    x.font = `700 ${size}px ${FONT}`;
    while (x.measureText(name).width > 930 && size > 40) { size -= 4; x.font = `700 ${size}px ${FONT}`; }
    x.fillStyle = '#f3f2ee'; x.fillText(name, 46, 270);
    x.fillStyle = '#6f6e6a'; x.font = `400 34px ${FONT}`; x.fillText('Two Buttons Showroom', 48, 340);
    T.t.needsUpdate = true;
  };
  draw();
  if (document.fonts) document.fonts.ready.then(draw);
  return T.t;
}

/** cartellino sopra l'auto scelta: YOU, CPU, P1, P2 */
function tagSprite() {
  const T = canvasTex(256, 128);
  const mat = new THREE.SpriteMaterial({ map: T.t, transparent: true, depthWrite: false, depthTest: false });
  const s = new THREE.Sprite(mat);
  s.scale.set(1.3, 0.65, 1); s.renderOrder = 5; s.visible = false;
  s.userData.set = (labels) => {
    const { x } = T;
    x.clearRect(0, 0, 256, 128);
    if (!labels.length) { s.visible = false; return; }
    s.visible = true;
    const w = 236 / labels.length;
    labels.forEach(([txt, col], i) => {
      x.fillStyle = col; x.beginPath(); x.roundRect(10 + i * w, 14, w - 8, 92, 30); x.fill();
      x.fillStyle = '#ffffff'; x.font = `700 ${labels.length > 1 ? 40 : 52}px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillText(txt, 10 + i * w + (w - 8) / 2, 62);
    });
    T.t.needsUpdate = true;
  };
  return s;
}

export function createGarage(scene, { logoImg, smoke, cars }) {
  const C = GARAGE_POS;
  const group = new THREE.Group();
  group.position.copy(C);
  scene.add(group);

  // ---- sala ----------------------------------------------------------------------------------
  const floor = new THREE.Mesh(new THREE.CircleGeometry(R_WALL, 96), new THREE.MeshStandardMaterial({ map: floorTexture(logoImg), roughness: 0.32, metalness: 0.35, color: '#a4a6b4' }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = 0.02;
  group.add(floor);
  // parete circolare aperta dove c'è il portone (CylinderGeometry: x = sin θ, z = cos θ)
  const door = (Math.PI * 2) / SLOTS * 0.82;
  const th0 = Math.PI / 2 - DOOR;
  const wallMat = new THREE.MeshStandardMaterial({ color: '#16171e', roughness: 0.8, side: THREE.BackSide });
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(R_WALL, R_WALL, H_WALL, 96, 1, true, th0 + door / 2, Math.PI * 2 - door), wallMat);
  wall.position.y = H_WALL / 2;
  const roof = new THREE.Mesh(new THREE.CircleGeometry(R_WALL + 0.2, 96), new THREE.MeshStandardMaterial({ color: '#0d0e13', roughness: 0.9, side: THREE.DoubleSide }));
  roof.rotation.x = Math.PI / 2; roof.position.y = H_WALL;
  group.add(wall, roof);
  // anello di luce sul soffitto e due neon lungo la parete (rosso e blu, i colori del logo)
  const ring = (r, y, col, tube) => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(r, tube, 8, 160), new THREE.MeshBasicMaterial({ color: col }));
    m.rotation.x = Math.PI / 2; m.position.y = y; group.add(m); return m;
  };
  ring(R_BAY, H_WALL - 0.4, '#f3f2ee', 0.07);
  ring(R_BAY - 0.5, H_WALL - 0.4, '#f3f2ee', 0.04);
  ring(R_WALL - 0.15, 0.35, '#ff304f', 0.05);
  ring(R_WALL - 0.15, H_WALL - 0.6, '#2438d9', 0.05);
  // listelli verticali sulla parete
  const stripMat = new THREE.MeshBasicMaterial({ color: '#3a3d52' });
  for (let k = 0; k < 54; k++) {
    const a = k / 54 * Math.PI * 2;
    if (Math.abs(wrap(a - DOOR)) < door / 2 + 0.04) continue;
    const st = new THREE.Mesh(new THREE.BoxGeometry(0.06, H_WALL - 1.4, 0.06), stripMat);
    st.position.set(Math.cos(a) * (R_WALL - 0.1), H_WALL / 2, Math.sin(a) * (R_WALL - 0.1));
    group.add(st);
  }
  group.add(new THREE.HemisphereLight('#a8aed0', '#101014', 0.75));
  const center = new THREE.PointLight('#fff2e2', 60, 26, 1.6);
  center.position.set(0, H_WALL - 1, 0);
  group.add(center);
  // un faro dall'alto segue l'auto in primo piano
  const spot = new THREE.SpotLight('#fff4e6', 420, 26, 0.36, 0.5, 1.5);
  spot.position.set(0, H_WALL - 0.5, 0);
  group.add(spot, spot.target);

  // emblema al centro: i due cerchi del logo, sospesi e girevoli
  const emblem = new THREE.Group();
  const disc = (col, x) => { const m = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.12, 16, 64), new THREE.MeshBasicMaterial({ color: col })); m.position.x = x; emblem.add(m); };
  disc('#ff304f', -0.55); disc('#2438d9', 0.55);
  emblem.position.set(0, 6.2, 0);
  group.add(emblem);

  // maxischermi fra una pedana e l'altra: i lavori del portfolio (due bobine condivise)
  const reels = [0, 1].map((k) => portfolioReel(k * 5));
  const scrW = 5.4, scrH = scrW * 10 / 16;
  for (let k = 0; k < SLOTS - 2; k++) {
    const a = bayAngle(k) + Math.PI / SLOTS;
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(scrW, scrH), new THREE.MeshBasicMaterial({ map: reels[k % 2].tex, toneMapped: false }));
    scr.position.set(Math.cos(a) * (R_WALL - 0.5), 4.6, Math.sin(a) * (R_WALL - 0.5));
    scr.lookAt(0, 4.6, 0);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(scrW + 0.3, scrH + 0.3, 0.15), new THREE.MeshStandardMaterial({ color: '#0a0a0e', roughness: 0.5 }));
    frame.position.set(Math.cos(a) * (R_WALL - 0.42), 4.6, Math.sin(a) * (R_WALL - 0.42)); frame.quaternion.copy(scr.quaternion);
    group.add(frame, scr);
  }

  // ---- pedane ----------------------------------------------------------------------------------
  const podMat = new THREE.MeshStandardMaterial({ color: '#1b1c22', roughness: 0.3, metalness: 0.75 });
  const markMat = new THREE.MeshBasicMaterial({ color: '#3a3b44' });
  const bays = cars.map((def, k) => {
    const a = bayAngle(k);
    const pos = new THREE.Vector3(Math.cos(a) * R_BAY, 0, Math.sin(a) * R_BAY);
    const pod = new THREE.Group();
    pod.position.copy(pos);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(3.1, 3.3, POD_H, 64), podMat);
    base.position.y = POD_H / 2;
    const ringMat = new THREE.MeshBasicMaterial({ color: '#3a3b44' });
    const rg = new THREE.Mesh(new THREE.TorusGeometry(3.22, 0.06, 8, 96), ringMat);
    rg.rotation.x = Math.PI / 2; rg.position.y = POD_H * 0.6;
    const marks = new THREE.Group();
    for (let j = 0; j < 20; j++) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.02, 0.06), markMat);
      const b = j / 20 * Math.PI * 2;
      m.position.set(Math.cos(b) * 2.75, POD_H + 0.005, Math.sin(b) * 2.75); m.rotation.y = -b;
      marks.add(m);
    }
    // cartellino appena sopra il tetto: più in alto finiva davanti al nome sulla parete
    const tag = tagSprite();
    tag.position.y = 2.05;
    pod.add(base, rg, marks, tag);
    group.add(pod);
    // nome sulla parete dietro la pedana
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 2.7), new THREE.MeshBasicMaterial({ map: namePanel(k, def.name, def.year), toneMapped: false, color: '#d9d9de' }));
    panel.position.set(Math.cos(a) * (R_WALL - 0.4), 4.3, Math.sin(a) * (R_WALL - 0.4));
    panel.lookAt(0, 4.3, 0);
    group.add(panel);
    return { key: def.key, def, a, pos, pod, ringMat, marks, tag, car: null, spin: k * 0.7, color: new THREE.Color('#3a3b44') };
  });
  const byKey = (key) => bays.find((b) => b.key === key);

  // ---- navigazione ---------------------------------------------------------------------------
  const nav = { yaw: bays[0].a, target: bays[0].a, idx: 0, drag: false, vel: 0, idle: 0 };
  const world = new THREE.Vector3();

  function nearest(yaw) {
    let best = 0, d = Infinity;
    bays.forEach((b, k) => { const dd = Math.abs(wrap(b.a - yaw)); if (dd < d) { d = dd; best = k; } });
    return best;
  }
  function focus(k, onChange) {
    k = ((k % bays.length) + bays.length) % bays.length;
    nav.idx = k; nav.idle = 0;
    // la strada più corta intorno alla sala
    nav.target = nav.yaw + wrap(bays[k].a - nav.yaw);
    if (onChange) onChange(bays[k].key);
  }

  let shown = true;
  return {
    group,
    /** in gara lo showroom sparisce, ma le sue luci restano in scena spente: cambiarne il numero ricompilerebbe ogni shader */
    setVisible(v) {
      if (v === shown) return;
      shown = v;
      group.children.forEach((o) => { if (o.isLight) { if (o.userData.i0 === undefined) o.userData.i0 = o.intensity; o.intensity = v ? o.userData.i0 : 0; } else o.visible = v; });
      bays.forEach((b) => { if (b.car) b.car.group.visible = v; });
    },
    bays,
    get focused() { return bays[nav.idx].key; },
    get index() { return nav.idx; },
    /** auto in esposizione sulla pedana del modello key */
    setDisplay(key, carVis) {
      if (carVis) carVis.group.visible = shown;
      const b = byKey(key);
      if (!b) return;
      if (b.car && b.car !== carVis) scene.remove(b.car.group);
      b.car = carVis;
      // subito sulla pedana: un'auto caricata a gara iniziata non deve restare sulla griglia
      if (carVis) {
        carVis.group.position.copy(C).add(b.pos); carVis.group.position.y = POD_H;
        carVis.group.rotation.set(0, b.spin, 0);
      }
    },
    displayOf(key) { const b = byKey(key); return b && b.car; },
    /** chi ha scelto quale auto: [{ key, label, color }] */
    setOwners(list) {
      bays.forEach((b) => {
        const mine = list.filter((o) => o.key === b.key);
        b.tag.userData.set(mine.map((o) => [o.label, o.color]));
        b.color.set(mine.length ? mine[0].color : '#3a3b44');
        b.ringMat.color.copy(b.color);
      });
    },
    focusKey(key, onChange) { const k = bays.findIndex((b) => b.key === key); if (k >= 0) focus(k, onChange); },
    step(d, onChange) { focus(nav.idx + d, onChange); },
    /** trascinamento: dx in pixel (positivo = verso destra) */
    drag(dx, w) { nav.drag = true; nav.idle = 0; const d = -dx / Math.max(320, w) * 2.4; nav.yaw += d; nav.target = nav.yaw; nav.vel = d; },
    release(onChange) {
      nav.drag = false;
      // un po' d'inerzia, poi si ferma sulla pedana più vicina
      focus(nearest(nav.yaw + nav.vel * 8), onChange);
    },
    /** l'auto sotto il puntatore (raggio dalla camera) */
    pick(ray) {
      const hits = [];
      bays.forEach((b) => { if (b.car) { const h = ray.intersectObject(b.car.group, true)[0]; if (h) hits.push([h.distance, b.key]); } });
      hits.sort((a, b) => a[0] - b[0]);
      return hits.length ? hits[0][1] : null;
    },
    /** lampo sulla pedana e fumo: auto o colore cambiati */
    flash(key, color) {
      const b = byKey(key);
      if (!b) return;
      const base = color ? new THREE.Color(color) : b.color.clone();
      const o = { k: 1 };
      gsap.fromTo(o, { k: 1 }, {
        k: 0, duration: 0.9, ease: 'power2.out',
        onUpdate: () => { b.ringMat.color.copy(base).lerp(new THREE.Color('#ffffff'), o.k); spot.intensity = 420 + o.k * 600; },
      });
      world.copy(C).add(b.pos);
      for (let j = 0; j < 8; j++) {
        const a = Math.random() * Math.PI * 2;
        smoke.emit(world.clone().add(new THREE.Vector3(Math.cos(a) * 2.4, 0.4, Math.sin(a) * 2.4)), { size: 0.9, grow: 2.4, life: 1.6, alpha: 0.18, color: '#9a9ca8', vel: [Math.cos(a) * 1.5, 0.6, Math.sin(a) * 1.5] });
      }
    },
    update(dt, t) {
      // la camera arriva morbida sulla pedana scelta
      if (!nav.drag) nav.yaw += (nav.target - nav.yaw) * Math.min(1, dt * 4);
      nav.idle += dt;
      bays.forEach((b, k) => {
        b.spin += dt * (k === nav.idx ? 0.35 : 0.12);
        b.marks.rotation.y = -b.spin;
        if (b.car) {
          b.car.group.position.copy(C).add(b.pos); b.car.group.position.y = POD_H;
          b.car.group.rotation.set(0, b.spin, 0);
        }
      });
      const fb = bays[nav.idx];
      spot.target.position.copy(fb.pos);
      spot.position.set(fb.pos.x * 0.55, H_WALL - 0.5, fb.pos.z * 0.55);
      emblem.rotation.y = t * 0.4;
      reels.forEach((r) => r.update(t));
    },
    /** camera vicino al centro, rivolta verso la pedana in primo piano */
    camera(t, aspect, pos, look) {
      const wide = aspect > 1.1;
      const sway = nav.idle > 3 ? Math.sin((nav.idle - 3) * 0.3) * 0.08 : 0;
      const yaw = nav.yaw + sway;
      const back = wide ? 3.6 : -1.2;
      const dx = Math.cos(yaw), dz = Math.sin(yaw);
      pos.set(C.x + dx * back, wide ? 2.5 : 3.6, C.z + dz * back);
      const tx = C.x + dx * R_BAY, tz = C.z + dz * R_BAY;
      // su schermo largo l'auto va a destra del menu: il bersaglio si sposta a sinistra della pedana
      const off = wide ? 2.4 : 0;
      look.set(tx + dz * off, wide ? 0.9 : -1.2, tz - dx * off);
    },
  };
}
