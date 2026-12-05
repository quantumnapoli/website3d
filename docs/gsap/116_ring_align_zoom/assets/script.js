// 116 · Ring Align Zoom
// La foto è ripetuta in sei dischi concentrici impilati (dal più grande al più piccolo): ogni
// disco ritaglia la foto in un cerchio e ruota per conto suo, così ciò che si vede è una serie
// di anelli. Lo scroll riporta gli angoli a zero a scatti di 6° (le tacche della ghiera); quando
// l'ultimo anello è in asse parte il "clic", poi un livello identico a tutto schermo apre il
// cerchio con clip-path fino a riempire la finestra.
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

	const root = document.documentElement;
	const pin = document.querySelector('.pin');
	const dial = document.querySelector('.dial');
	const ringsBox = document.querySelector('.rings');
	const bezel = document.querySelector('.bezel');
	const flash = document.querySelector('.flash');
	const full = document.querySelector('.full');
	const fullImg = document.querySelector('.full__img');
	const readout = document.querySelector('.readout');
	const valore = document.querySelector('.readout__v');
	const titolo = document.querySelector('.title');
	const SRC = 'assets/img/lampada.png';

	/* ---------- anelli ---------- */
	const N = 6;
	const PASSO = 6; // una tacca = 6° (60 tacche sul giro)
	// angoli di partenza (in tacche), dall'anello esterno a quello centrale
	const PARTENZA = [-23, 16, -11, 28, -19, 9];
	const anelli = [];
	for (let j = 0; j < N; j++) {
		const el = document.createElement('div');
		el.className = 'ring';
		const img = document.createElement('img');
		img.src = SRC;
		img.alt = '';
		img.decoding = 'async';
		const tacca = document.createElement('i');
		el.append(img, tacca);
		ringsBox.appendChild(el);
		anelli.push({ el, img, start: PARTENZA[j] * PASSO, locked: false, ultimo: null });
	}

	/* ---------- ghiera SVG: 60 tacche, indice e numeri ---------- */
	{
		const NS = 'http://www.w3.org/2000/svg';
		const R0 = 100 / 1.26 + 3;
		let html = '';
		for (let i = 0; i < 60; i++) {
			const a = (i / 60) * Math.PI * 2;
			const lungo = i % 5 === 0;
			const r1 = R0, r2 = R0 + (lungo ? 6 : 3.4);
			const s = Math.sin(a), c = -Math.cos(a);
			html += `<line x1="${(s * r1).toFixed(2)}" y1="${(c * r1).toFixed(2)}" x2="${(s * r2).toFixed(2)}" y2="${(c * r2).toFixed(2)}" stroke-width="${lungo ? 0.6 : 0.35}" opacity="${lungo ? 0.85 : 0.45}"/>`;
			if (i % 10 === 0 && i) {
				const rt = R0 + 11;
				html += `<text x="${(s * rt).toFixed(2)}" y="${(c * rt + 1.4).toFixed(2)}">${String(i).padStart(2, '0')}</text>`;
			}
		}
		// indice in alto: triangolo arancione
		html += `<path class="indice" d="M0,${-(R0 - 1.2)} L-2.6,${-(R0 + 6)} L2.6,${-(R0 + 6)} Z"/>`;
		bezel.innerHTML = html;
		void NS;
	}

	/* ---------- misure ---------- */
	let D = 600, W = 1, H = 1, stretto = false;
	function resize() {
		W = pin.clientWidth; H = pin.clientHeight;
		stretto = W < 700;
		D = Math.round(Math.min(W * (stretto ? 0.72 : 0.6), H * 0.62));
		root.style.setProperty('--d', D + 'px');
		anelli.forEach((a, j) => {
			const r = (D / 2) * (N - j) / N; // dal più grande al più piccolo (sopra)
			a.el.style.width = a.el.style.height = 2 * r + 'px';
			a.el.style.margin = `${-r}px 0 0 ${-r}px`;
			a.img.style.left = a.img.style.top = (r - D / 2) + 'px';
		});
	}
	window.addEventListener('resize', resize);
	resize();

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
			scrub: 0.6,
			invalidateOnRefresh: true,
		},
	});

	const clamp = gsap.utils.clamp;
	const seg = (p, a, b) => clamp(0, 1, (p - a) / (b - a));
	const eIO = gsap.parseEase('power2.inOut');
	const eApre = gsap.parseEase('expo.inOut');
	const smooth = (t) => t * t * (3 - 2 * t);

	// scatto a tacche: l'angolo resta fermo su una tacca e salta alla successiva
	function aTacche(gradi) {
		if (riduci) return gradi;
		const x = gradi / PASSO;
		const f = Math.floor(x);
		const fr = x - f;
		return (f + smooth(clamp(0, 1, (fr - 0.45) / 0.55))) * PASSO;
	}

	// il "clic": anello di luce che si allarga e un lampo leggero sulla foto
	let tuttiInAsse = false;
	const clic = gsap.timeline({ paused: true })
		.fromTo(flash, { opacity: 0.95, scale: 1 }, { opacity: 0, scale: 1.18, duration: 0.7, ease: 'power2.out' }, 0)
		.fromTo(ringsBox, { filter: 'brightness(1.18)' }, { filter: 'brightness(1)', duration: 0.5, ease: 'power2.out' }, 0)
		.fromTo(dial, { scale: 1.025 }, { scale: 1, duration: 0.6, ease: 'elastic.out(1, 0.45)' }, 0);
	clic.progress(1).pause(); // i fromTo applicano subito i valori iniziali: si parte dallo stato finale

	function frame() {
		const p = st.p;

		// 1) allineamento: dall'esterno verso il centro, con sovrapposizione
		const a = seg(p, 0.04, 0.58);
		let testo = '';
		let inAsse = 0;
		anelli.forEach((r, j) => {
			const t0 = j * 0.1;
			const t = eIO(seg(a, t0, t0 + 0.5));
			const ang = aTacche(r.start * (1 - t));
			if (ang !== r.ultimo) { r.el.style.transform = `rotate(${ang.toFixed(3)}deg)`; r.ultimo = ang; }
			const locked = t >= 1;
			if (locked !== r.locked) { r.el.classList.toggle('is-locked', locked); r.locked = locked; }
			if (locked) inAsse++;
			const tac = ((Math.round(ang / PASSO) % 60) + 60) % 60;
			testo += (j ? ' · ' : '') + (locked ? `<b>00</b>` : String(tac).padStart(2, '0'));
		});
		if (valore.dataset.v !== testo) { valore.innerHTML = testo; valore.dataset.v = testo; }

		const ora = inAsse === N;
		if (ora && !tuttiInAsse) clic.restart();
		tuttiInAsse = ora;

		// 2) i fili tra gli anelli svaniscono dopo il clic
		const fili = 1 - seg(p, 0.6, 0.68);
		root.style.setProperty('--fili', fili.toFixed(3));

		// 3) apertura: il cerchio cresce fino a coprire la finestra, la foto avanza un poco
		const o = eApre(seg(p, 0.66, 0.92));
		const aperto = o > 0;
		full.style.visibility = aperto ? 'visible' : 'hidden';
		// a cerchio fermo i due livelli coincidono: appena si apre restano solo la foto piena e la ghiera
		ringsBox.style.visibility = aperto ? 'hidden' : 'visible';
		dial.style.visibility = o >= 1 ? 'hidden' : 'visible';
		if (aperto) {
			const Rmax = Math.hypot(W, H) / 2 + 4;
			const R = D / 2 + (Rmax - D / 2) * o;
			full.style.clipPath = `circle(${R.toFixed(1)}px at 50% 50%)`;
			// la lampada si sposta per fare spazio al titolo
			const dx = stretto ? 0 : W * 0.2 * o;
			const dy = stretto ? -H * 0.1 * o : 0;
			fullImg.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) scale(${(1 + 0.12 * o).toFixed(4)})`;
		}
		bezelOpacity(1 - seg(p, 0.62, 0.72));
		readout.style.opacity = (1 - seg(p, 0.6, 0.68)).toFixed(3);

		// 4) titolo finale
		const tt = seg(p, 0.84, 0.97);
		titolo.style.visibility = tt > 0 ? 'visible' : 'hidden';
		titolo.style.opacity = tt.toFixed(3);
		parole.forEach((w, i) => {
			const k = eIO(seg(tt, i * 0.12, i * 0.12 + 0.6));
			w.style.transform = `translateY(${((1 - k) * 0.5).toFixed(3)}em)`;
			w.style.opacity = k.toFixed(3);
		});
	}
	function bezelOpacity(v) {
		bezel.style.opacity = v.toFixed(3);
		bezel.style.transform = `scale(${(1 + (1 - v) * 0.08).toFixed(4)})`;
	}

	// parole del titolo, per l'entrata sfalsata
	const h = document.querySelector('.title__h');
	h.innerHTML = h.innerHTML.split('<br>').map((riga) => riga.trim().split(' ').map((w) => `<span class="w">${w}</span>`).join(' ')).join('<br>');
	const parole = [...h.querySelectorAll('.w')];

	gsap.ticker.add(frame);
})();
