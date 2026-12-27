// MONTEZUCCHERO: una torta per schermata, il fondo cambia colore, una riga netta scopre la torta dopo.
import { gsap, ScrollTrigger, smoothScroll, createPointer, isMobile, reducedMotion, clamp, span } from './_shared/engine/flat/index.js';
import { CREME, SOPRA, DENTRO, foto, sulbordo, calcola } from './dati.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], root = document.documentElement;
const fermo = reducedMotion || new URLSearchParams(location.search).has('fermo'), molle = (x) => x * x * (3 - 2 * x);
if (fermo) root.classList.add('fermo');
const lenis = fermo ? null : smoothScroll(), P = createPointer();
const vaiA = (y, d = 1.4) => (lenis ? lenis.scrollTo(y, { duration: d, force: true }) : scrollTo({ top: y }));

/* ───────── le torte ───────── */
const schermi = $$('.schermo'), palco = $('#palco'), aperta = $('#aperta'), N = schermi.length;
const F = schermi.map((s) => s.dataset.f), I = schermi.map((s) => s.dataset.i);
if (fermo) {
  // ferme: la prima resta intera, la seconda mostra il taglio
  const due = aperta.cloneNode(true); due.removeAttribute('id'); $('.davanti', due).remove(); $('.dietro', due).alt = ''; $('.sez', aperta).remove(); $('.davanti', aperta).remove();
  schermi[0].append(aperta); schermi[1].append(due); schermi.forEach((s, i) => { s.style.setProperty('--sf', F[i]); s.style.setProperty('--si', I[i]); }); root.classList.remove('is-boot');
} else {
  // passo: posizione nella sequenza. Ogni schermata sta ferma un po', poi passa alla successiva
  const FERMA = 0.55, PASSA = 0.9, TOT = N * FERMA + (N - 1) * PASSA, st = { u: 0, v: 0, e: 0 }, sez = $('#torte'), taglio = $('.taglio'), davanti = $('.davanti'), sezione = $('.sez');
  const mix = gsap.utils.interpolate, colori = F.slice(1).map((c, i) => mix(F[i], c)), pezzi = schermi.map((s) => $('.pezzo', s)), masch = schermi.map((s) => $('.torta', s)), testi = schermi.map((s) => $('.testo', s));
  // bianco o scuro, quello che si legge meglio sul fondo di quel momento
  const leggibile = (c) => { const [r, g, b] = gsap.utils.splitColor(c).map((v) => { v /= 255; return v <= 0.04 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }), L = 0.2126 * r + 0.7152 * g + 0.0722 * b; return 1.05 / (L + 0.05) > (L + 0.05) / 0.066 ? '#ffffff' : '#25143f'; };
  const yDi = (i) => sez.offsetTop + ((i * (FERMA + PASSA) + FERMA * 0.5) / TOT) * (sez.offsetHeight - innerHeight);
  const taglia = (e, su, giu) => { const c = su <= 0 && giu <= 0 ? 'none' : `inset(${(su * 100).toFixed(2)}% 0 ${(giu * 100).toFixed(2)}% 0)`; if (e._c !== c) { e._c = c; e.style.clipPath = c; } }, acceso = (e, v) => { if (e._v !== v) { e._v = v; e.style.visibility = v ? 'visible' : 'hidden'; } };
  let ultimo = ''; const SU = 14;
  function quadro(dt) {
    st.v += (st.u - st.v) * Math.min(1, dt * (isMobile ? 16 : 11)); if (Math.abs(st.u - st.v) < 0.0003) st.v = st.u;
    const s = st.v * TOT, k = Math.min(N - 1, Math.floor(s / (FERMA + PASSA))), q = k === N - 1 ? 0 : clamp((s - k * (FERMA + PASSA) - FERMA) / PASSA), p = molle(q), f = `${s.toFixed(4)}|${P.sx.toFixed(3)}|${P.sy.toFixed(3)}|${st.e.toFixed(3)}`;
    if (f === ultimo) return; ultimo = f;
    if (k < N - 1) { palco.style.setProperty('--f', colori[k](molle(clamp((p - 0.12) / 0.76)))); } else palco.style.setProperty('--f', F[k]);
    const ink = leggibile(k < N - 1 ? colori[k](molle(clamp((p - 0.12) / 0.76))) : F[k]); if (ink !== st.ink) { st.ink = ink; palco.style.setProperty('--i', ink); }
    const px = P.sx * -9, py = P.sy * -5;
    schermi.forEach((e, i) => {
      const ora = i === k, poi = i === k + 1 && p > 0; acceso(e, ora || poi); e.classList.toggle('vivo', ora ? p < 0.5 : poi && p >= 0.5); if (!ora && !poi) return; e.style.color = I[i];
      // i testi non si incrociano mai: il vecchio esce prima che la riga lo tocchi, il nuovo entra dopo
      const o = ora ? 1 - clamp(p / 0.22) : clamp((p - 0.74) / 0.26); testi[i].style.opacity = o.toFixed(3); testi[i].style.visibility = o < 0.01 ? 'hidden' : 'visible'; testi[i].style.transform = `translate3d(0, ${((ora ? -1 : 1) * (1 - o) * 14).toFixed(1)}px, 0)`;
      if (masch[i]) taglia(masch[i], ora ? 0 : 1 - p, ora ? p : 0);
      if (pezzi[i]) { const vita = (s - i * (FERMA + PASSA)) / FERMA; pezzi[i].style.transform = `translate3d(${px.toFixed(1)}px, ${(py + (poi ? (1 - p) * 60 : -p * SU)).toFixed(1)}px, 0) scale(${(1 + 0.03 * clamp(vita, -1, 2)).toFixed(4)})`; }
    });
    // la prima torta resta in scena e si apre: la metà davanti scivola via di lato
    const via = k === 0 ? 0 : k === 1 ? p : 1; acceso(aperta, via < 1); if (via >= 1) return;
    taglia(aperta, 1 - st.e, via); const m = k === 0 ? p : 1, W = palco.clientWidth, r = taglio.offsetWidth; davanti.style.transform = `translate3d(${(m * (W * 0.42 + r * 0.55)).toFixed(1)}px, 0, 0)`; acceso(davanti, m < 1); acceso(sezione, m > 0);
    taglio.style.transform = `translate3d(${px.toFixed(1)}px, ${(py - via * SU + (1 - st.e) * 50).toFixed(1)}px, 0) scale(${(1 + 0.035 * clamp(s / 2)).toFixed(4)})`;
  }
  ScrollTrigger.create({ trigger: sez, start: 'top top', end: 'bottom bottom', onUpdate: (t) => { st.u = t.progress; }, onRefresh: (t) => { st.u = t.progress; } }); st.v = st.u;
  let vista = true; new IntersectionObserver(([e]) => { vista = e.isIntersecting; }).observe(palco);
  let t0 = performance.now(); gsap.ticker.add(() => { const n = performance.now(), dt = Math.min(0.05, (n - t0) / 1000); t0 = n; if (vista) quadro(dt); });
  addEventListener('resize', () => { ultimo = ''; });
  $('#vaiTorte').addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); vaiA(yDi(1), 1.8); }, true);
  Promise.all([document.fonts.ready, $('.dietro').decode().catch(() => {})]).then(() => { root.classList.remove('is-boot'); gsap.to(st, { e: 1, duration: 1.3, ease: 'power3.inOut' }); gsap.from('.schermo:first-of-type .testo > *', { y: 18, opacity: 0, duration: 0.9, ease: 'power3.out', stagger: 0.09, delay: 0.7 }); });
  if (location.hostname === '127.0.0.1') window.__S = { yDi: (g) => sez.offsetTop + (g / (N - 1)) * (sez.offsetHeight - innerHeight), st };
}

