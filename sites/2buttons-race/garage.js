// Garage prima della gara: una sala buia fuori dal circuito con due pedane girevoli, fari dall'alto,
// pavimento lucido e il logo sulla parete di fondo. Le auto scelte nel menu girano sulle pedane;
// al cambio d'auto (o di colore) la pedana fa un lampo e l'auto sgasa con un po' di fumo.
import * as THREE from 'three';
import { gsap } from './_shared/engine/core.js';

// fuori dalla zona degli alberi e dal circuito, lato opposto alla tribuna
export const GARAGE_POS = new THREE.Vector3(0, 0, 372);
const PODS = [new THREE.Vector3(1.6, 0, 1.2), new THREE.Vector3(8.4, 0, 6.2)];
const POD_COLORS = ['#2438d9', '#ff304f'];
const POD_H = 0.32;

function wallTexture(logoImg) {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 512;
  const g = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const draw = () => {
    g.fillStyle = '#08090d'; g.fillRect(0, 0, 2048, 512);
    // pannelli verticali
    for (let x = 0; x < 2048; x += 128) { g.fillStyle = x % 256 ? '#0b0c11' : '#0d0e14'; g.fillRect(x, 0, 126, 512); }
    // neon rosso e blu
    g.fillStyle = '#ff304f'; g.fillRect(0, 60, 2048, 10);
    g.fillStyle = '#2438d9'; g.fillRect(0, 442, 2048, 10);
    if (logoImg && logoImg.naturalWidth) {
      const h = 170, w = h * logoImg.naturalWidth / logoImg.naturalHeight;
      g.drawImage(logoImg, 1024 - w / 2, 150, w, h);
    }
    g.fillStyle = '#f3f2ee'; g.font = '700 54px "Space Grotesk", system-ui, sans-serif'; g.textAlign = 'center';
    g.fillText('Scegli. Accendi. Parti.', 1024, 392);
    tex.needsUpdate = true;
  };
  draw();
  if (logoImg && !logoImg.complete) logoImg.addEventListener('load', draw, { once: true });
  return tex;
}

function floorTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#0c0d11'; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = 'rgba(243,242,238,0.07)'; g.lineWidth = 3;
  for (let k = 0; k <= 512; k += 128) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, 512); g.moveTo(0, k); g.lineTo(512, k); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(9, 6);
  return t;
}

