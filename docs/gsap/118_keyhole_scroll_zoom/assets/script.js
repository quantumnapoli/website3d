// 118 · Keyhole Scroll Zoom
// La porta è un unico SVG: la "camera" è il suo viewBox. Scorrendo il viewBox si restringe attorno al buco
// della serratura (scala logaritmica, così la velocità percepita resta costante) e intanto il buco scivola al
// centro dello schermo. Il buco è una maschera che buca muro, porta e pavimento: dietro c'è la foto, ferma,
// che si avvicina appena. Quando il buco copre lo schermo la porta svanisce e arriva il messaggio di chiusura.
gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });

const riduci = matchMedia('(prefers-reduced-motion: reduce)').matches;
const tocco = matchMedia('(hover: none), (pointer: coarse)').matches;

// smooth scroll: una sola istanza di Lenis sincronizzata col ticker di GSAP (su touch resta lo scroll nativo)
const lenis = new Lenis({ lerp: 0.1 });
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add((t) => lenis.raf(t * 1000));
gsap.ticker.lagSmoothing(0);

const svg = document.querySelector('.porta');
const mondo = document.querySelector('.porta__mondo');
const foto = document.querySelector('.scena__dietro img');
const fine = gsap.utils.toArray('.scena__fine > *');
const velo = document.querySelector('.scena__velo');

// inquadratura iniziale (porta intera) e punto d'arrivo (centro del buco della serratura)
const V0 = { x: 280, y: 40, w: 440, h: 960 };
const BUCO = { x: 612, y: 569 };
const H_FINE = 3.2; // altezza del viewBox a fine corsa: il buco riempie lo schermo

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const tratto = (p, a, b) => clamp01((p - a) / (b - a));
const sinInOut = (t) => -(Math.cos(Math.PI * t) - 1) / 2;
const cubIn = (t) => t * t * t;

function disegna(p) {
	// 0.00–0.90: volo verso il buco (logaritmico), con lieve accelerazione finale
	const z = sinInOut(tratto(p, 0.02, 0.9)) * 0.7 + cubIn(tratto(p, 0.02, 0.9)) * 0.3;
	const k = Math.pow(H_FINE / V0.h, z); // rapporto di ingrandimento (1 → minuscolo)
	const h = V0.h * k;
	const w = V0.w * k;
	// il buco passa dalla sua posizione al centro dell'inquadratura
	const centra = sinInOut(tratto(p, 0.08, 0.7));
	const c0x = V0.x + V0.w / 2;
	const c0y = V0.y + V0.h / 2;
	const cx = BUCO.x + (c0x - BUCO.x) * k * (1 - centra);
	const cy = BUCO.y + (c0y - BUCO.y) * k * (1 - centra);
	svg.setAttribute('viewBox', `${cx - w / 2} ${cy - h / 2} ${w} ${h}`);

	// attraversato il buco, il legno svanisce
	mondo.style.opacity = 1 - tratto(p, 0.76, 0.9);

	// la foto dietro si avvicina appena (profondità) e si schiarisce
	const avvicina = tratto(p, 0.3, 1);
	foto.style.transform = `scale(${1.42 - 0.42 * sinInOut(avvicina)})`;
	foto.style.filter = `brightness(${0.75 + 0.25 * avvicina})`;

	// messaggio finale
	const msg = tratto(p, 0.88, 0.98);
	velo.style.opacity = msg;
	fine.forEach((el, i) => {
		const t = clamp01(msg * 1.4 - i * 0.4);
		el.style.opacity = t;
		el.style.transform = `translateY(${(1 - t) * 28}px)`;
	});
}

const stato = { p: 0 };
disegna(0);

if (riduci) {
	// senza animazioni: si mostra direttamente il punto d'arrivo dentro la scena
	ScrollTrigger.create({
		trigger: '.scena', start: 'top 60%',
		onEnter: () => disegna(1), onLeaveBack: () => disegna(0),
	});
} else {
	gsap.to(stato, {
		p: 1,
		ease: 'none',
		onUpdate: () => disegna(stato.p),
		scrollTrigger: {
			trigger: '.scena',
			start: 'top top',
			end: () => '+=' + Math.round(innerHeight * 3.2),
			pin: true,
			scrub: tocco ? 0.6 : true,
			invalidateOnRefresh: true,
		},
	});
}
