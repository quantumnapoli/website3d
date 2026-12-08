// Pianta del caricamento, passo 1: mappe di altezza dall'alto della scena vera (full.png, cut.png, meta.json)
import { createRequire } from 'node:module'; import fs from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
// uso: con il sito servito su http://localhost:8811 (python3 -m http.server 8811 in sites/2buttons-loft)
const OUT = process.env.OUT || '/tmp/2buttons-plan/'; fs.mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await (await b.newContext({ viewport: { width: 800, height: 450 } })).newPage();
await page.goto('http://localhost:8811/?q=high');
await page.waitForFunction(() => window.__loft && document.documentElement.classList.contains('is-ready'), null, { timeout: 180000 });
await page.waitForTimeout(3000);
const res = await page.evaluate(async () => {
  const THREE = await import('/_shared/vendor/three.module.min.js');
  const L = window.__loft, scene = window.__exp.stage.scene;
  // niente persone nella pianta
  const people = [L.zones.mind.person, L.zones.strategy.person, L.barman?.root, L.barman?.group].filter((o) => o && o.isObject3D);
  people.forEach((o) => { o.visible = false; });
  // né particelle né linee: solo i solidi
  const off = []; scene.traverse((o) => { if ((o.isPoints || o.isLine || o.isSprite) && o.visible) { o.visible = false; off.push(o); } });
  const X0 = -12.2, X1 = 10.2, Z0 = -6.2, Z1 = 6.2, PX = 100;
  const W = Math.round((X1 - X0) * PX), H = Math.round((Z1 - Z0) * PX);
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const r = new THREE.WebGLRenderer({ canvas: cv, preserveDrawingBuffer: true, antialias: false });
  r.setPixelRatio(1); r.setSize(W, H, false);
  const mat = new THREE.ShaderMaterial({
    vertexShader: `varying float vY; void main(){ vec4 p = vec4(position, 1.0);
      #ifdef USE_INSTANCING
      p = instanceMatrix * p;
      #endif
      vec4 w = modelMatrix * p; vY = w.y; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `varying float vY; void main(){ float v = clamp((vY + 1.0) / 8.0, 0.0, 1.0) * 65535.0; gl_FragColor = vec4(floor(v / 256.0) / 255.0, mod(v, 256.0) / 255.0, 0.0, 1.0); }`,
    side: THREE.DoubleSide,
  });
  const cam = new THREE.OrthographicCamera(X0, X1, -Z0, -Z1, 0.1, 100);
  cam.position.set(0, 30, 0); cam.up.set(0, 0, -1); cam.lookAt(0, 0, 0);
  // l'ortografica guarda in giù con -z in alto: left/right = x, top/bottom = -z
  cam.left = X0; cam.right = X1; cam.top = -Z0; cam.bottom = -Z1; cam.updateProjectionMatrix();
  scene.overrideMaterial = mat;
  const bg = scene.background; scene.background = new THREE.Color(0, 0, 0); const fog = scene.fog; scene.fog = null;
  const shot = (cut) => { cam.near = 30 - cut; cam.far = 31.5; cam.updateProjectionMatrix(); r.setClearColor(0x000000, 1); r.render(scene, cam); return cv.toDataURL('image/png'); };
  const full = shot(9), cut = shot(1.7);
  scene.overrideMaterial = null; scene.background = bg; scene.fog = fog; people.forEach((o) => { o.visible = true; }); off.forEach((o) => { o.visible = true; });
  const v = (o) => o.toArray().map((x) => +x.toFixed(2));
  const pos = (o) => v(o.getWorldPosition(new THREE.Vector3()));
  const Z = L.zones;
  return { W, H, X0, Z0, PX, full, cut, anchors: Object.fromEntries(Object.entries(Z).filter(([, z]) => z && z.anchor).map(([k, z]) => [k, v(z.anchor)])),
    bar: pos(Z.bar.bar), dj: Z.bar.djAnchor ? v(Z.bar.djAnchor) : null, pool: Z.method.center ? v(Z.method.center) : null, bath: L.bath?.B ? L.bath.B : null };
});
for (const k of ['full', 'cut']) fs.writeFileSync(OUT + k + '.png', Buffer.from(res[k].split(',')[1], 'base64'));
delete res.full; delete res.cut;
fs.writeFileSync(OUT + 'meta.json', JSON.stringify(res, null, 1));
console.log(JSON.stringify(res));
await b.close();
