// Figurine della rosa: carte verticali in stile album con la foto ufficiale scontornata
// (media/rosa/<slug>.webp, da sscnapoli.it), numero, cognome e ruolo.
// Le carte stanno in piedi sulla linea di metà campo e ruotano attorno all'asse verticale verso la camera.
import * as THREE from 'three';

const ROLE = { POR: 'Portiere', DIF: 'Difensore', CEN: 'Centrocampista', ATT: 'Attaccante' };
const ORDER = { POR: 0, DIF: 1, CEN: 2, ATT: 3 };
const W = 512, H = 720; // proporzioni della carta (1,4 × 1,97 m in scena)

function roundRect(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }

/** Disegna la carta; senza foto lascia la sagoma vuota (la foto arriva dopo). */
function drawCard(c, p, img) {
  const g = c.getContext('2d');
  g.clearRect(0, 0, W, H);
  // cornice
  roundRect(g, 0, 0, W, H, 34); g.fillStyle = '#f4f6f8'; g.fill();
  // fondo della foto
  const gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, '#37b6ea'); gr.addColorStop(0.62, '#1b5fae'); gr.addColorStop(1, '#0b1a33');
  roundRect(g, 16, 16, W - 32, H - 32, 24); g.fillStyle = gr; g.fill();
  g.save(); roundRect(g, 16, 16, W - 32, H - 32, 24); g.clip();
  // righe diagonali discrete
  g.strokeStyle = 'rgba(255,255,255,.07)'; g.lineWidth = 18;
  for (let i = -H; i < W; i += 56) { g.beginPath(); g.moveTo(i, H); g.lineTo(i + H, 0); g.stroke(); }
  // numero grande dietro la foto
  g.fillStyle = 'rgba(255,255,255,.16)'; g.textAlign = 'right'; g.textBaseline = 'top';
  g.font = '400 260px beNapoli, sans-serif';
  g.fillText(String(p.numero), W - 28, 24);
  if (img) {
    const bandTop = H - 170;
    const sc = Math.min((W - 40) / img.width, (bandTop - 30) / img.height) * 1.08;
    const iw = img.width * sc, ih = img.height * sc;
    g.drawImage(img, (W - iw) / 2, bandTop - ih + 18, iw, ih);
  }
  g.restore();
  // fascia del nome
  const bandY = H - 168;
  roundRect(g, 16, bandY, W - 32, 152, [0, 0, 24, 24]); g.fillStyle = '#070b14'; g.fill();
  g.fillStyle = '#ffd23f'; g.fillRect(16, bandY, W - 32, 6);
  // numero piccolo e ruolo
  g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  g.fillStyle = '#37b6ea'; g.font = '400 64px beNapoli, sans-serif';
  g.fillText(String(p.numero), 40, bandY + 76);
  const nx = 40 + g.measureText(String(p.numero)).width + 18;
  g.fillStyle = '#ffffff';
  let size = 58;
  const name = p.cognome.toUpperCase();
  do { g.font = `400 ${size}px beNapoli, sans-serif`; size -= 2; } while (g.measureText(name).width > W - nx - 36 && size > 24);
  g.fillText(name, nx, bandY + 74);
  g.fillStyle = '#b3c0cf'; g.font = '500 26px "JetBrains Mono", monospace';
  g.fillText(`${ROLE[p.ruolo].toUpperCase()}${p.nome ? ' · ' + p.nome.toUpperCase() : ''}`.slice(0, 30), 40, bandY + 124);
}

/** Retro della carta: tinta unita e numero, così da dietro non si vede la foto speculare. */
function drawBack(c, p) {
  const g = c.getContext('2d');
  roundRect(g, 0, 0, W, H, 34); g.fillStyle = '#f4f6f8'; g.fill();
  roundRect(g, 16, 16, W - 32, H - 32, 24); g.fillStyle = '#0d1424'; g.fill();
  g.fillStyle = '#37b6ea'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '400 300px beNapoli, sans-serif';
  g.fillText(String(p.numero), W / 2, H / 2);
}

