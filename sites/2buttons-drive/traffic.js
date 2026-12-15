// Traffico per la modalità corsa: berline semplici (solo codice) che viaggiano nella stessa direzione
// a velocità diverse nelle due corsie. Le posizioni sono nel mondo: scorrono rispetto all'auto in base
// alla differenza di velocità, e si riciclano davanti quando restano indietro.
import * as THREE from 'three';

const COLORS = ['#c9ccd2', '#2d4f9e', '#8b1f2b', '#d9d6cc', '#34363c', '#3f6b4f', '#b88a3a'];

// profilo laterale di una berlina (lunghezza lungo X, altezza lungo Y), estruso in larghezza
function sedanGeometry(L, W) {
  const h = L / 6.2;
  const s = new THREE.Shape();
  s.moveTo(-3.1 * h, 0.35); s.lineTo(-3.1 * h, 1.0 * h * 0.95);
  s.quadraticCurveTo(-3.1 * h, 1.18 * h, -2.7 * h, 1.2 * h);
  s.lineTo(-1.5 * h, 1.22 * h);       // cofano posteriore (baule)
  s.lineTo(-0.9 * h, 1.78 * h);       // lunotto
  s.lineTo(0.7 * h, 1.82 * h);        // tetto
  s.lineTo(1.35 * h, 1.28 * h);       // parabrezza
  s.lineTo(2.8 * h, 1.1 * h);         // cofano
  s.quadraticCurveTo(3.1 * h, 1.05 * h, 3.1 * h, 0.8 * h);
  s.lineTo(3.1 * h, 0.35);
  s.lineTo(-3.1 * h, 0.35);
  const g = new THREE.ExtrudeGeometry(s, { depth: W, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.14, bevelSegments: 2, curveSegments: 6 });
  g.translate(0, 0, -W / 2);
  return g;
}

export function createTraffic(scene, { laneZ, groundY, carX, unitM }) {
  const L = 6.2, W = 2.5;
  const bodyGeo = sedanGeometry(L, W);
  const wheelGeo = new THREE.CylinderGeometry(0.5, 0.5, 0.5, 14).rotateX(Math.PI / 2);
  const wheelMat = new THREE.MeshStandardMaterial({ color: '#0b0b0d', roughness: 0.8 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: '#06080d', roughness: 0.05, metalness: 0.3 });
  const tailMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 0.15, 0.25) });
  const tailGeo = new THREE.BoxGeometry(0.1, 0.22, 0.7);
  const glowTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,255,255,.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
  })();

  const group = new THREE.Group();
  scene.add(group);
  const cars = [];

  function makeCar() {
    const g = new THREE.Group();
    const paint = new THREE.MeshPhysicalMaterial({ color: COLORS[Math.floor(Math.random() * COLORS.length)], metalness: 0.5, roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.08 });
    const body = new THREE.Mesh(bodyGeo, paint);
    g.add(body);
    for (const [x, z] of [[2.0, 1.1], [2.0, -1.1], [-2.0, 1.1], [-2.0, -1.1]]) {
      const w = new THREE.Mesh(wheelGeo, wheelMat); w.position.set(x, 0.5 - 0.0, z); w.scale.set(1, 1, 1); g.add(w);
    }
    // vetri: due lastre scure sulle fiancate dell'abitacolo (approssimate)
    for (const z of [1.3, -1.3]) {
      const gl = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.5, 0.02), glassMat);
      gl.position.set(-0.1, 1.55, z); g.add(gl);
    }
    // fanali: due barre rosse e un alone
    for (const z of [0.85, -0.85]) {
      const t = new THREE.Mesh(tailGeo, tailMat); t.position.set(-3.17, 1.0, z); g.add(t);
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: '#ff1a3a', transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
      s.position.set(-3.35, 1.0, z); s.scale.setScalar(1.1); g.add(s);
    }
    g.position.y = groundY;
    return { g, paint, x: 0, lane: 0, kmh: 60, hit: false, active: false };
  }

  const MAX = 7;
  for (let i = 0; i < MAX; i++) { const c = makeCar(); c.g.visible = false; group.add(c.g); cars.push(c); }

  // il traffico gira il muso come l'auto: stessa direzione (+X); le ruote anteriori sono a +X
  function spawn(c, ahead) {
    // sceglie la corsia con più spazio davanti al punto di nascita
    const lane = Math.random() < 0.5 ? 0 : 1;
    const x = ahead + Math.random() * 60;
    const clash = cars.some((o) => o !== c && o.active && o.lane === lane && Math.abs(o.x - x) < 38);
    if (clash) { c.active = false; c.g.visible = false; return false; }
    c.lane = lane; c.x = x; c.kmh = 38 + Math.random() * 52; c.hit = false; c.active = true;
    c.paint.color.set(COLORS[Math.floor(Math.random() * COLORS.length)]);
    c.g.visible = true; c.g.position.z = laneZ[lane];
    return true;
  }

  return {
    group,
    reset() { cars.forEach((c) => { c.active = false; c.g.visible = false; }); },
    /** playerKmh, lat: posizione laterale dell'auto; ritorna true se c'è stato un urto in questo frame. */
    update(dt, playerKmh, lat, enabled) {
      let crash = false;
      const vP = (playerKmh / 3.6) / unitM;
      for (const c of cars) {
        if (!enabled) { c.active = false; c.g.visible = false; continue; }
        if (!c.active) { spawn(c, 90 + Math.random() * 120); continue; }
        const vC = (c.kmh / 3.6) / unitM;
        c.x += (vC - vP) * dt;
        c.g.position.x = c.x;
        if (c.x < -110 || c.x > 330) { c.active = false; c.g.visible = false; continue; }
        // urto: rettangoli sovrapposti (l'auto del giocatore è lunga ~6,9, larga ~2,6)
        const dz = Math.abs(laneZ[c.lane] - (laneZ[0] + lat));
        if (!c.hit && Math.abs(c.x - carX) < 6.2 && dz < 2.4) { c.hit = true; crash = true; c.kmh = Math.max(20, c.kmh * 0.6); }
        if (c.hit && Math.abs(c.x - carX) > 9) c.hit = false;
      }
      return crash;
    },
  };
}
