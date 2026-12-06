// 140 · Material Split Title
// Corteccia in rilievo vero (mesh three.js spostata da un campo di altezze) che allo scroll si fende lungo
// una crepa irregolare: le due metà hanno il bordo esatto della crepa e lo spessore della frattura.
// Sotto il canvas trasparente ci sono il muro, la parola luminosa e le ombre delle foglie (canvas 2D);
// a metà corsa "si accende la luce" e infine tre schede salgono a coprire la parola.
import * as THREE from 'three';

gsap.registerPlugin(ScrollTrigger);

const riduci = matchMedia('(prefers-reduced-motion: reduce)').matches;
if (!riduci) {
	const lenis = new Lenis({ lerp: 0.1 });
	lenis.on('scroll', ScrollTrigger.update);
	gsap.ticker.add((t) => lenis.raf(t * 1000));
	gsap.ticker.lagSmoothing(0);
}

const pin = document.querySelector('.spacca__pin');
const canvas = document.querySelector('.spacca__canvas');
const goboCanvas = document.querySelector('.spacca__gobo');
const titolo = document.querySelector('.spacca__titolo');
const lampo = document.querySelector('.spacca__lampo');
const bagliore = document.querySelector('.spacca__bagliore');
const schede = [...document.querySelectorAll('.scheda')];
const cifra = document.querySelector('.scheda__disegno--cifra span');
const svgAnelli = document.querySelector('.anelli');
const pillole = [...document.querySelectorAll('.pillola')];

const clamp01 = (x) => Math.min(1, Math.max(0, x));
const tratto = (a, b, x) => clamp01((x - a) / (b - a));
const sstep = (a, b, x) => { const t = tratto(a, b, x); return t * t * (3 - 2 * t); };

// ---------- rumore (value noise con hash intero) ----------
function hash2(ix, iy) {
	let h = Math.imul(ix, 374761393) + Math.imul(iy, 668265263);
	h = Math.imul(h ^ (h >>> 13), 1274126177);
	h ^= h >>> 16;
	return (h >>> 0) / 4294967295;
}
function rumore(x, y) {
	const ix = Math.floor(x), iy = Math.floor(y);
	const fx = x - ix, fy = y - iy;
	const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
	const a = hash2(ix, iy), b = hash2(ix + 1, iy), c = hash2(ix, iy + 1), d = hash2(ix + 1, iy + 1);
	return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}
function fbm(x, y, ott) {
	let s = 0, a = 0.5, n = 0;
	for (let i = 0; i < ott; i++) {
		s += a * rumore(x, y);
		n += a;
		const nx = x * 1.7 + y * 1.1 + 13.1;
		y = y * 1.7 - x * 1.1 + 7.7;
		x = nx;
		a *= 0.5;
	}
	return s / n;
}

