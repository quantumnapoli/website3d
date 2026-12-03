// Il globo del tour: marcatori sulle città (coordinate geografiche reali) e archi che si disegnano
// in ordine di data. Stessa inclinazione/rotazione del globo di particelle (field.js).
import * as THREE from 'three';
import { latLon, GLOBE_R } from './field.js';
import { glowTexture } from './nucleus.js';

// Date in arrivo, nell'ordine della pagina /tour del sito ufficiale.
export const UPCOMING = [
  { name: 'Abu Dhabi', lat: 24.45, lon: 54.38 },
  { name: 'Bangkok', lat: 13.75, lon: 100.5 },
  { name: 'Paris', lat: 48.86, lon: 2.35 },
  { name: 'São Paulo', lat: -23.55, lon: -46.63 },
  { name: 'Santiago de Chile', lat: -33.45, lon: -70.67 },
  { name: 'Tulum', lat: 20.21, lon: -87.46 },
  { name: 'Bogotá', lat: 4.71, lon: -74.07 },
  { name: 'Giza', lat: 29.98, lon: 31.13 },
  { name: 'Munich', lat: 48.14, lon: 11.58 },
];
// Date 2026 già passate (sold out) e Sphere Las Vegas.
export const PAST = [
  { lat: 31.23, lon: 121.47 }, { lat: 50.85, lon: 4.35 }, { lat: 38.91, lon: 1.43 }, { lat: 51.51, lon: -0.13 },
  { lat: 54.35, lon: 18.65 }, { lat: 19.43, lon: -99.13 }, { lat: 49.28, lon: -123.12 }, { lat: 45.46, lon: 9.19 },
  { lat: 40.42, lon: -3.7 }, { lat: -33.87, lon: 151.21 }, { lat: 37.98, lon: 23.73 }, { lat: 19.08, lon: 72.88 },
  { lat: 36.17, lon: -115.14 },
];

export function createGlobe() {
  const tilt = new THREE.Group();
  const spin = new THREE.Group();
  tilt.add(spin);
  const tex = glowTexture('rgba(255,255,255,1)', 'rgba(120,200,255,.5)');
  const mk = (c, size, color) => {
    const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
    latLon(c.lat, c.lon, GLOBE_R * 1.012, m.position);
    m.scale.setScalar(size);
    m.userData.base = size;
    spin.add(m);
    return m;
  };
  const up = UPCOMING.map((c) => mk(c, 0.62, '#9ad9ff'));
  const past = PAST.map((c) => mk(c, 0.3, '#8a97a8'));

  // archi: bezier quadratiche alzate in proporzione alla distanza, tubi sottili da disegnare con drawRange
  const arcMat = new THREE.MeshBasicMaterial({ color: '#4cc0ff', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  const SEG = 64, RAD = 6;
  const arcs = [];
  for (let i = 0; i < UPCOMING.length - 1; i++) {
    const a = latLon(UPCOMING[i].lat, UPCOMING[i].lon, GLOBE_R * 1.01);
    const b = latLon(UPCOMING[i + 1].lat, UPCOMING[i + 1].lon, GLOBE_R * 1.01);
    const mid = a.clone().add(b).normalize().multiplyScalar(GLOBE_R * (1.02 + a.distanceTo(b) * 0.11));
    const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
    const geo = new THREE.TubeGeometry(curve, SEG, 0.016, RAD, false);
    const mesh = new THREE.Mesh(geo, arcMat);
    mesh.userData.count = geo.index.count;
    geo.setDrawRange(0, 0);
    spin.add(mesh);
    arcs.push(mesh);
  }
  // angolo che porta ogni città davanti alla camera (asse +z)
  const facing = UPCOMING.map((c) => { const v = latLon(c.lat, c.lon, 1); return Math.atan2(v.x, v.z); });

  let hot = -1;
  return {
    group: tilt, tilt, spin, up, past, arcs, arcMat, facing,
    setHot(i) { hot = i; },
    /** f: avanzamento 0..8 lungo la sequenza delle date; vis: visibilità 0..1 */
    update(f, vis, t) {
      arcMat.opacity = 0.85 * vis;
      arcs.forEach((m, i) => {
        const k = Math.min(1, Math.max(0, f - i));
        const n = Math.floor((m.userData.count / 6) * k) * 6;
        m.geometry.setDrawRange(0, n);
        m.visible = n > 0;
      });
      up.forEach((m, i) => {
        const reached = f >= i - 0.02 ? 1 : 0.35;
        const pulse = 1 + Math.sin(t * 3 + i) * 0.12;
        const boost = i === hot ? 2.1 : 1;
        m.material.opacity = vis * reached;
        m.scale.setScalar(m.userData.base * pulse * boost);
      });
      past.forEach((m) => { m.material.opacity = vis * 0.55; });
    },
  };
}
