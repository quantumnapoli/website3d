// Giocatori in 3D a mezzo busto: mesh GLB generate da Higgsfield (Meshy 7 ultra, image-to-3D) dalla foto
// ufficiale del giocatore. Ogni busto sta sulla "pedana del campione": base stretta con anello led, stemma e
// numero sul piano, colonna laccata con il medaglione dello stemma davanti e il numero dietro.
// Luci da studio dedicate (chiave, controluce azzurro) e mappa d'ambiente solo per i busti.
import * as THREE from 'three';
import { GLTFLoader } from './vendor/loaders/GLTFLoader.js';
import { RoomEnvironment } from './vendor/environments/RoomEnvironment.js';

const BUST_H = 1.05;   // dalla vita alla testa, poco più del vero [S]
const BASE_R = 0.8, BASE_H = 0.14; // base appena più larga della colonna, non una piattaforma
const COL_H = 0.66, COL_R0 = 0.33, COL_R1 = 0.4;
const TOP = BASE_H + COL_H; // quota su cui poggia il busto
const AZ = '#37b6ea', AZ_LOGO = '#00a7e1', GOLD = '#d9b46a';

function loadImage(src) {
  return new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });
}

/** Piano della pedana: cerchi concentrici, stemma al centro, numero e cognome davanti, scritte lungo il bordo. */
function drawTop(p, logo) {
  const S = 1024, c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d'), m = S / 2;
  const gr = g.createRadialGradient(m, m, 0, m, m, m);
  gr.addColorStop(0, '#16335a'); gr.addColorStop(0.7, '#0a1830'); gr.addColorStop(1, '#050b18');
  g.fillStyle = gr; g.beginPath(); g.arc(m, m, m, 0, Math.PI * 2); g.fill();
  // anelli sottili
  g.strokeStyle = 'rgba(55,182,234,.55)'; g.lineWidth = 3;
  for (const r of [0.94, 0.62]) { g.beginPath(); g.arc(m, m, m * r, 0, Math.PI * 2); g.stroke(); }
  g.strokeStyle = 'rgba(255,255,255,.08)'; g.lineWidth = 2;
  for (let r = 0.66; r < 0.92; r += 0.035) { g.beginPath(); g.arc(m, m, m * r, 0, Math.PI * 2); g.stroke(); }
  // tacche come una ghiera
  g.strokeStyle = 'rgba(217,180,106,.8)'; g.lineWidth = 4;
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2, r0 = m * 0.955, r1 = m * (i % 6 === 0 ? 0.995 : 0.975);
    g.beginPath(); g.moveTo(m + Math.cos(a) * r0, m + Math.sin(a) * r0); g.lineTo(m + Math.cos(a) * r1, m + Math.sin(a) * r1); g.stroke();
  }
  // testo lungo il bordo, nella metà posteriore (quella davanti la occupa il numero)
  const label = `${p.cognome.toUpperCase()}  ·  ${p.numero}  ·  SSC NAPOLI  ·  `;
  g.font = '400 40px beNapoli, sans-serif'; g.fillStyle = 'rgba(255,255,255,.75)'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const chars = [...label.repeat(2)];
  const R = m * 0.83, span = Math.PI * 1.05, a0 = -Math.PI / 2 - span / 2; // arco in alto (= dietro, verso -z)
  chars.forEach((ch, i) => {
    const a = a0 + (i / chars.length) * span;
    g.save(); g.translate(m + Math.cos(a) * R, m + Math.sin(a) * R); g.rotate(a + Math.PI / 2); g.fillText(ch, 0, 0); g.restore();
  });
  // numero grande davanti (in basso nella texture = verso +z)
  g.save(); g.translate(m, m + m * 0.8);
  g.font = '400 150px beNapoli, sans-serif'; g.fillStyle = '#ffffff'; g.shadowColor = AZ; g.shadowBlur = 30;
  g.fillText(String(p.numero), 0, 0);
  g.restore();
  // stemma al centro (sotto la colonna resta visibile la corona dello stemma)
  if (logo) { const L = m * 1.02; g.globalAlpha = 0.9; g.drawImage(logo, m - L / 2, m - L / 2, L, L); g.globalAlpha = 1; }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

