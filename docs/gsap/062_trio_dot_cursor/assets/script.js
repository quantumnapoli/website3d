// 062 · Trio Dot Cursor
// Tre punti: il primo segue il puntatore senza ritardo, gli altri due con interpolazioni diverse.
// I punti usano mix-blend-mode: difference, quindi si invertono da soli sui fondi scuri.
// Sopra gli elementi con data-cursor compare un'etichetta che cambia colore secondo il fondo.
// Su touch il cursore resta nascosto e il tap disegna un'onda breve.

(() => {
	const root = document.documentElement;
	const trio = document.querySelector('.trio');
	const [d1, d2, d3] = trio.querySelectorAll('.trio-dot');
	const label = trio.querySelector('.trio-label');
	const labelText = trio.querySelector('.trio-label-text');

	const target = { x: -100, y: -100 };
	const p2 = { x: -100, y: -100 };
	const p3 = { x: -100, y: -100 };
	let started = false;
	let hovered = null;
	const s1 = { v: 1 }; // scala del primo punto, animata da GSAP e applicata nel ticker

	const themeAt = (x, y) => {
		const el = document.elementFromPoint(x, y);
		const sec = el && el.closest('[data-theme]');
		return sec ? sec.dataset.theme : 'light';
	};

	// etichetta: entra con una maschera orizzontale
	gsap.set(label, { clipPath: 'inset(0 100% 0 0 round 999px)' });
	function showLabel(text) {
		labelText.textContent = text;
		gsap.to(label, { clipPath: 'inset(0 0% 0 0 round 999px)', duration: 0.45, ease: 'power3.out', overwrite: true });
		gsap.to(s1, { v: 1.6, duration: 0.35, ease: 'power3.out', overwrite: true });
	}
	function hideLabel() {
		gsap.to(label, { clipPath: 'inset(0 100% 0 0 round 999px)', duration: 0.3, ease: 'power2.in', overwrite: true });
		gsap.to(s1, { v: 1, duration: 0.35, ease: 'power3.out', overwrite: true });
	}

	window.addEventListener('pointermove', (e) => {
		if (e.pointerType !== 'mouse') return;
		target.x = e.clientX;
		target.y = e.clientY;
		if (!started) {
			started = true;
			root.classList.add('has-trio');
			p2.x = p3.x = target.x;
			p2.y = p3.y = target.y;
		}
		const el = e.target.closest ? e.target.closest('[data-cursor]') : null;
		if (el !== hovered) {
			hovered = el;
			if (el) showLabel(el.dataset.cursor); else hideLabel();
		}
	}, { passive: true });

	document.addEventListener('pointerleave', () => gsap.to(trio, { opacity: 0, duration: 0.2 }));
	document.addEventListener('pointerenter', () => gsap.to(trio, { opacity: 1, duration: 0.2 }));

	let frame = 0;
	gsap.ticker.add((time, deltaMs) => {
		if (!started) return;
		// interpolazione indipendente dal frame rate
		const k2 = 1 - Math.pow(1 - 0.2, deltaMs / 16.667);
		const k3 = 1 - Math.pow(1 - 0.09, deltaMs / 16.667);
		p2.x += (target.x - p2.x) * k2; p2.y += (target.y - p2.y) * k2;
		p3.x += (target.x - p3.x) * k3; p3.y += (target.y - p3.y) * k3;

		d1.style.transform = `translate3d(${target.x}px, ${target.y}px, 0) scale(${s1.v.toFixed(3)})`;
		d2.style.transform = `translate3d(${p2.x}px, ${p2.y}px, 0)`;
		d3.style.transform = `translate3d(${p3.x}px, ${p3.y}px, 0)`;
		label.style.transform = `translate3d(${target.x + 16}px, ${target.y + 14}px, 0)`;

		// il tema del fondo si controlla ogni 6 frame, basta e costa poco
		if (++frame % 6 === 0) trio.classList.toggle('on-dark', themeAt(target.x, target.y) === 'dark');
	});

	// ---------- Touch: onda nel punto toccato ----------
	window.addEventListener('pointerdown', (e) => {
		if (e.pointerType === 'mouse') return;
		const wave = document.createElement('span');
		wave.className = 'tap-wave';
		if (themeAt(e.clientX, e.clientY) === 'dark') wave.classList.add('on-dark');
		wave.style.left = `${e.clientX}px`;
		wave.style.top = `${e.clientY}px`;
		document.body.appendChild(wave);
		gsap.fromTo(wave, { scale: 0.2, opacity: 1 }, {
			scale: 1.6, opacity: 0, duration: 0.7, ease: 'power2.out', onComplete: () => wave.remove(),
		});
	}, { passive: true });

	// demo: i link non navigano
	document.querySelectorAll('a[href="#"]').forEach((a) => a.addEventListener('click', (e) => e.preventDefault()));
})();