/* ───────── componi ───────── */
const mia = { piani: 2, persone: 24, crema: 'panna', sopra: 'macaron' }, trova = (l, id) => l.find((x) => x.id === id), sopra = () => trova(SOPRA[mia.piani], mia.sopra) || SOPRA[mia.piani][0];
const voci = (box, nome, l) => { $(box).innerHTML = l.map((v) => `<label class="op"><input type="radio" name="${nome}" value="${v.id}" ${String(nome === 'sopra' ? sopra().id : mia[nome]) === String(v.id) ? 'checked' : ''}><span>${v.nome}</span></label>`).join(''); };
const banco = $('#banco'), num = { v: 32 }; let mostrata = '', vista = false, giro = 0;
async function mostra() {
  const b = sopra().foto, src = foto(b, mia.crema), io = ++giro, d = calcola(mia.piani, mia.persone).d[0], scala = 0.86 + (0.14 * (d - 16)) / 24, vecchio = banco.lastElementChild;
  if (src === mostrata) { if (vecchio) vecchio.firstChild.style.transform = `scale(${scala})`; return; }
  const im = new Image(); im.src = src; im.alt = ''; await im.decode().catch(() => {}); if (io !== giro) return; mostrata = src;
  const e = document.createElement('div'), bassa = mia.piani === 1; e.className = 'strato'; e.innerHTML = `<div class="${bassa ? 'bassa' : ''}"><i class="ombra"></i></div>`; e.firstChild.append(im); e.firstChild.style.transform = `scale(${scala})`; banco.append(e);
  if (fermo) { if (vecchio) vecchio.remove(); return; }
  // stessa riga netta delle torte: il nuovo sale da sotto, il vecchio si ritira
  const w = { p: 0 }; gsap.to(w, { p: 1, duration: vecchio ? 0.95 : 1.2, ease: 'power3.inOut', onUpdate: () => { e.style.clipPath = w.p < 1 ? `inset(${((1 - w.p) * 100).toFixed(2)}% 0 0 0)` : 'none'; if (vecchio) vecchio.style.clipPath = `inset(0 0 ${(w.p * 100).toFixed(2)}% 0)`; }, onComplete: () => { while (banco.firstElementChild && banco.firstElementChild !== e && e.parentNode) banco.firstElementChild.remove(); } });
  e.style.clipPath = 'inset(100% 0 0 0)';
}
function aggiorna(prima) {
  const m = calcola(mia.piani, mia.persone), cr = trova(CREME, mia.crema), s = sopra(), piani = mia.piani === 1 ? 'Un piano' : `${['', '', 'Due', 'Tre'][mia.piani]} piani`, cm = `${piani} da ${m.d.join(', ').replace(/, (\d+)$/, ' e $1')} cm`, fuori = `crema ${mia.crema === 'panna' ? 'alla panna' : `al ${cr.nome.toLowerCase()}`}, ${sulbordo(s.foto, mia.crema)}, ${s.testo}`;
  if (fermo || prima) { $('#componi').style.setProperty('--f', cr.f); $('#componi').style.setProperty('--i', cr.i); } else gsap.to('#componi', { '--f': cr.f, '--i': cr.i, duration: 0.95, ease: 'power2.inOut', overwrite: 'auto' });
  $('#personeN').textContent = mia.persone; $('#persone').setAttribute('aria-valuetext', `${mia.persone} persone`);
  gsap.to(num, { v: m.n, duration: fermo || prima ? 0 : 0.5, overwrite: true, onUpdate: () => { $('#porzioni').textContent = Math.round(num.v); } });
  $('#riassunto').textContent = m.basta ? `${cm}: ${fuori}.` : mia.piani < 3 ? `Per ${mia.persone} persone ${mia.piani === 1 ? 'un piano non basta' : 'due piani non bastano'}. Aggiungi un piano.` : `${cm}. Le altre ${mia.persone - m.n} porzioni arrivano già tagliate, in vassoio.`;
  $('#tua').textContent = `${cm}, ${m.n} porzioni: ${fuori}.`; $('#scatola').src = foto(s.foto, mia.crema); if (vista) mostra(); minimo();
}
voci('#gPiani', 'piani', [1, 2, 3].map((id) => ({ id, nome: id }))); voci('#gCrema', 'crema', CREME); voci('#gSopra', 'sopra', SOPRA[mia.piani]);
$('#scelte').addEventListener('change', (e) => { const n = e.target.name; if (!(n in mia)) return; mia[n] = n === 'piani' ? +e.target.value : e.target.value; if (n === 'piani') voci('#gSopra', 'sopra', SOPRA[mia.piani]); aggiorna(); });
$('#persone').addEventListener('input', (e) => { mia.persone = +e.target.value; aggiorna(); });
new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); vista = true; mostra(); } }, { rootMargin: '0px 0px -30% 0px' }).observe(banco);