export function createSquad(roster, { base = 'media/rosa/', anisotropy = 4 } = {}) {
  const list = [...roster].sort((a, b) => ORDER[a.ruolo] - ORDER[b.ruolo] || a.numero - b.numero);
  const group = new THREE.Group();
  const hits = [];
  const cw = 1.4, ch = cw * H / W;
  const plane = new THREE.PlaneGeometry(cw, ch);
  plane.translate(0, ch / 2 + 0.06, 0);
  const standGeo = new THREE.BoxGeometry(cw * 0.9, 0.06, 0.4);
  standGeo.translate(0, 0.03, 0);
  const standMat = new THREE.MeshStandardMaterial({ color: '#0d1424', roughness: 0.35, metalness: 0.4, emissive: '#37b6ea', emissiveIntensity: 0.2 });
  const step = 1.85;
  const x0 = -((list.length - 1) * step) / 2;
  const loads = [];
  const cards = [];
  const mats = [];

  list.forEach((p, i) => {
    const card = new THREE.Group();
    const front = document.createElement('canvas'); front.width = W; front.height = H;
    drawCard(front, p, null);
    const ft = new THREE.CanvasTexture(front); ft.colorSpace = THREE.SRGBColorSpace; ft.anisotropy = anisotropy;
    const back = document.createElement('canvas'); back.width = W; back.height = H;
    drawBack(back, p);
    const bt = new THREE.CanvasTexture(back); bt.colorSpace = THREE.SRGBColorSpace;
    const mf = new THREE.MeshBasicMaterial({ map: ft, transparent: true, side: THREE.FrontSide, toneMapped: false });
    const mb = new THREE.MeshBasicMaterial({ map: bt, transparent: true, side: THREE.BackSide, toneMapped: false });
    mats.push(mf, mb);
    const m1 = new THREE.Mesh(plane, mf), m2 = new THREE.Mesh(plane, mb);
    m1.userData.player = p; m2.userData.player = p;
    const stand = new THREE.Mesh(standGeo, standMat);
    card.add(m1, m2, stand);
    // piccolo stacco tra i reparti
    card.position.set(x0 + i * step + (ORDER[p.ruolo] - 1.5) * 1.1, 0, 0);
    card.userData = { player: p, i, s: 1, h: 0, f: 1, spin: 0, mats: [mf, mb] }; // s: scala (formazione), h: risalto, f: filtro di reparto (0 = sfumata), spin: piroetta
    group.add(card);
    cards.push(card);
    hits.push(m1, m2);
    loads.push(new Promise((res) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => { drawCard(front, p, img); ft.needsUpdate = true; res(); };
      img.onerror = () => res();
      img.src = `${base}${p.slug}.webp`;
    }));
  });

  const state = { appear: 0 };
  // attenua le figurine (es. quando un giocatore 3D è in primo piano)
  const dim = { k: 1 };
  const tmp = new THREE.Vector3();
  function update(t, camera) {
    cards.forEach((card, i) => {
      // comparsa a onda dal centro, come carte che si alzano dal prato
      const k = THREE.MathUtils.clamp(state.appear * 2.2 - Math.abs(i - list.length / 2) / list.length, 0, 1);
      const e = 1 - (1 - k) ** 3;
      const u = card.userData, sc = u.s * (1 + u.h * 0.22) * (0.62 + 0.38 * u.f);
      card.scale.set(sc, Math.max(e, 0.0001) * sc, sc);
      card.position.y = u.h * 0.35;
      const op = dim.k * (0.22 + 0.78 * u.f);
      if (u.mats[0].opacity !== op) { u.mats[0].opacity = op; u.mats[1].opacity = op; }
      // rotazione solo attorno all'asse verticale, verso la camera
      if (camera) {
        card.getWorldPosition(tmp);
        const target = Math.atan2(camera.position.x - tmp.x, camera.position.z - tmp.z);
        card.rotation.y = target + u.spin;
      }
    });
  }
  function setDim(to) { if (window.gsap) window.gsap.to(dim, { k: to, duration: 0.8 }); else dim.k = to; }
  /** filtro di reparto: chi non passa il filtro si abbassa e sfuma (null = tutti) */
  function filter(fn) {
    cards.forEach((card) => {
      const to = !fn || fn(card.userData.player) ? 1 : 0;
      if (window.gsap) window.gsap.to(card.userData, { f: to, duration: 0.6, ease: 'power2.inOut', overwrite: false });
      else card.userData.f = to;
    });
  }
  /** piroetta della carta: mostra il retro col numero e torna davanti */
  function flip(numero) {
    const card = cards.find((c) => c.userData.player.numero === numero);
    if (!card || !window.gsap) return;
    window.gsap.fromTo(card.userData, { spin: 0 }, { spin: Math.PI * 2, duration: 1.1, ease: 'power3.inOut', overwrite: false });
  }
  // posizioni in fila a metà campo, per tornare indietro dalla formazione
  const home = cards.map((c) => ({ x: c.position.x, z: c.position.z }));
  /**
   * Sposta le figurine: map = { numero: { x, z, s } } (chi non c'è torna in fila); null = tutti in fila.
   * Le carte camminano sul prato con un piccolo ritardo l'una dall'altra.
   */
  function arrange(map, dur = 1.8) {
    const g = window.gsap;
    cards.forEach((card, i) => {
      const t = map && map[card.userData.player.numero];
      const to = t || { x: home[i].x, z: home[i].z, s: 1 };
      if (!g) { card.position.x = to.x; card.position.z = to.z; card.userData.s = to.s ?? 1; return; }
      g.to(card.position, { x: to.x, z: to.z, duration: dur, delay: (i % 9) * 0.04, ease: 'power2.inOut', overwrite: 'auto' });
      g.to(card.userData, { s: to.s ?? 1, duration: dur, ease: 'power2.inOut', overwrite: 'auto' });
    });
  }
  /** mette in risalto un giocatore (numero) e abbassa gli altri; null = tutti normali */
  function highlight(numero) {
    const g = window.gsap;
    cards.forEach((card) => {
      const on = numero != null && card.userData.player.numero === numero;
      if (g) g.to(card.userData, { h: on ? 1 : 0, duration: on ? 0.5 : 0.35, ease: on ? 'back.out(2)' : 'power2.out', overwrite: 'auto' });
      else card.userData.h = on ? 1 : 0;
    });
  }
  const cardOf = (numero) => cards.find((c) => c.userData.player.numero === numero);
  /** punto in alto al centro della carta, in coordinate mondo (per agganciare l'etichetta) */
  const topOf = (card, out) => card.localToWorld(out.set(0, ch + 0.2, 0));
  return { group, hits, update, state, list, setDim, arrange, highlight, cardOf, topOf, filter, flip, cards, ready: Promise.all(loads) };
}

export { ROLE };
