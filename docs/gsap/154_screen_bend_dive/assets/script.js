// 154 · Screen Bend Dive
// Accanto a una frase che compare riga per riga c'è il riquadro di un editor (interfaccia disegnata in un canvas 2D).
// In WebGL il riquadro è un piano suddiviso appoggiato al segnaposto DOM. Nella sezione fissata, con lo scroll:
//  1. il piano scivola al centro e cresce fino a coprire lo schermo;
//  2. nel vertex shader si incurva a barile come visto da un grandangolo (i bordi si gonfiano, gli angoli restano
//     fermi, il centro si ingrandisce) con un filo di separazione dei colori e il bordo che si scurisce;
//  3. intanto la vista entra nella tela dell'editor e, al massimo della curva, la locandina lascia il posto alla foto
//     della sezione seguente, che poi si raddrizza a tutto schermo. Nessuno stacco.
import * as THREE from 'three';

gsap.registerPlugin(ScrollTrigger);

const riduci = matchMedia('(prefers-reduced-motion: reduce)').matches;
const radice = document.documentElement;
const SANS = '"Inter", "Helvetica Neue", Helvetica, Arial, sans-serif';

/* ---------- Lenis: una sola istanza sincronizzata col ticker GSAP ---------- */
const lenis = new Lenis({ lerp: 0.1 });
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add((t) => lenis.raf(t * 1000));
gsap.ticker.lagSmoothing(0);

/* ---------- elementi ---------- */
const sezione = document.querySelector('.tuffo');
const schermo = sezione.querySelector('.schermo');
const piano = sezione.querySelector('.schermo__piano');
const tela = sezione.querySelector('.tuffo__tela');
const testo = sezione.querySelector('.tuffo__testo');
const righe = [...sezione.querySelectorAll('.riga > span')];
const nota = sezione.querySelector('.tuffo__nota');
const arrivoFoto = sezione.querySelector('.arrivo__foto');
const arrivoVelo = sezione.querySelector('.arrivo__velo');
const arrivoPezzi = [...sezione.querySelectorAll('.arrivo__testo > *')];
const didascalia = sezione.querySelector('.arrivo__didascalia');

/* ---------- immagini ---------- */
const MINIATURE = ['vaso', 'argilla', 'lino', 'espresso', 'poster-luce', 'pane', 'poster-terra'];
const img = {};
function carica(nome, file) {
	return new Promise((ok) => {
		const i = new Image();
		i.decoding = 'async';
		i.onload = () => { img[nome] = i; ok(); };
		i.onerror = () => ok();
		i.src = `assets/img/${file}.webp`;
	});
}

/* ---------- l'editor disegnato in 2D ---------- */
const g = piano.getContext('2d');
let telaEditor = { x: 0, y: 0, w: 1, h: 1 }; // rettangolo della tela centrale, in px del canvas

function rr(x, y, w, h, r) {
	g.beginPath();
	g.roundRect(x, y, w, h, r);
}
function copri(im, x, y, w, h, r = 0, fy = 0.5) {
	if (!im) { g.fillStyle = '#2b2a27'; rr(x, y, w, h, r); g.fill(); return; }
	const s = Math.max(w / im.naturalWidth, h / im.naturalHeight);
	const sw = w / s;
	const sh = h / s;
	g.save();
	rr(x, y, w, h, r);
	g.clip();
	g.drawImage(im, (im.naturalWidth - sw) / 2, (im.naturalHeight - sh) * fy, sw, sh, x, y, w, h);
	g.restore();
}
function scritta(t, x, y, px, colore, peso = 500, allinea = 'left') {
	g.font = `${peso} ${px}px ${SANS}`;
	g.fillStyle = colore;
	g.textAlign = allinea;
	g.textBaseline = 'middle';
	g.fillText(t, x, y);
}

