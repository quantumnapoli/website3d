// Clic su Massimo o su Guglielmo: accanto alla figura clay compaiono due foto vere di lui, come due stampe
// appena uscite dalla macchina (una a colori, una in bianco e nero). Sono oggetti della scena, non finestre:
// restano girate verso la camera, ondeggiano appena, e spariscono con un altro clic o con Esc.
import * as THREE from 'three';
import { rbox, mk } from './clay.js';

const W = 600, H = 860;          // tela di ogni stampa
const CW = 0.6, CH = 0.86;       // dimensioni nel loft (metri)

const loadImg = (src) => new Promise((res, rej) => { const im = new Image(); im.decoding = 'async'; im.onload = () => res(im); im.onerror = rej; im.src = src; });

// "cover": riempie il riquadro tagliando l'eccesso, con il punto focale (fx, fy)
function cover(c, im, x, y, w, h, fx = 0.5, fy = 0.3) {
  const s = Math.max(w / im.width, h / im.height), sw = w / s, sh = h / s;
  c.drawImage(im, (im.width - sw) * fx, (im.height - sh) * fy, sw, sh, x, y, w, h);
}

function printTexture(im, { name, line, color, mono }) {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const c = cv.getContext('2d');
  c.fillStyle = '#f6f4ee'; c.fillRect(0, 0, W, H);
  const m = 26, ph = H - 190;
  // fondo della foto: il colore del suo bottone, oppure nero per il bianco e nero
  if (mono) { c.fillStyle = '#060607'; c.fillRect(m, m, W - m * 2, ph); cover(c, im, m, m, W - m * 2, ph, 0.5, 0.2); }
  else {
    const g = c.createLinearGradient(0, m, 0, m + ph); g.addColorStop(0, color); g.addColorStop(1, '#101014');
    c.fillStyle = g; c.fillRect(m, m, W - m * 2, ph);
    // il ritaglio della persona poggia sul bordo inferiore
    const s = Math.min((W - m * 2) / im.width, (ph - 20) / im.height) * 1.02;
    const w = im.width * s, h = im.height * s;
    c.save(); c.beginPath(); c.rect(m, m, W - m * 2, ph); c.clip();
    c.drawImage(im, (W - w) / 2, m + ph - h, w, h);
    c.restore();
  }
  // didascalia sul bordo bianco, come su una stampa
  c.fillStyle = '#141416'; c.textBaseline = 'alphabetic';
  c.font = '600 64px Gatega, Fustat, sans-serif';
  c.fillText(name, m + 6, H - 96);
  c.font = '500 27px Fustat, sans-serif'; c.fillStyle = '#4a4a50';
  c.fillText(line, m + 8, H - 48);
  c.fillStyle = color; c.beginPath(); c.arc(W - m - 30, H - 112, 15, 0, Math.PI * 2); c.fill();
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

export function createPeopleCards({ scene, people, gsap, reducedMotion = false, onOpen = null, onClose = null }) {
  const paper = new THREE.MeshStandardMaterial({ color: '#f6f4ee', roughness: 0.6 });
  const sets = {};
  const st = { open: null, k: 0 };
  const tmp = new THREE.Vector3(), head = new THREE.Vector3();

  function build(id) {
    const P = people[id];
    const g = new THREE.Group(); g.visible = false; g.userData.dynamic = true;
    const cards = [-1, 1].map((sd, i) => {
      const card = new THREE.Group();
      mk(rbox(CW, CH, 0.016, 0.006, 3), paper, { parent: card, cast: true });
      const mat = new THREE.MeshBasicMaterial({ color: '#d9d6cf', toneMapped: false });
      mk(new THREE.PlaneGeometry(CW - 0.012, CH - 0.012), mat, { parent: card, pos: [0, 0, 0.0085], cast: false, receive: false });
      card.userData = { mat, x: sd * 0.34, y: i ? -0.05 : 0.03, z: i ? 0.05 : 0, rz: sd * -0.07, ph: i * 1.7 };
      card.scale.setScalar(0.001);
      g.add(card);
      return card;
    });
    scene.add(g);
    const S = { g, cards, ready: false };
    // le foto si caricano al primo clic; la didascalia usa i font del sito
    Promise.all([loadImg(P.photos[0]), loadImg(P.photos[1]), document.fonts?.load('600 64px Gatega').catch(() => 0)]).then(([a, b]) => {
      cards[0].userData.mat.map = printTexture(a, { name: P.name, line: P.line, color: P.color, mono: false });
      cards[1].userData.mat.map = printTexture(b, { name: P.name, line: P.line2 || P.line, color: P.color, mono: true });
      for (const c of cards) { c.userData.mat.color.set('#ffffff'); c.userData.mat.needsUpdate = true; }
      S.ready = true;
    }).catch(() => {});
    return S;
  }

  function show(id) {
    if (st.open === id) return;
    if (st.open) hide();
    const S = sets[id] || (sets[id] = build(id));
    st.open = id;
    S.g.visible = true;
    S.cards.forEach((c, i) => {
      gsap.killTweensOf(c.scale); gsap.killTweensOf(c.userData);
      c.userData.k = 0;
      if (reducedMotion) { c.scale.setScalar(1); c.userData.k = 1; return; }
      gsap.fromTo(c.scale, { x: 0.001, y: 0.001, z: 0.001 }, { x: 1, y: 1, z: 1, duration: 0.7, delay: 0.08 + i * 0.12, ease: 'back.out(1.9)' });
      gsap.to(c.userData, { k: 1, duration: 0.8, delay: 0.08 + i * 0.12, ease: 'expo.out' });
    });
    if (onOpen) onOpen(id);
  }
  function hide() {
    const id = st.open; if (!id) return;
    const S = sets[id];
    st.open = null;
    S.cards.forEach((c, i) => {
      gsap.killTweensOf(c.scale); gsap.killTweensOf(c.userData);
      if (reducedMotion) { c.scale.setScalar(0.001); S.g.visible = false; return; }
      gsap.to(c.scale, { x: 0.001, y: 0.001, z: 0.001, duration: 0.28, delay: i * 0.04, ease: 'power2.in', onComplete: i ? () => { if (st.open !== id) S.g.visible = false; } : null });
    });
    if (onClose) onClose(id);
  }
  const toggle = (id) => (st.open === id ? hide() : show(id));

  // dove sta la testa della persona (segue Guglielmo quando cammina)
  function headOf(id, out) {
    const r = people[id].root.userData.rig;
    r.head.updateWorldMatrix(true, false);
    return out.set(0, 0.12, 0).applyMatrix4(r.head.matrixWorld);
  }
  function update(t, camera) {
    for (const [id, S] of Object.entries(sets)) {
      if (!S.g.visible) continue;
      headOf(id, head);
      // le stampe stanno sopra la testa, girate verso la camera
      S.g.position.set(head.x, head.y + 0.72, head.z);
      tmp.copy(camera.position).sub(S.g.position);
      S.g.rotation.set(0, Math.atan2(tmp.x, tmp.z), 0);
      for (const c of S.cards) {
        const u = c.userData, k = u.k ?? 1;
        c.position.set(u.x * k, u.y - (1 - k) * 0.6 + Math.sin(t * 1.3 + u.ph) * 0.012, u.z);
        c.rotation.set(Math.sin(t * 0.9 + u.ph) * 0.03, Math.sin(t * 0.7 + u.ph) * 0.07 * k, u.rz * k + Math.sin(t * 1.1 + u.ph) * 0.012);
      }
    }
  }
  // inquadratura che tiene insieme la figura e le sue foto
  function frame(id, camera) {
    headOf(id, head);
    const P = people[id];
    const look = head.clone(); look.y += 0.3;
    let dir;
    if (P.view) dir = new THREE.Vector3(...P.view).normalize();
    else { dir = camera.position.clone().sub(head); dir.y = 0; if (dir.lengthSq() < 1e-4) dir.set(0, 0, 1); dir.normalize(); }
    const pos = look.clone().addScaledVector(dir, P.dist || 3.1); pos.y = look.y + 0.25;
    return { pos, look, fov: 40 };
  }
  return { st, show, hide, toggle, update, frame, isOpen: () => !!st.open };
}
