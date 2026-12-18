// Tortora — "Gira. Apri. Addenta.": cinque scatole da asporto su un piatto girevole (Three.js).
// Le scatole sono geometria pulita (box arrotondati) con la stampa disegnata su canvas: logo ufficiale,
// nome del panino demo, bollino DEMO. La scatola davanti si apre e ne esce la foto scontornata del panino.
import * as THREE from 'three';

const TAU = Math.PI * 2;
const W = 1.3, D = 1.3, HB = 0.38, HL = 0.36, R = 2.15, RAD = 0.07;
const KRAFT = '#C9A27A';

/* box con spigoli arrotondati: BoxGeometry suddiviso, ogni vertice spinto sulla superficie arrotondata */
function roundedBox(w, h, d, r, seg = 6) {
  const g = new THREE.BoxGeometry(w, h, d, seg, seg, seg);
  const p = g.attributes.position;
  const hw = w / 2 - r, hh = h / 2 - r, hd = d / 2 - r;
  const v = new THREE.Vector3(), inner = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    inner.set(Math.max(-hw, Math.min(hw, v.x)), Math.max(-hh, Math.min(hh, v.y)), Math.max(-hd, Math.min(hd, v.z)));
    v.sub(inner);
    if (v.lengthSq() > 0) v.normalize().multiplyScalar(r);
    v.add(inner);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}

/* ambiente da studio per i riflessi: stanza grigia con quattro softbox */
function studioEnv(renderer) {
  const s = new THREE.Scene();
  s.add(new THREE.Mesh(new THREE.BoxGeometry(12, 12, 12), new THREE.MeshBasicMaterial({ color: 0x3a3330, side: THREE.BackSide })));
  const box = (w, h, pos, k) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(k, k * 0.96, k * 0.9), side: THREE.DoubleSide }));
    m.position.set(...pos); m.lookAt(0, 0, 0); s.add(m);
  };
  box(7, 3, [0, 5.8, 0.5], 5);
  box(3, 5, [-5.8, 1.5, 1.5], 2.6);
  box(3, 5, [5.8, 1.2, -1], 1.6);
  box(5, 2.2, [0, 1.2, 5.8], 1.4);
  const pm = new THREE.PMREMGenerator(renderer);
  const tex = pm.fromScene(s, 0.035).texture;
  pm.dispose();
  return tex;
}

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  draw(ctx, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
function setFont(ctx, weight, px, condensed = true) {
  ctx.font = `${weight} ${px}px "Bricolage Grotesque", "Barlow Condensed", sans-serif`;
  if ('fontStretch' in ctx) ctx.fontStretch = condensed ? 'condensed' : 'normal';
}
function fitText(ctx, text, maxW, weight, px) {
  setFont(ctx, weight, px);
  const m = ctx.measureText(text).width;
  if (m > maxW) setFont(ctx, weight, Math.floor(px * maxW / m));
}
function kraft(ctx, w, h) {
  ctx.fillStyle = KRAFT; ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 1800; i++) {
    ctx.fillStyle = `rgba(${Math.random() < 0.5 ? '90,60,30' : '255,240,220'},${Math.random() * 0.08})`;
    ctx.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 1 + Math.random() * 3);
  }
}

/* materiali delle sei facce: 0 +x, 1 -x, 2 +y, 3 -y, 4 +z (davanti), 5 -z */
function boxMaterials(b, i, logo, envMap) {
  const mat = (map, rough = 0.5) => new THREE.MeshPhysicalMaterial({ map, roughness: rough, metalness: 0, clearcoat: 0.35, clearcoatRoughness: 0.45, envMap, envMapIntensity: 0.9 });
  const plain = canvasTex(64, 64, (ctx, w, h) => { ctx.fillStyle = b.bg; ctx.fillRect(0, 0, w, h); });
  const inside = canvasTex(512, 512, kraft);
  const ink = b.ink;
  const side = canvasTex(512, 160, (ctx, w, h) => {
    ctx.fillStyle = b.bg; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = ink; setFont(ctx, 700, 38, false); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('TORTORA · BURGERS & CO.', w / 2, h / 2);
  });
  const baseFront = canvasTex(1024, 300, (ctx, w, h) => {
    ctx.fillStyle = b.bg; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = ink; ctx.textBaseline = 'middle';
    fitText(ctx, b.name.toUpperCase(), w * 0.62, 800, 150);
    ctx.textAlign = 'left'; ctx.fillText(b.name.toUpperCase(), 60, h / 2 + 6);
    // bollino DEMO
    const cx = w - 140, cy = h / 2, r = 92;
    ctx.fillStyle = '#0E0B0A'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#F4EBDD'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(cx, cy, r - 10, 0, TAU); ctx.stroke();
    ctx.fillStyle = '#FFC144'; setFont(ctx, 800, 62); ctx.textAlign = 'center'; ctx.fillText('DEMO', cx, cy + 4);
  });
  const lidFront = canvasTex(1024, 300, (ctx, w, h) => {
    ctx.fillStyle = b.bg; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = ink; ctx.fillRect(60, h / 2 - 3, w - 120, 6);
    ctx.fillStyle = b.bg; ctx.fillRect(w / 2 - 230, h / 2 - 40, 460, 80);
    ctx.fillStyle = ink; setFont(ctx, 700, 46, false); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(`PANINO DEMO · 0${i + 1}/05`, w / 2, h / 2 + 2);
  });
  const lidTop = canvasTex(1024, 1024, (ctx, w, h) => {
    ctx.fillStyle = b.bg; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = ink; ctx.lineWidth = 8; ctx.strokeRect(56, 56, w - 112, h - 112);
    if (logo) {
      const lw = w * 0.7, lh = lw * 457 / 716;
      ctx.drawImage(logo, (w - lw) / 2, (h - lh) / 2 - 40, lw, lh);
    }
    ctx.fillStyle = ink; setFont(ctx, 700, 44, false); ctx.textAlign = 'center';
    ctx.fillText('GONNA LET OUR BURGY TALK', w / 2, h - 150);
  });
  const base = [mat(side), mat(side), mat(inside, 0.9), mat(plain), mat(baseFront), mat(plain)];
  const lid = [mat(side), mat(side), mat(lidTop), mat(inside, 0.9), mat(lidFront), mat(plain)];
  base[2].clearcoat = 0; lid[3].clearcoat = 0;
  return { base, lid };
}