export function createGarage(scene, { logoImg, smoke }) {
  const group = new THREE.Group();
  group.position.copy(GARAGE_POS);
  scene.add(group);

  // pavimento lucido, pareti e una trave di luci in alto (aperto verso la pista, dove sta la camera)
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 26), new THREE.MeshStandardMaterial({ map: floorTexture(), roughness: 0.38, metalness: 0.3, color: '#9a9caa' }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(2, 0.02, 3);
  const wallMat = new THREE.MeshStandardMaterial({ color: '#15161c', roughness: 0.85 });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(40, 10), new THREE.MeshBasicMaterial({ map: wallTexture(logoImg), color: '#c8c8cc' }));
  back.position.set(2, 5, 15.5); back.rotation.y = Math.PI;
  const left = new THREE.Mesh(new THREE.BoxGeometry(0.4, 10, 26), wallMat); left.position.set(22, 5, 3);
  const right = new THREE.Mesh(new THREE.BoxGeometry(0.4, 10, 26), wallMat); right.position.set(-18, 5, 3);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(40.4, 0.4, 26), wallMat); roof.position.set(2, 10.2, 3);
  group.add(floor, back, left, right, roof);
  // strisce di luce sul soffitto
  const stripMat = new THREE.MeshBasicMaterial({ color: '#f3f2ee' });
  for (let k = 0; k < 5; k++) {
    const st = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.08, 20), stripMat);
    st.position.set(-10 + k * 6, 9.95, 4);
    group.add(st);
  }
  const amb = new THREE.HemisphereLight('#9aa0b8', '#101014', 0.6);
  amb.position.set(0, 8, 0);
  group.add(amb);

  // pedane girevoli: base, anello luminoso del colore del pilota, faro dall'alto e cono di luce
  const pods = PODS.map((p, i) => {
    const pod = new THREE.Group();
    pod.position.copy(p);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.6, POD_H, 64), new THREE.MeshStandardMaterial({ color: '#1b1c22', roughness: 0.35, metalness: 0.7 }));
    base.position.y = POD_H / 2;
    const ringMat = new THREE.MeshBasicMaterial({ color: POD_COLORS[i] });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(3.52, 0.06, 8, 96), ringMat);
    ring.rotation.x = Math.PI / 2; ring.position.y = POD_H * 0.6;
    // segni sulla pedana: si vede che gira
    const marks = new THREE.Group();
    for (let k = 0; k < 24; k++) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.02, 0.06), new THREE.MeshBasicMaterial({ color: '#3a3b44' }));
      const a = k / 24 * Math.PI * 2;
      m.position.set(Math.cos(a) * 3.05, POD_H + 0.005, Math.sin(a) * 3.05); m.rotation.y = -a;
      marks.add(m);
    }
    const spot = new THREE.SpotLight('#fff4e6', 260, 22, 0.42, 0.55, 1.6);
    spot.position.set(0, 9.6, -1.5);
    spot.target.position.set(0, 0, 0);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(3.3, 9.4, 40, 1, true), new THREE.MeshBasicMaterial({ color: '#fff1dc', transparent: true, opacity: 0.045, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    cone.position.set(0, 4.9, -0.8);
    cone.rotation.x = -0.16;
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.55, 0.5, 20), new THREE.MeshBasicMaterial({ color: '#fffaf0' }));
    lamp.position.set(0, 9.7, -1.5);
    pod.add(base, ring, marks, spot, spot.target, cone, lamp);
    group.add(pod);
    return { pod, ring, ringMat, marks, spot, angle: i ? 2.4 : 0.6, color: new THREE.Color(POD_COLORS[i]) };
  });

  const world = new THREE.Vector3();
  const cam = { yaw: 0 };
  return {
    group,
    /** posizione e rotazione dell'auto del pilota i sulla sua pedana */
    place(i, carGroup, dt) {
      const P = pods[i];
      P.angle += dt * 0.32;
      P.marks.rotation.y = -P.angle;
      carGroup.position.copy(GARAGE_POS).add(PODS[i]); carGroup.position.y = POD_H;
      carGroup.rotation.set(0, P.angle, 0);
    },
    /** lampo sulla pedana e fumo dagli scarichi: auto o colore cambiati */
    flash(i, color) {
      const P = pods[i];
      if (color) P.color.set(color);
      const base = P.color.clone();
      const o = { k: 1 };
      gsap.fromTo(o, { k: 1 }, {
        k: 0, duration: 0.9, ease: 'power2.out',
        onUpdate: () => { P.ringMat.color.copy(base).lerp(new THREE.Color('#ffffff'), o.k); P.spot.intensity = 260 + o.k * 500; },
      });
      world.copy(GARAGE_POS).add(PODS[i]);
      for (let k = 0; k < 8; k++) {
        const a = Math.random() * Math.PI * 2;
        smoke.emit(world.clone().add(new THREE.Vector3(Math.cos(a) * 2.6, 0.4, Math.sin(a) * 2.6)), { size: 0.9, grow: 2.4, life: 1.6, alpha: 0.18, color: '#9a9ca8', vel: [Math.cos(a) * 1.5, 0.6, Math.sin(a) * 1.5] });
      }
    },
    /** colore dell'anello della pedana (segue la vernice dell'auto) */
    setColor(i, color) { pods[i].color.set(color); pods[i].ringMat.color.set(color); },
    /** camera: oscilla lentamente davanti alle pedane, l'auto del giocatore a destra del menu */
    camera(t, aspect, focus, pos, look) {
      const F = world.copy(GARAGE_POS).add(PODS[focus]);
      const other = GARAGE_POS.clone().add(PODS[1 - focus]);
      F.lerp(other, 0.22);
      cam.yaw = -0.42 + Math.sin(t * 0.12) * 0.3;
      const wide = aspect > 1.1;
      const d = wide ? 13 : 17;
      pos.set(F.x + Math.sin(cam.yaw) * d, wide ? 3.1 : 4.2, F.z - Math.cos(cam.yaw) * d);
      // il bersaglio va a sinistra dell'auto: sullo schermo largo l'auto resta a destra, libera dal menu;
      // sul telefono il menu è in basso, quindi il bersaglio scende e l'auto sale
      const dx = F.x - pos.x, dz = F.z - pos.z, l = Math.hypot(dx, dz);
      const rx = -dz / l, rz = dx / l;
      const off = wide ? 3.4 : 0;
      look.set(F.x - rx * off, wide ? 1.1 : -1.6, F.z - rz * off);
    },
  };
}
