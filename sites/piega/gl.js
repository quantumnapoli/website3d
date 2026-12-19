// PIEGA — scena Three.js: un solo canvas trasparente a tutto schermo, tra il fondo delle scene e i testi che stanno davanti.
// Il mondo è misurato in pixel: sul piano z = 0 un'unità vale un pixel CSS, così le bici si agganciano ai rettangoli del DOM.
// La camera è prospettica vera: quando si avvicina a un dettaglio è un dolly, non uno zoom.
import * as THREE from 'three';
import { createBike } from './bike.js';

const FOV = 30;
const LIGHT = new THREE.Vector3(0.16, -1, 0.42);   // direzione della luce per l'ombra a terra (nel riferimento dell'attore)

export function createGL(canvas, { mobile = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, stencil: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.autoClear = false;

  const scene = new THREE.Scene();
  scene.add(new THREE.AmbientLight(0xffffff, 1.9));
  const sun = new THREE.DirectionalLight(0xffffff, 1.3);
  sun.position.set(-0.45, 1, 0.95);
  scene.add(sun);
  const camera = new THREE.PerspectiveCamera(FOV, 1, 10, 10000);
  const world = new THREE.Group();
  scene.add(world);

  // ombra piena: la stessa geometria schiacciata a terra, un solo colore; lo stencil evita che i pezzi sovrapposti si sommino
  const shadowMat = new THREE.MeshBasicMaterial({
    color: 0x0a0d26, transparent: true, opacity: 0.17, depthTest: false, depthWrite: false,
    stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc, stencilZPass: THREE.ReplaceStencilOp,
  });
  const P = new THREE.Matrix4().set(
    1, -LIGHT.x / LIGHT.y, 0, 0,
    0, 0, 0, 0,
    0, -LIGHT.z / LIGHT.y, 1, 0,
    0, 0, 0, 1,
  );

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
    const root = new THREE.Group(), sh = new THREE.Group(), lift = new THREE.Group(), yaw = new THREE.Group();
    sh.matrixAutoUpdate = false;
    root.add(sh); sh.add(lift); lift.add(yaw); yaw.add(bike.root);
    root.visible = false;
    world.add(root);
    const a = {
      bike, root, vis: false, shadow: true, f: [-1, -1, -1], spin: 0, lastX: null,
      /** Applica una posa in coordinate schermo (px): x, y = punto di appoggio a terra; s = px per metro. */
      apply(p) {
        a.vis = !!p.vis;
        root.visible = a.vis;
        if (!a.vis) { a.lastX = null; return; }
        a.shadow = p.shadow !== false;
        root.position.set(p.x - S.W / 2, S.H / 2 - p.y, p.z || 0);
        root.scale.setScalar(p.s);
        root.rotation.x = p.tilt || 0;
        lift.position.y = p.lift || 0;
        lift.rotation.z = p.roll || 0;
        lift.scale.set(1, p.sq || 1, 1);
        yaw.rotation.y = -(p.yaw || 0);
        bike.root.position.x = p.cx || 0;
        const f1 = p.f1 || 0, f2 = p.f2 || 0, f3 = p.f3 || 0;
        if (f1 !== a.f[0] || f2 !== a.f[1] || f3 !== a.f[2]) { a.f = [f1, f2, f3]; bike.setFold(f1, f2, f3); }
        // le ruote girano quando la bici avanza sullo schermo
        if (a.lastX !== null && Math.abs(p.x - a.lastX) < S.W * 0.4) a.spin += ((p.x - a.lastX) / (0.25 * p.s)) * Math.cos(p.yaw || 0);
        a.lastX = p.x;
        bike.setSpin(a.spin + (p.spin || 0));
        bike.setSteer(p.steer || 0);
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
        const c = new THREE.Color(hex);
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

  function render() {
    syncCam();
    renderer.clear(true, true, true);
    let any = false;
    for (const a of actors) {
      const on = a.vis && a.shadow;
      a.root.visible = on;
      if (on) { a.root.children[0].matrix.copy(P); a.root.children[0].matrixWorldNeedsUpdate = true; any = true; }
    }
    if (any) {
      scene.overrideMaterial = shadowMat;
      renderer.render(scene, camera);
      scene.overrideMaterial = null;
      renderer.clearDepth();
    }
    for (const a of actors) {
      a.root.visible = a.vis;
      a.root.children[0].matrix.identity(); a.root.children[0].matrixWorldNeedsUpdate = true;
    }
    renderer.render(scene, camera);
  }

  /** Proietta un punto del mondo (px) sullo schermo con la camera corrente. */
  function project(x, y, z) {
    syncCam();
    v3.set(x, y, z).project(camera);
    return { x: (v3.x + 1) * 0.5 * S.W, y: (1 - v3.y) * 0.5 * S.H };
  }

  function warm() { renderer.compile(scene, camera); }

  return { is3d: true, S, cam, actors, addActor, resize, render, project, warm, renderer };
}
