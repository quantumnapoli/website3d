// Rimbombo. Una sola fotografia a tutto schermo: chi visita la suona, e ogni colpo muove i coni, l'erba, i testi. Le scene cambiano dentro un cerchio che esce dal cono.
import { gsap, ridotto, telefono, dito, clamp, lerp, tratto, dolce, segui, ciclo, scorri, vaiA, Sequenza, premi, avvia } from './_shared/engine/film/index.js';
import { Palco, SCENE, TASTI, MANOPOLE, ASP } from './palco.js';
import { Suono, PASSI } from './suono.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const html = document.documentElement, inPiedi = matchMedia('(max-aspect-ratio: 21/20)'), basso = matchMedia('(min-aspect-ratio: 19/10)'), TAU = Math.PI * 2;
const suono = new Suono(), palco = new Palco($('#palco'), 'media/', inPiedi.matches, telefono), vivo = palco.ok;
html.classList.toggle('viva', vivo); scorri({ lerp: 0.12 });

/* ---------- le tappe: ogni sezione con la sua scena; l'ultimo tratto di scroll apre il cerchio sulla successiva ---------- */
const sezioni = $$('main > section'), tappe = sezioni.map((el) => ({ el, id: el.id, nome: el.dataset.scena, strato: $('.strato', el), get tono() { return (inPiedi.matches && el.dataset.tonoPiedi) || (basso.matches && el.dataset.tonoBasso) || el.dataset.tono; }, su: 0, alta: 0, passa: 0 }));
tappe.forEach((x, i) => { const y = tappe[i + 1]; x.apre = !!(x.nome && y?.nome); });
const stato = { a: 0, b: -1, k: 0, q: 0, r: 0, cx: 0, cy: 0, coperto: false, A: null, B: null }; let W = innerWidth, H = innerHeight, sporco = true;
function misura() { W = $('#palco').clientWidth || innerWidth; palco.alto = innerHeight - (inPiedi.matches ? $('.plancia').offsetHeight : 0); H = $('#palco').clientHeight || palco.alto; const vh = innerHeight; tappe.forEach((x) => { const r = x.el.getBoundingClientRect(); x.su = r.top + scrollY; x.alta = r.height; x.passa = x.apre ? Math.min(vh * 0.8, x.alta * 0.62) : 0; }); parole.clear(); sporco = true; }

/** Dalla quota di scroll alla scena: a = quella che c'è, b = quella che arriva dentro il cerchio. */
function regia() {
  const y = scrollY + 0.5, S = stato; let i = 0; for (let k = 0; k < tappe.length; k++) if (y >= tappe[k].su) i = k; S.coperto = false;
  if (!tappe[i].nome) { S.coperto = y >= tappe[i].su && y + innerHeight < tappe[i].su + tappe[i].alta; i += 1; S.q = 0; S.k = 0; S.b = -1; S.a = i; } else {
    const x = tappe[i], p = y - x.su, tieni = Math.max(1, x.alta - x.passa); S.a = i; S.q = clamp(p / tieni); S.k = x.passa ? clamp((p - tieni) / x.passa) : 0; S.b = S.k > 0 ? i + 1 : -1; }
  if (ridotto && S.b >= 0) { if (S.k > 0.5) S.a = S.b; S.b = -1; S.k = 0; }
  const z = (x, q) => { const [m, n] = SCENE[x.nome].zoom; return palco.inquadra(x.nome, ridotto ? m : lerp(m, n, q)); }; S.A = z(tappe[S.a], S.q); S.B = S.b >= 0 ? z(tappe[S.b], 0) : null;
  if (S.b >= 0) { [S.cx, S.cy] = palco.schermo(SCENE[tappe[S.a].nome].centro, S.A); const lontano = Math.max(...[[0, 0], [W, 0], [0, H], [W, H]].map(([a, b]) => Math.hypot(a - S.cx, b - S.cy))); S.r = lontano * 1.06 * S.k ** 1.35; } else S.r = 0;
}
/** I testi seguono lo stesso cerchio: quelli vecchi fuori, quelli nuovi dentro. */
function ritaglia() {
  const S = stato, f = (n) => n.toFixed(1); tappe.forEach((x, i) => {
    if (!x.strato) return; let c = 'circle(0px at 0 0)'; if (i === S.a) c = S.b < 0 ? 'none' : `path(evenodd,"M-9 -9H${W + 9}V${innerHeight + 99}H-9ZM${f(S.cx - S.r)} ${f(S.cy)}a${f(S.r)} ${f(S.r)} 0 1 0 ${f(S.r * 2)} 0a${f(S.r)} ${f(S.r)} 0 1 0 ${f(-S.r * 2)} 0Z")`; else if (i === S.b) c = `circle(${f(S.r)}px at ${f(S.cx)}px ${f(S.cy)}px)`;
    if (x.clip !== c) { x.strato.style.clipPath = c; x.clip = c; }
  });
}
const tinte = $$('.testa [data-tinta]'), domande = $('#domande');
function testata() { // ogni parola della testata cambia colore quando il cerchio la raggiunge
  const S = stato, d = domande.getBoundingClientRect(); tinte.forEach((e) => { const r = e.getBoundingClientRect(); if (!r.width) return; const x = e.matches('nav') && inPiedi.matches ? 0 : r.left + r.width / 2, y = 34; const t = d.top <= y && d.bottom > y ? 'scuro' : (S.b >= 0 && Math.hypot(x - S.cx, y - S.cy) < S.r ? tappe[S.b] : tappe[S.a]).tono; e.classList.toggle('su-notte', t === 'chiaro'); });
  html.classList.toggle('su-crema', d.top < innerHeight - 60 && d.bottom > innerHeight - 40);
}

