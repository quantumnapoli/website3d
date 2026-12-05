// 076 · Resize Easter Egg
// Quando il foglio si stringe (resize della finestra, rotazione del telefono, o il pulsante di simulazione)
// le lettere del titolo si ammassano e protestano; quando ti fermi si ricompongono.
// Un solo meccanismo: ResizeObserver sulla larghezza del foglio.

const riduciMovimento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const stage = document.querySelector('.squeeze__stage');
const titolo = document.querySelector('.squeeze__title');
const fumetto = document.querySelector('.squeeze__bubble');
const bottone = document.querySelector('.squeeze__btn');

// Spezzo il titolo in lettere, tenendo unite le parole
titolo.innerHTML = titolo.textContent
	.split(' ')
	.map((parola) => `<span class="w" aria-hidden="true">${[...parola].map((c) => `<span class="l">${c}</span>`).join('')}</span>`)
	.join(' ');
const lettere = [...titolo.querySelectorAll('.l')];

const BATTUTE_STRETTA = ['Ehi, piano.', 'Mi state stringendo!', 'Qui manca l\'aria.', 'Ho bisogno di spazio!', 'Basta, basta!'];
const BATTUTE_LARGA = ['Ah, finalmente aria.', 'Così sì che si respira.'];
const BATTUTE_FINE = ['Ok, ci sto.', 'Mi ricompongo.', 'Grazie.'];

let larghezzaRiposo = stage.getBoundingClientRect().width;
let inMovimento = false;
let timerRiposo;
let ultimaBattuta = '';
let livelloBattuta = -1;

function dici(testo) {
	if (testo === ultimaBattuta) return;
	ultimaBattuta = testo;
	fumetto.textContent = testo;
	gsap.fromTo(fumetto, { opacity: 0, scale: 0.7, y: 10 }, { opacity: 1, scale: 1, y: 0, duration: 0.35, ease: 'back.out(2.2)' });
}

function scegli(lista, livello) {
	return lista[Math.min(lista.length - 1, Math.floor(livello * lista.length))];
}

function reagisci(larghezza) {
	// Tensione: >0 quando si stringe, <0 quando si allarga
	const tensione = gsap.utils.clamp(-1, 1, ((larghezzaRiposo - larghezza) / larghezzaRiposo) * 2.4);
	const stretta = Math.max(0, tensione);
	const ampiezza = riduciMovimento ? 0.25 : 1;

	// offsetLeft ignora i transform: le distanze dal centro non si accumulano tra un frame e l'altro
	const centro = titolo.offsetLeft + titolo.offsetWidth / 2;

	lettere.forEach((l, i) => {
		const verso = centro - (l.offsetLeft + l.offsetWidth / 2);
		gsap.to(l, {
			// Ammassate verso il centro, ruotate e sobbalzanti in proporzione alla stretta
			x: verso * stretta * 0.28,
			y: (Math.random() - 0.5) * 60 * stretta * ampiezza - (tensione < 0 ? Math.sin(i) * 14 * -tensione : 0),
			rotation: (Math.random() - 0.5) * 50 * stretta * ampiezza,
			scaleX: 1 - stretta * 0.25,
			scaleY: 1 + stretta * 0.18 + (tensione < 0 ? -tensione * 0.08 : 0),
			duration: 0.22,
			ease: 'power2.out',
			overwrite: true,
		});
	});

	// Battuta in base al livello (cambia solo se sale di livello)
	if (stretta > 0.08) {
		const livello = Math.floor(stretta * BATTUTE_STRETTA.length);
		if (livello > livelloBattuta) {
			livelloBattuta = livello;
			dici(scegli(BATTUTE_STRETTA, stretta));
		}
	} else if (tensione < -0.15 && livelloBattuta < 0) {
		livelloBattuta = 0;
		dici(BATTUTE_LARGA[Math.floor(Math.random() * BATTUTE_LARGA.length)]);
	}
}

function riposa() {
	inMovimento = false;
	livelloBattuta = -1;
	larghezzaRiposo = stage.getBoundingClientRect().width;
	gsap.to(lettere, {
		x: 0, y: 0, rotation: 0, scaleX: 1, scaleY: 1,
		duration: riduciMovimento ? 0.3 : 1.1,
		ease: 'elastic.out(1, 0.4)',
		stagger: { each: 0.025, from: 'center' },
		overwrite: true,
	});
	if (ultimaBattuta) {
		dici(BATTUTE_FINE[Math.floor(Math.random() * BATTUTE_FINE.length)]);
		gsap.to(fumetto, { opacity: 0, duration: 0.4, delay: 1.4, onComplete: () => { ultimaBattuta = ''; } });
	}
}

let primo = true;
const osservatore = new ResizeObserver(([voce]) => {
	if (primo) { primo = false; return; } // la prima notifica arriva al caricamento
	const larghezza = voce.contentRect.width;
	if (!inMovimento) inMovimento = true;
	reagisci(larghezza);
	clearTimeout(timerRiposo);
	timerRiposo = setTimeout(riposa, 450);
});
osservatore.observe(stage);

// Su telefono: rotazione e cambi del visualViewport (barra indirizzi, tastiera) passano dallo stesso osservatore
// perché cambiano la larghezza del foglio; per la rotazione forzo una scossa anche se la larghezza aumenta.
window.addEventListener('orientationchange', () => {
	larghezzaRiposo = Math.max(larghezzaRiposo, window.innerWidth, window.innerHeight);
});

// --- Simulazione: stringo il foglio a mano, per chi non può ridimensionare la finestra ----
bottone.addEventListener('click', () => {
	bottone.disabled = true;
	const larghezza = stage.getBoundingClientRect().width;
	gsap.timeline({ onComplete: () => { bottone.disabled = false; gsap.set(stage, { clearProps: 'width' }); } })
		.to(stage, { width: larghezza * 0.72, duration: 0.5, ease: 'power2.inOut' })
		.to(stage, { width: larghezza * 0.5, duration: 0.7, ease: 'power1.inOut' })
		.to(stage, { width: larghezza * 0.42, duration: 0.6, ease: 'power1.inOut' })
		.to(stage, { width: larghezza, duration: 0.9, ease: 'power3.inOut', delay: 0.35 });
});
