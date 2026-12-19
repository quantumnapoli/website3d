import {
  THREE, gsap, ScrollTrigger, createStage, smoothScroll, autoReveal, boot,
  loadTexture, webglAvailable, noWebGLFallback, customCursor, particles, isMobile,
} from './_shared/engine/core.js';

const registry = await fetch('sites.json').then((r) => r.json()).catch(() => ({ sites: [] }));
// i siti con "lab": false restano online ma non compaiono nel Lab
const sites = (registry.sites || []).filter((s) => s.lab !== false);
document.querySelectorAll('[data-count]').forEach((el) => { el.textContent = sites.length || 11; });
const isLive = (s) => s.status === 'live' && !!s.url;
document.querySelectorAll('[data-live]').forEach((el) => { el.textContent = sites.filter(isLive).length; });

/* ---------- griglie progetti: prima collezione (food) Immersive Collection Vol. 02 e Flat Depth Collection Vol. 03 ---------- */
const grid = document.getElementById('grid');
const grid2 = document.getElementById('grid2');
const vol2 = sites.filter((s) => s.collection === 'vol-02');
const grid3 = document.getElementById('grid3');
const vol3 = sites.filter((s) => s.collection === 'vol-03');
const food = sites.filter((s) => s.collection !== 'vol-02' && s.collection !== 'vol-03');
if (!vol2.length && grid2) grid2.closest('section').remove();
if (!vol3.length && grid3) grid3.closest('section').remove();
const renderCard = (target) => (s, i) => {
  const li = document.createElement('li');
  const live = isLive(s);
  li.className = 'card' + (live ? '' : ' is-wip');
  li.setAttribute('data-reveal', '');
  const href = live ? s.url : '#works';
  const c = s.colors || {};
  li.innerHTML = `
    <a href="${href}" ${live ? '' : 'aria-disabled="true"'} data-accent="${c.accent || '#ff5a1f'}" data-name="${s.name}">
      <div class="card__media" style="background:${c.bg || '#1b1814'}">
        <span class="card__status ${live ? 'is-live' : ''}"><i></i>${live ? 'Online' : 'In produzione'}</span>
        ${s.thumb ? `<img src="thumbs/${s.thumb}" alt="${s.name}: anteprima del concept" loading="lazy">` : `<div class="card__swatch" style="color:${c.accent || '#fff'}">${s.name}</div>`}
        ${s.preview ? `<video src="thumbs/${s.preview}" muted loop playsinline preload="none"></video>` : ''}
      </div>
      <div class="card__meta">
        <div>
          <h3>${s.name}</h3>
          <p>${s.concept || s.category || ''}</p>
          <span class="card__go">${live ? "Entra nell'esperienza →" : 'In arrivo'}</span>
        </div>
        <span class="card__num">${String(i + 1).padStart(2, '0')}</span>
      </div>
    </a>`;
  const v = li.querySelector('video');
  if (v) {
    li.addEventListener('mouseenter', () => { v.preload = 'auto'; v.play().catch(() => {}); });
    li.addEventListener('mouseleave', () => v.pause());
  }
  target.appendChild(li);
};
food.forEach(renderCard(grid));
if (grid2) vol2.forEach(renderCard(grid2));
if (grid3) vol3.forEach(renderCard(grid3));

/* ---------- apertura progetto con transizione ---------- */
function openProject(url, name, accent) {
  const wipe = document.querySelector('.wipe');
  const label = wipe.querySelector('.wipe__label');
  label.textContent = name;
  wipe.style.background = accent;
  gsap.timeline({ onComplete: () => { window.location.href = url; } })
    .set(wipe, { transformOrigin: 'bottom' })
    .to(wipe, { scaleY: 1, duration: 0.7, ease: 'expo.inOut' })
    .to(label, { opacity: 1, y: 0, duration: 0.4 }, '-=0.2');
}
const onGridClick = (e) => {
  const a = e.target.closest('a');
  if (!a) return;
  e.preventDefault();
  if (a.getAttribute('aria-disabled')) return;
  if (e.metaKey || e.ctrlKey) { window.open(a.href, '_blank', 'noopener'); return; }
  openProject(a.href, a.dataset.name, a.dataset.accent);
};
grid.addEventListener('click', onGridClick);
if (grid2) grid2.addEventListener('click', onGridClick);
// ritorno dalla cache del browser (tasto indietro): resetta la tendina
window.addEventListener('pageshow', () => { gsap.set('.wipe', { scaleY: 0 }); gsap.set('.wipe__label', { opacity: 0 }); });

