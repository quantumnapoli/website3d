// NEROBOSCO — regia della pagina
import { gsap, ScrollTrigger, smoothScroll, createPointer, reducedMotion, clamp, span, lerp, ease } from './_shared/engine/flat/index.js';
import { carica, tela, fig, Buio, sequenza } from './luce.js';
import { percorso, FINE } from './percorso.js';
import { cerca } from './cerca.js';
import { SPECIE, MESI, PRODOTTI, nelMese } from './dati.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], root = document.documentElement;
const fermo = reducedMotion || new URLSearchParams(location.search).has('fermo'), piedi = () => innerWidth <= 760 || innerWidth / innerHeight < .95, mob = piedi();
const lenis = fermo ? null : smoothScroll(), punta = createPointer({ smooth: .1 });
if (fermo) root.classList.add('fermo');
const oggi = new Date(), ORA = oggi.getMonth(), maiusc = (s) => s[0].toUpperCase() + s.slice(1);
const visibile = (el, fn, m = '20%') => new IntersectionObserver((v) => v.forEach((e) => fn(e.isIntersecting)), { rootMargin: m }).observe(el);

/* ---------- menu ---------- */
const testa = $('#testa'), apri = $('.apri');
const chiudi = () => { testa.classList.remove('aperta'); apri.setAttribute('aria-expanded', 'false'); lenis?.start(); };
apri.addEventListener('click', () => { const a = testa.classList.toggle('aperta'); apri.setAttribute('aria-expanded', a); a ? lenis?.stop() : lenis?.start(); });
$$('#menu a').forEach((a) => a.addEventListener('click', () => { const era = testa.classList.contains('aperta'); chiudi(); if (era) lenis?.scrollTo(a.getAttribute('href'), { duration: 1.6 }); }));
addEventListener('keydown', (e) => { if (e.key === 'Escape' && testa.classList.contains('aperta')) { chiudi(); apri.focus(); } });

/* ---------- percorso ---------- */
const scena = await percorso({ cv: $('#tela'), punta, mob, fermo, piedi });
const sez = $('#inizio'), apre = $('#apre'), strati = $$('.strato').map((el) => ({ el, u: el.dataset.u.split(' ').map(Number) }));
let u = 0, uv = 0, inVista = true, tempo = 0;
if (fermo) {
  const cv = $('#tela'), palco = $('.palco'); scena.disegna(0, 0);
  const posa = (v, dopo) => { scena.disegna(v, 0); const i = document.createElement('img'); i.src = cv.toDataURL('image/webp', .8); i.alt = ''; i.className = 'fissa'; dopo.after(i); return i; };
  posa(3.85, strati[2].el); posa(6.1, strati[3].el); scena.disegna(0, 0); palco.classList.add('pronto');
} else {
  visibile(sez, (v) => { inVista = v; });
  const righe = SplitTitolo($('#apre h1')); gsap.set(righe, { yPercent: 115 }); gsap.set('#apre p, .apre__b', { y: 30, opacity: 0 });
  requestAnimationFrame(() => { scena.entra(); gsap.to(righe, { yPercent: 0, duration: 1.1, ease: 'power4.out', stagger: .045, delay: .35 }); gsap.to('#apre p, .apre__b', { y: 0, opacity: 1, duration: .9, stagger: .12, delay: .85, ease: 'power3.out' }); });
  gsap.ticker.add((t, ms) => {
    tempo = t; u = clamp(scrollY / innerHeight, 0, FINE + 1.2); uv += (u - uv) * (1 - Math.exp(-ms / 70)); if (Math.abs(u - uv) < .0004) uv = u;
    if (!inVista) return; scena.disegna(Math.min(uv, FINE), t);
    const a = span(uv, .12, .62); apre.style.transform = `translate3d(0,${-uv * innerHeight * .62}px,0)`; apre.style.opacity = 1 - a; apre.style.visibility = a >= 1 ? 'hidden' : 'visible';
    for (const s of strati) { const i = ease(span(uv, s.u[0], s.u[0] + .22)), f = ease(span(uv, s.u[1] - .2, s.u[1])); s.el.style.opacity = i * (1 - f); s.el.style.transform = `translate3d(0,${(1 - i) * 90 - f * 90}px,0)`; s.el.style.visibility = i * (1 - f) > 0 ? 'visible' : 'hidden'; }
  });
}
function SplitTitolo(h) { const t = h.textContent; h.setAttribute('aria-label', t); h.innerHTML = [...t].map((c) => `<span class="lt" aria-hidden="true"><b>${c}</b></span>`).join(''); return $$('b', h); }

