// 070 · Scroll Color Sections
// Sfondo, testo e accento della pagina passano con morbidezza ai colori del progetto al centro della viewport.

gsap.registerPlugin(ScrollTrigger);

const lenis = new Lenis({ lerp: 0.1 });
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add((t) => lenis.raf(t * 1000));
gsap.ticker.lagSmoothing(0);

const radice = document.documentElement;
// Un solo oggetto "colori" interpolato da GSAP, scritto nelle variabili CSS
const colori = { bg: '#f1efe9', fg: '#151514', accent: '#151514' };
const applica = () => {
	radice.style.setProperty('--bg', colori.bg);
	radice.style.setProperty('--fg', colori.fg);
	radice.style.setProperty('--accent', colori.accent);
};

let tween;
function vaiA(el) {
	if (tween) tween.kill();
	tween = gsap.to(colori, {
		bg: el.dataset.bg,
		fg: el.dataset.fg,
		accent: el.dataset.accent,
		duration: 0.9,
		ease: 'power2.out',
		onUpdate: applica,
	});
}

// Ogni blocco con data-bg diventa "attivo" quando attraversa il centro della viewport
document.querySelectorAll('[data-bg]').forEach((el) => {
	ScrollTrigger.create({
		trigger: el,
		start: 'top 50%',
		end: 'bottom 50%',
		onToggle: (self) => { if (self.isActive) vaiA(el); },
	});
});

// Piccolo ingresso delle immagini, solo transform/opacity
document.querySelectorAll('.work__item img').forEach((img) => {
	gsap.from(img, {
		yPercent: 12,
		opacity: 0,
		duration: 1.1,
		ease: 'power3.out',
		scrollTrigger: { trigger: img, start: 'top 85%' },
	});
});