smoothScroll();
customCursor();
autoReveal();

/* ---------- tunnel 3D ---------- */
const pending = [];
if (!webglAvailable()) {
  noWebGLFallback();
} else {
  const stage = createStage({ fov: 40, cameraPosition: [0, 0, 6], exposure: 1.05 });
  const { scene, camera } = stage;
  scene.fog = new THREE.Fog(0x0d0b09, 6, 30);

  const list = sites.length ? sites : Array.from({ length: 11 }, (_, i) => ({ name: `Concept ${i + 1}`, colors: {} }));
  const pts = [];
  const N = list.length;
  for (let i = 0; i <= N + 1; i++) {
    const a = i * 1.15;
    pts.push(new THREE.Vector3(Math.sin(a) * 2.2, Math.cos(a * 0.7) * 1.1, -i * 7));
  }
  const curve = new THREE.CatmullRomCurve3(pts);

  const cards = [];
  const geo = new THREE.PlaneGeometry(3.2, 4, 1, 1);
  list.forEach((s, i) => {
    const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color((s.colors && s.colors.bg) || '#2a241d'), transparent: true, side: THREE.DoubleSide });
    const m = new THREE.Mesh(geo, mat);
    const t = (i + 1) / (N + 1);
    const p = curve.getPointAt(t);
    const off = (i % 2 ? 1 : -1) * (isMobile ? 0.6 : 1.8);
    m.position.set(p.x + off, p.y, p.z);
    m.rotation.y = -off * 0.18;
    m.userData = { site: s, t };
    scene.add(m);
    cards.push(m);
    if (s.thumb) pending.push(loadTexture(`thumbs/${s.thumb}`).then((tex) => { if (tex) { mat.map = tex; mat.color.set(0xffffff); mat.needsUpdate = true; } }));
    else {
      // card tipografica col nome del brand
      const c = document.createElement('canvas'); c.width = 512; c.height = 640;
      const ctx = c.getContext('2d');
      ctx.fillStyle = (s.colors && s.colors.bg) || '#2a241d'; ctx.fillRect(0, 0, 512, 640);
      ctx.fillStyle = (s.colors && s.colors.accent) || '#f4efe6';
      ctx.font = '400 72px "Instrument Serif", serif'; ctx.textAlign = 'center';
      ctx.fillText(s.name, 256, 330);
      const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
      mat.map = tex; mat.color.set(0xffffff);
    }
  });

  const dust = particles({ count: isMobile ? 500 : 1200, spread: [16, 10, N * 8], size: 0.04, color: 0xf4efe6, opacity: 0.5 });
  dust.position.z = -N * 3.5;
  scene.add(dust);

  /* hero: anello 3D delle 11 esperienze, agganciato alla camera */
  scene.add(camera);
  const ring = new THREE.Group();
  const ringR = isMobile ? 2.3 : 3.1;
  const ringGeo = new THREE.PlaneGeometry(1.5, 1.875);
  list.forEach((s, i) => {
    const a = (i / list.length) * Math.PI * 2;
    const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color((s.colors && s.colors.bg) || '#2a241d'), transparent: true, side: THREE.DoubleSide, depthWrite: false });
    const m = new THREE.Mesh(ringGeo, mat);
    m.position.set(Math.sin(a) * ringR, 0, Math.cos(a) * ringR);
    m.rotation.y = a;
    ring.add(m);
    if (s.thumb) pending.push(loadTexture(`thumbs/${s.thumb}`).then((tex) => { if (tex) { mat.map = tex; mat.color.set(0xffffff); mat.needsUpdate = true; } }));
  });
  ring.position.set(isMobile ? 0 : 4.1, isMobile ? -3.5 : -0.4, -11.5);
  ring.rotation.x = 0.12;
  camera.add(ring);
  const heroState = { o: 1 };
  gsap.to(heroState, { o: 0, ease: 'none', scrollTrigger: { trigger: '#intro', start: 'top top', end: 'bottom 20%', scrub: true } });

  const hudIdx = document.querySelector('.tunnel__idx');
  const hudName = document.querySelector('.tunnel__name');
  const hudCat = document.querySelector('.tunnel__cat');
  const state = { p: 0 };
  gsap.to(state, { p: 1, ease: 'none', scrollTrigger: { trigger: '#tunnel', start: 'top bottom', end: 'bottom top', scrub: 1.4 } });

  let current = -1;
  const look = new THREE.Vector3();
  stage.onFrame((time, dt, ptr) => {
    const t = THREE.MathUtils.clamp(state.p, 0, 0.999);
    const pos = curve.getPointAt(t);
    curve.getPointAt(Math.min(t + 0.02, 1), look);
    camera.position.set(pos.x + ptr.sx * 0.4, pos.y + ptr.sy * 0.3, pos.z + 5);
    camera.lookAt(look.x, look.y, look.z);
    // anello della hero
    ring.visible = heroState.o > 0.01;
    ring.rotation.y = time * 0.18 + ptr.sx * 0.6;
    ring.rotation.x = 0.12 - ptr.sy * 0.15;
    ring.children.forEach((m) => { m.material.opacity = heroState.o; });
    // card più vicina = progetto attivo
    let best = 0, bd = Infinity;
    cards.forEach((c, i) => {
      const d = Math.abs(c.userData.t - t);
      if (d < bd) { bd = d; best = i; }
      c.position.y += Math.sin(time * 0.8 + i) * 0.0015;
      const near = THREE.MathUtils.clamp(1 - Math.abs(c.position.z - camera.position.z + 5) / 12, 0, 1);
      c.material.opacity = (0.25 + near * 0.75) * (1 - heroState.o * 0.9);
    });
    if (best !== current) {
      current = best;
      const s = cards[best].userData.site;
      hudIdx.textContent = String(best + 1).padStart(2, '0');
      hudName.textContent = s.name;
      hudCat.textContent = s.category || '';
      gsap.fromTo([hudName, hudCat], { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, stagger: 0.05 });
    }
    dust.rotation.z = time * 0.01;
  });

  // click sulle card 3D
  const ray = new THREE.Raycaster();
  window.addEventListener('click', (e) => {
    const r = document.getElementById('tunnel').getBoundingClientRect();
    if (r.top > innerHeight * 0.5 || r.bottom < innerHeight) return;
    ray.setFromCamera({ x: (e.clientX / innerWidth) * 2 - 1, y: -(e.clientY / innerHeight) * 2 + 1 }, camera);
    const hit = ray.intersectObjects(cards)[0];
    const st = hit && hit.object.userData.site;
    if (st && isLive(st)) openProject(st.url, st.name, (st.colors && st.colors.accent) || '#ff5a1f');
  });

  // il canvas sfuma quando si arriva alla griglia
  gsap.to('#gl', { opacity: 0, ease: 'none', scrollTrigger: { trigger: '#works', start: 'top bottom', end: 'top 40%', scrub: true } });
  // nella hero il tunnel è già visibile in profondità e "respira" col puntatore
  gsap.fromTo('#gl', { opacity: 1 }, { opacity: 1, ease: 'none', scrollTrigger: { trigger: '#tunnel', start: 'top bottom', end: 'top 40%', scrub: true } });
}

boot(pending);
