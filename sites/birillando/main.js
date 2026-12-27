// BIRILLANDO: regia della partita. La fisica sta in fisica.js, la sala in scena.js, le regole in punteggio.js.
import { gsap, ScrollTrigger, smoothScroll, webglAvailable, noWebGLFallback, reducedMotion } from './_shared/engine/core.js';
import { frame, corrente, restano, simboli, totale } from './punteggio.js';
import { tavolo } from './tavolo.js';
import { TIRI } from './titoli.js';
import { sospesi } from './sospesi.js';
import { prenota } from './prenota.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const html = document.documentElement, qs = new URLSearchParams(location.search);
const manuale = qs.has('manuale'); // per i test: il tempo avanza solo con __sp.avanza()
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, k) => a + (b - a) * k;
const morbido = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };

/* ---------- tabellone ---------- */
const partita = { tiri: [], banco: new Set() };
const elFrame = $('#frame'), elTot = $('#totale');
elFrame.innerHTML = Array.from({ length: 10 }, () => '<li><span></span><b></b></li>').join('');
function tabellone() {
  const F = frame(partita.tiri), k = corrente(partita.tiri);
  $$('li', elFrame).forEach((li, i) => {
    const s = simboli(F[i], i); $('span', li).textContent = ''; s.forEach((c) => { const e = document.createElement('em'); e.style.fontStyle = 'normal'; e.textContent = c; $('span', li).append(e); });
    $('b', li).textContent = F[i].tiri.length && F[i].totale !== null ? F[i].totale : '';
    li.classList.toggle('ora', i === k); li.classList.toggle('banco', partita.banco.has(i));
    li.setAttribute('aria-label', `Frame ${i + 1}: ${s.join(' ') || 'da giocare'}${F[i].totale !== null && F[i].tiri.length ? `, ${F[i].totale} punti` : ''}`);
  });
  elTot.textContent = totale(partita.tiri);
}
tabellone();

/* In alto c'è una fascia sola: menu del locale quando si legge, segnapunti quando si gioca. */
{
  const barra = $('.tabellone'), sotto = new Set(); let oss = null, hh = innerHeight;
  const guarda = () => { oss?.disconnect(); sotto.clear(); const h = barra.offsetTop + barra.offsetHeight + 10;
    oss = new IntersectionObserver((v) => { v.forEach((e) => (e.isIntersecting ? sotto.add(e.target) : sotto.delete(e.target))); html.classList.toggle('si-legge', sotto.size > 0); }, { rootMargin: `0px 0px ${h - innerHeight}px 0px` });
    $$('.foglio, .tiro:not(.tiro--hero) :is(.tiro__testo, .comandi)').forEach((e) => oss.observe(e)); };
  guarda(); addEventListener('resize', () => { if (innerHeight !== hh) { hh = innerHeight; guarda(); } });
  const apri = $('.menu__apri'), menu = $('#menu'), chiudi = () => { menu.classList.remove('aperto'); apri.setAttribute('aria-expanded', 'false'); apri.textContent = 'Menu'; };
  apri.addEventListener('click', () => { const s = menu.classList.toggle('aperto'); apri.setAttribute('aria-expanded', String(s)); apri.textContent = s ? 'Chiudi' : 'Menu'; });
  document.addEventListener('click', (e) => { if (e.target.closest('#menu a')) chiudi(); }, true); addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.classList.contains('aperto')) { chiudi(); apri.focus(); } });
  document.addEventListener('pointerdown', (e) => { if (!e.target.closest('#menu')) chiudi(); });
}

/* ---------- parole ---------- */
const NUMERI = ['Zero', 'Uno', 'Due', 'Tre', 'Quattro', 'Cinque', 'Sei', 'Sette', 'Otto', 'Nove', 'Dieci'];
function commento(n, giu, resto, primo, ancora) {
  const poi = ancora ? ' Hai un altro tiro.' : '';
  if (n === 10 && primo) return ['Strike!', 'Tutti e dieci giù al primo tiro.'];
  if (!resto.length) return ['Spare!', 'Tutti giù in due tiri.'];
  if (!n) return ['Zero', `Nessun birillo caduto.${poi}`];
  return [String(n), `${n === 1 ? 'birillo giù' : 'birilli giù'}, ${resto.length === 1 ? 'ne resta uno' : `ne restano ${resto.length}`}.${poi}`];
}
const cartello = $('#cartello');
gsap.set(cartello, { yPercent: -110 });
function annuncia([num, frase], dura = 1.9) {
  $('#cartelloNum').textContent = num; $('#cartelloFrase').textContent = frase;
  gsap.killTweensOf(cartello);
  gsap.timeline().set(cartello, { autoAlpha: 1 }).to(cartello, { yPercent: 0, duration: reducedMotion ? 0 : 0.55, ease: 'back.out(1.5)' })
    .to(cartello, { yPercent: -110, duration: reducedMotion ? 0 : 0.4, ease: 'power3.in' }, `+=${dura}`).set(cartello, { autoAlpha: 0 });
}

/* ---------- suoni: solo se l'audio del sito è acceso ---------- */
const suono = (src) => { const a = new Audio(); a.preload = 'none'; a.src = src; a.preservesPitch = false; return a; };
const suoni = { rotola: suono('media/sfx-rotola.mp3'), strike: suono('media/sfx-strike.mp3') };
const acceso = () => !!(window.w3dAudio && window.w3dAudio.on);
function suona(k, volume, da = 0, vel = 1) {
  if (!acceso() || manuale) return; const a = suoni[k];
  gsap.killTweensOf(a); a.volume = clamp(volume, 0, 1); a.playbackRate = vel; try { a.currentTime = da; } catch { /* non ancora caricato */ } a.play().catch(() => {});
}
const zittisci = (k, t = 0.25) => { const a = suoni[k]; if (!a.paused) gsap.to(a, { volume: 0, duration: t, onComplete: () => a.pause() }); };

/* ---------- pagina ---------- */
if (reducedMotion) html.classList.add('fermo');
const lenis = manuale ? null : smoothScroll();
const tav = tavolo(gsap, { ridotto: reducedMotion });
pagina();
salti();

// senza 3D restano tutte le informazioni: sparisce solo la partita
const senza3D = () => { noWebGLFallback(); html.classList.add('vetrina'); $('#carica')?.remove(); };
prenota({ gsap, ridotto: reducedMotion });
if (!webglAvailable() || qs.has('nogl')) senza3D(); else avvia().catch((e) => { console.warn('3D non disponibile:', e.message); senza3D(); });

