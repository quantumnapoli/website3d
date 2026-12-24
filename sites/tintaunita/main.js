// Tintaunita: trascini e tutto cambia tinta insieme, scarpa e pagina. Un colore alla volta, sempre pieno.
import { THREE, creaScena, percorso, scorri, entrate, gsap, ScrollTrigger, fermo, lim, liscia, mix, $, $$ } from './scena.js';

const T = matchMedia('(max-width: 760px)').matches;
const BAGNO = [['Rosa', '#ff9ec4'], ['Pomodoro', '#ff6a4d'], ['Albicocca', '#ffa552'], ['Limone', '#ffdc3d'], ['Pistacchio', '#b4dc6b'], ['Menta', '#7edcb4'], ['Acqua', '#74cfe8'], ['Pervinca', '#94aaff'], ['Lilla', '#c9a5f7'], ['Panna', '#f3ead9']];
let S; try { S = await creaScena({ tinta: BAGNO[0][1], fov: 22, luce: 2.2, ambiente: 0.82, ombra: 0.6, dettaglio: 0.6, doppia: true, avanza: (q) => { $('#attesa i').style.transform = `scaleX(${q})`; } }); }
catch (e) { document.documentElement.classList.add('senza'); $('#gl').insertAdjacentHTML('afterend', '<img id="fermo" src="media/fermo.webp" alt="">'); }

/* bagno di colore: si passa da una tinta all'altra restando saturi (OKLab) */
const lab = (h) => { const c = new THREE.Color(h), l = Math.cbrt(0.4122214708 * c.r + 0.5363325363 * c.g + 0.0514459929 * c.b), m = Math.cbrt(0.2119034982 * c.r + 0.6806995451 * c.g + 0.1073969566 * c.b), s = Math.cbrt(0.0883024619 * c.r + 0.2817188376 * c.g + 0.6299787005 * c.b); return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s]; };
const rgb = ([L, a, b]) => { const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3; return '#' + new THREE.Color(lim(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s), lim(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s), lim(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s)).getHexString(); };
const LAB = BAGNO.map((b) => lab(b[1])), tintaA = (p) => { const x = lim(p) * (BAGNO.length - 1), i = Math.min(BAGNO.length - 2, Math.floor(x)), t = x - i, A = LAB[i], B = LAB[i + 1], c = A.map((v, k) => mix(v, B[k], t)), cr = Math.hypot(c[1], c[2]), vo = mix(Math.hypot(A[1], A[2]), Math.hypot(B[1], B[2]), t), f = cr > 0.02 ? Math.min(1.35, vo / cr) : 1; return rgb([c[0], c[1] * f, c[2] * f]); };
const sl = $('#tinta'), nt = $('#nometinta'); let meta = 0, ora = 0, spinta = 0; const passo = 1 / (BAGNO.length - 1);
const metti = (p) => { p = lim(p); spinta += (p - meta) * 7; meta = p; const n = Math.round(p / passo); if (nt.textContent !== BAGNO[n][0]) nt.textContent = BAGNO[n][0]; sl.setAttribute('aria-valuenow', Math.round(p * 100)); sl.setAttribute('aria-valuetext', BAGNO[n][0]); };
const daX = (x) => { const b = parseFloat(getComputedStyle(sl, '::before').left) || 42; return (x - b) / (innerWidth - 2 * b); }; let preso = false;
sl.addEventListener('pointerdown', (e) => { preso = true; sl.classList.add('preso'); sl.setPointerCapture(e.pointerId); metti(daX(e.clientX)); }); sl.addEventListener('pointermove', (e) => preso && metti(daX(e.clientX))); for (const k of ['pointerup', 'pointercancel']) sl.addEventListener(k, () => { if (!preso) return; preso = false; sl.classList.remove('preso'); metti(Math.round(meta / passo) * passo); });
sl.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (d) { e.preventDefault(); metti((Math.round(meta / passo) + d) * passo); } });

const VIA = { laces: 0.42, eyelets: 0.1, tongue: 0.28, stitching: 0.1, middle: 0.1, foxing: 0.1, insole: -0.12, outsole: -0.27 };
//        apertura                                              tela                                                pezzi                                               paio
const POSE = T ? [
  { x: 0, y: 0, s: 1.02, rx: 0.16, ry: 0.7, rz: 0.0, ap: 0, du: 0 }, { x: 0.05, y: -0.05, s: 2.3, rx: 0.35, ry: 1.25, rz: 0, ap: 0, du: 0 }, { x: -0.13, y: -0.06, s: 0.6, rx: 0.2, ry: 0.95, rz: 0, ap: 1.45, du: 0 }, { x: 0, y: -0.2, s: 0.74, rx: 0.62, ry: 0.5, rz: 0, ap: 0, du: 1 }] : [
  { x: 0, y: 0, s: 2.5, rx: 0.14, ry: 0.98, rz: 0, ap: 0, du: 0 }, { x: 0.1, y: -0.52, s: 4.4, rx: 0.3, ry: 1.2, rz: 0, ap: 0, du: 0 }, { x: 0, y: -0.1, s: 1.12, rx: 0.16, ry: 1.0, rz: 0, ap: 1, du: 0 }, { x: 0, y: -0.36, s: 1.02, rx: 0.5, ry: 0.55, rz: 0, ap: 0, du: 1 }];