// ---------- la corteccia: altezza e colore in un punto (unità del mondo) ----------
// placche allungate in verticale (celle di Voronoi stirate) separate da solchi profondi a V
function voronoi(x, y) {
	const ix = Math.floor(x), iy = Math.floor(y);
	let f1 = 9, f2 = 9, id = 0;
	for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
		const cx = ix + dx, cy = iy + dy;
		const px = cx + 0.1 + 0.8 * hash2(cx, cy), py = cy + 0.1 + 0.8 * hash2(cx + 57, cy + 13);
		const d = Math.hypot(px - x, py - y);
		if (d < f1) { f2 = f1; f1 = d; id = hash2(cx + 101, cy - 7); } else if (d < f2) f2 = d;
	}
	return { bordo: f2 - f1, id };
}
let FREQ = 1;   // scala dei dettagli, adattata alla larghezza visibile
function corteccia(x, y) {
	x *= FREQ; y *= FREQ;
	const wx = fbm(x * 0.4, y * 0.25, 3) - 0.5;
	const v = voronoi(x * 1.45 + wx * 1.1, y * 0.36 + wx * 0.3);
	const solco = sstep(0.0, 0.34, v.bordo);                  // 0 nel fondo del solco, 1 sulla placca
	const cupola = sstep(0.2, 0.75, v.bordo);
	const fibre = fbm(x * 5.0, y * 0.9, 3);                    // venature verticali sulla placca
	const scaglie = fbm(x * 16, y * 8, 2);
	const quota = 0.78 + 0.32 * v.id;                         // ogni placca ha la sua altezza
	const cresta = solco * quota;
	const lichene = sstep(0.6, 0.72, fbm(x * 0.7 + 40, y * 0.7 - 12, 3)) * cupola;
	const h = cresta * 0.7 + cupola * 0.1 + (fibre - 0.5) * 0.16 * solco + scaglie * 0.06;
	return { h, cresta: solco, ruvido: fibre * 0.7 + scaglie * 0.3, lichene, id: v.id };
}
// linea della crepa: lenta, poi frastagliata
function crepaY(x) {
	return 0.2 * (rumore(x * 0.45, 1.5) - 0.5) + 0.08 * (rumore(x * 2.1, 4.2) - 0.5) +
		0.03 * (rumore(x * 8.0, 9.1) - 0.5) + 0.012 * (rumore(x * 31.0, 2.7) - 0.5);
}

// ---------- WebGL ----------
let renderer;
try {
	renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
} catch (err) {
	console.info('WebGL non disponibile');
}

const AMP = 0.34;      // profondità del rilievo
const SPESSORE = 0.55; // spessore della frattura
const scena = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
camera.position.set(0, 0, 12);
const alto = new THREE.Group();
const basso = new THREE.Group();
scena.add(alto, basso);

let visW = 10, visH = 6.4;
let campo = null;          // griglia di altezze { w, h, x0, y0, sx, sy, dati }
let sporco = true;
let matSup, matFrattura, luceFessura;

if (renderer) {
	renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
	renderer.outputColorSpace = THREE.SRGBColorSpace;
	renderer.toneMapping = THREE.ACESFilmicToneMapping;
	renderer.toneMappingExposure = 1.0;
	renderer.setClearColor(0x000000, 0);

	// ambiente: una stanza calda fatta di un gradiente, filtrata in PMREM
	const pmrem = new THREE.PMREMGenerator(renderer);
	const amb = new THREE.Scene();
	const sfera = new THREE.SphereGeometry(10, 32, 16);
	const colori = [];
	const pos = sfera.attributes.position;
	for (let i = 0; i < pos.count; i++) {
		const t = pos.getY(i) / 10 * 0.5 + 0.5;
		const c = new THREE.Color('#2a1d14').lerp(new THREE.Color('#f3dcb8'), Math.pow(t, 1.4));
		colori.push(c.r, c.g, c.b);
	}
	sfera.setAttribute('color', new THREE.Float32BufferAttribute(colori, 3));
	amb.add(new THREE.Mesh(sfera, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
	scena.environment = pmrem.fromScene(amb, 0.04).texture;

	scena.add(new THREE.HemisphereLight('#f1e1c8', '#2b1e14', 0.55));
	const sole = new THREE.DirectionalLight('#ffe0b8', 3.1);
	sole.position.set(-5, 6.5, 5);
	scena.add(sole);
	const riempi = new THREE.DirectionalLight('#9fb3c8', 0.35);
	riempi.position.set(6, -2, 4);
	scena.add(riempi);
	// la luce della parola illumina le pareti della frattura
	luceFessura = new THREE.PointLight('#ffb35c', 0, 1.6, 1.4);
	luceFessura.position.set(0, 0, -0.42);
	scena.add(luceFessura);

	matSup = new THREE.MeshStandardMaterial({ roughness: 0.93, metalness: 0, envMapIntensity: 0.35, side: THREE.DoubleSide });
	matFrattura = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, envMapIntensity: 0.3, side: THREE.DoubleSide });
}