async function avvia() {
  /* ---- caricamento con avanzamento vero ---- */
  const cp = $('#caricaPalla'), cn = $('#caricaNum'), pesi = { fisica: 0, codice: 0, font: 0, sala: 0 };
  const quota = { fisica: 45, codice: 25, font: 8, sala: 22 };
  let visto = 0;
  const avanza = (k, v) => { pesi[k] = v; const p = Object.keys(quota).reduce((t, q) => t + quota[q] * pesi[q], 0);
    gsap.to({ v: visto }, { v: p, duration: 0.35, ease: 'power1.out', overwrite: 'auto', onUpdate() { visto = Math.max(visto, this.targets()[0].v); cn.textContent = Math.round(visto); const L = innerWidth - 122; cp.style.transform = `translateX(${L * visto / 100}px) rotate(${(L * visto / 100) / 61}rad)`; } }); };
  const scarica = async () => {
    const r = await fetch('vendor/rapier/rapier.wasm'); if (!r.ok) throw new Error('fisica non scaricata');
    const tot = 1439831, rd = r.body.getReader(), pz = []; let n = 0;
    for (;;) { const { done, value } = await rd.read(); if (done) break; pz.push(value); n += value.length; avanza('fisica', Math.min(1, n / tot)); }
    return new Blob(pz).arrayBuffer();
  };
  document.fonts.load('700 20px "Passion One"').finally(() => avanza('font', 1));
  const [wasm, RAPIER, F, S] = await Promise.all([scarica(), import('./vendor/rapier/rapier.js'), import('./fisica.js'), import('./scena.js').then((m) => { avanza('codice', 1); return m; })]);
  globalThis.__rapierWasm = wasm; await RAPIER.init(); delete globalThis.__rapierWasm;

  const { Sala, PASSO, PALLA, PISTA, disponi, tiroDelBanco, seme, fasi, SPAZZATA, BECCO } = F;
  const stretto = () => innerWidth / innerHeight < 0.8;
  const tocco = matchMedia('(pointer: coarse)').matches, mobile = tocco || innerWidth < 760;
  const qualita = { dpr: qs.has('dpr') ? +qs.get('dpr') : mobile ? 1.25 : 1.5, riflesso: 0.5, livello: 0 };
  const canvas = $('#gl');
  const sc = S.creaScena(canvas, { mobile, qualita }), { THREE } = sc;
  const misura = () => sc.misura(innerWidth, canvas.clientHeight || innerHeight);
  sc.alzaFacciata(stretto()); misura(); await sc.prepara([...new Set(TIRI.flatMap((t) => [...t.titolo.righe.join('')]))]); avanza('sala', 1);
  const sala = new Sala(RAPIER), aria = sospesi({ THREE, sc, sala, posto: (x, y, z) => posto(x, y, z), stretto, mobile, ridotto: reducedMotion });

  /* ---------- stato ---------- */
  const g = { fase: 'vuota', t: 0, tiro: -1, giri: 0, forma: null, scala: 1, lento: 0, impatto: false, auto: 0, mano: null, inGara: true, esito: null, sceltaPorta: false, z0: -7, fatto: {}, coperto: true, tastiera: false, mira: { x: 0, ang: 0, giro: 0 }, prove: [], visita: 0, scossa: 0 };
  let acc = 0, sporco = true, bancoAttivo = false, gettone = 0, ozio = 0;
  const pose = Array.from({ length: 10 }, () => ({ p0: new THREE.Vector3(), q0: new THREE.Quaternion(), p1: new THREE.Vector3(), q1: new THREE.Quaternion(), extra: 0 }));
  const pp = { p0: new THREE.Vector3(), q0: new THREE.Quaternion(), p1: new THREE.Vector3(), q1: new THREE.Quaternion() };
  const casaQ = new THREE.Quaternion();
  const fase = (f) => { g.fase = f; g.t = 0; html.classList.toggle('in-gioco', f === 'corsa' || f === 'esito' || f === 'spazzata'); html.classList.toggle('attende', f === 'attesa'); html.classList.toggle('vetrina', g.tiro <= 0 && !['corsa', 'esito', 'spazzata'].includes(f)); $$('.tira', $('main')).forEach((b) => { if (b.closest('.comandi')) b.disabled = f !== 'attesa'; }); sporco = true; };

  const copia = (b, o, k) => { const p = b.translation(), q = b.rotation(); o[`p${k}`].set(p.x, p.y, p.z); o[`q${k}`].set(q.x, q.y, q.z, q.w); };
  function fotografa(k) { sala.lettere.forEach((l, i) => copia(l.b, pose[i], k)); copia(sala.palla, pp, k); aria.fotografa(k); }
  function schiera(nuova = true) {
    const T = TIRI[g.tiro], forme = stretto() ? T.strette ?? ['righe'] : T.forme;
    if (nuova) { g.forma = forme[g.giri % forme.length]; g.giri++; }
    sala.componi(disponi(T.titolo, g.forma));
    sala.lettere.forEach((l, i) => { sc.mostraLettera(i, l.ch); pose[i].extra = 0; }); fotografa(0); fotografa(1); posaCamera();
  }
  function pallaACasa() { sala.pallaA(0, 0); sala.palla.sleep(); casaQ.setFromEuler(new THREE.Euler(0.12, 0.25, 0)); sala.palla.setRotation(casaQ, false); copia(sala.palla, pp, 0); copia(sala.palla, pp, 1); }

  /* ---------- camera: si calcola da sola la distanza perché parola e palla stiano nel quadro ---------- */
  const casa = { pos: new THREE.Vector3(), mira: new THREE.Vector3(), fov: 34 }, cam = { pos: new THREE.Vector3(0, 6, 14), mira: new THREE.Vector3(0, 1, -8), fov: 34 }, voglio = { pos: new THREE.Vector3(), mira: new THREE.Vector3(), fov: 34 };
  const pc = new THREE.PerspectiveCamera(), v = new THREE.Vector3(), dx = new THREE.Vector3(), dy = new THREE.Vector3();
  function posaCamera() {
    const T = TIRI[g.tiro], st = stretto(), a = innerWidth / innerHeight;
    const pitch = st ? T.beccheggioStretto ?? 0.6 : T.beccheggio + (g.forma === 'triangolo' ? 0.2 : 0), yaw = st ? T.imbardata * 0.4 : T.imbardata, fov = st ? 34 : T.fov ?? 15;
    const pts = sala.lettere.flatMap((l) => { const f = l.posto, w = 0.72; return [[f.x - w, 0, f.z], [f.x + w, 0, f.z], [f.x - w, 2.12, f.z], [f.x + w, 2.12, f.z]]; });
    const R = PALLA.r; pts.push(...(st ? [[-R, 0.1, 0.6], [R, 0.1, 0.6], [0, 2 * R, 0]] : [[-R, R * 0.7, 0.6], [R, R * 0.7, 0.6]]));
    const lim = !st && innerHeight < 480 && g.tiro === 0 ? { x: 0.6, su: 0.04, giu: -1 } : st ? T.quadroStretto ?? { x: 0.93, su: 0.66, giu: -0.63 } : T.quadro ?? { x: clamp(0.84 + (1.6 - a) * 0.3, 0.78, 0.94), su: 0.56, giu: -1 };
    pc.fov = fov; pc.aspect = a; pc.updateProjectionMatrix();
    const d = v.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).clone(), m = new THREE.Vector3(0, 1, -8); let D = 24;
    for (let i = 0; i < 24; i++) {
      pc.position.copy(m).addScaledVector(d, D); pc.lookAt(m); pc.updateMatrixWorld();
      let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const p of pts) { v.set(...p).project(pc); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); }
      const k = Math.max((x1 - x0) / (2 * lim.x), (y1 - y0) / (lim.su - lim.giu)); D *= mix(1, k, 0.7);
      const t = Math.tan(fov * Math.PI / 360) * D; dx.setFromMatrixColumn(pc.matrixWorld, 0); dy.setFromMatrixColumn(pc.matrixWorld, 1);
      m.addScaledVector(dx, (x0 + x1) / 2 * t * a * 0.8).addScaledVector(dy, ((y0 + y1) / 2 - (lim.su + lim.giu) / 2) * t * 0.8);
    }
    casa.pos.copy(m).addScaledVector(d, D); casa.mira.copy(m); casa.fov = fov; presa();
  }
  /** Dal punto dell'inquadratura (x, y da -1 a 1) al punto della sala che sta alla profondità z. */
  function posto(x, y, z) {
    presa(); v.set(x, y, 0.5).unproject(pc).sub(pc.position); const k = (z - pc.position.z) / v.z;
    return [pc.position.x + v.x * k, Math.max(0.9, pc.position.y + v.y * k), z];
  }
  // area di presa sopra la palla: solo lì il dito tira, altrove scorre la pagina
  function presa() {
    pc.fov = casa.fov; pc.aspect = innerWidth / innerHeight; pc.position.copy(casa.pos); pc.lookAt(casa.mira); pc.updateMatrixWorld(); pc.updateProjectionMatrix();
    v.set(0, PALLA.r, 0).project(pc); const x = (v.x + 1) / 2 * innerWidth, y = (1 - v.y) / 2 * innerHeight;
    $$('.presa').forEach((e) => { e.style.transform = `translate(${x}px,${y}px)`; });
    return [x, y];
  }
  let latoImpatto = 1;
  function regia(dt, subito) {
    const st = stretto(), b = pp.p1, f = g.fase; let tau = 0.42;
    if (reducedMotion || f === 'attesa' || f === 'entrata' || f === 'vuota' || f === 'presa' || (f === 'spazzata' && g.t > SPAZZATA.fondo)) {
      voglio.pos.copy(casa.pos); voglio.mira.copy(casa.mira); voglio.fov = casa.fov; tau = f === 'spazzata' ? 0.7 : 0.45;
      if (!tocco && !reducedMotion) { voglio.pos.x += punt.x * 0.9; voglio.pos.y += punt.y * 0.35; }
    } else if (f === 'corsa' && !g.impatto) {
      const z = Math.max(b.z, -9.5), k = morbido(-b.z / 5); // parte dalla posa ferma e si mette in scia
      v.set(b.x * 0.55 + latoImpatto * 0.6, st ? 5.6 : 2.5, z + (st ? 10.5 : 8)); voglio.pos.copy(casa.pos).lerp(v, k);
      v.set(b.x * 0.35, st ? 0.6 : 1.1, z - 7.5); voglio.mira.copy(casa.mira).lerp(v, k); voglio.fov = mix(casa.fov, st ? 50 : 40, k); tau = 0.2;
    } else { // impatto, caduta, spazzata: di lato e bassa, per vedere le lettere volare
      const u = Math.min(1, g.ti / 2.4);
      if (st) { voglio.pos.set(latoImpatto * (1.2 - u * 0.4), 3.1 + u * 4, 1.2 + u * 5); voglio.mira.set(latoImpatto * -0.1, 1.5 - u * 0.3, -12); voglio.fov = 53 + u * 9; tau = 0.5; }
      else { // rasoterra e addosso finché volano, poi un passo indietro per contarle
        const w = morbido((g.ti - 1.7) / 1.4), l = clamp(1.78 / (innerWidth / innerHeight), 1, 1.7);
        voglio.pos.set(latoImpatto * mix(1.3, 2.8, w), mix(0.95, 3.7, w), mix(-2.6, 1.6, w)); voglio.mira.set(latoImpatto * mix(-0.1, -0.3, w), mix(1.75 + morbido((g.ti - 0.5) / 0.8), 0.7, w), -12); voglio.fov = Math.min(66, mix(43, 40, w) * l ** 0.7); tau = g.ti < 1.7 ? 0.22 : 0.5;
      }
      if (f === 'spazzata') { voglio.pos.y += st ? 1.2 : 1; voglio.mira.y += 0.7; }
    }
    const k = subito ? 1 : f === 'presa' ? 0 : 1 - Math.exp(-dt / tau), pr = cam.pos.x + cam.pos.y + cam.pos.z + cam.mira.z;
    cam.pos.lerp(voglio.pos, k); cam.mira.lerp(voglio.mira, k); cam.fov += (voglio.fov - cam.fov) * k;
    g.scossa *= Math.exp(-dt * 6);
    const s = reducedMotion ? 0 : g.scossa; sc.camera.position.set(cam.pos.x + Math.sin(g.orologio * 61) * s * 0.12, cam.pos.y + Math.sin(g.orologio * 47 + 1) * s * 0.14, cam.pos.z);
    if (sc.camera.fov !== cam.fov) { sc.camera.fov = cam.fov; sc.camera.updateProjectionMatrix(); } sc.camera.lookAt(cam.mira);
    return Math.abs(cam.pos.x + cam.pos.y + cam.pos.z + cam.mira.z - pr) > 0.0008 || s > 0.002;
  }

  /* ---------- tiro ---------- */
  function lancia(t, dellaMano) {
    if (g.fase !== 'attesa' && g.fase !== 'presa') return;
    if (bancoAttivo) return;
    if (corrente(partita.tiri) > 9) g.inGara = false;
    html.classList.add('toccata'); sala.catena = g.tiro === 0 && !partita.tiri.length ? 0.65 : 0; sala.tira(t); aria.sgancia(); g.impatto = false; g.ti = 0; g.scala = 1; latoImpatto = (t.x || 0) + (t.ang || 0) * 10 > 0 ? -1 : 1; g.dellaMano = dellaMano; g.visita++;
    sc.mira.visible = false; fase('corsa'); suona('rotola', 0.35 + 0.3 * (t.vel - 11) / 11, 1.2, clamp(t.vel / 16, 0.8, 1.3));
  }
  const automatico = () => { // il primo tiro è sempre lo stesso, gli altri sono a mano libera
    const T = g.tiro === 0 && g.visita === 0 ? (stretto() ? { x: 0.35, ang: -0.02, vel: 19, giro: -0.2 } : { x: 0.2, ang: -0.01, vel: 20, giro: 0 }) : tiroDelBanco();
    lancia({ ...T, z: 0 }, false);
  };
  function chiudiTiro() {
    const primoDelFrame = sala.lettere.filter((l) => l.viva).length === 10; const n = sala.conta(), resto = sala.inPiedi;
    zittisci('rotola', 0.4); let testo = commento(n, sala.tiro.canale ? 0 : 1, resto, primoDelFrame, false);
    if (sala.tiro.canale && !n) testo = ['Zero', 'La palla è finita nel canale.'];
    if (g.inGara) {
      const k = corrente(partita.tiri); partita.tiri.push(n); partita.banco.delete(k); g.sceltaPorta = resto.length > 0 && corrente(partita.tiri) === k && restano(partita.tiri) === resto.length && resto.length < 11 && !(restano(partita.tiri) === 10 && resto.length < 10);
      if (resto.length === 10 && corrente(partita.tiri) === k) g.sceltaPorta = true;
      tabellone(); if (corrente(partita.tiri) > 9) { testo = [String(totale(partita.tiri)), 'Partita finita: questo è il tuo punteggio.']; finale(); } else if (corrente(partita.tiri) === k && n < 10) testo[1] += ' Hai un altro tiro.';
    } else { g.sceltaPorta = primoDelFrame && resto.length > 0; testo[1] += ' Tiro di prova, non conta.'; }
    annuncia(testo); fase('esito');
    if (n === 10 && primoDelFrame && !reducedMotion) { sc.spara(mobile ? 90 : 170, 0, 1.5, -10, 1.15, 13); }
    else if (!resto.length && !reducedMotion) sc.spara(70, 0, 1.2, -11, 0.9, 10);
  }
  /** Chi se ne va a metà tiro trova il punteggio già segnato. */
  function risolvi() {
    if (g.fase === 'corsa') { let n = 0; while (!sala.passo() && n++ < 1500); chiudiTiro(); }
    g.fase = 'vuota';
  }

  /* ---------- il banco: tira i frame saltati, con la stessa fisica, fuori scena ---------- */
  let salaBanco = null;
  async function banco(fino) {
    if (corrente(partita.tiri) >= fino) return;
    const mio = ++gettone; bancoAttivo = true; salaBanco ??= new Sala(RAPIER);
    const rnd = seme(Math.floor(Math.random() * 1e9)); let piedi = g.fase !== 'vuota' && restano(partita.tiri) < 10 ? sala.inPiedi.map((l) => { const p = l.b.translation(); return { ch: l.ch, x: p.x, z: p.z, ry: l.posto.ry }; }) : null;
    while (corrente(partita.tiri) < fino) {
      const k = corrente(partita.tiri), r = restano(partita.tiri), T = TIRI[clamp(TIRI.findLastIndex((q) => q.da <= k), 0, 5)];
      if (r === 10 || !piedi || piedi.length !== r) piedi = disponi(T.titolo, T.forme[0]).slice(0, r);
      salaBanco.componi(piedi); const t = tiroDelBanco(rnd); t.ang += (rnd() - 0.5) * 0.16; if (r < 10) { t.x = clamp(piedi.reduce((s, p) => s + p.x, 0) / piedi.length * 0.8 + (rnd() - 0.5) * 3, -5, 5); t.ang = (rnd() - 0.5) * 0.12; t.giro *= 0.3; }
      salaBanco.pallaA(t.x, 0); salaBanco.tira({ ...t, z: 0 });
      for (let fatto = false; !fatto;) { const t0 = performance.now(); while (!fatto && performance.now() - t0 < 7) fatto = salaBanco.passo(); if (!fatto) await new Promise((ok) => setTimeout(ok, manuale ? 0 : 9)); if (mio !== gettone) return; }
      partita.tiri.push(salaBanco.conta()); partita.banco.add(k); piedi = salaBanco.inPiedi.map((l) => { const p = l.b.translation(); return { ch: l.ch, x: p.x, z: p.z, ry: l.posto.ry }; }); tabellone();
    }
    bancoAttivo = false; if (corrente(partita.tiri) > 9) finale();
  }

  /* ---------- quale tiro è in scena ---------- */
  const sezioni = $$('.tiro'), visibile = (r) => r.top < innerHeight && r.bottom > 0;
  function scena() {
    let best = -1, area = 0, prog = 0;
    sezioni.forEach((s, i) => { const r = s.getBoundingClientRect(); if (!visibile(r)) return; const a = Math.min(r.bottom, innerHeight) - Math.max(r.top, 0); if (a > area) { area = a; best = i; prog = clamp(-r.top / Math.max(1, r.height - innerHeight), 0, 1); } });
    const coperto = best < 0; if (coperto !== g.coperto) { g.coperto = coperto; sporco = true; if (coperto) { gsap.killTweensOf(cartello); gsap.to(cartello, { yPercent: -110, duration: reducedMotion ? 0 : 0.25, ease: 'power3.in' }); } canvas.style.visibility = coperto ? 'hidden' : 'visible'; if (coperto) { zittisci('rotola'); zittisci('strike'); } }
    if (best >= 0 && best !== g.tiro) entra(best);
    return prog;
  }
  function entra(i) {
    risolvi(); banco(TIRI[i].da); g.tiro = i; g.giri = 0; g.visita = 0; g.auto = 0; g.scala = 1; g.lento = 0; sc.vesti(i);
    g.inGara = corrente(partita.tiri) <= 9; if (g.inGara && restano(partita.tiri) < 10 && !bancoAttivo) banco(corrente(partita.tiri) + 1);
    schiera(); pallaACasa(); aria.prepara(i); fase('entrata'); regia(0, true); gsap.set(cartello, { autoAlpha: 0, yPercent: -110 });
  }

  /* ---------- gesto: la palla segue la mano sul legno, la velocità del rilascio è la velocità del tiro ---------- */
  const punt = { x: 0, y: 0 }, raggio = new THREE.Raycaster(), terra = new THREE.Plane(new THREE.Vector3(0, 1, 0), -PALLA.r), ndc = new THREE.Vector2(), colpito = new THREE.Vector3();
  addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; punt.x = e.clientX / innerWidth * 2 - 1; punt.y = 1 - e.clientY / innerHeight * 2; if (!g.coperto && g.fase === 'attesa') sporco = true; }, { passive: true });
  const aTerra = (e) => { ndc.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); raggio.setFromCamera(ndc, sc.camera); return raggio.ray.intersectPlane(terra, colpito) ? { x: colpito.x, z: Math.max(colpito.z, -14), t: e.timeStamp } : null; };
  function prendi(e) {
    if (g.fase !== 'attesa' || bancoAttivo || (e.pointerType === 'mouse' && e.button !== 0) || e.target.closest('button, a')) return;
    if (e.pointerType !== 'mouse' && !e.target.closest('.presa')) return;
    const p = aTerra(e); if (!p) return; g.mano = { id: e.pointerId, da: p, punti: [p], el: e.currentTarget }; e.currentTarget.setPointerCapture?.(e.pointerId); e.currentTarget.classList.add('mano'); html.classList.add('toccata'); fase('presa'); ozio = 0;
  }
  function muovi(e) {
    const m = g.mano; if (!m || e.pointerId !== m.id) return;
    const lista = e.getCoalescedEvents?.() ?? []; for (const ev of lista.length ? lista : [e]) { const p = aTerra(ev); if (p) m.punti.push(p); }
    const u = m.punti.at(-1), x = clamp(u.x - m.da.x, -5.4, 5.4), z = u.z - m.da.z;
    rotolaA(x, clamp(z, PISTA.fallo, 1.6)); if (z < PISTA.fallo) molla(e);
  }
  function rotolaA(x, z) {
    const p = pp.p1, ax = v.set(z - p.z, 0, -(x - p.x)), d = Math.hypot(x - p.x, z - p.z); if (d < 1e-5) return;
    const q = new THREE.Quaternion().setFromAxisAngle(ax.clone().normalize(), d / PALLA.r); pp.q1.premultiply(q); pp.q0.copy(pp.q1); p.set(x, PALLA.r, z); pp.p0.copy(p);
    sala.palla.setTranslation({ x, y: PALLA.r, z }, false); sala.palla.setRotation(pp.q1, false); sporco = true;
  }
  function molla(e) {
    const m = g.mano; if (!m || (e && e.pointerId !== m.id)) return; g.mano = null; m.el.classList.remove('mano');
    const P = m.punti, u = P.at(-1), i = P.findIndex((q) => u.t - q.t < 110), a = P[Math.max(0, Math.min(i, P.length - 2))], dt = Math.max(0.012, (u.t - a.t) / 1000);
    const vx = (u.x - a.x) / dt, vz = (u.z - a.z) / dt, avanti = m.da.z - u.z;
    if (e?.type === 'pointercancel' || vz > -2.2 || avanti < 0.7) { g.torna = { x: pp.p1.x, z: pp.p1.z }; fase('ritorno'); if (P.length > 3 && e?.type !== 'pointercancel') annuncia(['Quasi', 'Trascina la palla in avanti e lasciala mentre la mano si muove.'], 1.7); return; }
    // effetto: quanto l'ultima parte del gesto devia dalla prima
    const mez = P[Math.floor(P.length / 2)], a1 = Math.atan2(mez.x - m.da.x, -(mez.z - m.da.z)), a2 = Math.atan2(u.x - mez.x, -(u.z - mez.z)), corda = Math.atan2(u.x - m.da.x, avanti);
    const giro = clamp((a2 - a1) * 2.3, -1.3, 1.3), ang = clamp(corda * 0.62, -0.4, 0.4), vel = clamp(11.5 + (Math.hypot(vx, vz) - 5) * 0.3, 12, 23);
    lancia({ x: pp.p1.x, z: pp.p1.z, ang, vel, giro: Math.abs(giro) < 0.09 ? 0 : giro }, true);
  }
  sezioni.forEach((s) => { const f = $('.tiro__fermo', s); f.addEventListener('pointerdown', prendi); f.addEventListener('pointermove', muovi); f.addEventListener('pointerup', molla); f.addEventListener('pointercancel', molla); f.addEventListener('dragstart', (e) => e.preventDefault());
    const b = $('.tira', s); b.addEventListener('click', () => { const m = g.mira; lancia(g.tastiera ? { x: m.x, z: 0, ang: m.ang, vel: 18, giro: 0 } : { ...tiroDelBanco(), z: 0, vel: 18 }, true); g.tastiera = false; });
    b.addEventListener('keydown', (e) => { if (g.fase !== 'attesa' || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return; e.preventDefault(); const k = e.key === 'ArrowLeft' ? -1 : 1; g.tastiera = true; g.mira.x = clamp(g.mira.x + k * 0.45, -4.5, 4.5); g.mira.ang = -g.mira.x * 0.045; rotolaA(g.mira.x, 0); mostraMira(); }); });
  const mm = new THREE.Object3D();
  function mostraMira() { for (let i = 0; i < 9; i++) { const d = 2 + i * 0.85; mm.position.set(g.mira.x + Math.tan(g.mira.ang) * d, 0.012, -d); mm.rotation.set(0, -g.mira.ang, 0); mm.scale.setScalar(1 - i * 0.05); mm.updateMatrix(); sc.mira.setMatrixAt(i, mm.matrix); } sc.mira.instanceMatrix.needsUpdate = true; sc.mira.visible = true; sporco = true; }

  /* ---------- tempo ---------- */
  const rimbalzo = (k) => { if (k >= 1) return 0; if (k < 0.62) { const u = k / 0.62; return 1 - u * u; } const u = (k - 0.62) / 0.38; return 0.055 * 4 * u * (1 - u); };
  g.orologio = 0; g.ti = 0;
  let trave = BECCO.alto, prog = 0;
  function tempo(dt) {
    g.orologio += dt; g.t += dt; const f = g.fase; let vivo = false;
    if (f === 'entrata') { // le lettere piovono in piedi, la palla entra rotolando
      vivo = true; const dur = 0.62; let ultimo = false;
      sala.lettere.forEach((l, i) => { const k = (g.t - 0.12 - i * 0.075) / dur, prima = pose[i].extra; pose[i].extra = reducedMotion ? 0 : k < 0 ? 12 : 12 * rimbalzo(k); if (prima > 0.8 && pose[i].extra < 0.7) { g.scossa = Math.max(g.scossa, 0.35); } if (i === 9) ultimo = reducedMotion || k >= 1; });
      const kb = clamp((g.t - 0.35) / 1.15, 0, 1), e = 1 - (1 - kb) ** 3, x = reducedMotion ? 0 : -9 * (1 - e); pp.p0.set(x, PALLA.r, 0); pp.p1.copy(pp.p0); pp.q1.setFromAxisAngle(v.set(0, 0, 1), -x / PALLA.r).multiply(casaQ); pp.q0.copy(pp.q1);
      if (ultimo && (kb >= 1 || reducedMotion)) { pallaACasa(); fase('attesa'); }
    } else if (f === 'rientro' || f === 'ritorno') {
      vivo = true; const k = clamp(g.t / (f === 'rientro' ? 0.9 : 0.35), 0, 1), e = 1 - (1 - k) ** 3;
      if (f === 'rientro') { const x = -9 * (1 - e); pp.p0.set(x, PALLA.r, 0); pp.p1.copy(pp.p0); pp.q1.setFromAxisAngle(v.set(0, 0, 1), -x / PALLA.r).multiply(casaQ); pp.q0.copy(pp.q1); } else rotolaA(g.torna.x * (1 - e), g.torna.z * (1 - e));
      if (k >= 1) { pallaACasa(); g.mira = { x: 0, ang: 0 }; fase('attesa'); }
    } else if (f === 'corsa' || f === 'esito' || f === 'spazzata') {
      vivo = true;
      if (f === 'corsa') { // rallentatore: poco prima del primo urto, poi il tempo riparte
        const vicino = sala.lettere.reduce((m, l) => (l.viva && !l.giu ? Math.min(m, Math.hypot(l.posto.x - pp.p1.x, l.posto.z - pp.p1.z)) : m), 99);
        if (!g.impatto && sala.tiro?.impatto) { g.impatto = true; g.ti = 0; g.lento = 1; g.scossa = 0.9 * sala.tiro.forza; zittisci('rotola', 0.15); suona('strike', 0.25 + 0.75 * sala.tiro.forza, 0.25, reducedMotion ? 1 : 0.72); if (!reducedMotion) { gsap.to(suoni.strike, { playbackRate: 1, duration: 1.2, delay: 0.5 }); const p = pp.p1; sc.spara(16, p.x, 0.7, p.z - 0.9, 0.55, 1); } }
        if (reducedMotion) g.scala = 1; else if (g.impatto) { g.ti += dt; g.scala = mix(0.2, 1, morbido((g.ti - 0.95) / 0.7)); } else g.scala = vicino < 1.95 ? Math.max(0.22, g.scala - dt * 7) : 1;
      } else { g.ti += dt; g.scala = Math.min(1, g.scala + dt * 2); }
      if (f === 'spazzata') spazza(); 
      acc += dt * g.scala; let n = 0;
      while (acc >= PASSO && n++ < 14) { fotografa(0); if (f === 'spazzata' && g.fase === f) { const q = fasi(Math.min(g.t - acc, SPAZZATA.durata), g.z0, g.sceltaPorta); sala.rastrelloA(q.braccioY, q.braccioZ); } const fine = sala.passo(); acc -= PASSO; if (fine && g.fase === 'corsa') { fotografa(1); chiudiTiro(); break; } fotografa(1); } if (n >= 14) acc = 0;
      if (g.fase === 'esito' && f === 'esito' && g.t > 0.75) { g.z0 = sala.frontale(!g.sceltaPorta); g.passata = {}; fase('spazzata'); }
    } else if (f === 'attesa') {
      if (!bancoAttivo) { if (!reducedMotion && prog > (g.visita ? 0.68 : g.tiro ? 0.24 : 0.05) && g.auto < g.visita + 1 && g.visita < 2) { g.auto = g.visita + 1; automatico(); }
        ozio += dt; if (ozio > 15 && g.tiro === 0 && g.visita === 0 && !partita.tiri.length && !reducedMotion && !document.hidden) { ozio = 0; automatico(); } }
    }
    if (aria.passo(dt, g.fase, punt)) vivo = true;
    if (sc.coriandoli(dt)) vivo = true;
    return vivo;
  }
  function spazza() {
    const t = Math.min(g.t, SPAZZATA.durata), P = g.passata, porta = P.nuove ? false : g.sceltaPorta, k = fasi(t, g.z0, g.sceltaPorta);
    if (porta && t >= SPAZZATA.presa && !P.presa) { P.presa = true; sala.solleva(); }
    if (t >= SPAZZATA.fondo && !P.vuota) { P.vuota = true; aria.via(); sala.lettere.forEach((l) => { if (!porta) l.giu = true; }); sala.svuota();
      if (!porta) { P.nuove = true; schiera(); sala.lettere.forEach((l) => { const f = l.posto; l.presa = { x: f.x, z: f.z, q: { x: 0, y: Math.sin(f.ry / 2), z: 0, w: Math.cos(f.ry / 2) } }; l.b.setEnabled(false); }); } }
    if (t >= SPAZZATA.posa && !P.posa) { P.posa = true; sala.posa(); fotografa(0); fotografa(1); }
    trave = k.trave; sc.braccio.position.set(0, k.braccioY, k.braccioZ);
    g.su = k.trave - BECCO.presa;
    if (g.t >= SPAZZATA.durata) { trave = BECCO.alto; sala.rastrelloA(9, -8.6, true); pp.p0.set(-9, PALLA.r, 0); pp.p1.copy(pp.p0); g.inGara = corrente(partita.tiri) <= 9; fase(reducedMotion ? 'attesa' : 'rientro'); if (reducedMotion) pallaACasa(); aria.prepara(g.tiro); }
  }
  const mt = new THREE.Vector3(), mq = new THREE.Quaternion(), uno = new THREE.Vector3(1, 1, 1);
  function applica() {
    const k = clamp(acc / PASSO, 0, 1), f = g.fase;
    sala.lettere.forEach((l, i) => { const o = sc.pool[i], p = pose[i]; o.visible = l.viva; if (!l.viva) return; if (l.presa) { mt.set(l.presa.x, g.su, l.presa.z); mq.copy(l.presa.q); } else { mt.lerpVectors(p.p0, p.p1, k); mt.y += p.extra; mq.slerpQuaternions(p.q0, p.q1, k); } o.matrix.compose(mt, mq, uno); });
    aria.applica(k);
    sc.palla.visible = !(f === 'spazzata' && g.passata?.vuota) && f !== 'vuota'; sc.palla.position.lerpVectors(pp.p0, pp.p1, k); sc.palla.quaternion.slerpQuaternions(pp.q0, pp.q1, k);
    sc.braccio.visible = f === 'spazzata'; sc.trave.visible = f === 'spazzata' && trave < BECCO.alto - 0.01; sc.trave.position.y = trave;
    if (sc.trave.visible) sala.lettere.forEach((l, i) => { const [a, b] = sc.aste[i], attiva = l.viva && (l.presa || !l.giu); a.visible = b.visible = !!attiva; if (!attiva) return; const p = l.presa ?? l.b.translation(), h = BECCO.presa - 2.2; a.position.set(p.x, 0, p.z); a.scale.y = h; b.position.set(p.x, -h, p.z); });
  }

  /* ---------- ciclo: si disegna solo se qualcosa si muove ---------- */
  let lentezza = 0, veloci = 0;
  function fotogramma(dt) {
    prog = scena(); if (g.coperto || g.tiro < 0) return false;
    const vivo = tempo(dt), gira = regia(dt); if (!vivo && !gira && !sporco) return false;
    sporco = false; applica(); sc.disegna(); return true;
  }
  let ultimo = performance.now(), prima = false;
  function ciclo() {
    const ora = performance.now(), dtv = (ora - ultimo) / 1000; ultimo = ora; if (document.hidden) return;
    const d = fotogramma(Math.min(dtv, 0.05));
    if (d && prima && !qs.has('dpr')) { // qualità adattiva: prima i pixel, poi il riflesso, poi le ombre
      if (dtv > 0.024) lentezza++; else if (dtv < 0.019) veloci++;
      if (lentezza + veloci > 70) { if (lentezza > 34 && qualita.livello < 4) { qualita.livello++; const L = qualita.livello; if (L === 1) qualita.dpr = Math.min(qualita.dpr, 1.1); if (L === 2) { qualita.riflesso = 0.3; } if (L === 3) { qualita.dpr = 0.85; sc.sole.shadow.mapSize.setScalar(1024); sc.sole.shadow.map?.dispose(); sc.sole.shadow.map = null; } if (L === 4) { qualita.dpr = 0.7; qualita.riflesso = 0.22; } misura(); sporco = true; } lentezza = veloci = 0; }
    } prima = d;
  }
  let largo = innerWidth, alto = innerHeight;
  addEventListener('resize', () => { if (innerWidth === largo && Math.abs(innerHeight - alto) < 130 && tocco) return; const giraTel = (largo / alto < 0.8) !== stretto(); largo = innerWidth; alto = innerHeight; sc.alzaFacciata(stretto()); misura(); if (g.tiro >= 0) { if (giraTel && (g.fase === 'attesa' || g.fase === 'entrata') && restano(partita.tiri) === 10) { g.giri = 0; schiera(); } posaCamera(); } sporco = true; });

  /* ---------- finale ---------- */
  const giudizio = (n) => n === 300 ? 'Partita perfetta: dodici strike di fila.' : n >= 200 ? 'Punteggio da giocatore esperto.' : n >= 150 ? 'Ottima partita.' : n >= 100 ? 'Bella partita: sopra i cento.' : n >= 60 ? 'Buon inizio. Dal vivo si migliora in fretta.' : 'Partita di riscaldamento. In pista ti diamo le sponde.';
  function finale() {
    const n = totale(partita.tiri), b = partita.banco.size; $('#fineFrase').textContent = giudizio(n);
    $('#fineBanco').textContent = b === 10 ? 'Hai saltato i tiri e li abbiamo fatti noi. Vuoi provare tu?' : b ? `${b === 1 ? 'Un turno su dieci l’abbiamo tirato' : `${NUMERI[b]} turni su dieci li abbiamo tirati`} noi, perché li hai saltati.` : 'Dieci turni su dieci tirati da te.';
    const o = { n: +$('#fineNum').textContent || 0 }; gsap.to(o, { n, duration: reducedMotion ? 0 : 1.1, ease: 'power2.out', onUpdate: () => { $('#fineNum').textContent = Math.round(o.n); }, onComplete: () => { $('#fineNum').textContent = n; } });
  }
  new IntersectionObserver((e) => { if (e[0].isIntersecting) { if (g.fase === 'corsa') risolvi(); banco(10); } }, { rootMargin: '0px 0px -25% 0px' }).observe($('#fine'));
  $('#rigioca').addEventListener('click', () => { gettone++; bancoAttivo = false; partita.tiri = []; partita.banco.clear(); tabellone(); $('#fineNum').textContent = '0'; g.tiro = -1; g.fase = 'vuota'; ozio = 0; if (lenis) lenis.scrollTo(0, { immediate: true, force: true }); else scrollTo(0, 0); sporco = true; });

  /* ---------- si entra dal foro della palla ---------- */
  await new Promise((r) => setTimeout(r, manuale || reducedMotion ? 0 : 420));
  scena(); if (g.tiro < 0) { sc.vesti(0); }
  regia(0, true); applica(); if (!g.coperto) sc.disegna();
  html.classList.add('is-ready'); ScrollTrigger.refresh();
  const velo = $('#carica'), r = cp.getBoundingClientRect(); velo.style.setProperty('--x', `${r.left + 61}px`); velo.style.setProperty('--y', `${r.top + 61}px`);
  if (reducedMotion || manuale) velo.remove(); else { gsap.to(velo, { '--r': `${Math.hypot(innerWidth, innerHeight) + 60}px`, duration: 0.95, ease: 'power3.inOut', onComplete: () => velo.remove() }); gsap.to([$('.carica__testo'), cp], { opacity: 0, duration: 0.15 }); }
  if (!manuale) { ultimo = performance.now(); gsap.ticker.add(ciclo); }
  window.__sp = { g, partita, sala, sc, aria, posaCamera, cam, tiri: TIRI, lancia: (t) => lancia({ z: 0, ...t }, true), automatico, banco, presa, tabellone, finale,
    avanza(sec, passo = 1 / 60) { for (let t = 0; t < sec; t += passo) { prog = scena(); if (g.coperto) continue; tempo(passo); regia(passo); } if (sec > 0.01) { applica(); if (!g.coperto) sc.disegna(); } return g.fase; } };
}