scorri();
if (S) {
  const { cam, perno, corpo, pezzi } = S; cam.position.set(0, 0.7, 5.4); cam.lookAt(0, 0, 0); corpo.position.y = -0.2;
  const altra = new THREE.Group(); altra.scale.x = -1; for (const k in pezzi) { const m = pezzi[k].clone(); altra.add(m); } altra.position.y = -0.2; perno.add(altra);
  const via = percorso($$('main > section'), POSE), nomi = $$('#nomi li'), ing = { v: fermo ? 1 : 0 }, P = new THREE.Vector3(), pt = { x: 0, s: 0 }; let c, tw = 0;
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') pt.x = e.clientX / innerWidth * 2 - 1; }, { passive: true });
  const quadro = (t, dt) => {
    S.ritmo(); const o = via(scrollY); c ??= { ...o }; const k = fermo ? 1 : 1 - Math.exp(-dt * 9); for (const q in POSE[0]) c[q] += (o[q] - c[q]) * k;
    if (Math.abs(meta - ora) > 0.0004) { ora += (meta - ora) * (fermo ? 1 : 1 - Math.exp(-dt * 10)); S.tinta(tintaA(ora)); sl.style.setProperty('--p', ora); }
    tw += spinta * dt * 6; spinta *= Math.exp(-dt * 6); tw *= Math.exp(-dt * 1.8); pt.s += (pt.x - pt.s) * Math.min(1, dt * 4);
    const e = ing.v; perno.position.set(c.x, c.y + (1 - e) * 1.4, 0); perno.scale.setScalar(c.s); perno.rotation.set(c.rx, c.ry + pt.s * 0.14 + tw + (o.da === 1 ? o.dentro * 0.16 : o.da === 2 ? o.dentro * 0.7 : 0) + (1 - e) * 2.4, c.rz);
    for (const n in pezzi) pezzi[n].position.y = pezzi[n].userData.p0.y + VIA[n] * c.ap;
    S.mat.normalScale.setScalar(T ? 1 : mix(0.38, 1, lim((c.s - 2.6) / 1.6)));
    altra.visible = c.du > 0.02; const a = liscia(c.du); corpo.position.x = 0.24 * a; altra.position.x = -0.24 * a - (1 - a) * 1.6; altra.position.z = 0.1 * a; altra.rotation.y = 0.1 * a; corpo.rotation.y = -0.04 * a;
    S.terra.g.position.set(c.x, c.y - 0.205 * c.s * Math.cos(c.rx), 0); S.terra.g.rotation.x = c.rx * (c.s > 3 ? 0 : 1); S.terra.g.scale.setScalar(c.s); S.forzaOmbra = 0.7 * e * lim(1 - c.ap * 1.4) * (c.s > 3 ? 0 : 1);
    S.disegna(); const v = lim((c.ap / POSE[2].ap - 0.9) / 0.1); nomi[0].parentNode.style.opacity = v; if (v) nomi.forEach((l, i) => { const g = pezzi[l.dataset.p], m = g.isMesh ? g : g.children[0]; m.geometry.boundingBox || m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox; let sx = 1e9, dx = -1e9, y = 0; for (const X of [b.min.x, b.max.x]) for (const Z of [b.min.z, b.max.z]) { const q = S.schermo(m.localToWorld(P.set(X, (b.min.y + b.max.y) / 2, Z))); sx = Math.min(sx, q[0]); dx = Math.max(dx, q[0]); y += q[1] / 4; } l.style.transform = T ? `translate(${S.W - 20}px,${y}px) translate(-100%,-50%)` : i % 2 ? `translate(${sx - 8}px,${y}px) translate(-100%,-50%)` : `translate(${dx + 8}px,${y}px) translateY(-50%)`; });
  };
  let pr = 0; gsap.ticker.add((t) => { const dt = Math.min(0.05, t - pr || 0.016); pr = t; if (!document.hidden) quadro(t, dt); }); quadro(0, 0.016); gsap.to(ing, { v: 1, duration: fermo ? 0 : 1.7, ease: 'expo.out', delay: 0.1 }); window.__S = S;
} else { gsap.ticker.add(() => { ora = meta; sl.style.setProperty('--p', ora); $('#fondo').style.background = tintaA(ora); }); }
document.documentElement.classList.remove('attesa'); entrate();
/* finché nessuno tocca la tinta, ogni sezione porta la sua */
let toccata = false; for (const k of ['pointerdown', 'keydown']) sl.addEventListener(k, (e) => { if (e.key !== 'Tab') toccata = true; }); metti(fermo ? 0 : 0.45); spinta = 0; if (!fermo) gsap.delayedCall(0.5, () => toccata || metti(0));
$$('main > section').forEach((s, i) => ScrollTrigger.create({ trigger: s, start: 'top 45%', end: 'bottom 45%', onToggle: (q) => { if (q.isActive && !toccata && scrollY > 5) metti([0, 3, 6, 8][i] * passo); } }));
const num = $('#num'); let scelto = 41; [37, 38, 39, 40, 41, 42, 43].forEach((n) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = n; b.setAttribute('role', 'radio'); const st = () => { b.setAttribute('aria-checked', n === scelto); b.tabIndex = n === scelto ? 0 : -1; }; st(); b.agg = st; const via = (k) => { scelto = k; [...num.children].forEach((x) => x.agg()); }; b.addEventListener('click', () => via(n)); b.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); via(Math.min(43, Math.max(37, n + d))); num.children[scelto - 37].focus(); } }); num.append(b); });
$('#modulo').addEventListener('submit', (e) => { e.preventDefault(); $('#esito').textContent = `${nt.textContent}, numero ${scelto}. È una prova: nessun ordine inviato.`; });
ScrollTrigger.refresh();