// campo di altezze, albedo e normali in un colpo solo, sulla zona visibile più un margine
function costruisciCampo() {
	const W = visW * 1.25, H = visH * 1.3;
	const tot = Math.min(1.15e6, (pin.clientWidth * 1.25) * (pin.clientHeight * 1.3) * Math.min(devicePixelRatio, 1.5) ** 2);
	const w = Math.round(Math.sqrt(tot * W / H));
	const h = Math.round(w * H / W);
	const x0 = -W / 2, y0 = -H / 2, sx = W / (w - 1), sy = H / (h - 1);
	const dati = new Float32Array(w * h);
	const cAlbedo = document.createElement('canvas');
	cAlbedo.width = w; cAlbedo.height = h;
	const ctxA = cAlbedo.getContext('2d');
	const imgA = ctxA.createImageData(w, h);
	const A = imgA.data;
	const solco = [0.07, 0.045, 0.03], placca = [0.34, 0.3, 0.25], cima = [0.6, 0.55, 0.48], lic = [0.56, 0.6, 0.47];
	for (let j = 0; j < h; j++) {
		const y = y0 + j * sy;
		for (let i = 0; i < w; i++) {
			const x = x0 + i * sx;
			const c = corteccia(x, y);
			dati[j * w + i] = c.h;
			// colore: solchi scuri e caldi, placche grigio-bruno, creste più chiare, qualche lichene
			const t1 = sstep(0.0, 0.75, c.cresta);
			const t2 = sstep(0.45, 0.85, c.h) * (0.6 + 0.4 * c.id);
			let r = solco[0] + (placca[0] - solco[0]) * t1, g = solco[1] + (placca[1] - solco[1]) * t1, b = solco[2] + (placca[2] - solco[2]) * t1;
			r += (cima[0] - r) * t2; g += (cima[1] - g) * t2; b += (cima[2] - b) * t2;
			r += (lic[0] - r) * c.lichene * 0.7; g += (lic[1] - g) * c.lichene * 0.7; b += (lic[2] - b) * c.lichene * 0.7;
			const v = 0.7 + 0.6 * c.ruvido;
			const k = ((h - 1 - j) * w + i) * 4;   // la texture ha l'origine in alto
			A[k] = Math.min(255, r * v * 255);
			A[k + 1] = Math.min(255, g * v * 255);
			A[k + 2] = Math.min(255, b * v * 255);
			A[k + 3] = 255;
		}
	}
	ctxA.putImageData(imgA, 0, 0);
	// normali dal campo (gradiente centrale)
	const cNorm = document.createElement('canvas');
	cNorm.width = w; cNorm.height = h;
	const ctxN = cNorm.getContext('2d');
	const imgN = ctxN.createImageData(w, h);
	const N = imgN.data;
	const forza = AMP * 1.6 / Math.max(1, FREQ);
	for (let j = 0; j < h; j++) {
		for (let i = 0; i < w; i++) {
			const l = dati[j * w + Math.max(0, i - 1)], r = dati[j * w + Math.min(w - 1, i + 1)];
			const d = dati[Math.max(0, j - 1) * w + i], u = dati[Math.min(h - 1, j + 1) * w + i];
			let nx = -(r - l) / (2 * sx) * forza, ny = -(u - d) / (2 * sy) * forza, nz = 1;
			const len = Math.hypot(nx, ny, nz);
			nx /= len; ny /= len; nz /= len;
			const k = ((h - 1 - j) * w + i) * 4;
			N[k] = (nx * 0.5 + 0.5) * 255;
			N[k + 1] = (ny * 0.5 + 0.5) * 255;
			N[k + 2] = (nz * 0.5 + 0.5) * 255;
			N[k + 3] = 255;
		}
	}
	ctxN.putImageData(imgN, 0, 0);
	const tA = new THREE.CanvasTexture(cAlbedo);
	tA.colorSpace = THREE.SRGBColorSpace;
	tA.anisotropy = renderer.capabilities.getMaxAnisotropy();
	const tN = new THREE.CanvasTexture(cNorm);
	if (matSup.map) matSup.map.dispose();
	if (matSup.normalMap) matSup.normalMap.dispose();
	matSup.map = tA;
	matSup.normalMap = tN;
	matSup.normalScale.set(1, 1);
	matSup.needsUpdate = true;
	campo = { w, h, x0, y0, sx, sy, W, H, dati };
}
function altezza(x, y) {
	const { w, h, x0, y0, sx, sy, dati } = campo;
	const fx = Math.min(w - 1.001, Math.max(0, (x - x0) / sx));
	const fy = Math.min(h - 1.001, Math.max(0, (y - y0) / sy));
	const i = Math.floor(fx), j = Math.floor(fy), u = fx - i, v = fy - j;
	const a = dati[j * w + i], b = dati[j * w + i + 1], c = dati[(j + 1) * w + i], d = dati[(j + 1) * w + i + 1];
	return (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v);
}

