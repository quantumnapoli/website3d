import { gsap, ScrollTrigger, reducedMotion, clamp, lerp, span, ease, smoothScroll, progress } from './_shared/engine/flat/index.js';
import { Bolle, schizzi } from './bolle.js';
import { SAPONI, MONDI, consiglia } from './dati.js';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], root = document.documentElement;
const stretto = () => innerWidth <= 760 || innerWidth / innerHeight <= .95, chiavi = Object.keys(SAPONI), caso = (a, b) => a + Math.random() * (b - a);
let quieto = reducedMotion; const NOMI = [...chiavi, 'limoni', 'pompelmo_i', 'fetta', 'lime', 'menta'];

/* ---- mondi ---- */
$('#mondi').innerHTML = MONDI.slice(1).map((m, i) => { const s = SAPONI[m.id]; return `<article class="mondo ${i % 2 ? 'sx' : 'dx'}" data-m="${i + 1}" style="--bg:${m.bg};--fg:${m.fg}">${i ? '' : '<p class="nome doppio" aria-hidden="true"><span class="nome__s">Saponificio</span> <span class="nome__b">Bolleverde</span></p>'}
<div class="testo"><h2>${s.nome}</h2><p>${s.frase}</p><dl><div><dt>Dentro </dt><dd>${s.dentro}.</dd></div><div><dt>Schiuma </dt><dd>${s.schiuma}.</dd></div></dl><a class="bt chiaro" href="#contatti" data-chiedi="${m.id}">Chiedi questo sapone</a></div><img class="foto" src="media/${m.id}.webp" alt="Sapone ${s.nome.toLowerCase()}" loading="lazy" width="580" height="880"></article>`; }).join('');
const mondi = $$('.mondo');

/* ---- contatti già compilati ---- */
const scrivi = (che, msg) => { $('#che').selectedIndex = che; $('#msg').value = msg; };
document.addEventListener('click', (e) => { const a = e.target.closest('[data-chiedi]'); if (a) scrivi(0, `Vorrei il sapone ${SAPONI[a.dataset.chiedi].nome}.`); });
$('#labC').addEventListener('click', () => scrivi(4, 'Vorrei una data per la mattina in laboratorio. Saremo in '));
$('#modulo').addEventListener('submit', (e) => { e.preventDefault(); const m = $('#mail'), ok = m.value && m.checkValidity(), r = $('#esito'); m.setAttribute('aria-invalid', String(!ok)); r.textContent = ok ? 'Fatto. È una dimostrazione: la richiesta non è stata spedita e nessun dato è stato salvato.' : 'Scrivi un’email valida, per esempio nome@esempio.it.'; if (!ok) m.focus(); });

/* ---- menu ---- */
const menu = $('#menu'), menuB = $('#menuB'), apri = (v) => { menu.classList.toggle('on', v); menuB.setAttribute('aria-expanded', String(v)); $('span', menuB).textContent = v ? 'Chiudi' : 'Menu'; };
menuB.addEventListener('click', () => apri(!menu.classList.contains('on'))); $$('#menuL a').forEach((a) => a.addEventListener('click', () => apri(false))); addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.classList.contains('on')) { apri(false); menuB.focus(); } });

/* ---- puntatore ---- */
const pt = { x: 0, y: 0, sx: 0, sy: 0 }; addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { pt.x = e.clientX / innerWidth * 2 - 1; pt.y = e.clientY / innerHeight * 2 - 1; } }, { passive: true });

