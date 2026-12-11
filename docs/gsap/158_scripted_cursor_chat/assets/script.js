/* 158 · Scripted Cursor Chat
   Simulazione a copione (niente rete, niente AI): tre scambi tra chi scrive e l'assistente dell'Atelier.
   Per ogni scambio: la richiesta viene digitata lettera per lettera e inviata, l'assistente "scrive", risponde con
   l'elenco delle azioni, poi un cursore finto con etichetta parte dal suo messaggio, attraversa lo schermo con una
   curva morbida, clicca nell'editor e la bozza cambia; compare una notifica con «Annulla».
   Tutto è una funzione pura del progresso dello scroll (pin + scrub): scorrendo indietro il copione si disfa. */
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
	const $$ = (s) => [...document.querySelectorAll(s)];
	const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
	const seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
	const morbido = (t) => t * t * (3 - 2 * t);
	const ioc = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
	const fuori = (t) => 1 - Math.pow(1 - t, 3);
	const mix = gsap.utils.interpolate;

	const palco = $('#palco');
	const vista = $('.chat__vista');
	const lista = $('#lista');
	const campoBox = $('.chat__campo');
	const campo = $('#campo');
	const riga = $('#riga');
	const invia = $('#invia');
	const cursore = $('#cursore');
	const freccia = cursore.querySelector('.cursore__freccia');
	const onda = $('#onda');
	const trascina = $('#trascina');
	const cornice = $('#cornice');
	const poster = $('#poster');
	const anello = $('#anello');
	const giro = $('#giro');
	const avviso = $('#avviso');
	const avvisoTesto = $('#avviso-testo');
	const passoN = $('#passo-n');
	const barre = $$('.palco__barra i');

	// ---------- copione ----------
	// tre scambi, ognuno occupa un tratto dello scroll del pin
	const SCAMBI = [
		{ da: 0.03, a: 0.34, avviso: 'Movimento Anello applicato' },
		{ da: 0.34, a: 0.65, avviso: 'Aggiunte 2 riprese' },
		{ da: 0.65, a: 0.96, avviso: 'Formato 9:16 applicato' },
	];
	// fasi dentro uno scambio (t locale 0..1)
	const F = {
		digita: [0.02, 0.2], invio: [0.195, 0.23], io: [0.21, 0.27],
		scriveSu: [0.27, 0.31], scriveGiu: [0.37, 0.4], ai: [0.38, 0.45], voci: 0.44,
		cursoreSu: [0.55, 0.6], parte: 0.6, avviso: [0.86, 0.9],
	};
	// tappe del cursore: punto d'arrivo e pressione (premi = [inizio, fine])
	const TAPPE = [
		[{ el: '#pill-anello', arriva: 0.74, premi: [0.74, 0.8] }],
		[{ el: '#mini-argilla', arriva: 0.67, premi: [0.67, 0.71] }, { punto: puntoRilascio, arriva: 0.8, premi: [0.8, 0.84] }],
		[{ el: '#campione-terra', arriva: 0.67, premi: [0.67, 0.71] }, { el: '#pill-916', arriva: 0.8, premi: [0.8, 0.84] }],
	];

	// ---------- messaggi ----------
	const messaggi = $$('.msg[data-scambio]').map((el) => ({
		el,
		inner: el.querySelector('.msg__in'),
		k: +el.dataset.scambio,
		tipo: el.dataset.tipo,
		voci: [...el.querySelectorAll('li')],
		h: 0,
	}));
	const richieste = SCAMBI.map((_, k) => messaggi.find((m) => m.k === k && m.tipo === 'io').inner.textContent.trim());
	const risposte = SCAMBI.map((_, k) => messaggi.find((m) => m.k === k && m.tipo === 'ai'));

	// ---------- anello di carte in CSS 3D ----------
	const FOTO = ['vaso', 'poster-forma', 'argilla', 'lino', 'espresso', 'poster-luce', 'pane', 'scala', 'poster-terra'];
	const carte = FOTO.map((n) => {
		const c = document.createElement('span');
		c.className = 'carta';
		c.innerHTML = '<img src="assets/img/' + n + '-s.webp" alt="" draggable="false"><i>A</i>';
		giro.appendChild(c);
		return c;
	});
	let ultimaLarghezza = 0;
	function disponiAnello(w, h) {
		// carta ≈ 30% della cornice (limitata dall'altezza), raggio tale che le 9 carte stiano quasi affiancate
		const cw = Math.min(w * 0.28, h * 0.2);
		if (Math.abs(cw - ultimaLarghezza) < 0.5) return;
		ultimaLarghezza = cw;
		const R = (cw * 0.5) / Math.tan(Math.PI / carte.length) * 1.12;
		giro.style.setProperty('--w', cw.toFixed(1) + 'px');
		carte.forEach((c, i) => {
			c.style.transform = 'rotateY(' + (i * 360 / carte.length) + 'deg) translateZ(' + R.toFixed(1) + 'px)';
		});
	}

	// ---------- misure ----------
	let scalaCursore = 1;
	function misura() {
		messaggi.forEach((m) => { m.el.style.height = 'auto'; m.el.style.visibility = ''; });
		messaggi.forEach((m) => { m.h = m.el.offsetHeight; });
		scalaCursore = parseFloat(getComputedStyle(cursore).getPropertyValue('--s')) || 1;
		ultimaLarghezza = 0;
	}

	// posizione di un elemento rispetto al palco (centro)
	function centro(el) {
		const r = el.getBoundingClientRect();
		const p = palco.getBoundingClientRect();
		return { x: r.left - p.left + r.width / 2, y: r.top - p.top + r.height / 2 };
	}
	// dove il cursore lascia le due riprese: subito dopo la clip FORMA, sulla traccia
	function puntoRilascio() {
		const tr = $('#traccia').getBoundingClientRect();
		const p = palco.getBoundingClientRect();
		return { x: tr.left - p.left + tr.width * 0.74, y: tr.top - p.top + tr.height * 0.5 };
	}
	// il cursore parte dal messaggio di risposta dell'assistente
	function puntoPartenza(k) {
		const r = risposte[k].inner.getBoundingClientRect();
		const p = palco.getBoundingClientRect();
		return { x: r.right - p.left - 26, y: r.bottom - p.top - 18 };
	}
	function puntoTappa(tp) { return tp.punto ? tp.punto() : centro($(tp.el)); }

	// curva morbida (Bézier cubica) con i controlli spostati di lato: il cursore non va mai dritto
	function curva(a, b, u, lato) {
		const dx = b.x - a.x, dy = b.y - a.y;
		const d = Math.hypot(dx, dy) || 1;
		const nx = -dy / d, ny = dx / d;
		const k = Math.min(d * 0.28, 160) * lato;
		const c1 = { x: a.x + dx * 0.25 + nx * k, y: a.y + dy * 0.25 + ny * k };
		const c2 = { x: a.x + dx * 0.8 + nx * k * 0.5, y: a.y + dy * 0.8 + ny * k * 0.5 };
		const v = 1 - u;
		return {
			x: v * v * v * a.x + 3 * v * v * u * c1.x + 3 * v * u * u * c2.x + u * u * u * b.x,
			y: v * v * v * a.y + 3 * v * v * u * c1.y + 3 * v * u * u * c2.y + u * u * u * b.y,
		};
	}

	// stato del cursore nello scambio k al tempo locale t
	function statoCursore(k, t) {
		const tappe = TAPPE[k];
		const punti = [puntoPartenza(k), ...tappe.map(puntoTappa)];
		let pos = punti[0];
		let premi = 0;
		let ondaU = -1;
		if (t < F.parte) {
			// appare sul messaggio con un piccolo scivolamento
			const e = 1 - fuori(seg(t, F.cursoreSu[0], F.cursoreSu[1]));
			pos = { x: punti[0].x - 14 * e, y: punti[0].y + 12 * e };
		} else {
			let parti = F.parte;
			for (let i = 0; i < tappe.length; i++) {
				const tp = tappe[i];
				if (t < tp.arriva) {
					const u = ioc(seg(t, parti, tp.arriva));
					pos = curva(punti[i], punti[i + 1], u, i % 2 ? -1 : 1);
					break;
				}
				pos = punti[i + 1];
				if (t <= tp.premi[1] + 0.03) {
					const q = seg(t, tp.premi[0], tp.premi[1]);
					premi = Math.max(premi, Math.sin(Math.PI * q));
					const w = seg(t, tp.premi[0] + 0.01, tp.premi[1] + 0.03);
					if (w > 0 && w < 1) ondaU = w;
				}
				parti = tp.premi[1];
			}
		}
		return { pos, premi, ondaU };
	}

	// ---------- render: tutto lo stato da P (0..1) ----------
	const stato = { p: 0 };
	function render() {
		const P = stato.p;
		const t = SCAMBI.map((s) => seg(P, s.da, s.a));

		// -- intestazione del palco
		let corrente = 0;
		t.forEach((v, k) => { if (v > 0) corrente = k; });
		passoN.textContent = String(corrente + 1).padStart(2, '0');
		barre.forEach((b, k) => b.style.setProperty('--p', t[k].toFixed(3)));

		// -- campo di testo: la richiesta dello scambio in corso viene digitata
		let testo = '';
		let attivo = false;
		let premuto = false;
		t.forEach((v, k) => {
			if (v > 0 && v < F.io[0] + 0.005) {
				attivo = true;
				const n = Math.round(richieste[k].length * seg(v, F.digita[0], F.digita[1]));
				testo = richieste[k].slice(0, n);
			}
			if (v >= F.invio[0] && v <= F.invio[1]) premuto = true;
		});
		if (campo.textContent !== testo) campo.textContent = testo;
		campoBox.classList.toggle('attivo', attivo);
		campoBox.classList.toggle('pieno', testo.length > 0);
		invia.classList.toggle('premuto', premuto);
		// il testo lungo scorre a sinistra come in un vero campo
		const spazio = riga.parentElement.clientWidth;
		const sborda = Math.max(0, riga.scrollWidth - spazio + 2);
		riga.style.transform = sborda ? 'translate3d(' + (-sborda) + 'px,0,0)' : '';

		// -- messaggi: altezza, opacità e piccola salita
		messaggi.forEach((m) => {
			const v = t[m.k];
			let f;
			if (m.tipo === 'io') f = seg(v, F.io[0], F.io[1]);
			else if (m.tipo === 'scrive') f = Math.min(seg(v, F.scriveSu[0], F.scriveSu[1]), 1 - seg(v, F.scriveGiu[0], F.scriveGiu[1]));
			else f = seg(v, F.ai[0], F.ai[1]);
			const e = fuori(f);
			m.el.style.height = f >= 1 ? 'auto' : (m.h * e).toFixed(2) + 'px';
			m.el.style.overflow = f >= 1 ? '' : 'hidden';
			m.el.style.visibility = f <= 0 ? 'hidden' : '';
			m.inner.style.opacity = e.toFixed(3);
			m.inner.style.transform = f >= 1 ? '' : 'translate3d(0,' + ((1 - e) * 12).toFixed(2) + 'px,0) scale(' + (0.94 + 0.06 * e).toFixed(4) + ')';
			m.voci.forEach((li, j) => {
				const q = fuori(seg(v, F.voci + j * 0.045, F.voci + j * 0.045 + 0.05));
				li.style.opacity = q.toFixed(3);
				li.style.transform = q >= 1 ? '' : 'translate3d(' + ((1 - q) * -8).toFixed(2) + 'px,0,0)';
			});
		});
		// la conversazione sale quando non c'è più spazio
		const eccesso = Math.max(0, lista.offsetHeight - vista.clientHeight);
		lista.style.transform = 'translate3d(0,' + (-eccesso).toFixed(2) + 'px,0)';

		// -- editor
		const fAnello = morbido(seg(t[0], 0.78, 0.9));
		const scelta = t[1] >= 0.69 && t[1] < 0.86;
		const fRiprese = fuori(seg(t[1], 0.82, 0.92));
		const fFondo = morbido(seg(t[2], 0.7, 0.78));
		const fFormato = morbido(seg(t[2], 0.82, 0.94));

		poster.style.opacity = (1 - fAnello).toFixed(3);
		poster.style.transform = 'scale(' + (1 - 0.12 * fAnello).toFixed(4) + ')';
		anello.style.opacity = fAnello.toFixed(3);
		anello.style.transform = 'scale(' + (0.7 + 0.3 * fAnello).toFixed(4) + ')';
		$('#pill-anello').classList.toggle('attiva', fAnello > 0.5);
		$('#pill-mov .pill').classList.toggle('attiva', fAnello <= 0.5);
		$('#clip-mov').textContent = fAnello > 0.5 ? 'anello · lento' : 'fermo';

		$('#mini-argilla').classList.toggle('scelta', scelta);
		$('#mini-lino').classList.toggle('scelta', scelta);
		$$('.clip--nuova').forEach((c) => {
			c.style.width = (20 * fRiprese).toFixed(3) + '%';
			c.style.opacity = fRiprese.toFixed(3);
		});

		cornice.style.backgroundColor = mix('#ede6d8', '#b4532f', fFondo);
		$$('.campione').forEach((c, i) => c.classList.toggle('attivo', fFondo > 0.5 ? i === 3 : i === 0));
		const aspetto = mix(4 / 5, 9 / 16, fFormato);
		cornice.style.aspectRatio = aspetto.toFixed(4);
		$('#pill-916').classList.toggle('attiva', fFormato > 0.5);
		$('#pill-formato .pill').classList.toggle('attiva', fFormato <= 0.5);
		$('#info-formato').textContent = fFormato > 0.5 ? '9:16' : '4:5';
		$('#info-misura').textContent = fFormato > 0.5 ? '1080 × 1920' : '1080 × 1350';
		disponiAnello(cornice.offsetWidth, cornice.offsetHeight);

		// testina della timeline: avanza con lo scroll
		const tr = $('#traccia');
		const testina = $('#testina');
		testina.style.transform = 'translate3d(' + (tr.offsetWidth * (0.04 + 0.9 * P)).toFixed(1) + 'px,0,0)';

		// -- notifica con «Annulla»
		let kAvv = -1;
		t.forEach((v, k) => { if (v >= F.avviso[0]) kAvv = k; });
		let opAvv = 0;
		if (kAvv >= 0) {
			opAvv = fuori(seg(t[kAvv], F.avviso[0], F.avviso[1]));
			if (kAvv < SCAMBI.length - 1) opAvv *= 1 - seg(t[kAvv + 1], 0, 0.05);
			if (avvisoTesto.textContent !== SCAMBI[kAvv].avviso) avvisoTesto.textContent = SCAMBI[kAvv].avviso;
			avviso.dataset.k = kAvv;
		}
		avviso.style.opacity = opAvv.toFixed(3);
		avviso.style.visibility = opAvv > 0.02 ? 'visible' : 'hidden';
		avviso.style.transform = 'translate3d(0,' + ((1 - opAvv) * 12).toFixed(2) + 'px,0) scale(' + (0.96 + 0.04 * opAvv).toFixed(4) + ')';

		// -- cursore finto
		let kc = -1;
		t.forEach((v, k) => { if (v > F.cursoreSu[0]) kc = k; });
		if (kc < 0) {
			cursore.style.opacity = '0';
		} else {
			const c = statoCursore(kc, t[kc]);
			let op = seg(t[kc], F.cursoreSu[0], F.cursoreSu[1]);
			if (kc < SCAMBI.length - 1) op *= 1 - seg(t[kc + 1], 0, 0.06);
			cursore.style.opacity = op.toFixed(3);
			// vicino al bordo destro l'etichetta passa a sinistra della freccia
			cursore.classList.toggle('cursore--sx', c.pos.x > palco.clientWidth - 120);
			cursore.style.transform = 'translate3d(' + (c.pos.x - 5).toFixed(1) + 'px,' + (c.pos.y - 3).toFixed(1) + 'px,0) scale(' + scalaCursore + ')';
			freccia.style.transform = 'scale(' + (1 - 0.2 * c.premi).toFixed(3) + ')';
			onda.style.opacity = c.ondaU < 0 ? '0' : ((1 - c.ondaU) * 0.9).toFixed(3);
			onda.style.transform = 'scale(' + (c.ondaU < 0 ? 0.3 : 0.3 + 1.1 * c.ondaU).toFixed(3) + ')';
			// nello scambio 2 il cursore trascina le due riprese dalla raccolta alla timeline
			const opT = kc === 1 ? seg(t[1], 0.69, 0.72) * (1 - seg(t[1], 0.8, 0.83)) : 0;
			trascina.style.opacity = opT.toFixed(3);
			trascina.style.transform = 'scale(' + (0.6 + 0.4 * opT).toFixed(3) + ')';
		}
	}

	misura();

	const tween = gsap.to(stato, {
		p: 1,
		ease: 'none',
		onUpdate: render,
		scrollTrigger: {
			trigger: '.scena',
			start: 'top top',
			end: () => '+=' + Math.round(innerHeight * 4.6),
			pin: '#palco',
			scrub: riduci ? true : 0.7,
			invalidateOnRefresh: true,
		},
	});
	const st = tween.scrollTrigger;

	ScrollTrigger.addEventListener('refreshInit', () => { misura(); });
	ScrollTrigger.addEventListener('refresh', render);
	render();

	// «Annulla»: torna con lo scroll al momento prima del clic (lo stato segue da solo)
	$('#annulla').addEventListener('click', (e) => {
		e.preventDefault();
		const k = +avviso.dataset.k || 0;
		const s = SCAMBI[k];
		const y = st.start + (st.end - st.start) * (s.da + (s.a - s.da) * 0.5);
		if (lenis) lenis.scrollTo(y, { duration: 1.4 });
		else window.scrollTo({ top: y, behavior: riduci ? 'auto' : 'smooth' });
	});

	// le foto caricate dopo possono cambiare le altezze: rimisura
	window.addEventListener('load', () => ScrollTrigger.refresh());
})();
