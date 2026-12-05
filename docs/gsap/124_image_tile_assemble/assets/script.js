// 124 · Image Tile Assemble
// Sezione fissata (pin + scrub). Una griglia di tessere (6×4, in verticale 4×6) ritagliate da un'unica foto con
// background-position. All'inizio fluttuano sparse su un anello attorno al titolo, ruotate e in profondità;
// lo scroll le riporta nella loro cella a ondate (dal centro verso i bordi), poi le giunture si chiudono
// e la foto intera prende il posto delle tessere, con un messaggio sopra.

gsap.registerPlugin(ScrollTrigger);

const riduci = matchMedia('(prefers-reduced-motion: reduce)').matches;

if (!riduci) {
	const lenis = new Lenis({ lerp: 0.1 });
	lenis.on('scroll', ScrollTrigger.update);
	gsap.ticker.add((t) => lenis.raf(t * 1000));
	gsap.ticker.lagSmoothing(0);
}

const pin = document.querySelector('.mosaic__pin');
const strato = document.querySelector('.mosaic__tiles');
const titolo = document.querySelector('.mosaic__title');
const piena = document.querySelector('.mosaic__full');
const ombra = document.querySelector('.mosaic__shade');
const fine = document.querySelector('.mosaic__end');

const SRC = 'assets/img/deserto.jpg';
const IW = 1136, IH = 660;          // dimensioni della foto

const lerp = (a, b, t) => a + (b - a) * t;
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const easeViaggio = gsap.parseEase('power3.inOut');
const easeMorbido = gsap.parseEase('power2.out');