/* ---------- caricamento: ogni foto due scene prima; i due video solo quando servono ---------- */
const vCono = new Sequenza('media/cono', { subito: false }), vPrato = new Sequenza('media/prato', { subito: false, inerzia: 0.1 }); const leggero = navigator.connection?.saveData;
function rifornisci() {
  if (!vivo) return; const a = stato.a; for (let i = a - 1; i <= a + 2; i++) { const n = tappe[i]?.nome; if (!n) continue; palco.carica(SCENE[n].foto); if (n === 'smontata') palco.carica(5); }
  const ora = scrollY; if (!leggero && !ridotto) { if ((a > 0 || ora > innerHeight * 0.25) && a < 5 && !vCono._avviata) { vCono.carica(); palco.q.texture('S', vCono); } if (a >= 2 && a < 5 && !vPrato._avviata) { vPrato.carica(); palco.q.texture('P', vPrato); } }
}

/* ---------- il colpo: suono, coni, erba, testi, tasti ---------- */
const coni = [{ x: 0, v: 0 }, { x: 0, v: 0 }], premuti = [0, 0, 0, 0], pres = [0, 0, 0, 0], batti = { x: 0 }; let tremito = 0, provato = false; const onde = [];
const tasti = $$('.tasto'), parole = new Map(), mossi = new Set();
const VOCI = [{ forza: 1, vel: 2.5, largo: 0.2, spegne: 0.3 }, { forza: 0.72, vel: 1.7, largo: 0.3, spegne: 0.42 }, { forza: 0.6, vel: 3.6, largo: 0.05, spegne: 0.42 }, { forza: 0.4, vel: 4.6, largo: 0.035, spegne: 0.5 }];
/** Divide un testo in parole che l'onda può spostare una per una. */
$$('main h1, main h2, .strato > p, .testo p, .pezzi p, dt, dd, #modulo label').forEach((el) => { if (!vivo || ridotto) return; const giro = (n) => { [...n.childNodes].forEach((c) => { if (c.nodeType === 1) { if (c.tagName !== 'BR' && c.tagName !== 'A') giro(c); return; } if (c.nodeType !== 3 || !c.textContent.trim()) return; const f = document.createDocumentFragment(); c.textContent.split(/([ \n]+)/).forEach((t) => { if (!t.trim()) { if (t) f.append(' '); return; } const s = document.createElement('span'); s.className = 'p'; s.textContent = t; f.append(s); }); c.replaceWith(f); }); }; giro(el); });
function posti(x) { // dove stanno le parole di una sezione: si misura una volta per impaginazione
  if (!parole.has(x)) parole.set(x, $$('.p', x.el).map((el) => { const v = el.style.transform; el.style.transform = ''; const r = el.getBoundingClientRect(); el.style.transform = v; return { el, x: r.left + r.width / 2, y: r.top + r.height / 2 + (x.strato ? 0 : scrollY) }; })); return parole.get(x);
}
function origine() { const S = stato, d = altoparlante.getBoundingClientRect(); if (S.coperto || (d.top < innerHeight * 0.8 && d.bottom > innerHeight * 0.2)) return [d.left + d.width / 2, d.top + d.height / 2]; const x = S.b >= 0 && S.k > 0.5 ? S.b : S.a, n = tappe[x].nome, A = x === S.b ? S.B : S.A; return palco.schermo(SCENE[n].coni ? [SCENE[n].terra[0], SCENE[n].centro[1]] : SCENE[n].centro, A); }