/* ---------- stagione ---------- */
{
  const svg = $('#archi'), mesi = $('#mesi'), GG = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334], ang = (m, g) => ((GG[m] + g - 1) / 365) * 360 - 90 - 15.5 * .98;
  const pt = (r, a) => [300 + r * Math.cos(a * Math.PI / 180), 300 + r * Math.sin(a * Math.PI / 180)].map((n) => n.toFixed(1)).join(' ');
  const arco = (r, a, b) => { if (b < a) b += 360; return `M${pt(r, a)}A${r} ${r} 0 ${b - a > 180 ? 1 : 0} 1 ${pt(r, b)}`; }, RA = [226, 210, 194, 178];
  svg.innerHTML = RA.map((r) => `<circle cx="300" cy="300" r="${r}"/>`).join('') + SPECIE.map((s, i) => `<path data-id="${s.id}" pathLength="1" d="${arco(RA[i], ang(...s.da), ang(s.a[0], s.a[1] + 1))}" stroke="${s.tinta}"/>`).join('') + '<path class="lancetta" d="M300 126V68"/>';
  mesi.innerHTML = MESI.map((m, i) => { const a = (i / 12) * 2 * Math.PI - Math.PI / 2; return `<button type="button" data-m="${i}" style="left:${50 + 45.4 * Math.cos(a)}%;top:${50 + 45.4 * Math.sin(a)}%" aria-label="${m}">${m.slice(0, 3)}</button>`; }).join('');
  let giro = null;
  const scegli = (m, anima = true) => {
    $$('button', mesi).forEach((b, i) => b.setAttribute('aria-pressed', i === m)); const ci = SPECIE.map((s) => [s, nelMese(s, m)]).filter(([, q]) => q);
    $('#mese').textContent = ci.length ? `${maiusc(MESI[m])}: ${ci.length === 1 ? 'uno è' : ci.length === 2 ? 'due sono' : ci.length === 3 ? 'tre sono' : 'quattro sono'} di stagione` : `${maiusc(MESI[m])}: nessuno è di stagione`;
    $('#elenco').innerHTML = ci.length ? ci.map(([s, q]) => `<li style="--tinta:${s.tinta}"><img src="media/t/${s.fetta}.webp" alt="" width="120" height="100"><div><h3>${s.nome}</h3><p><i>${s.latino}</i> ${s.periodo}${q === 'tutto' ? '' : `, quindi ${MESI[m]} solo ${q}`}</p></div></li>`).join('') : `<li class="vuoto"><div><h3>Tartufi freschi di nuovo da maggio</h3><p>In questo mese non si raccoglie nessuna delle nostre quattro specie. Restano <a href="#prodotti">i prodotti in dispensa</a>.</p></div></li>`;
    $$('path[data-id]', svg).forEach((p) => p.classList.toggle('si', ci.some(([s]) => s.id === p.dataset.id)));
    const a = m * 30, da = giro ?? a, d = ((a - da) % 360 + 540) % 360 - 180; giro = da + d; const img = $('#fetta'), f = ci[0]?.[0].fetta || 'l1';
    if (fermo || !anima) { gsap.set('.lancetta', { rotation: giro, svgOrigin: '300 300' }); img.src = `media/t/${f}.webp`; }
    else { gsap.to('.lancetta', { rotation: giro, svgOrigin: '300 300', duration: .9, ease: 'power3.inOut' }); gsap.timeline().to(img, { scale: .2, rotation: '+=140', opacity: 0, duration: .32, ease: 'power2.in' }).add(() => { img.src = `media/t/${f}.webp`; }).to(img, { scale: 1, rotation: '+=100', opacity: ci.length ? 1 : .35, duration: .6, ease: 'back.out(1.5)' }); gsap.from('#elenco li', { x: 60, opacity: 0, stagger: .07, duration: .55, ease: 'power3.out' }); }
  };
  mesi.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) scegli(+b.dataset.m); }); scegli(ORA, false);
  if (!fermo) { gsap.from('#archi path[data-id]', { strokeDashoffset: 1, duration: 1.5, stagger: .14, ease: 'power2.inOut', scrollTrigger: { trigger: '#quadrante', start: 'top 72%' } }); gsap.from('#fetta', { yPercent: -160, rotation: -220, scrollTrigger: { trigger: '#stagione', start: 'top bottom', end: 'top 12%', scrub: .6 } }); gsap.from('#mesi button', { scale: 0, duration: .5, stagger: .04, ease: 'back.out(2)', scrollTrigger: { trigger: '#quadrante', start: 'top 72%' } }); }
}
const inStagione = (s) => { const q = nelMese(s, ORA), n = (ORA * 100) + oggi.getDate(), a = s.da[0] * 100 + s.da[1], b = s.a[0] * 100 + s.a[1], si = a <= b ? n >= a && n <= b : n >= a || n <= b; return si ? 'Adesso è il suo momento' : `Adesso no: si ricomincia il ${s.da[1] === 1 ? '1°' : s.da[1]} ${MESI[s.da[0]]}`; };

