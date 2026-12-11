// 156 · Card Stack Through Sentence
// Sezione fissata: una frase su una riga scorre da destra a sinistra; un mazzo di sette carte la attraversa
// da sinistra a destra ondeggiando e ruotando, e si apre e si richiude a ventaglio intorno a un perno comune.
// Ogni carta contiene una copia della frase con la trasformazione inversa della carta: la copia resta ferma
// esattamente sopra la frase vera e si vede solo dentro i bordi della carta, con un colore proprio.
// Tutto è DOM con transform 2D (niente WebGL), aggiornato in un solo ciclo sul ticker di GSAP.
(() => {
	gsap.registerPlugin(ScrollTrigger);

	const pin = document.querySelector('.cs-pin');
	const riga = document.querySelector('.cs-riga');
	const carte = [...document.querySelectorAll('.cs-carta')];
	const barra = document.querySelector('.cs-barra i');
	const NC = carte.length;

	// ---------- Lenis (una sola istanza, sincronizzata col ticker GSAP) ----------
	const lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
	lenis.on('scroll', ScrollTrigger.update);
	gsap.ticker.add((t) => lenis.raf(t * 1000));
	gsap.ticker.lagSmoothing(0);

	// ---------- copia della frase dentro ogni carta ----------
	const copie = carte.map((c) => {
		// stessa frase, ma come paragrafo nascosto ai lettori di schermo (il mazzo è già aria-hidden)
		const p = document.createElement('p');
		p.className = 'cs-copia';
		p.innerHTML = riga.innerHTML;
		c.append(p);
		return p;
	});

	// ---------- misure ----------
	const M = { W: 1, H: 1, larghezzaRiga: 1, altezzaRiga: 1, w: 1, h: 1 };
	function misura() {
		M.W = pin.clientWidth;
		M.H = pin.clientHeight;
		M.larghezzaRiga = riga.offsetWidth;
		M.altezzaRiga = riga.offsetHeight;
		M.w = carte[0].offsetWidth;
		M.h = carte[0].offsetHeight;
	}
	misura();

	let progresso = 0;
	const st = ScrollTrigger.create({
		trigger: pin,
		start: 'top top',
		end: () => '+=' + Math.round(Math.max(window.innerHeight * 3, M.larghezzaRiga * 0.8)),
		pin: true,
		anticipatePin: 1,
		invalidateOnRefresh: true,
		onRefreshInit: misura,
		onUpdate: (self) => { progresso = self.progress; },
	});
	window.addEventListener('load', () => { misura(); ScrollTrigger.refresh(); });
	if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { misura(); ScrollTrigger.refresh(); });

	const lerp = (a, b, t) => a + (b - a) * t;
	const morbido = (x) => x * x * (3 - 2 * x);

	// ---------- un solo ciclo ----------
	let pS = 0;
	let tPrec = performance.now();
	function disegna() {
		const ora = performance.now();
		const dt = Math.min(0.1, (ora - tPrec) / 1000);
		tPrec = ora;
		// leggero inseguimento: su touch lo scroll nativo arriva a scatti
		pS += (progresso - pS) * (1 - Math.exp(-dt * 9));
		const p = pS;
		const { W, H, w, h } = M;
		const mobile = W <= 760;

		// la frase: da destra verso sinistra
		const tx = lerp(W * 0.55, W * 0.45 - M.larghezzaRiga, p);
		const ty = H * 0.5 - M.altezzaRiga * 0.54;
		riga.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0)`;

		// il mazzo: da sinistra verso destra, con un'onda che attraversa la riga due volte
		for (let i = 0; i < NC; i++) {
			// le carte in fondo al mazzo arrivano un soffio dopo
			const q = Math.min(1, Math.max(0, p - (NC - 1 - i) * 0.0035));
			// da fuori a sinistra a fuori a destra (margine in pixel: vale anche su schermi stretti)
			const fuori = h * 0.95;
			const cx0 = lerp(-fuori, W + fuori, q * 0.75 + morbido(q) * 0.25);
			const cy0 = H * 0.5 + Math.sin(q * Math.PI * 2.2 - 0.6) * H * (mobile ? 0.1 : 0.13);
			// rotazione del mazzo intero
			const rot = lerp(-0.55, 0.5, q) + Math.sin(q * Math.PI * 3) * 0.14;
			// ventaglio: chiuso all'ingresso, si apre attraversando la frase, ha un respiro a metà e si richiude all'uscita
			const apri = Math.pow(Math.sin(Math.PI * q), 1.3) * (0.86 + 0.14 * Math.cos(q * Math.PI * 6));
			const passoAng = (mobile ? 0.14 : 0.17) * apri;
			const phi = rot + (i - (NC - 1) / 2) * passoAng;
			// perno sotto il mazzo: chiuso, il centro del mazzo coincide con (cx0, cy0)
			const L = h * 0.82;
			const px = cx0 - Math.sin(rot) * L;
			const py = cy0 + Math.cos(rot) * L;
			const cx = px + Math.sin(phi) * L;
			const cy = py - Math.cos(phi) * L;
			// piccolo sollevamento delle carte esterne mentre il ventaglio si apre
			const sc = 1 + apri * 0.025 * Math.abs(i - (NC - 1) / 2);
			carte[i].style.transform =
				`translate3d(${cx.toFixed(2)}px, ${cy.toFixed(2)}px, 0) rotate(${phi.toFixed(4)}rad) scale(${sc.toFixed(4)}) translate(${(-w / 2).toFixed(2)}px, ${(-h / 2).toFixed(2)}px)`;
			// trasformazione inversa: la copia torna esattamente sopra la frase vera
			copie[i].style.transform =
				`translate(${(w / 2).toFixed(2)}px, ${(h / 2).toFixed(2)}px) scale(${(1 / sc).toFixed(5)}) rotate(${(-phi).toFixed(4)}rad) translate3d(${(tx - cx).toFixed(2)}px, ${(ty - cy).toFixed(2)}px, 0)`;
		}
		barra.style.transform = `scaleX(${p.toFixed(4)})`;
	}
	gsap.ticker.add(disegna);
	disegna();
})();