/** Quello che si vede quando suona la voce i. Il suono lo ha già fatto partire chi chiama. */
function colpo(i, { k = 1, punto = null, xy = null } = {}) {
  const V = VOCI[i], vol = 0.45 + suono.v.volume * 0.75, f = V.forza * k * vol, piano = ridotto ? 0.3 : 1;
  coni[0].v += [34, 16, 9, 5][i] * k * vol * piano; coni[1].v += [34, 16, 14, -7][i] * k * vol * piano; if (i === 0) batti.x = Math.min(1.2, batti.x * 0.4 + k * vol); else if (i === 2) batti.x = Math.max(batti.x, 0.45 * k); else if (i === 3) batti.x = Math.max(batti.x, 0.16);
  if (!ridotto) {
    const larga = V.largo * (0.62 + suono.v.bassi * 0.8), o = { ...V, forza: f, largo: i < 2 ? larga : V.largo, punto }; palco.onda(o); if (i === 2) { palco.onda({ ...o, dopo: 0.07, forza: f * 0.8 }); palco.onda({ ...o, dopo: 0.14, forza: f * 0.6 }); } if (i === 3) palco.onda({ ...o, dopo: 0.05, forza: f * 0.7 });
    if (suono.v.eco > 0.22 && i < 3) palco.onda({ ...o, dopo: 0.43, forza: f * suono.v.eco * 0.75 });
    const [x, y] = xy || origine(); onde.push({ x, y, eta: 0, f: f * [11, 8, 6, 3][i], largo: [150, 210, 60, 40][i], vel: [1500, 1150, 2000, 2400][i] }); if (onde.length > 7) onde.shift();
  }
  if (stato.b < 0 && tappe[stato.a].nome === 'farina' && i < 2) schizza();
}
/* la farina: tre schizzi presi dal video, uno dopo l'altro; a riposo si posa e torna la foto nitida */
const SCHIZZI = [[9, 43], [45, 66], [68, 95]]; const farina = { n: -1, f: 0, va: false, mix: 0, ferma: 0 };
function schizza() { if (!vCono.n || ridotto) return; if (farina.va && farina.f < SCHIZZI[farina.n][0] + 5) return; farina.n = (farina.n + 1) % SCHIZZI.length; if (!farina.va && farina.mix < 0.05) farina.n = 0; farina.f = SCHIZZI[farina.n][0]; farina.va = true; farina.ferma = 0; }

const annuncia = (t) => { $('#voce').textContent = t; };
function gesto() { provato = true; suono.accendi(); }
/** Dito giù su una voce. Restituisce la funzione da chiamare quando si alza. */
function suonaDaQui(i, opz = {}) {
  gesto(); const basta = suono.suona(i, opz.k ?? 1); colpo(i, opz); premuti[i]++; segna(i, true); let vivoTasto = true, onda = 0; const da = performance.now(); // un colpo secco resta visibile almeno un decimo di secondo
  if (i === 1) { tremito++; onda = setInterval(() => colpo(1, { ...opz, k: 0.45 }), 230); }
  return () => { if (!vivoTasto) return; vivoTasto = false; premuti[i]--; if (i === 1) { tremito--; clearInterval(onda); basta?.(); } setTimeout(() => { if (!premuti[i]) segna(i, false); }, Math.max(0, 110 - performance.now() + da)); };
}
const segna = (i, si) => tasti[i].classList.toggle('giu', si);
const lampo = (i, ms = 130) => { segna(i, true); pres[i] = 1; setTimeout(() => { if (!premuti[i]) segna(i, false); }, ms); };
tasti.forEach((b, i) => { let su; premi(b, { giu: () => { su = suonaDaQui(i); }, su: () => su?.() }); });
{ const L = { a: 0, s: 1, d: 2, f: 3, 1: 0, 2: 1, 3: 2, 4: 3 }, giu = {}; const inTesto = (e) => e.target.closest?.('input,textarea,[contenteditable]');
  addEventListener('keydown', (e) => { const i = L[e.key.toLowerCase()]; if (i === undefined || e.repeat || e.metaKey || e.ctrlKey || e.altKey || inTesto(e) || giu[i]) return; giu[i] = suonaDaQui(i); });
  addEventListener('keyup', (e) => { const i = L[e.key.toLowerCase()]; giu[i]?.(); delete giu[i]; }); addEventListener('blur', () => { for (const i in giu) { giu[i](); delete giu[i]; } }); }

