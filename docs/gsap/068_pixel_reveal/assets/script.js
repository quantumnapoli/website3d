// 068 · Pixel Reveal
// Ogni immagine entra in vista a blocchi enormi e si affina a gradini fino alla risoluzione piena.

gsap.registerPlugin(ScrollTrigger);

// Smooth scroll: una sola istanza di Lenis agganciata al ticker di GSAP
const lenis = new Lenis({ lerp: 0.1 });
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add((t) => lenis.raf(t * 1000));
gsap.ticker.lagSmoothing(0);

const riduciMovimento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
// Dimensione del "pixel" a ogni gradino, in px del canvas finale (l'ultimo = nitido)
const GRADINI = [64, 32, 16, 8, 4, 1];

function caricaImmagine(src) {
	return new Promise((resolve, reject) => {
		const img = new Image();
		img.onload = () => resolve(img);
		img.onerror = reject;
		img.src = src;
	});
}

// Disegna l'immagine in modalità "cover" a blocchi di dimensione `blocco`
function disegna(canvas, img, blocco) {
	const ctx = canvas.getContext('2d');
	const w = canvas.width;
	const h = canvas.height;

	// Ritaglio cover
	const rImg = img.width / img.height;
	const rCan = w / h;
	let sw = img.width, sh = img.height, sx = 0, sy = 0;
	if (rImg > rCan) { sw = img.height * rCan; sx = (img.width - sw) / 2; }
	else { sh = img.width / rCan; sy = (img.height - sh) / 2; }

	if (blocco <= 1) {
		ctx.imageSmoothingEnabled = true;
		ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
		return;
	}

	// Disegno piccolo e poi ingrandito senza smoothing: blocchi netti
	const pw = Math.max(1, Math.ceil(w / blocco));
	const ph = Math.max(1, Math.ceil(h / blocco));
	const tmp = disegna.tmp || (disegna.tmp = document.createElement('canvas'));
	tmp.width = pw;
	tmp.height = ph;
	const tctx = tmp.getContext('2d');
	tctx.imageSmoothingEnabled = true;
	tctx.drawImage(img, sx, sy, sw, sh, 0, 0, pw, ph);

	ctx.imageSmoothingEnabled = false;
	ctx.clearRect(0, 0, w, h);
	ctx.drawImage(tmp, 0, 0, pw, ph, 0, 0, pw * blocco, ph * blocco);
}

function dimensiona(canvas) {
	const dpr = Math.min(window.devicePixelRatio || 1, 2);
	const r = canvas.getBoundingClientRect();
	canvas.width = Math.round(r.width * dpr);
	canvas.height = Math.round(r.height * dpr);
}

document.querySelectorAll('.pixel__item canvas').forEach(async (canvas) => {
	dimensiona(canvas);
	const img = await caricaImmagine(canvas.dataset.src);
	const dpr = Math.min(window.devicePixelRatio || 1, 2);
	const stato = { gradino: 0 };
	let ultimo = -1;

	const ridisegna = () => {
		const i = Math.round(stato.gradino);
		if (i === ultimo) return;
		ultimo = i;
		disegna(canvas, img, GRADINI[i] === 1 ? 1 : GRADINI[i] * dpr);
	};

	// Stato iniziale: blocchi enormi
	ridisegna();

	if (riduciMovimento) {
		stato.gradino = GRADINI.length - 1;
		ridisegna();
		return;
	}

	// Scatti discreti: ease "steps" per avere gradini visibili, non una dissolvenza
	gsap.to(stato, {
		gradino: GRADINI.length - 1,
		duration: 0.9,
		ease: `steps(${GRADINI.length - 1})`,
		onUpdate: ridisegna,
		scrollTrigger: {
			trigger: canvas,
			start: 'top 82%',
			// Torna pixelata quando esce sotto, così si può rivedere l'effetto
			toggleActions: 'play none none reverse',
		},
	});

	let timer;
	window.addEventListener('resize', () => {
		clearTimeout(timer);
		timer = setTimeout(() => { dimensiona(canvas); ultimo = -1; ridisegna(); }, 150);
	});
});
