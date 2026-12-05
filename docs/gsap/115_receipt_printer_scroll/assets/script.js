// 115 · Receipt Printer Scroll
// La striscia di carta è una catena di segmenti CSS 3D annidati (ognuno ruota rispetto al
// precedente). Lo scontrino è disegnato una sola volta su canvas e ogni segmento ne mostra la
// fetta che gli compete: man mano che la stampa avanza le fette scorrono lungo la curva,
// come carta vera che esce dalla fessura.
// tutto in un blocco: lenis.min.js dichiara variabili globali di una lettera (k, W, …)
(() => {
	gsap.registerPlugin(ScrollTrigger);

	const riduci = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

	/* ---------- Lenis: una sola istanza sincronizzata col ticker GSAP ---------- */
	const lenis = new Lenis({ lerp: 0.1 });
	window.__lenis = lenis;
	lenis.on('scroll', ScrollTrigger.update);
	gsap.ticker.add((t) => lenis.raf(t * 1000));
	gsap.ticker.lagSmoothing(0);

	/* ---------- contenuto dello scontrino (bottega e prezzi di esempio) ---------- */
	const RIGHE = [
		{ t: 'BOTTEGA ESEMPIO', c: 1, big: 1 },
		{ t: 'pane · caffè · dispensa', c: 1 },
		{ t: 'via Immaginaria 0 · Città', c: 1 },
		{ sep: 1 },
		{ t: 'SCONTRINO DI PROVA', c: 1, b: 1 },
		{ t: 'giovedì', r: 'ore 9:41' },
		{ sep: 1 },
		{ t: 'Pane di segale 0,5 kg', r: '2,40' },
		{ t: 'Caffè in grani 250 g', r: '6,90' },
		{ t: 'Marmellata di fichi', r: '4,20' },
		{ t: 'Burro di malga', r: '3,10' },
		{ t: 'Biscotti al burro', r: '3,80' },
		{ t: 'Miele millefiori', r: '5,60' },
		{ sep: 1 },
		{ t: 'TOTALE EUR', r: '26,00', b: 1, big: 1 },
		{ t: 'Contanti', r: '30,00' },
		{ t: 'Resto', r: '4,00' },
		{ sep: 1 },
		{ t: 'Prezzi di esempio,', c: 1 },
		{ t: 'documento non fiscale.', c: 1 },
		{ t: 'Grazie e a presto!', c: 1, b: 1 },
		{ bar: 1 },
	];

	const LARGH = 300;  // larghezza della carta (unità della scena)
	const RIGA = 24;    // altezza di una riga
	const PAD = 26;
	const SEGH = 18;    // altezza di un segmento della catena
	const DENTE = 7;    // altezza dei denti della perforazione

	// posa finale sul bancone (unità della scena, relative alla fessura)
	// (su schermi stretti si adagia più in profondità, per restare nell'inquadratura)
	const POSA_LARGA = { x: -170, y: 129, z: 300, ry: -64, rx: 90 };
	const POSA_STRETTA = { x: -95, y: 129, z: 470, ry: -40, rx: 90 };
	let POSA = POSA_LARGA;

	function disegnaScontrino() {
		const S = 3; // risoluzione del canvas
		let h = PAD + DENTE;
		for (const r of RIGHE) h += r.bar ? 70 : r.sep ? RIGA * 0.8 : r.big ? RIGA * 1.25 : RIGA;
		h += PAD + DENTE;
		const c = document.createElement('canvas');
		c.width = LARGH * S; c.height = Math.ceil(h * S);
		const g = c.getContext('2d');
		g.scale(S, S);

		// carta con bordo seghettato in alto (strappo precedente) e in basso (perforazione)
		const zig = (y, dir) => {
			const n = 30, w = LARGH / n;
			for (let i = 0; i <= n; i++) g.lineTo(i * w, y + (i % 2 ? dir * DENTE : 0));
		};
		g.beginPath();
		g.moveTo(0, DENTE);
		zig(DENTE, -1);
		g.lineTo(LARGH, h - DENTE);
		const n = 30, w = LARGH / n;
		for (let i = n; i >= 0; i--) g.lineTo(i * w, h - DENTE + (i % 2 ? DENTE : 0));
		g.closePath();
		const carta = g.createLinearGradient(0, 0, LARGH, 0);
		carta.addColorStop(0, '#efece4'); carta.addColorStop(0.5, '#fbfaf6'); carta.addColorStop(1, '#eeebe3');
		g.fillStyle = carta;
		g.fill();

		// stampa termica: grigio scuro con piccole variazioni di intensità
		const mono = '"SF Mono", Menlo, Consolas, "DejaVu Sans Mono", "Liberation Mono", monospace';
		let y = PAD + DENTE;
		const testo = [];
		for (const r of RIGHE) {
			const alt = r.bar ? 70 : r.sep ? RIGA * 0.8 : r.big ? RIGA * 1.25 : RIGA;
			const base = y + alt * 0.68;
			g.fillStyle = `rgba(38,36,40,${0.82 + Math.random() * 0.14})`;
			if (r.sep) {
				g.font = `400 12px ${mono}`;
				g.textAlign = 'center';
				g.fillText('- - - - - - - - - - - - - - - - - -', LARGH / 2, base - 2);
				testo.push('------------------------------');
			} else if (r.bar) {
				let x = 40;
				while (x < LARGH - 40) {
					const bw = 1 + Math.floor(Math.random() * 3);
					g.fillRect(x, y + 14, bw, 40);
					x += bw + 1 + Math.floor(Math.random() * 3);
				}
			} else {
				g.font = `${r.b ? 700 : 400} ${r.big ? 16 : 13}px ${mono}`;
				if (r.c) { g.textAlign = 'center'; g.fillText(r.t, LARGH / 2, base); }
				else { g.textAlign = 'left'; g.fillText(r.t, 22, base); }
				if (r.r) { g.textAlign = 'right'; g.fillText(r.r, LARGH - 22, base); }
				testo.push(r.r ? `${r.t}  ${r.r}` : r.t);
			}
			y += alt;
		}
		document.querySelector('.scontrino-testo').textContent = testo.join('\n');
		return { url: c.toDataURL('image/png'), h };
	}
	const scontrino = disegnaScontrino();
	const LTOT = scontrino.h; // lunghezza totale della striscia

	/* ---------- catena di segmenti ---------- */
	const paper = document.querySelector('.paper');
	const NSEG = Math.ceil(LTOT / SEGH) + 1;
	const segs = [];
	{
		let parent = paper;
		for (let i = 0; i < NSEG; i++) {
			const s = document.createElement('div');
			s.className = 'seg';
			s.style.height = SEGH + 'px';
			const win = document.createElement('div');
			win.className = 'win';
			const img = document.createElement('img');
			img.src = scontrino.url;
			img.alt = '';
			img.style.height = LTOT + 'px';
			const ombra = document.createElement('i');
			win.append(img, ombra);
			// retro della carta: bianco, visibile quando la curva supera la verticale
			const retro = document.createElement('div');
			retro.className = 'retro';
			s.append(win, retro);
			parent.appendChild(s);
			segs.push({ el: s, img, ombra, vis: true });
			parent = s;
		}
	}

	/* ---------- scala della scena ---------- */
	const pin = document.querySelector('.pin');
	const stage = document.querySelector('.stage');
	const world = document.querySelector('.world');
	const led = document.querySelector('.led');
	const landing = document.querySelector('.counter__landing');
	landing.style.height = LTOT + 'px';
	const stato = document.querySelector('.side__state');
	const nRiga = document.querySelector('.side__riga');
	document.querySelector('.side__tot').textContent = String(RIGHE.length).padStart(2, '0');

	let scala = 1;
	let stretto = false;
	let oyBase = 0;
	function resize() {
		const W = pin.clientWidth, H = pin.clientHeight;
		scala = Math.min(W / 560, H / 1000);
		if (W > 760) scala = Math.min(W / 900, H / 1000);
		POSA = W > 760 ? POSA_LARGA : POSA_STRETTA;
		// la scena è più bassa del centro: c'è spazio sopra per la carta
		const oy = H * 0.5 + 40 * scala;
		stretto = W <= 760;
		oyBase = oy;
		world.style.top = oy + 'px';
		// vista leggermente di tre quarti: la curva della carta si legge di profilo
		world.style.transform = `scale(${scala.toFixed(4)}) rotateY(-24deg)`;
		// occhio all'altezza di metà striscia: la parte che si incurva mostra il lato stampato
		stage.style.perspectiveOrigin = `50% ${(oy - 170 * scala).toFixed(1)}px`;
	}
	window.addEventListener('resize', resize);
	resize();

	/* ---------- scroll ---------- */
	const st = { p: 0 };
	const vel = { v: 0 };
	const velTo = gsap.quickTo(vel, 'v', { duration: 0.5, ease: 'power2.out' });
	gsap.to(st, {
		p: 1,
		ease: 'none',
		scrollTrigger: {
			trigger: pin,
			start: 'top top',
			end: () => '+=' + Math.round(window.innerHeight * 3),
			pin: true,
			scrub: 0.8,
			invalidateOnRefresh: true,
			onUpdate: (self) => velTo(gsap.utils.clamp(-1, 1, self.getVelocity() / 2200)),
		},
	});

	const clamp = gsap.utils.clamp;
	const seg = (p, a, b) => clamp(0, 1, (p - a) / (b - a));
	const lerp = (a, b, t) => a + (b - a) * t;
	const smooth = (t) => t * t * (3 - 2 * t);
	const eIn = gsap.parseEase('power2.in');
	const eOut = gsap.parseEase('power2.out');
	const eAvanti = gsap.parseEase('power4.out');
	const eIO = gsap.parseEase('power2.inOut');
	const D2R = Math.PI / 180;


	let tempo = 0;
	function frame(time, dt) {
		tempo += (dt || 16) / 1000;
		const p = st.p;

		// stampa: avanza a scatti di una riga, con una breve pausa tra una riga e l'altra
		const grezzo = seg(p, 0.05, 0.78) * LTOT;
		const r = Math.floor(grezzo / RIGA);
		const fr = grezzo / RIGA - r;
		const L = Math.min(LTOT, r * RIGA + RIGA * smooth(clamp(0, 1, (fr - 0.3) / 0.7)));
		const stampa = L > 0 && L < LTOT;

		// strappo e caduta
		const tStrappo = seg(p, 0.8, 0.86);
		const tCad = seg(p, 0.85, 0.98);

		// curvatura: densità crescente verso l'estremità libera (in tutto ~112° a fine stampa)
		const B = 112 * Math.pow(L / LTOT, 1.4) * (1 - eIO(tCad)) * (1 - tStrappo * 0.2);
		const Lc = Math.max(L, SEGH);
		const sventola = riduci ? 0 : Math.abs(vel.v) * 9 * (1 - tCad);
		const spinta = riduci ? 0 : vel.v * 10 * (1 - tCad);

		for (let i = 0; i < NSEG; i++) {
			const s = segs[i];
			const inizio = i * SEGH;
			const vis = inizio < L;
			if (vis !== s.vis) { s.el.style.visibility = vis ? 'visible' : 'hidden'; s.vis = vis; }
			if (!vis) continue;
			const u = (i + 0.5) * SEGH / Lc; // 0 alla fessura, 1 all'estremità
			let a = -(2 * B * (i + 0.5) * SEGH * SEGH) / (Lc * Lc);
			if (i === 0) a += -4 * (1 - tCad); // lieve inclinazione in uscita
			a += -sventola * Math.sin(tempo * 7.5 - i * 0.42) * u * 0.9;
			a += -spinta * u * u * 0.35;
			// adagiata sul bancone: l'ultimo tratto resta un po' arricciato
			if (tCad > 0) a += -1.6 * eIO(tCad) * Math.max(0, u - 0.82) / 0.18;
			s.el.style.transform = `rotateX(${a.toFixed(3)}deg)`;
			// fetta di scontrino: il segmento i mostra [L-(i+1)h, L-ih]
			s.img.style.transform = `translate3d(0, ${(-(L - (i + 1) * SEGH)).toFixed(2)}px, 0)`;
			// ombreggiatura: più scura dove la carta si gira verso il basso
			s.ombra.style.opacity = (Math.min(0.32, Math.abs(B * u * u) / 160) * (1 - tCad)).toFixed(3);
		}

		// radice della catena: alla fessura, poi segue lo strappo e la caduta
		const sx = lerp(0, POSA.x, eOut(tCad));
		const sy = lerp(0, POSA.y, eIn(tCad)) - Math.sin(Math.PI * tStrappo) * 10 * (1 - tCad);
		const sz = lerp(-24, POSA.z, eAvanti(tCad)); // prima si stacca in avanti, poi si adagia
		const ry = lerp(0, POSA.ry, eIO(tCad));
		const rx = lerp(0, POSA.rx, eIn(tCad));
		paper.style.transform = `translate3d(${sx.toFixed(2)}px, ${sy.toFixed(2)}px, ${sz.toFixed(2)}px) rotateY(${ry.toFixed(2)}deg) rotateX(${rx.toFixed(2)}deg)`;

		// ombra sul bancone sotto lo scontrino caduto
		const cu = seg(tCad, 0.7, 1);
		landing.style.opacity = (cu * 0.9).toFixed(3);
		// nel piano del bancone: x locale = x mondo + 1400, y locale = z mondo + 700
		landing.style.transform = `translate(${(1400 + POSA.x).toFixed(1)}px, ${(700 + POSA.z).toFixed(1)}px) rotate(${(-POSA.ry).toFixed(1)}deg) translate(-150px, ${-LTOT}px)`;

		// su schermi stretti la camera arretra un poco mentre lo scontrino cade
		if (stretto) {
			const z = eIO(tCad);
			world.style.transform = `translateY(${(-70 * scala * z).toFixed(1)}px) scale(${(scala * (1 - 0.16 * z)).toFixed(4)}) rotateY(-24deg)`;
		}

		// LED che lampeggia mentre stampa, testo laterale
		led.style.opacity = stampa ? (Math.sin(tempo * 30) > 0 ? 1 : 0.35) : 1;
		const righe = Math.min(RIGHE.length, Math.round((L / LTOT) * RIGHE.length));
		nRiga.textContent = String(righe).padStart(2, '0');
		const testo = tCad > 0.92 ? 'Sul bancone' : tCad > 0.05 ? 'In caduta' : tStrappo > 0 ? 'Strappo' : L >= LTOT ? 'Stampa finita' : L > 0 ? 'Stampa in corso' : 'Pronta';
		if (stato.textContent !== testo) stato.textContent = testo;
	}
	gsap.ticker.add(frame);
})();