/** Fascia della colonna: medaglione dello stemma davanti, numero dietro, cognome ai lati. */
function drawColumn(p, logo) {
  const W = 2048, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, '#f6f8fb'); gr.addColorStop(0.5, '#e3e9f0'); gr.addColorStop(1, '#c9d3de');
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  // filetti azzurri e oro
  g.fillStyle = AZ_LOGO; g.fillRect(0, 26, W, 10); g.fillRect(0, H - 36, W, 10);
  g.fillStyle = GOLD; g.fillRect(0, 44, W, 3); g.fillRect(0, H - 47, W, 3);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  // davanti (u = 0.5): stemma
  if (logo) { const L = 330; g.drawImage(logo, W * 0.5 - L / 2, H / 2 - L / 2, L, L); }
  // dietro (u = 0 e 1): numero
  g.fillStyle = '#0a1830'; g.font = '400 300px beNapoli, sans-serif';
  g.fillText(String(p.numero), 0, H / 2 + 12); g.fillText(String(p.numero), W, H / 2 + 12);
  // ai lati (u = 0.25 e 0.75): cognome
  g.font = '400 92px beNapoli, sans-serif'; g.fillStyle = '#0a1830';
  for (const u of [0.25, 0.75]) g.fillText(p.cognome.toUpperCase(), W * u, H / 2 + 6);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

