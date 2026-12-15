// Pubblicità del circuito: portali sopra la carreggiata con frasi grandi in italiano, maxischermi a bordo pista
// con i lavori e i concept del portfolio che scorrono, box della pit lane sul rettilineo del traguardo.
// Tutto Two Buttons: le frasi sono brevi e leggibili da lontano, i box sono in realtà una lista di sponsor
// (servizi e lavori del portfolio, dal sito principale `sites/2buttons/`). Pannelli retroilluminati
// (MeshBasicMaterial): si leggono anche di notte e non pesano sulle luci della scena.
import * as THREE from 'three';
import { WALL_LAT, ROAD_W, PIT, pointAt } from './track-data.js';

const INK = '#07080c', PAPER = '#f3f2ee', RED = '#ff304f', BLUE = '#2438d9';
const FONT = 'Gatega, "Helvetica Neue", Arial, sans-serif';

// Portali sopra la carreggiata (come quello del traguardo): frase grande verso chi arriva, logo sul retro.
// s = metri dal traguardo. Frasi in italiano, scritte per Two Buttons.
export const GANTRIES = [
  { s: 230, text: 'Prenota una consulenza', style: 'cta' },
  { s: 430, text: 'Crea qualcosa di cui parleranno', style: 'ink' },
  { s: 640, text: 'Frena tardi. Riparti prima.', style: 'paper' },
  { s: 860, text: 'Pronto a premere il primo bottone?', style: 'ink' },
  { s: 1060, text: 'Il tuo sito, a tutto gas', style: 'paper' },
  { s: 1260, text: 'Non guardare. Entra.', style: 'ink' },
  { s: 1440, text: 'Ogni storia merita il suo mondo', style: 'paper' },
  { s: 1620, text: 'Prenota una consulenza', style: 'cta' },
];

// Maxischermi a bordo pista: scorrono i lavori e i concept del portfolio (copertine dal sito principale)
export const SCREENS = [
  { s: 330, side: 1 }, { s: 760, side: -1 }, { s: 1160, side: 1 }, { s: 1530, side: -1 },
];
// [file, nome, tipo, indirizzo mostrato nella barra del browser]. "hero-*" sono schermate dell'apertura dei siti
// di questa repo (catturate con Playwright a 1280×800), le altre le copertine dei lavori dal sito principale.
const WORKS = [
  ['hero-2buttons', 'Two Buttons', 'Sito', 'Two Buttons'],
  ['ecohome', 'Ecohome Specialist', 'Sito', 'ecohomespecialist.it'],
  ['hero-kinetic', 'KINETIC', 'Concept', 'kinetic · Immersive Vol. 02'],
  ['gravity', 'Gravity Zero-G Showroom', 'Concept', 'gravity-zero-g-showroom.netlify.app'],
  ['hero-fold', 'FOLD', 'Concept', 'fold · Immersive Vol. 02'],
  ['speaqi', 'Speaqi Guides', 'Sito', 'guides.speaqi.com'],
  ['hero-playform', 'PLAYFORM', 'Concept', 'playform · Immersive Vol. 02'],
  ['futuradischi', 'Futura Dischi', 'Sito', 'futuradischi.it'],
  ['hero-chroma', 'CHROMA', 'Concept', 'chroma · Immersive Vol. 02'],
  ['studiocrom', 'Studio Crom Animation', 'Sito', 'studiocromanimation.com'],
  ['hero-modular', 'MODULAR', 'Concept', 'modular · Immersive Vol. 02'],
  ['ileven', 'Ileven', 'Sito', 'ileven.it'],
  ['hero-2buttons-drive', 'Two Buttons Test drive', 'Concept', 'twobuttons · test drive'],
  ['testudo', 'Testudo Guscio', 'Concept', 'testudo-guscio.netlify.app'],
];

