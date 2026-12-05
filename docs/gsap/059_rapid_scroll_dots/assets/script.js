// 059 · Rapid Scroll Dots
// Se la velocità di scroll supera una soglia, l'interfaccia svanisce ed entra in scena una scia
// di 120 puntini grigi che si muove con la velocità. Quando rallenti i testi rientrano.

// IIFE: lenis.min.js definisce funzioni globali con nomi corti (W, w, z…), evitiamo collisioni
(() => {
const lenis = new Lenis({ lerp: 0.09 });
gsap.ticker.add((t) => lenis.raf(t * 1000));
gsap.ticker.lagSmoothing(0);

const ui = document.querySelector('.rapid-ui');
const canvas = document.querySelector('.rapid-dots');
const ctx = canvas.getContext('2d');

let W = 0;
let H = 0;
let dpr = 1;
const dots = [];
const COUNT = 120;

function resize() {
	dpr = Math.min(window.devicePixelRatio, 2);
	W = window.innerWidth;
	H = window.innerHeight;
	canvas.width = W * dpr;
	canvas.height = H * dpr;
	ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
	layoutDots();
}

// i puntini stanno su colonne leggermente sfalsate: la scia sembra disegnata, non casuale
function layoutDots() {
	dots.length = 0;
	const cols = W < 600 ? 6 : 11;
	for (let i = 0; i < COUNT; i++) {
		const col = i % cols;
		const z = 0.35 + Math.random() * 0.65;
		dots.push({
			x: ((col + 0.5) / cols) * W + (Math.random() - 0.5) * (W / cols) * 0.35,
			y: Math.random() * (H + 200) - 100,
			z,
			r: 1.4 + z * 2.4,
		});
	}
}
resize();
window.addEventListener('resize', resize);

// ---------- Velocità e modalità ----------
const state = { mode: 0 };
let lastScroll = window.scrollY;
let speed = 0; // px per frame a 60 fps, smussata
let fast = false;
let slowSince = 0;

function enterFast() {
	fast = true;
	gsap.to(state, { mode: 1, duration: 0.5, ease: 'power1.inOut', overwrite: true });
}
function exitFast() {
	fast = false;
	gsap.to(state, { mode: 0, duration: 1, ease: 'power1.inOut', overwrite: true });
}

gsap.ticker.add((time, deltaMs) => {
	const dt = Math.max(deltaMs, 1) / 16.667;
	const y = window.scrollY;
	const v = (y - lastScroll) / dt; // velocità con segno
	lastScroll = y;
	speed += (v - speed) * 0.25;

	const threshold = H * 0.045;
	const abs = Math.abs(speed);
	if (!fast && abs > threshold) enterFast();
	if (fast) {
		if (abs < threshold * 0.4) {
			if (!slowSince) slowSince = time;
			if (time - slowSince > 0.25) exitFast();
		} else {
			slowSince = 0;
		}
	}

	// interfaccia: svanisce e scivola appena nella direzione del moto
	ui.style.opacity = (1 - state.mode).toFixed(3);
	ui.style.transform = `translate3d(0, ${(-Math.sign(speed) * state.mode * 24).toFixed(1)}px, 0)`;

	draw(dt);
});

function draw(dt) {
	ctx.clearRect(0, 0, W, H);
	if (state.mode < 0.01) return;

	ctx.lineCap = 'round';
	for (const d of dots) {
		const move = speed * d.z * 1.15 * dt;
		d.y -= move;
		// ricircolo verticale
		if (d.y < -120) d.y += H + 240;
		if (d.y > H + 120) d.y -= H + 240;

		// la scia si allunga con la velocità
		const tail = Math.max(-60, Math.min(60, speed * d.z * 0.55));
		ctx.strokeStyle = `rgba(166, 166, 166, ${(state.mode * (0.45 + 0.55 * d.z)).toFixed(3)})`;
		ctx.lineWidth = d.r * 2;
		ctx.beginPath();
		ctx.moveTo(d.x, d.y);
		ctx.lineTo(d.x, d.y + tail);
		ctx.stroke();
	}
}
})();
