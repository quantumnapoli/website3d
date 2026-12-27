// Sordina: un oggetto, un colore, un gesto. Tenendo premuto la strada tace, la linea si distende e lo schermo si fa scuro.
import { THREE, creaScena, percorso, scorri, entrate, gsap, ScrollTrigger, fermo, lim, liscia, mix, $, $$ } from './scena.js';

const TINTE = [['Corallo', '#ff5630'], ['Glicine', '#b9a5ff'], ['Lime', '#cdea3c'], ['Cielo', '#7cc4ff'], ['Gesso', '#ece8df']], NOTTE = '#1c1512';
let S;
try { S = await creaScena({ tinta: TINTE[0][1], ruvido: 1, luce: 2.3, ambiente: 0.85, ombra: 0.5, dettaglio: 0.5, doppia: true, avanza: (q) => { $('#attesa i').style.transform = `scaleX(${q})`; } }); }
catch (e) { document.documentElement.classList.add('senza'); $('#gl').insertAdjacentHTML('afterend', '<img id="fermo" src="media/fermo.webp" alt="">'); }

const T = matchMedia('(max-width: 760px)').matches;
/* esploso: ogni pezzo ha la sua strada, le due metà sono speculari */
const VIA = { belt: [0, T ? 0.1 : 0.26, 0], expander: [0.04, 0.2, 0], mechanics: [0.12, 0.08, 0], speaker: [0.62, -0.02, 0], buttons: [0.62, -0.02, 0], speaker_filter: [0.34, -0.02, 0], foam: [0.06, -0.02, 0] };
//            apertura                                            cuscinetto                                              esploso                                             colori                                             prova
const POSE = (T ? [
  { x: 0.0, y: 0.02, s: 0.86, rx: 0.02, ry: -0.62, rz: 0.1, ap: 0 }, { x: -0.04, y: 0.17, s: 1.32, rx: 0.0, ry: -1.0, rz: 0.06, ap: 0 }, { x: 0.1, y: -0.1, s: 0.7, rx: -0.42, ry: 0, rz: -1.5708, ap: 1 }, { x: 0, y: 0, s: 0.92, rx: 0.04, ry: 0.6, rz: 0, ap: 0 }, { x: 0.05, y: 0.36, s: 0.72, rx: 0.1, ry: -0.5, rz: -0.12, ap: 0 }] : [
  { x: 0.06, y: 0.0, s: 1.62, rx: 0.02, ry: -0.62, rz: 0.1, ap: 0 }, { x: -0.62, y: 0.35, s: 3.3, rx: 0, ry: -1.12, rz: 0.05, ap: 0 }, { x: 0, y: 0.02, s: 1.12, rx: 0.06, ry: -0.42, rz: 0, ap: 1 }, { x: 0, y: 0, s: 1.6, rx: 0.02, ry: 0.55, rz: 0, ap: 0 }, { x: 0.05, y: 0.26, s: 1.3, rx: 0.1, ry: -0.5, rz: -0.14, ap: 0 }]);