function disegnaEditor(W, H) {
	piano.width = W;
	piano.height = H;
	const u = H / 100;
	const pad = 1.6 * u;
	const crema = '#EDE6D8';
	const grigio = '#8c877e';
	g.fillStyle = '#161513';
	g.fillRect(0, 0, W, H);

	// barra in alto
	const barra = 7.6 * u;
	g.fillStyle = '#1d1c1a';
	g.fillRect(0, 0, W, barra);
	g.fillStyle = '#B4532F';
	g.beginPath(); g.arc(pad + 1.3 * u, barra / 2, 1.3 * u, 0, Math.PI * 2); g.fill();
	scritta('Ardesia Studio', pad + 3.6 * u, barra / 2, 2.1 * u, crema, 600);
	const marchio = g.measureText('Ardesia Studio').width;
	scritta('Locandina · Forma', pad + 3.6 * u + marchio + 1.8 * u, barra / 2, 1.9 * u, grigio, 500);
	const voci = ['Composizione', 'Movimento', 'Esporta'];
	g.font = `500 ${1.9 * u}px ${SANS}`;
	const larghe = voci.map((v) => g.measureText(v).width + 3.6 * u);
	const tot = larghe.reduce((a, b) => a + b, 0) + 0.8 * u;
	let px = W / 2 - tot / 2;
	g.fillStyle = '#262522';
	rr(px, barra / 2 - 2.5 * u, tot, 5 * u, 2.5 * u); g.fill();
	px += 0.4 * u;
	voci.forEach((v, i) => {
		if (i === 0) { g.fillStyle = crema; rr(px, barra / 2 - 2.1 * u, larghe[i], 4.2 * u, 2.1 * u); g.fill(); }
		scritta(v, px + larghe[i] / 2, barra / 2, 1.9 * u, i === 0 ? '#1C1B19' : '#cfc9bd', 500, 'center');
		px += larghe[i];
	});
	// a destra: due persone e "Condividi"
	const cw = 11 * u;
	g.fillStyle = '#B4532F';
	rr(W - pad - cw, barra / 2 - 2.3 * u, cw, 4.6 * u, 2.3 * u); g.fill();
	scritta('Condividi', W - pad - cw / 2, barra / 2, 1.9 * u, '#fff', 600, 'center');
	['#6f7f9c', '#c9a27a'].forEach((c, i) => {
		g.fillStyle = c;
		g.beginPath(); g.arc(W - pad - cw - 3 * u - i * 3 * u, barra / 2, 1.7 * u, 0, Math.PI * 2); g.fill();
		g.strokeStyle = '#1d1c1a'; g.lineWidth = 0.4 * u; g.stroke();
	});

	// timeline in basso
	const tl = 18 * u;
	const tlY = H - tl;
	g.fillStyle = '#1a1917';
	g.fillRect(0, tlY, W, tl);
	g.fillStyle = 'rgba(255,255,255,0.06)';
	g.fillRect(0, tlY, W, Math.max(1, 0.15 * u));

	// colonna a sinistra: archivio
	const sx = W * 0.15;
	scritta('Archivio', pad, barra + 3.4 * u, 1.7 * u, grigio, 500);
	const mw = (sx - pad * 2 - 1.2 * u) / 2;
	const mh = mw * 1.3;
	MINIATURE.slice(0, 6).forEach((n, i) => {
		const x = pad + (i % 2) * (mw + 1.2 * u);
		const y = barra + 6 * u + Math.floor(i / 2) * (mh + 1.2 * u);
		if (y + mh > tlY - pad) return;
		copri(img[n], x, y, mw, mh, 0.9 * u);
		if (i === 4) {
			g.strokeStyle = crema; g.lineWidth = Math.max(1.5, 0.35 * u);
			rr(x - 0.45 * u, y - 0.45 * u, mw + 0.9 * u, mh + 0.9 * u, 1.3 * u); g.stroke();
		}
	});

	// pannello a destra: proprietà
	const dw = W * 0.19;
	const dx = W - dw;
	g.fillStyle = '#1b1a18';
	g.fillRect(dx, barra, dw, tlY - barra);
	g.fillStyle = 'rgba(255,255,255,0.06)';
	g.fillRect(dx, barra, Math.max(1, 0.15 * u), tlY - barra);
	let y = barra + 3.4 * u;
	const ix = dx + pad;
	const iw = dw - pad * 2;
	scritta('Proprietà', ix, y, 1.7 * u, grigio, 500);
	y += 4.6 * u;
	scritta('Tinta', ix, y, 1.8 * u, crema, 500);
	y += 3.6 * u;
	['#1C1B19', '#EDE6D8', '#B4532F', '#1F2C4A', '#C8312A'].forEach((c, i) => {
		const cx = ix + 1.5 * u + i * 4 * u;
		g.fillStyle = c;
		g.beginPath(); g.arc(cx, y, 1.5 * u, 0, Math.PI * 2); g.fill();
		g.strokeStyle = 'rgba(255,255,255,0.18)'; g.lineWidth = Math.max(1, 0.2 * u); g.stroke();
		if (i === 4) { g.strokeStyle = crema; g.lineWidth = Math.max(1.5, 0.35 * u); g.beginPath(); g.arc(cx, y, 2.2 * u, 0, Math.PI * 2); g.stroke(); }
	});
	y += 5 * u;
	[['Grana', 0.38], ['Contrasto', 0.66], ['Morbidezza', 0.3], ['Velocità', 0.55]].forEach(([nome, v]) => {
		if (y > tlY - 8 * u) return;
		scritta(nome, ix, y, 1.8 * u, crema, 500);
		scritta(`${Math.round(v * 100)}`, ix + iw, y, 1.7 * u, grigio, 500, 'right');
		y += 3.4 * u;
		g.fillStyle = 'rgba(255,255,255,0.14)';
		rr(ix, y - 0.2 * u, iw, 0.4 * u, 0.2 * u); g.fill();
		g.fillStyle = crema;
		rr(ix, y - 0.2 * u, iw * v, 0.4 * u, 0.2 * u); g.fill();
		g.beginPath(); g.arc(ix + iw * v, y, 1.1 * u, 0, Math.PI * 2); g.fill();
		y += 5 * u;
	});
	if (y < tlY - 6 * u) {
		scritta('Movimento', ix, y, 1.8 * u, crema, 500);
		g.fillStyle = '#B4532F';
		rr(ix + iw - 5.4 * u, y - 1.5 * u, 5.4 * u, 3 * u, 1.5 * u); g.fill();
		g.fillStyle = '#fff';
		g.beginPath(); g.arc(ix + iw - 1.6 * u, y, 1.1 * u, 0, Math.PI * 2); g.fill();
	}

	// tela centrale con la locandina selezionata
	const tx = sx + pad * 0.5;
	const ty = barra + pad;
	const tw = dx - pad - tx;
	const th = tlY - pad - ty;
	telaEditor = { x: tx, y: ty, w: tw, h: th };
	g.fillStyle = '#22211e';
	rr(tx, ty, tw, th, 1.2 * u); g.fill();
	// puntinato leggero
	g.fillStyle = 'rgba(255,255,255,0.05)';
	const passo = 2.6 * u;
	for (let yy = ty + passo; yy < ty + th; yy += passo) {
		for (let xx = tx + passo; xx < tx + tw; xx += passo) g.fillRect(xx, yy, Math.max(1, 0.18 * u), Math.max(1, 0.18 * u));
	}
	const ph = th * 0.84;
	const pw = ph * 0.75;
	const ppx = tx + (tw - pw) / 2;
	const ppy = ty + (th - ph) / 2 + 0.6 * u;
	g.save();
	g.shadowColor = 'rgba(0,0,0,0.5)';
	g.shadowBlur = 3 * u;
	g.shadowOffsetY = 1.2 * u;
	g.fillStyle = '#000';
	g.fillRect(ppx, ppy, pw, ph);
	g.restore();
	copri(img.poster, ppx, ppy, pw, ph, 0);
	// maniglie di selezione
	g.strokeStyle = '#B4532F';
	g.lineWidth = Math.max(1, 0.25 * u);
	g.strokeRect(ppx - 0.6 * u, ppy - 0.6 * u, pw + 1.2 * u, ph + 1.2 * u);
	g.fillStyle = '#fff';
	[[0, 0], [1, 0], [0, 1], [1, 1]].forEach(([a, b]) => {
		const hx = ppx - 0.6 * u + a * (pw + 1.2 * u);
		const hy = ppy - 0.6 * u + b * (ph + 1.2 * u);
		g.fillRect(hx - 0.7 * u, hy - 0.7 * u, 1.4 * u, 1.4 * u);
		g.strokeRect(hx - 0.7 * u, hy - 0.7 * u, 1.4 * u, 1.4 * u);
	});
	g.fillStyle = '#B4532F';
	rr(ppx - 0.6 * u, ppy - 4.4 * u, 12.6 * u, 3 * u, 0.6 * u); g.fill();
	scritta('1080 × 1440', ppx + 5.7 * u, ppy - 2.9 * u, 1.6 * u, '#fff', 600, 'center');

	// timeline: righello, fotogrammi, titolo, testina
	const rx = pad + 9 * u;
	const rw = W - rx - pad;
	scritta('00:04:12', pad, tlY + 3.6 * u, 1.7 * u, crema, 600);
	scritta('Riprese', pad, tlY + 9.2 * u, 1.6 * u, grigio, 500);
	scritta('Titolo', pad, tlY + 14.4 * u, 1.6 * u, grigio, 500);
	g.fillStyle = 'rgba(255,255,255,0.22)';
	for (let i = 0; i <= 48; i++) {
		const x = rx + (rw * i) / 48;
		const lungo = i % 6 === 0;
		g.fillRect(x, tlY + 2 * u, Math.max(1, 0.12 * u), lungo ? 2 * u : 1 * u);
		if (lungo && i < 48) scritta(`00:${String(i / 6 * 2).padStart(2, '0')}`, x + 0.6 * u, tlY + 4.8 * u, 1.3 * u, grigio, 500);
	}
	const fh = 4.4 * u;
	const fw = fh * 1.25;
	const fy = tlY + 7 * u;
	for (let x = rx, i = 0; x < rx + rw - fw * 0.5; x += fw + 0.35 * u, i++) {
		copri(img[MINIATURE[Math.floor(i / 3) % MINIATURE.length]], x, fy, Math.min(fw, rx + rw - x), fh, 0.5 * u);
	}
	g.fillStyle = 'rgba(237,230,216,0.85)';
	rr(rx + rw * 0.12, tlY + 12.8 * u, rw * 0.34, 3 * u, 0.6 * u); g.fill();
	scritta('FORMA · titolo', rx + rw * 0.12 + 1.2 * u, tlY + 14.3 * u, 1.5 * u, '#1C1B19', 600);
	g.fillStyle = 'rgba(31,44,74,0.9)';
	rr(rx + rw * 0.52, tlY + 12.8 * u, rw * 0.22, 3 * u, 0.6 * u); g.fill();
	const testina = rx + rw * 0.38;
	g.fillStyle = '#B4532F';
	g.fillRect(testina - Math.max(1, 0.15 * u), tlY + 1.4 * u, Math.max(2, 0.3 * u), tl - 2.4 * u);
	g.beginPath();
	g.moveTo(testina - 1.2 * u, tlY + 1.2 * u);
	g.lineTo(testina + 1.2 * u, tlY + 1.2 * u);
	g.lineTo(testina, tlY + 3 * u);
	g.closePath();
	g.fill();
}

