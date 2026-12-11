/* 162 · Overscroll Open Panel
   Il footer nero (logotipo enorme, marchio 3D in CSS che gira, colonne di link) arriva in cima allo schermo e resta
   fissato (pin): lo scroll che segue non muove più la pagina ma apre l'app, un pannello chiaro che sale dal basso
   con gli angoli arrotondati che si appiattiscono fino a occupare lo schermo. Un anello mostra quanto manca; a fine
   corsa diventa «Aperto» con «Torna su». Stato funzione dello scroll (wheel, touch e tastiera): reversibile. */
(() => {
	gsap.registerPlugin(ScrollTrigger);
	const riduci = matchMedia('(prefers-reduced-motion: reduce)').matches;

	// smooth scroll: una sola istanza di Lenis sincronizzata col ticker di GSAP (su touch resta lo scroll nativo)
	let lenis = null;
	if (!riduci) {
		lenis = new Lenis({ lerp: 0.1 });
		lenis.on('scroll', ScrollTrigger.update);
		gsap.ticker.add((t) => lenis.raf(t * 1000));
		gsap.ticker.lagSmoothing(0);
	}

	const $ = (s) => document.querySelector(s);
	const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
	const seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
	const morbido = (t) => t * t * (3 - 2 * t);
	const fuori = (t) => 1 - Math.pow(1 - t, 3);

	// ---------- marchio: tre lastre (scatole CSS 3D a sei facce) ----------
	function lastra(w, sp, d, y, rotY, c) {
		const el = document.createElement('div');
		el.className = 'lastra';
		el.style.transform = 'translateY(' + y + 'px) rotateY(' + rotY + 'deg)';
		// [larghezza, altezza, trasformazione, colore]
		const facce = [
			[w, sp, 'translateZ(' + d / 2 + 'px)', c.lato],
			[w, sp, 'rotateY(180deg) translateZ(' + d / 2 + 'px)', c.lato],
			[d, sp, 'rotateY(90deg) translateZ(' + w / 2 + 'px)', c.ombra],
			[d, sp, 'rotateY(-90deg) translateZ(' + w / 2 + 'px)', c.ombra],
			[w, d, 'rotateX(90deg) translateZ(' + sp / 2 + 'px)', c.sopra],
			[w, d, 'rotateX(-90deg) translateZ(' + sp / 2 + 'px)', c.sotto],
		];
		facce.forEach(([fw, fh, tf, col]) => {
			const f = document.createElement('i');
			f.style.width = fw + 'px';
			f.style.height = fh + 'px';
			f.style.marginLeft = -fw / 2 + 'px';
			f.style.marginTop = -fh / 2 + 'px';
			f.style.transform = tf;
			f.style.background = col;
			el.appendChild(f);
		});
		return el;
	}
	const giroMarchio = $('#marchio');
	function costruisciMarchio() {
		giroMarchio.innerHTML = '';
		const s = giroMarchio.offsetWidth / 76; // dimensioni pensate per 76 px
		const ardesia = { sopra: 'linear-gradient(135deg, #7a8084, #4f5458)', lato: '#3b4043', ombra: '#2b2f32', sotto: '#1f2224' };
		const cotto = { sopra: 'linear-gradient(135deg, #d27a52, #a8492a)', lato: '#8d3f22', ombra: '#6f3119', sotto: '#5a2714' };
		[[-17, 0, ardesia], [0, 22, cotto], [17, 44, ardesia]].forEach(([y, r, c]) => {
			giroMarchio.appendChild(lastra(52 * s, 7 * s, 52 * s, y * s, r, c));
		});
	}
	costruisciMarchio();

	// logotipo: dimensione calcolata perché occupi esattamente la larghezza del footer
	const logotipo = $('.logotipo');
	function adattaLogotipo() {
		logotipo.style.fontSize = '100px';
		const w = logotipo.getBoundingClientRect().width;
		const spazio = logotipo.parentElement.clientWidth - parseFloat(getComputedStyle(logotipo.parentElement).paddingLeft) * 2;
		logotipo.style.fontSize = (100 * spazio / w).toFixed(2) + 'px';
	}
	adattaLogotipo();
	if (document.fonts) document.fonts.ready.then(() => { adattaLogotipo(); ScrollTrigger.refresh(); });

	// ---------- apertura ----------
	const piede = $('#piede');
	const contenuto = $('#contenuto');
	const app = $('#app');
	const carte = [...document.querySelectorAll('#griglia .carta')];
	const apri = $('#apri');
	const arco = $('#arco');
	const num = $('#num');
	const testo = $('#apri-testo');
	const C = 2 * Math.PI * 16;

	const stato = { p: 0 };
	let ultimoAperto = null;
	function render() {
		const f = stato.p;
		const e = morbido(f);
		const H = piede.clientHeight;

		// il pannello sale; margini laterali e angoli si appiattiscono nell'ultimo tratto
		const m = 14 * (1 - seg(e, 0.55, 1));
		const r = 30 * (1 - seg(e, 0.6, 1));
		app.style.transform = 'translate3d(0,' + ((1 - e) * H).toFixed(1) + 'px,0)';
		app.style.clipPath = 'inset(0 ' + m.toFixed(2) + 'px 0 ' + m.toFixed(2) + 'px round ' + r.toFixed(2) + 'px ' + r.toFixed(2) + 'px 0 0)';
		app.style.visibility = f <= 0.0005 ? 'hidden' : '';

		// il footer arretra sotto il pannello
		contenuto.style.transform = 'translate3d(0,' + (-e * H * 0.06).toFixed(1) + 'px,0) scale(' + (1 - 0.06 * e).toFixed(4) + ')';
		contenuto.style.opacity = (1 - 0.65 * e).toFixed(3);

		// le carte dell'app entrano a cascata mentre il pannello arriva
		carte.forEach((c, i) => {
			const q = fuori(seg(f, 0.42 + i * 0.035, 0.72 + i * 0.035));
			c.style.opacity = q.toFixed(3);
			c.style.transform = q >= 1 ? '' : 'translate3d(0,' + ((1 - q) * 34).toFixed(1) + 'px,0) scale(' + (0.96 + 0.04 * q).toFixed(4) + ')';
		});

		// anello: quanto manca all'apertura
		arco.style.strokeDashoffset = (C * (1 - f)).toFixed(2);
		num.textContent = Math.round(f * 100);
		const aperto = f >= 0.995;
		if (aperto !== ultimoAperto) {
			ultimoAperto = aperto;
			apri.classList.toggle('aperto', aperto);
			testo.textContent = aperto ? 'Aperto' : 'Continua a scorrere per aprire';
		}
	}

	const tween = gsap.to(stato, {
		p: 1,
		ease: 'none',
		onUpdate: render,
		scrollTrigger: {
			trigger: piede,
			start: 'top top',
			end: () => '+=' + Math.round(innerHeight * 1.4),
			pin: true,
			scrub: riduci ? true : 0.6,
			invalidateOnRefresh: true,
		},
	});

	ScrollTrigger.addEventListener('refreshInit', adattaLogotipo);
	ScrollTrigger.addEventListener('refresh', () => { costruisciMarchio(); render(); });
	render();

	// «Torna su»: si richiude scorrendo all'indietro fino in cima
	$('#su').addEventListener('click', () => {
		if (lenis) lenis.scrollTo(0, { duration: 2.2 });
		else window.scrollTo({ top: 0, behavior: riduci ? 'auto' : 'smooth' });
	});

	window.addEventListener('load', () => ScrollTrigger.refresh());
})();
