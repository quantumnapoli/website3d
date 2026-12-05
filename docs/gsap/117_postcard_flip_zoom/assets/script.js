// 117 · Postcard Flip Zoom
// La nota a mano usa un piccolo alfabeto corsivo disegnato qui (tracciati SVG a tratto unico):
// ogni parola diventa un solo tracciato e lo scroll ne rivela la lunghezza con stroke-dashoffset,
// a velocità di penna costante. Poi la cartolina si gira e cresce fino a misurare esattamente
// la finestra: a fine pin la foto è a tutto schermo, a rotazione 180° e senza scala.
gsap.registerPlugin(ScrollTrigger);

// tutto in un blocco: lenis.min.js dichiara variabili globali di una lettera
(() => {
	const riduci = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

	/* ---------- Lenis: una sola istanza sincronizzata col ticker GSAP ---------- */
	const lenis = new Lenis({ lerp: 0.1 });
	window.__lenis = lenis;
	lenis.on('scroll', ScrollTrigger.update);
	gsap.ticker.add((t) => lenis.raf(t * 1000));
	gsap.ticker.lagSmoothing(0);

	/* ---------- alfabeto corsivo ----------
	   Coordinate: linea di base y = 0, altezza della x = 10 (verso l'alto è negativo).
	   p = tratto principale (si attacca alla lettera precedente), x = tratti secondari
	   (puntini, tagli, accenti), w = avanzamento, stacca = la penna si solleva prima. */
	const G = {
		a: { p: 'M0,0 C3,-2 6,-6 8,-9 C6,-11 1,-10 1,-4 C1,0 6,0 8,-5 L8.3,-10 L8.3,-1.5 Q8.6,0 11,-1', w: 11 },
		c: { p: 'M0,0 C1.5,-4 3,-8 5,-9.8 C6.2,-10.6 7.4,-9.8 6.6,-9 C4.5,-10.6 -0.5,-9 0,-4.5 C0.4,-0.5 5,0.2 8.5,-1.5', w: 8.5 },
		d: { p: 'M0,0 C3,-2 6,-6 8,-9 C6,-11 1,-10 1,-4 C1,0 6,0 8,-5 L8.5,-20 L8.5,-1.5 Q8.8,0 11,-1', w: 11 },
		e: { p: 'M0,0 C4,-2 8,-4 7.5,-7.5 C7,-10.5 2.5,-10 2,-6 C1.5,-1.5 5,0.5 9,-1.5', w: 9 },
		f: { p: 'M0,0 C3,-4 7,-12 7,-17 C7,-20.5 3,-20.5 3.5,-16 L4,8 C4,10 6.5,9.5 6,6.5 C5.5,3 4,0 9,-1.5', w: 9 },
		i: { p: 'M0,0 C2,-3 4,-7 5,-10 L5,-1.5 Q5.2,0 7.5,-1', x: ['M5.6,-14.6 L5.9,-15'], w: 7.5 },
		l: { p: 'M0,0 C3,-4 7,-12 7,-17 C7,-20.5 3,-20.5 3.5,-16 L3.5,-2 Q4,0 7,-1', w: 7 },
		m: { p: 'M0,0 C1,-4 2,-8 2.5,-10 L2.5,0 C3,-7 4.5,-10 6,-10 C7.5,-10 8,-8.5 8,-7 L8,0 C8.5,-7 10,-10 11.5,-10 C13,-10 13.5,-8.5 13.5,-7 L13.5,-1.5 Q13.7,0 16,-1', w: 16 },
		n: { p: 'M0,0 C1,-4 2,-8 2.5,-10 L2.5,0 C3,-7 4.5,-10 6,-10 C7.5,-10 8,-8.5 8,-7 L8,-1.5 Q8.2,0 10.5,-1', w: 10.5 },
		o: { p: 'M0,0 C2,-3 4,-7 5.5,-10 C2.5,-10.2 0.8,-7 1.2,-4 C1.6,0 7.5,0 8,-5 C8.3,-8.5 6.5,-10.3 5,-10 C6.5,-9 8.5,-8.8 10.5,-9', w: 10.5 },
		p: { p: 'M0,0 C1,-4 2,-7 2.5,-10 L2.5,9 L2.6,-6 C4,-10 8.5,-10.5 8.5,-5.5 C8.5,-1 4.5,0.5 2.8,-2.2 C5,-0.5 8,0 10.5,-1', w: 10.5 },
		q: { p: 'M0,0 C3,-2 6,-6 8,-9 C6,-11 1,-10 1,-4 C1,0 6,0 8,-5 L8.3,-10 L8.3,8 C8.3,10 11,8 10,5 C9,2 9,0 11.5,-1', w: 11.5 },
		r: { p: 'M0,0 C1.5,-4 2.5,-7.5 3,-10.5 L4.2,-8.8 C5,-8.5 6,-9 6.6,-9.8 L6.2,-1.5 Q6.4,0 9,-1', w: 9 },
		s: { p: 'M0,0 C2,-4 3.5,-7 4.5,-10.5 C5.5,-7 8.5,-5 7.5,-2 C6.5,0.5 2.5,0.3 2,-1.5 C4,0 7,0 9.5,-1', w: 9.5 },
		t: { p: 'M0,0 C2,-4 4,-10 5,-16 L5,-1.5 Q5.2,0 8,-1', x: ['M2,-10 L8.5,-10.5'], w: 8 },
		u: { p: 'M0,0 C1,-4 2,-7 2.5,-10 L2.5,-3 C2.5,0 7,0 8,-4 L8,-10 L8,-1.5 Q8.2,0 10.5,-1', w: 10.5 },
		'è': { p: 'M0,0 C4,-2 8,-4 7.5,-7.5 C7,-10.5 2.5,-10 2,-6 C1.5,-1.5 5,0.5 9,-1.5', x: ['M3.6,-15.6 L6.2,-12.6'], w: 9 },
		C: { p: 'M14,-17 C12,-21 3,-20 2,-12 C1,-4 6,0.5 11,-1.5', w: 12, stacca: true },
		A: { p: 'M0,0 C4,-6 7,-14 9,-20 L12,-1 Q12.5,0 14.5,-1', x: ['M4.5,-8 L11.5,-9'], w: 14.5, stacca: true },
		L: { p: 'M2,-17 C3,-20.5 7.5,-20.5 6.4,-16 L5,-3 C4.6,-0.5 2,0.5 1.5,-1 C1,-2.6 4,-1.5 6,-0.8 C8,-0.2 10,-0.6 12,-1.5', w: 12.5, stacca: true },
		',': { p: 'M1.5,-1 Q1.5,1 0,3', w: 4, stacca: true },
		'.': { p: 'M1,-0.8 L1.25,-1.1', w: 4, stacca: true },
		'!': { p: 'M3.4,-18 L2.2,-5.5', x: ['M1.6,-0.9 L1.8,-1.1'], w: 5, stacca: true },
	};
	const SPAZIO = 5;

	// sposta di (dx, dy) tutte le coppie di coordinate assolute di un tracciato M/L/C/Q
	function sposta(d, dx, dy, primoInL) {
		let i = 0;
		let out = d.replace(/(-?\d*\.?\d+),(-?\d*\.?\d+)/g, (_, x, y) => `${(+x + dx).toFixed(2)},${(+y + dy).toFixed(2)}`);
		if (primoInL) out = out.replace(/^M/, 'L');
		void i;
		return out;
	}

	// compone righe di testo in tracciati: un tracciato per parola + i tratti secondari
	function scrivi(svg, righe, interlinea, spessore) {
		const NS = 'http://www.w3.org/2000/svg';
		const g = document.createElementNS(NS, 'g');
		g.setAttribute('transform', 'skewX(-13)');
		svg.appendChild(g);
		const tratti = [];
		let maxX = 0;
		righe.forEach((riga, r) => {
			const y = 20 + r * interlinea;
			let x = riga.rientro || 0;
			for (const parola of riga.t.split(' ')) {
				let d = '';
				const secondari = [];
				for (const ch of parola) {
					const gl = G[ch];
					if (!gl) continue;
					const attacca = d !== '' && !gl.stacca;
					d += (d ? ' ' : '') + sposta(gl.p, x, y, attacca);
					if (gl.x) gl.x.forEach((s) => secondari.push(sposta(s, x, y, false)));
					x += gl.w;
				}
				for (const dd of [d, ...secondari]) {
					const p = document.createElementNS(NS, 'path');
					p.setAttribute('d', dd);
					p.setAttribute('stroke-width', spessore);
					g.appendChild(p);
					tratti.push(p);
				}
				maxX = Math.max(maxX, x);
				x += SPAZIO;
			}
		});
		// riquadro: tiene conto dell'inclinazione e di ascendenti/discendenti
		const h = 20 + (righe.length - 1) * interlinea + 12;
		const sk = Math.tan(13 * Math.PI / 180);
		svg.setAttribute('viewBox', `${(-sk * h - 4).toFixed(1)} -2 ${(maxX + sk * h + 12).toFixed(1)} ${h + 2}`);
		return tratti;
	}

	const nota = scrivi(document.querySelector('.back__msg .note'), [
		{ t: 'Cara Ada,' },
		{ t: 'qui il mare è', rientro: 8 },
		{ t: 'calmo e la luce' },
		{ t: 'resta fino a sera.' },
		{ t: 'A presto, L.', rientro: 46 },
	], 31, 1.45);
	const indirizzo = scrivi(document.querySelector('.note--addr'), [{ t: 'per Ada' }], 30, 1.6);

	// lunghezze per scrivere a velocità costante
	function prepara(tratti) {
		let tot = 0;
		const lista = tratti.map((p) => {
			const len = p.getTotalLength() + 0.5;
			p.style.strokeDasharray = `${len} ${len}`;
			p.style.strokeDashoffset = len;
			p.style.visibility = 'hidden';
			const item = { p, len, da: tot, ultimo: -1 };
			tot += len;
			return item;
		});
		return { lista, tot };
	}
	const scritta = prepara(nota);
	const scrittaAddr = prepara(indirizzo);
	function traccia(s, quota) {
		const fatto = quota * s.tot;
		for (const it of s.lista) {
			const v = Math.max(0, Math.min(it.len, fatto - it.da));
			if (v !== it.ultimo) {
				it.p.style.strokeDashoffset = (it.len - v).toFixed(2);
				// con il tratto ancora a zero la punta tonda lascerebbe un puntino
				it.p.style.visibility = v > 0 ? 'visible' : 'hidden';
				it.ultimo = v;
			}
		}
	}

	/* ---------- francobollo e timbro (disegnati qui) ---------- */
	{
		const st = document.querySelector('.stamp');
		let bordo = '';
		for (let i = 0; i <= 10; i++) bordo += `<circle cx="${i * 10}" cy="0" r="3.2"/><circle cx="${i * 10}" cy="120" r="3.2"/>`;
		for (let i = 0; i <= 12; i++) bordo += `<circle cx="0" cy="${i * 10}" r="3.2"/><circle cx="100" cy="${i * 10}" r="3.2"/>`;
		st.innerHTML = `
			<defs><mask id="dentelli"><rect width="100" height="120" fill="#fff"/><g fill="#000">${bordo}</g></mask></defs>
			<g mask="url(#dentelli)">
				<rect width="100" height="120" fill="#fbf8f1"/>
				<rect x="10" y="10" width="80" height="84" fill="#7fb0d6"/>
				<circle cx="68" cy="34" r="10" fill="#f3c46a"/>
				<path d="M10,94 L10,70 L34,44 L50,60 L64,48 L90,74 L90,94 Z" fill="#3f6b5c"/>
				<path d="M34,44 L41,52 L37,51 L33,55 L28,50 Z" fill="#f4f1ea"/>
				<path d="M10,94 L10,84 C30,78 60,86 90,80 L90,94 Z" fill="#c9a865"/>
				<text x="50" y="109" text-anchor="middle" font-family="ui-monospace, Menlo, monospace" font-size="9" letter-spacing="2" fill="#7a3d2c">POSTA</text>
			</g>`;
		const pm = document.querySelector('.postmark');
		let onde = '';
		for (let i = 0; i < 4; i++) {
			const y = 34 + i * 10;
			onde += `<path d="M66,${y} q8,-5 16,0 t16,0 t16,0 t16,0 t16,0" />`;
		}
		pm.innerHTML = `
			<g fill="none" stroke="var(--timbro)" stroke-width="2.2">
				<circle cx="34" cy="50" r="30"/><circle cx="34" cy="50" r="21"/>
				${onde}
			</g>
			<defs><path id="giro" d="M34,50 m-25.5,0 a25.5,25.5 0 1,1 51,0 a25.5,25.5 0 1,1 -51,0"/></defs>
			<text font-family="ui-monospace, Menlo, monospace" font-size="7" letter-spacing="1.6" fill="var(--timbro)"><textPath href="#giro">POSTA · IN VIAGGIO · POSTA ·</textPath></text>
			<text x="34" y="54" text-anchor="middle" font-family="ui-monospace, Menlo, monospace" font-size="10" font-weight="700" fill="var(--timbro)">12·7</text>`;
	}

	/* ---------- misure ---------- */
	const root = document.documentElement;
	const pin = document.querySelector('.pin');
	const card = document.querySelector('.card');
	const titolo = document.querySelector('.front__title');
	let VW = 1, VH = 1, CW = 1, CH = 1, verticale = false;
	function resize() {
		VW = pin.clientWidth; VH = pin.clientHeight;
		verticale = VW / VH < 0.9;
		root.classList.toggle('is-portrait', verticale);
		if (verticale) {
			// cartolina verticale 2:3
			CW = Math.min(VW * 0.84, VH * 0.7 / 1.5);
			CH = CW * 1.5;
		} else {
			CW = Math.min(VW * 0.62, VH * 0.66 * 1.5);
			CH = CW / 1.5;
		}
		root.style.setProperty('--cw', CW.toFixed(1) + 'px');
		root.style.setProperty('--ch', CH.toFixed(1) + 'px');
		ultimo = -1;
	}

	/* ---------- scroll ---------- */
	const st = { p: 0 };
	gsap.to(st, {
		p: 1,
		ease: 'none',
		scrollTrigger: {
			trigger: pin,
			start: 'top top',
			end: () => '+=' + Math.round(window.innerHeight * 3),
			pin: true,
			scrub: 0.7,
			invalidateOnRefresh: true,
		},
	});

	const clamp = gsap.utils.clamp;
	const seg = (p, a, b) => clamp(0, 1, (p - a) / (b - a));
	const eIO = gsap.parseEase('power2.inOut');
	const eCresce = gsap.parseEase('power3.in');
	const eGira = gsap.parseEase('power2.inOut');
	const eOut = gsap.parseEase('power2.out');

	let ultimo = -1;
	function frame() {
		const p = st.p;
		if (p === ultimo) return;
		ultimo = p;

		// 1) la cartolina si raddrizza dal tavolo
		const entra = eOut(seg(p, 0, 0.1));
		// 2) scrittura della nota, poi del destinatario
		traccia(scritta, riduci ? seg(p, 0.05, 0.1) : seg(p, 0.06, 0.5));
		traccia(scrittaAddr, seg(p, 0.5, 0.56));
		// 3) giro e crescita: a 1 la cartolina misura esattamente la finestra
		const g = seg(p, 0.6, 0.94);
		const giro = eGira(g);
		const cresce = eCresce(g);
		const w = CW + (VW - CW) * cresce;
		const h = CH + (VH - CH) * cresce;
		card.style.width = w.toFixed(2) + 'px';
		card.style.height = h.toFixed(2) + 'px';
		// il retro resta impaginato e si scala in blocco (sparisce a metà giro)
		root.style.setProperty('--bs', Math.min(w / CW, h / CH).toFixed(4));

		const rotY = 180 * giro;
		const solleva = Math.sin(Math.PI * g) * Math.min(VW, VH) * 0.12; // si alza verso chi guarda a metà giro
		const rx = (1 - entra) * 14 + Math.sin(Math.PI * g) * 4;
		const rz = (1 - entra) * -4 + (1 - giro) * -1.5 * entra;
		const ty = (1 - entra) * 30;
		card.style.transform = g >= 1
			? 'translate(-50%, -50%) rotateY(180deg)'
			: `translate(-50%, -50%) translate3d(0, ${ty.toFixed(1)}px, ${solleva.toFixed(1)}px) rotateX(${rx.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) rotateZ(${rz.toFixed(2)}deg)`;

		// 4) titolo sulla foto
		const tt = seg(p, 0.92, 0.99);
		titolo.style.opacity = tt.toFixed(3);
		titolo.style.transform = `translateY(${((1 - tt) * 24).toFixed(1)}px)`;
	}

	resize();
	window.addEventListener('resize', resize);
	gsap.ticker.add(frame);
})();