/* i coni della foto (e i tasti fotografati) suonano davvero; l'erba si può toccare dove si vuole */
const tela = $('#palco');
function sotto(e) { // che cosa c'è sotto il dito
  const S = stato, x = e.clientX, y = e.clientY, su = S.b >= 0 && Math.hypot(x - S.cx, y - S.cy) < S.r, n = tappe[su ? S.b : S.a].nome, A = su ? S.B : S.A, [u, v] = palco.suFoto([x, y], A), s = SCENE[n]; if (u < -0.02 || u > 1.02) return null;
  if (n === 'comandi') { const i = TASTI.findIndex(([cx, cy, rx]) => Math.abs(u * 2200 - cx) < rx * 1.15 && v * 1235 > cy - 70 && v * 1235 < cy + 125); return i < 0 ? null : { voce: i }; }
  if (n === 'farina') return Math.hypot((u - 0.55) * ASP, (v - 0.52) * 1.35) < 0.72 ? { voce: 0 } : null;
  const c = s.coni?.findIndex(([cx, cy, rx, ry]) => Math.hypot((u - cx) / rx, (v - cy) / ry) < 1.4) ?? -1; if (c >= 0) return { voce: c };
  if (s.forza > 0.02 && v > (s.terra[2] > 0 ? s.terra[2] + 0.04 : 0)) return { voce: 0, k: 0.6, punto: [u, v], xy: [x, y] }; return null;
}
{ let su, da; tela.addEventListener('pointerdown', (e) => { if (e.button) return; if (e.pointerType === 'touch') { da = { x: e.clientX, y: e.clientY, t: e.timeStamp }; return; } const z = sotto(e); if (!z) return; tela.setPointerCapture?.(e.pointerId); su = suonaDaQui(z.voce, z); });
  tela.addEventListener('pointerup', (e) => { if (e.pointerType === 'touch') { if (da && Math.hypot(e.clientX - da.x, e.clientY - da.y) < 10 && e.timeStamp - da.t < 450) { const z = sotto(e); if (z) { const via = suonaDaQui(z.voce, z); setTimeout(via, 160); } } da = null; return; } su?.(); su = null; }); tela.addEventListener('pointercancel', () => { su?.(); su = null; da = null; });
  if (!dito) tela.addEventListener('pointermove', (e) => tela.classList.toggle('suona', !!sotto(e)?.voce || sotto(e)?.voce === 0)); }

const altoparlante = $('.altoparlante'), membrana = $('.membrana'); { let su; premi(altoparlante, { giu: () => { const r = altoparlante.getBoundingClientRect(); su = suonaDaQui(0, { xy: [r.left + r.width / 2, r.top + r.height / 2] }); }, su: () => su?.() }); }
/* ---------- registra, ritmo, zitto ---------- */
const bR = $('#registra'), bT = $('#ritmo'), bZ = $('#zitto'), barre = tasti.map((b) => { const g = $('.giro', b); return Array.from({ length: PASSI }, () => g.appendChild(document.createElement('u'))); });
const scrivi = (b, si, a, c) => { b.setAttribute('aria-pressed', si); $('span', b).textContent = si ? c : a; };
function mostraGiro() { suono.giro.forEach((r, i) => r.forEach((x, s) => barre[i][s].classList.toggle('pieno', !!x))); html.classList.toggle('gira', suono.va); scrivi(bR, suono.registra, 'Registra', 'Fatto'); scrivi(bT, suono.va, 'Ritmo', 'Ferma'); }
bR.addEventListener('click', () => { gesto(); if (!suono.cx) return; if (suono.registra) { suono.registra = false; if (suono.vuoto) suono.ferma(); annuncia(suono.vuoto ? 'Non hai suonato niente.' : 'Registrato. Il giro continua da solo.'); } else { suono.parti(true); annuncia('Sto registrando: suona, il giro si ripete e tiene tutto.'); } mostraGiro(); });
bT.addEventListener('click', () => { gesto(); if (!suono.cx) return; if (suono.va) suono.ferma(); else suono.parti(false); mostraGiro(); barre.forEach((r) => r.forEach((u) => u.classList.remove('ora'))); });
bZ.addEventListener('click', () => { suono.zitto(!suono.muto); scrivi(bZ, suono.muto, 'Zitto', 'Riaccendi'); });
document.addEventListener('visibilitychange', () => { if (!suono.cx) return; if (document.hidden) suono.cx.suspend(); else if (provato) suono.cx.resume(); });

