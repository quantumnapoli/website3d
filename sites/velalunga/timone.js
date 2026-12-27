// «Prendi il timone»: simulazione semplice ma con teoria della vela corretta, camera dal pozzetto e comandi.
import * as THREE from 'three';
import { textureMare, altezza, SOLE } from './onde.js';
import { creaCielo, creaMare, creaIsola } from './mare.js';
import { creaBarca } from './barca.js';

const gsap = window.gsap, RAD = Math.PI / 180;
const ROTTA = 80, INIZIO = 14, D0 = 2700, ARRIVO = 640;          // rilevamento dell'isola rispetto al vento, prua iniziale, distanze
const norm = (a) => ((a + 540) % 360) - 180, cl = (x, a, b) => Math.min(b, Math.max(a, x));
const liscio = (a, b, x) => { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };

// velocita' in nodi per angolo al vento (barca da crociera di 13 m, vento medio): serve al gioco, non e' una scheda tecnica
const POLARE = [[0, 0], [28, 0.3], [38, 2.6], [45, 5.6], [52, 6.6], [60, 7.1], [75, 7.6], [90, 8.0], [112, 8.5], [135, 7.9], [150, 7.0], [165, 6.2], [180, 5.8]];
export function nodi(a) { a = Math.abs(a); for (let i = 1; i < POLARE.length; i++) if (a <= POLARE[i][0]) { const [x0, y0] = POLARE[i - 1], [x1, y1] = POLARE[i]; return y0 + ((y1 - y0) * (a - x0)) / (x1 - x0); } return 5.8; }
export const ANDATURE = {
  contro: ['Controvento', 'Qui nessuna barca a vela può avanzare: le vele sbattono e ti fermi. Allontana la prua dal vento.'],
  bolina: ['Bolina', 'Risali il vento con le vele tese. È l’andatura in cui la barca si inclina di più.'],
  traverso: ['Traverso', 'Il vento arriva di lato. Vele aperte a metà, veloce e comodo.'],
  lasco: ['Lasco', 'Vento da dietro, di tre quarti. Vele ben aperte: qui la barca corre di più.'],
  poppa: ['Poppa', 'Vento alle spalle, randa tutta fuori e barca dritta. Più lenta del lasco.'],
};
export const andatura = (a) => { a = Math.abs(a); return a < 40 ? 'contro' : a < 75 ? 'bolina' : a < 105 ? 'traverso' : a < 160 ? 'lasco' : 'poppa'; };

