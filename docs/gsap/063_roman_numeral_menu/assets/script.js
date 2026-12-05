// 063 · Roman Numeral Menu
// I numeri romani sono "estrusi": 16 copie dello stesso testo sovrapposte in profondità
// (translateZ) dentro un contenitore preserve-3d, dalla più chiara davanti alla più scura dietro.
// Il contenitore ruota verso il puntatore; la voce sotto il puntatore ruota di più.
// L'apertura del menu è una tendina con clip-path e cubic-bezier(.77,0,.175,1).

(() => {
	const LAYERS = 16;
	const DEPTH = 1.7; // px tra uno strato e l'altro
	const root = document.body;
	const toggle = document.querySelector('.menu-toggle');
	const menu = document.querySelector('.menu');
	const items = [...document.querySelectorAll('.menu-item')];
	const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

	// costruzione degli strati
	const numerals = items.map((item) => {
		const el = item.querySelector('.numeral');
		const text = el.dataset.n;
		el.setAttribute('aria-hidden', 'true');
		for (let i = LAYERS - 1; i >= 0; i--) {
			const layer = document.createElement('span');
			layer.className = 'layer';
			layer.textContent = text;
			const t = i / (LAYERS - 1);
			// davanti chiaro, dietro sempre più scuro: il fianco del rilievo
			const c = Math.round(232 - t * 190);
			layer.style.color = i === 0 ? '#E8E8E8' : `rgb(${c}, ${c}, ${c - 4})`;
			layer.style.transform = `translateZ(${-i * DEPTH}px)`;
			el.appendChild(layer);
		}
		return { item, el, rx: 0, ry: 0, boost: 0, boostTarget: 0 };
	});

	// ---------- Apertura / chiusura ----------
	let open = false;
	function setOpen(v) {
		open = v;
		root.classList.toggle('is-open', v);
		toggle.setAttribute('aria-expanded', String(v));
		menu.setAttribute('aria-hidden', String(!v));
		if (v) setTimeout(() => items[0].focus({ preventScroll: true }), 500);
		else toggle.focus({ preventScroll: true });
	}
	toggle.addEventListener('click', () => setOpen(!open));
	window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && open) setOpen(false); });

	// ---------- Puntatore ----------
	const pointer = { x: window.innerWidth * 0.5, y: window.innerHeight * 0.5, mouse: false };
	window.addEventListener('pointermove', (e) => {
		if (e.pointerType !== 'mouse') return;
		pointer.x = e.clientX;
		pointer.y = e.clientY;
		pointer.mouse = true;
	}, { passive: true });

	numerals.forEach((n) => {
		n.item.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') n.boostTarget = 1; });
		n.item.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') n.boostTarget = 0; });
		n.item.addEventListener('focus', () => { if (!n.item.matches(':focus-visible')) return; n.boostTarget = 1; n.item.classList.add('is-active'); });
		n.item.addEventListener('blur', () => { n.boostTarget = 0; n.item.classList.remove('is-active'); });
		n.item.addEventListener('click', (e) => {
			e.preventDefault();
			// su touch il tap evidenzia la voce e fa girare il numero
			numerals.forEach((o) => { o.boostTarget = 0; o.item.classList.remove('is-active'); });
			n.boostTarget = 1;
			n.item.classList.add('is-active');
		});
	});

	// ---------- Loop ----------
	gsap.ticker.add((time) => {
		if (!open && !root.classList.contains('is-open')) return;
		const W = window.innerWidth;
		const H = window.innerHeight;
		numerals.forEach((n, i) => {
			let tx;
			let ty;
			if (pointer.mouse && !reduce) {
				const r = n.el.getBoundingClientRect();
				const cx = r.left + r.width / 2;
				const cy = r.top + r.height / 2;
				ty = ((pointer.x - cx) / W) * 70;   // rotateY verso il puntatore
				tx = -((pointer.y - cy) / H) * 50;  // rotateX
			} else {
				// senza mouse: oscillazione lenta, sfasata per riga
				ty = reduce ? 18 : Math.sin(time * 0.8 + i * 0.7) * 26;
				tx = reduce ? -8 : Math.cos(time * 0.6 + i * 0.9) * 10;
			}
			n.boost += (n.boostTarget - n.boost) * 0.08;
			n.ry += (ty + n.boost * 32 - n.ry) * 0.09;
			n.rx += (tx - n.rx) * 0.09;
			n.el.style.transform = `rotateX(${n.rx.toFixed(2)}deg) rotateY(${n.ry.toFixed(2)}deg)`;
		});
	});
})();
