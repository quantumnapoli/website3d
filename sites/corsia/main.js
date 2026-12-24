// Corsia: il trolley rotola attraverso cinque stanze di colore. Il confine fra due colori passa sopra l'oggetto e lo tinge a metà.
import { THREE, creaScena, scorri, gsap, ScrollTrigger, fermo, lim, liscia, mix, $, $$ } from './scena.js';

const TINTE = [['Zafferano', '#ffc21a'], ['Corallo', '#ff7a59'], ['Salvia', '#8fd3b6'], ['Nuvola', '#a9c4ff'], ['Gesso', '#f2ede4']];
const T = matchMedia('(max-width: 760px)').matches, pan = $$('.p'), N = pan.length, corsa = $('#corsa'), nastro = $('#nastro'); let S, finale = 4;
try { S = await creaScena({ tinta: TINTE[0][1], scuro: 0x28282c, ruvido: 1.15, fov: 22, luce: 2.4, ambiente: 0.9, ombra: 0.7, dettaglio: 0.7, doppia: true, avanza: (q) => { $('#attesa i').style.transform = `scaleX(${q})`; } }); }
catch (e) { document.documentElement.classList.add('senza'); $('#gl').insertAdjacentHTML('afterend', '<img id="fermo" src="media/fermo.webp" alt="">'); }

/* la corsa: ferma davanti a ogni stanza, poi scivola nella successiva */
const FERMO = 0.42; const dove = () => { const d = corsa.offsetHeight - innerHeight, q = lim(scrollY / d) * (N - 1 + FERMO), i = Math.min(N - 1, Math.floor(q)), f = lim((q - i - FERMO) / (1 - FERMO)); return i + (i < N - 1 ? liscia(f) : 0); };
const vai = (i) => (corsa.offsetHeight - innerHeight) * (i + (i ? FERMO * 0.5 : 0)) / (N - 1 + FERMO);

//        stanza:  1 apertura                                        2 misure                                           3 aperto                                           4 ruote                                             5 ordine
const POSE = T ? [
  { x: 0, y: -0.17, s: 1.02, rx: 0.1, ry: -0.55, ma: 1, ap: 0, k: 0 }, { x: -0.09, y: -0.2, s: 0.98, rx: 0.0, ry: 0, ma: 0, ap: 0, k: 1 }, { x: 0.2, y: -0.1, s: 0.66, rx: 0.1, ry: 3.3, ma: 0, ap: 1, k: 0 }, { x: 0, y: -0.12, s: 1.26, rx: 0.02, ry: 5.7, ma: 0, ap: 0, k: 0 }, { x: 0, y: -0.3, s: 0.92, rx: 0.1, ry: 5.75, ma: 0.75, ap: 0, k: 0 }] : [
  { x: 0, y: -0.12, s: 1.2, rx: 0.1, ry: -0.6, ma: 1, ap: 0, k: 0 }, { x: 0, y: 0, s: 1.42, rx: 0.0, ry: 0, ma: 0, ap: 0, k: 1 }, { x: 0.5, y: 0.02, s: 1.4, rx: 0.1, ry: 3.36, ma: 0, ap: 1, k: 0 }, { x: 0.56, y: 0.86, s: 3.0, rx: 0.07, ry: 5.68, ma: 0, ap: 0, k: 0 }, { x: 0, y: -0.08, s: 1.28, rx: 0.1, ry: 5.7, ma: 0.7, ap: 0, k: 0 }];

const lenis = scorri();
/* ancore: le stanze stanno su un nastro orizzontale */
document.addEventListener('click', (e) => { const a = e.target.closest('a[href^="#"]'); if (!a) return; const i = pan.findIndex((p) => '#' + p.id === a.getAttribute('href')); if (i < 0) return; e.preventDefault(); e.stopImmediatePropagation(); lenis ? lenis.scrollTo(vai(i), { duration: 1.6 }) : scrollTo(0, vai(i)); pan[i].tabIndex = -1; pan[i].focus({ preventScroll: true }); }, true);
ScrollTrigger.create({ trigger: corsa, start: 'top top', end: 'bottom bottom' });
const voci = pan.map((p) => $(`.piede nav a[href="#${p.id}"]`)); let attiva = -1; $('#telaio').addEventListener('scroll', (e) => { e.currentTarget.scrollLeft = 0; });
const strada = (p) => { nastro.style.transform = `translate3d(${-p * innerWidth}px,0,0)`; pan.forEach((q, j) => { q.style.opacity = lim(1.25 - Math.abs(p - j) * 5); }); const i = Math.round(p); if (i !== attiva) { voci[attiva]?.removeAttribute('aria-current'); voci[i]?.setAttribute('aria-current', 'true'); attiva = i; pan.forEach((q, j) => { q.inert = j !== i; }); } };

