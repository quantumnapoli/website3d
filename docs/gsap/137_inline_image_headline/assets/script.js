/* 137 · Inline Image Headline
   Una piccola foto a pillola sta dentro al titolo come una parola. Nella sezione fissata lo scroll la fa
   crescere fino a tutto schermo; le parole (testo vero, una <span> per parola) vengono spinte fuori:
   quelle sulla stessa riga lungo la riga, quelle delle righe sopra e sotto in verticale, esattamente
   quanto si sposta il bordo della foto, così restano sempre "appoggiate" a lei. Poi compare il messaggio. */
(() => {
	gsap.registerPlugin(ScrollTrigger);
	const riduci = matchMedia('(prefers-reduced-motion: reduce)').matches;

	const lenis = new Lenis({ lerp: 0.1 });
	lenis.on('scroll', ScrollTrigger.update);
	gsap.ticker.add((t) => lenis.raf(t * 1000));
	gsap.ticker.lagSmoothing(0);

	const stage = document.querySelector('.stage');
	const hl = document.querySelector('.hl');
	const pill = hl.querySelector('.pill');
	const media = document.querySelector('.media');
	const img = media.querySelector('img');
	const righe = gsap.utils.toArray('.msg__line span, .msg__cap span');

	// avvolge ogni parola in uno <span class="w"> lasciando gli spazi come testo (il titolo resta leggibile)
	[...hl.childNodes].forEach((n) => {
		if (n.nodeType !== 3) return;
		const frag = document.createDocumentFragment();
		n.textContent.split(/(\s+)/).forEach((pezzo) => {
			if (!pezzo) return;
			if (/^\s+$/.test(pezzo)) { frag.appendChild(document.createTextNode(pezzo)); return; }
			const s = document.createElement('span');
			s.className = 'w';
			s.textContent = pezzo;
			frag.appendChild(s);
		});
		n.replaceWith(frag);
	});
	const parole = [...hl.querySelectorAll('.w')];

	// geometria a riposo (offset* ignora le trasformazioni in corso, quindi vale anche a metà animazione)
	let G = null;
	function misura() {
		const W = stage.clientWidth, H = stage.clientHeight;
		const p = { x: pill.offsetLeft, y: pill.offsetTop, w: pill.offsetWidth, h: pill.offsetHeight };
		const cy = p.y + p.h / 2, cx = p.x + p.w / 2;
		const riga = parseFloat(getComputedStyle(hl).lineHeight) || p.h * 1.3;
		const spinte = parole.map((w) => {
			const wy = w.offsetTop + w.offsetHeight / 2;
			const wx = w.offsetLeft + w.offsetWidth / 2;
			if (Math.abs(wy - cy) < riga * 0.5) return { x: wx < cx ? -p.x : W - (p.x + p.w), y: 0 };
			return { x: 0, y: wy < cy ? -p.y : H - (p.y + p.h) };
		});
		G = { W, H, p, spinte };
	}
	misura();
	ScrollTrigger.addEventListener('refreshInit', misura);

	const tl = gsap.timeline({
		defaults: { ease: 'none' },
		scrollTrigger: {
			trigger: '.pin',
			start: 'top top',
			end: () => '+=' + Math.round(innerHeight * 2.4),
			pin: true,
			scrub: riduci ? true : 0.8,
			invalidateOnRefresh: true,
			anticipatePin: 1,
		},
	});

	// crescita: stessa curva per foto e parole, così il contatto non si perde mai
	const CRESCITA = 'power2.inOut';
	tl.fromTo(media,
		{ left: () => G.p.x, top: () => G.p.y, width: () => G.p.w, height: () => G.p.h, borderRadius: () => G.p.h / 2 },
		{ left: 0, top: 0, width: () => G.W, height: () => G.H, borderRadius: 0, duration: 1, ease: CRESCITA }, 0)
		.fromTo(img, { scale: 1.35 }, { scale: 1, duration: 1, ease: CRESCITA }, 0)
		.fromTo(parole,
			{ x: 0, y: 0 },
			{ x: (i) => G.spinte[i].x, y: (i) => G.spinte[i].y, duration: 1, ease: CRESCITA }, 0)
		// messaggio sopra la foto piena
		.fromTo(media, { '--velo': 0 }, { '--velo': 1, duration: 0.35 }, 0.95)
		.fromTo(righe, { yPercent: 110 }, { yPercent: 0, duration: 0.3, stagger: 0.08, ease: 'power3.out' }, 1.05)
		.to({}, { duration: 0.35 }); // pausa finale prima di liberare il pin

	// le misure dipendono dal font: ricalcola quando i font sono pronti
	if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => ScrollTrigger.refresh());
	img.addEventListener('load', () => ScrollTrigger.refresh());

	// entrata leggera dell'introduzione
	if (!riduci) gsap.from('.intro > *', { y: 24, opacity: 0, duration: 1, stagger: 0.1, ease: 'power3.out' });
})();