// una metà: superficie che parte esattamente dalla crepa, più la parete della frattura
function costruisciMeta(gruppo, segno) {
	gruppo.children.slice().forEach((m) => { m.geometry.dispose(); gruppo.remove(m); });
	const W = campo.W * 0.96, Y = visH * 0.62;
	const nx = Math.round(Math.min(320, Math.max(120, visW * 22)));
	const ny = 70;
	const posizioni = [], uv = [], indici = [];
	for (let j = 0; j <= ny; j++) {
		const v = Math.pow(j / ny, 1.5);   // più fitto vicino alla crepa
		for (let i = 0; i <= nx; i++) {
			const x = -W / 2 + (i / nx) * W;
			const c = crepaY(x);
			const y = c + (segno * Y - c) * v;
			posizioni.push(x, y, altezza(x, y) * AMP);
			uv.push((x - campo.x0) / (campo.sx * (campo.w - 1)), (y - campo.y0) / (campo.sy * (campo.h - 1)));
		}
	}
	for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
		const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1;
		if (segno > 0) indici.push(a, b, c, b, d, c); else indici.push(a, c, b, b, c, d);
	}
	const g = new THREE.BufferGeometry();
	g.setAttribute('position', new THREE.Float32BufferAttribute(posizioni, 3));
	g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
	g.setIndex(indici);
	g.computeVertexNormals();
	gruppo.add(new THREE.Mesh(g, matSup));

	// parete della frattura: dal bordo superficiale fino allo spessore, con fibre e un bordo ruvido
	const pf = [], cf = [], idf = [];
	const strati = 5;
	const interno = new THREE.Color('#a4552e'), libro = new THREE.Color('#d8a26a'), scuro = new THREE.Color('#3a2014');
	for (let s = 0; s <= strati; s++) {
		const t = s / strati;
		for (let i = 0; i <= nx; i++) {
			const x = -W / 2 + (i / nx) * W;
			const c = crepaY(x);
			const zTop = altezza(x, c) * AMP;
			const fibra = rumore(x * 9, s * 1.7);
			const rientro = segno * (0.03 * t + 0.025 * fibra * t);   // la frattura non è un taglio netto
			pf.push(x, c + rientro, zTop + (-SPESSORE - zTop) * t);
			// in superficie la corteccia scura, poi la parte viva rossiccia, in fondo il libro chiaro
			const col = t < 0.25 ? scuro.clone().lerp(interno, t / 0.25) : interno.clone().lerp(libro, (t - 0.25) / 0.75);
			col.multiplyScalar(0.85 + 0.2 * fibra);
			cf.push(col.r, col.g, col.b);
		}
	}
	for (let s = 0; s < strati; s++) for (let i = 0; i < nx; i++) {
		const a = s * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1;
		if (segno > 0) idf.push(a, c, b, b, c, d); else idf.push(a, b, c, b, d, c);
	}
	const gf = new THREE.BufferGeometry();
	gf.setAttribute('position', new THREE.Float32BufferAttribute(pf, 3));
	gf.setAttribute('color', new THREE.Float32BufferAttribute(cf, 3));
	gf.setIndex(idf);
	gf.computeVertexNormals();
	gruppo.add(new THREE.Mesh(gf, matFrattura));
}