const lenis = scorri();
if (S) {
  const { cam, perno, corpo, pezzi } = S; cam.position.set(0, 0.62, 5); cam.lookAt(0, 0, 0); corpo.position.y = -0.5;
  const sez = $$('main > section'), via = percorso(sez, POSE), nomi = $$('#nomi li'), pt = { x: 0, y: 0, sx: 0, sy: 0 }; let c = null, chiuse = 0, giro = 0;
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { pt.x = e.clientX / innerWidth * 2 - 1; pt.y = e.clientY / innerHeight * 2 - 1; } }, { passive: true });

  /* onda: una linea sola, è il rumore */
  const on = $('#onda'), ox = on.getContext('2d'); let rumore = 1, voluto = 1, OW = 0, OH = 0, od = 1;
  const onda = (t, peso) => {
    if (OW !== innerWidth || OH !== on.clientHeight) { OW = innerWidth; OH = on.clientHeight; od = Math.min(devicePixelRatio, 2); on.width = OW * od; on.height = OH * od; }
    ox.setTransform(od, 0, 0, od, 0, 0); ox.clearRect(0, 0, OW, OH); if (peso < 0.01) return;
    ox.strokeStyle = getComputedStyle(document.body).color; ox.globalAlpha = peso; ox.lineWidth = 1.5; ox.lineJoin = 'round'; ox.beginPath(); const y0 = innerHeight * (T ? 0.5 : 0.47), A = innerHeight * 0.17 * rumore;
    for (let x = 0; x <= OW; x += 3) { const u = x / 1000; const e = 0.35 + 0.65 * Math.abs(Math.sin(u * 3.1 + t * 0.7) * Math.sin(u * 7.3 - t * 1.1)); const v = Math.sin(u * 61 + t * 7) * 0.5 + Math.sin(u * 143 - t * 11) * 0.32 + Math.sin(u * 27 - t * 4.3) * 0.3; ox.lineTo(x, y0 + v * e * A); }
    ox.stroke(); ox.globalAlpha = 1;
  };

  /* suono vero della strada: parte solo dopo un gesto e si spegne tenendo premuto */
  const b = $('#premi'), st = $('#stato'); let AC, vol, filtro, zitto = false, primaTinta = TINTE[0][1];
  const accendi = async () => { if (AC) return; AC = new (window.AudioContext || window.webkitAudioContext)(); vol = AC.createGain(); vol.gain.value = 0; filtro = AC.createBiquadFilter(); filtro.type = 'lowpass'; filtro.frequency.value = 16000; filtro.connect(vol).connect(AC.destination); try { const d = await AC.decodeAudioData(await (await fetch('audio/citta.mp3')).arrayBuffer()); const n = AC.createBufferSource(); n.buffer = d; n.loop = true; n.connect(filtro); n.start(); suona(); } catch { /* senza audio resta il gesto */ } };
  const suona = () => { if (!AC) return; const q = AC.currentTime, qui = scrollY < innerHeight * 0.7 && !document.hidden; vol.gain.cancelScheduledValues(q); vol.gain.setTargetAtTime(!qui ? 0 : zitto ? 0.012 : 0.5, q, zitto ? 0.22 : 0.35); filtro.frequency.setTargetAtTime(zitto ? 220 : 16000, q, 0.2); };
  const silenzio = (v, e) => {
    if (v === zitto) return; zitto = v; voluto = v ? 0 : 1; b.setAttribute('aria-pressed', v); document.body.classList.toggle('zitto', v);
    const k = b.querySelector('i').getBoundingClientRect(); if (v) primaTinta = S.colore; S.colora(v ? NOTTE : primaTinta, k.x + k.width / 2, k.y + k.height / 2, v ? 1.2 : 0.9);
    st.textContent = v ? 'Silenzio. Lascia per tornare in strada.' : 'Con il volume acceso senti la strada sparire.'; accendi(); suona();
  };
  b.addEventListener('pointerdown', (e) => { b.setPointerCapture(e.pointerId); silenzio(true); }); for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(k, () => silenzio(false)); b.addEventListener('contextmenu', (e) => e.preventDefault());
  b.addEventListener('keydown', (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); silenzio(true); } }); b.addEventListener('keyup', () => silenzio(false)); b.addEventListener('blur', () => silenzio(false));
  addEventListener('scroll', () => suona(), { passive: true }); document.addEventListener('visibilitychange', suona);

  /* ogni schermata ha il suo colore pieno; da «colori» in poi vale quello scelto */
  let scelta = 3; const FONDI = [0, 1, 2, () => scelta, () => scelta], tinta = (i) => TINTE[typeof FONDI[i] === 'function' ? FONDI[i]() : FONDI[i]][1]; let ora = 0;
  const cambia = (i) => { if (i === ora || zitto) return; ora = i; S.colora(tinta(i), S.W / 2, S.H * 0.55, 1.05); };

  /* colori */
  const tt = $('#tinte'), nc = $('#nomecolore'); const scegli = (i, e) => { const [n, h] = TINTE[i]; $$('button', tt).forEach((k, j) => { k.setAttribute('aria-checked', i === j); k.tabIndex = i === j ? 0 : -1; }); scelta = i; primaTinta = h; const q = e?.currentTarget?.getBoundingClientRect?.(); S.colora(h, q ? q.x + q.width / 2 : undefined, q ? q.y + q.height / 2 : undefined); giro += Math.PI * 2; nc.textContent = n; };
  TINTE.forEach(([n, h], i) => { const k = document.createElement('button'); k.type = 'button'; k.setAttribute('role', 'radio'); k.setAttribute('aria-checked', i === scelta); k.tabIndex = i === scelta ? 0 : -1; k.setAttribute('aria-label', n); k.style.setProperty('--c', h); k.addEventListener('click', (e) => scegli(i, e)); k.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); const j = (i + d + TINTE.length) % TINTE.length; tt.children[j].focus(); scegli(j, { currentTarget: tt.children[j] }); } }); tt.append(k); });

  const ingresso = { v: fermo ? 1 : 0 }, P = new THREE.Vector3(); let gs = 0;
  const quadro = (t, dt) => {
    S.ritmo(); const o = via(scrollY); cambia(o.i); c ??= { ...o }; const k = fermo ? 1 : 1 - Math.exp(-dt * 9); for (const q in POSE[0]) c[q] += (o[q] - c[q]) * k;
    pt.sx += (pt.x - pt.sx) * Math.min(1, dt * 4); pt.sy += (pt.y - pt.sy) * Math.min(1, dt * 4); rumore += (voluto - rumore) * Math.min(1, dt * 5); chiuse += ((zitto ? 1 : 0) - chiuse) * Math.min(1, dt * 5); gs += (giro - gs) * Math.min(1, dt * 3.2);
    const v = ingresso.v, calmo = 1 - lim(scrollY / innerHeight), sp = fermo ? 0 : Math.sin(t * 0.9) * 0.012 * (1 - c.ap);
    perno.position.set(c.x, c.y + sp - (1 - v) * 0.5, 0); perno.scale.setScalar(c.s); perno.rotation.set(c.rx + pt.sy * 0.07, c.ry + pt.sx * 0.16 + (o.da === 1 ? o.dentro * 0.28 : 0) + gs - (1 - v) * 1.5, c.rz);
    for (const n in pezzi) { const m = /^(left|right)_(.*)$/.exec(n), q = VIA[m ? m[2] : n], l = m ? (m[1] === 'left' ? 1 : -1) : 1, u = c.ap, z = pezzi[n].userData.p0; const stringe = m && /foam|speaker|filter/.test(m[2]) ? -0.012 * chiuse * l : 0; pezzi[n].position.set(z.x + q[0] * l * u + stringe, z.y + q[1] * u, z.z); }
    S.terra.g.position.set(c.x, c.y - 0.53 * c.s + (T ? 0 : 0), 0); S.terra.g.scale.setScalar(c.s); S.forzaOmbra = 0.62 * v * (1 - c.ap) * (c.s > 2.4 ? 0 : 1);
    S.disegna(); onda(t, calmo * v);
    /* nomi dei pezzi, agganciati ai pezzi veri */
    const vis = lim((c.ap - 0.86) / 0.12); nomi[0].parentNode.style.opacity = vis; if (vis) nomi.forEach((l, i) => { const g = pezzi[l.dataset.p], m = g.isMesh ? g : g.children[0], a = !i; m.geometry.boundingBox || m.geometry.computeBoundingBox(); const bb = m.geometry.boundingBox; P.set(a ? bb.max.x * 0.72 : (bb.min.x + bb.max.x) / 2, a ? bb.max.y * 0.93 : T ? 0.24 : bb.min.y, 0); m.localToWorld(P); const [x, y] = S.schermo(P); l.style.transform = T ? (a ? `translate(${S.W - 154}px,${S.H * 0.79}px)` : `translate(20px,${y - 10}px)`) : a ? `translate(${x + 20}px,${y - 12}px)` : `translate(${x}px,${y + 14}px)`; });
  };
  let prima = 0; gsap.ticker.add((t) => { const dt = Math.min(0.05, t - prima || 0.016); prima = t; if (!document.hidden) quadro(t, dt); }); addEventListener('resize', () => quadro(prima, 0.016));
  quadro(0, 0.016); gsap.to(ingresso, { v: 1, duration: fermo ? 0 : 1.8, ease: 'expo.out', delay: 0.15 });
  window.__S = S;
}
document.documentElement.classList.remove('attesa'); entrate();
$$('main > section').forEach((s) => { const a = $(`.testa a[href="#${s.id}"]`); if (a) ScrollTrigger.create({ trigger: s, start: 'top 50%', end: 'bottom 50%', onToggle: (q) => q.isActive ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current') }); });
$('#modulo').addEventListener('submit', (e) => { e.preventDefault(); const m = $('#mail'); $('#esito').textContent = m.checkValidity() ? 'Fatto. È una prova: non abbiamo inviato nulla.' : 'Scrivi un indirizzo email valido.'; if (!m.checkValidity()) m.focus(); });
ScrollTrigger.refresh();