export async function initSpin(section, burgers, { gsap, isMobile, reducedMotion, onChange }) {
  const canvas = section.querySelector('.spin__gl');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100);
  const envMap = studioEnv(renderer);

  const key = new THREE.DirectionalLight(0xfff4e6, 2.4);
  key.position.set(3.5, 7, 5);
  key.castShadow = true;
  key.shadow.mapSize.set(isMobile ? 1024 : 2048, isMobile ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 20 });
  key.shadow.bias = -0.0004;
  key.shadow.radius = 6;
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xffd9c2, 1.2);
  rim.position.set(-4, 3, -5);
  scene.add(rim);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8a6a55, 0.55));

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: 0.26 }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // risorse: logo ufficiale, font, foto scontornate
  const logo = await new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = 'media/brand/logo.svg'; });
  try { await document.fonts.load('800 100px "Bricolage Grotesque"'); await document.fonts.load('700 40px "Bricolage Grotesque"'); } catch (e) { /* font di riserva */ }
  const loader = new THREE.TextureLoader();
  const photos = await Promise.all(burgers.map((b) => new Promise((res) => loader.load(b.cut, (t) => { t.colorSpace = THREE.SRGBColorSpace; res(t); }, undefined, () => res(null)))));

  const table = new THREE.Group();
  scene.add(table);
  const baseGeo = roundedBox(W, HB, D, RAD);
  const lidGeo = roundedBox(W, HL, D, RAD);
  const boxes = burgers.map((b, i) => {
    const a = (i / burgers.length) * TAU;
    const g = new THREE.Group();
    g.position.set(Math.sin(a) * R, 0, Math.cos(a) * R);
    g.rotation.y = a;
    const m = boxMaterials(b, i, logo, envMap);
    const base = new THREE.Mesh(baseGeo, m.base);
    base.position.y = HB / 2;
    base.castShadow = base.receiveShadow = true;
    const hinge = new THREE.Group();
    hinge.position.set(0, HB, -D / 2);
    const lid = new THREE.Mesh(lidGeo, m.lid);
    lid.position.set(0, HL / 2 + 0.004, D / 2);
    lid.castShadow = lid.receiveShadow = true;
    hinge.add(lid);
    // il panino: foto scontornata su un piano che guarda sempre la camera
    const ph = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.875), new THREE.MeshBasicMaterial({ map: photos[i], transparent: true, toneMapped: false, depthWrite: false }));
    ph.position.set(0, HB, 0);
    ph.scale.setScalar(0.001);
    ph.renderOrder = 2;
    g.add(base, hinge, ph);
    table.add(g);
    base.userData.i = lid.userData.i = i;
    return { g, base, hinge, lid, ph, open: 0, drop: 0 };
  });

  // stato del giro
  const N = burgers.length, STEP = TAU / N;
  const st = { cur: 0, target: 0, index: 0, settled: true, settleT: 0, dragging: false, intro: reducedMotion ? 1 : 0 };
  const norm = (k) => ((k % N) + N) % N;
  function goTo(k) {
    st.target = k * STEP;
    st.settled = false;
    const idx = norm(k);
    if (idx !== st.index) { st.index = idx; onChange && onChange(idx); }
  }

  // input: trascina (mouse e touch orizzontale), clic su una scatola, pulsanti
  let sx = 0, sy = 0, sCur = 0, moved = false, pid = null;
  canvas.addEventListener('pointerdown', (e) => {
    pid = e.pointerId; sx = e.clientX; sy = e.clientY; sCur = st.target; moved = false; st.dragging = true;
  });
  window.addEventListener('pointermove', (e) => {
    if (!st.dragging || e.pointerId !== pid) return;
    const dx = e.clientX - sx, dy = e.clientY - sy;
    if (!moved && Math.abs(dx) > 6 && Math.abs(dx) > Math.abs(dy)) { moved = true; try { canvas.setPointerCapture(pid); } catch (er) { /* */ } }
    if (moved) { st.target = sCur - (dx / canvas.clientWidth) * TAU * 0.55; st.settled = false; }
  });
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  window.addEventListener('pointerup', (e) => {
    if (!st.dragging || e.pointerId !== pid) return;
    st.dragging = false;
    if (moved) { goTo(Math.round(st.target / STEP)); return; }
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(boxes.flatMap((b) => [b.base, b.lid]))[0];
    if (!hit) return;
    const i = hit.object.userData.i;
    if (i === st.index) { boxes[i].forced = !boxes[i].forced; return; }
    const curK = Math.round(st.target / STEP);
    let d = norm(i - norm(curK)); if (d > N / 2) d -= N;
    goTo(curK + d);
  });
  section.querySelectorAll('.spin__btn').forEach((btn) => btn.addEventListener('click', () => goTo(Math.round(st.target / STEP) + Number(btn.dataset.dir))));

  // dimensioni: su schermi verticali la camera arretra perché la scatola davanti resti grande e intera
  function resize() {
    const w = section.clientWidth, h = section.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const t = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const dist = Math.max(8.6, (2.5 / camera.aspect) / t);
    camera.position.set(0, dist * 0.3, dist);
    camera.lookAt(0, 0.55, R * 0.42);
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener('resize', resize);

  // render solo quando la sezione è a schermo
  let visible = false;
  new IntersectionObserver(([en]) => {
    visible = en.isIntersecting;
    if (visible && st.intro === 0) {
      st.intro = 0.0001;
      gsap.to(st, { intro: 1, duration: 1.6, ease: 'expo.out' });
    }
  }, { threshold: 0.15 }).observe(section);

  const ptr = { x: 0, y: 0, sx: 0, sy: 0 };
  section.addEventListener('pointermove', (e) => {
    const r = section.getBoundingClientRect();
    ptr.x = (e.clientX - r.left) / r.width - 0.5; ptr.y = (e.clientY - r.top) / r.height - 0.5;
  }, { passive: true });

  const clock = new THREE.Clock();
  const q = new THREE.Quaternion();
  gsap.ticker.add(() => {
    const dt = Math.min(clock.getDelta(), 0.05);
    if (!visible) return;
    const t = clock.elapsedTime;
    // giro con inerzia
    st.cur += (st.target - st.cur) * (st.dragging ? 0.25 : 0.085);
    if (!st.dragging && Math.abs(st.target - st.cur) < 0.002) { if (!st.settled) { st.settled = true; st.settleT = t; } } else st.settled = false;
    const intro = st.intro;
    table.rotation.y = -st.cur - (1 - intro) * TAU * 0.6;
    ptr.sx += (ptr.x - ptr.sx) * 0.05; ptr.sy += (ptr.y - ptr.sy) * 0.05;
    table.rotation.x = ptr.sy * 0.06;
    table.position.x = ptr.sx * 0.25;
    camera.getWorldQuaternion(q);
    boxes.forEach((b, i) => {
      const front = i === st.index;
      const wantOpen = front && ((st.settled && t - st.settleT > 0.25) || b.forced) && intro > 0.9 ? 1 : 0;
      if (!front) b.forced = false;
      b.open += (wantOpen - b.open) * (wantOpen ? 0.07 : 0.16);
      const o = b.open;
      const e = 1 - Math.pow(1 - o, 3);
      b.hinge.rotation.x = -e * 1.95;
      // caduta d'ingresso a cascata
      const di = Math.min(1, Math.max(0, intro * 1.6 - i * 0.12));
      b.g.position.y = (1 - (1 - Math.pow(1 - di, 3))) * 3.2 + (front ? Math.sin(t * 1.6) * 0.03 * (1 - o) : 0);
      b.g.visible = di > 0;
      // il panino sale fuori dalla scatola
      const s = Math.max(0.001, e);
      b.ph.scale.setScalar(s);
      b.ph.position.y = HB + e * 0.62;
      b.ph.position.z = e * 0.12;
      b.ph.material.opacity = Math.min(1, o * 2);
      b.ph.quaternion.copy(b.g.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(q));
    });
    void dt;
    renderer.render(scene, camera);
  });

  return { goTo, get index() { return st.index; } };
}
