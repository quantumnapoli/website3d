/* 159 · Steps Recolor Panel
   Sezione fissata (pin + scrub): sette carte entrano in volo nella fila delle riprese di un editor scuro, poi quattro
   passi rifanno la locandina sulla tela: 01 una ripresa vola sulla foto e la sostituisce, 02 il titolo entra lettera
   per lettera, 03 quattro campioni (nero, crema, viola, rosso) ritingono il fondo uno dopo l'altro, 04 le locandine si
   impilano in un collage ruotato. Tutto è funzione del progresso dello scroll: indietro si disfa.
   Livelli: le carte in volo stanno sopra l'editor ma sotto la locandina (z-index nello stesso contesto del palco). */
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
	const lerp = (a, b, t) => a + (b - a) * t;
	const ioc = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
	const fuori = (t) => 1 - Math.pow(1 - t, 3);
	const morbido = (t) => t * t * (3 - 2 * t);
	const mixColore = gsap.utils.interpolate;

	const palco = $('#palco');
	const tela = $('#tela');
	const poster = $('#poster');
	const foto = $('#foto');
	const fotoB = $('#foto-b');
	const titolo = $('#titolo');
	const vuoto = $('#titolo-vuoto');
	const selezione = $('#selezione');
	const selNome = $('#selezione-nome');
	const tavolozza = $('#tavolozza');
	const campioni = $$('.campione');
	const anelloC = $('#anello-campione');
	const slots = $$('.slot');
	const volo = $('#volo');
	const passi = $$('.passo');
	const linea = $('#linea');
	const lineaBox = linea.parentElement;
	const strumenti = $$('.strumenti i');
	const ripreseN = $('#riprese-n');

	// ---------- copione ----------
	const PASSI = [[0.14, 0.34], [0.34, 0.54], [0.54, 0.78], [0.78, 0.98]];
	const VAI = [0.31, 0.52, 0.77, 0.985]; // dove porta il clic su un passo
	const BASE = { fondo: '#cfc9bf', testo: '#1c1b19' };
	const COLORI = [
		{ fondo: '#1c1b19', testo: '#ede6d8', da: 0.575, a: 0.6 },
		{ fondo: '#ede6d8', testo: '#1c1b19', da: 0.625, a: 0.65 },
		{ fondo: '#4b3f72', testo: '#f1ece2', da: 0.675, a: 0.7 },
		{ fondo: '#c8312a', testo: '#fbf3ea', da: 0.725, a: 0.75 },
	];

	// ---------- lettere del titolo ----------
	const lettere = [];
	$$('.riga').forEach((r) => {
		[...r.dataset.testo].forEach((ch) => {
			const s = document.createElement('span');
			s.className = 'lettera';
			s.textContent = ch;
			s.setAttribute('aria-hidden', 'true');
			r.appendChild(s);
			lettere.push(s);
		});
	});

	// ---------- carte ----------
	const FOTO = ['scala.webp', 'argilla-s.webp', 'poster-forma-s.webp', 'lino-s.webp', 'poster-luce-s.webp', 'espresso-s.webp', 'poster-terra-s.webp'];
	// partenza sparsa attorno al palco (frazioni di larghezza/altezza) con rotazione
	const PARTENZE = [[-0.04, 0.16, -24], [0.38, -0.2, 18], [1.02, 0.12, 28], [0.92, 1.04, -16], [0.34, 1.1, 12], [-0.08, 0.74, 22], [0.66, -0.22, -30]];
	// collage del passo 04: [indice carta, dx, dy (frazioni della locandina), rotazione]
	const COLLAGE = [[2, -0.44, -0.12, -13], [4, 0.46, -0.2, 10], [1, -0.38, 0.19, 8], [6, 0.42, 0.16, -7]];
	const carte = FOTO.map((f, i) => {
		const el = document.createElement('div');
		el.className = 'carta' + (i === 0 ? ' carta--su' : '');
		el.innerHTML = '<img src="assets/img/' + f + '" alt="" draggable="false">';
		volo.appendChild(el);
		return { el, i };
	});

	// ---------- misure (relative al palco) ----------
	let M = null;
	function rel(el) {
		const r = el.getBoundingClientRect();
		const p = palco.getBoundingClientRect();
		return { x: r.left - p.left, y: r.top - p.top, w: r.width, h: r.height };
	}
	function misura() {
		const tf = poster.style.transform;
		poster.style.transform = 'none';
		const W = palco.clientWidth, H = palco.clientHeight;
		const posterR = rel(poster);
		M = {
			W, H,
			slot: slots.map(rel),
			foto: rel(foto),
			poster: posterR,
			tela: rel(tela),
			// riquadri della selezione nel sistema della locandina
			selFoto: { x: foto.offsetLeft, y: foto.offsetTop, w: foto.offsetWidth, h: foto.offsetHeight },
			selTitolo: { x: titolo.offsetLeft, y: titolo.offsetTop, w: titolo.offsetWidth, h: titolo.offsetHeight },
			selTutto: { x: -6, y: -6, w: poster.offsetWidth + 12, h: poster.offsetHeight + 12 },
			campioni: campioni.map((c) => c.offsetTop + c.offsetHeight / 2),
		};
		poster.style.transform = tf;
		// linea dei passi: dal primo all'ultimo pallino
		const a = passi[0].offsetTop + 13, b = passi[passi.length - 1].offsetTop + 13;
		lineaBox.style.top = a + 'px';
		lineaBox.style.height = Math.max(0, b - a) + 'px';
		lineaBox.style.bottom = 'auto';
	}

	function piazza(el, x, y, w, h, rot, op) {
		el.style.width = w.toFixed(1) + 'px';
		el.style.height = h.toFixed(1) + 'px';
		el.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0) rotate(' + rot.toFixed(2) + 'deg)';
		el.style.opacity = op == null ? '' : op.toFixed(3);
	}
	// interpolazione tra due rettangoli con un piccolo arco laterale
	function traRect(a, b, u, arco) {
		const r = { x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), w: lerp(a.w, b.w, u), h: lerp(a.h, b.h, u) };
		const s = Math.sin(Math.PI * u) * arco;
		r.x += s;
		r.y -= Math.abs(s) * 0.5;
		return r;
	}
	function mixRect(a, b, u) { return { x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), w: lerp(a.w, b.w, u), h: lerp(a.h, b.h, u) }; }

	// ---------- render ----------
	const stato = { p: 0 };
	function render() {
		if (!M) return;
		const P = stato.p;
		const fp = PASSI.map(([a, b]) => seg(P, a, b));

		// -- passi a destra
		let attivo = -1;
		PASSI.forEach(([a], k) => { if (P >= a) attivo = k; });
		passi.forEach((li, k) => {
			li.classList.toggle('attivo', k === attivo);
			li.classList.toggle('fatto', k < attivo);
		});
		const somma = fp.reduce((s, v) => s + v, 0);
		linea.style.transform = 'scaleY(' + clamp(somma / 3, 0, 1).toFixed(4) + ')';
		strumenti.forEach((s, k) => s.classList.toggle('attivo', k === [0, 2, 1, 3, 4][attivo + 1]));

		// -- carte: ingresso nella fila delle riprese
		const fCollage = COLLAGE.map((c, j) => ioc(seg(P, 0.8 + j * 0.03, 0.9 + j * 0.03)));
		const pr = M.poster;
		const fPila = morbido(seg(P, 0.79, 0.9));
		// tela stretta (mobile): la pila si rimpicciolisce di più e la locandina va al centro della tela
		const stretta = M.tela.w < pr.w * 1.9;
		const scalaPila = 1 - (stretta ? 0.24 : 0.12) * fPila;
		const spostaX = (M.tela.x + M.tela.w / 2 - (pr.x + pr.w / 2)) * fPila;
		const pcx = pr.x + pr.w / 2 + spostaX, pcy = pr.y + pr.h / 2;
		const kCarta = stretta ? 0.52 : 0.62;
		let nelleRiprese = 0;
		carte.forEach((c) => {
			const i = c.i;
			const s = M.slot[i];
			const [fx, fy, r0] = PARTENZE[i];
			const w0 = s.w * 2.3, h0 = s.h * 2.3;
			const da = { x: fx * M.W - w0 / 2, y: fy * M.H - h0 / 2, w: w0, h: h0 };
			const u = ioc(seg(P, 0.005 + i * 0.013, 0.09 + i * 0.013));
			let r = traRect(da, s, u, (i % 2 ? 1 : -1) * 50);
			let rot = lerp(r0, 0, u);
			let op = 1;
			if (u >= 1) nelleRiprese++;

			// passo 01: la prima carta sale dalla fila e prende il posto della foto
			if (i === 0) {
				const alza = seg(P, 0.14, 0.17);
				const v = ioc(seg(P, 0.17, 0.27));
				if (alza > 0) {
					r = { x: r.x, y: r.y - 10 * morbido(alza) * (1 - v), w: r.w, h: r.h };
					rot = -4 * morbido(alza) * (1 - v);
				}
				if (v > 0) { r = traRect(r, M.foto, v, -60); rot = lerp(rot, 0, v); }
				op = 1 - seg(P, 0.27, 0.29);
				if (alza > 0) nelleRiprese--;
			}
			// passo 04: quattro carte lasciano la fila e si impilano dietro la locandina
			const jc = COLLAGE.findIndex((cc) => cc[0] === i);
			if (jc >= 0 && fCollage[jc] > 0) {
				const [, dx0, dy, rr] = COLLAGE[jc];
				// su schermi stretti il collage si stringe per restare dentro la tela
				const cw = pr.w * kCarta * scalaPila, ch = cw * 4 / 3;
				const spazio = (M.tela.w / 2 - cw / 2 - 10) / (0.46 * pr.w);
				const dx = dx0 * clamp(spazio, 0.4, 1);
				const meta = { x: pcx + dx * pr.w - cw / 2, y: pcy + dy * pr.h - ch / 2, w: cw, h: ch };
				r = traRect(r, meta, fCollage[jc], (jc % 2 ? 1 : -1) * 40);
				rot = lerp(rot, rr, fCollage[jc]);
				nelleRiprese--;
			}
			piazza(c.el, r.x, r.y, r.w, r.h, rot, op);
			c.el.style.visibility = op <= 0.001 ? 'hidden' : '';
		});
		ripreseN.textContent = Math.max(0, nelleRiprese);

		// -- passo 01: foto sostituita
		const fFoto = seg(P, 0.27, 0.275);
		fotoB.style.opacity = fFoto;
		fotoB.style.transform = 'scale(' + (1 + 0.06 * (1 - fuori(seg(P, 0.27, 0.34)))).toFixed(4) + ')';

		// -- passo 02: titolo
		vuoto.style.opacity = (0.4 * (1 - seg(P, 0.35, 0.38))).toFixed(3);
		lettere.forEach((l, j) => {
			const q = fuori(seg(P, 0.37 + j * 0.009, 0.42 + j * 0.009));
			l.style.transform = q >= 1 ? 'none' : 'translate3d(0,' + ((1 - q) * 105).toFixed(2) + '%,0) rotate(' + ((1 - q) * 8).toFixed(2) + 'deg)';
		});

		// -- passo 03: tavolozza e colori in sequenza
		let fondo = BASE.fondo, testo = BASE.testo;
		let indice = 0;
		COLORI.forEach((c) => {
			const q = morbido(seg(P, c.da, c.a));
			fondo = mixColore(fondo, c.fondo, q);
			testo = mixColore(testo, c.testo, q);
			indice += q;
		});
		poster.style.backgroundColor = fondo;
		poster.style.color = testo;
		tela.style.backgroundColor = mixColore('#141311', fondo, 0.14);
		const fTav = fuori(seg(P, 0.54, 0.57)) * (1 - seg(P, 0.78, 0.81));
		tavolozza.style.opacity = fTav.toFixed(3);
		tavolozza.style.visibility = fTav > 0.01 ? 'visible' : 'hidden';
		tavolozza.style.transform = 'translate3d(' + ((1 - fTav) * 16).toFixed(1) + 'px,-50%,0)';
		const ia = clamp(indice - 1, 0, 3);
		const i0 = Math.floor(ia), i1 = Math.min(3, i0 + 1);
		const yA = lerp(M.campioni[i0], M.campioni[i1], ia - i0);
		anelloC.style.transform = 'translate3d(0,' + (yA - anelloC.offsetHeight / 2).toFixed(1) + 'px,0)';
		anelloC.style.opacity = seg(P, 0.575, 0.59).toFixed(3);

		// -- riquadro di selezione: foto → titolo → tutta la locandina
		const vT = ioc(seg(P, 0.34, 0.37));
		const vF = ioc(seg(P, 0.54, 0.57));
		let rs = mixRect(M.selFoto, M.selTitolo, vT);
		rs = mixRect(rs, M.selTutto, vF);
		piazza(selezione, rs.x, rs.y, rs.w, rs.h, 0, seg(P, 0.12, 0.15) * (1 - seg(P, 0.78, 0.81)));
		const nome = P < 0.355 ? 'Foto' : P < 0.555 ? 'Titolo' : 'Fondo';
		if (selNome.textContent !== nome) selNome.textContent = nome;

		// -- passo 04: la locandina si inclina e si rimpicciolisce sopra la pila
		poster.style.transform = fPila > 0 ? 'translate3d(' + spostaX.toFixed(1) + 'px,0,0) rotate(' + (-3 * fPila).toFixed(2) + 'deg) scale(' + scalaPila.toFixed(4) + ')' : '';
	}

	const tween = gsap.to(stato, {
		p: 1,
		ease: 'none',
		onUpdate: render,
		scrollTrigger: {
			trigger: '.passi',
			start: 'top top',
			end: () => '+=' + Math.round(innerHeight * 4.2),
			pin: '#palco',
			scrub: riduci ? true : 0.7,
			invalidateOnRefresh: true,
		},
	});
	const st = tween.scrollTrigger;

	ScrollTrigger.addEventListener('refresh', () => { misura(); render(); });
	misura();
	render();

	// clic su un passo o su un colore: lo scroll va al punto giusto e lo stato segue
	function vaiA(p) {
		const y = st.start + (st.end - st.start) * p;
		if (lenis) lenis.scrollTo(y, { duration: 1.4 });
		else window.scrollTo({ top: y, behavior: riduci ? 'auto' : 'smooth' });
	}
	passi.forEach((li, k) => li.querySelector('button').addEventListener('click', () => vaiA(VAI[k])));
	campioni.forEach((c, j) => c.addEventListener('click', () => vaiA(COLORI[j].a + 0.006)));

	window.addEventListener('load', () => ScrollTrigger.refresh());
})();
