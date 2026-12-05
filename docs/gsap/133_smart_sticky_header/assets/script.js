/* 133 · Smart Sticky Header
   Un solo header con tre forme:
   - "top":    trasparente sopra l'hero, alto e arioso;
   - "bar":    barra compatta smerigliata a tutta larghezza (scorrendo verso l'alto o vicino all'hero);
   - "island": isola scura galleggiante al centro con nome della sezione e avanzamento (scorrendo verso il basso).
   La forma è un unico "guscio" di cui GSAP interpola larghezza, altezza, posizione e raggio;
   i contenuti delle due forme si scambiano con una dissolvenza sfalsata. */
(() => {
	gsap.registerPlugin(ScrollTrigger);

	const riduci = matchMedia('(prefers-reduced-motion: reduce)').matches;

	// Lenis: una sola istanza sincronizzata col ticker di GSAP
	const lenis = new Lenis({ lerp: 0.1 });
	lenis.on('scroll', ScrollTrigger.update);
	gsap.ticker.add((t) => lenis.raf(t * 1000));
	gsap.ticker.lagSmoothing(0);

	const hdr = document.querySelector('.hdr');
	const shell = hdr.querySelector('.hdr__shell');
	const glass = hdr.querySelector('.hdr__glass');
	const ink = hdr.querySelector('.hdr__ink');
	const full = hdr.querySelector('.hdr__full');
	const fullKids = full.querySelectorAll('.hdr__logo, .hdr__nav, .hdr__cta, .hdr__menu');
	const island = hdr.querySelector('.hdr__island');
	const islKids = island.querySelectorAll('.isl__mark, .isl__name, .isl__pct, .isl__bar');
	const islName = island.querySelector('.isl__name');
	const islPct = island.querySelector('.isl__pct');
	const islBar = island.querySelector('.isl__bar i');
	const menuBtn = hdr.querySelector('.hdr__menu');
	const panel = hdr.querySelector('.hdr__panel');
	const hero = document.querySelector('.hero');
	const navLinks = [...hdr.querySelectorAll('.hdr__nav a')];

	gsap.set([shell, island], { xPercent: -50 });

	// geometria delle tre forme (ricalcolata al resize)
	let G = {};
	function misura() {
		const vw = document.documentElement.clientWidth;
		const mobile = vw <= 860;
		const H = mobile ? 72 : 84;
		const islW = Math.min(mobile ? 340 : 380, vw - 32);
		hdr.style.setProperty('--isl-w', islW + 'px');
		G = {
			top: { width: vw, height: H, top: 0, borderRadius: 0 },
			bar: { width: vw, height: mobile ? 62 : 66, top: 0, borderRadius: 0 },
			island: { width: islW, height: 52, top: 14, borderRadius: 26 },
		};
	}
	misura();

	let stato = null;
	let tl = null;

	// porta l'header in una forma; "subito" salta l'animazione (primo frame e resize)
	function vai(nuovo, subito = false) {
		if (nuovo === stato && !subito) return;
		const prima = stato;
		stato = nuovo;
		hdr.dataset.state = nuovo;
		if (nuovo !== 'bar') chiudiMenu();
		if (tl) tl.kill();

		const g = G[nuovo];
		const dur = subito || riduci ? 0 : 1;
		const versoIsola = nuovo === 'island';
		const daIsola = prima === 'island';

		tl = gsap.timeline({ defaults: { overwrite: 'auto' } });

		// il guscio: forma e materiale
		tl.to(shell, {
			width: g.width, height: g.height, top: g.top, borderRadius: g.borderRadius,
			duration: (versoIsola ? 0.8 : daIsola ? 0.7 : 0.45) * dur,
			ease: versoIsola ? 'expo.inOut' : 'power3.inOut',
		}, 0);
		tl.to(glass, { opacity: nuovo === 'bar' ? 1 : 0, duration: 0.35 * dur, ease: 'power1.out' }, versoIsola ? 0.3 * dur : daIsola ? 0.25 * dur : 0);
		tl.to(ink, { opacity: versoIsola ? 1 : 0, duration: (versoIsola ? 0.3 : 0.35) * dur, ease: 'power1.inOut' }, versoIsola ? 0.18 * dur : 0.1 * dur);
		tl.to(full, { height: g.height, duration: 0.45 * dur, ease: 'power3.inOut' }, daIsola ? 0.2 * dur : 0);

		if (versoIsola) {
			// la barra si svuota da destra, poi compare il contenuto dell'isola
			tl.to([...fullKids].reverse(), { autoAlpha: 0, y: -10, duration: 0.25 * dur, stagger: 0.04 * dur, ease: 'power2.in' }, 0);
			tl.set(full, { pointerEvents: 'none' }, 0);
			tl.to(island, { autoAlpha: 1, duration: 0.01 }, 0.45 * dur);
			tl.fromTo(islKids, { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: 0.45 * dur, stagger: 0.05 * dur, ease: 'power3.out' }, 0.5 * dur);
		} else {
			tl.to(islKids, { autoAlpha: 0, y: -6, duration: 0.2 * dur, stagger: 0.02 * dur, ease: 'power2.in' }, 0);
			tl.to(island, { autoAlpha: 0, duration: 0.01 }, 0.22 * dur);
			tl.set(full, { pointerEvents: 'auto' }, 0);
			tl.to(fullKids, { autoAlpha: 1, y: 0, duration: 0.45 * dur, stagger: 0.05 * dur, ease: 'power3.out' }, daIsola ? 0.3 * dur : 0);
		}
	}

	// direzione con soglia: piccoli tremolii non cambiano forma
	let ultimoY = window.scrollY;
	let accumulo = 0;
	function decidi() {
		const y = window.scrollY;
		const dy = y - ultimoY;
		ultimoY = y;
		if (Math.sign(dy) !== Math.sign(accumulo)) accumulo = 0;
		accumulo += dy;

		const fineHero = hero.offsetHeight * 0.55;
		if (y < 24) return vai('top');
		if (y < fineHero) return vai('bar');
		if (accumulo > 14) vai('island');
		else if (accumulo < -14) vai('bar');
	}

	// avanzamento della pagina nell'isola
	const setBar = gsap.quickSetter(islBar, 'scaleX');
	ScrollTrigger.create({
		start: 0,
		end: 'max',
		onUpdate(self) {
			setBar(self.progress);
			islPct.textContent = Math.round(self.progress * 100) + '%';
			decidi();
		},
	});

	// nome della sezione corrente: il vecchio sale, il nuovo arriva dal basso
	let nomeAttuale = 'Introduzione';
	function nomeSezione(nome, id) {
		navLinks.forEach((a) => a.classList.toggle('is-on', a.getAttribute('href') === '#' + id));
		if (nome === nomeAttuale) return;
		const giu = ordine.indexOf(nome) > ordine.indexOf(nomeAttuale);
		nomeAttuale = nome;
		const vecchio = islName.querySelector('span:last-child');
		const nuovo = document.createElement('span');
		nuovo.textContent = nome;
		islName.appendChild(nuovo);
		const d = riduci ? 0 : 0.5;
		gsap.fromTo(nuovo, { yPercent: giu ? 110 : -110 }, { yPercent: 0, duration: d, ease: 'power3.out' });
		gsap.to(vecchio, { yPercent: giu ? -110 : 110, duration: d, ease: 'power3.out', onComplete: () => vecchio.remove() });
	}
	const sezioni = [...document.querySelectorAll('.sec')];
	const ordine = sezioni.map((s) => s.dataset.name);
	sezioni.forEach((s) => {
		ScrollTrigger.create({
			trigger: s,
			start: 'top 45%',
			end: 'bottom 45%',
			onToggle: (self) => self.isActive && nomeSezione(s.dataset.name, s.id),
		});
	});

	// link interni con scorrimento morbido
	document.querySelectorAll('[data-go]').forEach((a) => {
		a.addEventListener('click', (e) => {
			e.preventDefault();
			chiudiMenu();
			const t = document.querySelector(a.dataset.go);
			lenis.scrollTo(t, { offset: t.id === 'intro' ? 0 : -40, duration: 1.4 });
		});
	});
	island.addEventListener('click', () => lenis.scrollTo(0, { duration: 1.6 }));

	// menu su schermi stretti: pannello che scende dalla barra
	function chiudiMenu() {
		if (panel.hidden) return;
		menuBtn.setAttribute('aria-expanded', 'false');
		gsap.to(panel, { autoAlpha: 0, y: -8, duration: 0.2, onComplete: () => { panel.hidden = true; } });
	}
	menuBtn.addEventListener('click', () => {
		if (!panel.hidden) return chiudiMenu();
		panel.hidden = false;
		menuBtn.setAttribute('aria-expanded', 'true');
		gsap.fromTo(panel, { autoAlpha: 0, y: -8 }, { autoAlpha: 1, y: 0, duration: 0.35, ease: 'power3.out' });
		gsap.fromTo(panel.children, { autoAlpha: 0, y: 6 }, { autoAlpha: 1, y: 0, duration: 0.3, stagger: 0.03, ease: 'power2.out' });
	});

	addEventListener('resize', () => {
		misura();
		vai(stato || 'top', true);
	});

	// stato iniziale e piccola entrata
	vai(window.scrollY < 24 ? 'top' : 'bar', true);
	if (!riduci) {
		gsap.from(fullKids, { autoAlpha: 0, y: -14, duration: 0.8, stagger: 0.07, ease: 'power3.out', delay: 0.15 });
		gsap.from('.hero__text > *', { autoAlpha: 0, y: 30, duration: 1, stagger: 0.1, ease: 'power3.out', delay: 0.2 });
		gsap.from('.hero__img', { autoAlpha: 0, scale: 0.94, duration: 1.2, ease: 'power3.out', delay: 0.3 });
	}
})();
