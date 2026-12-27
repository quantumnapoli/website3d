// Nerofumo. La pagina segue la luce: fumo, vetri, diaframma, strada, bacinella, provino.
import { gsap, ScrollTrigger, ridotto, telefono, dito, clamp, lerp, tratto, segui, ciclo, scorri, vaiA, progresso, quandoVicino, mentreVisibile, avvia, foto } from './_shared/engine/film/index.js';
import * as V from './viaggio.js';
import * as Mi from './mirino.js';
import './provino.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], html = document.documentElement;
scorri();

/* ---------- la ripresa ---------- */
const palco = $('.palco'), viaggio = $('#viaggio'), cRipresa = $('#ripresa'), cMirino = $('#mirino');
const qV = V.crea(cRipresa), webgl = qV.ok; let qM = null;
if (!webgl) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'fermo.css'; document.head.append(l); }
const lente = () => { const [x, y] = V.lente(); html.style.setProperty('--lx', x * 100 + '%'); html.style.setProperty('--ly', y * 100 + '%'); }; lente();
let s = 0, mostrato = -1;
progresso(viaggio, (p) => { s = p * V.T.fine; });
const passi = { cima: $('#p-cima'), vetri: $('#p-vetri'), diaframma: $('#p-diaframma'), scatta: $('#p-scatta') }, h1 = $('h1'), invito = $('.invito'), pezzi = $$('.pezzi li'), lati = $$('.lato'), corpo = $('.corpo');
const mostra = (el, k, y = 0) => { el.style.visibility = k > 0.002 ? 'visible' : 'hidden'; el.style.opacity = k; if (y !== null) el.style.transform = y ? `translateY(${y}px)` : ''; };

function testi() {
  const T = V.T, H = innerHeight;
  const a = 1 - tratto(s, 0.12, 0.5); mostra(h1, a, ridotto ? 0 : -s * H * 0.22); mostra(invito, 1 - tratto(s, 0.03, 0.25)); passi.cima.style.visibility = a > 0 ? 'visible' : 'hidden';
  const b = tratto(s, T.lente - 0.1, T.lente + 0.12) * (1 - tratto(s, T.vetri - 0.02, T.vetri + 0.2)); mostra(passi.vetri, b); if (b > 0) didascalie(); // le misure sono del fotogramma prima: non si vede
  const c = tratto(s, T.dentro - 0.1, T.dentro) * (1 - tratto(s, T.fuori[0] - 0.02, T.fuori[0] + 0.14)); mostra(passi.diaframma, c); const l = s < 3.98 ? 0 : 1; lati.forEach((x, i) => x.classList.toggle('vivo', i === l));
  const d = tratto(s, ...T.fascia), e = d * d * (3 - 2 * d); V.st.basso = e; passi.scatta.style.opacity = s > T.fuori[1] - 0.02 ? 1 : 0; passi.scatta.style.pointerEvents = d > 0.6 ? 'auto' : 'none'; corpo.style.translate = `0 ${(1 - e) * 100}%`; $('#quadro').style.opacity = e; Mi.m.attivo = d > 0.9;
}
/** Le didascalie stanno sotto il loro pezzo; sul telefono si vede solo quella del pezzo inquadrato. */
function didascalie() {
  const g = V.misure; if (g.v) { let k = 0, m = 9; pezzi.forEach((p, i) => { const d = Math.abs(+p.style.getPropertyValue('--x') - g.cx); if (d < m) { m = d; k = i; } }); pezzi.forEach((p, i) => p.classList.toggle('vivo', g.arrivo > 0.9 && i === k)); return; }
  const f = V.fronte(s); pezzi.forEach((p) => { const x = +p.style.getPropertyValue('--x'); p.style.setProperty('--px', g.len.x + x * g.len.w); p.style.setProperty('--py', g.len.y + 0.735 * g.len.h); p.classList.toggle('vivo', g.arrivo > 0.93 && f > x + 0.02); });
}
// col tasto Tab si entra nel mirino da qualunque punto: la pagina ci arriva da sola
if (webgl) passi.scatta.addEventListener('focusin', () => { if (s < V.T.fascia[1]) vaiA($('#scatta')); });
let W = 0, H = 0;
function misura() { const r = palco.getBoundingClientRect(); if (telefono && W === innerWidth && Math.abs(r.height - H) < 90 && H) return; W = innerWidth; H = r.height || innerHeight; V.misura(W, H); Mi.misura(); lente(); mostrato = -1; }
if (webgl) {
  misura(); addEventListener('resize', misura); V.mano(palco);
  const L = Mi.riquadro();
  ciclo((dt) => {
    if (palco.getBoundingClientRect().bottom < -60) { Mi.m.attivo = false; return; }
    const m = Mi.m, r = Mi.riquadro(); V.st.s = s; V.st.tx = clamp((m.x - r.w / 2 - 0.006) / (1 - r.w - 0.012)); void L;
    if (s !== mostrato) { testi(); mostrato = s; }
    V.regia(); const pronto = qM && qM.pronto, sul = pronto && s >= V.T.fuori[1] - 0.004; cMirino.style.visibility = sul ? 'visible' : 'hidden'; cRipresa.style.visibility = sul ? 'hidden' : 'visible'; qV.spento = sul; if (qM) qM.spento = !(sul || (qM.scalda = (qM.scalda || 0) - 1) > 0);
    if (sul) Mi.passo(dt, V.st.basso); else if (s < V.T.fuori[1] - 0.6 && m.modo === 'vasca') Mi.torna();
  });
} else { let qui = false; mentreVisibile(passi.scatta, { entra: () => { qui = true; }, esce: () => { qui = false; } }); ciclo((dt) => { if (qui) Mi.passoFermo(dt); }); }

