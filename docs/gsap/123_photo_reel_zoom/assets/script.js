// 123 · Photo Reel Zoom
// Sezione fissata (pin + scrub). Un riquadro piccolo al centro sfoglia i ritratti come un flipbook
// mentre si allarga fino a tutto schermo; il fondo attorno cambia tinta a stacchi netti con ogni foto.
// Le foto sono impilate a pieno schermo e allineate sul volto (punti misurati a mano, in data-fx/fy/fh):
// il riquadro è un clip-path che si apre, e la pila scala attorno al volto, così il soggetto resta quasi fermo.

gsap.registerPlugin(ScrollTrigger);

const riduci = matchMedia('(prefers-reduced-motion: reduce)').matches;

// smooth scroll: una sola istanza di Lenis sincronizzata col ticker di GSAP (su touch resta lo scroll nativo)
if (!riduci) {
	const lenis = new Lenis({ lerp: 0.1 });
	lenis.on('scroll', ScrollTrigger.update);
	gsap.ticker.add((t) => lenis.raf(t * 1000));
	gsap.ticker.lagSmoothing(0);
}

const pin = document.querySelector('.reel__pin');
const frame = document.querySelector('.reel__frame');
const stack = document.querySelector('.reel__stack');
const shade = document.querySelector('.reel__shade');
const metas = document.querySelectorAll('.reel__meta');
const fine = document.querySelector('.reel__end');
const cur = document.querySelector('.reel__cur');
const nome = document.querySelector('.reel__name');
const foto = [...stack.querySelectorAll('img')];

// tinta del fondo e colore del testo per ciascuna foto: un colore in contrasto col fondale del ritratto,
// così il riquadro si stacca sempre dal fondo
const tinte = [
	{ fondo: '#e8d04a', testo: '#1b1d4a', nome: 'Limone' },
	{ fondo: '#1c2a52', testo: '#c3e3fb', nome: 'Notte' },
	{ fondo: '#c4311e', testo: '#fbe9dc', nome: 'Lacca' },
	{ fondo: '#f0b22e', testo: '#2a0b07', nome: 'Ambra' },
	{ fondo: '#1d6a4d', testo: '#f7c4d6', nome: 'Bosco' },
	{ fondo: '#efe5d6', testo: '#8a2410', nome: 'Panna' },
	{ fondo: '#13212e', testo: '#ebcaa6', nome: 'Inchiostro' },
];
const FOTOGRAMMI = 14;           // due giri completi dei 7 ritratti
const PARTENZA = 4;              // primo ritratto della sequenza: così l'ultimo fotogramma è il 4.jpg (fondo scuro, buono per il testo)
const FINE_CRESCITA = 0.7;       // frazione dello scroll dedicata a crescita e flipbook
const easeCrescita = gsap.parseEase('power2.inOut');

const lerp = (a, b, t) => a + (b - a) * t;
const clamp01 = (v) => Math.min(1, Math.max(0, v));

let W = 0, H = 0, tx = 0, ty = 0;   // dimensioni della scena e punto in cui cade il volto
let box = { w: 0, h: 0, cx: 0, cy: 0 };
let s0 = 0.4;                       // scala iniziale della pila dentro il riquadro piccolo
let attuale = -1;