/* ---------- semi di giorno, lucciole di notte ---------- */
const aria = $('#aria'), pen = aria.getContext('2d'), VOLA = []; let ariaPiena = false;
const SEME = [0, 1, 2].map((s) => { const c = document.createElement('canvas'), n = 96; c.width = c.height = n; const x = c.getContext('2d'); x.translate(n / 2, n / 2); x.filter = `blur(${[0.4, 0.9, 2.2][s]}px)`; x.strokeStyle = 'rgba(255,240,208,.9)'; x.lineWidth = [1, 1.5, 3][s]; x.lineCap = 'round'; for (let i = 0; i < 17; i++) { const a = -Math.PI / 2 + (i / 16 - 0.5) * 2.7, r = 27 + 6 * Math.sin(i * 7.3); x.beginPath(); x.moveTo(0, 4); x.quadraticCurveTo(Math.cos(a) * r * 0.5, 4 + Math.sin(a) * r * 0.62, Math.cos(a) * r, 4 + Math.sin(a) * r * 0.86); x.stroke(); } x.strokeStyle = 'rgba(214,176,120,.9)'; x.beginPath(); x.moveTo(0, 4); x.lineTo(1, 27); x.stroke(); x.fillStyle = 'rgba(120,82,40,.95)'; x.beginPath(); x.ellipse(1, 31, 2, 6, 0, 0, TAU); x.fill(); return c; });
const LUCE = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(246,255,150,1)'); g.addColorStop(0.16, 'rgba(214,255,60,.95)'); g.addColorStop(0.3, 'rgba(180,230,40,.28)'); g.addColorStop(1, 'rgba(160,220,30,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return c; })();
if (!ridotto) for (let i = 0, n = telefono ? 12 : 22; i < n; i++) VOLA.push({ x: Math.random(), y: Math.random(), z: i % 9 === 0 ? 2 : i % 3 === 0 ? 1 : 0, f: Math.random() * TAU, g: Math.random() * TAU, vx: 0, vy: 0, w: 0.6 + Math.random() });
const PRATI = { tramonto: 'seme', notte: 'luce', veglia: 'luce', alba: 'seme' };
function volano(dt, t) {
  const S = stato, tipo = (x, y) => PRATI[tappe[S.b >= 0 && Math.hypot(x - S.cx, y - S.cy) < S.r ? S.b : S.a].nome]; if (S.coperto || (!PRATI[tappe[S.a].nome] && !(S.b >= 0 && PRATI[tappe[S.b].nome]))) { if (ariaPiena) { pen.clearRect(0, 0, aria.width, aria.height); ariaPiena = false; } return; }
  const d = Math.min(devicePixelRatio || 1, 1.5); if (aria.width !== Math.round(W * d) || aria.height !== Math.round(H * d)) { aria.width = Math.round(W * d); aria.height = Math.round(H * d); } pen.setTransform(d, 0, 0, d, 0, 0); pen.clearRect(0, 0, W, H); ariaPiena = true;
  for (const p of VOLA) {
    let X = p.x * W, Y = p.y * H; for (const o of onde) { const dx = X - o.x, dy = Y - o.y, D = Math.hypot(dx, dy) + 1, s = (D - o.eta * o.vel) / 130; if (Math.abs(s) < 2) { const k = Math.exp(-s * s) * o.f * 34 * dt * Math.exp(-D / 1300); p.vx += (dx / D) * k * 2.2; p.vy += (dy / D) * k * 2.2 - k * 0.8; } }
    p.vx = segui(p.vx, 9 + p.z * 9 + Math.sin(t * 0.4 * p.w + p.f) * 11, 1.3, dt); p.vy = segui(p.vy, Math.sin(t * 0.6 * p.w + p.g) * 9 - 2.5, 1.3, dt); p.x += (p.vx * dt) / W; p.y += (p.vy * dt) / H; if (p.x > 1.05) { p.x = -0.05; p.y = Math.random() * 0.8; } if (p.x < -0.06) p.x = 1.04; if (p.y < -0.06) p.y = 0.75; if (p.y > 1.05) p.y = 0.1;
    X = p.x * W; Y = p.y * H; const che = tipo(X, Y); if (!che) continue;
    if (che === 'seme') { if (Y > H * 0.78 && p.z < 2) continue; const g = [24, 34, 74][p.z] * p.w; pen.globalAlpha = [0.85, 0.8, 0.45][p.z]; pen.save(); pen.translate(X, Y); pen.rotate(Math.sin(t * 0.5 * p.w + p.f) * 0.5 + p.vx * 0.006); pen.drawImage(SEME[p.z], -g / 2, -g / 2, g, g); pen.restore(); }
    else { const YY = H * (0.24 + p.y * 0.72), on = clamp(Math.sin(t * (0.9 + p.w * 0.6) + p.f * 3) * 1.5 - 0.35 + batti.x * 1.4); if (on < 0.02) continue; const g = (p.z === 2 ? 46 : 15 + p.w * 9) * (0.75 + on * 0.4); pen.globalAlpha = on * (p.z === 2 ? 0.55 : 1); pen.drawImage(LUCE, X - g / 2, YY - g / 2, g, g); }
  }
  pen.globalAlpha = 1;
}