/* ================= VIAGGIO: una bolla dentro l'altra ================= */
function viaggio(B) {
  const sez = $('#viaggio'), palco = $('#palco'), N = MONDI.length - 1, FINE = .28; let p = 0, sp = -1, w = 0, h = 0, m = false, vis = true;
  ScrollTrigger.create({ trigger: sez, start: 'top top', end: 'bottom bottom', onUpdate: (s) => (p = s.progress), onRefresh: (s) => (p = s.progress) });
  new IntersectionObserver((e) => (vis = e[0].isIntersecting)).observe(sez);
  const misura = () => { B.misura(stretto() ? 1500 : 1680); w = B.w; h = B.h; m = stretto(); $('#saponi').style.top = `${(sez.offsetHeight - innerHeight) * 1.02 / (N + FINE)}px`; };
  misura(); addEventListener('resize', misura);
  const HD = [[-.5, .62, .6], [.42, .7, .58], [-.62, .3, .72], [.5, .55, .67], [-.3, .78, .55]].map((v) => { const l = Math.hypot(...v); return v.map((k) => k / l); });
  // dove sta il sapone k quando il suo mondo è aperto
  const posto = (k) => m ? { x: .5 * w, y: .285 * h, a: Math.min(.4 * h, .92 * w), r: (k % 2 ? .2 : -.2) } : { x: (k % 2 ? .7 : .285) * w, y: .5 * h, a: Math.min(.72 * h, .56 * w), r: (k % 2 ? .2 : -.22) };
  // compagni del sapone, in frazioni della sua altezza
  const COMP = { 1: [['pompelmo_i', .5, .42, .42, .1, 1], ['fetta', -.52, -.44, .27, -.5, 1]], 2: [['limoni', -.6, .4, .5, 0, 1], ['lime', .5, -.52, .2, .3, 1]], 3: [['lavanda', .62, .4, .42, -.5, -1], ['lavanda', -.58, -.4, .3, .7, -1]], 4: [['arancia', -.62, .42, .42, .6, 1], ['pompelmo_i', .47, -.52, .24, .1, 1]], 5: [['menta', .6, .36, .34, .3, 1], ['rosmarino', -.6, .4, .4, -.55, -1], ['menta', -.5, -.44, .2, -.9, 1]] };
  // l'apertura: i saponi della prima bolla [nome, x, y, altezza, rotazione, fase]
  const APRE = () => m ? [['lavanda', .13, .83, .23, .32, 1], ['arancia', .87, .81, .23, -.3, 2], ['limoni', .27, .63, .115, -.1, 3], ['rosmarino', .8, 1.0, .22, .5, 4], ['limone', .2, 1.03, .22, -.4, 6], ['lime', .74, .635, .075, .3, 5]]
    : [['lavanda', .335, .9, .5, .3, 1], ['arancia', .665, .9, .5, -.27, 2], ['limone', .2, 1.03, .42, -.3, 6], ['rosmarino', .8, 1.04, .42, .36, 4], ['limoni', .6, .9, .27, -.06, 3], ['lime', .605, .64, .13, .3, 5], ['menta', .245, .77, .11, -.3, 7]];
  // bolle piccole: [mondo, x, y, raggio, contenuto, parallasse]
  const picc = [[0, .06, .7, .07, 'fetta', 1.6], [0, .9, .6, .054, 'menta', 1.9], [0, .845, .27, .03, null, .7], [0, .5, .15, .05, null, 1.1], [0, .595, .075, .018, null, .5], [0, .14, .9, .032, null, 2.2], [0, .435, .27, .014, null, .4],
    [1, .4, .1, .055, null, 1.4], [1, .9, .16, .05, null, 1], [1, .49, .9, .035, null, 1.7], [2, .56, .13, .06, 'lime', 1.4], [2, .07, .14, .035, null, .9], [2, .9, .9, .05, null, 1.8], [3, .45, .13, .05, null, 1.3], [3, .92, .86, .06, null, 1.7], [4, .53, .15, .055, null, 1.2], [4, .06, .8, .05, null, 1.7], [5, .46, .12, .06, 'menta', 1.4], [5, .93, .14, .04, null, 1], [5, .5, .9, .035, null, 1.8]]
    .map((a, i) => ({ k: a[0], fx: a[1], fy: a[2], fr: a[3], c: a[4], z: a[5], s: i * 3.7 + 1, buco: 0, t0: -9, vita: 1, X: 0, Y: 0, R: 0, cad: 0 }));
  if (stretto()) { picc[0].fx = .1; picc[0].fy = .52; picc[1].fx = .9; picc[1].fy = .515; picc[3].fx = .72; picc[3].fy = .265; picc[4].fx = .88; picc[4].fy = .3; picc[2].fy = .345; }
  palco.addEventListener('click', (e) => { if (e.target.closest('a,button')) return; const r = palco.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; const b = picc.filter((b) => b.R > 2 && b.vita === 1 && !b.buco && Math.hypot(b.X - x, b.Y - y) < Math.max(26, b.R)).at(-1); if (b) { b.t0 = ora; b.vx = (b.X - x) / b.R; b.vy = (b.Y - y) / b.R; } });
  palco.addEventListener('pointermove', (e) => { const r = palco.getBoundingClientRect(); palco.style.cursor = picc.some((b) => b.R > 2 && Math.hypot(b.X - e.clientX + r.left, b.Y - e.clientY + r.top) < b.R) ? 'pointer' : ''; }, { passive: true });
  const lin = (v) => v, poli = (c) => { const [a, f, b, g] = c.on, o = []; for (let i = 0; i < 84; i++) { const t = i / 84 * 6.28319, s = c.r * (1 + a * Math.cos(2 * t + f) + b * Math.cos(3 * t + g)); o.push(`${(c.x + s * Math.cos(t)).toFixed(1)}px ${(c.y - s * Math.sin(t)).toFixed(1)}px`); } return `polygon(${o.join()})`; };
  let ora = 0, ult = 0, stato = '';
  const metti = (el, v, clip) => { const s = v ? 'visible' : 'hidden'; if (el._s !== s) el.style.visibility = el._s = s; const c = clip || 'none'; if (el._c !== c) el.style.clipPath = el._c = c; };
  function giro(ms) {
    requestAnimationFrame(giro); if (!vis || document.hidden) return; const dt = Math.min(.05, (ms - ult) / 1000); ult = ms; ora = ms / 1000; const t = ora; if (sp < 0) sp = p; sp += (p - sp) * (1 - Math.exp(-dt * 11)); if (Math.abs(p - sp) < 1e-5) sp = p;
    pt.sx += (pt.x - pt.sx) * .06; pt.sy += (pt.y - pt.sy) * .06;
    const P = Math.min(sp * (N + FINE), N), k = Math.min(N - 1, Math.floor(P)), f = P - k, n = k + 1, D = Math.hypot(w, h);
    const e = ease(span(f, k ? .34 : .03, .8)), nasce = k ? ease(span(f, .27, .36)) : 1, buco = span(f, .8, .985), a = Math.pow(buco, .8) * 3.7, fl = Math.pow(span(f, .82, .97), 1.6);
    const q1 = posto(n), Rm = m ? .66 * h * .8 : .74 * h, z = 1 - e;
    let c0; if (!k) c0 = m ? { x: .5 * w, y: .475 * h + .66 * w, r: .66 * w } : { x: .5 * w, y: .43 * h + .47 * w, r: .47 * w }; else c0 = { x: (n % 2 ? .52 : .48) * w, y: 1.04 * h, r: (m ? .13 : .1) * h };
    const wo = .006 + .02 * Math.sin(Math.PI * e) + (k ? .02 * z : 0), c = { x: lerp(c0.x, m ? .5 * w : q1.x, e) + pt.sx * 7 * z, y: lerp(c0.y, m ? q1.y : q1.y, e) + (k ? 0 : Math.sin(t * .6) * 5 * z), r: lerp(c0.r * nasce, Rm, k ? e * e * (1.6 - .6 * e) : e), on: [wo, t * .9, wo * .6, -t * 1.3] };
    if (P >= N) c.r = 0; const cf = { ...c, r: lerp(c.r, D * 1.1, fl) }, aperto = P >= N || fl >= 1;
    mondi.forEach((el, i) => metti(el, i === k ? !aperto : i === n && (c.r > 1 || P >= N), i === n && !aperto ? poli(cf) : null));
    // testi: quello vecchio si fa da parte mentre la bolla cresce, quello nuovo si legge già dentro
    if (!k) { const u = span(f, 0, .42); $('#apre').style.transform = `translateY(${-u * 60}px)`; $('#apre').style.opacity = 1 - span(f, .1, .34); $$('.nome').forEach((x) => { x.style.transform = `translateY(${-ease(span(f, .02, .6)) * h * .62}px)`; }); }
    const tn = $('.testo', mondi[n]); if (tn) { const v = P >= N ? 1 : ease(span(f, m ? .64 : k ? .5 : .55, .84)); tn.style.opacity = v; tn.style.translate = `0 ${(1 - v) * 50}px`; }
    const tv = k && $('.testo', mondi[k]); if (tv) { tv.style.opacity = m ? 1 - span(f, .4, .56) : 1; }
    const chiaro = MONDI[aperto ? n : k].fg !== '#ffffff'; if (stato !== chiaro) { stato = chiaro; }
    // ---- disegno
    B.inizia(t); const fuori = cf.r > 1 ? { clip: cf, dentro: -1 } : {}, dentro = aperto ? {} : { clip: cf, dentro: 1 }, G = [];
    const mondo = (i, o, sc, q, vv) => { // sapone e compagni del mondo i
      const s = posto(i), alt = s.a * sc, y = q.y + Math.sin(t * .7 + i) * 7, r = s.r + Math.sin(t * .5 + i * 2) * .018 + pt.sx * .02; COMP[i].forEach(([nm, x, yy, a2, rr, d], j) => { if (d < 0) B.img(nm, q.x + x * alt * vv + pt.sx * -9, y + yy * alt * vv + Math.sin(t * .9 + j * 2 + i) * 8, a2 * alt, rr + Math.sin(t * .4 + j) * .05, { ...o, ombra: .3 }); });
      B.img(MONDI[i].id, q.x + pt.sx * -16, y + pt.sy * -9, alt, r, { ...o, ombra: .42 });
      COMP[i].forEach(([nm, x, yy, a2, rr, d], j) => { if (d > 0) B.img(nm, q.x + x * alt * vv + pt.sx * -34, y + yy * alt * vv + pt.sy * -16 + Math.sin(t * .8 + j * 2 + i) * 10, a2 * alt, rr + Math.sin(t * .45 + j) * .06, { ...o, ombra: .36 }); });
    };
    if (k && !aperto) { const q = posto(k); mondo(k, fuori, 1, q, 1); }
    if (c.r > 1 || P >= N) {
      if (!k) { // dalla cupola dell'apertura al primo mondo
        const u = e, sc = APRE(); const giu = ([nm, x, y, a2, r, fs]) => { const vx = (x - .5) * w, es = Math.pow(u, 1.5); if (es > .97) return; B.img(nm, x * w + (Math.sign(vx) * (.35 + (fs % 3) * .16) * w + vx) * es * 1.5 + pt.sx * -(8 + 24 * (fs % 3)), y * h + es * h * ((fs % 2 ? -.5 : .45) + (y - .8)) + Math.sin(t * .75 + fs) * 8 + pt.sy * -8, a2 * h, r + Math.sin(t * .5 + fs) * .03 + u * (x < .5 ? -.9 : .9), { ...dentro, ombra: .4 }); }; sc.filter((s) => s[5] !== 3 || m).forEach(giu);
        const vv = ease(span(f, .35, .85)), q0 = { x: (m ? .5 : .5) * w, y: (m ? .84 : .855) * h }, qa = { x: lerp(q0.x, q1.x, u), y: lerp(q0.y, q1.y, u) }, al0 = (m ? .31 : .62) * h, al1 = q1.a, al = lerp(al0, al1, u);
        if (u > .3) mondo(1, dentro, al / al1, qa, lerp(2.4, 1, vv)); else { B.img('pompelmo', qa.x + pt.sx * -16, qa.y + Math.sin(t * .7 + 1) * 7 + pt.sy * -9, al, lerp(-.16, q1.r, u) + Math.sin(t * .5 + 2) * .018, { ...dentro, ombra: .42 }); }
        if (!m) sc.filter((s) => s[5] === 3).forEach(giu);
      } else if (P < N || true) { const sc = P >= N ? 1 : Math.min(1, c.r * 1.12 / q1.a), q = P >= N ? q1 : { x: lerp(c.x, q1.x, e), y: lerp(c.y, q1.y, e) }; mondo(n, dentro, sc, q, 1); }
    }
    // pellicola grande: si assottiglia crescendo, i colori cambiano, poi si buca
    if (P < N && c.r > 1) { B.bolla({ ...c, sp: lerp(k ? 620 : 540, 190, e), seme: n * 7.3, buco: a, hd: HD[k], forza: 1.12 }); if (a > 0) schizzi(G, { ...c, hd: HD[k], a, n: 420 }); }
    // bolle piccole
    for (const b of picc) {
      const vivo = b.k === k || (b.k === n && f > .8) || (P >= N && b.k === N); if (!vivo) { b.R = 0; continue; }
      const sale = b.k === k && P < N ? Math.pow(span(f, .08, .75), 1.4) : 0, entra = b.k === n && P < N ? 1 - ease(span(f, .82, 1)) : 0, R = b.fr * Math.min(w * .62, h) * (m ? 1.25 : 1);
      b.X = b.fx * w + Math.sin(t * .35 + b.s) * 16 * b.z * .6 - pt.sx * 26 * b.z; b.Y = b.fy * h + Math.sin(t * .5 + b.s * 2) * 12 - sale * h * 1.25 * (.7 + .3 * b.z) + entra * h * .9 - pt.sy * 14 * b.z;
      const et = t - b.t0; b.buco = et < 6 && b.t0 > 0 ? Math.min(3.7, Math.pow(et / .34, .8) * 3.3) : 0; b.vita = et < 6 && b.t0 > 0 ? (et < 3.4 ? .5 : ease((et - 3.4) / 2.6)) : 1; const r = R * (b.vita === .5 ? 1 : b.vita); b.R = r;
      const l = Math.hypot(b.vx || 0, b.vy || 0, .75), hd = b.buco ? [-(b.vx || 0) / l, (b.vy || 0) / l, .75 / l] : [0, 0, 1];
      if (b.c) { const g = b.vita === .5 ? et : 0; B.img(b.c, b.X, b.Y + g * g * h * .55 - g * h * .12, r * 1.12, Math.sin(t * .4 + b.s) * .3 + g * 1.2, { ombra: 0 }); }
      if (b.buco < 3.7) B.bolla({ x: b.X, y: b.Y, r, on: [.022 + .02 * Math.sin(t * 1.7 + b.s), t * 1.4 + b.s, .012, -t * 1.9], sp: 460 + 120 * Math.sin(b.s), seme: b.s * 3.1, buco: b.buco, hd, forza: 1.15 }); if (b.buco) { const G2 = []; schizzi(G2, { x: b.X, y: b.Y, r, hd, a: Math.min(9, Math.pow(et / .34, .8) * 3.3), n: 60, gr: 2 }); for (let i = 0; i < G2.length; i += 4) G2[i + 2] = Math.max(1.6, G2[i + 2] * 2); G.push(...G2); }
    }
    B.gocce(G);
  }
  requestAnimationFrame(giro);
}