/* ---------- misure ---------- */
const stato = { p: 0, w: 1, h: 1, inizio: { x: 0, y: 0, w: 1, h: 1 }, raggio: 22 };
function misura() {
	const rs = sezione.getBoundingClientRect();
	const r = schermo.getBoundingClientRect();
	stato.w = sezione.clientWidth;
	stato.h = sezione.clientHeight;
	stato.inizio = { x: r.left - rs.left, y: r.top - rs.top, w: r.width, h: r.height };
	stato.raggio = parseFloat(getComputedStyle(schermo).borderTopLeftRadius) || 20;
	const dpr = Math.min(devicePixelRatio || 1, 2);
	const W = Math.round(Math.min(2400, r.width * dpr * 2.2));
	const H = Math.round(W * (r.height / r.width));
	disegnaEditor(W, H);
}

/* ---------- WebGL ---------- */
const VERT = /* glsl */ `
uniform vec2 uCentro;
uniform vec2 uDim;
uniform float uMargine;
uniform float uCurva;
varying vec2 vQ;
void main() {
	// il piano unitario viene allargato di un margine (per l'ombra) e portato alle misure del riquadro
	vec2 locale = position.xy * (uDim + 2.0 * uMargine);
	vec2 q = locale / uDim;
	// barile con angoli fermi: il fattore vale 1 negli angoli, di più sui bordi e al centro
	float s = (1.0 + 0.5 * uCurva) / (1.0 + uCurva * dot(q, q));
	vQ = q;
	gl_Position = projectionMatrix * vec4(uCentro + locale * s, 0.0, 1.0);
}`;