let ultimaLarghezza = 0;
function dimensiona() {
	const w = pin.clientWidth, h = pin.clientHeight;
	camera.aspect = w / h;
	visH = 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
	visW = visH * camera.aspect;
	// la grana della corteccia segue la larghezza visibile, così su telefono non diventa enorme
	FREQ = 10 / Math.max(visW, 8);
	camera.updateProjectionMatrix();
	if (!renderer) return;
	renderer.setSize(w, h, false);
	// ricostruisce la corteccia solo se la larghezza cambia davvero (la barra del browser mobile non conta)
	if (Math.abs(w - ultimaLarghezza) > 40 || !campo) {
		ultimaLarghezza = w;
		costruisciCampo();
		costruisciMeta(alto, 1);
		costruisciMeta(basso, -1);
	}
	sporco = true;
}

// ---------- ombre di foglie (gobo) ----------
const gobo = goboCanvas.getContext('2d');
const rami = [];
function preparaRami() {
	// ogni ramo è disegnato piccolo: ingrandito nel muro diventa morbido come un'ombra lontana
	for (let r = 0; r < 3; r++) {
		const c = document.createElement('canvas');
		c.width = 220; c.height = 220;
		const ctx = c.getContext('2d');
		ctx.fillStyle = '#000';
		ctx.strokeStyle = '#000';
		ctx.translate(10, 20);
		const seme = r * 17 + 3;
		let k = 0;
		const rnd = () => hash2(seme, k++);
		function ramo(x, y, ang, lung, spess, liv) {
			const x2 = x + Math.cos(ang) * lung, y2 = y + Math.sin(ang) * lung;
			ctx.lineWidth = spess;
			ctx.beginPath(); ctx.moveTo(x, y);
			ctx.quadraticCurveTo((x + x2) / 2 + (rnd() - 0.5) * 14, (y + y2) / 2 + (rnd() - 0.5) * 14, x2, y2);
			ctx.stroke();
			// foglie lungo il ramo
			const n = 4 + Math.floor(rnd() * 4);
			for (let i = 1; i <= n; i++) {
				const t = i / (n + 1);
				const fx = x + (x2 - x) * t, fy = y + (y2 - y) * t;
				const lato = i % 2 ? 1 : -1;
				const a = ang + lato * (0.7 + rnd() * 0.5);
				const L = 12 + rnd() * 12;
				ctx.save();
				ctx.translate(fx, fy);
				ctx.rotate(a);
				ctx.beginPath();
				ctx.moveTo(0, 0);
				ctx.quadraticCurveTo(L * 0.5, -L * 0.32, L, 0);
				ctx.quadraticCurveTo(L * 0.5, L * 0.32, 0, 0);
				ctx.fill();
				ctx.restore();
			}
			if (liv > 0) {
				ramo(x2, y2, ang + 0.5 + rnd() * 0.3, lung * 0.68, spess * 0.7, liv - 1);
				ramo(x2, y2, ang - 0.4 - rnd() * 0.3, lung * 0.62, spess * 0.7, liv - 1);
			}
		}
		ramo(0, 0, 0.55 + r * 0.12, 70, 4, 2);
		rami.push(c);
	}
}
preparaRami();
const disposizione = [
	{ x: -0.04, y: -0.06, s: 1.15, a: 0.1, f: 0.7 },
	{ x: 0.62, y: -0.1, s: 0.95, a: 1.2, f: 0.9 },
	{ x: 0.25, y: 0.55, s: 1.05, a: -0.6, f: 0.55 },
];
let goboAttivo = false;
function dimensionaGobo() {
	goboCanvas.width = Math.round(pin.clientWidth / 2);
	goboCanvas.height = Math.round(pin.clientHeight / 2);
}
function disegnaGobo(t) {
	const w = goboCanvas.width, h = goboCanvas.height;
	const base = Math.max(w, h);
	gobo.clearRect(0, 0, w, h);
	gobo.imageSmoothingEnabled = true;
	gobo.imageSmoothingQuality = 'high';
	disposizione.forEach((d, i) => {
		// oscillazione del ramo: due seni lenti e un respiro di vento
		const vento = Math.sin(t * 0.37 + i) * 0.5 + 0.5;
		const ang = d.a + Math.sin(t * d.f + i * 2.1) * 0.035 + Math.sin(t * d.f * 2.3 + i) * 0.015 * (0.5 + vento);
		gobo.save();
		gobo.globalAlpha = 0.85 - i * 0.12;
		gobo.translate(d.x * w, d.y * h);
		gobo.rotate(ang);
		const s = (base / 220) * d.s;
		gobo.drawImage(rami[i], 0, 0, 220 * s, 220 * s);
		gobo.restore();
	});
}