// box della pit lane, in ordine di marcia: servizi e lavori del portfolio di Two Buttons
const PITS = [
  'Two Buttons', 'Esperienze di prodotto', 'Ecohome Specialist', 'Esperienze di brand', 'Speaqi Guides',
  'Esperienze culturali', 'Futura Dischi', 'Attivazioni digitali', 'Studio Crom Animation', 'Ileven',
  'Prenota una consulenza', 'Two Buttons',
];
const PIT_W = 12, PIT_FRONT = PIT.out + 0.4, PIT_DEPTH = 11, PIT_H = 6;
/** lunghezza della fila di garage (centrata sul traguardo) */
export const PIT_GARAGES = PITS.length * PIT_W;

/** Punti in cui non mettere alberi (cartelloni e box) */
export function adKeepOut(T) {
  const p = {}, out = [];
  for (const b of SCREENS) { pointAt(T, b.s, b.side * (WALL_LAT + 5), p); out.push({ x: p.x, z: p.z, r: 11 }); }
  for (const b of GANTRIES) for (const sd of [1, -1]) { pointAt(T, b.s, sd * (WALL_LAT + 1), p); out.push({ x: p.x, z: p.z, r: 5 }); }
  const L = T.length, from = -PITS.length * PIT_W / 2;
  for (let k = 0; k <= PITS.length; k++) {
    pointAt(T, (from + k * PIT_W + L) % L, -(PIT_FRONT + PIT_DEPTH / 2), p);
    out.push({ x: p.x, z: p.z, r: 10 });
  }
  return out;
}

