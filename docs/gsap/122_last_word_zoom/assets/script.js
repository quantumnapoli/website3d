// 122 · Last Word Zoom
// 1) la citazione si accende parola per parola con lo scroll;
// 2) la camera vola dentro l'asta della «l» dell'ultima parola finché la foto riempie lo schermo.
// La foto NON è uno sfondo del testo (si sgranerebbe a 80×): è ferma a tutto schermo, e sopra c'è un velo nero in
// mix-blend-mode multiply che contiene una copia identica della frase dove solo l'ultima parola è bianca.
// Bianco × foto = foto, nero × foto = nero: scalando la copia, la "finestra" a forma di lettera si allarga sulla foto.
gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });

const riduci = matchMedia('(prefers-reduced-motion: reduce)').matches;
const tocco = matchMedia('(hover: none), (pointer: coarse)').matches;

const lenis = new Lenis({ lerp: 0.1 });
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add((t) => lenis.raf(t * 1000));
gsap.ticker.lagSmoothing(0);

// tutto il resto in un blocco: lenis.min.js lascia nomi brevi nello scope globale
{
	const scena = document.querySelector('.scena');
	const camTesto = document.querySelector('.camera--testo');
	const camMaschera = document.querySelector('.camera--maschera');
	const maschera = document.querySelector('.maschera');
	const foto = document.querySelector('.scena__foto img');
	const velo = document.querySelector('.scena__velo');
	const fine = gsap.utils.toArray('.scena__fine > *');

	// divide la frase in parole (l'ultima resta intera nel suo span)
	const p = camTesto.querySelector('.citazione__frase p');
	const ultima = p.querySelector('.ultima');
	const testoPrima = p.firstChild.textContent;
	p.firstChild.remove();
	const frag = document.createDocumentFragment();
	testoPrima.split(/(\s+)/).forEach((pezzo) => {
		if (!pezzo) return;
		if (/^\s+$/.test(pezzo)) { frag.appendChild(document.createTextNode(' ')); return; }
		const s = document.createElement('span');
		s.className = 'parola';
		s.textContent = pezzo;
		frag.appendChild(s);
	});
	p.insertBefore(frag, ultima);

	// copia identica nel velo (stesse misure, stessa impaginazione)
	const copia = camTesto.firstElementChild.cloneNode(true);
	copia.setAttribute('aria-hidden', 'true');
	camMaschera.appendChild(copia);
	const parole = [...camTesto.querySelectorAll('.parola')];
	const ultimaMaschera = camMaschera.querySelector('.ultima');

	const clamp01 = (v) => Math.min(1, Math.max(0, v));
	const tratto = (v, a, b) => clamp01((v - a) / (b - a));
	const ease = (t) => -(Math.cos(Math.PI * t) - 1) / 2;

	// centro dell'asta della «l» e scala finale, misurati senza trasformazioni
	let O = { x: 0, y: 0 };
	let S_FINE = 60;
	let W = 1;
	let H = 1;
	function misura() {
		camTesto.style.transform = 'none';
		const r = document.createRange();
		const nodo = ultima.firstChild;
		r.setStart(nodo, 0);
		r.setEnd(nodo, 1);
		const box = r.getBoundingClientRect();
		const sc = scena.getBoundingClientRect();
		const fs = parseFloat(getComputedStyle(ultima).fontSize);
		O = { x: box.left - sc.left + box.width * 0.5, y: box.top - sc.top + box.height * 0.52 };
		W = sc.width;
		H = sc.height;
		// l'asta di un bastoni nerissimo è circa 0,19 em: deve diventare più larga dello schermo
		S_FINE = (Math.max(W, H * 0.3) * 1.35) / (fs * 0.19);
	}

	function disegna(v) {
		// 1) parole che si accendono in sequenza
		const n = parole.length + 1;
		const accendi = tratto(v, 0.02, 0.42) * (n + 1.5);
		parole.forEach((el, i) => {
			el.style.opacity = 0.16 + 0.84 * clamp01(accendi - i);
		});
		const lUltima = clamp01(accendi - parole.length - 0.3);
		const g = Math.round(40 + 215 * lUltima);
		ultimaMaschera.style.color = `rgb(${g},${g},${g})`;

		// 2) volo dentro la «l»: scala esponenziale attorno all'asta, che scivola al centro dello schermo
		const z = ease(tratto(v, 0.46, 0.9));
		const s = Math.pow(S_FINE, z);
		const c = ease(tratto(v, 0.46, 0.72));
		const tx = (W / 2 - O.x) * c;
		const ty = (H / 2 - O.y) * c;
		// con origine 0 0: punto O → O + t, scalato attorno a O
		const m = `translate(${tx}px, ${ty}px) translate(${O.x}px, ${O.y}px) scale(${s}) translate(${-O.x}px, ${-O.y}px)`;
		camTesto.style.transform = m;
		camMaschera.style.transform = m;

		// in fondo il velo svanisce del tutto (nessun filo nero ai bordi)
		maschera.style.opacity = 1 - tratto(v, 0.84, 0.92);
		foto.style.transform = `scale(${1.25 - 0.25 * ease(tratto(v, 0.46, 1))})`;

		const msg = tratto(v, 0.9, 0.98);
		velo.style.opacity = msg;
		fine.forEach((el, i) => {
			const t = clamp01(msg * 1.4 - i * 0.4);
			el.style.opacity = t;
			el.style.transform = `translateY(${(1 - t) * 24}px)`;
		});
	}

	const stato = { p: 0 };
	misura();
	disegna(0);
	// i font di sistema possono cambiare le misure: si rimisura quando sono pronti
	document.fonts.ready.then(() => { misura(); disegna(stato.p); });

	gsap.to(stato, {
		p: 1,
		ease: 'none',
		onUpdate: () => disegna(stato.p),
		scrollTrigger: {
			trigger: scena,
			start: 'top top',
			end: () => '+=' + Math.round(innerHeight * (riduci ? 1 : 3.4)),
			pin: true,
			scrub: riduci ? false : tocco ? 0.6 : true,
			invalidateOnRefresh: true,
			onRefresh: () => { misura(); disegna(stato.p); },
		},
	});
}