const FRAG = /* glsl */ `
uniform sampler2D uEditor;
uniform sampler2D uFoto;
uniform vec4 uReg;
uniform vec2 uDim;
uniform vec2 uFotoScala;
uniform float uFotoY;
uniform float uRaggio;
uniform float uOmbra;
uniform float uCurva;
uniform float uFotoMix;
varying vec2 vQ;

float rettangolo(vec2 p, vec2 b, float r) {
	vec2 d = abs(p) - b + r;
	return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - r;
}

void main() {
	vec2 px = vQ * uDim;
	float d = rettangolo(px, uDim * 0.5, uRaggio);
	float dentro = 1.0 - smoothstep(-0.8, 0.8, d);
	// ombra morbida spostata in basso, solo fuori dal riquadro
	float ds = rettangolo(px - vec2(0.0, -22.0), uDim * 0.5 - 8.0, uRaggio);
	float ombra = uOmbra * 0.3 * (1.0 - smoothstep(-40.0, 56.0, ds));

	vec2 uv = clamp(vQ + 0.5, 0.0, 1.0);
	// separazione dei colori che cresce con la curva, verso i bordi
	vec2 dir = (uv - 0.5);
	vec2 te = mix(uReg.xy, uReg.zw, uv);
	vec2 oe = dir * uCurva * 0.012 * (uReg.zw - uReg.xy);
	vec3 ed = vec3(texture2D(uEditor, te + oe).r, texture2D(uEditor, te).g, texture2D(uEditor, te - oe).b);
	vec2 tf = (uv - 0.5) * uFotoScala + vec2(0.5, uFotoY);
	vec2 of = dir * uCurva * 0.012 * uFotoScala;
	vec3 fo = vec3(texture2D(uFoto, tf + of).r, texture2D(uFoto, tf).g, texture2D(uFoto, tf - of).b);
	vec3 col = mix(ed, fo, uFotoMix);

	// la lente: bordo che si scurisce e un riflesso appena accennato
	float r = length(vQ);
	col *= 1.0 - smoothstep(0.2, 0.78, r) * 0.42 * uCurva;
	col += uCurva * 0.07 * (1.0 - smoothstep(0.0, 0.55, length(vQ - vec2(-0.22, 0.26))));

	vec3 fuori = vec3(0.11, 0.105, 0.1);
	gl_FragColor = vec4(mix(fuori, col, dentro), max(dentro, ombra));
}`;