// ---------- disegno degli anelli del tronco (scheda 2) ----------
const tracciati = [];
(function anelli() {
	let svg = '';
	const n = 11;
	for (let i = 1; i <= n; i++) {
		const R = 8 + i * 8.2;
		let d = '';
		for (let k = 0; k <= 96; k++) {
			const a = (k / 96) * Math.PI * 2;
			const r = R * (1 + 0.05 * (rumore(Math.cos(a) * 1.4 + 3, Math.sin(a) * 1.4 + i * 0.13) - 0.5) * 2) + 2.2 * Math.sin(a * 2 + 0.6);
			d += (k ? 'L' : 'M') + (Math.cos(a) * r).toFixed(2) + ' ' + (Math.sin(a) * r * 0.94).toFixed(2);
		}
		svg += `<path d="${d}Z" class="${i % 3 === 0 ? 'scuro' : ''}"/>`;
	}
	svg += '<circle r="3" class="midollo"/>';
	svg += '<path d="M2 -4 L 18 -40 L 26 -78" class="spacco"/>';
	svgAnelli.innerHTML = svg;
	svgAnelli.querySelectorAll('path').forEach((p) => {
		const L = p.getTotalLength();
		p.style.strokeDasharray = L;
		p.style.strokeDashoffset = L;
		tracciati.push({ p, L });
	});
})();

// ---------- timeline guidata dallo scroll ----------
const stato = { p: 0 };
let luceAccesa = false;
const mobile = () => pin.clientWidth < 700;

