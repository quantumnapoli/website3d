// 064 · Link Micro Interactions
// Un solo stato, .is-on, per hover del mouse, focus da tastiera e tap su touch.

(() => {
	document.querySelectorAll('.mi').forEach((el) => {
		let touchTimer = 0;
		el.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') el.classList.add('is-on'); });
		el.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') el.classList.remove('is-on'); });
		el.addEventListener('focus', () => { if (el.matches(':focus-visible')) el.classList.add('is-on'); });
		el.addEventListener('blur', () => el.classList.remove('is-on'));
		// touch: l'animazione parte al tocco e torna indietro da sola
		el.addEventListener('pointerdown', (e) => {
			if (e.pointerType === 'mouse') return;
			clearTimeout(touchTimer);
			el.classList.add('is-on');
			touchTimer = setTimeout(() => el.classList.remove('is-on'), 1100);
		});
		// demo: niente navigazione
		el.addEventListener('click', (e) => e.preventDefault());
	});
})();
