// La scena 3D di "Carica il tuk-tuk". La fisica resta in main.js, in pixel 360 x 460:
// qui ogni pixel diventa 1/100 di unità, così il piano di gioco coincide con il disegno.
import { THREE } from './_shared/engine/core.js';
import { buildTuktuk, studio, roundedBox } from './tuktuk3d.js';

const W = 360, H = 460, ROOF_PX = 140, LIFT = 1.1;

export function createGame3D(canvas, cargo) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(W, H, false);
  const scene = new THREE.Scene();
  studio(renderer, scene);

  const dist = H / 200 / Math.tan(THREE.MathUtils.degToRad(17.5));
  const camera = new THREE.PerspectiveCamera(35, W / H, 0.1, 60);
  camera.setViewOffset(W, H, 0, LIFT * 100, W, H); // vista un po' dall'alto senza deformare il piano

  const model = buildTuktuk({ luggage: false });
  const { tuk, phys, add, mats } = model;
  const k = ROOF_PX / 100 / 2.55, roofTop = 2.57 * k;
  tuk.scale.setScalar(k);
  tuk.position.x = 0.3 * k;
  tuk.rotation.y = -0.22;
  scene.add(tuk);

  // strada, sole e torri di Angkor
  const ground = new THREE.Mesh(new THREE.BoxGeometry(9, 0.6, 1.1), phys(0x4a2c35, { roughness: 0.9 }));
  scene.add(ground);
  const dark = new THREE.MeshBasicMaterial({ color: 0x2a1538, toneMapped: false });
  const sun = new THREE.Mesh(new THREE.CircleGeometry(1, 48), new THREE.MeshBasicMaterial({ color: 0xffe9a8, toneMapped: false }));
  const profile = [[1, 0], [0.96, 0.3], [0.72, 0.34], [0.74, 0.52], [0.52, 0.56], [0.52, 0.72], [0.3, 0.76], [0.26, 0.9], [0.05, 1]].map(([r, y]) => new THREE.Vector2(r, y));
  const towers = [[180, 190, 34], [112, 140, 27], [248, 140, 27], [52, 98, 22], [308, 98, 22]].map(([x, h, w]) => {
    const m = new THREE.Mesh(new THREE.LatheGeometry(profile, 16), dark);
    scene.add(m);
    return { m, x, h, w };
  });
  const base = new THREE.Mesh(new THREE.PlaneGeometry(14, 4), dark);
  scene.add(sun, base);

  let groundY = 0; // riga in pixel dove poggiano le ruote
  function place(roofY) {
    groundY = roofY + roofTop * 100;
    const eye = H / 200 + LIFT;
    // un punto lontano che, a torre vuota, cade sul pixel (x, y)
    const far = (mesh, x, y, z, size) => {
      const s = (dist - z) / dist, Y = (groundY - y) / 100, camY = (groundY - H / 2) / 100 + LIFT;
      mesh.position.set(((x - W / 2) / 100) * s, camY + (Y - camY) * s, z);
      return s * size;
    };
    ground.position.y = -0.3;
    towers.forEach(({ m, x, h, w }) => {
      const s = far(m, x, groundY - 14, -5, 0.01);
      m.scale.set(w * s, h * s, w * s);
    });
    sun.scale.setScalar(far(sun, W / 2, groundY - 125, -6, 0.68));
    base.scale.setScalar(far(base, W / 2, groundY - 16, -5.2, 1));
    base.position.y -= 2 * base.scale.y;
    return eye;
  }

  // etichetta stampata sul davanti di ogni bagaglio
  function label(text, w, h) {
    const c = document.createElement('canvas');
    c.width = w * 4; c.height = h * 4;
    const x = c.getContext('2d');
    x.scale(4, 4);
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = text.length > 3 ? "700 16px 'Oswald', sans-serif" : `${Math.min(28, h - 8)}px sans-serif`;
    x.fillStyle = '#1c1a18';
    x.fillText(text, w / 2, h / 2 + 1);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return new THREE.Mesh(new THREE.PlaneGeometry(w / 100, h / 100), new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false }));
  }

  const protos = new Map();
  function proto([icon, name, w, h, color]) {
    const g = new THREE.Group(), W3 = w / 100, H3 = h / 100;
    const mat = phys(new THREE.Color(color), { roughness: 0.4, clearcoat: 0.6 });
    if (icon === '🦆') {
      add(g, new THREE.SphereGeometry(0.5, 32, 20), mats.yellow, -0.04, -0.04, 0).scale.set(W3 * 0.95, H3 * 0.8, 0.5);
      add(g, new THREE.SphereGeometry(0.15, 24, 18), mats.yellow, 0.17, 0.16, 0);
      add(g, new THREE.ConeGeometry(0.06, 0.15, 16), phys(0xff7a2d), 0.36, 0.14, 0).rotation.z = -Math.PI / 2;
      [0.07, -0.07].forEach((z) => add(g, new THREE.SphereGeometry(0.022, 10, 8), phys(0x151417), 0.25, 0.21, z + 0.07));
    } else if (icon === '🥥') {
      add(g, new THREE.SphereGeometry(0.5, 32, 20), phys(0xa4693c, { roughness: 0.85 }), 0, 0, 0).scale.set(W3, H3, H3);
    } else {
      const depth = 0.55, person = ['Massimo', 'Alessia', 'Andrea'].includes(name);
      add(g, roundedBox(W3, H3, depth, 0.09), mat, 0, 0, 0);
      [-1, 1].forEach((side) => add(g, new THREE.BoxGeometry(0.06, H3 + 0.015, depth + 0.015), mats.leather, side * (W3 / 2 - 0.08), 0, 0));
      g.add(label(person ? `${icon} ${name}` : icon, w - 20, h));
      g.children.at(-1).position.z = depth / 2 + 0.012;
    }
    return g;
  }

  const live = new Map();
  const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1, 6), mats.chrome);
  scene.add(rope);

  function show(item, x, y, angle, seen) {
    let m = live.get(item.id);
    if (!m) {
      if (!protos.has(item.name)) protos.set(item.name, proto(cargo.find((c) => c[1] === item.name)));
      m = protos.get(item.name).clone();
      live.set(item.id, m);
      scene.add(m);
    }
    m.position.set((x - W / 2) / 100, (groundY - y - item.h / 2) / 100, 0);
    m.rotation.z = -angle;
    seen.add(item.id);
  }

  return {
    render(g, sway, roofY) {
      const eye = place(roofY);
      const seen = new Set();
      let y = roofY;
      g.stack.forEach((b, i) => { y -= b.h; show(b, b.x + sway(i), y, 0, seen); });
      g.falling.forEach((b) => show(b, b.x, b.y, b.a, seen));
      const it = g.item;
      if (it) show(it, it.x, it.y, 0, seen);
      live.forEach((m, id) => { if (!seen.has(id)) { scene.remove(m); live.delete(id); } });

      rope.visible = !!it && !it.dropping;
      if (rope.visible) {
        const from = (groundY - it.y) / 100, to = (groundY + g.cam) / 100 + 0.5;
        rope.position.set((it.x - W / 2) / 100, (from + to) / 2, 0);
        rope.scale.y = to - from;
      }
      camera.position.set(0, (groundY - H / 2 + g.cam) / 100 + eye - H / 200, dist);
      renderer.render(scene, camera);
    },
  };
}
