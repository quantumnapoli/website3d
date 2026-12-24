import { latte } from './latte.js'
const { gsap, Lenis } = window, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)]
const FERMO = matchMedia('(prefers-reduced-motion: reduce)').matches, TEL = matchMedia('(max-width: 760px), (max-aspect-ratio: 1/1)')
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), tra = (x, a, b) => cl((x - a) / (b - a)), li = (a, b, t) => a + (b - a) * t
const dolce = t => t * t * (3 - 2 * t), fuori = t => 1 - (1 - t) ** 3, cade = t => t * t
const html = document.documentElement
let W = innerWidth, H = innerHeight, tel = TEL.matches

/* ---------- sequenze di fotogrammi ---------- */
class Sequenza { // file in memoria, solo una finestra di fotogrammi decodificata
  constructor (n, url, dop) { this.n = n; this.url = url; this.b = Array(n); this.m = new Map(); this.att = new Set(); this.dop = dop; this.via = false }
  async carica () { if (this.via) return; this.via = true; const ord = [...Array(this.n).keys()].sort((a, b) => (a % 6 ? 1 : 0) - (b % 6 ? 1 : 0)); let k = 0
    const uno = async () => { while (k < ord.length) { const i = ord[k++]; try { const r = await fetch(this.url(i)); if (r.ok) this.b[i] = await r.blob() } catch {} } }
    await Promise.all([uno(), uno(), uno(), uno()]) }
  finestra (f) { for (let i = Math.max(0, f - 5); i <= Math.min(this.n - 1, f + 9); i++) if (!this.m.has(i) && !this.att.has(i) && this.b[i]) { this.att.add(i); createImageBitmap(this.b[i]).then(x => { this.att.delete(i); this.m.set(i, x); this.dop?.() }, () => this.att.delete(i)) }
    for (const [i, x] of this.m) if (i < f - 9 || i > f + 14) { x.close(); this.m.delete(i) } }
  prendi (f) { this.finestra(f); if (this.m.has(f)) return this.m.get(f); let q = null, d = 99; for (const [i, x] of this.m) if (Math.abs(i - f) < d) { d = Math.abs(i - f); q = x } return q }
  libera () { for (const x of this.m.values()) x.close(); this.m.clear() }
}
const N2 = i => String(i).padStart(2, '0')
const sRip = new Sequenza(50, i => `media/${tel ? 'fila-p' : 'fila'}/${N2(i)}.webp`, () => { ultimoV = -1 })
const sTre = new Sequenza(40, i => `media/tr/${N2(i)}.webp`)
const tela = c => { const s = Math.min(devicePixelRatio || 1, tel ? 1.6 : 1.5), w = Math.round(c.clientWidth * s), h = Math.round(c.clientHeight * s); if (c.width !== w || c.height !== h) { c.width = w; c.height = h } return s }

/* ---------- la ripresa ---------- */
const cR = $('#ripresa'), xR = cR.getContext('2d', { alpha: false }); let ultimoV = -1
function ripresa (f) {
  if (f === ultimoV) return; const im = sRip.prendi(f); if (!im) return; ultimoV = sRip.m.has(f) ? f : -1
  tela(cR); const w = cR.width, h = cR.height, k = Math.max(w / im.width, h / im.height), iw = im.width * k, ih = im.height * k
  xR.drawImage(im, (w - iw) * (tel ? .5 : .5), (h - ih) * .5, iw, ih)
}