/* ---------- ricerca ---------- */
const gioco = await cerca({ fermo, piedi, mob, inStagione }); window.__posti = gioco.posti;
visibile($('#cerca'), (v) => { gioco.attivo = v || fermo; }, '0px'); gsap.ticker.add((t, ms) => gioco.disegna(Math.min(ms, 60) / 1000, fermo ? 0 : t));

/* ---------- prodotti ---------- */
{
  const rip = $('#ripiano'), dati = $('#dati'), sc = $('#scelte'), pr = $('#prodotti'); let a = 0, pos = 0;
  rip.innerHTML = PRODOTTI.map((p, i) => `<figure data-i="${i}"><img src="media/${p.id}.webp" alt="${p.alt}" draggable="false"></figure>`).join(''); sc.innerHTML = PRODOTTI.map((p, i) => `<button type="button" data-i="${i}">${p.nome}</button>`).join('');
  const fg = $$('figure', rip), N = PRODOTTI.length, st = { p: 0 };
  const metti = () => fg.forEach((f, i) => { let d = i - st.p; d = ((d % N) + N + N / 2) % N - N / 2; const k = Math.abs(d), v = piedi(), W = innerWidth; gsap.set(f, { x: v ? d * W * .74 : d > 0 ? d * W * .385 : d * W * .85, y: v ? 0 : -Math.max(0, d) * innerHeight * .46, rotation: d * 16, scale: lerp(1, v ? .52 : .46, Math.min(1, k)), opacity: k > 1.55 ? 0 : 1, zIndex: 10 - Math.round(k * 4) }); });
  const scegli = (i, dir = 0) => { a = ((i % N) + N) % N; const p = PRODOTTI[a]; let d = a - st.p; d = ((d % N) + N + N / 2) % N - N / 2; if (dir && Math.sign(d) !== dir && Math.abs(d) > 1.4) d += dir * N; gsap.to(st, { p: st.p + d, duration: fermo ? .01 : .95, ease: 'power3.out', overwrite: true, onUpdate: metti });
    gsap.to(pr, { '--sfondo': p.sfondo, '--su': p.su, duration: fermo ? .01 : .7 }); pr.dataset.chiaro = a === 1 ? '' : 'si'; $$('button', sc).forEach((b, k) => b.setAttribute('aria-pressed', k === a));
    dati.innerHTML = `<h3>${p.nome} <span>${p.sotto}</span></h3><p>${p.testo}</p><dl><div><dt>Buono con</dt><dd>${p.per}</dd></div><div><dt>Formato</dt><dd>${p.formato}</dd></div></dl>`; if (!fermo) gsap.from('#dati > *', { y: 30, opacity: 0, duration: .55, stagger: .07, ease: 'power3.out' }); };
  sc.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) scegli(+b.dataset.i); });
  rip.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') { e.preventDefault(); scegli(a + 1, 1); } if (e.key === 'ArrowLeft') { e.preventDefault(); scegli(a - 1, -1); } });
  let g = null; rip.addEventListener('pointerdown', (e) => { g = { x: e.clientX, p: st.p, m: 0 }; gsap.killTweensOf(st); rip.setPointerCapture(e.pointerId); });
  rip.addEventListener('pointermove', (e) => { if (!g) return; g.m = e.clientX - g.x; st.p = g.p - g.m / (innerWidth * (piedi() ? .74 : .40)); metti(); });
  const su = (e) => { if (!g) return; const m = g.m; g = null; if (Math.abs(m) < 8) { const q = document.elementsFromPoint(e.clientX, e.clientY).map((n) => n.closest?.('figure')).find(Boolean); scegli(q ? +q.dataset.i : a); } else scegli(Math.round(st.p - Math.sign(m) * .22), -Math.sign(m)); };
  rip.addEventListener('pointerup', su); rip.addEventListener('pointercancel', su); addEventListener('resize', metti); scegli(0); metti();
  if (!fermo) { gsap.fromTo(pr, { '--arco': '34vh' }, { '--arco': '0vh', ease: 'none', scrollTrigger: { trigger: pr, start: 'top bottom', end: 'top 10%', scrub: true } }); gsap.from('#ripiano', { y: () => innerHeight * .5, rotation: 8, ease: 'none', scrollTrigger: { trigger: pr, start: 'top 85%', end: 'top 5%', scrub: .5 } }); }
}

