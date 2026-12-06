/* 142 · Unclip Panel Strip
   Sezione fissata (pin + scrub). La striscia di cinque pannelli entra ritagliata (clip-path inset, una finestra
   stretta al centro) e si apre fino a tutta larghezza; poi scorre in orizzontale con lo scroll.
   Dentro ogni pannello due velocità: la foto (più larga del pannello) va più piano del pannello, il titolo più
   veloce, tanto da uscire dal bordo e sovrapporsi al pannello accanto. Lo spostamento di ciascuno dipende da
   o = distanza del centro del pannello dal centro dello schermo, in larghezze di pannello.
   Su mobile un pannello per schermo e snap morbido su ogni pannello. */
(() => {
	gsap.registerPlugin(ScrollTrigger);
	const riduci = matchMedia('(prefers-reduced-motion: reduce)').matches;

	// smooth scroll: una sola istanza di Lenis sincronizzata col ticker di GSAP (su touch resta lo scroll nativo)
	if (!riduci) {
		const lenis = new Lenis({ lerp: 0.1 });
		lenis.on('scroll', ScrollTrigger.update);
		gsap.ticker.add((t) => lenis.raf(t * 1000));
		gsap.ticker.lagSmoothing(0);
	}

	const clip = document.querySelector('.strip__clip');
	const track = document.querySelector('.strip__track');
	const pannelli = [...document.querySelectorAll('.panel')].map((el) => ({
		el,
		img: el.querySelector('img'),
		titolo: el.querySelector('.panel__title'),
		tag: el.querySelector('.panel__tag'),
		nota: el.querySelector('.panel__note'),
	}));
	const N = pannelli.length;
	const segmenti = [...document.querySelectorAll('.bar__segs b')];
	const numero = document.querySelector('.bar__n');
	const pad = (n) => String(n).padStart(2, '0');
	const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

	// geometria: larghezza pannello, passo e corsa orizzontale totale
	let G = { pw: 0, passo: 0, pad: 0, corsa: 0, vw: 0, mobile: false };
	function misura() {
		const vw = document.documentElement.clientWidth;
		const pw = pannelli[0].el.offsetWidth;
		const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
		G = { vw, pw, passo: pw + gap, pad: (vw - pw) / 2, corsa: (pw + gap) * (N - 1), mobile: vw <= 700 };
		pannelli.forEach((p) => { p.img.style.objectPosition = p.el.dataset[G.mobile ? 'posM' : 'pos'] || '50% 50%'; });
	}
	misura();

	// parallasse interna: letta a ogni frame dalla posizione reale (già smorzata dallo scrub) della striscia
	const K_FOTO = riduci ? 0 : 0.2;   // la foto va più piano del pannello
	const K_TITOLO = riduci ? 0 : 0.85; // il titolo più veloce: esce dal bordo e passa sopra il pannello accanto
	let ultimo = null;
	function parallasse() {
		const x = gsap.getProperty(track, 'x');
		if (x === ultimo) return;
		ultimo = x;
		pannelli.forEach((p, i) => {
			const centro = G.pad + i * G.passo + G.pw / 2 + x;
			const o = (centro - G.vw / 2) / G.passo;
			if (Math.abs(o) > 2.2) return; // fuori scena
			p.img.style.transform = 'translate3d(' + (-clamp(o, -1.1, 1.1) * K_FOTO * G.pw).toFixed(2) + 'px,0,0)';
			p.titolo.style.transform = 'translate3d(' + (o * K_TITOLO * G.pw).toFixed(2) + 'px,0,0)';
		});
		// barra a segmenti: ogni segmento si riempie mentre il suo pannello arriva al centro
		const hp = clamp(-x / G.corsa, 0, 1) * (N - 1);
		segmenti.forEach((b, i) => { b.style.transform = 'scaleX(' + clamp(hp - i + 1, 0, 1).toFixed(3) + ')'; });
		const n = pad(Math.round(hp) + 1);
		if (numero.textContent !== n) numero.textContent = n;
	}
	gsap.ticker.add(parallasse);

	const mm = gsap.matchMedia();
	mm.add({ mobile: '(max-width: 700px)', desktop: '(min-width: 701px)' }, (ctx) => {
		const { mobile } = ctx.conditions;
		misura();
		const vh = innerHeight;
		// durate in "pixel di scroll": apertura, corsa orizzontale, piccola pausa finale
		const A = vh * (mobile ? 0.7 : 0.9);
		const B = G.corsa * (mobile ? 1.15 : 1.05);
		const P = vh * 0.25;
		const tot = A + B + P;
		const primo = pannelli[0];

		const tl = gsap.timeline({
			defaults: { ease: 'none' },
			scrollTrigger: {
				trigger: '.strip',
				start: 'top top',
				end: '+=' + Math.round(tot),
				pin: true,
				scrub: riduci ? true : 0.8,
				anticipatePin: 1,
				invalidateOnRefresh: true,
				// su mobile: snap morbido sull'apertura e su ogni pannello
				snap: mobile ? {
					snapTo: [0, ...pannelli.map((_, i) => (A + (B * i) / (N - 1)) / tot), 1],
					duration: { min: 0.25, max: 0.7 },
					delay: 0.08,
					inertia: false, // si aggancia al pannello più vicino, non a quello "lanciato" dalla velocità
					ease: 'power2.inOut',
				} : false,
			},
		});
		const chiuso = mobile ? 'inset(18% 12% 18% 12% round 16px)' : 'inset(14% 26% 14% 26% round 18px)';
		tl.fromTo(clip, { clipPath: chiuso }, { clipPath: 'inset(0% 0% 0% 0% round 0px)', duration: A, ease: 'power2.inOut' }, 0)
			// mentre la striscia si apre il primo titolo sale e i dettagli del primo pannello compaiono
			.fromTo(primo.titolo.firstElementChild, { yPercent: 40, opacity: 0 }, { yPercent: 0, opacity: 1, duration: A * 0.8, ease: 'power3.out' }, A * 0.2)
			.fromTo([primo.tag, primo.nota], { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: A * 0.5, ease: 'power2.out', stagger: A * 0.1 }, A * 0.5)
			.fromTo(track, { x: 0 }, { x: () => -G.corsa, duration: B }, A)
			.to({}, { duration: P });

		const onResize = () => { misura(); ultimo = null; };
		ScrollTrigger.addEventListener('refreshInit', onResize);
		return () => ScrollTrigger.removeEventListener('refreshInit', onResize);
	});

	// le foto pesano: ricalcola quando sono pronte
	addEventListener('load', () => ScrollTrigger.refresh());

	// entrata leggera dell'introduzione
	if (!riduci) gsap.from('.intro > *', { y: 26, opacity: 0, duration: 1.1, stagger: 0.1, ease: 'power3.out' });
})();
