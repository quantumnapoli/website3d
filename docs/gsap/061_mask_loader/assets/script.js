// 061 · Mask Loader
// Loader a pannello pieno: il logo si riempie dietro una maschera che scorre insieme alla
// percentuale, la barra sotto il numero cresce, poi i puntini entrano in sequenza e il pannello
// svanisce. Lo scroll resta bloccato finché l'uscita non è finita.

// IIFE: lenis.min.js definisce funzioni globali con nomi corti, evitiamo collisioni
(() => {
	const lenis = new Lenis({ lerp: 0.09 });
	gsap.ticker.add((t) => lenis.raf(t * 1000));
	gsap.ticker.lagSmoothing(0);

	const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	const speed = reduce ? 0.35 : 1;

	const loader = document.querySelector('.loader');
	const mask = document.querySelector('.loader-mask');
	const pct = document.querySelector('.loader-pct');
	const bar = document.querySelector('.loader-bar i');
	const motto = document.querySelector('.loader-motto span');
	const dots = document.querySelectorAll('.loader-dots i');
	const heroBits = document.querySelectorAll('.page-kicker, .page-hero h1, .page-lead');
	const replay = document.querySelector('.replay');

	const state = { p: 0 };
	let tl;

	function render() {
		const p = state.p;
		// la maschera parte tutta a sinistra del logo e scorre fino a coprirlo, al passo con la percentuale
		mask.setAttribute('x', (-450 + 450 * p).toFixed(1));
		pct.textContent = Math.round(p * 100);
		bar.style.transform = `scaleX(${p.toFixed(4)})`;
	}

	function play() {
		if (tl) tl.kill();
		document.body.classList.add('is-loading');
		window.scrollTo(0, 0);
		lenis.scrollTo(0, { immediate: true });
		lenis.stop();

		state.p = 0;
		render();
		gsap.set(loader, { autoAlpha: 1 });
		gsap.set(motto, { yPercent: 110 });
		gsap.set(dots, { opacity: 0, y: 6 });
		gsap.set(heroBits, { opacity: 0, y: 40 });

		tl = gsap.timeline({ defaults: { ease: 'power2.out' }, onUpdate: render });
		tl.to(motto, { yPercent: 0, duration: 0.9 * speed, ease: 'power3.out' }, 0.1);

		// avanzamento simulato a scatti irregolari, come un caricamento vero
		const steps = [
			[0.16, 0.45], [0.38, 0.6], [0.44, 0.35], [0.71, 0.7], [0.86, 0.4], [1, 0.55],
		];
		let at = 0.25 * speed;
		for (const [v, d] of steps) {
			tl.to(state, { p: v, duration: d * speed, ease: 'quart.out' }, at);
			at += d * speed + 0.06;
		}

		// uscita: puntini in sequenza, motto che scende, pannello in dissolvenza
		tl.to(dots, { opacity: 1, y: 0, duration: 0.3 * speed, stagger: 0.1 * speed }, '+=0.1');
		tl.to(motto, { yPercent: -110, duration: 0.6 * speed, ease: 'power3.in' }, '<');
		tl.to(loader, { autoAlpha: 0, duration: 1.2 * speed, ease: 'power1.inOut' }, '+=0.15');
		tl.to(heroBits, { opacity: 1, y: 0, duration: 1.1 * speed, stagger: 0.1, ease: 'power3.out' }, '<0.35');
		tl.add(() => {
			document.body.classList.remove('is-loading');
			lenis.start();
		}, '<0.4');
	}

	replay.addEventListener('click', play);
	play();
})();
