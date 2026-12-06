/* 148 · Letter Flip Hover
   Ogni etichetta è divisa in caratteri; ogni carattere ha una copia di sé subito sotto (::after) e l'etichetta fa
   da maschera. All'hover tutti salgono di un'altezza con un leggero rimbalzo (back.out) e ritardo progressivo:
   la direzione del ritardo segue il verso del mouse (entrando da destra parte l'ultima lettera). In uscita tornano giù.
   Touch: al tocco una voce fa il giro e resta evidenziata (un secondo tocco la rimette a posto); i pulsanti fanno
   il giro completo, su e giù. All'apertura un autoplay dimostrativo fa girare alcune voci finché non si interagisce. */
(() => {
	const riduci = matchMedia('(prefers-reduced-motion: reduce)').matches;
	const IMG = 'assets/img/';

	// ------------------------------------------------------------ divisione in caratteri (niente SplitText)
	function dividi(el) {
		const testo = el.textContent.trim();
		el.setAttribute('aria-label', testo);
		el.textContent = '';
		return [...testo].map((ch) => {
			const s = document.createElement('span');
			s.className = 'lf__c';
			s.setAttribute('aria-hidden', 'true');
			const c = ch === ' ' ? ' ' : ch;
			s.textContent = c;
			s.dataset.c = c;
			el.appendChild(s);
			return s;
		});
	}

	// un "flipper" per ogni elemento interattivo: la voce intera reagisce, l'etichetta gira
	const flippers = [...document.querySelectorAll('.item, .chip, .btn')].map((el) => {
		const lf = el.querySelector('.lf');
		return { el, lf, chars: dividi(lf), su: false, attivo: false, tw: null, x: null, voce: el.classList.contains('item') };
	});

	function gira(f, su, da) {
		if (f.su === su && f.tw && f.tw.isActive()) return;
		f.su = su;
		if (f.tw) f.tw.kill();
		const n = f.chars.length;
		f.tw = gsap.to(f.chars, {
			yPercent: su ? -100 : 0,
			duration: riduci ? 0.01 : su ? 0.62 : 0.52,
			ease: su ? 'back.out(2.2)' : 'back.out(1.5)',
			stagger: riduci ? 0 : { each: n > 12 ? 0.018 : n > 8 ? 0.024 : 0.032, from: da },
			overwrite: true,
		});
		return f.tw;
	}

	// da che parte parte il ritardo: verso del movimento orizzontale, altrimenti lato rispetto al centro dell'etichetta
	function verso(f, e) {
		const r = f.lf.getBoundingClientRect();
		if (f.x !== null && Math.abs(e.clientX - f.x) > 1.5) return e.clientX < f.x ? 'end' : 'start';
		return e.clientX > r.left + r.width / 2 ? 'end' : 'start';
	}
	// per il tocco: la lettera più vicina al dito
	function vicino(f, x) {
		let best = 0, d = Infinity;
		f.chars.forEach((c, i) => { const r = c.getBoundingClientRect(); const dd = Math.abs(r.left + r.width / 2 - x); if (dd < d) { d = dd; best = i; } });
		return best;
	}

	// ------------------------------------------------------------ anteprima (desktop)
	const stack = document.querySelector('.preview__stack');
	const pn = document.querySelector('.preview__n');
	const pt = document.querySelector('.preview__t');
	let mostrata = null;
	function anteprima(f) {
		if (!f || !f.voce || mostrata === f) return;
		mostrata = f;
		const img = new Image();
		img.alt = '';
		img.src = IMG + f.el.dataset.img + '.jpg';
		stack.appendChild(img);
		pn.textContent = f.el.querySelector('.item__n').textContent;
		pt.textContent = f.lf.getAttribute('aria-label');
		if (riduci) { [...stack.children].slice(0, -1).forEach((v) => v.remove()); return; }
		// la nuova foto sale dal basso come le lettere
		gsap.fromTo(img, { clipPath: 'inset(100% 0% 0% 0%)', scale: 1.08 }, {
			clipPath: 'inset(0% 0% 0% 0%)', scale: 1, duration: 0.8, ease: 'expo.out',
			onComplete: () => { [...stack.children].forEach((v) => { if (v !== stack.lastElementChild) v.remove(); }); },
		});
	}
	anteprima(flippers.find((f) => f.voce));

	function accendi(f, da) { gira(f, true, da); f.el.classList.add('is-on'); anteprima(f); }
	function spegni(f, da) { if (f.attivo) return; gira(f, false, da); f.el.classList.remove('is-on'); }

	// ------------------------------------------------------------ interazione
	let tipo = 'mouse';
	flippers.forEach((f) => {
		f.el.addEventListener('pointerdown', (e) => { tipo = e.pointerType; ferma(); });
		f.el.addEventListener('pointerenter', (e) => {
			if (e.pointerType !== 'mouse') return;
			ferma();
			accendi(f, verso(f, e));
			f.x = e.clientX;
		});
		f.el.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') f.x = e.clientX; });
		f.el.addEventListener('pointerleave', (e) => {
			if (e.pointerType !== 'mouse') return;
			spegni(f, verso(f, e));
			f.x = null;
		});
		f.el.addEventListener('focus', () => { ferma(); accendi(f, 'start'); });
		f.el.addEventListener('blur', () => spegni(f, 'start'));
		f.el.addEventListener('click', (e) => {
			e.preventDefault(); // demo: i link non portano altrove
			const tocco = tipo !== 'mouse';
			const da = e.clientX ? vicino(f, e.clientX) : 'start';
			if (!f.voce) {
				// pulsanti: giro completo, su e poi giù
				if (!tocco) return;
				gira(f, true, da).then(() => gsap.delayedCall(0.35, () => spegni(f, 'end')));
				return;
			}
			// voci: al tocco (o al clic) restano evidenziate; un secondo tocco le rimette a posto
			if (f.attivo) { f.attivo = false; f.el.classList.remove('is-active'); spegni(f, da); return; }
			flippers.forEach((g) => { if (g.voce && g.attivo && g !== f) { g.attivo = false; g.el.classList.remove('is-active'); spegni(g, 'start'); } });
			f.attivo = true;
			f.el.classList.add('is-active');
			accendi(f, da);
		});
	});

	// ------------------------------------------------------------ apertura e autoplay dimostrativo
	const voci = flippers.filter((f) => f.voce);
	const filetti = document.querySelectorAll('.list li');
	if (!riduci) {
		gsap.fromTo(filetti, { '--filo': 0 }, { '--filo': 1, duration: 1.2, ease: 'power3.inOut', stagger: 0.06 });
		gsap.from(voci.map((f) => f.chars), { yPercent: 100, duration: 0.9, ease: 'power3.out', stagger: 0.012, delay: 0.15 });
		gsap.from('.top, .menu__kicker, .preview, .actions', { opacity: 0, y: 14, duration: 0.9, ease: 'power3.out', stagger: 0.08, delay: 0.3 });
	}

	const ORDINE = [0, 3, 1, 5, 2, 6, 4];
	let passo = 0, timer = null, inDemo = new Set(), finita = false;
	function demo() {
		const f = voci[ORDINE[passo % ORDINE.length]];
		passo++;
		const da = passo % 2 ? 'start' : 'end';
		inDemo.add(f);
		accendi(f, da);
		gsap.delayedCall(2.1, () => { if (!finita && inDemo.has(f)) { spegni(f, da === 'start' ? 'end' : 'start'); inDemo.delete(f); } });
		timer = gsap.delayedCall(1.6, demo);
	}
	function ferma() {
		if (finita) return;
		finita = true;
		if (timer) timer.kill();
		inDemo.forEach((f) => spegni(f, 'start'));
		inDemo.clear();
	}
	if (!riduci) gsap.delayedCall(1.0, demo);
	// qualunque movimento vero del mouse sulla pagina (o un tasto) chiude la demo
	let mosse = 0;
	addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && ++mosse > 3) ferma(); }, { passive: true });
	addEventListener('keydown', ferma);
})();
