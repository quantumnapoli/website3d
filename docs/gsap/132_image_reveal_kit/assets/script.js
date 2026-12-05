// 132 · Image Reveal Kit
// Piccolo sistema riusabile: ogni <figure data-reveal="tipo"> riceve la rivelazione registrata con quel nome.
// Ogni funzione del registro prepara il DOM (o un canvas) e restituisce update(p), con p tra 0 (nascosta) e 1
// (visibile). Un solo ScrollTrigger per figura calcola p allo scroll: sale in entrata, scende in uscita e
// segue lo scroll in entrambe le direzioni; quickTo ammorbidisce il valore anche con lo scroll nativo del dito.
(() => {
	gsap.registerPlugin(ScrollTrigger);

	const lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
	lenis.on('scroll', ScrollTrigger.update);
	gsap.ticker.add((t) => lenis.raf(t * 1000));
	gsap.ticker.lagSmoothing(0);

	const clamp01 = gsap.utils.clamp(0, 1);
	const ease = (name) => gsap.parseEase(name);
	const io = ease('power3.inOut');
	const out = ease('power3.out');

	// stagger: porzione di avanzamento della parte k su n (le prime partono prima)
	const part = (p, k, n, spread = 0.5) => clamp01((p - (k / Math.max(1, n - 1)) * spread) / (1 - spread));

	// crea una "fetta" che mostra solo la sua porzione della foto (una copia dell'immagine spostata dentro)
	function slice(frame, img, { left, top, width, height }) {
		const el = document.createElement('div');
		el.className = 'rk-part';
		Object.assign(el.style, { left: left + '%', top: top + '%', width: width + '%', height: height + '%' });
		const im = document.createElement('img');
		im.src = img.currentSrc || img.src;
		im.alt = '';
		Object.assign(im.style, {
			width: (10000 / width) + '%', height: (10000 / height) + '%',
			left: (-left * 100) / width + '%', top: (-top * 100) / height + '%',
		});
		el.appendChild(im);
		frame.appendChild(el);
		return el;
	}

	// ---------- registro delle rivelazioni ----------
	const REVEALS = {
		// finestra che si apre dal centro mentre la foto rientra dallo zoom
		'zoom-clip'(frame, img) {
			return (p) => {
				const e = io(p);
				const i = (1 - e) * 42;
				frame.style.clipPath = `inset(${i}% ${i}% ${i}% ${i}% round ${(1 - e) * 24}px)`;
				img.style.transform = `scale(${1 + (1 - e) * 0.6})`;
			};
		},

		// lamelle metalliche che scorrono via verso l'alto una dopo l'altra, dal basso
		otturatore(frame) {
			const n = 6;
			const blades = Array.from({ length: n }, (_, k) => {
				const b = document.createElement('div');
				b.className = 'rk-part rk-blade';
				Object.assign(b.style, {
					left: 0, width: '100%', top: (k * 100) / n + '%', height: 100 / n + 0.6 + '%',
					background: 'linear-gradient(180deg, #3a3833 0%, #24231f 55%, #151412 100%)',
					boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.12), 0 4px 10px rgba(0,0,0,0.25)',
				});
				frame.appendChild(b);
				return b;
			});
			return (p) => {
				blades.forEach((b, k) => {
					// la lamella in basso parte per prima e raggiunge le altre: si impilano e salgono insieme
					const q = io(part(p, n - 1 - k, n, 0.45));
					b.style.transform = `translateY(${-q * (k + 1) * 100 - q * 8}%)`;
				});
			};
		},

		// foglio piegato a fisarmonica in tre ante che si distende in prospettiva
		'piega-3d'(frame, img) {
			img.style.visibility = 'hidden';
			frame.style.perspective = '1600px';
			frame.style.overflow = 'visible';
			frame.style.background = 'transparent';
			const n = 3;
			const src = img.currentSrc || img.src;
			const panes = [];
			let parent = frame;
			// ante annidate: ognuna è agganciata al bordo destro della precedente e ruota attorno a quel bordo
			for (let k = 0; k < n; k++) {
				const pane = document.createElement('div');
				pane.className = 'rk-part';
				Object.assign(pane.style, {
					top: 0, height: '100%', left: k === 0 ? '0' : '100%', width: k === 0 ? 100 / n + '%' : '100%',
					overflow: 'visible', transformStyle: 'preserve-3d', transformOrigin: '0 50%',
				});
				const clip = document.createElement('div');
				Object.assign(clip.style, { position: 'absolute', inset: 0, overflow: 'hidden', backfaceVisibility: 'hidden' });
				const im = document.createElement('img');
				im.src = src;
				im.alt = '';
				Object.assign(im.style, { position: 'absolute', top: 0, height: '100%', width: n * 100 + '%', left: -k * 100 + '%', objectFit: 'cover', maxWidth: 'none' });
				const shade = document.createElement('i');
				Object.assign(shade.style, { position: 'absolute', inset: 0, background: '#000', opacity: 0 });
				clip.append(im, shade);
				pane.appendChild(clip);
				parent.appendChild(pane);
				panes.push({ pane, shade });
				parent = pane;
			}
			return (p) => {
				const e = io(p);
				const a = (1 - e) * 84;
				panes.forEach(({ pane, shade }, k) => {
					const ang = k === 0 ? a : (k % 2 ? -2 : 2) * a;
					pane.style.transform = k === 0 ? `translateX(${((1 - e) * 110).toFixed(2)}%) rotateY(${ang.toFixed(2)}deg)` : `rotateY(${ang.toFixed(2)}deg)`;
					shade.style.opacity = ((1 - e) * (k % 2 ? 0.6 : 0.25)).toFixed(3);
				});
				frame.style.opacity = Math.min(1, p * 5).toFixed(3);
			};
		},

		// mosaico su canvas: celle che compaiono a caso e pixel che si raffinano
		pixel(frame, img) {
			const cv = document.createElement('canvas');
			const ctx = cv.getContext('2d');
			const small = document.createElement('canvas');
			const sctx = small.getContext('2d');
			frame.appendChild(cv);
			img.style.visibility = 'hidden';
			const COLS = 10, ROWS = 13;
			const thr = Array.from({ length: COLS * ROWS }, () => Math.random());
			let w = 0, h = 0, last = -1;
			const size = () => {
				const dpr = Math.min(window.devicePixelRatio || 1, 2);
				w = frame.clientWidth; h = frame.clientHeight;
				cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
				ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
				last = -1;
			};
			size();
			new ResizeObserver(size).observe(frame);
			const drawCover = (c, cw, ch) => {
				const s = Math.max(cw / img.naturalWidth, ch / img.naturalHeight);
				const dw = img.naturalWidth * s, dh = img.naturalHeight * s;
				c.drawImage(img, (cw - dw) / 2, (ch - dh) / 2, dw, dh);
			};
			return (p) => {
				if (!img.complete || !img.naturalWidth || !w) return;
				const key = Math.round(p * 400);
				if (key === last) return;
				last = key;
				ctx.clearRect(0, 0, w, h);
				if (p <= 0.001) return;
				const e = out(clamp01((p - 0.25) / 0.75));
				const block = Math.max(1, Math.round(56 * Math.pow(1 - e, 1.6)));
				if (block <= 1) {
					ctx.imageSmoothingEnabled = true;
					drawCover(ctx, w, h);
				} else {
					small.width = Math.max(1, Math.ceil(w / block));
					small.height = Math.max(1, Math.ceil(h / block));
					sctx.imageSmoothingEnabled = true;
					drawCover(sctx, small.width, small.height);
					ctx.imageSmoothingEnabled = false;
					ctx.drawImage(small, 0, 0, small.width * block, small.height * block);
				}
				// celle ancora spente: coperte col colore di fondo
				const vis = clamp01(p / 0.6);
				ctx.fillStyle = '#dcd7cd';
				const cw = w / COLS, ch = h / ROWS;
				for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
					if (thr[r * COLS + c] > vis) ctx.fillRect(Math.floor(c * cw), Math.floor(r * ch), Math.ceil(cw) + 1, Math.ceil(ch) + 1);
				}
			};
		},

		// fette verticali che arrivano alternate dall'alto e dal basso
		fette(frame, img) {
			img.style.visibility = 'hidden';
			const n = 7;
			const parts = Array.from({ length: n }, (_, k) => slice(frame, img, { left: (k * 100) / n, top: 0, width: 100 / n + 0.05, height: 100 }));
			return (p) => {
				parts.forEach((s, k) => {
					const q = io(part(p, k, n, 0.4));
					s.style.transform = `translateY(${(1 - q) * (k % 2 ? 104 : -104)}%)`;
					s.firstChild.style.transform = `translateY(${(1 - q) * (k % 2 ? -30 : 30)}%)`;
				});
			};
		},

		// stecche orizzontali che ruotano sul proprio asse come una veneziana
		persiane(frame, img) {
			img.style.visibility = 'hidden';
			frame.style.perspective = '900px';
			const n = 9;
			const parts = Array.from({ length: n }, (_, k) => {
				const s = slice(frame, img, { left: 0, top: (k * 100) / n, width: 100, height: 100 / n + 0.05 });
				const shade = document.createElement('i');
				Object.assign(shade.style, { position: 'absolute', inset: 0, background: '#000', opacity: 0 });
				s.appendChild(shade);
				return { s, shade };
			});
			return (p) => {
				parts.forEach(({ s, shade }, k) => {
					const q = io(part(p, k, n, 0.35));
					s.style.transform = `rotateX(${(1 - q) * -90}deg)`;
					shade.style.opacity = ((1 - q) * 0.6).toFixed(3);
				});
			};
		},

		// tessere che crescono in diagonale, da un angolo all'altro
		tessere(frame, img) {
			img.style.visibility = 'hidden';
			const C = 6, R = 6;
			const tiles = [];
			for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
				const s = slice(frame, img, { left: (c * 100) / C, top: (r * 100) / R, width: 100 / C + 0.05, height: 100 / R + 0.05 });
				tiles.push({ s, d: (r + c) / (R + C - 2) });
			}
			return (p) => {
				tiles.forEach(({ s, d }) => {
					const q = out(clamp01((p - d * 0.55) / 0.45));
					s.style.transform = `scale(${q.toFixed(3)}) rotate(${((1 - q) * -35).toFixed(2)}deg)`;
					s.style.opacity = Math.min(1, q * 1.6).toFixed(3);
				});
			};
		},

		// diaframma: un poligono a otto lamelle che ruota mentre si apre
		iride(frame, img) {
			const n = 8;
			const ring = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
			ring.setAttribute('class', 'rk-part');
			Object.assign(ring.style, { inset: 0, width: '100%', height: '100%', overflow: 'visible', pointerEvents: 'none' });
			const poly = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
			poly.setAttribute('fill', 'none');
			poly.setAttribute('stroke', '#171614');
			poly.setAttribute('stroke-width', '1.5');
			ring.appendChild(poly);
			const blades = document.createElementNS('http://www.w3.org/2000/svg', 'g');
			ring.appendChild(blades);
			frame.appendChild(ring);
			const lines = Array.from({ length: n }, () => {
				const l = document.createElementNS('http://www.w3.org/2000/svg', 'line');
				l.setAttribute('stroke', '#171614');
				l.setAttribute('stroke-width', '1');
				l.setAttribute('opacity', '0.5');
				blades.appendChild(l);
				return l;
			});
			return (p) => {
				const w = frame.clientWidth, h = frame.clientHeight;
				const e = io(p);
				const R = (e * Math.hypot(w, h)) / 2 / Math.cos(Math.PI / n) + 0.5;
				const rot = (1 - e) * 1.9;
				const pts = [];
				for (let k = 0; k < n; k++) {
					const a = rot + (k / n) * Math.PI * 2;
					pts.push([w / 2 + Math.cos(a) * R, h / 2 + Math.sin(a) * R]);
				}
				frame.style.clipPath = `polygon(${pts.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(',')})`;
				img.style.transform = `scale(${1 + (1 - e) * 0.35}) rotate(${(-rot * 12).toFixed(2)}deg)`;
				poly.setAttribute('points', pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' '));
				// prolungamento dei lati: i bordi delle lamelle
				lines.forEach((l, k) => {
					const [x1, y1] = pts[k], [x2, y2] = pts[(k + 1) % n];
					l.setAttribute('x1', x1); l.setAttribute('y1', y1);
					l.setAttribute('x2', x1 + (x2 - x1) * 3); l.setAttribute('y2', y1 + (y2 - y1) * 3);
				});
				ring.style.opacity = (1 - e * e).toFixed(3);
				frame.style.background = 'transparent';
			};
		},
	};

	// ---------- attivazione dall'attributo ----------
	function attach(fig) {
		const type = fig.dataset.reveal;
		const make = REVEALS[type];
		if (!make) return;
		const frame = fig.querySelector('.rk-frame');
		const img = frame.querySelector('img');
		const update = make(frame, img);
		const meter = fig.querySelector('.rk-meter i');
		const state = { p: 0 };
		const render = () => {
			update(state.p);
			if (meter) meter.style.transform = `scaleX(${state.p.toFixed(3)})`;
		};
		const to = gsap.quickTo(state, 'p', { duration: 0.5, ease: 'power2.out', onUpdate: render });
		// p = entrata (dal bordo basso a poco sotto il centro) × uscita (dal terzo alto al bordo alto)
		ScrollTrigger.create({
			trigger: frame,
			start: 'top bottom',
			end: 'bottom top',
			onUpdate: (self) => to(envelope(self, frame)),
			onRefresh: (self) => { state.p = envelope(self, frame); render(); },
		});
		if (!img.complete) img.addEventListener('load', render, { once: true });
		render();
	}
	function envelope(self, frame) {
		const vh = window.innerHeight;
		const r = frame.getBoundingClientRect();
		const enter = clamp01((vh - r.top) / (Math.min(r.height, vh) * 0.9 + vh * 0.12));
		const exit = clamp01(r.bottom / (Math.min(r.height, vh) * 0.55));
		return Math.min(enter, exit);
	}

	document.querySelectorAll('[data-reveal]').forEach(attach);
	window.addEventListener('load', () => ScrollTrigger.refresh());
})();