/* ---------- dentro: prima il frontale, poi un pezzo alla volta ---------- */
const sezDentro = tappe.find((x) => x.id === 'dentro'), pezzi = $$('.pezzi li'); let pezzo = -1; const evid = { da: 0, a: 0, k: 1, forza: 0 };
pezzi.forEach((li, i) => $('button', li).addEventListener('click', () => { if (!vivo) { pezzi.forEach((x) => x.classList.toggle('vivo', x === li)); return; } vaiA(sezDentro.su + (sezDentro.alta - sezDentro.passa) * (0.33 + (i + 0.5) * 0.1675), { durata: 0.8 }); }));
function altezzePezzi() { if (inPiedi.matches) return; pezzi.forEach((li) => { const p = $('p', li), h = p.style.height; p.style.height = 'auto'; li.style.setProperty('--h', p.scrollHeight + 'px'); p.style.height = h; }); }
function mostraPezzo(q) { const i = q < 0.33 ? -1 : Math.min(3, Math.floor((q - 0.33) / 0.1675)); if (i === pezzo) return; if (i >= 0 && pezzo >= 0) { evid.da = pezzo; evid.a = i; evid.k = 0; } else if (i >= 0) { evid.da = evid.a = i; evid.k = 1; } pezzo = i; pezzi.forEach((li, k) => { li.classList.toggle('vivo', k === i); $('button', li).setAttribute('aria-expanded', k === i); }); parole.delete(sezDentro); }

/* ---------- comandi: si gira la manopola della foto, cambia il suono ---------- */
const giri = [0, 0, 0], manopole = $$('.manopola'), GIRO = 2.35;
manopole.forEach((el, i) => {
  const ch = el.dataset.v; let su = null; const metti = (v) => { suono.v[ch] = clamp(v); suono.gira(); const n = Math.round(suono.v[ch] * 100); el.setAttribute('aria-valuenow', n); el.setAttribute('aria-valuetext', `${n} su 100`); }; metti(suono.v[ch]); giri[i] = (suono.v[ch] - 0.5) * 2 * GIRO;
  el.addEventListener('pointerdown', (e) => { gesto(); el.setPointerCapture?.(e.pointerId); su = { x: e.clientX, y: e.clientY }; el.classList.add('preso'); }); el.addEventListener('pointermove', (e) => { if (!su) return; metti(suono.v[ch] + (e.clientX - su.x - (e.clientY - su.y)) / 260); su = { x: e.clientX, y: e.clientY }; });
  ['pointerup', 'pointercancel'].forEach((k) => el.addEventListener(k, () => { if (!su) return; su = null; el.classList.remove('preso'); if (!suono.va) { const via = suonaDaQui(i === 1 ? 1 : 0); setTimeout(via, 260); } }));
  el.addEventListener('keydown', (e) => { const d = { ArrowUp: 0.05, ArrowRight: 0.05, ArrowDown: -0.05, ArrowLeft: -0.05, PageUp: 0.2, PageDown: -0.2 }[e.key]; if (d) { e.preventDefault(); metti(suono.v[ch] + d); } if (e.key === 'Home') { e.preventDefault(); metti(0); } if (e.key === 'End') { e.preventDefault(); metti(1); } });
});
const iComandi = tappe.findIndex((x) => x.id === 'comandi');
function posaManopole() { const S = stato, A = !vivo ? palco.inquadra('comandi') : S.a === iComandi ? S.A : S.b === iComandi ? S.B : null; if (!A) return; manopole.forEach((el, i) => { const [cx, cy, rx] = MANOPOLE[i], [x, y] = palco.schermo([cx / 2200, (cy + 34) / 1235], A), g = Math.max(56, (rx / 2200 / A[0]) * W * 2.3); el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; el.style.width = el.style.height = g.toFixed(0) + 'px'; el.style.setProperty('--giu', (g * 0.06).toFixed(0) + 'px'); }); }