/* ---------- le notti: la pellicola avanza con lo scroll ---------- */
const notti = $('#notti'), striscia = $('.striscia'), foto_ = $$('#notti figure img'); const piatto = () => innerWidth <= 760 || innerWidth / innerHeight < 1.05;
const lunga = () => { notti.style.height = ''; if (piatto() || !webgl) { striscia.style.transform = ''; return; } notti.style.height = striscia.scrollWidth - innerWidth + innerHeight + 'px'; };
lunga(); ScrollTrigger.addEventListener('refreshInit', lunga);
progresso(notti, (p) => { if (piatto() || !webgl) return; striscia.style.transform = `translate3d(${-p * (striscia.scrollWidth - innerWidth)}px,0,0)`; espone(); });
/** Ogni foto è al buio finché non entra: la luce le arriva da destra a sinistra. */
function espone() { foto_.forEach((f) => { const r = f.getBoundingClientRect(); if (r.left > innerWidth * 1.3 || r.right < 0) return; f.style.setProperty('--luce', ridotto ? 1 : clamp(0.16 + 1.15 * tratto((innerWidth - r.left) / Math.min(r.width, innerWidth), 0.12, 0.6))); }); }

/* ---------- i comandi: una luce che segue le dita ---------- */
{
  const COMANDI = [
    { n: 'Leva', t: 'Un colpo di pollice e la pellicola avanza di una foto.', x: 76.5, y: 36.5, w: 15, h: 17, r: 11 },
    { n: 'Pulsante', t: 'Ha la filettatura per il cavetto: nei tempi lunghi non la tocchi.', x: 61, y: 38.2, w: 7, h: 12, r: 6.5 },
    { n: 'Tempi', t: 'Conti gli scatti dal punto rosso, senza guardare.', x: 49.7, y: 37.7, w: 11.5, h: 19, r: 9 },
    { n: 'Messa a fuoco', t: 'L’anello vicino al corpo. Mezzo giro, dal tavolino all’infinito.', x: 53.7, y: 59, w: 24, h: 9, r: 13 },
    { n: 'Diaframma', t: 'L’anello più avanti. È zigrinato a rombi: lo trovi anche con i guanti.', x: 53.7, y: 70, w: 24, h: 10, r: 13 },
    { n: 'Slitta', t: 'Per il flash, quando la luce proprio non c’è.', x: 38.8, y: 36, w: 10, h: 16, r: 7.5 },
    { n: 'Manovella', t: 'A fine rullino la sollevi e giri: la pellicola rientra.', x: 26, y: 38.5, w: 12, h: 20, r: 9.5 },
  ];
  const banco = $('.banco'), detto = $('#comando'); let ora = -1, visto = false, toccato = false, giro = 0, lx = 60, ly = 38, lr = 0, mx = 76, my = 36, mr = 11, libero = 0;
  const dico = (k) => { if (k === ora) return; ora = k; const c = COMANDI[k]; detto.innerHTML = `<b>${c.n}</b>${c.t}`; detto.setAttribute('aria-live', toccato ? 'polite' : 'off'); };
  const punta = (k) => { const c = COMANDI[k]; mx = c.x; my = c.y; mr = c.r; dico(k); };
  COMANDI.forEach((c, k) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', c.n); b.style.cssText = `left:${c.x}%;top:${c.y}%;width:${c.w}%;height:${c.h}%`; banco.append(b); const su = () => { toccato = true; libero = 0; punta(k); }; b.addEventListener('focus', su); b.addEventListener('click', su); b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') su(); }); });
  $('#comandi').addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse' || piatto()) return; toccato = true; if (e.target.closest('.banco button')) return; const r = banco.getBoundingClientRect(); mx = ((e.clientX - r.left) / r.width) * 100; my = ((e.clientY - r.top) / r.height) * 100; mr = 9; });
  mentreVisibile($('#comandi'), { entra: () => { visto = true; }, esce: () => { visto = false; toccato = false; } }); punta(0);
  ciclo((dt) => { if (!visto) return; if (!toccato && !ridotto) { giro += dt; if (giro > 2.6) { giro = 0; punta((ora + 1) % COMANDI.length); } } lx = segui(lx, mx, 7, dt); ly = segui(ly, my, 7, dt); lr = segui(lr, mr * 2.2, 5, dt); banco.style.setProperty('--lx', lx.toFixed(2)); banco.style.setProperty('--ly', ly.toFixed(2)); banco.style.setProperty('--lr', lr.toFixed(2)); });
}