/* ================= PROVA: l'anello ================= */
const mix = []; let imgs = {};
function disegnaPezzo() {
  $('#pezzo').classList.toggle('pieno', !!mix.length);
  const c = $('#pezzo'), x = c.getContext('2d'), W = c.width, H = c.height; x.clearRect(0, 0, W, H); const n = 3;
  if (!mix.length) { x.save(); x.strokeStyle = 'rgba(255,255,255,.75)'; x.lineWidth = 5; x.setLineDash([16, 13]); x.beginPath(); x.roundRect(14, 14, W - 28, H - 28, 26); x.stroke(); x.restore(); return; }
  mix.forEach((k, i) => { const y0 = H - (i + 1) * H / n, on = (y, s) => (X) => y + Math.sin(X / W * 6.5 + s) * 16 + Math.sin(X / W * 15 + s * 2) * 6; x.save(); x.beginPath(); const su = i === n - 1 ? () => 0 : on(y0, i * 2 + 1), giu = i ? on(y0 + H / n, (i - 1) * 2 + 1) : () => H; x.moveTo(0, su(0)); for (let X = 0; X <= W; X += 8) x.lineTo(X, su(X)); for (let X = W; X >= 0; X -= 8) x.lineTo(X, giu(X) + 1); x.closePath(); x.clip(); if (imgs[k]) x.drawImage(imgs[k], 0, 0, W, H); x.restore(); });
}
function aggiornaMix() {
  const nomi = mix.map((k) => SAPONI[k].nome.toLowerCase()), t = nomi.length < 2 ? nomi[0] : nomi.slice(0, -1).join(', ') + ' e ' + nomi.at(-1); const cong = t && t.replace(/ e (\S+)$/, (_, x) => (x[0] === 'e' ? ' ed ' : ' e ') + x);
  $('#mix').textContent = !mix.length ? 'Il tuo sapone è ancora vuoto.' : mix.length < 3 ? `Per ora: ${cong}. ${mix.length === 2 ? 'Manca uno strato.' : 'Mancano due strati.'}` : `Il tuo sapone: ${cong}.`; $('#chiediMix').hidden = mix.length < 3; $('#daCapo').hidden = !mix.length; disegnaPezzo();
}
function aggiungi(k) { if (mix.length >= 3) return; mix.push(k); aggiornaMix(); if (!quieto) gsap.fromTo('#pezzo', { scale: 1.12, rotate: 3 }, { scale: 1, rotate: -7, duration: .7, ease: 'elastic.out(1,.5)' }); }
$('#daCapo').addEventListener('click', () => { mix.length = 0; aggiornaMix(); $('#soffia').focus({ preventScroll: true }); });
$('#chiediMix').addEventListener('click', () => scrivi(1, `Vorrei una colata a tre strati: ${mix.map((k) => SAPONI[k].nome.toLowerCase()).join(', ')}.`));

