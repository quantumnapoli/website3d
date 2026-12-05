// 057 · Video Color Sync
// Il colore della pagina segue il colore medio del fotogramma.
// La sorgente qui è un "video" generato su canvas (le immagini di ../_media con pan lento e dissolvenze);
// con un <video> vero il campionamento è identico: drawImage(video) su una canvas 8×8.
const screen = document.querySelector('.screen');
const video = document.querySelector('.screen__video');
const hexEl = document.querySelector('.hex');
const root = document.documentElement;
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

const ctx = video.getContext('2d');
const sample = document.createElement('canvas');
sample.width = sample.height = 8;
const sctx = sample.getContext('2d', { willReadFrequently: true });

const SRC = [1, 2, 3, 4, 5, 6, 7].map(n => `../_media/${n}.jpg`);
const images = SRC.map(src => { const im = new Image(); im.src = src; return im; });

const SHOT = 4.5;   // durata di ogni scena (s)
const FADE = 1.1;   // dissolvenza tra le scene (s)
let clock = 0;
let skipTo = null;

function resize() {
	const r = video.getBoundingClientRect();
	const dpr = Math.min(devicePixelRatio, 2);
	video.width = Math.round(r.width * dpr);
	video.height = Math.round(r.height * dpr);
}
addEventListener('resize', resize);

// disegna un'immagine "a copertura" con pan e zoom lenti (effetto Ken Burns)
function drawShot(img, t, alpha, index) {
	if (!img.complete || !img.naturalWidth) return;
	const W = video.width, H = video.height;
	const zoom = 1.08 + t * 0.06;
	const s = Math.max(W / img.naturalWidth, H / img.naturalHeight) * zoom;
	const w = img.naturalWidth * s, h = img.naturalHeight * s;
	const dir = index % 2 ? 1 : -1;
	const x = (W - w) / 2 + dir * (t - 0.5) * (w - W) * 0.9;
	const y = (H - h) / 2;
	ctx.globalAlpha = alpha;
	ctx.drawImage(img, x, y, w, h);
}

// colore corrente (interpolato) e colore campionato
const cur = { r: 30, g: 28, b: 26 };
const toHex = c => '#' + [c.r, c.g, c.b].map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
function mixTo(c, k, f) { return { r: c.r + (k.r - c.r) * f, g: c.g + (k.g - c.g) * f, b: c.b + (k.b - c.b) * f }; }

// allontana ogni canale dalla luminanza del colore (k > 1 = più saturo)
function saturate(c, k) {
	const l = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
	const f = v => Math.min(255, Math.max(0, l + (v - l) * k));
	return { r: f(c.r), g: f(c.g), b: f(c.b) };
}

screen.addEventListener('click', () => { skipTo = (Math.floor(clock / SHOT) + 1) * SHOT - FADE; });

let last = performance.now();
let lastHex = '';
function loop(now) {
	const dt = Math.min((now - last) / 1000, 0.05);
	last = now;
	if (skipTo !== null) { clock = skipTo; skipTo = null; }
	clock += dt * (reduceMotion ? 0.5 : 1);

	// --- frame del "video"
	const i = Math.floor(clock / SHOT);
	const t = (clock % SHOT) / SHOT;
	ctx.globalAlpha = 1;
	ctx.fillStyle = '#000';
	ctx.fillRect(0, 0, video.width, video.height);
	drawShot(images[i % images.length], t, 1, i);
	const into = (clock % SHOT) - (SHOT - FADE);
	if (into > 0) drawShot(images[(i + 1) % images.length], 0, into / FADE, i + 1);
	ctx.globalAlpha = 1;

	// --- campionamento: riduco il frame a 8×8 e faccio la media
	sctx.drawImage(video, 0, 0, 8, 8);
	const d = sctx.getImageData(0, 0, 8, 8).data;
	let r = 0, g = 0, b = 0;
	for (let k = 0; k < d.length; k += 4) { r += d[k]; g += d[k + 1]; b += d[k + 2]; }
	const n = d.length / 4;
	const avg = { r: r / n, g: g / n, b: b / n };

	// il colore della stanza insegue quello del frame con un po' di ritardo
	Object.assign(cur, mixTo(cur, avg, 1 - Math.pow(0.08, dt)));

	// la media tende al grigio: ne alzo la saturazione prima di usarla
	const vivid = saturate(cur, 2.2);
	// sfondo: la tinta scurita; luce: la tinta portata verso il chiaro
	const bg = mixTo(vivid, { r: 8, g: 8, b: 10 }, 0.58);
	const light = mixTo(vivid, { r: 255, g: 250, b: 240 }, 0.18);
	const lum = (0.2126 * bg.r + 0.7152 * bg.g + 0.0722 * bg.b) / 255;
	root.style.setProperty('--bg', `rgb(${bg.r | 0} ${bg.g | 0} ${bg.b | 0})`);
	root.style.setProperty('--light', `rgb(${light.r | 0} ${light.g | 0} ${light.b | 0})`);
	root.style.setProperty('--ink', lum > 0.45 ? '#141210' : '#f6f2ea');

	const hex = toHex(vivid);
	if (hex !== lastHex) { hexEl.textContent = hex.toUpperCase(); lastHex = hex; }

	requestAnimationFrame(loop);
}

Promise.all(images.map(im => im.decode().catch(() => {}))).then(() => {
	resize();
	requestAnimationFrame(loop);
});