/* ---------- menu e pulsanti: un tondo rosso copre il quadro e si riapre sulla sezione scelta, senza attraversare i tiri in mezzo ---------- */
function salti() {
  const velo = document.createElement('div'); velo.className = 'velo'; velo.setAttribute('aria-hidden', 'true'); document.body.append(velo);
  $$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
    const meta = $(a.getAttribute('href')); if (!meta) return; e.preventDefault(); e.stopImmediatePropagation();
    const vai = () => { const y = meta.id === 'top' ? 0 : meta.getBoundingClientRect().top + scrollY - (parseFloat(getComputedStyle(meta).scrollMarginTop) || 0);
      if (lenis) lenis.scrollTo(y, { immediate: true, force: true }); else scrollTo({ top: y, behavior: 'instant' }); meta.tabIndex = -1; meta.focus({ preventScroll: true }); };
    if (reducedMotion) { vai(); return; }
    const r = a.getBoundingClientRect(), x = e.clientX || r.left + r.width / 2, y = e.clientY || r.top + r.height / 2, R = Math.hypot(innerWidth, innerHeight);
    gsap.killTweensOf(velo); gsap.timeline().set(velo, { visibility: 'visible', clipPath: `circle(0px at ${x}px ${y}px)` }).to(velo, { clipPath: `circle(${R}px at ${x}px ${y}px)`, duration: 0.42, ease: 'power2.in' }).add(vai).to(velo, { clipPath: `circle(0px at ${innerWidth / 2}px ${innerHeight + 80}px)`, duration: 0.55, ease: 'power2.inOut' }, '+=0.12').set(velo, { visibility: 'hidden' });
  }, true));
}