function prova(B) {
  const sez = $('#prova'), area = $('#area'); let vis = false, w = 0, h = 0, ult = 0, t = 0, prossimo = 0, corsa = 0, ozio = 0, giu = null; const bb = [], G = [];
  new IntersectionObserver((e) => (vis = e[0].isIntersecting), { rootMargin: '10%' }).observe(sez); const misura = () => { B.misura(1600); w = B.w; h = B.h; }; misura(); addEventListener('resize', misura);
  const A = { x: 0, y: 0, tx: 0, ty: 0, vx: 0, vy: 0, r: 0, rot: 0, attivo: false };
  const raggio = () => (stretto() ? Math.min(w * .17, 78) : Math.min(w * .075, h * .135)), casa = () => (stretto() ? { x: w * .6, y: h * .47 } : { x: w * .66, y: h * .5 });
  let giroC = 0; const FR = { pompelmo: 'fetta', limone: 'limoni' };
  function nuova(vx = 0, vy = 0) {
    if (bb.filter((b) => !b.t0).length > (stretto() ? 9 : 13)) { const v = bb.find((b) => !b.t0); if (v) v.via = true; } const k = chiavi[(giroC++ * 5 + 1) % 6], R = A.r * caso(.62, 1.12) * (stretto() ? 1 : 1.05), l = Math.hypot(vx, vy) || 1;
    bb.push({ k, x: A.x, y: A.y, r: R, vx: vx * .32 + (vx ? 0 : caso(20, 70)), vy: vy * .32 + (vy ? 0 : caso(-40, 10)), nata: t, s: caso(0, 90), t0: 0, dx: vx / l, dy: vy / l, rot: caso(-.5, .5), sp: caso(330, 640) });
  }
  function scoppia(b, x = b.x - b.r * .4, y = b.y - b.r * .4) {
    if (!b || b.t0) return; b.t0 = t; const a = (b.x - x) / b.r, c = (b.y - y) / b.r, l = Math.hypot(a, c, .7); b.hd = [-a / l, c / l, .7 / l];
    const e = document.createElement('span'); e.className = 'prof'; e.textContent = SAPONI[b.k].odore; e.style.left = clamp(b.x, w * .2, w * .8) + 'px'; e.style.top = Math.max(50, b.y) + 'px'; sez.append(e); gsap.fromTo(e, { scale: .5, opacity: 0 }, { scale: 1, opacity: 1, duration: .5, ease: 'back.out(2)' }); gsap.to(e, { y: -70, opacity: 0, duration: 1.1, delay: 1.1, ease: 'power1.in', onComplete: () => e.remove() }); aggiungi(b.k);
  }
  const loc = (e) => { const r = sez.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }, sotto = (x, y) => bb.filter((b) => !b.t0 && Math.hypot(b.x - x, b.y - y) < Math.max(28, b.r)).at(-1);
  area.addEventListener('pointermove', (e) => { const [x, y] = loc(e); A.tx = x; A.ty = y; A.attivo = true; ozio = t; }, { passive: true });
  area.addEventListener('pointerdown', (e) => { const [x, y] = loc(e); giu = { x, y }; A.tx = x; A.ty = y; A.attivo = true; ozio = t; if (e.pointerType !== 'mouse') { const b = sotto(x, y); if (!b) { A.x = x; A.y = y; } } }, { passive: true });
  area.addEventListener('click', (e) => { const [x, y] = loc(e); if (giu && Math.hypot(giu.x - x, giu.y - y) > 14) return; const b = sotto(x, y); if (b) scoppia(b, x, y); else { A.x = A.tx = x; A.y = A.ty = y; nuova(caso(-60, 160), -90); } });
  area.addEventListener('pointerleave', () => (ozio = t - 1.2));
  $('#soffia').addEventListener('click', () => { ozio = t; nuova(caso(120, 320), caso(-140, 40)); }); const vicina = () => bb.filter((b) => !b.t0 && t - b.nata > .3).sort((a, b) => Math.hypot(a.x - A.x, a.y - A.y) - Math.hypot(b.x - A.x, b.y - A.y))[0]; $('#scoppia').addEventListener('click', () => { const b = vicina(); if (b) scoppia(b); else { nuova(200, -40); } });
  function giro(ms) {
    requestAnimationFrame(giro); const dt = Math.min(.04, (ms - ult) / 1000); ult = ms; if (!vis || document.hidden) return; t += dt; A.r = raggio(); if (!A.x) { Object.assign(A, casa()); A.tx = A.x; A.ty = A.y; for (let i = 0; i < (stretto() ? 5 : 7); i++) { nuova(1, 1); const b = bb.at(-1); b.nata = -9; b.x = caso(stretto() ? .1 : .5, .92) * w; b.y = (stretto() ? caso(.42, .74) : caso(.12, .86)) * h; b.vx = caso(-14, 14); b.vy = caso(-10, 10); } }
    if (!A.attivo || t - ozio > 2.2) { const c = casa(); A.tx = c.x + Math.sin(t * .9) * w * (stretto() ? .22 : .17); A.ty = c.y + Math.sin(t * 1.35 + 1) * h * .1; }
    const px = A.x, py = A.y, q = 1 - Math.exp(-dt * (t - ozio > 2.2 ? 3 : 16)); A.x += (A.tx - A.x) * q; A.y += (A.ty - A.y) * q; const vx = (A.x - px) / Math.max(dt, .004), vy = (A.y - py) / Math.max(dt, .004); A.vx += (vx - A.vx) * .25; A.vy += (vy - A.vy) * .25; const v = Math.hypot(A.vx, A.vy); A.rot += (clamp(A.vx / 1500, -.6, .6) + .22 - A.rot) * .1;
    corsa += v * dt; if (corsa > (t - ozio > 2.2 ? w * .3 : w * .15) && t > prossimo) { corsa = 0; prossimo = t + .28; nuova(A.vx * .8, A.vy * .8); }
    B.inizia(t); G.length = 0;
    for (let i = bb.length; i--;) {
      const b = bb[i], et = t - b.nata, cresce = ease(clamp(et / .55)); if (!b.t0) { b.vx += (Math.sin(t * .7 + b.s) * 16 - b.vx * .75) * dt; b.vy += (-13 + Math.sin(t * .9 + b.s * 2) * 14 - b.vy * .75) * dt; if (!stretto() && b.x < w * .47) b.vx += 46 * dt; if (b.x > w - b.r) b.vx -= 60 * dt; if (stretto() && b.x < b.r) b.vx += 60 * dt; if (b.y < h * (stretto() ? .4 : .13)) b.vy += 34 * dt; if (b.y > h * (stretto() ? .72 : .9)) b.vy -= 50 * dt; b.x += b.vx * dt; b.y += b.vy * dt; if (b.via && !b.t0) b.r *= 1 - dt * 3; if (b.r < 6) { bb.splice(i, 1); continue; } }
      const r = b.r * lerp(.35, 1, cresce), es = b.t0 ? t - b.t0 : 0; if (es > 2.6) { bb.splice(i, 1); continue; } const st = 1 + (1 - cresce) * .55 + Math.min(.1, Math.hypot(b.vx, b.vy) / 3000), rot = Math.atan2(b.vy, b.vx), w2 = .03 * Math.exp(-et * .8) + .014;
      const cc = FR[b.k] || b.k, g = es * es; B.img(cc, b.x + b.vx * es * .3, b.y + g * h * .6 - es * h * .1, r * (cc === b.k ? 1.02 : .98), b.rot + Math.sin(t * .5 + b.s) * .16 + es * 1.4, { al: b.via ? clamp(b.r / 30) : 1 });
      const bu = b.t0 ? Math.pow(es / .32, .8) * 3.4 : 0; if (bu < 3.7) B.bolla({ x: b.x, y: b.y, r, sx: cresce < 1 ? st : 1, sy: cresce < 1 ? 1 / Math.sqrt(st) : 1, rot: cresce < 1 ? rot : 0, on: [w2, t * 2.2 + b.s, w2 * .6, -t * 3], sp: b.sp * (1 - .3 * clamp(et / 20)), seme: b.s, buco: bu, hd: b.hd || [0, 0, 1], forza: 1.15 });
      if (bu && bu < 9) { const s = []; schizzi(s, { x: b.x, y: b.y, r, hd: b.hd, a: bu, n: 90, gr: 1.6 }); for (let j = 0; j < s.length; j += 4) { s[j + 2] = Math.max(1.8, s[j + 2] * 1.8); G.push(s[j], s[j + 1], s[j + 2], s[j + 3]); } }
    }
    B.gocce(G); const sq = 1 - Math.min(.28, v / 5200), ri = A.r * .92; B.bolla({ x: A.x, y: A.y, r: ri, sx: sq, rot: A.rot, on: [0, 0, 0, 0], sp: 500 + Math.sin(t * .6) * 120, seme: 3 + t * .12, piano: 1, forza: 1.5 }); B.anello(A.x, A.y, A.r * 1.06, [1, .33, .5], A.rot, { sx: sq, gr: .12 });
  }
  requestAnimationFrame(giro);
}

