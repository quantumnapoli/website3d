/* 134 · Stained Glass Light
   1) Genera una vetrata a piombo in SVG: arco a sesto acuto, rosone, due lancette, tessere triangolari
      con un seme fisso (stesso disegno a ogni caricamento).
   2) Con le stesse tessere costruisce la "proiezione": vetri schiariti, piombi e pietra come fessure d'ombra.
   3) La proiezione vive in due livelli fissi in blend (overlay + screen) e, legata allo scroll,
      scivola, si inclina, si allunga e si sfoca come se il sole attraversasse il cielo. */
(() => {
	gsap.registerPlugin(ScrollTrigger);
	const NS = 'http://www.w3.org/2000/svg';
	const riduci = matchMedia('(prefers-reduced-motion: reduce)').matches;

	// ------------------------------------------------------------ geometria della finestra (viewBox 420×920)
	const VB = { w: 420, h: 920 };
	const ARCO = 'M30,890 L30,330 A360,360 0 0 1 210,18.2 A360,360 0 0 1 390,330 L390,890 Z';
	const ROSA = { x: 210, y: 228, r: 116 };
	// tracciato in pietra: lancette, montante centrale, anello del rosone
	const TRAFORO = [
		'M30,520 A180,180 0 0 1 120,364.1 A180,180 0 0 1 210,520',
		'M210,520 A180,180 0 0 1 300,364.1 A180,180 0 0 1 390,520',
		'M210,520 L210,890',
		'M30,700 L390,700',
	];

	// generatore pseudo-casuale con seme (mulberry32)
	function rng(seed) {
		return () => {
			seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
			let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
			t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
			return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
		};
	}
	const R = rng(1347);

	// famiglie di vetro: tinte della finestra (retroilluminata) e della luce proiettata (più chiare)
	const VETRI = {
		cobalto: { win: ['#1d3c98', '#2851c0', '#3a68dc'], luce: '#6d9bff' },
		rubino: { win: ['#951a29', '#c0283a', '#d8434b'], luce: '#ff6b6b' },
		ambra: { win: ['#d98e1a', '#eeb236', '#f6cf63'], luce: '#ffd25e' },
		smeraldo: { win: ['#186d46', '#24905a', '#35ad70'], luce: '#5be09a' },
		viola: { win: ['#4f2a85', '#6d42a8'], luce: '#b48cff' },
		chiaro: { win: ['#d7cfa9', '#ece2bd'], luce: '#fff2c8' },
	};
	function scegli(pesi) {
		let t = R() * pesi.reduce((s, p) => s + p[1], 0);
		for (const [k, w] of pesi) { if ((t -= w) <= 0) return k; }
		return pesi[0][0];
	}
	// colore di una tessera in base alla posizione: ambra al centro, cobalto ai bordi, accenti sparsi
	function famigliaPer(cx, cy) {
		const d = Math.abs(cx - 210) / 180;
		const fascia = Math.abs(((cy / 92) % 2) - 1); // bande orizzontali lente
		if (d < 0.2 && R() < 0.75) return R() < 0.18 ? 'rubino' : 'ambra';
		if (d > 0.72 && R() < 0.7) return R() < 0.12 ? 'chiaro' : 'cobalto';
		return scegli([['cobalto', 3 + fascia * 2], ['rubino', 2.2], ['smeraldo', 1.8 - fascia], ['ambra', 1.4], ['viola', 0.8], ['chiaro', 0.5]]);
	}

	// ------------------------------------------------------------ tessere
	const tessere = []; // { pts:[[x,y]...], fam, tono }
	(function mosaico() {
		const cols = 10, rows = 25;
		const x0 = 30, x1 = 390, y0 = 14, y1 = 890;
		const cw = (x1 - x0) / cols, ch = (y1 - y0) / rows;
		const V = [];
		for (let j = 0; j <= rows; j++) {
			V[j] = [];
			for (let i = 0; i <= cols; i++) {
				const bordo = i === 0 || i === cols || j === 0 || j === rows;
				const jx = bordo ? 0 : (R() - 0.5) * cw * 0.55;
				const jy = bordo ? 0 : (R() - 0.5) * ch * 0.55;
				V[j][i] = [x0 + i * cw + jx, y0 + j * ch + jy];
			}
		}
		for (let j = 0; j < rows; j++) {
			for (let i = 0; i < cols; i++) {
				const a = V[j][i], b = V[j][i + 1], c = V[j + 1][i + 1], d = V[j + 1][i];
				const cx = (a[0] + c[0]) / 2, cy = (a[1] + c[1]) / 2;
				// il rosone copre le tessere sotto di sé: non servono
				if (Math.hypot(cx - ROSA.x, cy - ROSA.y) < ROSA.r - 22) continue;
				// a volte un quadrilatero intero, più spesso due triangoli con diagonale casuale
				if (R() < 0.18) {
					tessere.push({ pts: [a, b, c, d], fam: famigliaPer(cx, cy), tono: R() });
				} else if (R() < 0.5) {
					tessere.push({ pts: [a, b, c], fam: famigliaPer(cx + 6, cy - 6), tono: R() });
					tessere.push({ pts: [a, c, d], fam: famigliaPer(cx - 6, cy + 6), tono: R() });
				} else {
					tessere.push({ pts: [a, b, d], fam: famigliaPer(cx - 6, cy - 6), tono: R() });
					tessere.push({ pts: [b, c, d], fam: famigliaPer(cx + 6, cy + 6), tono: R() });
				}
			}
		}
	})();

	// rosone: cerchio centrale, anello di 8 settori, anello di 16 settori
	function settore(r0, r1, a0, a1) {
		const p = (r, a) => [ROSA.x + Math.cos(a) * r, ROSA.y + Math.sin(a) * r];
		const n = 6, pts = [];
		for (let k = 0; k <= n; k++) pts.push(p(r1, a0 + (a1 - a0) * (k / n)));
		for (let k = n; k >= 0; k--) pts.push(p(r0, a0 + (a1 - a0) * (k / n)));
		return pts;
	}
	(function rosone() {
		const giro = Math.PI * 2;
		const centro = [];
		for (let k = 0; k < 24; k++) centro.push([ROSA.x + Math.cos((k / 24) * giro) * 30, ROSA.y + Math.sin((k / 24) * giro) * 30]);
		tessere.push({ pts: centro, fam: 'ambra', tono: 0.9 });
		for (let k = 0; k < 8; k++) {
			const a0 = (k / 8) * giro - Math.PI / 2, a1 = ((k + 1) / 8) * giro - Math.PI / 2;
			tessere.push({ pts: settore(30, 76, a0, a1), fam: k % 2 ? 'rubino' : 'cobalto', tono: 0.5 });
		}
		for (let k = 0; k < 16; k++) {
			const a0 = (k / 16) * giro - Math.PI / 2, a1 = ((k + 1) / 16) * giro - Math.PI / 2;
			tessere.push({ pts: settore(76, ROSA.r, a0, a1), fam: ['smeraldo', 'ambra', 'smeraldo', 'cobalto'][k % 4], tono: 0.3 + (k % 2) * 0.4 });
		}
	})();

	const fmt = (n) => Math.round(n * 10) / 10;
	const punti = (pts) => pts.map((p) => fmt(p[0]) + ',' + fmt(p[1])).join(' ');
	// restringe un poligono verso il baricentro (fessure d'ombra fra le tessere proiettate)
	function stringi(pts, d) {
		const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length;
		const cy = pts.reduce((s, p) => s + p[1], 0) / pts.length;
		return pts.map(([x, y]) => {
			const l = Math.hypot(x - cx, y - cy) || 1;
			const k = Math.max(0, l - d) / l;
			return [cx + (x - cx) * k, cy + (y - cy) * k];
		});
	}

	// ------------------------------------------------------------ SVG della finestra
	function svgFinestra() {
		const polys = tessere.map((t) => {
			const tinte = VETRI[t.fam].win;
			return `<polygon points="${punti(t.pts)}" fill="${tinte[Math.floor(t.tono * tinte.length) % tinte.length]}"/>`;
		}).join('');
		const traforo = TRAFORO.map((d) => `<path d="${d}"/>`).join('');
		return `<svg viewBox="0 0 ${VB.w} ${VB.h}" xmlns="${NS}">
			<defs>
				<clipPath id="sg-arco"><path d="${ARCO}"/></clipPath>
				<filter id="sg-vetro" x="0" y="0" width="100%" height="100%">
					<feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="3" seed="11" result="n"/>
					<feColorMatrix in="n" type="matrix" values="0.7 0 0 0 0.5  0.7 0 0 0 0.5  0.7 0 0 0 0.5  0 0 0 0 1" result="m"/>
					<feBlend in="SourceGraphic" in2="m" mode="multiply" result="b"/>
					<feComposite in="b" in2="SourceGraphic" operator="in"/>
				</filter>
				<radialGradient id="sg-sole">
					<stop offset="0" stop-color="#fff6dc" stop-opacity="0.75"/>
					<stop offset="0.45" stop-color="#ffe6b0" stop-opacity="0.22"/>
					<stop offset="1" stop-color="#ffe6b0" stop-opacity="0"/>
				</radialGradient>
			</defs>
			<path d="${ARCO}" fill="#0f0c09"/>
			<g clip-path="url(#sg-arco)">
				<g filter="url(#sg-vetro)">${polys}</g>
				<g fill="none" stroke="#15110d" stroke-width="2.6" stroke-linejoin="round">${tessere.map((t) => `<polygon points="${punti(t.pts)}"/>`).join('')}</g>
				<circle class="sg-sole" cx="90" cy="140" r="210" fill="url(#sg-sole)" style="mix-blend-mode:screen"/>
				<g fill="none" stroke="#2a231c" stroke-width="10" stroke-linecap="round">${traforo}<circle cx="${ROSA.x}" cy="${ROSA.y}" r="${ROSA.r}"/><circle cx="${ROSA.x}" cy="${ROSA.y}" r="76" stroke-width="5"/></g>
			</g>
			<path d="${ARCO}" fill="none" stroke="#2f2820" stroke-width="16"/>
			<path d="${ARCO}" fill="none" stroke="#4a4034" stroke-width="2" transform="translate(0,-1)" opacity="0.7"/>
			<rect x="14" y="886" width="392" height="22" rx="3" fill="#2f2820"/>
			<rect x="14" y="886" width="392" height="2" fill="#4a4034"/>
		</svg>`;
	}

	// ------------------------------------------------------------ SVG della luce proiettata
	let nProj = 0;
	function svgLuce(gap) {
		const id = 'sg-p' + (nProj++);
		const polys = tessere.map((t) => `<polygon points="${punti(stringi(t.pts, gap))}" fill="${VETRI[t.fam].luce}"/>`).join('');
		const ombre = TRAFORO.map((d) => `<path d="${d}"/>`).join('');
		return `<svg viewBox="0 0 ${VB.w} ${VB.h}" xmlns="${NS}" preserveAspectRatio="none">
			<defs>
				<clipPath id="${id}c"><path d="${ARCO}"/></clipPath>
				<mask id="${id}m" maskUnits="userSpaceOnUse" x="0" y="0" width="${VB.w}" height="${VB.h}">
					<rect width="${VB.w}" height="${VB.h}" fill="#fff"/>
					<g fill="none" stroke="#000" stroke-width="12">${ombre}<circle cx="${ROSA.x}" cy="${ROSA.y}" r="${ROSA.r}"/></g>
				</mask>
			</defs>
			<g clip-path="url(#${id}c)" mask="url(#${id}m)">${polys}</g>
		</svg>`;
	}

	document.querySelector('.window').innerHTML = svgFinestra();
	document.querySelectorAll('.light__layer--sharp, .light__layer--soft').forEach((el) => { el.innerHTML = svgLuce(1.8); });
	document.querySelector('.light__layer--glow').innerHTML = svgLuce(0);

	// ------------------------------------------------------------ scroll: il sole si muove
	const lenis = new Lenis({ lerp: 0.09 });
	lenis.on('scroll', ScrollTrigger.update);
	gsap.ticker.add((t) => lenis.raf(t * 1000));
	gsap.ticker.lagSmoothing(0);

	const patches = gsap.utils.toArray('.light__patch');
	const sharp = document.querySelector('.light__layer--sharp');
	const soft = document.querySelector('.light__layer--soft');
	const glow = document.querySelector('.light__layer--glow');
	const warm = document.querySelector('.light__warm');
	const sole = document.querySelector('.sg-sole');
	const orologio = document.querySelector('.clock__time');
	const lights = gsap.utils.toArray('.light');

	// tre momenti della giornata: posizione (frazioni di viewport), deformazione e morbidezza
	const MOMENTI = {
		desktop: [
			{ cx: 0.6, y: 0.04, skewX: -16, sx: 0.92, sy: 0.6, rot: -4 },
			{ cx: 0.67, y: 0.14, skewX: -2, sx: 1, sy: 0.46, rot: 0 },
			{ cx: 0.7, y: 0.0, skewX: 30, sx: 0.82, sy: 0.95, rot: 6 },
		],
		mobile: [
			{ cx: 0.44, y: 0.06, skewX: -14, sx: 0.95, sy: 0.6, rot: -4 },
			{ cx: 0.52, y: 0.16, skewX: -2, sx: 1, sy: 0.5, rot: 0 },
			{ cx: 0.62, y: 0.02, skewX: 28, sx: 0.82, sy: 0.9, rot: 6 },
		],
	};

	let tl;
	function costruisci() {
		if (tl) { tl.scrollTrigger.kill(); tl.kill(); }
		const W = innerWidth, H = innerHeight;
		const mobile = W <= 860;
		const pw = mobile ? W * 0.8 : Math.min(W * 0.34, 500);
		document.documentElement.style.setProperty('--pw', pw + 'px');
		// la luce cade solo sulla pagina, non sulla parete della finestra
		const muro = document.querySelector('.wall').getBoundingClientRect();
		document.documentElement.style.setProperty('--clip-l', mobile ? '0px' : muro.right + 'px');
		const M = MOMENTI[mobile ? 'mobile' : 'desktop'];
		const stato = (m) => ({ x: m.cx * W - pw / 2, y: m.y * H, skewX: m.skewX, scaleX: m.sx, scaleY: m.sy, rotation: m.rot });

		gsap.set(patches, stato(M[0]));
		gsap.set(sharp, { opacity: 0.95 });
		gsap.set(soft, { opacity: 0.08 });
		gsap.set(warm, { opacity: 0 });
		gsap.set(glow, { opacity: 0.3 });

		tl = gsap.timeline({
			defaults: { ease: 'sine.inOut', duration: 1 },
			scrollTrigger: {
				trigger: mobile ? '.floor' : document.body,
				start: mobile ? 'top 70%' : 'top top',
				end: mobile ? 'bottom bottom' : 'bottom bottom',
				scrub: riduci ? true : 0.8,
				onUpdate(self) {
					// ore 09:00 → 19:30
					const min = 9 * 60 + self.progress * 630;
					const hh = String(Math.floor(min / 60)).padStart(2, '0');
					const mm = String(Math.floor((min % 60) / 10) * 10).padStart(2, '0');
					orologio.textContent = hh + ':' + mm;
				},
			},
		});
		tl.to(patches, stato(M[1]), 0)
			.to(patches, stato(M[2]), 1)
			.to(sharp, { opacity: 0.8, duration: 1 }, 0)
			.to(soft, { opacity: 0.3, duration: 1 }, 0)
			.to(sharp, { opacity: 0.1, duration: 1 }, 1)
			.to(soft, { opacity: 0.95, duration: 1 }, 1)
			.to(glow, { opacity: 0.42, duration: 2 }, 0)
			.to(warm, { opacity: 0.7, duration: 1, ease: 'power1.in' }, 1)
			.fromTo(sole, { attr: { cx: 70, cy: 120 } }, { attr: { cx: 350, cy: 300 }, duration: 2, ease: 'none' }, 0);

		// su mobile la luce si accende quando la pagina arriva sotto la vetrata
		gsap.set(lights, { opacity: mobile ? 0 : 1 });
		if (mobile) {
			tl.add(gsap.fromTo(lights, { opacity: 0 }, { opacity: 1, duration: 0.25, ease: 'none' }), 0);
		}
	}
	costruisci();

	// su mobile la parete sta sopra la pagina: la luce comincia dal bordo superiore del testo
	const floor = document.querySelector('.floor');
	const radice = document.documentElement.style;
	function ritaglia() {
		if (innerWidth > 860) return radice.setProperty('--clip-t', '0px');
		radice.setProperty('--clip-t', Math.max(0, floor.getBoundingClientRect().top) + 'px');
	}
	ScrollTrigger.create({ start: 0, end: 'max', onUpdate: ritaglia, onRefresh: ritaglia });

	let tResize;
	addEventListener('resize', () => {
		clearTimeout(tResize);
		tResize = setTimeout(() => { costruisci(); ScrollTrigger.refresh(); }, 150);
	});

	// entrata: la vetrata si accende
	if (!riduci) {
		gsap.from('.window', { opacity: 0, scale: 0.97, duration: 1.6, ease: 'power2.out' });
		if (innerWidth > 860) gsap.from(lights, { opacity: 0, duration: 2, delay: 0.4, ease: 'power1.out' });
		gsap.from('.intro > *', { y: 24, opacity: 0, duration: 1, stagger: 0.1, ease: 'power3.out', delay: 0.2 });
	}
})();