/* ---------- animazioni dei fogli ---------- */
function pagina() {
  if (reducedMotion) return;
  // schema dei tre colpi: le palle percorrono le traiettorie con lo scroll
  const vie = $$('.pianta__via'), palle = $$('.pianta__palle circle'), birilli = $$('.pianta__birilli circle');
  vie.forEach((p, i) => { const L = p.getTotalLength(), o = { k: 0 }; p.style.strokeDasharray = L; const metti = () => { p.style.strokeDashoffset = L * (1 - o.k); const q = p.getPointAtLength(L * o.k); palle[i].setAttribute('transform', `translate(${q.x} ${q.y})`); }; metti();
    gsap.to(o, { k: 1, ease: 'none', onUpdate: metti, scrollTrigger: { trigger: '.pianta', start: `top ${88 - i * 13}%`, end: `top ${34 - i * 13}%`, scrub: 0.4 } }); });
  gsap.to(birilli, { x: (i) => 26 + (i % 3) * 16, y: (i) => (i % 2 ? 1 : -1) * (8 + i * 3), opacity: 0.25, stagger: 0.02, ease: 'power2.out', scrollTrigger: { trigger: '.pianta', start: 'top 36%', end: 'top 12%', scrub: 0.4 } });
  $$('.foglio h2').forEach((h) => { if (h.closest('.fine, .oblo')) return; gsap.from(h, { rotate: -7, yPercent: 45, transformOrigin: '0% 100%', duration: 0.9, ease: 'back.out(1.6)', scrollTrigger: { trigger: h, start: 'top 90%' } }); });
  // l'oblò si apre sulla pista vera, poi passano le tre misure
  const st = innerWidth / innerHeight < 0.8, foto = $('.oblo__foto'), mis = $$('.misura');
  const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: '.oblo', start: 'top top', end: 'bottom bottom', scrub: 0.3 } });
  tl.fromTo(foto, { clipPath: st ? 'ellipse(42vw 24vh at 50% 60%)' : 'ellipse(26vw 27vh at 50% 62%)' }, { clipPath: 'ellipse(110vw 130vh at 50% 60%)', duration: 1.1, ease: 'power2.in' }).to('.oblo h2', { yPercent: -260, duration: 0.8, ease: 'power2.in' }, 0).fromTo('.oblo__foto img', { scale: 1.32 }, { scale: 1, duration: 1.5, ease: 'power1.out' }, 0);
  mis.forEach((m, i) => { const t = 1.05 + i * 1.05; tl.fromTo(m, { yPercent: 130, rotate: i % 2 ? 8 : -8, autoAlpha: 0 }, { yPercent: 0, rotate: 0, autoAlpha: 1, duration: 0.32, ease: 'power3.out' }, t); if (i < mis.length - 1) tl.to(m, { yPercent: -60, rotate: i % 2 ? -5 : 5, autoAlpha: 0, duration: 0.26, ease: 'power2.in' }, t + 0.8); });
  tl.to({}, { duration: 0.6 });
  $$('.scarpe__foto img, .festa__foto img, .serate__foto img').forEach((i) => gsap.fromTo(i, { scale: 1.16, yPercent: -4 }, { scale: 1.04, yPercent: 3, ease: 'none', scrollTrigger: { trigger: i.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } }));
  // compleanni: i birilli dell'elenco cadono in piedi uno alla volta
  gsap.from('.lista .birillo', { y: -70, rotate: (i) => (i % 2 ? 40 : -40), opacity: 0, stagger: 0.12, duration: 0.7, ease: 'bounce.out', scrollTrigger: { trigger: '.lista', start: 'top 78%' } });
  // il tavolo si sparecchia da solo se nessuno lo fa
  ScrollTrigger.create({ trigger: '#tavolo', start: 'top 6%', onEnter: () => tav.sparecchiaTutto() });
  // una palla attraversa la riga e urta le lettere della voce
  $$('.cosa__lista a').forEach((b) => {
    const t = $('b', b), nome = t.textContent; t.setAttribute('aria-label', nome); t.innerHTML = [...nome].map((c) => `<span aria-hidden="true">${c}</span>`).join('');
    const L = $$('span', t), palla = $('i', b); let via = null;
    const tira = () => { if (via?.isActive()) return; const W = b.clientWidth, br = b.getBoundingClientRect(); via = gsap.timeline();
      via.fromTo(palla, { x: -90, rotate: 0 }, { x: W + 20, rotate: (W + 110) / 38 * 57.3, duration: 1.15, ease: 'power1.in' });
      L.forEach((s, i) => { const q = Math.sqrt(clamp((s.getBoundingClientRect().left - br.left + 60) / (W + 110), 0, 1)) * 1.15; via.to(s, { rotate: 62 + (i * 37) % 34, y: 10, duration: 0.22, ease: 'power2.out' }, q).to(s, { rotate: 0, y: 0, duration: 0.7, ease: 'elastic.out(1, .5)' }, q + 0.75 + i * 0.03); }); };
    b.addEventListener('mouseenter', tira); ScrollTrigger.create({ trigger: b, start: 'top 62%', once: true, onEnter: tira });
  });
}