/* ================= COME NASCONO ================= */
function nascono() {
  const cv = $('#olio'), x = cv.getContext('2d'), NF = 36, fr = []; let ultimo = -1; let uk = 1; const metti = (i, k = 1) => { // sotto il fotogramma il filo continua, e si assottiglia quando la bottiglia si alza
    const f = fr[i] || fr.find(Boolean); if (!f || (ultimo === i && fr[i] && uk === k)) return; x.fillStyle = '#fff'; x.fillRect(0, 720, 1280, 720); x.drawImage(f, 0, 0); for (let j = 0; j < 180; j++) { const s = lerp(1, k, Math.pow(j / 179, .7)); if (s > .05) x.drawImage(f, 380, 715, 480, 3, 612 - 232 * s, 719 + j * 4, 480 * s, 5); } ultimo = fr[i] ? i : -1; uk = k; };
  const carica = async (i) => { const im = new Image(); im.src = `media/olio/${String(i).padStart(2, '0')}.webp`; await im.decode().catch(() => 0); fr[i] = im; if (ultimo < 0) metti(i); };
  new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { o.disconnect(); if (quieto) carica(18); else for (let i = 0; i < NF; i++) carica(i); } }, { rootMargin: '150%' }).observe($('#nascono')); if (quieto) return;
  const passi = $$('#passi li'), vasca = $('#vasca'), bl = $('#blocco'), fili = $('#fili'), sett = $('#sett'), setB = $('b', sett), setS = $('span', sett); let col = 5, ri = 2, celle = [], fv = [], fo = [];
  const crea = () => { [col, ri] = stretto() ? [3, 3] : [5, 2]; bl.innerHTML = ''; fili.innerHTML = ''; celle = Array.from({ length: col * ri }, (_, i) => { const d = document.createElement('i'), s = [[1, 1], [-1, 1], [1, -1], [-1, -1]][(i * 7 + (i >> 1)) % 4]; d._s = s; bl.append(d); return d; }); const f = (st) => { const i = document.createElement('i'); Object.assign(i.style, st); fili.append(i); return i; }; fv = Array.from({ length: col - 1 }, (_, i) => f({ left: `calc(${(i + 1) / col * 100}% - 1.5px)`, top: 0, width: '3px', height: '100%' })); fo = Array.from({ length: ri - 1 }, (_, i) => f({ top: `calc(${(i + 1) / ri * 100}% - 1.5px)`, left: 0, height: '3px', width: '100%' })); }; crea(); let sm = stretto(); addEventListener('resize', () => { if (sm !== stretto()) { sm = stretto(); crea(); } });
  const T = [0, .19, .4, .54, .7, 1.01]; let p = 0, sp = -1, vis = false, set = 0; ScrollTrigger.create({ trigger: '#nascono', start: 'top 60%', end: 'bottom bottom', onUpdate: (s) => (p = s.progress), onRefresh: (s) => (p = s.progress) }); new IntersectionObserver((e) => (vis = e[0].isIntersecting)).observe($('#nascono'));
  const onda = $('#onda'); let ult = 0, mis = '', sotto = 0;
  (function giro(ms = 0) {
    requestAnimationFrame(giro); if (!vis) return; const dt = Math.min(.05, (ms - ult) / 1000); ult = ms; if (sp < 0) sp = p; sp += (p - sp) * (1 - Math.exp(-dt * 10)); const t = ms / 1000, m = stretto(), H = innerHeight;
    // l'olio scende, la vasca sale, poi l'impasto diventa opaco
    const via = ease(span(sp, .26, .4)); metti(Math.round(span(sp, 0, .3) * (NF - 1)), +(1 - span(sp, .27, .37)).toFixed(2)); cv.style.transform = `translate(${via * 6}%, ${-via * 100}%)`;
    const liv = m ? .44 + .1 * span(sp, .05, .38) + .52 * ease(span(sp, .38, .5)) : .05 + .27 * span(sp, .02, .2) + .14 * span(sp, .2, .38) + .6 * ease(span(sp, .38, .5)); vasca.style.transform = `translateY(${(1 - Math.min(1.05, liv)) * 100}%)`; const op = ease(span(sp, .22, .37)); $('.vasca__s').style.opacity = op; vasca.style.color = gsap.utils.interpolate('#e2c200', '#f9d667', op); let d = 'M0 60'; for (let i = 0; i <= 24; i++) { const X = i / 24, urto = Math.exp(-Math.pow((X - (m ? .62 : .58)) * 7, 2)) * (1 - via); d += `L${X * 1440} ${(34 + Math.sin(X * 9 + t * 1.6) * 9 + Math.sin(X * 17 - t * 2.3) * 5 - urto * 14 * (1 + .3 * Math.sin(t * 7))).toFixed(1)}`; } onda.setAttribute('d', d + 'L1440 60Z');
    // taglio
    const tg = sp > .47; bl.style.visibility = tg ? 'visible' : 'hidden'; bl.style.opacity = span(sp, .47, .53); const nf = fv.length + fo.length; [...fo, ...fv].forEach((f, i) => { const a = span(sp, .535 + i / nf * .1, .535 + (i + 1.4) / nf * .1), v = i < fo.length; f.style.visibility = a > 0 && a < 1 ? 'visible' : 'hidden'; f.style.transform = v ? `translateY(${(a - .5) * 0}px) scaleX(${a})` : `scaleY(${a})`; f.style.transformOrigin = v ? '0 50%' : '50% 0'; });
    const st = ease(span(sp, .66, .77)), ap = span(sp, .62, .67), asc = span(sp, .78, .97), W = innerWidth, cw = W / col, ch = H / ri; vasca.style.visibility = ap > .02 ? 'hidden' : 'visible';
    // sullo scaffale: due file in basso, pezzi veri (586×880) che si asciugano
    if (mis !== W + 'x' + H) { mis = W + 'x' + H; const u = passi[4]; sotto = u.offsetTop + u.offsetHeight + H * .045; } // i pezzi partono sempre sotto al testo
    const ah = m ? H * .15 : Math.min(H * .255, W * .17, (H * .965 - sotto) / 2.1), aw = ah * .665, gx = m ? W * .29 : W * .165, gy = ah * 1.1, x0 = W / 2 - gx * (col - 1) / 2 - (m ? 0 : 20), y0 = m ? H * .275 : Math.max(H * .52, sotto + ah / 2);
    celle.forEach((c, i) => { const cx = i % col, cy = Math.floor(i / col), X = (cx + .5) * cw, Y = (cy + .5) * ch, s1 = Math.max(cw / 1, 1), k = 1 - ap * .035, dr = 1 - asc * .055; const Xf = lerp(X, x0 + cx * gx, st), Yf = lerp(Y, y0 + cy * gy, st), sx = lerp(k, aw / cw * 1.06, st) * dr, sy = lerp(k, ah / ch * 1.05, st) * dr; c.style.transform = `translate(${Xf - X}px, ${Yf - Y}px) rotate(${((i * 37 % 9) - 4) * .8 * st}deg) scale(${sx * c._s[0]}, ${sy * c._s[1]})`; c.style.borderRadius = `${ap * 14}px`; c.style.boxShadow = ap > .1 ? `${6 * st * c._s[0]}px ${(10 + 16 * st) * c._s[1]}px ${14 + 18 * st}px rgb(90 60 0 / ${.18 + .14 * st})` : 'none'; c.style.filter = `brightness(${1 + ((i * 53 % 7) - 3) * .012 * ap}) saturate(${1 - asc * .16})`; });
    passi.forEach((l, i) => { const a = span(sp, T[i] - .015, T[i] + .03) * (i === 4 ? 1 : 1 - span(sp, T[i + 1] - .045, T[i + 1] - .015)); const v = i === 0 ? 1 - span(sp, T[1] - .045, T[1] - .015) : a; l.style.opacity = v; l.style.visibility = v > .01 ? 'visible' : 'hidden'; l.style.transform = `translateY(${sp < T[i] + .03 && i ? (1 - v) * 40 : (v - 1) * 40}px)`; });
    sett.style.visibility = asc > 0 || st > .6 ? 'visible' : 'hidden'; const n = 1 + Math.min(5, Math.floor(asc * 6)); if (n !== set) { set = n; setB.textContent = n; setS.textContent = n === 1 ? 'settimana all’aria' : 'settimane all’aria'; if (sett.style.visibility === 'visible') gsap.fromTo(setB, { yPercent: 18, opacity: .3 }, { yPercent: 0, opacity: 1, duration: .35 }); }
  })();
}

