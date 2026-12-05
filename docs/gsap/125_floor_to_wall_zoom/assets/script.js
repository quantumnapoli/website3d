// 125 · Floor to Wall Zoom
// Stanza in CSS 3D dentro una sezione fissata (pin + scrub). La prospettiva è sul contenitore (1000px, occhio al 32%
// dell'altezza); parete, pavimento, ombra e stampa condividono lo stesso spazio 3D (preserve-3d).
// La stampa è grande quanto la finestra: parte ruotata di 90° e appoggiata sul pavimento, si raddrizza e si solleva
// davanti al titolo, poi avanza fino a z = 0, dove a scala 1 coincide con lo schermo.

gsap.registerPlugin(ScrollTrigger);

const riduci = matchMedia('(prefers-reduced-motion: reduce)').matches;

if (!riduci) {
	const lenis = new Lenis({ lerp: 0.1 });
	lenis.on('scroll', ScrollTrigger.update);
	gsap.ticker.add((t) => lenis.raf(t * 1000));
	gsap.ticker.lagSmoothing(0);
}

const pin = document.querySelector('.sala__pin');
const parete = document.querySelector('.parete');
const testo = document.querySelector('.parete__testo');
const pavimento = document.querySelector('.pavimento');
const ombra = document.querySelector('.ombra');
const stampa = document.querySelector('.stampa');
const foto = stampa.querySelector('img');
const luce = document.querySelector('.sala__luce');
const fine = document.querySelector('.sala__fine');
const velo = document.querySelector('.sala__shade');

const P = 1000;        // perspective del contenitore (px)
const D = 1000;        // profondità della parete
const OCCHIO = 0.32;   // perspective-origin verticale

const lerp = (a, b, t) => a + (b - a) * t;
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const e2 = gsap.parseEase('power2.inOut');
const e2o = gsap.parseEase('power2.out');
const e3 = gsap.parseEase('power3.inOut');

let W = 0, H = 0, verticale = false;
let geo = {};
const stato = { p: 0 };

// da una y sullo schermo alla y nel mondo, per un piano a profondità z (z negativo = lontano)
const yMondo = (ySchermo, z) => H * OCCHIO + (ySchermo - H * OCCHIO) * (P - z) / P;

function impagina() {
	W = pin.clientWidth;
	H = pin.clientHeight;
	verticale = W < H;
	const k = P / (P + D); // scala apparente della parete

	// parete: copre lo schermo con margine, la base poggia sul pavimento (y = H)
	const pw = W * 2.6, pTop = -H * 0.8;
	Object.assign(parete.style, { width: pw + 'px', height: (H - pTop) + 'px' });
	parete.style.transform = `translate3d(${W / 2 - pw / 2}px, ${pTop}px, ${-D}px)`;
	parete.style.setProperty('--k', (1 / k).toFixed(3));
	parete.style.setProperty('--titolo', verticale ? '25vw' : '11vw');
	testo.style.top = (yMondo(H * (verticale ? 0.37 : 0.34), -D) - pTop) + 'px';

	// pavimento: dal piede della parete verso chi guarda
	const fw = W * 2.6, fd = D + 220;
	Object.assign(pavimento.style, { width: fw + 'px', height: fd + 'px' });
	pavimento.style.transform = `translate3d(${W / 2 - fw / 2}px, ${H}px, ${-D}px) rotateX(90deg)`;

	// ombra e stampa hanno le dimensioni della finestra
	Object.assign(ombra.style, { width: W + 'px', height: H + 'px' });

	geo = {
		s0: verticale ? 0.6 : 0.44,
		z0: -560,
		y0: H / 2 - 3,                           // centro della stampa appena sopra il pavimento
		zMid: -430,
		yMid: yMondo(H * (verticale ? 0.42 : 0.4), -430) - H / 2,
	};
	disegna();
}

function disegna() {
	const p = stato.p;
	const { s0, z0, y0, zMid, yMid } = geo;
	// fase B: si raddrizza e si solleva davanti al titolo
	const b = clamp01((p - 0.06) / 0.4);
	const bR = e2o(b), bM = e2(b);
	// fase C: avanza fino al piano dello schermo
	const c = e3(clamp01((p - 0.46) / 0.36));

	let rx = lerp(90, 5, bR), ty = lerp(y0, yMid, bM), tz = lerp(z0, zMid, bM), s = lerp(s0, s0 * 1.04, bM);
	rx = lerp(rx, 0, c);
	ty = lerp(ty, 0, c);
	tz = lerp(tz, 0, c);
	s = lerp(s, 1, c);
	stampa.style.transform = `translate3d(0px, ${ty}px, ${tz}px) rotateX(${rx}deg) scale(${s})`;

	// il bordo bianco della stampa si chiude solo all'ultimo
	const bordo = clamp01((p - 0.62) / 0.2);
	foto.style.transform = `scale(${lerp(0.94, 1, e2(bordo))})`;

	// ombra sul pavimento: si allarga e svanisce mentre la stampa si stacca da terra
	ombra.style.opacity = (1 - clamp01(b * 1.6)).toFixed(3);
	ombra.style.transform = `translate3d(0px, ${H / 2 - 1}px, ${lerp(z0, zMid, bM)}px) rotateX(90deg) scale(${s0 * (1.3 + b * 0.5)})`;

	luce.style.opacity = 1 - c;
	const m = clamp01((p - 0.84) / 0.11);
	fine.style.opacity = m;
	velo.style.opacity = m;
	fine.style.transform = `translate3d(0, ${(1 - m) * 40}px, 0)`;
}

gsap.to(stato, {
	p: 1,
	ease: 'none',
	onUpdate: disegna,
	scrollTrigger: {
		trigger: '.sala',
		pin: pin,
		start: 'top top',
		end: () => '+=' + Math.round(window.innerHeight * 3.2),
		scrub: 0.8,
		invalidateOnRefresh: true,
	},
});

ScrollTrigger.addEventListener('refresh', impagina);
impagina();
