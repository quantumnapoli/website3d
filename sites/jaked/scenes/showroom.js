// 03 — RACING & SWIMMING · PERFORMANCE OBJECTS
// Showroom 3D e configuratore: il prodotto determina il colore dello spazio, delle luci, della tipografia
// e della grafica. Cambio prodotto senza ricaricare: il precedente ruota e si allontana sfilandosi in fibre,
// il nuovo entra ricomponendosi.
import * as THREE from 'three';
import { studioEnv, projectTo, declutterHotspots, isMobile, reducedMotion, disposeTree } from '../lib/gl.js';
import { buildSuit } from '../models/suit.js';
import { buildGoggles, buildCap, buildPullBuoy } from '../models/gear.js';
import { products, textureNames, universes, formatPrice, cartItem } from '../data/products.js';

const gsap = window.gsap;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

function buildModel(p, variant, tex) {
  const opts = { color: variant.hex, accent: variant.env.accent, texture: tex, detail: isMobile ? 0.6 : 1 };
  if (p.model === 'goggles') return buildGoggles(opts);
  if (p.model === 'cap') return buildCap(opts);
  if (p.model === 'pullbuoy') return buildPullBuoy(opts);
  return buildSuit(p.model, opts);
}

export function mountShowroom(gl, { section, lang, cart, toast, setTone }) {
  const scene = new THREE.Scene();
  const env = studioEnv(gl.renderer, { top: 0x2a3550, bottom: 0x05070b });
  scene.environment = env;
  const cam = new THREE.PerspectiveCamera(30, 1, 0.05, 80);
  const hemi = new THREE.HemisphereLight(0xbcd2ff, 0x0b0d10, 0.5); scene.add(hemi);
  const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(-3, 4, 5); scene.add(key);
  const rim = new THREE.DirectionalLight(0xF36B10, 3); rim.position.set(4, 2, -3); scene.add(rim);
  const glow = new THREE.PointLight(0x008CFF, 6, 8, 1.6); glow.position.set(0, -1.6, 1.2); scene.add(glow);

  // pavimento riflettente, sfumato ai bordi: è la superficie che diventerà il mare
  const floorTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const x = c.getContext('2d'); const g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.6, 'rgba(255,255,255,0.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 256, 256); return new THREE.CanvasTexture(c);
  })();
  const floor = new THREE.Mesh(new THREE.CircleGeometry(3.2, 96), new THREE.MeshStandardMaterial({ color: 0x0b1120, metalness: 1, roughness: 0.22, transparent: true, alphaMap: floorTex, envMapIntensity: 1.2 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -1.28;
  scene.add(floor);

  const holder = new THREE.Group();
  scene.add(holder);

  const ui = {
    giant: document.querySelector('.show__giant-in'),
    rail: section.querySelector('.rail'),
    tabs: [...section.querySelectorAll('.universe [data-universe]')],
    claim: section.querySelector('.universe__claim'),
    cat: section.querySelector('.panel__cat'), name: section.querySelector('.panel__name'), desc: section.querySelector('.panel__desc'),
    price: section.querySelector('.panel__price-v'), link: section.querySelector('.panel__link'),
    sw: section.querySelector('.swatches'), tx: section.querySelector('.textures'), sz: section.querySelector('.sizes'),
    texRow: section.querySelector('.panel__row--tex'),
    add: section.querySelector('.panel__add'), explode: section.querySelector('[data-act="explode"]'), zoom: section.querySelector('[data-act="zoom"]'),
    hs: section.querySelector('.hotspots[data-scene="show"]'), panel: section.querySelector('.panel'),
  };

  const S = {
    universe: 'racing', product: null, variant: null, texture: 'solid', size: null,
    yaw: 0, vyaw: 0, zoom: 0, entry: 1, exit: 0, current: null, busy: false,
  };
  const cache = new Map();

  // ----- ambiente guidato dalla variante -----
  function applyEnv(envd, instant = false) {
    const d = instant ? 0 : 1.1;
    gsap.to(document.documentElement, {
      '--s-bg': envd.bg, '--s-bg2': envd.bg2, '--s-fg': envd.fg, '--s-accent': envd.accent, '--s-muted': envd.muted,
      duration: d, ease: 'power2.inOut',
    });
    const bright = envd.light === 'bright';
    gsap.to(rim.color, { ...new THREE.Color(envd.accent), duration: d });
    gsap.to(glow.color, { ...new THREE.Color(envd.glow), duration: d });
    gsap.to(key, { intensity: bright ? 2.8 : 2.2, duration: d });
    gsap.to(hemi, { intensity: bright ? 1.4 : 0.5, duration: d });
    gsap.to(floor.material.color, { ...new THREE.Color(bright ? envd.bg2 : '#0b1120'), duration: d });
    gl.renderer.toneMappingExposure = bright ? 1.08 : 1;
    section.dataset.tone = bright ? 'light' : 'dark';
    setTone && setTone();
  }

  // ----- costruzione UI -----
  const L = () => lang();
  function renderRail() {
    ui.rail.innerHTML = '';
    products.filter((p) => p.universe === S.universe).forEach((p) => {
      const li = document.createElement('li');
      li.innerHTML = `<button class="rail__btn" data-id="${p.id}" aria-pressed="false"><span class="rail__cat mono">${p.cat[L()]}</span><span class="rail__name">${p.name[L()]}</span></button>`;
      li.firstChild.addEventListener('click', () => select(p.id));
      ui.rail.appendChild(li);
    });
    markRail();
  }
  function markRail() { ui.rail.querySelectorAll('.rail__btn').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.id === (S.product && S.product.id)))); }

  function radio(container, items, current, onPick, render) {
    container.innerHTML = '';
    items.forEach((it) => {
      const b = document.createElement('button');
      b.type = 'button'; b.setAttribute('role', 'radio');
      b.setAttribute('aria-checked', String(it.key === current));
      render(b, it);
      b.addEventListener('click', () => { onPick(it.key); container.querySelectorAll('[role=radio]').forEach((x) => x.setAttribute('aria-checked', String(x === b))); });
      container.appendChild(b);
    });
  }

  function renderPanel() {
    const p = S.product;
    const tl = gsap.timeline();
    tl.to([ui.cat, ui.name, ui.desc], { yPercent: -40, autoAlpha: 0, duration: 0.25, stagger: 0.04, ease: 'power2.in' })
      .add(() => {
        ui.cat.textContent = p.cat[L()]; ui.name.textContent = p.name[L()]; ui.desc.textContent = p.desc[L()];
        radio(ui.sw, p.colors.map((c) => ({ key: c.id, c })), S.variant.id, (k) => setVariant(k), (b, it) => {
          b.className = 'swatch'; b.style.setProperty('--c', it.c.hex); b.style.setProperty('--c2', it.c.hex2 || it.c.hex); b.setAttribute('aria-label', it.c.name); b.title = it.c.name;
        });
        radio(ui.tx, p.textures.map((t) => ({ key: t })), S.texture, (k) => setTexture(k), (b, it) => { b.className = 'chip'; b.textContent = textureNames[it.key][L()]; });
        ui.texRow.hidden = p.textures.length < 2;
        S.size = p.sizes.length === 1 ? p.sizes[0] : null;
        radio(ui.sz, p.sizes.map((s) => ({ key: s })), S.size, (k) => { S.size = k; }, (b, it) => { b.className = 'size'; b.textContent = it.key; });
        ui.price.textContent = formatPrice(p.price, L()); ui.link.href = p.url;
        ui.explode.hidden = !p.explode;
        ui.explode.setAttribute('aria-pressed', 'false');
        renderHotspots();
      })
      .fromTo([ui.cat, ui.name, ui.desc], { yPercent: 40, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.5, stagger: 0.06, ease: 'power3.out' });
  }

  function setGiant(text) {
    const el = ui.giant;
    gsap.to(el, {
      yPercent: -105, duration: 0.45, ease: 'power3.in', onComplete: () => {
        el.textContent = text;
        el.style.setProperty('--len', text.length);
        gsap.fromTo(el, { yPercent: 105 }, { yPercent: 0, duration: 0.8, ease: 'expo.out' });
      },
    });
  }

  // ----- hotspot -----
  let hsEls = [];
  function renderHotspots() {
    ui.hs.innerHTML = '';
    hsEls = S.product.hotspots.map((h, i) => {
      const b = document.createElement('button');
      b.className = 'hs hs--show'; b.type = 'button'; b.setAttribute('aria-expanded', 'false');
      b.innerHTML = `<span class="hs__dot"></span><span class="hs__lbl mono">0${i + 1} · ${h.k[L()]}</span><span class="hs__tip">${h.t[L()]}</span>`;
      b.addEventListener('click', () => {
        const open = b.getAttribute('aria-expanded') !== 'true';
        hsEls.forEach((x) => x.setAttribute('aria-expanded', 'false'));
        b.setAttribute('aria-expanded', String(open));
      });
      ui.hs.appendChild(b);
      return b;
    });
  }

  // ----- selezione prodotto, variante, texture -----
  function getModel(p) {
    if (!cache.has(p.id)) {
      const m = buildModel(p, p.colors[0], p.textures[0]);
      m.group.userData.scale = p.model === 'goggles' ? 0.95 : p.model === 'cap' ? 1.45 : p.model === 'pullbuoy' ? 1.05 : 1;
      cache.set(p.id, m);
    }
    return cache.get(p.id);
  }

  function select(id, { instant = false } = {}) {
    const p = products.find((x) => x.id === id);
    if (!p || (S.product && S.product.id === id)) return;
    if (p.universe !== S.universe) setUniverse(p.universe, { selectFirst: false });
    const prev = S.current;
    S.product = p; S.variant = p.colors[0]; S.texture = p.textures[0];
    const m = getModel(p);
    m.setVariant({ color: S.variant.hex, accent: S.variant.env.accent, texture: S.texture });
    m.setDissolveEdge(S.variant.env.accent);
    S.current = m;
    const sc = m.group.userData.scale;
    if (!m.wrap) { m.wrap = new THREE.Group(); m.wrap.add(m.group); }
    holder.add(m.wrap);
    m.wrap.scale.setScalar(sc);
    if (m.setExplode) m.setExplode(0);
    S.zoom = 0; ui.zoom.setAttribute('aria-pressed', 'false');

    if (prev && prev !== m && !instant) {
      const pw = prev.wrap;
      prev.setDissolveEdge(S.variant.env.accent);
      const o = { d: 0 };
      gsap.to(pw.rotation, { y: pw.rotation.y + Math.PI * 1.2, duration: 1.1, ease: 'power2.in' });
      gsap.to(pw.position, { x: -1.6, z: -3, duration: 1.1, ease: 'power2.in' });
      gsap.to(o, { d: 1, duration: 1.0, ease: 'power1.in', onUpdate: () => prev.setDissolve(o.d), onComplete: () => { holder.remove(pw); pw.position.set(0, 0, 0); prev.setDissolve(0); } });
      m.wrap.position.set(1.6, 0, -3); m.wrap.rotation.y = -Math.PI;
      const n = { d: 1 };
      m.setDissolve(1);
      gsap.to(m.wrap.position, { x: 0, z: 0, duration: 1.3, delay: 0.35, ease: 'power3.out' });
      gsap.to(m.wrap.rotation, { y: 0, duration: 1.5, delay: 0.35, ease: 'power3.out' });
      gsap.to(n, { d: 0, duration: 1.2, delay: 0.4, ease: 'power2.out', onUpdate: () => m.setDissolve(Math.max(n.d, S.entry)) });
    } else {
      if (prev && prev !== m) holder.remove(prev.wrap);
      m.wrap.position.set(0, 0, 0); m.wrap.rotation.set(0, 0, 0);
      m.setDissolve(S.entry);
    }
    S.yaw = 0;
    applyEnv(S.variant.env, instant);
    setGiant(p.giant);
    renderPanel(); markRail();
  }

  function setVariant(cid) {
    const v = S.product.colors.find((c) => c.id === cid);
    if (!v) return;
    S.variant = v;
    S.current.setVariant({ color: v.hex, accent: v.env.accent, texture: S.texture });
    S.current.setDissolveEdge(v.env.accent);
    // l'intero ambiente si trasforma con la variante; il prodotto fa un mezzo giro per "presentarla"
    applyEnv(v.env);
    gsap.fromTo(S, { vyaw: 0 }, { vyaw: 0, duration: 0.01 });
    S.vyaw += 6;
    gsap.fromTo(ui.giant, { scaleY: 0.92 }, { scaleY: 1, duration: 0.9, ease: 'elastic.out(1, 0.5)' });
  }
  function setTexture(t) {
    S.texture = t;
    S.current.setVariant({ color: S.variant.hex, accent: S.variant.env.accent, texture: t });
  }
  function setUniverse(u, { selectFirst = true } = {}) {
    S.universe = u;
    ui.tabs.forEach((t) => t.setAttribute('aria-selected', String(t.dataset.universe === u)));
    ui.claim.textContent = universes[u].claim[L()];
    section.classList.toggle('is-swimming', u === 'swimming');
    renderRail();
    if (selectFirst) select(products.find((p) => p.universe === u).id);
  }
  ui.tabs.forEach((t) => t.addEventListener('click', () => setUniverse(t.dataset.universe)));
  // tastiera sulle tab: frecce sinistra/destra
  ui.tabs.forEach((t, i) => t.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { const n = ui.tabs[(i + (e.key === 'ArrowRight' ? 1 : ui.tabs.length - 1)) % ui.tabs.length]; n.focus(); n.click(); }
  }));

  ui.explode.addEventListener('click', () => {
    const m = S.current; if (!m.setExplode) return;
    const on = ui.explode.getAttribute('aria-pressed') !== 'true';
    ui.explode.setAttribute('aria-pressed', String(on));
    const o = { v: m.explode };
    gsap.to(o, { v: on ? 1 : 0, duration: 1.2, ease: on ? 'expo.out' : 'power3.inOut', onUpdate: () => m.setExplode(o.v) });
  });
  ui.zoom.addEventListener('click', () => {
    const on = ui.zoom.getAttribute('aria-pressed') !== 'true';
    ui.zoom.setAttribute('aria-pressed', String(on));
    gsap.to(S, { zoom: on ? 1 : 0, duration: 1.1, ease: 'power3.inOut' });
  });
  ui.add.addEventListener('click', () => {
    if (!S.size) {
      toast(L() === 'en' ? 'Choose a size first' : 'Scegli prima una taglia');
      ui.sz.querySelector('button')?.focus();
      gsap.fromTo(ui.sz, { x: -6 }, { x: 0, duration: 0.5, ease: 'elastic.out(1, 0.3)' });
      return;
    }
    cart.add(cartItem(S, L()));
  });

  // rotazione a 360° col trascinamento (orizzontale, lo scroll verticale resta libero)
  const pin = section.querySelector('.show__pin');
  let drag = false, lx = 0;
  pin.addEventListener('pointerdown', (e) => { if (e.target.closest('button, a, .panel, .rail')) return; drag = true; lx = e.clientX; });
  window.addEventListener('pointermove', (e) => { if (!drag) return; const dx = e.clientX - lx; lx = e.clientX; S.vyaw = dx * 0.6; S.yaw += dx * 0.01; }, { passive: true });
  window.addEventListener('pointerup', () => { drag = false; });

  // ----- render -----
  const tmp = new THREE.Vector3(), tn = new THREE.Vector3();
  const layer = {
    order: 5, active: false,
    resize(w, h) { cam.aspect = w / h; cam.updateProjectionMatrix(); },
    update(t, dt, p) {
      if (!S.current) return;
      if (!drag) { S.yaw += S.vyaw * dt * 0.1; S.vyaw *= 0.94; if (!reducedMotion) S.yaw += dt * 0.18 * (1 - S.zoom); }
      const w = S.current.wrap;
      S.current.group.rotation.y = S.yaw;
      w.position.y = Math.sin(t * 0.9) * 0.04;
      const mob = isMobile;
      const dist = THREE.MathUtils.lerp(mob ? 10 : 5.4, mob ? 4.2 : 2.6, S.zoom) - S.exit * (mob ? 6.5 : 3.9);
      const tx = mob ? 0 : 0.25;
      cam.position.set(tx + p.sx * 0.25, (mob ? 0.5 : 0.25) + p.sy * 0.15 + S.zoom * 0.25 - S.exit * 0.9, Math.max(0.3, dist));
      cam.lookAt(tx * 0.4, (mob ? -0.55 : 0.06) + S.zoom * 0.2 - S.exit * 1.3, 0);
      // hotspot
      const showHS = S.entry < 0.05 && S.exit < 0.05;
      ui.hs.classList.toggle('is-on', showHS);
      if (showHS) {
        S.current.wrap.updateMatrixWorld(true);
        // su mobile la scheda prodotto sta sotto al modello: gli hotspot non ci scendono sopra
        const pnl = mob && document.querySelector('#showroom .panel');
        const lim = pnl ? pnl.getBoundingClientRect().top - 12 : Infinity;
        const wds = hsEls.map((el) => (el ? el.offsetWidth : 0)), items = [];
        S.product.hotspots.forEach((h, i) => {
          const a = S.current.anchors[h.at]; if (!a || !hsEls[i]) return;
          tmp.copy(a.pos); S.current.group.localToWorld(tmp);
          tn.copy(a.normal).transformDirection(S.current.group.matrixWorld);
          const facing = tn.dot(cam.position.clone().sub(tmp).normalize());
          const s = projectTo(tmp, cam);
          hsEls[i].style.transform = `translate3d(${s.x}px, ${s.y}px, 0)`;
          // l'etichetta si gira verso sinistra quando a destra non entra e a sinistra c'è più spazio
          const flip = s.x + wds[i] > window.innerWidth - 8 && s.x > window.innerWidth - s.x;
          hsEls[i].classList.toggle('is-flip', flip);
          const off = facing < 0.1 || s.y > lim;
          hsEls[i].classList.toggle('is-hidden', off);
          hsEls[i].tabIndex = off ? -1 : 0;
          items.push({ el: hsEls[i], x: s.x, y: s.y, w: wds[i], flip, off });
        });
        declutterHotspots(items);
      }
    },
    render(r) { r.render(scene, cam); },
  };
  gl.add(layer);

  /** entrata dal J-LAB: le fibre si ricompongono nel prodotto (1 → 0) */
  function setEntry(v) { S.entry = v; if (S.current) S.current.setDissolve(v); }
  /** uscita verso il mare: la camera scende sulla superficie riflettente */
  function setExit(v) { S.exit = v; floor.material.roughness = 0.22 - v * 0.18; }

  return {
    layer, select, setUniverse, setEntry, setExit, state: S,
    relabel() { renderRail(); if (S.product) renderPanel(); ui.claim.textContent = universes[S.universe].claim[L()]; },
    init() { setUniverse('racing', { selectFirst: false }); select('kneeskin-racing', { instant: true }); },
    setActive(v) { layer.active = v; },
    dispose() { cache.forEach((m) => disposeTree(m.group)); gl.remove(layer); },
  };
}