export function createHeroes(entries, { renderer, lights = true, logoSrc = 'media/ssc-napoli.svg', onReady, lazy = false } = {}) {
  const group = new THREE.Group();
  const loader = new GLTFLoader();
  const items = [];
  let env = null;
  if (renderer) {
    const pm = new THREE.PMREMGenerator(renderer);
    env = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    pm.dispose();
  }
  const ledMat = new THREE.MeshBasicMaterial({ color: AZ, toneMapped: false });
  const goldMat = new THREE.MeshStandardMaterial({ color: GOLD, metalness: 1, roughness: 0.28, envMap: env, envMapIntensity: 1.2 });
  const baseSide = new THREE.MeshStandardMaterial({ color: '#0a1830', metalness: 0.6, roughness: 0.25, envMap: env });
  const logoP = loadImage(logoSrc);

  for (const e of entries) {
    const p = e.player;
    const holder = new THREE.Group();
    holder.position.set(e.x, 0, e.z);
    // base: piano con texture, fianco laccato, anello led sul bordo e alone a terra
    const topMat = new THREE.MeshStandardMaterial({ color: '#ffffff', metalness: 0.2, roughness: 0.35, envMap: env, envMapIntensity: 0.6 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(BASE_R, BASE_R + 0.04, BASE_H, 96, 1, false), [baseSide, topMat, baseSide]);
    base.position.y = BASE_H / 2;
    base.rotation.y = Math.PI / 2; // il fondo della texture del piano (numero) guarda verso +z
    const led = new THREE.Mesh(new THREE.TorusGeometry(BASE_R + 0.012, 0.018, 8, 128), ledMat);
    led.rotation.x = Math.PI / 2; led.position.y = BASE_H - 0.01;
    const led2 = led.clone(); led2.position.y = 0.025; led2.scale.setScalar((BASE_R + 0.045) / (BASE_R + 0.012));
    const glowC = document.createElement('canvas'); glowC.width = glowC.height = 256;
    const gg = glowC.getContext('2d'); const rg = gg.createRadialGradient(128, 128, 60, 128, 128, 128);
    rg.addColorStop(0, 'rgba(55,182,234,.55)'); rg.addColorStop(1, 'rgba(55,182,234,0)'); gg.fillStyle = rg; gg.fillRect(0, 0, 256, 256);
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(BASE_R * 2.8, BASE_R * 2.8),
      new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(glowC), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
    glow.rotation.x = -Math.PI / 2; glow.position.y = 0.01;
    // colonna laccata con medaglione e numero; ghiere d'oro sopra e sotto
    const colMat = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.22, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.08, envMap: env, envMapIntensity: 0.9 });
    const col = new THREE.Mesh(new THREE.CylinderGeometry(COL_R0, COL_R1, COL_H, 96, 1, true, Math.PI), colMat);
    col.position.y = BASE_H + COL_H / 2;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(COL_R0 + 0.03, COL_R0 + 0.03, 0.05, 96), goldMat);
    cap.position.y = TOP + 0.025;
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(COL_R1 + 0.03, COL_R1 + 0.05, 0.05, 96), goldMat);
    foot.position.y = BASE_H + 0.025;
    const capLed = new THREE.Mesh(new THREE.TorusGeometry(COL_R0 + 0.035, 0.008, 6, 96), ledMat);
    capLed.rotation.x = Math.PI / 2; capLed.position.y = TOP + 0.05;
    holder.add(glow, base, led, led2, col, cap, foot, capLed);
    logoP.then((logo) => {
      topMat.map = drawTop(p, logo); topMat.needsUpdate = true;
      colMat.map = drawColumn(p, logo); colMat.needsUpdate = true;
    });
    // luci da studio solo per questo busto: chiave calda davanti in alto, controluce azzurro dietro
    const key = new THREE.SpotLight('#fff4e6', 22, 9, 0.55, 0.6, 1.6);
    key.position.set(1.2, TOP + 3.2, 2.6); key.target.position.set(0, TOP + 0.6, 0);
    const rim = new THREE.PointLight('#5fc8ff', 9, 5, 1.8);
    rim.position.set(-0.6, TOP + 1.4, -1.3);
    if (lights) holder.add(key, key.target, rim);

    const bust = new THREE.Group();
    bust.position.y = TOP + 0.05;
    holder.add(bust);
    group.add(holder);
    const item = { ...e, holder, bust, head: new THREE.Vector3(), headLocal: new THREE.Vector3(0, TOP + BUST_H + 0.3, 0), loaded: false, spin: 0, focus: false };
    items.push(item);
    // i GLB pesano (circa 4 MB l'uno): con lazy si scaricano solo quando servono (load())
    item.fetch = () => loader.load(e.src, (gltf) => {
      const m = gltf.scene;
      m.traverse((o) => {
        if (!o.isMesh) return;
        o.userData.player = p; o.userData.hero = item;
        o.castShadow = false;
        const mt = o.material;
        if (mt) { mt.envMap = env; mt.envMapIntensity = 0.85; mt.metalness = Math.min(mt.metalness, 0.15); mt.needsUpdate = true; }
      });
      const box = new THREE.Box3().setFromObject(m);
      const size = box.getSize(new THREE.Vector3());
      const k = BUST_H / size.y;
      m.scale.setScalar(k);
      const c = box.getCenter(new THREE.Vector3());
      m.position.set(-c.x * k, -box.min.y * k, -c.z * k);
      bust.add(m);
      item.loaded = true;
      onReady && onReady(item);
    }, undefined, () => { holder.visible = false; item.failed = true; onReady && onReady(item); });
    if (!lazy) { item.requested = true; item.fetch(); }
  }
  function load() { for (const it of items) if (!it.requested) { it.requested = true; it.fetch(); } }

  const tmp = new THREE.Vector3();
  function update(t, camera, dt = 1 / 60) {
    for (const it of items) {
      if (it.focus) {
        // in primo piano il busto gira lento su sé stesso, come su un piatto rotante
        it.spin += dt * 0.35;
        it.bust.rotation.y = it.spin;
      } else if (camera) {
        it.holder.getWorldPosition(tmp);
        const target = Math.atan2(camera.position.x - tmp.x, camera.position.z - tmp.z) + Math.sin(t * 0.6 + it.x) * 0.12;
        // l'angolo più vicino, così non fa il giro lungo dopo il primo piano
        let d = target - it.bust.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d));
        it.bust.rotation.y += d * 0.06;
        it.spin = it.bust.rotation.y;
      }
      it.holder.localToWorld(it.head.copy(it.headLocal));
    }
  }
  /** Punto da guardare e posizione della camera per il primo piano del busto. */
  function focusPose(it) {
    const look = it.holder.localToWorld(new THREE.Vector3(0, TOP + BUST_H * 0.42, 0));
    const eye = it.holder.localToWorld(new THREE.Vector3(0.3, TOP + BUST_H * 0.72, 3.2));
    return { eye, look };
  }
  const hits = () => { const a = []; group.traverse((o) => { if (o.isMesh && o.userData.player) a.push(o); }); return a; };
  return { group, items, update, hits, focusPose, load };
}
