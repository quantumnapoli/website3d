import { sole, potenza, giornata, albaTramonto, PANNELLI, KWP, STAGIONI } from './sole.js';
import { creaScena } from './scena.js';
import { creaMosaico } from './mosaico.js';

const gsap = window.gsap, $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const root = document.documentElement, q = new URLSearchParams(location.search);
const ridotto = matchMedia('(prefers-reduced-motion: reduce)').matches || q.has('fermo');
const stretto = () => innerWidth <= 900 && innerHeight > innerWidth * .9;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t, mappa = (x, a, b) => clamp((x - a) / (b - a)), liscio = (t) => t * t * (3 - 2 * t);
const numero = (n, d = 1) => n.toLocaleString('it-IT', { minimumFractionDigits: d, maximumFractionDigits: d });
const DECL = 12;                       // giorno del racconto: fine aprile

/* ---------- menu ---------- */
const apri = $('.apri'), voci = $$('.meridiana a');
const chiudi = () => { document.body.classList.remove('aperto'); apri.setAttribute('aria-expanded', 'false'); };
apri.addEventListener('click', () => { const s = document.body.classList.toggle('aperto'); apri.setAttribute('aria-expanded', String(s)); apri.textContent = s ? 'Chiudi' : 'Menu'; if (s) voci[0].focus({ preventScroll: true }); });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && document.body.classList.contains('aperto')) { chiudi(); apri.textContent = 'Menu'; apri.focus(); } });

