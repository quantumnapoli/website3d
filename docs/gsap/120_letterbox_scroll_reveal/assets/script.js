// 120 · Letterbox Scroll Reveal
// La foto a tutto schermo è ritagliata da un clip-path inset simmetrico: all'inizio resta una fessura di 2 px.
// Scorrendo il ritaglio si apre dal centro come le bande nere che si ritirano; le due righe del titolo sono
// agganciate ai bordi del ritaglio (una sopra, una sotto) e vengono spinte fuori dallo schermo.
// Un piccolo contatore mostra il rapporto d'aspetto dell'inquadratura mentre cambia.
gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });

const riduci = matchMedia('(prefers-reduced-motion: reduce)').matches;
const tocco = matchMedia('(hover: none), (pointer: coarse)').matches;

const lenis = new Lenis({ lerp: 0.1 });
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add((t) => lenis.raf(t * 1000));
gsap.ticker.lagSmoothing(0);

// tutto il resto in un blocco: lenis.min.js lascia nomi brevi nello scope globale
{
	const scena = document.querySelector('.scena');
	const fessura = document.querySelector('.fessura');
	const foto = document.querySelector('.fessura img');
	const su = document.querySelector('.bordo--su');
	const giu = document.querySelector('.bordo--giu');
	const rapporto = document.querySelector('.rapporto');
	const velo = document.querySelector('.scena__velo');
	const fine = gsap.utils.toArray('.scena__fine > *');

	const clamp01 = (v) => Math.min(1, Math.max(0, v));
	const tratto = (p, a, b) => clamp01((p - a) / (b - a));
	const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2); // cubic.inOut
	const MIN = 2; // altezza della fessura iniziale, px

	function disegna(p) {
		const W = scena.clientWidth;
		const H = scena.clientHeight;
		const a = ease(tratto(p, 0.05, 0.86));
		const alto = MIN + (H - MIN) * a; // altezza visibile della foto
		const meta = alto / 2;
		const taglio = (H - alto) / 2;
		fessura.style.clipPath = `inset(${taglio}px 0 ${taglio}px 0)`;
		// i bordi seguono il ritaglio; nell'ultimo tratto vengono spinti ancora un po', fuori campo
		const spinta = tratto(p, 0.7, 0.9) * H * 0.12;
		su.style.transform = `translate3d(0, ${-meta - spinta}px, 0)`;
		giu.style.transform = `translate3d(0, ${meta + spinta}px, 0)`;
		// la foto parte vicina e si allontana mentre si apre
		foto.style.transform = `scale(${1.28 - 0.28 * a})`;
		rapporto.textContent = (W / alto >= 100 ? Math.round(W / alto) : (W / alto).toFixed(W / alto >= 10 ? 1 : 2)) + ':1';

		const msg = tratto(p, 0.88, 0.98);
		velo.style.opacity = msg;
		fine.forEach((el, i) => {
			const t = clamp01(msg * 1.4 - i * 0.4);
			el.style.opacity = t;
			el.style.transform = `translateY(${(1 - t) * 24}px)`;
		});
	}

	const stato = { p: 0 };
	disegna(0);
	gsap.to(stato, {
		p: 1,
		ease: 'none',
		onUpdate: () => disegna(stato.p),
		scrollTrigger: {
			trigger: scena,
			start: 'top top',
			end: () => '+=' + Math.round(innerHeight * (riduci ? 1 : 2.6)),
			pin: true,
			scrub: riduci ? false : tocco ? 0.6 : true,
			invalidateOnRefresh: true,
			onRefresh: () => disegna(stato.p),
		},
	});
}