/* ================= SEZIONI ================= */
function sceltaPelle() {
  const f = $('#frase'), box = $('#pelleI'); let ora = ''; const dai = () => { const d = new FormData(f), [k, perche] = consiglia(d.get('pelle'), d.get('uso'), d.get('profumo')); $('#pelleN').textContent = SAPONI[k].nome; $('#pelleP').textContent = perche; $('#pelleC').dataset.chiedi = k; if (k === ora) return; ora = k; const v = $('img', box), n = new Image(); n.src = `media/${k}.webp`; n.alt = ''; box.append(n); if (quieto) { v?.remove(); return; } gsap.fromTo(n, { x: 0, y: 0, xPercent: 60, yPercent: -80, rotate: 50, opacity: 0 }, { x: 0, y: 0, xPercent: -50, yPercent: -50, rotate: -9, opacity: 1, duration: .8, ease: 'back.out(1.3)' }); if (v) gsap.to(v, { xPercent: -170, yPercent: -24, rotate: -60, opacity: 0, duration: .55, ease: 'power2.in', onComplete: () => v.remove() }); }; f.addEventListener('change', dai); f.addEventListener('submit', (e) => e.preventDefault()); dai();
}
function sceltaHotel() {
  const g = $('#colori'), i = $('#hotelI'), n = $('#hotelN'), inp = $('#timbro'), usa = ['limone', 'lavanda', 'pompelmo', 'rosmarino', 'avena']; g.innerHTML = usa.map((k, j) => `<button type="button" role="radio" aria-checked="${!j}" tabindex="${j ? -1 : 0}" aria-label="${SAPONI[k].nome}" data-k="${k}"><img src="media/${k}.webp" alt="" loading="lazy" width="58" height="88"></button>`).join(''); const bs = $$('button', g);
  const va = (b, fo) => { bs.forEach((x) => { x.setAttribute('aria-checked', String(x === b)); x.tabIndex = x === b ? 0 : -1; }); i.src = `media/${b.dataset.k}.webp`; if (fo) b.focus(); if (!quieto) gsap.fromTo('#hotelP', { scale: .94, rotate: 2 }, { scale: 1, rotate: 0, duration: .7, ease: 'elastic.out(1,.55)' }); };
  g.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) va(b); }); g.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); va(bs[(bs.indexOf(document.activeElement) + d + bs.length) % bs.length], true); } });
  const scr = () => { const t = inp.value.trim() || 'Il tuo nome'; n.textContent = t; n.style.fontSize = `${Math.min(13.5, 112 / Math.max(5, t.length))}cqw`; }; inp.addEventListener('input', () => { scr(); if (!quieto) gsap.fromTo(n, { scale: 1.06 }, { scale: 1, duration: .25 }); }); scr();
}
$('#cosa').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; $$('#cosa button').forEach((x) => x.setAttribute('aria-expanded', String(x === b && x.getAttribute('aria-expanded') !== 'true'))); });