/* ───────── ordina ───────── */
function minimo() {
  const giorni = $('#festa').value === 'Matrimonio' || mia.persone > 60 ? 30 : 7, g = $('#giorno'), d = new Date(); d.setDate(d.getDate() + giorni); g.min = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; if (!g.value || g.value < g.min) g.value = g.min;
  $('#nota').textContent = `${giorni === 30 ? 'Matrimoni e torte sopra le 60 porzioni: un mese prima.' : 'Basta una settimana di anticipo.'} Contiene ${trova(DENTRO, $('#dentro').value).all}.`; return giorni;
}
$('#dentro').innerHTML = DENTRO.map((x) => `<option value="${x.id}">${x.nome}</option>`).join(''); ['#festa', '#dentro'].forEach((s) => $(s).addEventListener('change', minimo));
$('#ordine').addEventListener('submit', (e) => {
  e.preventDefault(); const g = $('#giorno'), chi = $('#chi'), esito = $('#esito'), dOk = g.value && g.value >= g.min, nOk = chi.value.trim().length > 1; g.setAttribute('aria-invalid', !dOk); chi.setAttribute('aria-invalid', !nOk);
  if (!dOk) { esito.textContent = `Ci servono almeno ${minimo()} giorni: scegli una data più avanti.`; g.focus(); return; } if (!nOk) { esito.textContent = 'Scrivi il nome di chi viene a ritirarla.'; chi.focus(); return; }
  const d = new Date(`${g.value}T12:00`).toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' }); esito.textContent = `${chi.value.trim()}, la torta sarebbe pronta ${d} alle ${$('#ora').value}. È una prova: non abbiamo inviato niente.`;
});
aggiorna(true);
if (!fermo) gsap.fromTo('.tua img', { clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0% 0 0 0)', duration: 1.2, ease: 'power3.inOut', scrollTrigger: { trigger: '.tua', start: 'top 55%' } });
addEventListener('load', () => ScrollTrigger.refresh());
