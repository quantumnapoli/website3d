/* 161 · Bracket Word Marquee
 * Ogni ".bw" diventa: parentesi aperta, una finestra larga quanto la parola (clip-path) con dentro un nastro di
 * parole ripetute che scorre, parentesi chiusa. Un solo ciclo requestAnimationFrame muove tutti i nastri.
 * Il moto è misurato in "parole": la fase avanza di velocità × dt, la posizione in px si ricava dagli spazi misurati.
 *  - base / lento : velocità costante (una parola ogni data-durata secondi);
 *  - più parole   : il nastro alterna le parole e la finestra cambia larghezza con loro;
 *  - scroll       : la velocità segue quella dello scroll (anche all'indietro), smorzata;
 *  - sosta        : sotto il puntatore (o al tocco) rallenta e si posa su una parola intera con una molla.
 */
(() => {
	'use strict';

	const riduci = matchMedia('(prefers-reduced-motion: reduce)').matches;
	const pulsante = document.querySelector('.pausa');
	const lettura = document.querySelector('.lettura:not(.lettura--stato)');
	const letturaStato = document.querySelector('.lettura--stato');
	let tuttiFermi = riduci;

	/* ---------- costruzione ---------- */
	const nastri = [...document.querySelectorAll('.bw')].map((el) => {
		const parole = el.dataset.parole.split('|');
		const testoSr = el.textContent.trim();
		el.textContent = '';
		const crea = (cls, txt) => {
			const s = document.createElement('span');
			if (cls) s.className = cls;
			if (txt != null) s.textContent = txt;
			return s;
		};
		const aperta = crea('bw__par', '(');
		const fin = crea('bw__fin');
		const misura = crea('bw__misura', parole[0]);
		const nastro = crea('bw__nastro');
		// tre giri completi di parole bastano a coprire la finestra mentre la fase fa il giro
		for (let k = 0; k < 3; k++) parole.forEach((p) => nastro.appendChild(crea('', p)));
		fin.append(misura, nastro);
		const chiusa = crea('bw__par bw__par--c', ')');
		[aperta, fin, chiusa].forEach((n) => n.setAttribute('aria-hidden', 'true'));
		el.append(aperta, fin, chiusa, crea('sr', testoSr));
		return {
			el, fin, misura, nastro, parole,
			n: parole.length,
			durata: parseFloat(el.dataset.durata) || 3,
			modo: el.dataset.modo || 'base',
			pos: [],       // inizio di ogni elemento del nastro, px
			larghe: [],    // larghezza di ogni parola del giro, px
			fase: 0,       // in parole
			vel: 0,        // parole al secondo
			sosta: false,
			meta: 0,
			visibile: true,
		};
	});

	function misuraTutto() {
		for (const m of nastri) {
			const figli = [...m.nastro.children];
			m.pos = figli.map((f) => f.offsetLeft);
			m.larghe = figli.slice(0, m.n).map((f) => f.getBoundingClientRect().width);
			// la finestra parte larga quanto la parola che sta mostrando
			m.misura.textContent = m.parole[0];
			posa(m);
		}
	}

	const liscio = (t) => t * t * (3 - 2 * t);
	function posa(m) {
		const i = Math.floor(m.fase);
		const f = m.fase - i;
		const x = m.pos[i] + f * (m.pos[i + 1] - m.pos[i]);
		m.nastro.style.transform = `translate3d(${(-x).toFixed(2)}px,0,0)`;
		const a = m.larghe[i % m.n];
		const b = m.larghe[(i + 1) % m.n];
		m.fin.style.width = `${(a + (b - a) * liscio(f)).toFixed(2)}px`;
	}

	/* ---------- scroll: velocità smorzata ---------- */
	let ultimoY = scrollY;
	let velScroll = 0; // px/s smorzati

	/* ---------- sosta: mouse sopra, tocco per fermare/ripartire, focus da tastiera ---------- */
	for (const m of nastri.filter((n) => n.modo === 'sosta')) {
		const zona = m.el.closest('.titolo');
		zona.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') imposta(m, true); });
		zona.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') imposta(m, false); });
		zona.addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') imposta(m, !m.sosta); });
		m.el.addEventListener('focus', () => imposta(m, true));
		m.el.addEventListener('blur', () => imposta(m, false));
	}
	function imposta(m, ferma) {
		if (m.sosta === ferma) return;
		m.sosta = ferma;
		// si posa sulla prossima parola intera, abbastanza avanti da non dover frenare di colpo
		if (ferma) m.meta = Math.ceil(m.fase + Math.max(0, m.vel) * 0.35 + 0.02);
		if (letturaStato) {
			letturaStato.textContent = ferma ? 'ferma' : 'in corsa';
			letturaStato.classList.toggle('ferma', ferma);
		}
	}

	/* ---------- pausa generale ---------- */
	function aggiornaPulsante() {
		pulsante.textContent = tuttiFermi ? 'Avvia il movimento' : 'Ferma il movimento';
		pulsante.setAttribute('aria-pressed', String(tuttiFermi));
	}
	pulsante.addEventListener('click', () => {
		tuttiFermi = !tuttiFermi;
		for (const m of nastri) if (tuttiFermi) m.meta = Math.ceil(m.fase + Math.max(0, m.vel) * 0.35 + 0.02);
		aggiornaPulsante();
	});
	aggiornaPulsante();

	/* ---------- ciclo unico ---------- */
	let prima = performance.now();
	let letturaMostrata = '';
	function giro(ora) {
		const dt = Math.min(0.05, (ora - prima) / 1000);
		prima = ora;

		const y = scrollY;
		const v = dt > 0 ? (y - ultimoY) / dt : 0;
		ultimoY = y;
		velScroll += (v - velScroll) * (1 - Math.exp(-dt * 7));
		const spinta = Math.max(-5, Math.min(9, velScroll / 260));

		for (const m of nastri) {
			const base = 1 / m.durata;
			const ferma = tuttiFermi || m.sosta;
			if (ferma) {
				// molla critica verso la parola intera: arriva morbida, senza rimbalzo
				const om = 7;
				m.vel += (om * om * (m.meta - m.fase) - 2 * om * m.vel) * dt;
				if (Math.abs(m.meta - m.fase) < 1e-4 && Math.abs(m.vel) < 1e-3) { m.fase = m.meta; m.vel = 0; }
			} else {
				const obiettivo = m.modo === 'scroll' ? base * (1 + spinta) : base;
				m.vel += (obiettivo - m.vel) * (1 - Math.exp(-dt * (m.modo === 'scroll' ? 6 : 2.5)));
			}
			m.fase += m.vel * dt;
			// riporta fase (e meta) nell'intervallo di un giro
			if (m.fase >= m.n || m.fase < 0) {
				const sposta = Math.floor(m.fase / m.n) * m.n;
				m.fase -= sposta;
				m.meta -= sposta;
			}
			if (m.visibile && m.pos.length) posa(m);
		}

		if (lettura) {
			const scrollM = nastri.find((n) => n.modo === 'scroll');
			const testo = `× ${(scrollM.vel * scrollM.durata).toFixed(1).replace('.', ',')}`;
			if (testo !== letturaMostrata) { lettura.textContent = testo; letturaMostrata = testo; }
		}
		requestAnimationFrame(giro);
	}

	/* ---------- avvio ---------- */
	// all'inizio ogni nastro è già in moto (tranne con movimento ridotto), con fasi diverse per non andare a tempo
	nastri.forEach((m, i) => {
		m.fase = riduci ? 0 : (i * 0.37) % 1;
		m.meta = Math.ceil(m.fase);
		m.vel = riduci ? 0 : 1 / m.durata;
	});
	const io = new IntersectionObserver((voci) => {
		for (const v of voci) {
			const m = nastri.find((n) => n.el === v.target);
			if (m) m.visibile = v.isIntersecting;
		}
	}, { rootMargin: '100px 0px' });
	nastri.forEach((m) => io.observe(m.el));

	const pronto = document.fonts ? document.fonts.ready : Promise.resolve();
	pronto.then(() => {
		misuraTutto();
		requestAnimationFrame((t) => { prima = t; requestAnimationFrame(giro); });
	});
	let attesa = 0;
	addEventListener('resize', () => {
		clearTimeout(attesa);
		attesa = setTimeout(misuraTutto, 100);
	});
})();