function passaggi() { // bolle del colore nuovo che salgono e coprono
  $$('.prova, .nascono, .pelle, .ricariche, .hotel, .piede').forEach((s, j) => { const d = document.createElement('div'); d.className = 'sale'; d.setAttribute('aria-hidden', 'true'); const n = stretto() ? 8 : 13, o = []; for (let i = 0; i < n; i++) { const r = Math.abs(Math.sin((i + 1) * 78.2 + j * 9.7)) % 1, z = 11 + r * 13, b = document.createElement('i'); const v = stretto() ? z * 1.9 : z; Object.assign(b.style, { left: `${(i + .5) / n * 100}%`, width: `${v}vw`, height: `${v}vw`, top: `${v * .3}vw` }); d.append(b); o.push([b, r]); } for (let i = 0; i < (stretto() ? 4 : 8); i++) { const r = Math.abs(Math.sin(i * 31.7 + j * 5.3)), b = document.createElement('i'), v = (1.2 + r * 3) * (stretto() ? 2 : 1); Object.assign(b.style, { left: `${(i * 38.2 + 7 + r * 9 + j * 11) % 100}%`, width: `${v}vw`, height: `${v}vw`, top: 0 }); d.append(b); o.push([b, 2 + (r * 7.31) % 1]); } s.prepend(d);
    progress(s, (p) => { const q = p.progress ?? p; o.forEach(([b, r]) => { b.style.transform = `translate(-50%, -50%) translateY(${r >= 2 ? lerp(6, -4 - 26 * (r - 2), q) : lerp(4.5 + r * 2, -2 - r * 5, q)}vw)`; }); }, { start: 'top bottom', end: 'top 15%' }); });
  gsap.fromTo('#labI', { yPercent: -6 }, { yPercent: 5, ease: 'none', scrollTrigger: { trigger: '#lab', start: 'top bottom', end: 'bottom top', scrub: true } });
  gsap.from('.lab__t', { xPercent: -30, opacity: 0, scrollTrigger: { trigger: '.lab__t', start: 'top 96%', end: 'top 62%', scrub: true } });
  gsap.fromTo('.ricariche__i img', { xPercent: -14, rotate: -5 }, { xPercent: 0, rotate: 0, ease: 'none', scrollTrigger: { trigger: '#ricariche', start: 'top 85%', end: 'top 5%', scrub: true } });
  gsap.fromTo('#hotelP', { xPercent: 26, rotate: 14 }, { xPercent: 0, rotate: 0, ease: 'none', scrollTrigger: { trigger: '#hotel', start: 'top 85%', end: 'top 10%', scrub: true } });
  $$('.pelle__t, .ricariche__t, .hotel__t, .hotel__d, .piede__g > *').forEach((e) => gsap.from([...e.children].filter((c) => !c.matches('.bt')), { y: 46, opacity: 0, duration: .8, stagger: .07, ease: 'power3.out', scrollTrigger: { trigger: e, start: 'top 82%' } }));
  $$('#menuL a').forEach((a) => { const s = $(a.hash === '#saponi' ? '#viaggio' : a.hash); ScrollTrigger.create({ trigger: s, start: 'top 50%', end: 'bottom 50%', onToggle: (e) => (e.isActive ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')) }); });
}
async function via() {
  let B1, B2; if (!quieto) try { B1 = new Bolle($('#bolle')); B2 = new Bolle($('#bolle2')); } catch (e) { quieto = true; }
  sceltaPelle(); sceltaHotel(); await Promise.all(chiavi.map(async (k) => { const i = new Image(); i.src = `media/${k}.webp`; await i.decode().catch(() => 0); imgs[k] = i; })); aggiornaMix(); await document.fonts.ready.catch(() => 0);
  if (quieto) { root.classList.add('quieto'); const s = document.createElement('div'); s.className = 'scelte'; s.innerHTML = chiavi.map((k) => `<button class="bt chiaro" type="button" data-p="${k}">${SAPONI[k].nome}</button>`).join(''); $('.prova__t').append(s); s.addEventListener('click', (e) => { const b = e.target.closest('[data-p]'); if (b) aggiungi(b.dataset.p); }); $('#provaT').textContent = 'Scegli tre profumi'; $('.prova__t p').textContent = 'Diventano gli strati del tuo sapone.'; nascono(); root.classList.remove('is-boot'); return; }
  smoothScroll(); await B1.carica(NOMI); viaggio(B1); nascono(); passaggi(); root.classList.remove('is-boot'); ScrollTrigger.refresh(); B2.carica(NOMI).then(() => prova(B2)); if (location.hash) setTimeout(() => $(location.hash)?.scrollIntoView(), 200);
}
via();
