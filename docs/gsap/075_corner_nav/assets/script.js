// 075 · Corner Nav
// Navigazione dai quattro angoli: un'icona quasi trasparente per angolo, che ogni tanto pulsa.
// Hover (mouse) o tap (touch) apre un pannello che cresce da quell'angolo.

const riduciMovimento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const angoli = [...document.querySelectorAll('[data-corner]')];
let aperto = null;

angoli.forEach((angolo) => {
	const btn = angolo.querySelector('.corner__btn');
	const pannello = angolo.querySelector('.corner__panel');
	const voci = pannello.children;

	gsap.set(pannello, { scale: 0.15, opacity: 0 });

	const tl = gsap.timeline({ paused: true })
		.set(pannello, { visibility: 'visible' })
		.to(pannello, { scale: 1, opacity: 1, duration: riduciMovimento ? 0.01 : 0.55, ease: 'expo.out' })
		.from(voci, { y: 18, opacity: 0, duration: 0.4, stagger: 0.06, ease: 'power3.out' }, '-=0.3');

	angolo._apri = () => {
		if (aperto && aperto !== angolo) aperto._chiudi();
		aperto = angolo;
		angolo.classList.add('is-open');
		btn.setAttribute('aria-expanded', 'true');
		tl.timeScale(1).play();
	};
	angolo._chiudi = () => {
		if (aperto === angolo) aperto = null;
		angolo.classList.remove('is-open');
		btn.setAttribute('aria-expanded', 'false');
		tl.timeScale(1.8).reverse();
	};

	// Mouse: apre al passaggio, chiude quando si esce da icona + pannello
	angolo.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') angolo._apri(); });
	angolo.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') angolo._chiudi(); });

	// Click/tap: alterna (serve su touch e da tastiera)
	btn.addEventListener('click', (e) => {
		// Col mouse il pannello è già aperto dall'hover: il click non lo richiude
		if (e.pointerType === 'mouse') { angolo._apri(); return; }
		if (angolo.classList.contains('is-open') && aperto === angolo) angolo._chiudi();
		else angolo._apri();
	});
});

// Tap fuori o Esc chiudono
document.addEventListener('pointerdown', (e) => {
	if (aperto && !aperto.contains(e.target)) aperto._chiudi();
});
document.addEventListener('keydown', (e) => {
	if (e.key === 'Escape' && aperto) {
		const btn = aperto.querySelector('.corner__btn');
		aperto._chiudi();
		btn.focus();
	}
});

// --- Richiamo: ogni tanto un angolo a caso pulsa per farsi notare --------
let ultimo = -1;
function richiama() {
	if (!aperto && !riduciMovimento) {
		let i;
		do { i = Math.floor(Math.random() * angoli.length); } while (i === ultimo);
		ultimo = i;
		const btn = angoli[i].querySelector('.corner__btn');
		btn.classList.remove('is-calling');
		void btn.offsetWidth; // riavvia l'animazione CSS
		btn.classList.add('is-calling');
		setTimeout(() => btn.classList.remove('is-calling'), 1400);
	}
	gsap.delayedCall(2.2 + Math.random() * 1.6, richiama);
}
gsap.delayedCall(1, richiama);

// --- Sfera centrale che respira ---------------------------------------------
if (!riduciMovimento) {
	gsap.to('.corners__orb', { scale: 1.04, duration: 3.2, ease: 'sine.inOut', yoyo: true, repeat: -1 });
	gsap.to('.corners__orb span', { scale: 1.12, opacity: 0, duration: 3.2, ease: 'sine.out', repeat: -1 });
}

// --- Pannello "Suono": equalizzatore dimostrativo ---------------------------
const toggle = document.querySelector('.corner__toggle');
const barre = gsap.utils.toArray('.corner__eq i');
let eq = null;
toggle.addEventListener('click', () => {
	const acceso = toggle.getAttribute('aria-pressed') !== 'true';
	toggle.setAttribute('aria-pressed', String(acceso));
	toggle.textContent = acceso ? 'Suono acceso' : 'Suono spento';
	if (eq) eq.kill();
	if (acceso && !riduciMovimento) {
		eq = gsap.to(barre, {
			scaleY: () => 2 + Math.random() * 4.5,
			duration: 0.28,
			ease: 'sine.inOut',
			stagger: { each: 0.05, repeat: -1, yoyo: true, repeatRefresh: true },
		});
	} else {
		eq = gsap.to(barre, { scaleY: 1, duration: 0.3 });
	}
});