/* ---------- ciclo ---------- */
let yPrima = -1, dimostra = 1.5, lente = 0, lento = 0, vistaA = -1; const iFarina = tappe.findIndex((x) => x.id === 'suono'), iCerchi = tappe.findIndex((x) => x.id === 'cerchi'), iDentro = tappe.indexOf(sezDentro);
const inScena = (i) => stato.a === i || stato.b === i;
function passo(dt, t) {
  if (scrollY !== yPrima || sporco) { yPrima = scrollY; sporco = false; regia(); ritaglia(); testata(); posaManopole(); rifornisci(); if (stato.a !== vistaA) { vistaA = stato.a; const id = tappe[vistaA].id, v = { bici: 'spiaggia', cortile: 'spiaggia', cerchi: 'suono', maniglia: 'spiaggia' }[id] || id; $$('.testa nav a').forEach((a) => a.hash === '#' + v ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); } }
  const S = stato, q = palco.q, nome = tappe[S.a].nome;
  // la cassa si suona da sola, in silenzio, finché nessuno prova
  if (!provato && !ridotto && html.classList.contains('pronta') && S.a === 0 && S.k < 0.3) { dimostra -= dt; if (dimostra < 0) { dimostra = 3.4; colpo(0, { k: 0.85 }); lampo(0, 190); } }
  if (!provato && !ridotto && S.a === iFarina && S.b < 0 && !farina.va && vCono.n) { lente += dt; if (lente > 0.7) { lente = -3.2; colpo(0, { k: 0.8 }); lampo(0, 190); } }
  for (const p of suono.usciti()) { p.voci.forEach((i) => { colpo(i, { k: i === 1 ? 0.7 : 0.9 }); lampo(i, 90); }); barre.forEach((r) => { r[(p.s + 15) % 16].classList.remove('ora'); r[p.s].classList.add('ora'); }); if (suono.registra) mostraGiro(); }
  // coni: molla e smorzamento, più il tremito del basso tenuto
  for (const c of coni) { for (let i = 0; i < 4; i++) { const h = dt / 4; c.v += (-820 * c.x - 15 * c.v) * h; c.x += c.v * h; } } const trema = tremito > 0 ? Math.sin(t * 69) * 0.2 * (ridotto ? 0.3 : 1) : 0; batti.x = segui(batti.x, tremito > 0 ? 0.3 : 0, 5.5, dt);
  for (let i = 0; i < 4; i++) pres[i] = segui(pres[i], premuti[i] ? 1 : 0, premuti[i] ? 40 : 11, dt);
  // testi: ogni parola si scosta quando l'onda le passa sotto
  for (let i = onde.length - 1; i >= 0; i--) { onde[i].eta += dt; if (onde[i].eta > 1.5) onde.splice(i, 1); }
  if (onde.length || mossi.size) { const chi = S.coperto || (domande.getBoundingClientRect().top < innerHeight && domande.getBoundingClientRect().bottom > 0) ? [tappe.find((x) => x.id === 'domande')] : [tappe[S.a], ...(S.b >= 0 ? [tappe[S.b]] : [])]; const dy = scrollY, visti = new Set();
    for (const x of chi) for (const w of posti(x)) { let ox = 0, oy = 0; const Y = x.strato ? w.y : w.y - dy; if (Y < -80 || Y > innerHeight + 80) continue; for (const o of onde) { const a = w.x - o.x, b = Y - o.y, D = Math.hypot(a, b) + 1, s = (D - o.eta * o.vel) / o.largo; if (s > 2.4 || s < -4) continue; const g = (Math.exp(-s * s) - 0.55 * Math.exp(-((s + 1.6) ** 2))) * o.f * Math.exp(-D / 1700); ox += (a / D) * g; oy += (b / D) * g; } if (Math.abs(ox) + Math.abs(oy) > 0.05) { w.el.style.transform = `translate(${ox.toFixed(2)}px,${oy.toFixed(2)}px)`; visti.add(w.el); mossi.add(w.el); } }
    for (const e of mossi) if (!visti.has(e)) { e.style.transform = ''; mossi.delete(e); } }
  if (S.coperto || !vivo || html.classList.contains('su-crema')) { const k = (1 + (coni[1].x + trema) * 0.055).toFixed(4); if (membrana.dataset.k !== k) { membrana.dataset.k = k; membrana.style.scale = k; } }
  if (!vivo) return; q.spento = S.coperto; if (S.coperto) return; volano(dt, t);
  // farina, cerchi nell'erba, frontale
  if (inScena(iFarina)) { if (farina.va) { farina.f += dt * 34; farina.mix = segui(farina.mix, 1, 40, dt); if (farina.f >= SCHIZZI[farina.n][1]) { farina.f = SCHIZZI[farina.n][1]; farina.va = false; } vCono.vai(farina.f / 119); } else { farina.ferma += dt; if (farina.ferma > 0.5) farina.mix = segui(farina.mix, 0, 1.7, dt); if (farina.mix < 0.004) farina.mix = 0; if (!farina.mix && vCono.n) vCono.vai(SCHIZZI[0][0] / 119); } q.set('farina', vCono.n ? farina.mix : 0); }
  if (inScena(iCerchi)) { const p = S.a === iCerchi ? S.q : 0; if (vPrato.n) { vPrato.vai(ridotto ? 0 : tratto(p, 0.02, 1)); q.set('erba', ridotto || !vPrato.attuale ? 0 : tratto(p, 0.0, 0.05)); } }
  if (inScena(iDentro)) { const p = S.a === iDentro ? S.q : 0; q.set('apre', dolce(tratto(p, 0.06, 0.3))); mostraPezzo(p); evid.k = segui(evid.k, 1, 9, dt); evid.forza = segui(evid.forza, pezzo >= 0 ? 1 : 0, 7, dt); q.set('pezzo', [evid.a, evid.da, Math.round(evid.k * 250) / 250, Math.round(evid.forza * 250) / 250]); }
  if (inScena(iComandi)) { manopole.forEach((el, i) => { giri[i] = segui(giri[i], (suono.v[el.dataset.v] - 0.5) * 2 * GIRO, 14, dt); }); q.set('giri', giri.map((x) => Math.round(x * 500) / 500)); q.set('tasti', pres.map((x) => Math.round(x * 200) / 200)); }
  const arr = (x) => Math.round(x * 400) / 400; q.set('ex', [arr(coni[0].x + trema), arr(coni[1].x + trema)]); q.set('batti', arr(batti.x)); const prato = !ridotto && (PRATI[nome] || (S.b >= 0 && PRATI[tappe[S.b].nome])); q.set('vento', prato ? 1 : 0); q.continuo = !!prato || palco.mosso;
  palco.passo(dt, { nome, A: S.A }, S.b >= 0 ? { nome: tappe[S.b].nome, A: S.B } : null, S.b >= 0 ? [S.cx / W, S.cy / H, S.r / H, 1] : [0.5, 0.5, 0, 0]);
  // se la scheda grafica non tiene il passo si scende di risoluzione, una volta sola
  if (q.continuo && lento >= 0 && html.classList.contains('pronta')) { lento = dt > 0.026 ? lento + dt : Math.max(0, lento - dt * 2); if (lento > 2.2) { lento = -1; q.dpr = Math.min(q.dpr, 1) * (devicePixelRatio > 1 ? 1 : 0.8); q._misura(); q._passo(0); } }
}