export function buildAds(T, logoImg) {
  const g = new THREE.Group();
  const redraws = [];
  const steel = new THREE.MeshStandardMaterial({ color: '#1b1d24', roughness: 0.55, metalness: 0.5 });

  // ---- portali: due gambe oltre i muri, trave e pannello grande verso chi arriva ----------------
  const p = {};
  const span = WALL_LAT + 0.8, GH = 7.2, PW = span * 2 - 1.2, PH = PW * GAN_H / GAN_W;
  const legGeo = new THREE.BoxGeometry(0.7, GH + PH / 2 + 0.6, 0.7);
  const beamGeo = new THREE.BoxGeometry(1.0, PH + 0.6, span * 2 + 0.7);
  const panelGeo = new THREE.PlaneGeometry(PW, PH);
  const logoTex = gantryBackTexture(logoImg);
  redraws.push(logoTex.draw);
  const backMat = new THREE.MeshBasicMaterial({ map: logoTex.tex });
  for (const b of GANTRIES) {
    pointAt(T, b.s, 0, p);
    const root = new THREE.Group();
    root.position.set(p.x, 0, p.z);
    root.rotation.y = Math.atan2(-p.tz, p.tx);        // x locale = senso di marcia, -z = sinistra
    for (const sd of [1, -1]) {
      const leg = new THREE.Mesh(legGeo, steel); leg.position.set(0, (GH + PH / 2 + 0.6) / 2, sd * span); root.add(leg);
    }
    const beam = new THREE.Mesh(beamGeo, steel); beam.position.set(0, GH, 0); root.add(beam);
    const { tex, draw } = gantryTexture(b, logoImg);
    redraws.push(draw);
    const front = new THREE.Mesh(panelGeo, new THREE.MeshBasicMaterial({ map: tex }));
    front.position.set(-0.52, GH, 0); front.rotation.y = -Math.PI / 2;   // guarda verso -x: verso chi arriva
    root.add(front);
    const back = new THREE.Mesh(panelGeo, backMat);
    back.position.set(0.52, GH, 0); back.rotation.y = Math.PI / 2;
    root.add(back);
    g.add(root);
  }

  // ---- maxischermi: pannello su due pali, girato verso chi arriva, con i lavori che scorrono ----
  const W = 14, H = W * 10 / 16, BOTTOM = 2.2;
  const postGeo = new THREE.BoxGeometry(0.4, BOTTOM + H, 0.4);
  const backGeo = new THREE.BoxGeometry(W + 0.8, H + 0.8, 0.4);
  const faceGeo = new THREE.PlaneGeometry(W, H);
  const reels = [0, 1].map((k) => portfolioReel(k * 7));
  SCREENS.forEach((b, n) => {
    pointAt(T, b.s, b.side * (WALL_LAT + 5), p);
    const root = new THREE.Group();
    root.position.set(p.x, 0, p.z);
    root.rotation.y = Math.atan2(-p.tz, p.tx);
    const board = new THREE.Group();
    board.rotation.y = b.side > 0 ? -0.6 : Math.PI + 0.6;  // faccia verso la pista e verso chi arriva
    root.add(board);
    for (const x of [-W * 0.3, W * 0.3]) {
      const post = new THREE.Mesh(postGeo, steel); post.position.set(x, (BOTTOM + H) / 2, -0.45); board.add(post);
    }
    const back = new THREE.Mesh(backGeo, steel); back.position.set(0, BOTTOM + H / 2, -0.25); board.add(back);
    const face = new THREE.Mesh(faceGeo, new THREE.MeshBasicMaterial({ map: reels[n % 2].tex, toneMapped: false }));
    face.position.set(0, BOTTOM + H / 2, -0.02);
    board.add(face);
    g.add(root);
  });
  g.userData.update = (t) => reels.forEach((r) => r.update(t));

  // ---- box: edificio lungo il lato interno del rettilineo, un'insegna per box ----------------
  const from = -PITS.length * PIT_W / 2, len = PITS.length * PIT_W;
  const mid = pointAt(T, 0, 0, {});
  const pits = new THREE.Group();
  pits.position.set(mid.x, 0, mid.z);
  pits.rotation.y = Math.atan2(-mid.tz, mid.tx);   // il rettilineo è dritto: un solo riferimento basta
  const zc = PIT_FRONT + PIT_DEPTH / 2;            // lato destro = +z locale
  const concrete = new THREE.MeshStandardMaterial({ color: '#2a2d35', roughness: 0.85 });
  const roof = new THREE.Mesh(new THREE.BoxGeometry(len + 1, 0.6, PIT_DEPTH + 1.5), concrete);
  roof.position.set(from + len / 2, PIT_H + 0.3, zc - 0.5); pits.add(roof);
  const fascia = new THREE.Mesh(new THREE.BoxGeometry(len + 1, 1.6, 0.5), concrete);
  fascia.position.set(from + len / 2, PIT_H - 0.8, PIT_FRONT); pits.add(fascia);
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(len + 1, PIT_H, 0.4), concrete);
  backWall.position.set(from + len / 2, PIT_H / 2, PIT_FRONT + PIT_DEPTH); pits.add(backWall);
  const divGeo = new THREE.BoxGeometry(0.4, PIT_H - 1.6, PIT_DEPTH);
  const inside = new THREE.MeshBasicMaterial({ color: '#9b958a' });  // luce dei neon dentro il box
  const insideGeo = new THREE.PlaneGeometry(PIT_W - 0.4, PIT_H - 1.6);
  const signGeo = new THREE.PlaneGeometry(PIT_W - 1.4, 1.25);
  PITS.forEach((name, k) => {
    const x0 = from + k * PIT_W;
    const div = new THREE.Mesh(divGeo, concrete); div.position.set(x0, (PIT_H - 1.6) / 2, zc); pits.add(div);
    const wall = new THREE.Mesh(insideGeo, inside);
    wall.position.set(x0 + PIT_W / 2, (PIT_H - 1.6) / 2, PIT_FRONT + PIT_DEPTH - 0.25); wall.rotation.y = Math.PI;
    pits.add(wall);
    const { tex, draw } = pitTexture(name, k, logoImg);
    redraws.push(draw);
    const sign = new THREE.Mesh(signGeo, new THREE.MeshBasicMaterial({ map: tex }));
    sign.position.set(x0 + PIT_W / 2, PIT_H - 0.8, PIT_FRONT - 0.27); sign.rotation.y = Math.PI;
    pits.add(sign);
  });
  const last = new THREE.Mesh(divGeo, concrete); last.position.set(from + len, (PIT_H - 1.6) / 2, zc); pits.add(last);
  g.add(pits);

  // il font del sito e il logo arrivano dopo: si ridisegna quando sono pronti
  const again = () => redraws.forEach((d) => d());
  if (document.fonts) document.fonts.load(`700 80px ${FONT}`).then(again, () => {});
  if (logoImg && !logoImg.naturalWidth) logoImg.addEventListener('load', again, { once: true });
  return g;
}