/* ---------- il rullino: la ripresa arretra lungo la pellicola, una mossa alla volta ---------- */
{
  const im = $('#rullino img'), mosse = $$('#rullino li');
  progresso($('#rullino'), (p) => {
    if (piatto()) { im.style.transform = ''; return; }
    im.style.transform = ridotto ? '' : `scale(${(1.55 - 0.55 * (1 - (1 - tratto(p, 0, 0.86)) ** 2)).toFixed(4)})`;
    mosse.forEach((l, i) => l.classList.toggle('fatta', p > 0.04 + i * 0.2));
  });
}

/* ---------- avviso ---------- */
$('#modulo').addEventListener('submit', (e) => { e.preventDefault(); const m = $('#mail'), ok = m.value.trim() && m.checkValidity(); m.setAttribute('aria-invalid', !ok); $('#esito').textContent = ok ? 'È una prova: non abbiamo inviato né salvato niente.' : 'Controlla l’indirizzo email.'; if (!ok) m.focus(); });

/* ---------- testata ---------- */
const zone = $$('main > section'), voci = $$('.testa nav a'); let attuale = '';
function tono() {
  let t = 'bianco', id = ''; for (const z of zone) { const r = z.getBoundingClientRect(); if (r.top <= 34 && r.bottom > 34) t = z.dataset.tono; if (r.top <= innerHeight * 0.5 && r.bottom > innerHeight * 0.5) id = z.id; }
  if (!id && viaggio.getBoundingClientRect().bottom > innerHeight * 0.5) id = s > V.T.fuori[1] - 0.2 ? 'scatta' : s > V.T.dentro - 0.2 ? 'diaframma' : s > V.T.lente - 0.1 ? 'vetri' : 'cima';
  html.style.setProperty('--inchiostro', t === 'nero' ? '#0a0706' : html.classList.contains('in-rosso') && (id === 'scatta') ? '#ffd6cc' : '#efebe4'); if (id !== attuale) { attuale = id; voci.forEach((a) => a.toggleAttribute('aria-current', a.hash === '#' + id)); }
}
addEventListener('scroll', tono, { passive: true });
// fuori dalla ripresa la testata si toglie mentre si scende e torna appena si risale
let ieri = 0; addEventListener('scroll', () => { const y = scrollY, d = y - ieri; if (Math.abs(d) < 4) return; ieri = y; $('.testa').classList.toggle('via', d > 0 && viaggio.getBoundingClientRect().bottom < innerHeight * 0.9 && !html.classList.contains('aperto')); }, { passive: true }); new MutationObserver(tono).observe(html, { attributeFilter: ['class'] });
const apri = $('.apri'), chiudi = () => { html.classList.remove('aperto'); apri.setAttribute('aria-expanded', false); apri.textContent = 'Menu'; };
apri.addEventListener('click', () => { const si = html.classList.toggle('aperto'); apri.setAttribute('aria-expanded', si); apri.textContent = si ? 'Chiudi' : 'Menu'; });
$('#voci').addEventListener('click', (e) => { if (e.target.closest('a')) chiudi(); }); addEventListener('keydown', (e) => { if (e.key === 'Escape') chiudi(); });

/* ---------- avvio ---------- */
Mi.gesti();
await avvia(webgl ? [V.fumo.pronta, qV.pronta] : [], { avanza: (k) => $('#attesa').style.setProperty('--k', k) });
tono();
if (webgl) {
  if (ridotto) { V.fumo.vai(1); qV.set('nitida', 1); } else {
    // il fumo si dirada: veloce finché si riconosce la macchina, poi con calma
    const f = { p: 0.1, n: 0 }; V.fumo.vai(f.p, true); gsap.timeline().to(f, { p: 0.5, duration: 1.5, ease: 'power1.inOut', onUpdate: () => V.fumo.vai(f.p) }).to(f, { p: 1, duration: 3.6, ease: 'power1.out', onUpdate: () => V.fumo.vai(f.p) }).to(f, { n: 1, duration: 1.1, ease: 'none', onUpdate: () => qV.set('nitida', f.n) }, '-=.25');
    gsap.fromTo([h1, invito], { opacity: 0 }, { opacity: 1, duration: 1.1, stagger: 0.25, ease: 'power1.out', onUpdate: () => { if (s > 0.05) mostrato = -1; } });
  }
  await V.carica(); quandoVicino(viaggio, async () => { qM = Mi.crea(cMirino); qM.pronto = false; await qM.pronta; qM.scalda = 3; qM.pronto = true; });
}