let renderer = null;
let scena = null;
let camera = null;
let materiale = null;
let trEditor = null;
let trFoto = null;
let visibile = true;

function avviaWebgl() {
	// prova su un canvas a parte: se WebGL2 manca si passa al ripiego senza messaggi d'errore di three.js
	if (!document.createElement('canvas').getContext('webgl2')) return false;
	try {
		renderer = new THREE.WebGLRenderer({ canvas: tela, antialias: true, alpha: true, premultipliedAlpha: true });
	} catch (err) {
		return false;
	}
	if (!renderer.getContext()) return false;
	renderer.setClearColor(0x000000, 0);
	scena = new THREE.Scene();
	camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -10, 10);
	trEditor = new THREE.CanvasTexture(piano);
	trEditor.minFilter = THREE.LinearMipmapLinearFilter;
	trEditor.generateMipmaps = true;
	trFoto = new THREE.Texture(img.scala);
	trFoto.minFilter = THREE.LinearMipmapLinearFilter;
	trFoto.needsUpdate = true;
	materiale = new THREE.ShaderMaterial({
		vertexShader: VERT,
		fragmentShader: FRAG,
		transparent: true,
		depthTest: false,
		depthWrite: false,
		uniforms: {
			uEditor: { value: trEditor },
			uFoto: { value: trFoto },
			uReg: { value: new THREE.Vector4(0, 0, 1, 1) },
			uDim: { value: new THREE.Vector2(1, 1) },
			uCentro: { value: new THREE.Vector2(0, 0) },
			uMargine: { value: 70 },
			uCurva: { value: 0 },
			uRaggio: { value: 22 },
			uOmbra: { value: 1 },
			uFotoMix: { value: 0 },
			uFotoScala: { value: new THREE.Vector2(1, 1) },
			uFotoY: { value: 0.55 },
		},
	});
	const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 72, 72), materiale);
	mesh.frustumCulled = false;
	scena.add(mesh);
	return true;
}