/* ---------- gesto: posizione del sole ---------- */
const gesto = { ora: 12, decl: STAGIONI.giugno, falde: { sud: true, est: true, ovest: true }, tocco: false };
const btn = $('.sole');
let disegnaCurva = () => {};
{
  const sv = $('#curva'), kw = $('#kw'), ora = $('#ora'), tot = $('#totale'), X = (o) => clamp((o - 5) / 14) * 600, MAX = 12.4;
  $$('.curva figcaption span').forEach((s) => { s.style.left = X(+s.textContent) / 6 + '%'; });
  let punti = [];
  function tutto() {
    const g = giornata(gesto.decl, gesto.falde, .2); punti = g.punti; const Y = (w) => 118 - w / MAX * 116;
    const area = (f) => 'M' + punti.map(([o, w]) => `${X(o).toFixed(1)} ${Y(f(w)).toFixed(1)}`).join('L') + 'L600 118L0 118Z';
    sv.innerHTML = `<path d="${area((w) => w.tot)}" fill="#ffd23c"/><path d="${area((w) => w.est + w.ovest)}" fill="#ffb887"/><path d="M0 119H600" stroke="#14172b" stroke-width="1.5" vector-effect="non-scaling-stroke"/><g class="asta"><path stroke="#14172b" stroke-width="2.5" vector-effect="non-scaling-stroke"/></g>`;
    const n = PANNELLI.filter((p) => gesto.falde[p.falda]).length;
    tot.textContent = n ? `${n} moduli, ${numero(n * KWP)} kWp: circa ${numero(g.tot, 0)} kWh in tutta la giornata.` : 'Nessun pannello sul tetto: scegli almeno una falda.';
    adesso();
  }
  function adesso() {
    const w = potenza(gesto.ora, gesto.decl, gesto.falde); kw.textContent = numero(w.tot);
    const m = Math.round(gesto.ora * 60), t = `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; ora.textContent = t;
    $('.asta path', sv)?.setAttribute('d', `M${X(gesto.ora)} ${116 - w.tot / MAX * 116}V119`);
    btn.setAttribute('aria-valuenow', gesto.ora.toFixed(2)); btn.setAttribute('aria-valuetext', `ore ${t}, ${numero(w.tot)} chilowatt`);
  }
  disegnaCurva = adesso; tutto();
  $('#stagioni').addEventListener('change', (e) => { gesto.decl = STAGIONI[e.target.value]; gesto.tocco = true; const [a, b] = albaTramonto(gesto.decl); gesto.ora = clamp(gesto.ora, a + .1, b - .1); tutto(); aggiorna(); });
  $('#falde').addEventListener('change', (e) => { gesto.falde[e.target.value] = e.target.checked; gesto.tocco = true; tutto(); aggiorna(); });
}
let aggiorna = () => {};
const DOVE = { cx: 0, cy: 0, r: 0 };
function posSole(ora, decl) { const s = sole(ora, decl), e = clamp(s.alt, 0, 90), k = DOVE.r * (1 - .25 * e / 90), n = Math.hypot(s.v[0], s.v[1]) || 1; return [DOVE.cx + s.v[0] / n * k * DOVE.fx, DOVE.cy + s.v[1] / n * k, s]; }
// l'arco sta sempre sotto al menu, in ogni stagione
function corsa(cx, cy) { const m = stretto(), r = (cy - (m ? 128 : 132)) / .94; Object.assign(DOVE, { cx, cy, r, fx: m ? Math.max(.6, innerWidth * .43 / r) : 1.85 }); }
// altezza dei fogli bianchi dietro ai testi fermi
function fogli() { for (const s of ['.azienda__testo', '.auto__testo']) { const e = $(s), a = e.firstElementChild.getBoundingClientRect().top, b = e.lastElementChild.getBoundingClientRect().bottom, m = innerWidth <= 900; e.style.setProperty('--alt', (m ? e.getBoundingClientRect().bottom - a + 22 - (s[2] === 'u' ? 10 : 0) : b - a + 68) + 'px'); } }
function disegnaCorsa() {
  const [a, b] = albaTramonto(gesto.decl); let d = ''; const ore = $('.corsa__ore'); let g = '';
  for (let i = 0; i <= 60; i++) { const [x, y] = posSole(lerp(a, b, i / 60), gesto.decl); d += `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`; }
  for (let o = Math.ceil(a); o <= b; o++) { const [x, y] = posSole(o, gesto.decl), l = Math.hypot(x - DOVE.cx, y - DOVE.cy) || 1, u = (x - DOVE.cx) / l, v = (y - DOVE.cy) / l; g += `<line x1="${x - u * 6}" y1="${y - v * 6}" x2="${x + u * 6}" y2="${y + v * 6}"/>` + (o % 2 ? '' : `<text x="${x + u * 22}" y="${y + v * 20}">${o}</text>`); }
  $('.corsa__via').setAttribute('d', d); ore.innerHTML = g; const [x, y] = posSole(gesto.ora, gesto.decl); btn.style.transform = `translate(${x}px,${y}px)`;
}
function oraDa(x, y) { const [a, b] = albaTramonto(gesto.decl); let m = 1e9, r = 12; for (let o = a + .05; o < b; o += .05) { const [px, py] = posSole(o, gesto.decl), d = (px - x) ** 2 + (py - y) ** 2; if (d < m) { m = d; r = o; } } return r; }
{
  let giu = false; const muovi = (e) => { const r = $('.prova__fisso').getBoundingClientRect(); gesto.ora = oraDa(e.clientX - r.left, e.clientY - r.top); gesto.tocco = true; disegnaCurva(); aggiorna(); };
  btn.addEventListener('pointerdown', (e) => { giu = true; btn.setPointerCapture(e.pointerId); e.preventDefault(); btn.focus({ preventScroll: true }); });
  btn.addEventListener('pointermove', (e) => { if (giu) muovi(e); }); for (const t of ['pointerup', 'pointercancel']) btn.addEventListener(t, () => { giu = false; });
  btn.addEventListener('keydown', (e) => { const d = { ArrowLeft: -.25, ArrowDown: -.25, ArrowRight: .25, ArrowUp: .25, PageDown: -1, PageUp: 1 }[e.key]; const [a, b] = albaTramonto(gesto.decl); if (d) gesto.ora = clamp(gesto.ora + d, a + .1, b - .1); else if (e.key === 'Home') gesto.ora = a + .1; else if (e.key === 'End') gesto.ora = b - .1; else return; e.preventDefault(); gesto.tocco = true; disegnaCurva(); aggiorna(); });
}

/* ---------- colonnina, modulo, manutenzione ---------- */
const MODI = { sole: 'Carica solo quello che avanza dalla casa. Se passa una nuvola rallenta.', misto: 'Prende tutto il sole disponibile e la rete aggiunge il resto.', rete: 'Usa tutta la potenza che la linea permette, anche di notte.' };
$('.auto').dataset.modo = 'sole';
$('#modi').addEventListener('change', (e) => { $('.auto').dataset.modo = e.target.value; $('#modo-testo').textContent = MODI[e.target.value]; });
{
  const r = $('#kwh'), f = () => { const k = +r.value, kwp = k / 1200, n = Math.ceil(kwp / KWP); $('#kwh-testo').textContent = k.toLocaleString('it-IT', { useGrouping: 'always' }) + ' kWh'; $('#taglia').textContent = `Per produrne altrettanta in un anno servono circa ${n} moduli (${numero(n * KWP)} kWp), contando 1.200 kWh l’anno per ogni kWp. È un esempio: la misura vera esce dal sopralluogo.`; };
  r.addEventListener('input', f); f();
  $('.richiesta').addEventListener('submit', (e) => { e.preventDefault(); const no = ['nome', 'contatto'].map((n) => $('#' + n)).filter((i) => { const v = !i.value.trim(); i.setAttribute('aria-invalid', String(v)); return v; }); const es = $('.esito'); if (no.length) { es.textContent = 'Mancano ' + (no.length > 1 ? 'nome e contatto.' : no[0].id === 'nome' ? 'il nome.' : 'telefono o email.'); no[0].focus(); return; } es.textContent = `Grazie ${$('#nome').value.trim()}, la richiesta è pronta. Questo è un sito dimostrativo: non è stata inviata.`; });
}
const lastra = (() => {
  const c = $('#polvere'), x = c.getContext('2d'); let W = 0, H = 0, pulita, sporca, maschera, mx, ult = -1;
  function prepara() {
    const r = c.parentElement.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 1.5); W = c.width = Math.round(r.width * d); H = c.height = Math.round(r.height * d); if (!W || !H) return;
    pulita = document.createElement('canvas'); pulita.width = W; pulita.height = H; const p = pulita.getContext('2d');
    const u = Math.max(H / 7.4, 46 * d); const cw = u * 1.05, ch = u / 2; const g0 = p.createLinearGradient(0, 0, W, H); g0.addColorStop(0, '#1b2656'); g0.addColorStop(.5, '#10163a'); g0.addColorStop(1, '#0b0f28'); p.fillStyle = g0; p.fillRect(0, 0, W, H);
    for (let i = 0; i * cw < W; i++) for (let j = 0; j * ch < H; j++) { p.fillStyle = `rgba(120,150,255,${Math.random() * .05})`; p.fillRect(i * cw, j * ch, cw, ch); }
    p.fillStyle = 'rgba(205,215,240,.10)'; for (let i = 0; i < W; i += cw / 10) p.fillRect(i, 0, Math.max(.6, .6 * d), H);
    p.fillStyle = 'rgba(214,222,242,.62)'; for (let i = 0; i <= W; i += cw) p.fillRect(i - .8 * d, 0, 1.6 * d, H); for (let j = 0; j <= H; j += ch) p.fillRect(0, j - .6 * d, W, 1.2 * d);
    p.save(); p.globalCompositeOperation = 'screen'; p.translate(W * .66, H * .3); p.rotate(-.5); const l = p.createRadialGradient(0, 0, 0, 0, 0, W * .34); l.addColorStop(0, 'rgba(255,250,235,.98)'); l.addColorStop(.09, 'rgba(255,232,170,.75)'); l.addColorStop(.35, 'rgba(255,196,110,.20)'); l.addColorStop(1, 'rgba(255,180,90,0)'); p.scale(1.5, .75); p.fillStyle = l; p.fillRect(-W, -W, W * 2, W * 2); p.restore();
    sporca = document.createElement('canvas'); sporca.width = W; sporca.height = H; const s = sporca.getContext('2d'); s.fillStyle = 'rgba(186,164,122,.62)'; s.fillRect(0, 0, W, H);
    const mac = (n, r0, r1, a) => { for (let i = 0; i < n; i++) { const X = Math.random() * W, Y = Math.random() * H, R = (r0 + Math.random() * (r1 - r0)) * d, g = s.createRadialGradient(X, Y, 0, X, Y, R); const v = Math.random() > .5 ? '214,196,152' : '140,116,78'; g.addColorStop(0, `rgba(${v},${a})`); g.addColorStop(1, `rgba(${v},0)`); s.fillStyle = g; s.fillRect(X - R, Y - R, R * 2, R * 2); } };
    mac(90, 50, 190, .22); mac(500, 4, 16, .3); for (let i = 0; i < 5200; i++) { s.fillStyle = Math.random() > .5 ? 'rgba(230,214,170,.55)' : 'rgba(90,72,44,.5)'; const R = (.4 + Math.random() * 1.3) * d; s.fillRect(Math.random() * W, Math.random() * H, R, R); }
    maschera = document.createElement('canvas'); maschera.width = W; maschera.height = H; mx = maschera.getContext('2d'); mx.drawImage(sporca, 0, 0); ult = 0; dis();
  }
  const dis = () => { x.drawImage(pulita, 0, 0); x.drawImage(maschera, 0, 0); };
  function fino(t) { if (!W) return; const X = t * W; if (X > ult) { mx.clearRect(0, 0, X, H); ult = X; dis(); } }
  let pr = null; const strofina = (e) => { const r = c.getBoundingClientRect(), k = W / r.width, X = (e.clientX - r.left) * k, Y = (e.clientY - r.top) * k; mx.save(); mx.globalCompositeOperation = 'destination-out'; mx.lineCap = 'round'; mx.lineJoin = 'round'; mx.lineWidth = H * .24; mx.beginPath(); mx.moveTo(...(pr || [X, Y])); mx.lineTo(X + .1, Y); mx.stroke(); mx.restore(); pr = [X, Y]; dis(); };
  c.addEventListener('pointermove', (e) => { if (mx) strofina(e); }); c.addEventListener('pointerleave', () => { pr = null; }); c.addEventListener('pointerdown', (e) => { pr = null; mx && strofina(e); });
  return { prepara, fino, get pronta() { return W > 0; } };
})();
new IntersectionObserver((v, o) => { if (v[0].isIntersecting) { lastra.prepara(); o.disconnect(); if (ridotto) lastra.fino(.62); } }, { rootMargin: '60%' }).observe($('.lastra'));

/* ---------- avvio ---------- */
const mobile = innerWidth <= 900;
const pronti = document.fonts.load('500 100px "TikTok Sans"', 'Solelargo');
const tela = $('#gl');
let scena = null;
try { await pronti; scena = await creaScena(tela, { mobile }); } catch (e) { if (!/webgl2/.test(e.message)) console.error(e); }
const FONT = (p) => `ultra-expanded 500 ${p}px "TikTok Sans"`;

/* inquadrature: rettangoli del mondo che devono stare nello schermo [x, y, larghezza, altezza, rotazione] */
function apertura() {   // telefono: casa e nome stanno sopra al testo, qualunque sia l'altezza dello schermo
  const w = 765, s = innerWidth / w, t = $('.inizio__testo').offsetTop, su = Math.min(805 - (t - 90) / s, 157 - 72 / s);
  return [50, su, w, innerHeight / s, 0];
}
function inquadrature() {
  const m = stretto();
  if (m) return {
    alba: apertura(), tetto: [150, 20, 560, 860, 0], falde: [100, -60, 720, 1040, 0], prova: [20, -190, 780, 1400, 0],
    cella: [418.2, 283.2, 1.6, 1.6], auto: [690, 330, 440, 740, 0], fine: [660, 300, 500, 860, 0], sera: [10, 20, 860, 1260, 0], finale: [20, -90, 740, 1200, 0],
  };
  // casa sotto al menu e nome intero, su schermi larghi o bassi
  const s = Math.min(innerWidth / 1500, (innerHeight - 92) / 775), largo = innerWidth / s, x0 = 750 - largo / 2, su = Math.max(62, 157 - 92 / s) - (s < innerWidth / 1500 ? Math.max(0, 62 - (157 - 92 / s)) : 0);
  return {
    alba: [x0, su, largo, innerHeight / s, 0], tetto: [150, 130, 860, 400, 0], falde: [60, 100, 1130, 560, 0], prova: [-330, -110, 1520, 860, 0],
    cella: [418.2, 283.2, 1.6, 1.6], auto: [670, 370, 760, 360, 0], fine: [600, 330, 880, 420, 0], sera: [-60, 60, 1500, 760, 0], finale: [-60, 20, 1560, 860, 0],
  };
}
const NOME = () => stretto() ? { x: 72, y: 694, w: 690 } : { x: 78, y: 702, w: 1344 };

function mescola(A, B, t) {
  const r = (A[2] / A[3] > innerWidth / innerHeight ? A[2] : A[3] * innerWidth / innerHeight), s = (B[2] / B[3] > innerWidth / innerHeight ? B[2] : B[3] * innerWidth / innerHeight);
  const w = r * Math.pow(s / r, t), k = Math.abs(r - s) < 1 ? t : (r - w) / (r - s);
  const cx = lerp(A[0] + A[2] / 2, B[0] + B[2] / 2, k), cy = lerp(A[1] + A[3] / 2, B[1] + B[3] / 2, k), h = w * innerHeight / innerWidth;
  return [cx - w / 2, cy - h / 2, w, h, lerp(A[4] || 0, B[4] || 0, t)];
}

if (!scena || ridotto) fermo(); else await vivo();
root.classList.remove('avvio');

/* ---------- versione ferma ---------- */
function fermo() {
  root.classList.add('fermo'); const box = $('.prova__fisso');
  const misura = () => { const r = box.getBoundingClientRect(); let c = [r.width / 2, r.height * .5]; if (scena) c = scena.schermo(scena.camera(inquadrature().prova), 430, 300); corsa(...c); fogli(); aggiorna(); };
  aggiorna = () => { const [x, y] = posSole(gesto.ora, gesto.decl); disegnaCorsa(); if (!scena) return; const I = inquadrature(), cam = scena.camera(I.prova), l = sole(gesto.ora, gesto.decl); scena.disegna({ cam, luce: l, nomeA: 0, nomeAlt: 0, soleS: [x, y], velo: .5, pannelli: PANNELLI.filter((p) => gesto.falde[p.falda]).map((p) => ({ ...p, z: 0, a: 1 })) }); };
  if (scena) { box.prepend(tela); tela.style.cssText = 'display:block;position:absolute'; }
  addEventListener('resize', () => { scena?.misura(); misura(); }); misura(); $('.stringa').style.setProperty('--c', 1);
  const sc = () => document.body.classList.toggle('sceso', scrollY > innerHeight * .55); addEventListener('scroll', sc, { passive: true }); sc();
}

/* ---------- versione viva ---------- */
async function vivo() {
  const mosaico = creaMosaico($('#celle'), { mobile });
  let nomeFatto = false; const scrivi = () => { const n = NOME(); scena.scriviNome({ ...n, testo: 'Solelargo', corpo: 200, font: FONT }); nomeFatto = true; };
  scrivi();
  const lenis = q.has('subito') ? null : new window.Lenis({ lerp: .11, anchors: false }); if (lenis) { gsap.ticker.add((t) => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0); }
  const vai = (id) => { const e = $(id); let y = e.getBoundingClientRect().top + scrollY; if (id === '#prova') y += innerHeight * .4; if (id === '#azienda') y += innerHeight * .75; if (id === '#campi') y += innerHeight * .95; if (id === '#auto') y += innerHeight * .75; if (id === '#batterie') y += innerHeight * 1.7; if (id === '#casa') y += innerHeight * .36; if (id === '#cura') y += innerHeight * .3; lenis ? lenis.scrollTo(y, { duration: 1.6 }) : scrollTo(0, y); };
  document.addEventListener('click', (e) => { const a = e.target.closest('a[href^="#"]'); if (!a) return; e.preventDefault(); chiudi(); apri.textContent = 'Menu'; vai(a.hash); const t = $(a.hash); t.tabIndex = -1; t.focus({ preventScroll: true }); history.replaceState(null, '', a.hash); });

  // tabella di marcia: a ogni quota di scroll una inquadratura e un'ora
  let K = [], Y = {}, I, temi = [], alt = innerHeight;
  function misura() {
    alt = innerHeight; I = inquadrature(); const top = (s) => $(s).getBoundingClientRect().top + scrollY, h = (s) => $(s).offsetHeight, f = $$('.foglio').map((e) => e.getBoundingClientRect().top + scrollY + e.offsetHeight / 2 - alt / 2);
    Y = { casa: top('#casa'), prova: top('#prova'), provaF: top('#prova') + h('#prova') - alt, mos: top('#mosaico'), mosF: top('#mosaico') + h('#mosaico') - alt, az: top('#azienda'), ca: top('#campi'), auto: top('#auto'), autoF: top('#auto') + h('#auto') - alt, bat: top('#batterie'), batF: top('#batterie') + h('#batterie') - alt, lav: top('#lavori'), cura: top('#cura'), curaF: top('#cura') + h('#cura') - alt, prev: top('#preventivo'), f };
    K = [
      { y: 0, c: I.alba, o: 8.15 }, { y: alt * .30, c: I.alba, o: 8.9 }, { y: f[0] - alt * .12, c: I.tetto, o: 9.9 }, { y: f[0] + alt * .22, c: I.tetto, o: 10.4 },
      { y: f[1] - alt * .1, c: I.falde, o: 11 }, { y: f[2] + alt * .2, c: I.falde, o: 11.6 }, { y: Y.prova + alt * .05, c: I.prova, o: 12 }, { y: Y.provaF, c: I.prova, o: 12.3 },
      { y: Y.mos - alt * .02, c: I.cella, o: 12.6 }, { y: Y.mos + alt, c: I.cella, o: 12.6 }, { y: Y.mos + alt * 1.1, c: I.auto, o: 16.6 }, { y: Y.auto, c: I.auto, o: 16.8 }, { y: Y.autoF, c: I.fine, o: 17.7 },
      { y: Y.bat + alt * .6, c: I.sera, o: 18.3 }, { y: Y.bat + alt * 1.6, c: I.sera, o: 19.6 }, { y: Y.batF, c: I.sera, o: 20 }, { y: Y.lav + alt, c: I.finale, o: 8 }, { y: Y.prev - alt, c: I.finale, o: 7.6 }, { y: Y.prev + alt * .6, c: I.finale, o: 9.6 }, { y: Y.prev + alt * 3, c: I.finale, o: 11 },
    ];
    temi = $$('section[data-tema]').map((s) => [s.id === 'azienda' ? Y.mos + alt * .25 : s.id === 'cura' ? Y.cura : s.getBoundingClientRect().top + scrollY - 40, s.dataset.tema, s.id]);
    const p = scena.camera(I.prova), [cx, cy] = scena.schermo(p, 430, 300); corsa(cx, cy);
    fogli();
    disegnaCorsa(); mosaico.misura();
  }
  const volo = PANNELLI.map((p, i) => ({ z: 900, a: 0, g: ((i * 37) % 11 - 5) * .05 }));
  // arrivo: la falda sud si copre fila per fila
  const intro = { t: 0 };
  const stato = { mx: 0, my: 0, sx: 0, sy: 0, g: 0 };
  addEventListener('pointermove', (e) => { if (e.pointerType === 'touch') return; stato.mx = e.clientX / innerWidth - .5; stato.my = e.clientY / innerHeight - .5; });

  let pannelli = PANNELLI.map((p) => ({ ...p })), lento = 0, conta = 0, ultimo = performance.now(), firma = '', temaOra = '', oraS = 8.15;
  function fotogramma(t) {
    const y = scrollY, mov = !stretto();
    // menu e tema
    let tema = temi[0], prossimo = temi[1]; for (let i = 0; i < temi.length; i++) if (y + 40 >= temi[i][0]) { tema = temi[i]; prossimo = temi[i + 1]; }
    document.body.classList.toggle('sceso', y > alt * .55); if (tema[2] !== temaOra) { temaOra = tema[2]; document.body.dataset.tema = tema[1]; voci.forEach((a) => a.hash === '#' + tema[2] ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); }
    if (innerWidth > 900) { const a = voci.find((v) => v.hash === '#' + tema[2]), b = prossimo && voci.find((v) => v.hash === '#' + prossimo[2]), u = prossimo ? clamp((y + 40 - tema[0]) / (prossimo[0] - tema[0])) : clamp((y - tema[0]) / alt); const xa = a ? a.offsetLeft : 0, xb = b ? b.offsetLeft : $('.meridiana').offsetWidth; $('.meridiana__sole').style.transform = `translateX(${lerp(xa, xb, u).toFixed(1)}px)`; }

    // scena
    let i = 0; while (i < K.length - 2 && y > K[i + 1].y) i++; const A = K[i], B = K[i + 1], u = clamp((y - A.y) / Math.max(1, B.y - A.y)), e = A.c === B.c ? u : liscio(u);
    let ora = lerp(A.o, B.o, u), decl = DECL, r = A.c === B.c ? A.c : mescola(A.c, B.c, e);
    const inP = Math.min(mappa(y, Y.prova - alt * .5, Y.prova), 1 - mappa(y, Y.provaF + alt * .05, Y.provaF + alt * .5));
    let falde = { sud: 1, est: 1, ovest: 1 };
    if (inP > 0) { const k = liscio(inP); if (!gesto.tocco) { gesto.ora = ora; } ora = lerp(ora, gesto.ora, k); decl = lerp(DECL, gesto.decl, k); for (const f in falde) falde[f] = gesto.falde[f] ? 1 : 1 - k; }
    // l'ora insegue il valore con un filo d'inerzia
    oraS += (ora - oraS) * (Math.abs(ora - oraS) > 3 ? 1 : .22); if (Math.abs(ora - oraS) < .002) oraS = ora; const luce = sole(oraS, decl);
    const visibile = y < Y.mos + alt * .55 || (y > Y.mosF - alt * 1.1 && y < Y.lav) || y > Y.prev - alt;
    tela.style.visibility = visibile ? 'visible' : 'hidden';

    // pannelli: sud all'arrivo, est e ovest mentre scorrono i fogli
    const lat = mappa(y, Y.f[1] - alt * .75, Y.f[1] + alt * .15);
    pannelli.forEach((p, n) => { let k; if (p.falda === 'sud') { const j = n < 11 ? n : n - 11 + 5; k = clamp(intro.t * 1.9 - j * .055); } else k = clamp(lat * 2.1 - (n - 19) * .1); k = 1 - Math.pow(1 - k, 3); const v = volo[n]; v.k ??= 1; v.k += (falde[p.falda] - v.k) * .16; if (v.k > .999) v.k = 1; const f = k * v.k; p.z = (1 - f) * (p.falda === 'sud' && v.k === 1 ? 620 : 420); p.a = f > .004 ? 1 : 0; p.gira = (1 - f) * v.g * 5; });

    for (const [k, m] of [['sx', 'mx'], ['sy', 'my']]) { const d = stato[m] - stato[k]; stato[k] = Math.abs(d) < .004 ? stato[k] : stato[k] + d * .07; }
    const nA = 1 - mappa(y, alt * .5, Y.f[0] - alt * .2); const fin = y > Y.lav;
    if (visibile) {
      const cam = scena.camera(r), par = Math.min(1, r[2] / 900) * (inP > .5 ? 0 : 1) * (mov ? 1 : 0); cam.x += stato.sx * 26 * par; cam.y += stato.sy * 18 * par; cam.s *= 1 + (1 - intro.t) * .10; if (y < alt * 2) cam.rot = Math.sin(t * .22) * .004 * (mov ? 1 : .5) + (1 - intro.t) * -.05;
      let ps; if (inP > .01) { const c = posSole(oraS, decl); const top = $('.prova__fisso').getBoundingClientRect().top; ps = [c[0], c[1] + top]; } const L = [innerWidth * (.5 + luce.v[0] * .62), innerHeight * (.5 + luce.v[1] * .75) - 40]; const kk = liscio(inP); const soleS = ps ? [lerp(L[0], ps[0], kk), lerp(L[1], ps[1], kk)] : L;
      const vel = clamp(r[2] / 500) * .72, f2 = [cam.x, cam.y, cam.s, cam.rot, oraS, decl, nA, fin].map((n) => (+n).toFixed(4)).join() + pannelli.reduce((s, p) => s + p.z, 0).toFixed(2) + soleS.map(Math.round);
      if (f2 !== firma) { firma = f2; const n = fin ? 0 : nA; scena.disegna({ cam, luce, pannelli, nomeA: clamp(n * 2), nomeAlt: 30 * Math.round(clamp(n * 2) * 10) / 10, soleS, velo: vel, tempo: t });
        // qualità adattiva
        const ora_ = performance.now(), dt = ora_ - ultimo; if (dt < 400) { lento = lento * .92 + dt * .08; conta++; if (conta > 50 && lento > 27 && scena.qualita > .55) { scena.cambiaQualita(scena.qualita - .15); conta = 0; lento = 16; } } }
      // ombre dei fogli
      const al = Math.max(luce.v[2], .3); root.style.setProperty('--ox', clamp(-luce.v[0] / al * 13, -26, 26).toFixed(1) + 'px'); root.style.setProperty('--oy', clamp(-luce.v[1] / al * 13, 4, 26).toFixed(1) + 'px'); root.style.setProperty('--lampo', (50 + luce.v[0] * 46).toFixed(1) + '%');
      if (y > Y.mosF - alt && y < Y.batF) cavo(cam, luce);
    }
    ultimo = performance.now();
    if (inP > 0) { if (!gesto.tocco) disegnaCurva(); disegnaCorsa(); }

    // celle: dal pannello ai tetti veri, poi alle serre, poi si toglie di mezzo
    if (y > Y.mos - alt * 1.2 && y < Y.auto + alt * 1.1) { const L = Y.mosF - Y.mos; mosaico.disegna({ apre: mappa(y, Y.mos + alt * .02, Y.mos + alt * .55), a: mappa(y, Y.mos, Y.ca + alt * .45), gira: mappa(y, Y.ca - alt * .62, Y.ca + alt * .22), b: mappa(y, Y.ca - alt * .5, Y.mosF), chiude: mappa(y, Y.mosF - alt * .95, Y.mosF - alt * .15), L }); }
    if (y > Y.mos - alt * 2.5) mosaico.carica();
    const at = $('.azienda__testo'), ap = mappa(y, Y.mos + alt * .35, Y.mos + alt * .62) * (1 - mappa(y, Y.ca - alt * .75, Y.ca - alt * .5)); at.style.opacity = ap; at.style.translate = `0 ${(1 - ap) * 40}px`; at.style.visibility = ap ? 'visible' : 'hidden';
    const ct = $('.campi__testo'), cp = mappa(y, Y.ca - alt * .1, Y.ca + alt * .15) * (1 - mappa(y, Y.mosF - alt * .95, Y.mosF - alt * .7)); ct.style.opacity = cp; ct.style.translate = `0 ${(1 - cp) * 40}px`; ct.style.visibility = cp ? 'visible' : 'hidden';
    const xt = $('.auto__testo'), xp = mappa(y, Y.auto - alt * .15, Y.auto + alt * .25); xt.style.translate = innerWidth > 900 ? `${(1 - liscio(xp)) * 115}% 0` : `0 ${(1 - liscio(xp)) * 70}vh`; $('.cavo').style.opacity = mappa(y, Y.auto - alt * .1, Y.auto + alt * .1) * (1 - mappa(y, Y.bat - alt * .5, Y.bat));
    if (y > Y.autoF && y < Y.lav + alt) { const f = $('.batterie__fisso'); f.style.setProperty('--batt', (1 - liscio(mappa(y, Y.bat + alt * .35, Y.bat + alt * 1.05))) * 100 + '%'); f.style.setProperty('--bl', (1 - .22 * mappa(y, Y.bat + alt * .9, Y.bat + alt * 1.6)).toFixed(3)); const s = liscio(mappa(y, Y.bat + alt * .6, Y.bat + alt * 1.15)); $('.batterie__testo').style.clipPath = `inset(0 0 0 ${(1 - s) * 100}%)`; $('.alba').style.setProperty('--alba', Math.pow(mappa(y, Y.batF - alt * 1.35, Y.batF - alt * .85), 1.7) * 140 + '%'); }
    if (y > Y.cura - alt && y < Y.prev) { const k = mappa(y, Y.cura - alt * .15, Y.curaF - alt * .1); if (lastra.pronta) { lastra.fino(k); $('.spazzola').style.transform = `translateX(${(k * innerWidth).toFixed(1)}px)`; } $('.lastra__invito').style.opacity = 1 - mappa(k, .5, .7); }
  }
  // la corrente corre lungo la stringa dei lavori, la foto scivola di lato
  gsap.registerPlugin(window.ScrollTrigger);
  $$('.stringa li').forEach((li) => window.ScrollTrigger.create({ trigger: li, start: 'top 72%', end: 'bottom 72%', scrub: true, onUpdate: (s) => li.style.setProperty('--c', s.progress.toFixed(3)), onRefresh: (s) => li.style.setProperty('--c', s.progress.toFixed(3)) }));
  window.ScrollTrigger.create({ trigger: '.lavori', start: 'top top', end: 'bottom top', onUpdate: (s) => $('.lavori__foto').style.setProperty('--foto', s.progress.toFixed(4)) });
  // cavo di ricarica agganciato al mondo della foto
  const via = 'M812 452 C 842 452 852 470 838 486 C 818 508 822 528 836 520';
  function cavo(cam, luce) {
    const g = $('.cavo g'); g.setAttribute('transform', `translate(${innerWidth / 2 - cam.x * cam.s} ${innerHeight / 2 - cam.y * cam.s}) scale(${cam.s})`);
    const al = Math.max(luce.v[2], .22), ox = -luce.v[0] / al * 5, oy = -luce.v[1] / al * 5; $$('.cavo path').forEach((p) => p.setAttribute('d', via)); $('.cavo__ombra').setAttribute('transform', `translate(${ox * .4} ${oy * .4})`);
    const b = [799, 439]; $('.cavo__box').setAttribute('x', b[0]); $('.cavo__box').setAttribute('y', b[1]); $('.cavo__luce').setAttribute('x', b[0] + 7.5); $('.cavo__luce').setAttribute('y', b[1] + 7); $('.cavo__ombra-box').setAttribute('x', b[0] + clamp(ox, -8, 8)); $('.cavo__ombra-box').setAttribute('y', b[1] + clamp(oy, -8, 8)); $('.cavo__spina').setAttribute('x', 830); $('.cavo__spina').setAttribute('y', 516.5);
  }
  aggiorna = () => { firma = ''; };
  let lw = innerWidth, lh = innerHeight; const rifai = () => { if (innerWidth === lw && innerWidth <= 900 && Math.abs(innerHeight - lh) < 140) return; lw = innerWidth; lh = innerHeight; scena.misura(); scrivi(); misura(); firma = ''; };
  addEventListener('resize', rifai); new ResizeObserver(() => { const k = Y.prev; if (k === undefined) return; const n = $('#preventivo').getBoundingClientRect().top + scrollY; if (Math.abs(n - k) > 4) misura(); }).observe(document.body);
  misura(); fotogramma(0); window.__sole = { scena, misura, get Y() { return Y; }, intro };
  if (q.has('subito')) { intro.t = 1; } else gsap.to(intro, { t: 1, duration: 3, ease: 'power1.inOut', delay: .15 });
  gsap.ticker.add(fotogramma);
  if (location.hash && $(location.hash)) setTimeout(() => vai(location.hash), 60);
}
