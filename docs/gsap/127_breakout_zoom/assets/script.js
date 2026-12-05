// 127 · Breakout Zoom
// Sezione fissata (pin + scrub). Dietro, un titolo gigante; in mezzo, una scheda stretta con il fondale beige della
// foto originale (un clip-path su un livello a tutto schermo); davanti, la lampada scontornata offline (WebP con alfa),
// posata nella scheda esattamente dove stava nella foto. Scheda e lampada hanno curve diverse: la scheda parte lenta,
// la lampada veloce, così per un tratto la testa della lampada esce dal bordo superiore e passa sopra il titolo.
// Alla fine la scheda è a tutto schermo e la lampada, ancora davanti, lascia spazio a un messaggio.

gsap.registerPlugin(ScrollTrigger);

const riduci = matchMedia('(prefers-reduced-motion: reduce)').matches;

if (!riduci) {
	const lenis = new Lenis({ lerp: 0.1 });
	lenis.on('scroll', ScrollTrigger.update);
	gsap.ticker.add((t) => lenis.raf(t * 1000));
	gsap.ticker.lagSmoothing(0);
}

const pin = document.querySelector('.breakout__pin');
const scheda = document.querySelector('.scheda');
const lampada = document.querySelector('.lampada');
const titolo = document.querySelector('.breakout__titolo');
const meta = document.querySelectorAll('.breakout__meta');
const fine = document.querySelector('.breakout__fine');

// posizione della lampada nella foto originale (639×854): riquadro 212×484 a partire da (214, 193)
const FOTO_R = 639 / 854;
const LAMP_H = 484 / 854;          // altezza della lampada rispetto alla foto
const LAMP_BASE = (193 + 484) / 854; // piede della lampada, dall'alto della foto
const LAMP_R = 424 / 968;          // proporzioni del ritaglio

const lerp = (a, b, t) => a + (b - a) * t;
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const eScheda = gsap.parseEase('power3.in');
const eSchedaFine = gsap.parseEase('power2.out');
const eLampada = gsap.parseEase('power2.out');
const eDue = gsap.parseEase('power2.inOut');

let W = 0, H = 0, verticale = false;
let g = {};
const stato = { p: 0 };

// fasi: 0–0.08 ferma · 0.08–0.45 la lampada cresce e sfonda · 0.1–0.8 la scheda si apre · 0.82–0.94 messaggio
const P_SFONDA = 0.45, P_PIENO = 0.8;

function schedaAl(p) {
	// scheda: lenta all'inizio, poi si apre di slancio
	const t = clamp01((p - 0.1) / (P_PIENO - 0.1));
	const k = t < 0.6 ? eScheda(t / 0.6) * 0.35 : 0.35 + eSchedaFine((t - 0.6) / 0.4) * 0.65;
	return {
		w: lerp(g.w0, W, k),
		h: lerp(g.h0, H, k),
		r: lerp(10, 0, k),
	};
}

function impagina() {
	W = pin.clientWidth;
	H = pin.clientHeight;
	verticale = W < H;
	// scheda stretta: più stretta delle proporzioni della foto, la lampada ci sta comunque
	const h0 = Math.min(H * 0.64, (W * (verticale ? 0.46 : 0.72)) / 0.52);
	const w0 = h0 * 0.52;
	const cy = H * 0.5;
	// lampada a scala 1: stessa grandezza e posizione che aveva nella foto inquadrata dalla scheda
	const lh = LAMP_H * h0;
	const lw = lh * LAMP_R;
	const baseY = cy - h0 / 2 + LAMP_BASE * h0;
	Object.assign(lampada.style, {
		width: lw + 'px',
		height: lh + 'px',
		left: W / 2 - lw / 2 + 'px',
		top: baseY - lh + 'px',
	});
	// a metà: la testa supera il bordo alto della scheda di circa un decimo dello schermo
	g = { w0, h0, lh, baseY };
	const meta1 = schedaAl(P_SFONDA);
	const dy1 = -H * 0.03;
	const topScheda = cy - meta1.h / 2;
	const s1 = (baseY + dy1 - (topScheda - H * (verticale ? 0.08 : 0.1))) / lh;
	// alla fine: grande, poggiata in basso; in orizzontale si sposta a destra per lasciare spazio al testo
	const hFin = H * (verticale ? 0.6 : 0.8);
	const s2 = hFin / lh;
	const dy2 = H * (verticale ? 0.965 : 0.93) - baseY;
	const dx2 = verticale ? 0 : W * 0.17;
	Object.assign(g, { dy1, s1, s2, dy2, dx2 });
	disegna();
}

function disegna() {
	const p = stato.p;
	const sc = schedaAl(p);
	const l = (W - sc.w) / 2, t = (H - sc.h) / 2;
	scheda.style.clipPath = `inset(${t}px ${l}px ${t}px ${l}px round ${sc.r}px)`;

	// lampada in due tratti: sfonda (veloce), poi si assesta a tutto schermo
	const a = eLampada(clamp01((p - 0.08) / (P_SFONDA - 0.08)));
	const b = eDue(clamp01((p - P_SFONDA) / (P_PIENO - P_SFONDA)));
	const s = lerp(lerp(1, g.s1, a), g.s2, b);
	const dx = lerp(0, g.dx2, b);
	const dy = lerp(lerp(0, g.dy1, a), g.dy2, b);
	const rot = lerp(lerp(0, -8, a), -3, b);
	lampada.style.transform = `translate3d(${dx}px, ${dy}px, 0) rotate(${rot}deg) scale(${s})`;

	// il titolo respira appena; le didascalie si spengono quando la scheda le copre
	titolo.style.transform = `translateY(-50%) scale(${1 + clamp01(p / P_PIENO) * 0.08})`;
	const via = 1 - clamp01((p - 0.3) / 0.2);
	meta.forEach((m) => { m.style.opacity = via; });

	const m = clamp01((p - 0.82) / 0.12);
	fine.style.opacity = m;
	fine.style.transform = verticale
		? `translate3d(0, ${(1 - m) * 30}px, 0)`
		: `translate3d(0, calc(-50% + ${(1 - m) * 30}px), 0)`;
}

gsap.to(stato, {
	p: 1,
	ease: 'none',
	onUpdate: disegna,
	scrollTrigger: {
		trigger: '.breakout',
		pin: pin,
		start: 'top top',
		end: () => '+=' + Math.round(window.innerHeight * 3.2),
		scrub: 0.8,
		invalidateOnRefresh: true,
	},
});

ScrollTrigger.addEventListener('refresh', impagina);
impagina();