// generatore pseudo-casuale con seme: la composizione di partenza è sempre la stessa
function semi(seed) {
	return () => {
		seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
		let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

let tessere = [];
let cols = 0, rows = 0, W = 0, H = 0;
const stato = { p: 0 };

// crea le tessere (solo quando cambia la forma della griglia)
function costruisci(c, r) {
	cols = c; rows = r;
	strato.innerHTML = '';
	tessere = [];
	const rnd = semi(c * 31 + r);
	for (let j = 0; j < rows; j++) {
		for (let i = 0; i < cols; i++) {
			const el = document.createElement('div');
			el.className = 'tile';
			const img = document.createElement('div');
			img.className = 'tile__img';
			img.style.backgroundImage = `url(${SRC})`;
			el.appendChild(img);
			strato.appendChild(el);
			// distanza normalizzata dal centro: decide l'onda (0 = centro, 3 = bordi)
			const u = (i + 0.5) / cols - 0.5, v = (j + 0.5) / rows - 0.5;
			const d = Math.hypot(u * 2, v * 2) / Math.SQRT2;
			tessere.push({
				el, img, i, j,
				onda: Math.min(3, Math.floor(d * 4)),
				ritardo: rnd() * 0.07,
				nat: Math.atan2(v, u),
				jit: (rnd() - 0.5) * 0.16,
				rag: 0.8 + rnd() * 0.2,
				z: -520 + rnd() * 640,
				rx: (rnd() - 0.5) * 70,
				ry: (rnd() - 0.5) * 80,
				rz: (rnd() - 0.5) * 50,
				sc: 0.42 + rnd() * 0.22,
				fase: rnd() * Math.PI * 2,
				vel: 0.6 + rnd() * 0.5,
			});
		}
	}
	// angoli sull'anello distribuiti in modo uniforme, nello stesso ordine dell'angolo naturale della cella:
	// l'anello resta pieno in ogni orientamento e ogni tessera viaggia verso una cella vicina
	[...tessere].sort((a, b) => a.nat - b.nat).forEach((t, k, arr) => {
		t.ang = -Math.PI + ((k + 0.5) / arr.length) * Math.PI * 2 + t.jit;
	});
}

// posizioni in pixel delle celle e ritaglio della foto in cover
function impagina() {
	W = pin.clientWidth;
	H = pin.clientHeight;
	const verticale = W < H;
	const c = verticale ? 4 : 6, r = verticale ? 6 : 4;
	if (c !== cols || r !== rows) costruisci(c, r);
	const s = Math.max(W / IW, H / IH);
	const bw = IW * s, bh = IH * s;
	const ox = (bw - W) / 2, oy = (bh - H) / 2;
	// anello attorno al titolo, più largo in orizzontale
	const ax = W * (verticale ? 0.54 : 0.46);
	const ay = H * (verticale ? 0.4 : 0.42);
	tessere.forEach((t) => {
		const L = Math.round((t.i * W) / cols), R = Math.round(((t.i + 1) * W) / cols);
		const T = Math.round((t.j * H) / rows), B = Math.round(((t.j + 1) * H) / rows);
		t.w = R - L; t.h = B - T;
		Object.assign(t.el.style, { left: L + 'px', top: T + 'px', width: t.w + 'px', height: t.h + 'px' });
		t.img.style.backgroundSize = `${bw}px ${bh}px`;
		t.img.style.backgroundPosition = `${-(L + ox)}px ${-(T + oy)}px`;
		// punto di partenza sull'anello, espresso come spostamento dalla cella
		const px = W / 2 + Math.cos(t.ang) * ax * t.rag;
		const py = H / 2 + Math.sin(t.ang) * ay * t.rag;
		t.sx = px - (L + t.w / 2);
		t.sy = py - (T + t.h / 2);
	});
	disegna(gsap.ticker.time);
}

function disegna(tempo) {
	const p = stato.p;
	// fasi: 0–0.08 sospese · 0.08–0.66 ondate · 0.66–0.76 giunture · 0.74–0.8 foto intera · 0.8–0.92 messaggio
	const P = clamp01((p - 0.08) / 0.58);
	const chiudi = easeMorbido(clamp01((p - 0.66) / 0.1));
	const fluttua = riduci ? 0 : 1;

	tessere.forEach((t) => {
		const inizio = t.onda * 0.18 + t.ritardo;
		const e = easeViaggio(clamp01((P - inizio) / 0.38));
		const libero = 1 - e;
		const bob = Math.sin(tempo * t.vel + t.fase) * 14 * libero * fluttua;
		const dondola = Math.sin(tempo * t.vel * 0.8 + t.fase) * 4 * libero * fluttua;
		const x = t.sx * libero;
		const y = t.sy * libero + bob;
		const z = t.z * libero;
		const sc = lerp(t.sc, 0.965, e) * lerp(1, 1 / 0.965, chiudi);
		t.el.style.transform =
			`translate3d(${x}px, ${y}px, ${z}px) rotateX(${t.rx * libero + dondola}deg) rotateY(${t.ry * libero}deg) rotateZ(${t.rz * libero}deg) scale(${sc})`;
		t.img.style.setProperty('--r', (8 * (1 - chiudi)).toFixed(2) + 'px');
		t.img.style.setProperty('--ombra', (0.7 * (1 - chiudi)).toFixed(3));
	});

	// il titolo resta dietro e arretra man mano che le tessere lo coprono
	const via = clamp01((P - 0.25) / 0.45);
	titolo.style.opacity = 1 - via * 0.85;
	titolo.style.transform = `scale(${1 - via * 0.08})`;

	piena.style.opacity = clamp01((p - 0.74) / 0.06);
	const m = clamp01((p - 0.8) / 0.12);
	ombra.style.opacity = m;
	fine.style.opacity = m;
	fine.style.transform = `translate3d(0, ${(1 - m) * 40}px, 0)`;
}

gsap.to(stato, {
	p: 1,
	ease: 'none',
	scrollTrigger: {
		trigger: '.mosaic',
		pin: pin,
		start: 'top top',
		end: () => '+=' + Math.round(window.innerHeight * 3.6),
		scrub: 0.8,
		invalidateOnRefresh: true,
	},
});

// un solo ciclo di disegno sul ticker di GSAP (serve anche per il fluttuare delle tessere)
gsap.ticker.add((t) => disegna(t));
ScrollTrigger.addEventListener('refresh', impagina);
impagina();
