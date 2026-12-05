// 090 · Hover Gooey Morph
// Sopra ogni foto A c'è un SVG con la foto B mascherata. La maschera è un gruppo di cerchi bianchi passato in un
// filtro "gooey": sfocatura, soglia sull'alfa (i cerchi vicini si fondono come metaball) e rumore sui bordi
// (feTurbulence + feDisplacementMap). Al passaggio del cursore nasce una goccia guida con una coda di gocce che
// la inseguono con inerzia e qualche satellite che le gira intorno; la goccia guida cresce finché la foto B
// copre tutto. Uscendo le gocce si ritirano verso il punto di uscita. Nessun WebGL: regge molte foto.
// Touch: il morphing segue lo scroll mentre la foto attraversa il centro dello schermo; il tap lo inverte.
(() => {
	const SVG = 'http://www.w3.org/2000/svg';
	const lenis = new Lenis({ lerp: 0.09 });
	gsap.ticker.add((t) => lenis.raf(t * 1000));
	gsap.ticker.lagSmoothing(0);

	const hoverMode = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
	const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	const TAIL = 8;     // gocce in coda
	const ORBIT = 4;    // gocce satellite
	const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
	const el = (tag, attrs = {}) => { const n = document.createElementNS(SVG, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); return n; };

	const items = [...document.querySelectorAll('.gm-item')].map((fig, n) => {
		const frame = fig.querySelector('.gm-frame');
		const id = `gm${n}`;
		// --- SVG: filtro gooey, maschera con le gocce, alone chiaro e foto B mascherata ---
		const svg = el('svg', { class: 'gm-svg', 'aria-hidden': 'true' });
		const defs = el('defs');
		const filter = el('filter', { id: `${id}-goo`, x: '-10%', y: '-10%', width: '120%', height: '120%', 'color-interpolation-filters': 'sRGB' });
		filter.append(
			el('feGaussianBlur', { in: 'SourceGraphic', stdDeviation: '13', result: 'blur' }),
			el('feColorMatrix', { in: 'blur', mode: 'matrix', values: '1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 24 -10', result: 'goo' }),
			el('feTurbulence', { type: 'fractalNoise', baseFrequency: '0.016', numOctaves: '2', seed: String(3 + n), result: 'noise' }),
			el('feDisplacementMap', { in: 'goo', in2: 'noise', scale: '20', xChannelSelector: 'R', yChannelSelector: 'G' }),
		);
		const mask = el('mask', { id: `${id}-mask`, maskUnits: 'userSpaceOnUse', x: '0', y: '0', width: '100%', height: '100%' });
		const makeGroup = (fill) => {
			const g = el('g', { filter: `url(#${id}-goo)`, fill });
			const circles = [];
			for (let i = 0; i < 1 + TAIL + ORBIT; i++) { const c = el('circle', { cx: '0', cy: '0', r: '0' }); g.append(c); circles.push(c); }
			return { g, circles };
		};
		const maskGroup = makeGroup('#fff');
		mask.append(maskGroup.g);
		defs.append(filter, mask);
		// alone: le stesse gocce un po' più grandi, bianche e trasparenti, dietro la foto B (menisco liquido)
		const halo = makeGroup('#fff');
		halo.g.setAttribute('opacity', '0.6');
		halo.g.style.mixBlendMode = 'screen'; // il bordo schiarisce la foto sotto invece di velarla di grigio
		const image = el('image', { href: fig.dataset.twin, preserveAspectRatio: 'xMidYMid slice', mask: `url(#${id}-mask)`, x: '0', y: '0' });
		svg.append(defs, halo.g, image);
		frame.append(svg);
		// testo alternativo della foto gemella, per chi usa lettori di schermo
		const alt = document.createElement('span');
		alt.className = 'demo-sr';
		alt.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)';
		alt.textContent = `Al passaggio diventa: ${fig.dataset.twinAlt || ''}`;
		frame.append(alt);

		// precarica la foto B
		const pre = new Image(); pre.src = fig.dataset.twin;

		const blobs = Array.from({ length: 1 + TAIL + ORBIT }, () => ({ x: 0, y: 0 }));
		return {
			fig, frame, svg, image, mask: maskGroup.circles, halo: halo.circles, blobs,
			state: { p: 0 }, w: 1, h: 1, top: 0,
			pointer: { x: 0, y: 0 }, lead: { x: 0, y: 0 }, inverted: false, idle: true,
		};
	});

	function measure() {
		const sy = window.scrollY;
		for (const it of items) {
			const r = it.frame.getBoundingClientRect();
			it.w = r.width; it.h = r.height; it.top = r.top + sy; it.left = r.left;
			it.svg.setAttribute('viewBox', `0 0 ${r.width} ${r.height}`);
			it.image.setAttribute('width', r.width);
			it.image.setAttribute('height', r.height);
		}
	}
	measure();
	window.addEventListener('resize', measure);
	if (document.fonts) document.fonts.ready.then(measure);

	// ---------- interazione ----------
	const local = (it, e) => {
		const r = it.frame.getBoundingClientRect();
		return { x: e.clientX - r.left, y: e.clientY - r.top };
	};
	let active = null; // foto sotto il mouse: il puntatore si segue anche fuori, mentre le gocce si ritirano
	window.addEventListener('pointermove', (e) => {
		for (const it of items) if (it === active || it.state.p > 0) Object.assign(it.pointer, local(it, e));
	}, { passive: true });

	items.forEach((it) => {
		it.frame.addEventListener('pointerenter', (e) => {
			if (e.pointerType !== 'mouse' || !hoverMode) return;
			active = it;
			Object.assign(it.pointer, local(it, e));
			// se la foto era ferma le gocce nascono nel punto d'ingresso
			if (it.state.p < 0.01) { Object.assign(it.lead, it.pointer); it.blobs.forEach((b) => Object.assign(b, it.pointer)); }
			gsap.to(it.state, { p: 1, duration: reduced ? 0.6 : 1.7, ease: 'none', overwrite: true });
		});
		it.frame.addEventListener('pointerleave', (e) => {
			if (e.pointerType !== 'mouse' || !hoverMode) return;
			if (active === it) active = null;
			gsap.to(it.state, { p: 0, duration: reduced ? 0.5 : 1.2, ease: 'none', overwrite: true });
		});
		it.frame.addEventListener('pointerup', (e) => {
			if (e.pointerType === 'mouse' && hoverMode) return;
			Object.assign(it.pointer, local(it, e));
			Object.assign(it.lead, it.pointer);
			it.inverted = !it.inverted;
		});
	});

	// ---------- loop ----------
	gsap.ticker.add((time) => {
		const H = window.innerHeight;
		const sy = window.scrollY;
		for (const it of items) {
			const top = it.top - sy;
			if (top > H + 50 || top + it.h < -50) continue;

			if (!hoverMode) {
				// la foto attraversa il centro dello schermo: dal 75% al 30% dell'altezza
				const c = (top + it.h / 2) / H;
				const s = Math.min(1, Math.max(0, (0.75 - c) / 0.45));
				const target = it.inverted ? 1 - s : s;
				it.state.p += (target - it.state.p) * 0.1;
				if (Math.abs(target - it.state.p) < 0.0005) it.state.p = target;
				// senza mouse la goccia guida vaga dentro la foto
				it.pointer.x = it.w * (0.5 + 0.28 * Math.sin(time * 0.7 + it.top * 0.001));
				it.pointer.y = it.h * (0.55 + 0.25 * Math.cos(time * 0.55 + it.top * 0.002));
			}
			const p = it.state.p;
			if (p <= 0 && it.idle) continue; // già tutto a zero: niente lavoro
			it.idle = p <= 0;

			const k = reduced ? 1 : 0.16;
			it.lead.x += (it.pointer.x - it.lead.x) * k;
			it.lead.y += (it.pointer.y - it.lead.y) * k;
			const b = it.blobs;
			b[0].x = it.lead.x; b[0].y = it.lead.y;
			// coda: ogni goccia insegue la precedente, più lenta
			for (let i = 1; i <= TAIL; i++) {
				const f = 0.3 - i * 0.022;
				b[i].x += (b[i - 1].x - b[i].x) * f;
				b[i].y += (b[i - 1].y - b[i].y) * f;
			}
			// raggio della goccia guida: piccola all'inizio, poi cresce fino a coprire l'angolo più lontano
			const far = Math.max(
				Math.hypot(it.lead.x, it.lead.y), Math.hypot(it.w - it.lead.x, it.lead.y),
				Math.hypot(it.lead.x, it.h - it.lead.y), Math.hypot(it.w - it.lead.x, it.h - it.lead.y),
			);
			const grow = smooth(0.25, 1, p);
			const rLead = p <= 0 ? 0 : (14 + 52 * smooth(0, 0.22, p)) * (1 - grow) + (far + 50) * grow * grow + 60 * grow * (1 - grow);
			const radii = [rLead];
			for (let i = 1; i <= TAIL; i++) radii.push(smooth(0, 0.2, p) * (1 - grow * 0.6) * (44 - i * 3.6) * (0.85 + 0.15 * Math.sin(time * 3 + i)));
			// satelliti: girano attorno alla guida a distanza variabile, poi vengono inglobati
			for (let j = 0; j < ORBIT; j++) {
				const a = time * (0.9 + j * 0.23) + j * 1.7;
				const d = rLead * 0.85 + 26 + 18 * Math.sin(time * 1.3 + j);
				const o = b[1 + TAIL + j];
				o.x = it.lead.x + Math.cos(a) * d;
				o.y = it.lead.y + Math.sin(a) * d;
				radii.push(smooth(0.05, 0.3, p) * (1 - grow) * (22 + 8 * Math.sin(time * 2 + j * 2)));
			}
			for (let i = 0; i < b.length; i++) {
				const r = Math.max(0, radii[i]);
				const m = it.mask[i];
				const h = it.halo[i];
				const x = b[i].x.toFixed(1);
				const y = b[i].y.toFixed(1);
				m.setAttribute('cx', x); m.setAttribute('cy', y); m.setAttribute('r', r.toFixed(1));
				// l'alone solo sulle gocce abbastanza grandi da superare la soglia del filtro: niente anelli orfani
				const rh = r < 14 ? 0 : r + 5 * Math.min(1, (r - 14) / 12);
				h.setAttribute('cx', x); h.setAttribute('cy', y); h.setAttribute('r', rh.toFixed(1));
			}
		}
	});
})();