// ---------------------------------------------------------------------------------------------
// Grafiche su canvas
// ---------------------------------------------------------------------------------------------
function canvasTex(w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return { c, x: c.getContext('2d'), tex };
}

/** testo su una o due righe, ridotto finché ci sta */
function fitText(x, text, maxW, maxSize, weight = 700) {
  let size = maxSize, lines = [text];
  const words = text.split(' ');
  for (;;) {
    x.font = `${weight} ${size}px ${FONT}`;
    if (x.measureText(text).width <= maxW) { lines = [text]; break; }
    // prova a capo nel punto più equilibrato
    let best = null;
    for (let i = 1; i < words.length; i++) {
      const a = words.slice(0, i).join(' '), b = words.slice(i).join(' ');
      const w = Math.max(x.measureText(a).width, x.measureText(b).width);
      if (!best || w < best.w) best = { w, l: [a, b] };
    }
    if (best && best.w <= maxW) { lines = best.l; break; }
    size -= 6;
    if (size < 30) break;
  }
  return { size, lines };
}

function drawLogo(x, img, cx, cy, h) {
  if (!img || !img.naturalWidth) return;
  const w = h * img.naturalWidth / img.naturalHeight;
  x.drawImage(img, cx - w / 2, cy - h / 2, w, h);
}

const GAN_W = 2048, GAN_H = 360;
function gantryTexture(b, logoImg) {
  const { x, tex } = canvasTex(GAN_W, GAN_H);
  const W = GAN_W, H = GAN_H;
  const draw = () => {
    const bg = b.style === 'paper' ? PAPER : b.style === 'cta' ? RED : INK;
    const fg = b.style === 'paper' ? INK : '#ffffff';
    x.fillStyle = bg; x.fillRect(0, 0, W, H);
    // logo piccolo a sinistra, frase grandissima al centro: si legge da lontano
    x.fillStyle = b.style === 'paper' ? INK : 'rgba(0,0,0,0.3)';
    x.fillRect(0, 0, 300, H);
    drawLogo(x, logoImg, 150, H / 2, 140);
    let size = 250;
    const text = b.style === 'cta' ? `${b.text} ↗` : b.text;
    x.font = `700 ${size}px ${FONT}`;
    while (x.measureText(text).width > W - 300 - 110 && size > 60) { size -= 4; x.font = `700 ${size}px ${FONT}`; }
    x.fillStyle = fg; x.textBaseline = 'middle'; x.textAlign = 'center';
    x.fillText(text, 300 + (W - 300) / 2, H / 2 + 6);
    // le due "o" del logo come accento
    x.fillStyle = RED; x.fillRect(300, H - 14, (W - 300) / 2, 14);
    x.fillStyle = BLUE; x.fillRect(300 + (W - 300) / 2, H - 14, (W - 300) / 2, 14);
    tex.needsUpdate = true;
  };
  draw();
  return { tex, draw };
}

function gantryBackTexture(logoImg) {
  const { x, tex } = canvasTex(GAN_W, GAN_H);
  const draw = () => {
    x.fillStyle = INK; x.fillRect(0, 0, GAN_W, GAN_H);
    for (let k = 0; k < 3; k++) drawLogo(x, logoImg, GAN_W * (k + 0.5) / 3, GAN_H / 2, 170);
    tex.needsUpdate = true;
  };
  draw();
  return { tex, draw };
}