if (S) {
  const { cam, perno, corpo, pezzi } = S; cam.position.set(0, 0.55, 5.4); cam.lookAt(0, 0, 0); corpo.position.y = -0.5;
  /* cerniera: il guscio davanti ruota attorno al bordo */
  const cer = new THREE.Group(); cer.position.set(0.312, 0, 0); corpo.add(cer); cer.attach(pezzi.fronte); cer.attach(pezzi.fodera_f);
  const ruote = Object.keys(pezzi).filter((k) => k.startsWith('ruota')).map((k) => { const m = pezzi[k]; if (k.endsWith('f')) cer.attach(m); return m; });
  /* giro libero con inerzia */
  const g = $('#giro'); let giro = 0, vel = fermo ? 0 : 5.5, presa = null, ultimo = 0; g.addEventListener('pointerdown', (e) => { presa = e.clientX; ultimo = performance.now(); vel = 0; g.setPointerCapture(e.pointerId); }); g.addEventListener('pointermove', (e) => { if (presa === null) return; const d = (e.clientX - presa) * 0.0085, t = performance.now(); presa = e.clientX; giro += d; vel = mix(vel, d / Math.max(0.008, (t - ultimo) / 1000), 0.5); ultimo = t; }); for (const k of ['pointerup', 'pointercancel']) g.addEventListener(k, () => { if (performance.now() - ultimo > 90) vel = 0; presa = null; });
  g.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); vel = fermo ? 0 : d * 3.2; if (fermo) giro += d * 0.5; } });
  /* colori dell'ultima stanza: il taglio attraversa lo schermo da destra */
  const tt = $('#tinte'); let cambio = null; const scegli = (i) => { if (i === finale) return; $$('button', tt).forEach((b, j) => { b.setAttribute('aria-checked', i === j); b.tabIndex = i === j ? 0 : -1; }); $('#nomecolore').textContent = TINTE[i][0]; $('#esito').textContent = ''; const da = TINTE[finale][1]; finale = i; cambio?.t.kill(); cambio = { a: da, b: TINTE[i][1], x: 1 }; cambio.t = gsap.to(cambio, { x: 0, duration: fermo ? 0 : 1, ease: 'power3.inOut', onComplete: () => { cambio = null; } }); if (!fermo) vel = -6.5; };
  TINTE.forEach(([n, h], i) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', i === finale); b.tabIndex = i === finale ? 0 : -1; b.setAttribute('aria-label', n); b.style.setProperty('--c', h); b.addEventListener('click', () => scegli(i)); b.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); const j = (i + d + N) % N; tt.children[j].focus(); scegli(j); } }); tt.append(b); });

  let sp = dove(), spP = sp; const c = { ...POSE[0] }, q = $$('#quote li'), v = new THREE.Vector3(), ing = { v: fermo ? 1 : 0 }, colore = (i) => TINTE[i === 4 ? finale : i][1];
  const quadro = (dt) => {
    S.ritmo(); sp += (dove() - sp) * (fermo ? 1 : 1 - Math.exp(-dt * 11)); strada(sp); const i = Math.min(N - 2, Math.floor(sp)), t = sp - i, W = S.W, corre = Math.sin(Math.PI * lim(t)) ;
    for (const k in c) c[k] = mix(POSE[i][k], POSE[i + 1][k], t);
    if (presa === null && !fermo && Math.abs(sp - 3) < 0.02) { giro += dt * 0.9; vel = 0; } else if (presa === null) { giro += vel * dt; vel *= Math.exp(-dt * 1.5); if (Math.abs(vel) < 0.25) { const r = Math.round(giro / (Math.PI * 2)) * Math.PI * 2; giro += (r - giro) * Math.min(1, dt * (sp % 1 > 0.02 || Math.round(sp) ? 4 : 0.9)); } }
    /* fra due stanze il trolley si mette di profilo, si piega in avanti e corre */
    const e = ing.v; perno.position.set(c.x + (1 - e) * -2.6, c.y, 0); perno.scale.setScalar(c.s); perno.rotation.set(c.rx * (1 - corre * 0.4), c.ry + giro, -0.1 * corre * (c.s < 2 ? 1 : 0) - (1 - e) * 0.16);
    const m = c.ma * e; pezzi.impugnatura.position.y = pezzi.impugnatura.userData.p0.y + 0.4 * m; pezzi.asta.position.y = pezzi.asta.userData.p0.y + 0.2 * m; cer.rotation.y = -2.75 * c.ap; pezzi.interno.visible = c.ap < 0.02;
    const d = (sp - spP) * 14 + (1 - e) * 0.4; spP = sp; for (const r of ruote) { r.rotation.x -= d; }
    S.terra.g.position.set(perno.position.x, c.y - 0.505 * c.s, 0); S.terra.g.scale.setScalar(c.s); S.forzaOmbra = 0.75 * lim(3 - c.s);
    if (cambio && sp > N - 1.02) S.taglio(cambio.a, cambio.b, cambio.x * W); else S.taglio(colore(i), colore(i + 1), (1 - t) * W);
    S.disegna();
    /* quote: linee vere sui bordi del guscio */
    const o = lim((c.k - 0.94) / 0.06); $('#quote').style.opacity = o; if (o) { corpo.updateWorldMatrix(true, false); const P = (x, y, z) => S.schermo(corpo.localToWorld(v.set(x, y, z))), a = P(0.35, 0, 0), b = P(0.35, 0.98, 0), k = P(-0.323, 1.03, 0), j = P(0.323, 1.03, 0); q[0].style.cssText = `transform:translate(${a[0] + 16}px,${b[1]}px);height:${a[1] - b[1]}px`; q[1].style.cssText = `transform:translate(${k[0]}px,${k[1] - 34}px);width:${j[0] - k[0]}px;padding-top:0;margin-top:0`; }
    g.style.pointerEvents = Math.abs(sp - Math.round(sp)) < 0.05 ? 'auto' : 'none'; g.setAttribute('aria-valuenow', Math.round((((giro % 6.2832) + 6.2832) % 6.2832) * 57.3));
  };
  let pr = 0; gsap.ticker.add((t) => { const dt = Math.min(0.05, t - pr || 0.016); pr = t; if (!document.hidden) quadro(dt); }); quadro(0.016); gsap.to(ing, { v: 1, duration: fermo ? 0 : 1.9, ease: 'power3.out', delay: 0.1 }); window.__S = S;
} else { const f = () => strada(dove()); addEventListener('scroll', f); f(); }
document.documentElement.classList.remove('attesa');
$('#ordine').addEventListener('click', () => { $('#esito').textContent = 'È una prova: nessun ordine inviato.'; });
ScrollTrigger.refresh();