/* ---------- menu, modulo, tastiera ---------- */
const apri = $('.apri'), chiudi = () => { html.classList.remove('aperto'); apri.setAttribute('aria-expanded', false); apri.textContent = 'Menu'; };
apri.addEventListener('click', () => { const si = html.classList.toggle('aperto'); apri.setAttribute('aria-expanded', si); apri.textContent = si ? 'Chiudi' : 'Menu'; });
$('#voci').addEventListener('click', (e) => { if (e.target.closest('a')) chiudi(); }); addEventListener('keydown', (e) => { if (e.key === 'Escape') chiudi(); });
$('#modulo').addEventListener('submit', (e) => { e.preventDefault(); const m = $('#mail'), ok = m.value.trim() && m.checkValidity(); m.setAttribute('aria-invalid', !ok); $('#esito').textContent = ok ? 'È una prova: non abbiamo inviato né salvato niente.' : 'Controlla l’indirizzo email.'; if (!ok) m.focus(); });
// chi arriva con il tasto Tab su un comando di una scena nascosta viene portato alla sua scena
if (vivo) document.addEventListener('focusin', (e) => { const s = e.target.closest?.('main > section'); if (!s || e.target === s) return; const i = tappe.findIndex((x) => x.el === s), x = tappe[i]; if (!x?.strato || i === stato.a) return; vaiA(x.su + (x.alta - x.passa) * 0.12, { durata: 0.6 }); });

/* ---------- avvio ---------- */
let largo = innerWidth; addEventListener('resize', () => { if (dito && innerWidth === largo) { misura(); return; } largo = innerWidth; palco.verticale = inPiedi.matches; altezzePezzi(); misura(); });
new ResizeObserver(() => misura()).observe($('main')); if (vivo) new ResizeObserver(() => misura()).observe(tela);
const attesa = $('#attesa'); if (vivo) palco.q.texture('M', 'media/maschere.webp'); misura(); regia(); ritaglia();
await avvia([vivo ? palco.carica(SCENE[tappe[stato.a].nome].foto) : null], { avanza: (k) => attesa.style.setProperty('--k', k) });
altezzePezzi(); misura(); mostraGiro(); if (!vivo) pezzi[0].classList.add('vivo'); ciclo(passo);
if (!vivo || ridotto) attesa.remove(); else { // il primo cerchio parte dal cono e porta via l'attesa
  regia(); const [cx, cy] = SCENE[tappe[stato.a].nome].centro ? palco.schermo(SCENE[tappe[stato.a].nome].centro, stato.A) : [W / 2, H / 2], R = Math.hypot(Math.max(cx, W - cx), Math.max(cy, innerHeight - cy)) * 1.05, i = $('i', attesa), s = { r: 0 };
  const g = i.offsetWidth, meta = (SCENE.tramonto.coni[1][2] * 1.4 * 2 * W) / stato.A[0]; gsap.timeline().to(i, { left: cx, top: cy, scale: meta / g, duration: 0.7, ease: 'expo.inOut', delay: 0.15 }).add(() => { colpo(0, { k: 1.25 }); lampo(0, 200); }).to(s, { r: R, duration: 0.95, ease: 'power2.in', onUpdate: () => { const r = s.r.toFixed(1); attesa.style.clipPath = `path(evenodd,"M-9 -9H${innerWidth + 9}V${innerHeight + 99}H-9ZM${cx - r} ${cy}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0Z")`; } }).add(() => attesa.remove()); }
