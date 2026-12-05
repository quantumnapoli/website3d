// 130 · Panel to Panorama
// Sequenza fissata: ogni progetto sale dal basso come un pannello stretto in formato ritratto (clip-path inset sul
// contenitore della foto), si ferma al centro e si allarga fino al panorama a tutto schermo. Il titolo enorme sale
// col pannello e le due parole si separano fino ai margini mentre i bordi si aprono. Ogni pannello copre il precedente,
// che si scurisce e si ritrae appena.
(() => {
	gsap.registerPlugin(ScrollTrigger);

	const lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
	lenis.on('scroll', ScrollTrigger.update);
	gsap.ticker.add((t) => lenis.raf(t * 1000));
	gsap.ticker.lagSmoothing(0);

	const pin = document.querySelector('.pp-pin');
	const panels = [...document.querySelectorAll('.pp-panel')];
	const marks = [...document.querySelectorAll('.pp-index li')];
	const N = panels.length;

	// geometria del pannello stretto, ricalcolata a ogni refresh
	const g = {};
	function measure() {
		g.W = pin.clientWidth;
		g.H = pin.clientHeight;
		g.mobile = g.W < 760;
		if (g.mobile) {
			g.w = g.W * 0.56;
			g.h = Math.min(g.w * 1.45, g.H * 0.56);
		} else {
			g.h = g.H * 0.62;
			g.w = g.h * 0.68;
		}
		g.m = Math.max(20, Math.min(64, g.W * 0.04));
	}
	measure();
	const insetStart = () => {
		const y = (g.H - g.h) / 2, x = (g.W - g.w) / 2;
		return `inset(${y}px ${x}px ${y}px ${x}px round 6px)`;
	};

	// posizioni delle due parole del titolo: unite al centro all'inizio, ai margini alla fine
	function words(panel) {
		const [a, b] = panel.querySelectorAll('.pp-title span');
		const fs = parseFloat(getComputedStyle(a).fontSize);
		const lh = fs * 0.82;
		const wa = a.offsetWidth, wb = b.offsetWidth;
		let s;
		if (g.mobile) {
			s = { ax: (g.W - wa) / 2, bx: (g.W - wb) / 2, ay: g.H / 2 - lh, by: g.H / 2 };
		} else {
			const gap = fs * 0.14;
			const x0 = (g.W - (wa + gap + wb)) / 2;
			s = { ax: x0, bx: x0 + wa + gap, ay: g.H / 2 - lh / 2 - fs * 0.08, by: g.H / 2 - lh / 2 - fs * 0.08 };
		}
		const e = {
			ax: g.m - fs * 0.04,
			bx: g.W - g.m - wb,
			ay: g.mobile ? s.ay - fs * 0.25 : s.ay,
			by: g.mobile ? s.by + fs * 0.25 : s.by,
		};
		return { a, b, s, e };
	}

	let tl;
	function build() {
		if (tl) {
			tl.scrollTrigger.kill();
			tl.kill();
		}
		measure();
		tl = gsap.timeline({
			defaults: { ease: 'none' },
			scrollTrigger: {
				trigger: pin,
				start: 'top top',
				end: () => '+=' + N * window.innerHeight * 1.15,
				pin: true,
				scrub: 0.8,
				onUpdate: (self) => {
					const cur = Math.min(N - 1, Math.floor(tl.time() / 2 + 0.25));
					marks.forEach((li, i) => li.classList.toggle('is-on', i === cur));
				},
			},
		});

		panels.forEach((panel, i) => {
			const t0 = i * 2;
			const media = panel.querySelector('.pp-media');
			const img = panel.querySelector('img');
			const meta = panel.querySelector('.pp-meta');
			const w = words(panel);

			// stato iniziale
			gsap.set(panel, { y: (g.H + g.h) / 2 + 8, zIndex: i + 1 });
			gsap.set(media, { clipPath: insetStart() });
			gsap.set(img, { scale: 1.32, yPercent: 0 });
			gsap.set(w.a, { x: w.s.ax, y: w.s.ay });
			gsap.set(w.b, { x: w.s.bx, y: w.s.by });
			gsap.set(meta, { autoAlpha: 0, y: 24 });
			gsap.set(panel.querySelector('.pp-title'), { yPercent: 0, autoAlpha: 1 });
			gsap.set(panel.querySelector('.pp-shade'), { opacity: 0 });
			gsap.set(media, { scale: 1 });

			// 1 · il pannello stretto sale dal basso fino al centro (con lui il titolo)
			tl.to(panel, { y: 0, duration: 1, ease: 'power2.out' }, t0);
			tl.fromTo(w.b, { y: w.s.by + g.H * 0.12 }, { y: w.s.by, duration: 1, ease: 'power3.out' }, t0);
			// 2 · i bordi si aprono fino al panorama e le parole vanno ai margini
			tl.to(media, { clipPath: 'inset(0px 0px 0px 0px round 0px)', duration: 1, ease: 'power3.inOut' }, t0 + 1);
			tl.to(img, { scale: 1, duration: 2, ease: 'power1.out' }, t0);
			tl.to(w.a, { x: w.e.ax, y: w.e.ay, duration: 1, ease: 'power3.inOut' }, t0 + 1);
			tl.to(w.b, { x: w.e.bx, y: w.e.by, duration: 1, ease: 'power3.inOut' }, t0 + 1);
			tl.to(meta, { autoAlpha: 1, y: 0, duration: 0.45, ease: 'power2.out' }, t0 + 1.55);

			// il pannello precedente si ritrae sotto il nuovo
			if (i > 0) {
				const prev = panels[i - 1];
				tl.to(prev.querySelector('.pp-title'), { yPercent: -8, autoAlpha: 0, duration: 0.6, ease: 'power2.in' }, t0);
				tl.to(prev.querySelector('.pp-meta'), { autoAlpha: 0, duration: 0.3 }, t0);
				tl.to(prev.querySelector('.pp-shade'), { opacity: 0.62, duration: 2 }, t0);
				tl.to(prev.querySelector('.pp-media'), { scale: 0.94, duration: 2, ease: 'power1.inOut' }, t0);
			}
		});
		tl.to({}, { duration: 0.4 }); // breve sosta sull'ultimo panorama
	}

	build();
	// le misure dei titoli dipendono dal font: ricostruisce quando è pronto e a ogni resize
	if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { build(); ScrollTrigger.refresh(); });
	let rz;
	window.addEventListener('resize', () => {
		clearTimeout(rz);
		rz = setTimeout(() => { build(); ScrollTrigger.refresh(); }, 200);
	});
})();