function aggiorna() {
	const p = stato.p;
	// 1. la crepa si apre: prima un filo di luce, poi le metà escono dallo schermo
	const filo = sstep(0.05, 0.15, p);
	const apre = gsap.parseEase('power2.inOut')(tratto(0.15, 0.4, p));
	const gap = filo * 0.05 + apre * visH * 0.72;
	alto.position.set(0, gap, apre * -0.6);
	basso.position.set(0, -gap * 1.05, apre * -0.6);
	alto.rotation.set(-0.2 * apre - 0.02 * filo, 0, 0.05 * apre);
	basso.rotation.set(0.17 * apre + 0.02 * filo, 0, -0.035 * apre);
	canvas.style.visibility = p < 0.41 ? 'visible' : 'hidden';
	if (luceFessura) luceFessura.intensity = (filo * 4 + apre * 20) * (1 - sstep(0.3, 0.4, p));
	// bagliore dietro la fessura: si vede solo attraverso la crepa
	bagliore.style.opacity = (filo * (1 - sstep(0.2, 0.36, p))).toFixed(3);
	sporco = true;

	// 2. la parola: cresce piano mentre la fessura si apre
	const s = 0.9 + 0.1 * sstep(0.08, 0.42, p);
	titolo.style.transform = `translate3d(0, ${(-sstep(0.55, 0.9, p) * 6).toFixed(2)}vh, 0) scale(${s.toFixed(4)})`;
	titolo.style.opacity = (1 - sstep(0.74, 0.9, p)).toFixed(3);

	// 3. si accende la luce, di colpo
	const accesa = p >= 0.44;
	if (accesa !== luceAccesa) {
		luceAccesa = accesa;
		pin.classList.toggle('is-luce', accesa);
		if (accesa && !riduci) gsap.fromTo(lampo, { opacity: 0.75 }, { opacity: 0, duration: 0.7, ease: 'power2.out' });
		goboAttivo = accesa;
		if (accesa) disegnaGobo(performance.now() / 1000);
	}

	// 4. le schede salgono e coprono la parola
	const m = mobile();
	schede.forEach((el, i) => {
		const a = m ? 0.53 + i * 0.12 : 0.56 + i * 0.1;
		const k = gsap.parseEase('power3.out')(tratto(a, a + 0.14, p));
		el.style.transform = `translate3d(0, ${((1 - k) * 105).toFixed(2)}vh, 0) rotate(${((1 - k) * (i - 1) * 4).toFixed(2)}deg)`;
		el.style.visibility = k > 0.001 ? 'visible' : 'hidden';
		// disegni dentro le schede, legati all'arrivo
		const d = tratto(a + 0.04, a + 0.18, p);
		if (i === 0) cifra.style.transform = `translate3d(0, ${((1 - d) * 40).toFixed(1)}%, 0)`;
		if (i === 0) cifra.style.opacity = (0.15 + d * 0.85).toFixed(3);
		if (i === 1) tracciati.forEach(({ p: path, L }, j) => {
			const dj = tratto(j / tracciati.length * 0.6, j / tracciati.length * 0.6 + 0.4, d);
			path.style.strokeDashoffset = (L * (1 - dj)).toFixed(1);
			path.style.opacity = dj > 0.002 ? 1 : 0;   // niente puntino del tratto arrotondato prima di partire
		});
		if (i === 2) pillole.forEach((pl, j) => {
			const dj = gsap.parseEase('back.out(2.2)')(tratto(j * 0.13, j * 0.13 + 0.35, d));
			pl.style.transform = `translate3d(${pl.dataset.x}px, ${((1 - dj) * -160).toFixed(1)}px, 0) rotate(${(pl.dataset.r * dj + (1 - dj) * pl.dataset.r * 3).toFixed(1)}deg)`;
			pl.style.opacity = Math.min(1, dj * 3).toFixed(3);
		});
	});
}
// posizione e inclinazione di ogni pillola nella pila
pillole.forEach((pl, j) => {
	pl.dataset.x = [-14, 18, -4, 12, -10][j];
	pl.dataset.r = [-3, 2.5, -1.5, 3, -2][j];
});

gsap.to(stato, {
	p: 1,
	ease: 'none',
	onUpdate: aggiorna,
	scrollTrigger: {
		trigger: '.spacca',
		pin: pin,
		start: 'top top',
		end: () => '+=' + Math.round(window.innerHeight * 6),
		scrub: 0.8,
		invalidateOnRefresh: true,
	},
});

// gobo visibile solo quando la sezione è sullo schermo
let inVista = false;
new IntersectionObserver(([e]) => { inVista = e.isIntersecting; }).observe(pin);

function resize() {
	dimensiona();
	dimensionaGobo();
	if (goboAttivo) disegnaGobo(performance.now() / 1000);
}
window.addEventListener('resize', resize);
resize();
aggiorna();

gsap.ticker.add((t) => {
	if (goboAttivo && inVista && !riduci) disegnaGobo(t);
	if (!renderer || !sporco || !campo) return;
	sporco = false;
	if (stato.p < 0.41) renderer.render(scena, camera);
});