// Bobina del maxischermo: le copertine scorrono da destra a sinistra, con nome e tipo del lavoro
export function portfolioReel(offset) {
  // finestra del browser con la schermata del sito: cambio secco (un lampo bianco), niente scorrimento,
  // così a 200 all'ora la pagina si legge tutta. In basso nome e tipo di lavoro.
  const W = 1024, H = 640, BAR = 44, CAP = 92, VH = H - BAR - CAP;
  const { x, tex } = canvasTex(W, H);
  const imgs = WORKS.map(([f]) => { const im = new Image(); im.src = `media/portfolio/${f}.webp`; return im; });
  const PER = 3.6;
  let last = -1;
  const draw = (k, flash) => {
    const [, name, kind, url] = WORKS[k];
    x.fillStyle = '#1c1d24'; x.fillRect(0, 0, W, H);
    // barra del browser: pallini, indirizzo
    x.fillStyle = '#2a2c35'; x.fillRect(0, 0, W, BAR);
    ['#ff5f57', '#febc2e', '#28c840'].forEach((c, i) => { x.fillStyle = c; x.beginPath(); x.arc(26 + i * 22, BAR / 2, 7, 0, Math.PI * 2); x.fill(); });
    x.fillStyle = '#15161c'; x.beginPath(); x.roundRect(110, 9, W - 220, BAR - 18, 13); x.fill();
    x.fillStyle = '#c9c8c2'; x.font = `400 19px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(url, W / 2, BAR / 2 + 1);
    const im = imgs[k];
    if (im.complete && im.naturalWidth) {
      // la schermata riempie la finestra (taglio al centro se il rapporto è diverso)
      const r = Math.max(W / im.naturalWidth, VH / im.naturalHeight);
      const iw = im.naturalWidth * r, ih = im.naturalHeight * r;
      x.save(); x.beginPath(); x.rect(0, BAR, W, VH); x.clip();
      x.drawImage(im, (W - iw) / 2, BAR + (VH - ih) / 2, iw, ih);
      x.restore();
    }
    if (flash > 0) { x.fillStyle = `rgba(255,255,255,${flash})`; x.fillRect(0, BAR, W, VH); }
    x.fillStyle = INK; x.fillRect(0, H - CAP, W, CAP);
    x.fillStyle = kind === 'Concept' ? BLUE : RED; x.fillRect(0, H - CAP, 14, CAP);
    x.textAlign = 'left'; x.font = `400 28px ${FONT}`; x.fillStyle = '#b8b6ae';
    x.fillText(kind === 'Concept' ? 'Concept Two Buttons' : 'Dal nostro portfolio', 40, H - CAP / 2);
    x.font = `700 42px ${FONT}`; x.fillStyle = '#ffffff'; x.textAlign = 'right';
    x.fillText(name, W - 36, H - CAP / 2);
    tex.needsUpdate = true;
  };
  return {
    tex,
    update(t) {
      const u = t / PER + offset;
      const k = Math.floor(u) % WORKS.length;
      const ph = (u - Math.floor(u)) * PER;
      const flash = ph < 0.18 ? 0.55 * (1 - ph / 0.18) : 0;
      const f = flash > 0 ? Math.floor(t * 30) : k * 1000;   // ridisegna solo durante il lampo e al cambio
      if (f === last) return;
      last = f;
      draw(k, flash);
    },
  };
}

function pitTexture(name, k, logoImg) {
  const W = 1280, H = 150;
  const { x, tex } = canvasTex(W, H);
  const draw = () => {
    const cta = name === 'Prenota una consulenza';
    x.fillStyle = cta ? RED : INK; x.fillRect(0, 0, W, H);
    x.fillStyle = k % 2 ? BLUE : RED; if (!cta) x.fillRect(0, 0, 16, H);
    // numero del box a sinistra
    x.fillStyle = cta ? '#ffffff' : '#8d8c88';
    x.font = `400 54px ${FONT}`; x.textBaseline = 'middle'; x.textAlign = 'left';
    x.fillText(String(k + 1).padStart(2, '0'), 50, H / 2 + 2);
    if (name === 'Two Buttons' && logoImg && logoImg.naturalWidth) {
      drawLogo(x, logoImg, W / 2 + 40, H / 2, 104);
    } else {
      const { size } = fitText(x, name, W - 260, 78);
      x.font = `700 ${size}px ${FONT}`; x.fillStyle = '#ffffff'; x.textAlign = 'center';
      x.fillText(name, W / 2 + 40, H / 2 + 2);
    }
    tex.needsUpdate = true;
  };
  draw();
  return { tex, draw };
}

// ---------------------------------------------------------------------------------------------
// Corsia dei box: asfalto dal muro aperto fino ai garage, linee bianche e la piazzola gialla "BOX"
// ---------------------------------------------------------------------------------------------
export function buildPitLane(T) {
  const g = new THREE.Group();
  const L = T.length;
  const p = {}, q = {};
  // nastro di asfalto: da poco oltre il bordo pista fino al fronte dei garage
  const pos = [], uv = [], idx = [];
  const a = -ROAD_W / 2 - 0.6, b = -PIT.out - 0.3;
  const n = Math.ceil((PIT.s1 - PIT.s0) / 2);
  for (let k = 0; k <= n; k++) {
    const sv = PIT.s0 + (PIT.s1 - PIT.s0) * k / n;
    pointAt(T, (sv + L) % L, a, p); pointAt(T, (sv + L) % L, b, q);
    pos.push(p.x, 0.012, p.z, q.x, 0.012, q.z);
    uv.push(sv, 0, sv, 1);
    if (k < n) { const j = k * 2; idx.push(j, j + 1, j + 2, j + 1, j + 3, j + 2); }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx); geo.computeVertexNormals();
  const asphalt = new THREE.MeshStandardMaterial({ color: '#2b2d33', roughness: 0.92, side: THREE.DoubleSide });
  g.add(new THREE.Mesh(geo, asphalt));
  // piazzola: rettangolo giallo con la scritta, illuminato
  const bay = PIT.bay;
  // la tela è in verticale: in basso il lato da cui si arriva, così "BOX" si legge dalla corsia
  const { x, tex } = canvasTex(512, 1280);
  const draw = () => {
    x.clearRect(0, 0, 512, 1280);
    x.fillStyle = 'rgba(255, 207, 90, 0.16)'; x.fillRect(0, 0, 512, 1280);
    x.strokeStyle = '#ffcf5a'; x.lineWidth = 22; x.strokeRect(11, 11, 490, 1258);
    x.fillStyle = '#ffcf5a'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = `700 170px ${FONT}`; x.fillText('BOX', 256, 560);
    x.font = `700 58px ${FONT}`; x.fillText('FERMATI QUI', 256, 760);
    tex.needsUpdate = true;
  };
  draw();
  if (document.fonts) document.fonts.load(`700 80px ${FONT}`).then(draw, () => {});
  const midS = (bay.s0 + bay.s1) / 2, midLat = (bay.lat0 + bay.lat1) / 2;
  pointAt(T, (midS + L) % L, midLat, p);
  const padGeo = new THREE.PlaneGeometry(bay.lat1 - bay.lat0, bay.s1 - bay.s0);
  padGeo.rotateX(-Math.PI / 2); padGeo.rotateY(-Math.PI / 2);   // alto della tela = avanti, destra = destra
  const pad = new THREE.Mesh(padGeo, new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
  const holder = new THREE.Group();
  holder.position.set(p.x, 0.03, p.z);
  holder.rotation.y = Math.atan2(-p.tz, p.tx);
  holder.add(pad);
  g.add(holder);
  // linea bianca tratteggiata di separazione all'ingresso e all'uscita
  const lineMat = new THREE.MeshBasicMaterial({ color: '#d9d6cc' });
  for (let sv = PIT.s0 + 4; sv < PIT.s1 - 4; sv += 6) {
    if (sv > PIT.b0 && sv < PIT.b1) continue;
    pointAt(T, (sv + L) % L, -ROAD_W / 2 - 0.4, p);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(3, 0.3), lineMat);
    m.rotation.x = -Math.PI / 2; m.rotation.z = Math.atan2(-p.tz, p.tx);
    m.position.set(p.x, 0.02, p.z);
    g.add(m);
  }
  return g;
}