function ridimensiona() {
	misura();
	if (!renderer) return;
	renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2) * qualita);
	renderer.setSize(stato.w, stato.h, false);
	camera.left = -stato.w / 2;
	camera.right = stato.w / 2;
	camera.top = stato.h / 2;
	camera.bottom = -stato.h / 2;
	camera.updateProjectionMatrix();
	trEditor.needsUpdate = true;
	disegna();
}

/* ---------- la storia in funzione del progresso del pin ---------- */
const lim = (v) => Math.min(1, Math.max(0, v));
const tratto = (p, a, b) => lim((p - a) / (b - a));
const liscio = (t) => t * t * (3 - 2 * t);
const morbido = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const mescola = (a, b, t) => a + (b - a) * t;

function posa(p) {
	const { inizio: s, w, h } = stato;
	const m = morbido(tratto(p, 0.08, 0.36));
	const c = morbido(tratto(p, 0.16, 0.6));
	const cx = mescola(s.x + s.w / 2, w / 2, m);
	const cy = mescola(s.y + s.h / 2, h / 2, m);
	const dw = mescola(s.w, w, c);
	const dh = mescola(s.h, h, c);
	const curva = 0.95 * (liscio(tratto(p, 0.1, 0.52)) - liscio(tratto(p, 0.6, 0.84)));
	return {
		cx, cy, dw, dh, curva,
		zoom: morbido(tratto(p, 0.26, 0.58)),
		foto: liscio(tratto(p, 0.5, 0.61)),
		raggio: stato.raggio * (1 - liscio(tratto(p, 0.42, 0.8))),
		ombra: 1 - liscio(tratto(p, 0.18, 0.5)),
	};
}

// la porzione dell'editor da mostrare: dal tutto alla tela, ritagliata ("cover") al formato attuale del riquadro
function regione(zoom, asp) {
	const W = piano.width;
	const H = piano.height;
	const t = telaEditor;
	const fx = mescola(0, t.x, zoom);
	const fy = mescola(0, t.y, zoom);
	const fw = mescola(W, t.w, zoom);
	const fh = mescola(H, t.h, zoom);
	let rw = fw;
	let rh = fh;
	if (rw / rh > asp) rw = rh * asp; else rh = rw / asp;
	const x0 = fx + (fw - rw) / 2;
	const y0 = fy + (fh - rh) / 2;
	return [x0 / W, 1 - (y0 + rh) / H, (x0 + rw) / W, 1 - y0 / H];
}

function disegna() {
	if (!renderer) return;
	const q = posa(stato.p);
	const u = materiale.uniforms;
	u.uCentro.value.set(q.cx - stato.w / 2, stato.h / 2 - q.cy);
	u.uDim.value.set(q.dw, q.dh);
	u.uCurva.value = q.curva;
	u.uRaggio.value = q.raggio;
	u.uOmbra.value = q.ombra;
	u.uFotoMix.value = q.foto;
	const asp = q.dw / q.dh;
	u.uReg.value.set(...regione(q.zoom, asp));
	const ai = img.scala ? img.scala.naturalWidth / img.scala.naturalHeight : 0.75;
	if (asp > ai) u.uFotoScala.value.set(1, ai / asp); else u.uFotoScala.value.set(asp / ai, 1);
	// fuoco verticale della foto al 40% dall'alto, senza uscire dall'immagine
	const sy = u.uFotoScala.value.y;
	u.uFotoY.value = Math.min(1 - sy / 2, Math.max(sy / 2, 0.6));
	renderer.render(scena, camera);
}