/* ---------- la treccia: si tira con lo scroll, s'intreccia con la mano ---------- */
const cT = $('#capi'), xT = cT.getContext('2d'), presa = $('#presa'), TIRO = 9, ULT = 36, GIRI = 9
const G = { mano: 0, mostra: 0, piega: 0, vP: 0, tuffo: 0, scroll: 0, tira: 0 }
const conto = $('#conto'), bPassa = $('#passa'), bRifai = $('#rifai'); let detto = -1, preso = null
const numeri = ['', 'Un incrocio.', 'Due incroci.', 'Tre incroci.', 'Quattro incroci.', 'Cinque incroci.', 'Sei incroci.', 'Sette incroci.', 'Otto incroci.']
function avanza (d) { G.mano = cl(Math.max(G.mano, G.scroll) + d); racconta() }
function racconta () {
  const k = Math.floor(Math.max(G.mano, G.scroll) * GIRI + .001); if (k === detto) return; detto = k
  conto.textContent = k >= GIRI ? 'Ecco la tua treccia. Adesso un tuffo nel siero: scendi.' : k ? `${numeri[k]} Continua, la pasta è ancora calda.` : 'Tre capi di pasta calda. Tocca a\u00a0te.'
  bPassa.disabled = k >= GIRI; bRifai.disabled = k === 0
}
presa.addEventListener('pointerdown', e => { preso = { x: e.clientX, id: e.pointerId }; try { presa.setPointerCapture(e.pointerId) } catch {} })
presa.addEventListener('pointermove', e => { if (!preso || e.pointerId !== preso.id) return; const dx = e.clientX - preso.x; preso.x = e.clientX; avanza(Math.abs(dx) / (tel ? 1500 : 2600)); G.vP = cl(G.vP + dx * .0011, -.16, .16) ; if (FERMO) { G.mostra = Math.max(G.mano, G.scroll); disegnaT(0) } })
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) presa.addEventListener(t, () => { preso = null })
let verso = 1; const passa = () => { avanza(1 / GIRI + .0005); G.vP = verso * .11; verso *= -1; if (FERMO) { G.mostra = Math.max(G.mano, G.scroll); disegnaT(0) } }
bPassa.addEventListener('click', passa)
bRifai.addEventListener('click', () => { G.mano = 0; G.scroll = 0; G.annulla = true; detto = -1; racconta(); if (FERMO) { G.mostra = 0; disegnaT(0) } bPassa.focus({ preventScroll: true }) })
addEventListener('keydown', e => { if (!$('#gesto').classList.contains('on') || !/^Arrow(Left|Right)$/.test(e.key) || /INPUT|TEXTAREA/.test(e.target.tagName)) return; e.preventDefault(); verso = e.key === 'ArrowLeft' ? -1 : 1; passa() })
const fumo = [...Array(7)].map((_, i) => ({ x: (i * .37) % 1, v: .035 + (i % 3) * .012, f: i / 7, r: .16 + (i % 4) * .05 }))
function disegnaT (t) {
  const s = tela(cT), w = cT.width, h = cT.height
  const f = G.tira < 1 ? Math.round(li(1, TIRO, G.tira)) : Math.round(li(TIRO, ULT, G.mostra)), im = sTre.prendi(f)
  cT.classList.toggle('sfuma', G.tuffo <= 0); xT.setTransform(1, 0, 0, 1, 0, 0); xT.clearRect(0, 0, w, h); if (!im) return
  const alt = tel ? Math.min(h, w * 2.6) * li(1.02, .76, G.mostra) : h * 1.36, k = alt / im.height, cima = tel ? h * .235 : -h * .015
  const dentro = tel ? li(h * .03, 0, G.tira) : 0
  xT.save(); xT.translate(w / 2 + G.piega * h * .32, cima + dentro + G.tuffo * h * 1.25); xT.rotate(-G.piega + Math.sin(t * .9) * .008 * (1 - G.tuffo)); xT.drawImage(im, -im.width * k / 2, 0, im.width * k, alt); xT.restore()
  if (!FERMO) for (const p of fumo) { // vapore
    const q = (t * p.v + p.f) % 1, x = w * .5 + (p.x - .5) * h * .5 + Math.sin(t * .5 + p.f * 9) * 20 * s, y = h * (1.0 - q * 1.1), r = h * p.r * (.6 + q), a = .07 * Math.sin(q * Math.PI) * (1 - G.tuffo)
    const g = xT.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(255,245,240,${a})`); g.addColorStop(1, 'rgba(255,245,240,0)'); xT.fillStyle = g; xT.fillRect(x - r, y - r, r * 2, r * 2)
  }
}

/* ---------- la corsa: apertura, filatura, treccia ---------- */
const corsa = $('#corsa'), sA = $('#apre'), sF = $('#fila'), sG = $('#gesto'), filaV = $('#filaV'), testi = $$('#filaT p'), filaH = $('#filaH'), testa = $('#testa')
const milk = latte($('#latte'))
const accendi = (e, si) => { if (e.classList.contains('on') !== si) e.classList.toggle('on', si) }
const parA = [['#eroe', -.32, 9], ['.b1', -.75, -70], ['.b2', -.5, 60], ['.b3', -.28, 30], ['.t2', -.6, -14]].map(([q, y, r]) => ({ e: $(q), y, r }))
const dito = { x: 0, y: 0, tx: 0, ty: 0 }
addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { dito.tx = e.clientX / W - .5; dito.ty = e.clientY / H - .5 } }, { passive: true })
let tono = '', pronto = false
const diTono = t => { if (t !== tono) { tono = t; testa.classList.toggle('scura', t === 'scuro') } }

function scenaCorsa (u, t) {
  let L = null, to = 'chiaro'
  accendi(sA, u < 1.2); accendi(sF, u >= 1.2 && u < 4.25); accendi(sG, u >= 4.25)
  if (u < 1.2) {
    const p = u / 1.2
    if (pronto) parA.forEach((o, i) => { const pr = [26, 60, 34, 18, 44][i]; o.e.style.transform = `translate3d(${dito.x * -pr}px,${p * p * -o.y * H * .55 + dito.y * -pr + Math.sin(t * (.5 + i * .09) + i * 1.7) * (i ? 12 : 7)}px,0) rotate(${(i ? 0 : tel ? -6 : -23) + p * o.r + Math.sin(t * .4 + i) * (i ? 3 : .8)}deg)` })
    if (u > .22) { const F = li(-.52, 1.12, tra(u, .22, 1.14)); L = { F, B: -9, S: 0, O: 0 }; if (F > .07) to = 'scuro' }
  } else if (u < 4.25) {
    const giu = dolce(tra(u, 1.22, 1.75)), lar = dolce(tra(u, 1.8, 2.45))
    const a = tel ? 40 : 40, b = tel ? 38 : 50
    filaV.style.clipPath = lar >= 1 ? 'none' : `inset(0 ${li(b, 0, lar)}% ${li(100, 0, giu)}% ${li(a, 0, lar)}% round ${li(H * .06, 0, lar)}px)`
    filaV.style.setProperty('--velo', dolce(tra(u, 2.15, 2.5)))
    filaH.style.opacity = 1 - tra(u, 1.84, 2.0); filaH.style.transform = `translate(${-lar * 5}vw,${tel ? 0 : -50}%)`
    ripresa(Math.round(tra(u, 1.25, 3.95) * 49))
    testi.forEach((e, i) => { const a = 2.38 + i * .52, en = fuori(tra(u, a, a + .14)), es = i < 2 ? tra(u, a + .42, a + .52) : 0, o = en * (1 - es); e.style.visibility = o > .01 ? 'visible' : 'hidden'; e.style.opacity = o; e.style.transform = `translateY(${(1 - en) * 50 - es * 40}px)` })
    if (u < 2.3) to = 'scuro'
    if (u > 3.62) { const F = li(-.52, 1.12, tra(u, 3.62, 4.22)); L = { F, B: -9, S: 0, O: 0 }; if (F > .07) to = 'scuro' }
  } else {
    if (u < 4.95) { const q = tra(u, 4.27, 4.95), B = li(-.12, 1.5, q); L = { F: 9, B, S: dolce(tra(q, 0, .25)) * (1 - tra(q, .4, .72)), O: 1 }; if (B < .08) to = 'scuro' }
    G.tira = dolce(tra(u, 4.4, 5.05)); const sc = tra(u, 5.95, 6.45); if (!G.annulla || sc > 0) { G.annulla = false; G.scroll = sc }
    racconta()
    G.tuffo = cade(tra(u, 6.55, 7.15))
    if (u > 6.5) { const q = tra(u, 6.5, 7.35), B = li(1.12, -.12, q); if (q < 1) { L = { F: 9, B, S: 0, O: 1 }; } if (B < .06) to = 'scuro' }
    sG.style.background = u >= 7.35 ? 'var(--latte)' : ''; sG.style.setProperty('--sp', u >= 7.35 ? 0 : 1)
    const op = u >= 7.35 ? 0 : 1; for (const e of sG.children) e.style.opacity = op
  }
  return [L, to]
}

/* ---------- il banco ---------- */
const banco = $('#banco'), piatti = $$('.piatto').map(e => ({ e, foto: $('.foto', e), parti: [$('h3', e), $('.dice p', e), $('dl', e)], t: e.dataset.t })), goccia = $('#goccia'), bancoH = $('#bancoH')
const INI = [.5, 1.85, 3.2]
function scenaBanco (v) {
  let to = 'scuro', gg = null
  banco.classList.toggle('pieno', v >= 0); bancoH.style.opacity = tra(v, -.24, -.04); bancoH.style.transform = `translateY(-50%) scale(${1 + tra(v, -.6, .8) * .06})`
  piatti.forEach((p, i) => {
    const a = INI[i], c = tra(v, a, a + .42), en = fuori(tra(v, a + .06, a + .56)), vivo = c > 0 && (i === 2 || v < INI[i + 1] + .45)
    p.e.style.visibility = vivo ? 'visible' : 'hidden'; if (!vivo) return
    p.e.style.clipPath = c >= 1 ? 'none' : `circle(${dolce(c) * 78}vmax at 50% 56%)`
    const dopo = v - a - .56, d = Math.max(0, dopo)
    p.foto.style.transform = i === 0 ? `translate(${(1 - en) * 78}vw,${d * -3}vh) rotate(${(1 - en) * 250 - d * 16}deg)` : i === 1 ? `translateY(${(1 - en) * -118 + d * 3}vh) rotate(${(1 - en) * -34 + d * 5 - 12}deg)` : `translateY(${(1 - en) * 95 - d * 2}vh) scale(${.86 + en * .14 + d * .03})`
    p.parti.forEach((e, k) => { const q = fuori(tra(v, a + .16 + k * .06, a + .44 + k * .06)); e.style.opacity = q; e.style.transform = `translateY(${(1 - q) * 70}px)` })
    if (c > .7) to = p.t
  })
  INI.forEach((a, i) => { const q = tra(v, a - .3, a); if (q > 0 && q < 1) gg = [q, piatti[i].e.dataset.c] })
  goccia.style.display = gg ? 'block' : 'none'
  if (gg) { goccia.style.setProperty('--g', gg[1]); goccia.style.transform = `translateY(${cade(gg[0]) * H * .56 + 60}px) scale(${1 - gg[0] * .1},${1 + gg[0] * .5})` }
  return to
}

/* ---------- onde: il bordo del latte fra le sezioni e la vasca finale ---------- */
const onda = (t, a, b, f, base) => { let d = `M0 210V${base}`; for (let i = 0; i <= 40; i++) { const x = i * 25; d += `L${x} ${(base + Math.sin(x * .0085 * f + t * a) * 16 + Math.sin(x * .021 * f - t * b) * 7).toFixed(1)}` } return d + 'V210Z' }
const altri = $('.altri'), bordo = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); bordo.setAttribute('viewBox', '0 0 1000 200'); bordo.setAttribute('preserveAspectRatio', 'none'); bordo.setAttribute('aria-hidden', 'true'); bordo.classList.add('bordo'); bordo.innerHTML = '<path/>'; altri.prepend(bordo)
const pB = $('path', bordo), vasca = $('#vasca'), o1 = $('#onda1'), o2 = $('#onda2'), galla = $('#galla')
function onde (t) {
  const a = altri.getBoundingClientRect(); if (a.top < H * 1.3 && a.top > -H * .3) pB.setAttribute('d', onda(t, 1.1, .8, 1, 60))
  const v = vasca.getBoundingClientRect(); if (v.top < H && v.bottom > 0) { o1.setAttribute('d', onda(t + 4, .9, 1.1, 1.2, 40)); o2.setAttribute('d', onda(t, 1.2, .8, .9, 40)); const e = 1 - fuori(tra(v.top, H * .2, H)); const p = fuori(tra(H - v.top, 0, v.height * .8)); galla.style.transform = `translate(${Math.sin(t * .5) * 10}px,${(1 - p) * -60 + Math.sin(t * 1.1) * 9}px) rotate(${-6 + Math.sin(t * .8) * 2.2 - (1 - p) * 22}deg)` }
}

/* ---------- giro principale ---------- */
const labF = $('#labF'), labI = $('#labF img'); let topB = 0, topL = 0, hL = 0, topO = 0, topA = 0
function misura () { W = innerWidth; H = $('.palco').offsetHeight || innerHeight; tel = TEL.matches; const y = scrollY; topB = banco.offsetTop; topA = altri.offsetTop; topL = $('#laboratorio').offsetTop; hL = $('#laboratorio').offsetHeight; topO = $('#ordina').offsetTop; ultimoV = -1 }
let yPrima = 0
function giro (ms) {
  const t = ms / 1000, y = Math.max(0, scrollY), u = y / H; dito.x += (dito.tx - dito.x) * .06; dito.y += (dito.ty - dito.y) * .06
  let L = null, to
  if (y < topB) { [L, to] = scenaCorsa(u, t); if (u > 4.2) { const m = Math.max(G.mano, G.scroll); G.mostra += (m - G.mostra) * .16; if (Math.abs(m - G.mostra) < .002) G.mostra = m; G.vP *= .92; G.piega += (G.vP - G.piega) * .14; disegnaT(t) } if (u > .2) sRip.carica(); if (u > 1.4) sTre.carica(); if (u > 5 && sRip.m.size) sRip.libera() }
  else if (sTre.m.size && y > topB + H) { sTre.libera(); sRip.libera() }
  if (y >= topB - H && y < topA + H) { const q = scenaBanco((y - topB) / H); if (y >= topB) to = q }
  if (y > topA - 70) to = y > topO - 60 && y < topO + $('#ordina').offsetHeight - 200 ? 'chiaro' : y > topL - 60 && y < topL + H * .9 ? 'chiaro' : 'scuro'
  if (y > topL - H * 1.1 && y < topL + hL) { const k = 1 - dolce(tra(y, topL - H * .75, topL)); labF.style.setProperty('--k', (k * 16).toFixed(2) + '%'); labI.style.transform = `translateY(${(-tra(y, topL - H, topL + hL - H) * 13).toFixed(2)}%)` }
  const giu = y > topA && y > yPrima + 1, su = y < yPrima - 1 || y <= topA; if (giu) testa.classList.add('via'); else if (su) testa.classList.remove('via'); yPrima = y
  diTono(to || 'chiaro'); milk?.disegna(t, L); onde(t); requestAnimationFrame(giro)
}

/* ---------- avvio ---------- */
let lenis = null
function vai (id) { const e = document.getElementById(id); if (!e) return; const extra = id === 'laboratorio' ? 0 : 0; lenis ? lenis.scrollTo(e, { offset: extra, duration: 1.6 }) : e.scrollIntoView() }
document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (!a) return; e.preventDefault(); if (a.dataset.voglio) { const r = $(`input[name=v][value=${a.dataset.voglio}]`); r.checked = true; r.dispatchEvent(new Event('change', { bubbles: true })) } vai(a.getAttribute('href').slice(1)); if (a.classList.contains('salta')) $('#banco').querySelector('h2').focus?.() })

function ingresso () {
  html.classList.remove('is-boot')
  $$('h1 > span').forEach(s => { s.setAttribute('aria-hidden', 'true'); s.innerHTML = [...s.textContent].map(c => `<i>${c}</i>`).join('') }); $('h1').setAttribute('aria-label', 'Caseificio Filabianca')
  if (FERMO) return
  parA.forEach(o => { o.e.firstElementChild && (o.i = $('img', o.e)) })
  gsap.timeline({ onStart: () => { pronto = true } })
    .from(parA[0].i, { xPercent: -95, yPercent: -46, rotate: -46, duration: 1.7, ease: 'expo.out' }, 0)
    .from(parA[1].i, { xPercent: -130, rotate: -260, duration: 1.8, ease: 'power3.out' }, .25)
    .from(parA[2].i, { yPercent: -260, rotate: 90, duration: 1.5, ease: 'bounce.out' }, .35)
    .from(parA[3].i, { yPercent: -420, duration: 1.3, ease: 'power3.out' }, .5)
    .from(parA[4].i, { xPercent: 120, rotate: 40, duration: 1.6, ease: 'expo.out' }, .4)
    .from('h1 i', { yPercent: 115, rotate: 8, duration: 1, ease: 'expo.out', stagger: .028 }, .35)
    .from('.apre__f > *', { y: 40, opacity: 0, duration: .9, ease: 'power3.out', stagger: .1 }, .8)
}
function fermo () {
  html.classList.add('fermo'); sG.classList.add('on'); G.tira = 1; sRip.dop = () => { ultimoV = -1; ripresa(26) }; sTre.dop = () => disegnaT(0)
  sRip.carica().then(() => { ripresa(26); ripresa(26) }); sTre.carica().then(() => disegnaT(0)); racconta(); onde(0); pB.setAttribute('d', onda(0, 1, 1, 1, 60)); o1.setAttribute('d', onda(4, 1, 1, 1.2, 40)); o2.setAttribute('d', onda(0, 1, 1, .9, 40))
  const tonoF = () => { const y = scrollY + 40; let to = 'chiaro'; for (const e of [...$$('.strato'), bancoH, ...$$('.piatto'), altri, $('.lab'), $('.ordina'), $('.piede')]) { const r = e.getBoundingClientRect(); if (r.top <= 40 && r.bottom > 40) to = e === bancoH || e === altri || e.classList.contains('burr') || e.classList.contains('piede') ? 'scuro' : 'chiaro' } diTono(to); testa.classList.toggle('via', scrollY > altri.offsetTop) }
  addEventListener('scroll', tonoF, { passive: true }); addEventListener('resize', () => { disegnaT(0); ultimoV = -1; ripresa(26) })
}
/* entrate legate allo scroll, solo in avanti */
function entrate () {
  const ST = window.ScrollTrigger; gsap.registerPlugin(ST); lenis?.on('scroll', ST.update)
  const entra = (q, da, stagger = 0) => { const v = $$(q); if (!v.length) return; gsap.set(v, da); ST.batch(v, { start: 'top 90%', once: true, onEnter: b => gsap.to(b, { x: 0, y: 0, opacity: 1, duration: .9, ease: 'power3.out', stagger, overwrite: true }) }) }
  entra('.altri li', { y: 70, opacity: 0 }, .07); entra('.altri > h2, .casa, .ordina h2, #modulo > *', { y: 60, opacity: 0 }, .06)
}
/* modulo dimostrativo */
const modulo = $('#modulo'), risp = $('#risp'), val = n => modulo.elements[n].value
$$('.pz').forEach(p => { const o = $('output', p), [m, q] = $$('button', p), min = p.dataset.n.startsWith('persona') ? 1 : 0; const s = d => { o.textContent = cl(+o.textContent + d, min, 12); m.disabled = +o.textContent <= min }; m.onclick = () => s(-1); q.onclick = () => s(1); s(0) })
modulo.addEventListener('change', () => { $$('.pezzi').forEach(e => { e.hidden = !e.dataset.per.includes(val('v')) }); risp.textContent = 'Modulo dimostrativo: non parte nessun messaggio.' })
modulo.addEventListener('submit', e => { e.preventDefault(); const pz = $$('.pezzi:not([hidden]) .pz').map(p => [+$('output', p).textContent, ...p.dataset.n.split(',')]).filter(x => x[0]).map(([n, a, b]) => `${n} ${n === 1 ? a : b}`)
  risp.textContent = pz.length ? `${{ banco: 'Al banco', lab: 'In laboratorio', locale: 'Per il tuo locale' }[val('v')]}, ${val('q')}: ${pz.join(', ')}. È una prova: non è partito nessun messaggio.` : 'Scegli almeno un formaggio.' })

misura(); addEventListener('resize', misura); addEventListener('load', misura); document.fonts?.ready.then(misura)
const eroe = $('#eroe img'), via = () => { ingresso(); if (FERMO) return fermo(); entrate(); requestAnimationFrame(giro) }
if (!FERMO && Lenis) { lenis = new Lenis({ duration: 1.15, smoothWheel: true, syncTouch: false }); const r = ms => { lenis.raf(ms); requestAnimationFrame(r) }; requestAnimationFrame(r) }
Promise.race([eroe.decode().catch(() => {}), new Promise(r => setTimeout(r, 2500))]).then(via)
window.__fb = { G, sTre, sRip, lenis }
