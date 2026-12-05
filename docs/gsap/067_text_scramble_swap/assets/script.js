// 067 · Text Scramble Swap
// Il testo cambia passando per caratteri casuali che si stabilizzano da sinistra a destra.

const GLIFI = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ#%&*+=/<>0123456789';
const riduciMovimento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Rimescola el (span/link) da un testo al testo "verso": ritorna una Promise.
function scramble(el, verso, { durata = 0.9, stagger = 0.045 } = {}) {
	if (el._scrambleTween) el._scrambleTween.kill();
	if (riduciMovimento) { el.textContent = verso; return Promise.resolve(); }

	const da = el.textContent;
	const lunghezza = Math.max(da.length, verso.length);
	const stato = { p: 0 };
	// Ogni carattere si "blocca" a un istante diverso, da sinistra verso destra
	const totale = durata + lunghezza * stagger;

	return new Promise((resolve) => {
		el._scrambleTween = gsap.to(stato, {
			p: totale,
			duration: totale,
			ease: 'none',
			onUpdate() {
				let html = '';
				for (let i = 0; i < lunghezza; i++) {
					const blocco = i * stagger + durata * 0.6;
					const finale = verso[i] ?? '';
					if (stato.p >= blocco) {
						html += finale === ' ' ? '&nbsp;' : finale;
					} else if (stato.p >= i * stagger * 0.5) {
						// Carattere instabile: cambia a ogni frame
						const c = finale === ' ' ? ' ' : GLIFI[(Math.random() * GLIFI.length) | 0];
						html += `<span class="glitch">${c === ' ' ? '&nbsp;' : c}</span>`;
					} else {
						const vecchio = da[i] ?? '';
						html += vecchio === ' ' ? '&nbsp;' : vecchio;
					}
				}
				el.innerHTML = html;
			},
			onComplete() {
				el.textContent = verso;
				resolve();
			},
		});
	});
}

// --- Parola del titolo che ruota da sola ---------------------------------
const parola = document.querySelector('.scramble__word');
const parole = parola.dataset.words.split(',');
let indice = 0;

// Larghezza minima pari alla parola più lunga, così la riga non salta
function fissaLarghezza() {
	const misura = document.createElement('span');
	misura.className = parola.className;
	misura.style.cssText = 'position:absolute;visibility:hidden;';
	parola.parentNode.appendChild(misura);
	let max = 0;
	parole.forEach((p) => { misura.textContent = p; max = Math.max(max, misura.offsetWidth); });
	misura.remove();
	parola.style.minWidth = `${max}px`;
}
document.fonts.ready.then(fissaLarghezza);
window.addEventListener('resize', fissaLarghezza);

function prossimaParola() {
	indice = (indice + 1) % parole.length;
	scramble(parola, parole[indice], { durata: 0.5, stagger: 0.05 }).then(() => {
		gsap.delayedCall(1.8, prossimaParola);
	});
}
gsap.delayedCall(1.6, prossimaParola);

// --- Link che si rimescolano all'hover (o al tap su touch) ----------------
document.querySelectorAll('[data-scramble]').forEach((link) => {
	const testo = link.textContent;
	link.setAttribute('aria-label', testo);
	const avvia = () => scramble(link, testo, { durata: 0.35, stagger: 0.03 });

	link.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') avvia(); });
	link.addEventListener('focus', avvia);
	// Su touch: il tap rimescola (il link è dimostrativo, non naviga)
	link.addEventListener('click', (e) => { e.preventDefault(); avvia(); });
});