/* ---------- uscite: la ripresa segue lo scroll ---------- */
{
  const cv = $('#film'), g = cv.getContext('2d'), NF = 56, seq = sequenza(`media/${mob ? 'p' : 'g'}/`, NF, mob ? 6 : 8), sz = $('#uscite'), ob = $('#oblo'), tt = $$('.uscite__t').map((el) => ({ el, q: el.dataset.q.split(' ').map(Number) })); let W = 1, H = 1, v = false, fv = fermo ? 51 : 0, ultimo = null;
  const mis = () => { [W, H] = tela(cv, 1.5); ultimo = null; }; mis(); addEventListener('resize', mis); visibile(sz, (x) => { v = x; if (x) seq.avvia(); }, '120%');
  gsap.ticker.add((t, ms) => { if (!v && !fermo) return; const r = sz.getBoundingClientRect(), H0 = innerHeight, q = clamp(-r.top / (r.height - H0)), e = ease(clamp(1 - r.top / (H0 * .92)));
    if (!fermo) { const w = 1 - e; ob.style.clipPath = e >= 1 ? 'none' : `inset(${w * 20}% ${w * (mob ? 8 : 26)}% ${w * 16}% ${w * (mob ? 8 : 26)}% round ${w * 58}% ${w * 42}% ${w * 47}% ${w * 53}% / ${w * 62}% ${w * 55}% ${w * 45}% ${w * 38}%)`; fv += (q * (NF - 1) - fv) * (1 - Math.exp(-ms / 80)); }
    const f = seq.da(Math.round(fv)); if (f && f !== ultimo) { ultimo = f; const s = Math.max(W / f.width, H / f.height) * 1.002, w = f.width * s, h = f.height * s; g.drawImage(f, (W - w) * (mob ? .5 : .5), (H - h) / 2, w, h); }
    if (!fermo) for (const o of tt) { const i = ease(span(q, o.q[0] - .02, o.q[0] + .07)) * (o.q[0] ? 1 : ease(span(e, .75, 1))), k = ease(span(q, o.q[1] - .07, o.q[1])); o.el.style.opacity = i * (1 - k); o.el.style.transform = `translate3d(0,${(1 - i) * 60 - k * 60}px,0)`; o.el.style.visibility = i * (1 - k) > .01 ? 'visible' : 'hidden'; } });
}