/* ---------- testo e arrivo (DOM) ---------- */
function testoDom(p) {
	const via = tratto(p, 0.06, 0.24);
	testo.style.opacity = String(1 - via);
	testo.style.transform = `translate3d(${(-24 * via).toFixed(2)}px,0,0)`;
	const a = tratto(p, 0.8, 0.96);
	arrivoVelo.style.opacity = String(liscio(tratto(p, 0.78, 0.9)));
	arrivoPezzi.forEach((el, i) => {
		const t = liscio(tratto(a, i * 0.25, 0.6 + i * 0.25));
		el.style.opacity = String(t);
		el.style.transform = `translate3d(0,${((1 - t) * 34).toFixed(2)}px,0)`;
	});
	didascalia.style.opacity = String(liscio(tratto(p, 0.86, 0.98)));
	if (!renderer) {
		// ripiego senza WebGL: il riquadro cresce un po' e la foto arriva in dissolvenza
		const f = liscio(tratto(p, 0.3, 0.6));
		arrivoFoto.style.opacity = String(f);
		schermo.style.transform = `scale(${1 + 0.15 * liscio(tratto(p, 0.08, 0.5))})`;
	}
}

/* ---------- qualità adattiva e ciclo unico ---------- */
let qualita = 1;
let misure = [];
let ultimo = performance.now();
let sporco = true;
function fotogramma() {
	const ora = performance.now();
	const dt = (ora - ultimo) / 1000;
	ultimo = ora;
	if (!renderer || !visibile || !sporco) return;
	sporco = false;
	disegna();
	misure.push(dt);
	if (misure.length >= 30) {
		const media = misure.reduce((a, b) => a + b, 0) / misure.length;
		misure = [];
		if (media > 0.05 && qualita > 0.6) {
			qualita -= 0.2;
			renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2) * qualita);
			renderer.setSize(stato.w, stato.h, false);
			disegna();
		}
	}
}

/* ---------- avvio ---------- */
const attese = MINIATURE.map((n) => carica(n, `${n}-s`));
attese.push(carica('poster', 'poster-forma'), carica('scala', 'scala'));

// le righe della frase salgono una per una mentre la sezione entra
gsap.set(righe, { yPercent: riduci ? 0 : 108 });
gsap.set(nota, { opacity: riduci ? 1 : 0 });
if (!riduci) {
	gsap.timeline({
		scrollTrigger: { trigger: sezione, start: 'top 78%', end: 'top 8%', scrub: 0.6 },
	})
		.to(righe, { yPercent: 0, ease: 'power3.out', stagger: 0.16, duration: 0.5 })
		.to(nota, { opacity: 1, duration: 0.4 }, '-=0.2');
}

Promise.all(attese).then(() => {
	if (!avviaWebgl()) radice.classList.add('senza-webgl');
	ridimensiona();
	ScrollTrigger.create({
		trigger: sezione,
		start: 'top top',
		end: () => `+=${Math.round(innerHeight * 2.6)}`,
		pin: true,
		invalidateOnRefresh: true,
		onUpdate: (self) => { stato.p = self.progress; sporco = true; testoDom(stato.p); },
		onRefresh: () => { ridimensiona(); sporco = true; },
	});
	testoDom(0);
	ScrollTrigger.refresh();
	gsap.ticker.add(fotogramma);
	new IntersectionObserver(([v]) => { visibile = v.isIntersecting; sporco = true; }).observe(sezione);
	addEventListener('resize', () => { sporco = true; });
	document.fonts?.ready.then(() => { if (renderer) { misura(); trEditor.needsUpdate = true; sporco = true; } });
});
