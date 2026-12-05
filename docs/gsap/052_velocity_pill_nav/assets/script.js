// 052 · Velocity Pill Nav
// La pillola di navigazione legge la velocità di Lenis: si allunga, si schiaccia e si inclina,
// poi torna alla forma di riposo con un ritorno elastico.
gsap.registerPlugin(ScrollTrigger);

const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

const lenis = new Lenis({ lerp: 0.09 });
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add(t => lenis.raf(t * 1000));
gsap.ticker.lagSmoothing(0);

const bg = document.querySelector('.pill__bg');
const inner = document.querySelector('.pill__inner');
const speedo = document.querySelector('.speedo__val');

// quickTo con ease elastica: ogni nuovo valore riparte morbido e il ritorno "rimbalza"
const ease = 'elastic.out(1, 0.45)';
const toSX = gsap.quickTo(bg, 'scaleX', { duration: 0.9, ease });
const toSY = gsap.quickTo(bg, 'scaleY', { duration: 0.9, ease });
const toSkew = gsap.quickTo(bg, 'skewX', { duration: 0.9, ease });
const toY = gsap.quickTo(inner, 'y', { duration: 0.7, ease });
const toInnerSkew = gsap.quickTo(inner, 'skewX', { duration: 0.7, ease });

// i link interni scorrono con Lenis
document.querySelectorAll('.pill__link').forEach(a => a.addEventListener('click', e => {
	e.preventDefault();
	lenis.scrollTo(a.getAttribute('href'), { duration: 1.6 });
}));

let lastShown = -1;
lenis.on('scroll', ({ velocity }) => {
	const v = reduceMotion ? 0 : velocity;
	const a = Math.min(Math.abs(v) / 40, 1);   // 0 = fermo, 1 = scroll molto veloce
	const dir = Math.sign(v);
	toSX(1 + a * 0.55);
	toSY(1 - a * 0.28);
	toSkew(-dir * a * 18);
	toY(dir * a * 4);
	toInnerSkew(-dir * a * 8);

	const shown = Math.round(Math.abs(velocity));
	if (shown !== lastShown) { speedo.textContent = shown; lastShown = shown; }
});

// quando lo scroll si ferma, Lenis non emette più eventi: riporto la pillola a riposo
let restTimer;
lenis.on('scroll', () => {
	clearTimeout(restTimer);
	restTimer = setTimeout(() => {
		toSX(1); toSY(1); toSkew(0); toY(0); toInnerSkew(0);
		speedo.textContent = '0';
		lastShown = 0;
	}, 90);
});

// ingresso dei progetti
gsap.utils.toArray('.work').forEach(el => {
	gsap.from(el, {
		y: 60,
		opacity: 0,
		duration: 1.1,
		ease: 'power3.out',
		scrollTrigger: { trigger: el, start: 'top 85%' },
	});
});