/* ---------- a casa ---------- */
{
  const pi = $('#piatto'), r = $('#persone'), K = ['l1', 'l2', 'l3', 'l5'], l = []; for (let i = 0; i < 48; i++) { const q = Math.sqrt((i % 24 + .7) / 24) * .31, a = i * 2.399, im = new Image(); im.src = `media/t/${K[i % 4]}.webp`; im.alt = ''; im.className = 'fe'; im.style.cssText = `left:${50 + Math.cos(a) * q * 100}%;top:${48 + Math.sin(a) * q * 88}%;--r:${(i * 77) % 360}deg`; pi.append(im); l.push(im); }
  let prima = 0; const conta = () => { const n = +r.value, q = n * 4; $('#n-pers').textContent = n; r.setAttribute('aria-valuetext', `${n} ${n === 1 ? 'persona' : 'persone'}, circa ${n * 10} grammi`); $('#grammi').textContent = `${n * 10} g`; r.style.setProperty('--v', (n - 1) / 11 * 100 + '%'); l.forEach((im, i) => { const su = i < q, era = i < prima; if (su === era && prima) return; if (fermo) gsap.set(im, { opacity: su ? 1 : 0 }); else if (su) gsap.fromTo(im, { y: -innerHeight * .6, rotation: -200, opacity: 1, scale: 1.5 }, { y: 0, rotation: 0, scale: 1, opacity: 1, duration: .75, delay: (i - prima) * .025, ease: 'power2.in', overwrite: true }); else gsap.to(im, { scale: 0, opacity: 0, duration: .3, overwrite: true }); }); prima = q; };
  gsap.set(l, { opacity: 0 }); r.addEventListener('input', conta); if (fermo) conta(); else ScrollTrigger.create({ trigger: pi, start: 'top 60%', once: true, onEnter: conta }); r.style.setProperty('--v', 3 / 11 * 100 + '%');
  if (!fermo) $$('.cura dl > div').forEach((d) => gsap.from(d, { x: -80, opacity: 0, duration: .8, ease: 'power3.out', scrollTrigger: { trigger: d, start: 'top 86%' } }));
}

