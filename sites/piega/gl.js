// PIEGA — scena Three.js: un solo canvas trasparente a tutto schermo, tra il fondo delle scene e i testi che stanno davanti.
// Il mondo è misurato in pixel: sul piano z = 0 un'unità vale un pixel CSS, così le bici si agganciano ai rettangoli del DOM.
// La camera è prospettica vera: quando si avvicina a un dettaglio è un dolly, non uno zoom.
// Resa fisica: ambiente RoomEnvironment filtrato con PMREM (riflessi su vernice e metalli), tone mapping ACES, una luce
// direzionale con ombre morbide su un piano invisibile sotto ogni bici, più un'ombra di contatto sfocata sotto le ruote.
// Le pagine restano piatte: sono le bici a essere vere.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createBike, QUALITY, paintColor } from './bike.js';

const FOV = 30;
const SUN = new THREE.Vector3(-0.42, 1, 0.5).normalize();   // da dove arriva la luce (alto, un po' a sinistra e davanti)

/** Macchia radiale morbida (per l'ombra di contatto), disegnata una volta su un canvas. */
function blobTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(0,0,0,1)');
  g.addColorStop(0.35, 'rgba(0,0,0,0.55)');
  g.addColorStop(0.7, 'rgba(0,0,0,0.14)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function createGL(canvas, { mobile = false } = {}) {
  QUALITY.lite = mobile;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;                   // l'ombra si ricalcola solo quando si ridisegna

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  scene.environment = pmrem.fromScene(room, 0.035).texture;
  scene.environmentIntensity = 0.95;
  room.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
  pmrem.dispose();

  const sun = new THREE.DirectionalLight(0xfff4e8, 2.1);
  sun.castShadow = true;
  const sm = mobile ? 1024 : 2048;
  sun.shadow.mapSize.set(sm, sm);
  sun.shadow.radius = 4;
  sun.shadow.bias = -0.0004;
  scene.add(sun, sun.target);
  const fill = new THREE.HemisphereLight(0xffffff, 0x8a8fb0, 0.35);
  scene.add(fill);

  const camera = new THREE.PerspectiveCamera(FOV, 1, 10, 10000);
  const world = new THREE.Group();
  scene.add(world);

  const blobTex = blobTexture();
  const blobGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const groundGeo = new THREE.PlaneGeometry(2.3, 1.3).rotateX(-Math.PI / 2);

  const S = { W: 1, H: 1, D: 1 };
  const cam = { x: 0, y: 0, z: 1, tx: 0, ty: 0, tz: 0 };
  const actors = [];
  const v3 = new THREE.Vector3();

  function resize(W, H) {
    S.W = W; S.H = H;
    S.D = H / (2 * Math.tan((FOV * Math.PI) / 360));
    const dpr = Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.near = S.D * 0.04; camera.far = S.D * 4;
    camera.updateProjectionMatrix();
    cam.x = cam.y = cam.tx = cam.ty = cam.tz = 0; cam.z = S.D;
  }

  function addActor(variant, over) {
    const bike = createBike(variant, over);
    // root: posizione, scala, inclinazione della scena · ground: terra (non salta) · lift: salto e rollio · yaw: giro
    const root = new THREE.Group(), ground = new THREE.Group(), lift = new THREE.Group(), yaw = new THREE.Group();
    root.add(ground, lift); lift.add(yaw); yaw.add(bike.root);
    // piano che raccoglie l'ombra della luce (invisibile, mostra solo l'ombra)
    const shMat = new THREE.ShadowMaterial({ color: 0x0a0d26, opacity: 0.3, depthWrite: false });
    const plane = new THREE.Mesh(groundGeo, shMat);
    plane.receiveShadow = true;
    plane.renderOrder = -2;
    ground.add(plane);
    // ombra di contatto: due macchie sotto le ruote e una lunga sotto la bici
    const blobMat = new THREE.MeshBasicMaterial({ map: blobTex, color: 0x0a0d26, transparent: true, opacity: 0.55, depthWrite: false, toneMapped: false });
    const blobs = [0, 1, 2].map((i) => {
      const m = new THREE.Mesh(blobGeo, blobMat);
      m.renderOrder = -1;
      m.scale.set(i === 2 ? 1.5 : 0.3, 1, i === 2 ? 0.34 : 0.14);
      if (i === 2) m.material = blobMat.clone();
      ground.add(m);
      return m;
    });
    blobs[2].material.opacity = 0.22;
    root.visible = false;
    world.add(root);
    const a = {
      bike, root, vis: false, shadow: true, f: [-1, -1, -1], spin: 0, lastX: null, cx: 0,
      /** Applica una posa in coordinate schermo (px): x, y = punto di appoggio a terra; s = px per metro. */
      apply(p) {
        a.vis = !!p.vis;
        root.visible = a.vis;
        if (!a.vis) { a.lastX = null; return; }
        a.shadow = p.shadow !== false;
        ground.visible = a.shadow;
        root.position.set(p.x - S.W / 2, S.H / 2 - p.y, p.z || 0);
        root.scale.setScalar(p.s);
        root.rotation.x = p.tilt || 0;
        const lf = p.lift || 0;
        lift.position.y = lf;
        lift.rotation.z = p.roll || 0;
        lift.scale.set(1, p.sq || 1, 1);
        yaw.rotation.y = ground.rotation.y = -(p.yaw || 0);
        bike.root.position.x = p.cx || 0;
        const f1 = p.f1 || 0, f2 = p.f2 || 0, f3 = p.f3 || 0;
        const folded = f1 !== a.f[0] || f2 !== a.f[1] || f3 !== a.f[2];
        if (folded) { a.f = [f1, f2, f3]; bike.setFold(f1, f2, f3); }
        // le ruote girano quando la bici avanza sullo schermo
        if (a.lastX !== null && Math.abs(p.x - a.lastX) < S.W * 0.4) a.spin += ((p.x - a.lastX) / (0.25 * p.s)) * Math.cos(p.yaw || 0);
        a.lastX = p.x;
        bike.setSpin(a.spin + (p.spin || 0));
        bike.setSteer(p.steer || 0);
        // ombra di contatto: segue le ruote (anche da piegata) e si apre quando la bici si stacca da terra
        if (folded || a.cx !== p.cx || a.lf !== lf) {
          a.cx = p.cx; a.lf = lf;
          const [cr, cf] = bike.contacts(), cx = p.cx || 0, k = Math.max(0, 1 - lf / 0.25);
          blobs[0].position.set(cr.x + cx, 0.001, cr.z); blobs[1].position.set(cf.x + cx, 0.001, cf.z);
          blobs[2].position.set((cr.x + cf.x) / 2 + cx, 0.0005, (cr.z + cf.z) / 2);
          blobs[2].scale.x = Math.max(0.5, Math.hypot(cf.x - cr.x, cf.z - cr.z) + 0.35);
          blobs[2].rotation.y = -Math.atan2(cf.z - cr.z, cf.x - cr.x);
          blobMat.opacity = 0.55 * k * k;
          blobs[2].material.opacity = 0.22 * k;
          const g = 1 + (1 - k) * 0.8;
          blobs[0].scale.set(0.3 * g, 1, 0.14 * g); blobs[1].scale.set(0.3 * g, 1, 0.14 * g);
        }
      },
      /** Posizione nel mondo (px) di un punto di interesse della bici. */
      anchor(name, out = new THREE.Vector3()) {
        root.updateWorldMatrix(true, true);
        return bike.anchors[name].getWorldPosition(out);
      },
      /** Lo stesso punto in coordinate schermo. */
      screen(name) {
        syncCam();
        a.anchor(name, v3).project(camera);
        return { x: (v3.x + 1) * 0.5 * S.W, y: (1 - v3.y) * 0.5 * S.H, front: v3.z < 1 };
      },
      setColor(hex, dur = 0.6) {
        const c = paintColor(hex);
        if (!dur) { bike.mats.frame.color.copy(c); return; }
        window.gsap.to(bike.mats.frame.color, { r: c.r, g: c.g, b: c.b, duration: dur, ease: 'power2.out' });
      },
      /** Cambia le ruote: si stringono, si scambiano, tornano con un colpo di rotazione. */
      setWheels(type, animate = true) {
        const { rearWheel, frontWheel } = bike.parts, ws = [rearWheel.scale, frontWheel.scale];
        if (!animate) { bike.setWheels(type); return; }
        window.gsap.timeline()
          .to(ws, { x: 0.55, y: 0.55, z: 0.55, duration: 0.16, ease: 'power2.in' })
          .add(() => bike.setWheels(type))
          .to(ws, { x: 1, y: 1, z: 1, duration: 0.6, ease: 'back.out(2.6)' })
          .to(a, { spin: a.spin + 7, duration: 1.1, ease: 'power3.out' }, 0.1);
      },
      setBar(type, animate = true) {
        const sc = bike.parts.bar.scale;
        if (!animate) { bike.setBar(type); return; }
        window.gsap.timeline()
          .to(sc, { x: 0.3, y: 0.3, z: 0.05, duration: 0.16, ease: 'power2.in' })
          .add(() => bike.setBar(type))
          .to(sc, { x: 1, y: 1, z: 1, duration: 0.6, ease: 'back.out(2.4)' });
      },
    };
    actors.push(a);
    return a;
  }

  function syncCam() {
    camera.position.set(cam.x, cam.y, cam.z);
    camera.lookAt(cam.tx, cam.ty, cam.tz);
    camera.updateMatrixWorld();
  }

  // la camera dell'ombra abbraccia solo le bici visibili: più nitida, meno lavoro
  const box = new THREE.Box3(), sph = new THREE.Sphere(), tmp = new THREE.Vector3();
  function fitShadow() {
    box.makeEmpty();
    let any = false;
    for (const a of actors) {
      if (!a.vis || !a.shadow) continue;
      any = true;
      a.root.getWorldPosition(tmp);
      const r = a.root.scale.x * 0.95;
      box.expandByPoint(tmp.clone().addScalar(-r)); box.expandByPoint(tmp.clone().addScalar(r).setY(tmp.y + r * 1.2));
    }
    sun.castShadow = any;
    if (!any) return;
    box.getBoundingSphere(sph);
    const R = sph.radius;
    sun.target.position.copy(sph.center);
    sun.position.copy(sph.center).addScaledVector(SUN, R * 3);
    const c = sun.shadow.camera;
    c.left = -R; c.right = R; c.top = R; c.bottom = -R; c.near = R * 1.5; c.far = R * 4.5;
    c.updateProjectionMatrix();
    sun.target.updateMatrixWorld();
    sun.shadow.normalBias = (2 * R) / sm * 1.2;              // un texel e poco più: niente acne sulle superfici
    renderer.shadowMap.needsUpdate = true;
  }

  function render() {
    syncCam();
    fitShadow();
    renderer.render(scene, camera);
  }

  /** Proietta un punto del mondo (px) sullo schermo con la camera corrente. */
  function project(x, y, z) {
    syncCam();
    v3.set(x, y, z).project(camera);
    return { x: (v3.x + 1) * 0.5 * S.W, y: (1 - v3.y) * 0.5 * S.H };
  }

  /** Compila gli shader prima dell'ingresso; dove il browser lo permette, senza bloccare il contatore. */
  async function warm() {
    for (const a of actors) a.root.visible = true;
    if (renderer.extensions.has('KHR_parallel_shader_compile')) await renderer.compileAsync(scene, camera);
    else renderer.compile(scene, camera);
    for (const a of actors) a.root.visible = a.vis;
  }

  return { is3d: true, S, cam, actors, addActor, resize, render, project, warm, renderer };
}