export function avviaTimone({ sezione, canvas, zona, leggero, fermo, carta, onStato, onArrivo, onPresa }) {
  const rend = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  let dpr = Math.min(window.devicePixelRatio || 1, leggero ? 1.25 : 1.5);
  rend.setPixelRatio(dpr); rend.toneMapping = THREE.NeutralToneMapping; rend.toneMappingExposure = 0.98;
  rend.shadowMap.enabled = true; rend.shadowMap.type = THREE.PCFSoftShadowMap;
  const scena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1, 0.08, 12000);
  const tex = textureMare(), cielo = creaCielo(tex), mare = creaMare(tex, leggero), isola = creaIsola(tex, leggero);
  scena.add(cielo, mare, isola);
  const lontana = isola.children[0].clone(); lontana.material = lontana.material.clone();
  Object.assign(lontana.material.uniforms.uSole, { value: SOLE }); lontana.material.uniforms.uTex.value = tex; lontana.material.uniforms.uFoschia.value = 0.8;
  lontana.scale.set(2.6, 1.7, 1); scena.add(lontana);

  // riflessi: ambiente ricavato dallo stesso cielo
  { const pm = new THREE.PMREMGenerator(rend), s = new THREE.Scene(); const k = creaCielo(tex); s.add(k);
    const giu = new THREE.Mesh(new THREE.CircleGeometry(60, 32), new THREE.MeshBasicMaterial({ color: '#8aa3a6' })); giu.rotation.x = -Math.PI / 2; giu.position.y = -1; s.add(giu);
    scena.environment = pm.fromScene(s, 0, 0.1, 100).texture; scena.environmentIntensity = 0.5; scena.add(new THREE.HemisphereLight('#fbf6ec', '#c9bda8', 0.75)); pm.dispose(); }
  const sole = new THREE.DirectionalLight('#ffefd6', 3.3); sole.castShadow = true; sole.shadow.mapSize.setScalar(leggero ? 1024 : 2048); sole.shadow.bias = -0.0006; sole.shadow.normalBias = 0.06;
  Object.assign(sole.shadow.camera, { left: -9, right: 9, top: 11, bottom: -9, near: 1, far: 60 }); scena.add(sole, sole.target);

  const imb = new THREE.Group(), barca = creaBarca({ leggero }); imb.add(barca.gruppo); scena.add(imb);
  imb.rotation.order = 'YXZ';
  const occhio = new THREE.Object3D(); scena.add(occhio);

  // spruzzi di prua
  const NS = leggero ? 70 : 170, sp = { p: new Float32Array(NS * 3), v: new Float32Array(NS * 3), l: new Float32Array(NS) };
  const gs = new THREE.BufferGeometry(); gs.setAttribute('position', new THREE.BufferAttribute(sp.p, 3)); gs.setAttribute('vita', new THREE.BufferAttribute(sp.l, 1));
  const ms = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uS: { value: 1 } },
    vertexShader: `attribute float vita; varying float vA; uniform float uS; void main(){ vec4 m = modelViewMatrix * vec4(position,1.); vA = clamp(vita*1.6,0.,1.); gl_Position = projectionMatrix*m; gl_PointSize = clamp(uS * .055 / -m.z, 1., 9.); }`,
    fragmentShader: `varying float vA; void main(){ float r = length(gl_PointCoord-.5); gl_FragColor = vec4(1., 1., 1., smoothstep(.5,.1,r)*vA*.75); }` });
  const spruzzi = new THREE.Points(gs, ms); spruzzi.frustumCulled = false; barca.gruppo.add(spruzzi);

  const S = { prua: INIZIO, vir: 0, ruota: 0, vel: 0, boma: 0.05, fiocco: 0.05, pienoR: 0, pienoF: 0, sbR: 1, sbF: 1, sband: 0, x: 0, z: 0, ox: 0, oz: 0, arrivato: false, mano: false, pilota: true, t: 0, dist: D0, meta: 0 };
  const isoX = Math.sin(ROTTA * RAD) * D0, isoZ = -Math.cos(ROTTA * RAD) * D0;
  isola.rotation.y = -(ROTTA + 6) * RAD;
  const on = { y: 0, nx: 0, nz: 0 };
  let presa = null, tasti = 0, ultimoGesto = -99, entrata = 0, attivo = false, W = 1, H = 1, ultimaInfo = 0;

  function misura() { const r = canvas.getBoundingClientRect(); if (!r.width) return; W = canvas.clientWidth; H = canvas.clientHeight; rend.setSize(W, H, false); cam.aspect = W / H; cam.fov = cam.aspect < 0.85 ? 64 : cam.aspect < 1.3 ? 66 : 57; cam.updateProjectionMatrix(); ms.uniforms.uS.value = H * dpr; }
  misura(); addEventListener('resize', misura);

  // ---- comandi: mouse in tondo sulla ruota, dito in orizzontale (lo scroll verticale resta libero), frecce e pulsanti
  const centro = new THREE.Vector3();
  function centroRuota() { barca.timone.getWorldPosition(centro).project(cam); const r = canvas.getBoundingClientRect(); return { x: r.left + (centro.x * 0.5 + 0.5) * r.width, y: r.top + (0.5 - centro.y * 0.5) * r.height, r: r.height * 0.3 }; }
  function prendi() { ultimoGesto = S.t; if (S.arrivato) return; if (S.pilota) { S.pilota = false; } onPresa?.(); }
  zona.addEventListener('pointerdown', (e) => {
    if (e.button || e.target.closest('button,a')) return;
    const c = centroRuota(), dx = e.clientX - c.x, dy = e.clientY - c.y;
    presa = { id: e.pointerId, x: e.clientX, tondo: e.pointerType === 'mouse' && Math.hypot(dx, dy) < c.r, a: Math.atan2(dy, dx) };
    if (e.pointerType === 'mouse') zona.setPointerCapture(e.pointerId); prendi(); zona.classList.add('is-presa');
  });
  zona.addEventListener('pointermove', (e) => {
    if (!presa || presa.id !== e.pointerId) return; ultimoGesto = S.t;
    if (presa.tondo) { const c = centroRuota(), a = Math.atan2(e.clientY - c.y, e.clientX - c.x); let d = a - presa.a; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; S.ruota = cl(S.ruota + d, -2.4, 2.4); presa.a = a; }
    else S.ruota = cl(S.ruota + (e.clientX - presa.x) / (leggero ? 95 : 190), -2.4, 2.4);
    presa.x = e.clientX;
  });
  const molla = (e) => { if (presa && presa.id === e.pointerId) { presa = null; zona.classList.remove('is-presa'); } };
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((n) => zona.addEventListener(n, molla));
  const giu = {};
  const tasto = (d, v) => { giu[d] = v; tasti = (giu[1] ? 1 : 0) - (giu[-1] ? 1 : 0); if (v) prendi(); };
  addEventListener('keydown', (e) => { if (!attivo || entrata < 0.6 || e.target.closest('input,select,textarea,[role=tab],[role=radio]')) return; if (e.key === 'ArrowLeft') { tasto(-1, true); e.preventDefault(); } if (e.key === 'ArrowRight') { tasto(1, true); e.preventDefault(); } });
  addEventListener('keyup', (e) => { if (e.key === 'ArrowLeft') tasto(-1, false); if (e.key === 'ArrowRight') tasto(1, false); });
  addEventListener('blur', () => { giu[1] = giu[-1] = false; tasti = 0; });

  function passo(dt) {
    S.t += dt; const t = S.t;
    const twa = norm(0 - S.prua), a = Math.abs(twa), lee = twa < 0 ? 1 : -1;       // vento da nord; twa<0 = vento da sinistra
    const rilev = Math.atan2(isoX - S.x, -(isoZ - S.z)) / RAD, err = norm(rilev - S.prua);
    S.dist = Math.hypot(isoX - S.x, isoZ - S.z); S.rilev = err;
    // timone
    if (S.pilota || S.arrivato) {
      let meta = S.arrivato ? S.prua : ROTTA;
      if (!S.arrivato && !S.skipper) meta = t < 3.4 ? INIZIO : cl(INIZIO + (t - 3.4) * 9, INIZIO, S.dist < 2300 ? rilev : ROTTA - 4);
      if (!S.arrivato && S.skipper) meta = rilev;
      const e = norm(meta - S.prua); S.ruota += (cl(e * 0.085 - S.vir * 0.16, -1.7, 1.7) - S.ruota) * Math.min(1, dt * 2.2);
    } else if (tasti) S.ruota = cl(S.ruota + tasti * dt * 2.4, -2.1, 2.1);
    else if (!presa) S.ruota *= Math.exp(-dt * 1.5);
    const virT = S.arrivato ? 0 : S.ruota * (4.5 + 8.5 * liscio(0, 6, S.vel)); S.vir += (virT - S.vir) * Math.min(1, dt * 1.9); S.prua = norm(S.prua + S.vir * dt);
    // vele e velocita'
    const porta = liscio(27, 43, a);
    const velT = S.arrivato ? 0 : nodi(twa) * (1 - Math.min(0.2, Math.abs(S.ruota) * 0.06)); S.vel += (velT - S.vel) * Math.min(1, dt * (velT > S.vel ? 0.75 : 0.42));
    const apri = (9 + 74 * Math.pow(cl((a - 40) / 135, 0, 1), 0.86)) * RAD;
    const bandiera = cl(a, 0, 40) * RAD * 0.85;                                    // controvento la vela fa bandiera, in linea col vento
    const bomaT = lee * (porta * apri + (1 - porta) * bandiera), farfalla = a > 163 ? -1 : 1;
    const fT = lee * farfalla * (porta * (0.17 + 0.62 * Math.pow(cl((a - 40) / 120, 0, 1), 0.9)) + (1 - porta) * bandiera);
    const kv = Math.min(1, dt * 1.9); S.boma += (bomaT - S.boma) * kv; S.fiocco += (fT - S.fiocco) * kv;
    const pr = S.arrivato ? 0.25 : porta; S.pienoR += (pr - S.pienoR) * Math.min(1, dt * 2.2); S.pienoF += (pr * (a > 150 && a < 163 ? 0.55 : 1) - S.pienoF) * Math.min(1, dt * 2.2);
    const sb = 1 - liscio(24, 42, a); S.sbR += ((S.arrivato ? 0.12 : sb) - S.sbR) * Math.min(1, dt * 2.6); S.sbF += ((S.arrivato ? 0.12 : Math.max(sb, a > 150 && a < 163 ? 0.25 : 0)) - S.sbF) * Math.min(1, dt * 2.6);
    const sbandT = S.arrivato ? 0 : lee * porta * (a < 75 ? 17 : a < 105 ? 17 - (a - 75) * 0.17 : a < 160 ? 12 - (a - 105) * 0.17 : 2.4); S.sband += (sbandT - S.sband) * Math.min(1, dt * 1.1);
    // spostamento: il mare scorre a velocita' vera, l'isola si avvicina piu' in fretta (e' un gioco)
    const fx = Math.sin(S.prua * RAD), fz = -Math.cos(S.prua * RAD), m = S.vel * 0.514;
    S.ox += fx * m * dt * 1.25; S.oz += fz * m * dt * 1.25;
    if (!S.arrivato) { const g = m * dt * (S.dist > 3300 && Math.abs(err) > 90 ? 0 : 13.5); S.x += fx * g; S.z += fz * g; }
    if (!S.arrivato && S.dist < ARRIVO) { S.arrivato = true; S.mano = !S.pilota; onArrivo?.(S.mano); }
  }

  const v = new THREE.Vector3(), qA = new THREE.Quaternion(), qB = new THREE.Quaternion(), eu = new THREE.Euler(), M4 = new THREE.Matrix4();
  function disegna(dt) {
    const t = S.t, y = -S.prua * RAD, h1 = altezza(S.ox, S.oz, t, on).y, cx = Math.cos(y), sx = Math.sin(y);
    const px = -on.nz * -1, nlx = on.nx * cx - on.nz * sx, nlz = on.nx * sx + on.nz * cx;      // pendenza dell'onda in assi di bordo
    imb.position.y += (h1 * 0.55 - imb.position.y) * Math.min(1, dt * 2.6);
    const becc = Math.atan(nlz) * 0.4, roll = -S.sband * RAD * 1 - Math.atan(nlx) * 0.22 + Math.sin(t * 0.9) * 0.012;
    imb.rotation.y = y; imb.rotation.x += (becc + 0.004 - imb.rotation.x) * Math.min(1, dt * 2.4); imb.rotation.z += (roll - imb.rotation.z) * Math.min(1, dt * 2.6);
    barca.ruota.rotation.z = -S.ruota; barca.vele(S, t);
    // spruzzi
    const forza = liscio(4.5, 8, S.vel) * (0.5 + Math.max(0, -nlz) * 3);
    for (let i = 0; i < NS; i++) {
      if (sp.l[i] <= 0) { if (Math.random() < forza * dt * 3.2) { const l = Math.random() < 0.5 ? -1 : 1, z = -6.3 + Math.random() * 2.4; sp.p.set([l * (0.35 + (z + 6.3) * 0.42), 0.35, z], i * 3); sp.v.set([l * (1.2 + Math.random() * 1.9), 1.6 + Math.random() * 2.3, 1.5 + Math.random() * 2.5], i * 3); sp.l[i] = 0.5 + Math.random() * 0.5; } continue; }
      sp.l[i] -= dt * 0.9; sp.v[i * 3 + 1] -= 5.2 * dt; for (let k = 0; k < 3; k++) sp.p[i * 3 + k] += sp.v[i * 3 + k] * dt; if (sp.p[i * 3 + 1] < 0) sp.l[i] = 0;
    }
    gs.attributes.position.needsUpdate = gs.attributes.vita.needsUpdate = true;
    // isola
    isola.position.set(isoX - S.x, -1, isoZ - S.z); lontana.position.set(Math.sin((ROTTA + 31) * RAD) * 7000, -2, -Math.cos((ROTTA + 31) * RAD) * 7000); lontana.rotation.y = -(ROTTA + 31) * RAD;
    // camera: entra da poppa in alto e scende al posto del timoniere
    const e = 1 - Math.pow(1 - entrata, 2.2), stretto = cam.aspect < 0.85, lato = -Math.sign(S.sband || 1) * Math.min(1, Math.abs(S.sband) / 14);
    const fine = v.set(lato * (stretto ? 0.12 : 0.42), stretto ? 2.72 : 2.56, stretto ? 6.75 : 6.2), alz = 1 - e;
    fine.x += alz * 3.4; fine.y += alz * 4.6; fine.z += alz * 11;
    imb.updateMatrixWorld(true); occhio.position.copy(fine).applyMatrix4(imb.matrixWorld);
    qA.copy(imb.quaternion); eu.set(0, y, 0, 'YXZ'); qB.setFromEuler(eu); qA.slerp(qB, 0.62 + 0.38 * alz);   // la testa resta quasi dritta: si vede lo sbandamento
    cam.position.copy(occhio.position); cam.quaternion.copy(qA);
    eu.set((stretto ? -0.125 : -0.075) - alz * 0.10 + Math.sin(t * 0.7) * 0.004, alz * 0.16 - S.vir * 0.0028, 0, 'YXZ'); cam.quaternion.multiply(qB.setFromEuler(eu));
    const mu = mare.material.uniforms; mu.uT.value = cielo.material.uniforms.uT.value = t; mu.uOff.value.set(S.ox, S.oz); mu.uPrua.value = y; mu.uVel.value = S.vel;
    sole.target.position.set(0, 2.5, 0); sole.position.copy(SOLE).multiplyScalar(30).add(sole.target.position);
    if (barca.telaMat.userData.u) barca.telaMat.userData.u.uSoleV.value.copy(SOLE).transformDirection(cam.matrixWorldInverse.copy(cam.matrixWorld).invert());
    cam.updateMatrixWorld(); if (barca.telaMat.userData.u) barca.telaMat.userData.u.uSoleV.value.copy(SOLE).transformDirection(cam.matrixWorldInverse);
    rend.render(scena, cam);
  }
  // plotter sulla colonnina: carta nautica vera delle Eolie, prua e nodi
  const px = barca.schermo.c.getContext('2d'), terra = carta ? new Path2D(carta) : null; let ultimoP = -9;
  function plotter() {
    if (S.t - ultimoP < 0.4) return; ultimoP = S.t;
    px.setTransform(1, 0, 0, 1, 0, 0); px.fillStyle = '#0c3a4a'; px.fillRect(0, 0, 512, 268);
    if (terra) { px.save(); px.translate(-430 - 60 * (1 - S.dist / D0), -290); px.fillStyle = '#155569'; px.strokeStyle = '#1a6076'; px.lineWidth = 34; px.stroke(terra); px.fillStyle = '#d9c98f'; px.fill(terra); px.restore(); }
    px.strokeStyle = 'rgba(255,255,255,.14)'; px.lineWidth = 1; for (let i = 1; i < 6; i++) { px.beginPath(); px.moveTo(i * 64, 0); px.lineTo(i * 64, 268); px.stroke(); }
    px.save(); px.translate(190, 150); px.rotate(S.prua * RAD); px.fillStyle = '#ff6a2b'; px.beginPath(); px.moveTo(0, -20); px.lineTo(10, 14); px.lineTo(0, 8); px.lineTo(-10, 14); px.fill(); px.restore();
    px.fillStyle = '#07222c'; px.fillRect(372, 0, 140, 268); px.fillStyle = '#eaf6f6'; px.textAlign = 'right'; px.font = '500 62px "Ysabeau Office", sans-serif'; px.fillText(S.vel.toFixed(1).replace('.', ','), 496, 84); px.fillText(String(Math.round((S.prua + 360) % 360)).padStart(3, '0'), 496, 204);
    px.font = '500 22px "Ysabeau Office", sans-serif'; px.fillStyle = '#8fd3d3'; px.fillText('nodi', 496, 114); px.fillText('prua', 496, 234); barca.schermo.t.needsUpdate = true;
  }
  plotter();
  function info(forza) { plotter();
    if (!forza && S.t - ultimaInfo < 0.09) return; ultimaInfo = S.t;
    const twa = norm(0 - S.prua); onStato?.({ prua: S.prua, twa, chiave: andatura(twa), nodi: S.vel, dist: S.dist, rilev: S.rilev || 0, arrivato: S.arrivato, pilota: S.pilota, ruota: S.ruota, fatto: cl(1 - (S.dist - ARRIVO) / (D0 - ARRIVO), 0, 1) });
  }

  // qualita' adattiva: se il fotogramma costa troppo, cala la densita' di pixel
  let acc = 0, nf = 0, tagli = 0;
  const giro = (time, ms_) => {
    if (!attivo || document.hidden) return; const dt = Math.min(ms_ / 1000, 0.05);
    if (fermo && !S.sveglio) return;
    if (entrata > 0.5 || !S.pilota || S.t < 0.1) passo(dt); else { S.t += dt; }
    acc += ms_; if (++nf === 40) { const m = acc / 40; if (m > 27 && tagli < 3 && dpr > 0.7) { tagli++; dpr = Math.max(0.7, dpr * 0.8); rend.setPixelRatio(dpr); misura(); } acc = nf = 0; }
    disegna(dt); info();
  };
  gsap.ticker.add(giro);
  new IntersectionObserver(([e]) => { attivo = e.isIntersecting; if (attivo) { acc = nf = 0; if (fermo) una(); } }, { rootMargin: '10% 0px' }).observe(sezione);
  function una() { for (let i = 0; i < 120; i++) passo(0.05); entrata = 1; disegna(0.5); info(true); }
  // compila gli shader prima che la scena arrivi a schermo
  barca.vele(S, 0); disegna(0.016);

  return {
    S, tasto, cam, disegna, passo, info,
    entrata: (p) => { entrata = p; },
    skipper: () => { S.pilota = true; S.skipper = true; if (fermo) { S.sveglio = true; } },
    riparti: () => { Object.assign(S, { prua: INIZIO, vir: 0, ruota: 0, vel: 0.5, x: 0, z: 0, arrivato: false, pilota: false, skipper: false, t: S.t, dist: D0 }); info(true); },
    sveglia: () => { S.sveglio = true; },
  };
}
