/* 135 · Word Reel Headline
   Quattro rulli di parole su tamburi CSS 3D (8 facce, 45° l'una).
   - "Gira": ogni rullo fa alcuni giri, i rulli si fermano da sinistra a destra e superano di poco la tacca
     prima di assestarsi; la velocità angolare alimenta sfocatura e scia (--b).
   - Trascinamento: ogni rullo segue il dito/mouse, poi prosegue per inerzia e si aggancia alla parola più vicina.
   - Tastiera: frecce su/giù sul rullo a fuoco. */
(() => {
	const STEP = 45;            // gradi fra due facce
	const N = 360 / STEP;       // facce del tamburo
	const riduci = matchMedia('(prefers-reduced-motion: reduce)').matches;

	const reels = [...document.querySelectorAll('.reel')];
	const btn = document.querySelector('.spin');
	const frase = document.querySelector('#frase');
	const headline = document.querySelector('.headline');

	// testo per i lettori di schermo dentro il titolo
	const srTitolo = document.createElement('span');
	srTitolo.className = 'sr';
	headline.prepend(srTitolo);

	const misuratore = document.createElement('span');
	misuratore.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap;left:-9999px;top:0';
	headline.appendChild(misuratore);

	const R = reels.map((el, i) => {
		const parole = el.dataset.parole.split('|');
		el.setAttribute('tabindex', '0');
		el.setAttribute('role', 'spinbutton');
		el.setAttribute('aria-label', 'Rullo ' + el.dataset.ruolo.toLowerCase());
		el.innerHTML = `<span class="reel__win" aria-hidden="true"><span class="reel__drum">${parole
			.map((p, k) => `<span class="reel__item" data-k="${k}">${p}</span>`).join('')}</span></span><span class="reel__band" aria-hidden="true"></span>`;
		return {
			el, parole,
			drum: el.querySelector('.reel__drum'),
			items: [...el.querySelectorAll('.reel__item')],
			a: (i * 2 + 1) * STEP, // angolo corrente (gradi); parole iniziali diverse per rullo
			prev: (i * 2 + 1) * STEP, v: 0,
			tw: null,
			r: 0,
		};
	});

	// geometria: raggio del tamburo dall'altezza della faccia, larghezza dalla parola più lunga
	function misura() {
		R.forEach((r) => {
			const h = r.drum.getBoundingClientRect().height;
			r.r = (h / 2) / Math.tan((STEP / 2) * Math.PI / 180);
			r.items.forEach((it, k) => { it.style.transform = `rotateX(${k * STEP}deg) translateZ(${r.r.toFixed(2)}px)`; });
			let max = 0;
			r.parole.forEach((p) => { misuratore.textContent = p; max = Math.max(max, misuratore.getBoundingClientRect().width); });
			const fs = parseFloat(getComputedStyle(r.el).fontSize);
			r.el.style.setProperty('--w', (max + fs * 0.62).toFixed(1) + 'px');
			r.hPx = h;
		});
	}

	const indice = (a) => ((Math.round(a / STEP) % N) + N) % N;
	function aggiornaTesto() {
		const t = R.map((r) => r.parole[indice(r.a)]).join(' ') + '.';
		const s = t.charAt(0).toUpperCase() + t.slice(1);
		srTitolo.textContent = s;
		frase.textContent = s;
		R.forEach((r) => r.el.setAttribute('aria-valuetext', r.parole[indice(r.a)]));
	}

	// un solo ciclo di disegno: rotazione e sfocatura da velocità angolare
	let ultimo = performance.now();
	gsap.ticker.add(() => {
		const now = performance.now();
		const dt = Math.max(1, now - ultimo) / 1000;
		ultimo = now;
		R.forEach((r) => {
			const vel = (r.a - r.prev) / dt; // gradi/s
			r.prev = r.a;
			r.v += (vel - r.v) * 0.35;
			r.drum.style.transform = `translateZ(${(-r.r).toFixed(2)}px) rotateX(${(-r.a).toFixed(3)}deg)`;
			const b = riduci ? 0 : Math.min(1, Math.max(0, (Math.abs(r.v) - 120) / 900));
			r.el.style.setProperty('--b', b.toFixed(3));
		});
	});

	// ------------------------------------------------------------ giro con il bottone
	let giri = 0;
	function gira() {
		if (btn.getAttribute('aria-busy') === 'true') return;
		btn.setAttribute('aria-busy', 'true');
		let finiti = 0;
		R.forEach((r, i) => {
			if (r.tw) r.tw.kill();
			const base = Math.round(r.a / STEP) * STEP;
			// nuova parola diversa dalla precedente
			const salto = 1 + Math.floor(Math.random() * (N - 1));
			const meta = base + (riduci ? salto * STEP : (2 + i) * 360 + salto * STEP);
			const over = STEP * (0.16 + Math.random() * 0.08); // supera la tacca di poco
			const dur = riduci ? 0.3 : 1.25 + i * 0.38;
			r.tw = gsap.timeline({
				onComplete() {
					r.a = meta;
					if (++finiti === R.length) { btn.setAttribute('aria-busy', 'false'); aggiornaTesto(); }
				},
			})
				.to(r, { a: base - STEP * 0.12, duration: riduci ? 0 : 0.14, ease: 'power1.out' }) // piccola carica all'indietro
				.to(r, { a: meta + over, duration: dur, ease: 'power3.out' })
				.to(r, { a: meta, duration: riduci ? 0.01 : 0.55, ease: 'elastic.out(1.1, 0.45)' });
		});
		giri++;
	}
	btn.addEventListener('click', gira);

	// ------------------------------------------------------------ trascinamento con inerzia e aggancio
	R.forEach((r) => {
		let attivo = false, y0 = 0, a0 = 0, campioni = [];
		r.el.addEventListener('pointerdown', (e) => {
			if (r.tw) r.tw.kill();
			attivo = true;
			y0 = e.clientY; a0 = r.a;
			campioni = [{ t: performance.now(), a: r.a }];
			r.el.setPointerCapture(e.pointerId);
			r.el.classList.add('is-drag');
		});
		r.el.addEventListener('pointermove', (e) => {
			if (!attivo) return;
			// una faccia per ogni altezza di parola trascinata (verso il basso = parole che scendono)
			r.a = a0 + ((e.clientY - y0) / r.hPx) * STEP;
			campioni.push({ t: performance.now(), a: r.a });
			if (campioni.length > 6) campioni.shift();
		});
		const rilascia = () => {
			if (!attivo) return;
			attivo = false;
			r.el.classList.remove('is-drag');
			const c0 = campioni[0], c1 = campioni[campioni.length - 1];
			const dt = (c1.t - c0.t) / 1000;
			const v = dt > 0.005 && performance.now() - c1.t < 90 ? (c1.a - c0.a) / dt : 0; // gradi/s
			const lancio = r.a + v * 0.32;
			const meta = Math.round(lancio / STEP) * STEP;
			const dist = Math.abs(meta - r.a);
			r.tw = gsap.to(r, {
				a: meta,
				duration: riduci ? 0.2 : Math.min(2.2, 0.45 + dist / 420),
				ease: dist > STEP ? 'power3.out' : 'back.out(2.2)',
				onComplete: aggiornaTesto,
			});
		};
		r.el.addEventListener('pointerup', rilascia);
		r.el.addEventListener('pointercancel', rilascia);

		// tastiera: una parola alla volta
		r.el.addEventListener('keydown', (e) => {
			if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
			e.preventDefault();
			if (r.tw) r.tw.kill();
			const meta = Math.round(r.a / STEP) * STEP + (e.key === 'ArrowDown' ? STEP : -STEP);
			r.tw = gsap.to(r, { a: meta, duration: 0.45, ease: 'back.out(2)', onComplete: aggiornaTesto });
		});
	});

	misura();
	aggiornaTesto();
	addEventListener('resize', misura);
	if (document.fonts && document.fonts.ready) document.fonts.ready.then(misura);

	// primo giro automatico, per mostrare il movimento
	if (!riduci) {
		gsap.from('.reel', { y: 18, opacity: 0, duration: 0.8, stagger: 0.08, ease: 'power3.out' });
		gsap.delayedCall(0.9, gira);
	}
})();