// dispone ogni foto a pieno schermo (cover) con il volto nello stesso punto
function impagina() {
	W = pin.clientWidth;
	H = pin.clientHeight;
	tx = W * 0.5;
	ty = H * 0.42;
	let volti = 0;
	foto.forEach((img) => {
		const iw = img.naturalWidth || 648;
		const ih = img.naturalHeight || 868;
		const fx = +img.dataset.fx, fy = +img.dataset.fy, fh = +img.dataset.fh;
		// normalizzo a metà la grandezza dei volti: abbastanza per il flipbook, senza ingrandire troppo
		const k = Math.min(1.25, Math.max(1, Math.sqrt(0.3 / fh)));
		const s = Math.max(W / iw, H / ih) * 1.02 * k;
		const dw = iw * s, dh = ih * s;
		const x = Math.min(0, Math.max(W - dw, tx - fx * dw));
		const y = Math.min(0, Math.max(H - dh, ty - fy * dh));
		img.style.width = dw + 'px';
		img.style.height = dh + 'px';
		img.style.transform = `translate3d(${x}px, ${y}px, 0)`;
		volti += fh * dh;
	});
	volti /= foto.length;
	// riquadro di partenza: verticale 3:4, il volto sta nella metà alta
	box.h = Math.min(H * 0.36, W * 0.5 * 4 / 3);
	box.w = box.h * 0.75;
	box.cx = tx;
	box.cy = ty + box.h * 0.14;
	// il volto occupa circa metà del riquadro piccolo
	s0 = Math.min(0.8, Math.max(0.18, (box.h * 0.48) / volti));
	disegna(stato.p);
}

function mostra(f) {
	if (f === attuale) return;
	attuale = f;
	const i = (f + PARTENZA) % foto.length;
	foto.forEach((img, j) => img.classList.toggle('is-on', j === i));
	pin.style.setProperty('--fondo', tinte[i].fondo);
	pin.style.setProperty('--testo', tinte[i].testo);
	cur.textContent = String(f + 1).padStart(2, '0');
	nome.textContent = tinte[i].nome;
}

const stato = { p: 0 };

function disegna(p) {
	const lin = clamp01(p / FINE_CRESCITA);
	const g = easeCrescita(lin);

	// finestra: dal riquadro piccolo a tutto schermo
	const l = lerp(box.cx - box.w / 2, 0, g);
	const t = lerp(box.cy - box.h / 2, 0, g);
	const r = lerp(W - (box.cx + box.w / 2), 0, g);
	const b = lerp(H - (box.cy + box.h / 2), 0, g);
	const raggio = lerp(6, 0, g);
	frame.style.clipPath = `inset(${t}px ${r}px ${b}px ${l}px round ${raggio}px)`;

	// la pila cresce attorno al volto; a schermo pieno continua appena (respiro finale)
	const dopo = clamp01((p - FINE_CRESCITA) / (1 - FINE_CRESCITA));
	const scala = lerp(s0, 1, g) * (1 + dopo * 0.04);
	stack.style.transformOrigin = `${tx}px ${ty}px`;
	stack.style.transform = `scale(${scala})`;

	// flipbook a ritmo costante, l'ultimo fotogramma arriva quando la finestra è piena
	mostra(Math.min(FOTOGRAMMI - 1, Math.floor(lin * FOTOGRAMMI)));

	// i testi attorno si spengono quando la finestra li copre
	const via = 1 - clamp01((g - 0.5) / 0.25);
	metas.forEach((m) => { m.style.opacity = via; });

	// messaggio di chiusura sopra l'ultima foto
	const m = clamp01((p - 0.78) / 0.14);
	shade.style.opacity = clamp01((p - 0.72) / 0.14);
	fine.style.opacity = m;
	fine.style.transform = `translate3d(0, ${(1 - m) * 40}px, 0)`;
}

gsap.to(stato, {
	p: 1,
	ease: 'none',
	onUpdate: () => disegna(stato.p),
	scrollTrigger: {
		trigger: '.reel',
		pin: pin,
		start: 'top top',
		end: () => '+=' + Math.round(window.innerHeight * 3.4),
		scrub: 0.7,
		invalidateOnRefresh: true,
	},
});

ScrollTrigger.addEventListener('refreshInit', () => { attuale = -1; });
ScrollTrigger.addEventListener('refresh', impagina);

// le dimensioni vere delle foto arrivano al caricamento
Promise.all(foto.map((img) => (img.decode ? img.decode().catch(() => {}) : Promise.resolve()))).then(() => {
	impagina();
	ScrollTrigger.refresh();
});
impagina();