/* ---------- contatti ---------- */
{
  const cv = $('#fondo'), g = cv.getContext('2d'), sz = $('#contatti'), buio = new Buio(), S = scena.S; let W = 1, H = 1, v = false; const mis = () => { [W, H] = tela(cv, mob ? 1.5 : 1.25); }; mis(); new ResizeObserver(mis).observe(cv); const suolo = await carica('media/suolo.webp');
  const P = [['intero', .075, .90, 62, 20, 1.3], ['meta-uncinato', .315, .95, 42, -12, 1.1], ['l1', .245, .74, 26, 24, .9], ['intero2', .50, 1.02, 40, 40, 1.2], ['meta-bianco', .70, .98, 34, -14, 1.1], ['l5', .93, .70, 28, 16, 1.0], ['intero', .905, .985, 56, -30, 1.4]], PV = [['intero', .08, .885, 24, 20, 1.3], ['meta-uncinato', .52, .915, 20, -12, 1.1], ['intero2', .95, .895, 23, -30, 1.4]];
  visibile(sz, (x) => { v = x; }, '0px'); const dis = (t) => { const r = sz.getBoundingClientRect(), vh = innerHeight, su = fermo ? 1 : clamp((vh - r.top) / Math.min(r.height, vh * 1.25)), k = Math.max(W / suolo.naturalWidth, H / suolo.naturalHeight), px = punta.sx, py = punta.sy; g.drawImage(suolo, (W - suolo.naturalWidth * k) / 2, 0, suolo.naturalWidth * k, suolo.naturalHeight * k); g.fillStyle = 'rgb(9 30 23 / .62)'; g.fillRect(0, 0, W, H);
    for (const [n, x, y, l, a, z] of piedi() ? PV : P) { const e = 1 - ease(su), i = x * 9; fig(g, S[n], x * W - px * 12 * z, y * H - e * vh * .9 * z - py * 8 * z, l * vh / 100, (a + e * 260 * (x < .5 ? -1 : 1)) * Math.PI / 180 + Math.sin(t * .5 + i) * .015); }
    buio.stendi(g, W, H, [[(px * .5 + .5) * W, (py * .5 + .5) * vh - r.top, vh * .42, .8], [W * .5, H, W * (mob ? 1.1 : .62), .8]], .80, '10 34 26'); };
  if (fermo) { mis(); dis(0); addEventListener('load', () => { mis(); dis(0); }); new ResizeObserver(() => dis(0)).observe(cv); } else gsap.ticker.add((t) => { if (v) dis(t); });
  const m = $('#c-mese'), f = $('#modulo'), es = $('#esito'); m.innerHTML = MESI.map((n, i) => `<option value="${i}"${i === ORA ? ' selected' : ''}>${maiusc(n)}</option>`).join('');
  const dice = () => { const tipo = f.tipo.value, ci = SPECIE.filter((s) => nelMese(s, +m.value)).map((s) => s.nome.replace(', o scorzone', '').toLowerCase()), el = ci.length > 1 ? `${ci.slice(0, -1).join(', ')} e ${ci.at(-1)}` : ci[0]; $('#l-quanti').textContent = tipo === 'ristorante' ? 'Coperti' : tipo === 'prodotti' ? 'Vasetti' : 'Persone'; $('#puoi').textContent = tipo === 'prodotti' ? 'I prodotti ci sono tutto l’anno.' : ci.length ? `A ${MESI[+m.value]} ${tipo === 'uscita' ? 'cerchiamo' : 'puoi trovare'}: ${el}.`.replace(/^A ([ao])/, 'Ad $1') : `Ad aprile non si raccolgono le nostre quattro specie. Scegli un altro mese o i prodotti.`; es.textContent = ''; };
  f.addEventListener('input', dice); dice(); $$('[data-tipo]').forEach((a) => a.addEventListener('click', () => { f.tipo.value = a.dataset.tipo; dice(); }));
  f.addEventListener('submit', (e) => { e.preventDefault(); const manca = [f.nome, f.mail].find((c) => !c.value.trim() || !c.checkValidity()); [f.nome, f.mail].forEach((c) => c.setAttribute('aria-invalid', c === manca)); if (manca) { es.textContent = manca === f.nome ? 'Scrivi il tuo nome.' : 'Controlla l’email: serve per risponderti.'; manca.focus(); return; } es.textContent = `Richiesta pronta, ${f.nome.value.trim()}. Questo è un sito dimostrativo: non è stato inviato nulla.`; });
}

/* ---------- colore del menu ---------- */
{
  const chiaro = () => { const y = 36, el = [['#inizio', uv > 4.62 && uv < 6.55], ['#stagione', false], ['.fossa', false], ['#prodotti', !!$('#prodotti').dataset.chiaro], ['#uscite', false], ['#casa', true], ['#contatti', false]]; for (const [s, c] of el) { const r = $(s).getBoundingClientRect(); if (r.top <= y && r.bottom > y) return c; } return false; };
  let era = null, yp = 0, giuu = false, sulBordo = false; addEventListener('pointermove', (e) => { sulBordo = e.pointerType === 'mouse' && e.clientY < 90; }, { passive: true }); gsap.ticker.add(() => { const c = chiaro(); if (c !== era) { era = c; testa.classList.toggle('scura', c); } const y = scrollY; if (Math.abs(y - yp) > 6) { giuu = y > yp; yp = y; } testa.classList.toggle('via', !fermo && !testa.classList.contains('aperta') && !testa.matches(':focus-within') && ((giuu && y > innerHeight * .5 && !sulBordo) || (uv > 6.22 && uv < 7.42))); });
  $$('#menu a').forEach((a) => { const s = $(a.getAttribute('href')); ScrollTrigger.create({ trigger: s, start: 'top 45%', end: 'bottom 45%', onToggle: (x) => (x.isActive ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')) }); });
}
let lar = innerWidth; addEventListener('resize', () => { if (mob && innerWidth === lar) return; lar = innerWidth; scena.misura(); if (fermo) scena.disegna(0, 0); });
root.classList.remove('is-boot'); ScrollTrigger.refresh();
if (location.hash && $(location.hash)) setTimeout(() => (lenis ? lenis.scrollTo(location.hash, { immediate: true }) : $(location.hash).scrollIntoView()), 60);
