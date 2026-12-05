// 071 · Bouncing Line
// Ogni linea sotto un titolo è una corda: il puntatore che la attraversa la trascina,
// quando si allontana la rilascia e lei vibra con una molla smorzata.

const PUNTI = 48;          // punti della corda
const TENSIONE = 0.42;     // quanto i vicini si tirano tra loro
const RITORNO = 0.012;     // quanto ogni punto torna a zero
const ATTRITO = 0.035;     // smorzamento
const AGGANCIO = 46;       // px: distanza entro cui il puntatore afferra la corda
const MAX_TIRO = 70;       // px: oltre questa ampiezza la corda "scappa" e vibra

const riduciMovimento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const corde = [...document.querySelectorAll('.strings__line')].map((svg) => ({
	svg,
	path: svg.querySelector('path'),
	y: new Float32Array(PUNTI),
	v: new Float32Array(PUNTI),
	agganciata: false,
	rect: null,
}));

// Puntatore in coordinate viewport, con posizione precedente
const p = { x: -9999, y: -9999, px: -9999, py: -9999, attivo: false };
function muovi(x, y) {
	p.x = x;
	p.y = y;
	p.attivo = true;
}
window.addEventListener('pointermove', (e) => muovi(e.clientX, e.clientY));
// Su touch i pointermove si interrompono quando parte lo scroll: ascolto anche touchmove (passivo)
window.addEventListener('touchmove', (e) => { const t = e.touches[0]; muovi(t.clientX, t.clientY); }, { passive: true });
window.addEventListener('touchstart', (e) => { const t = e.touches[0]; p.px = p.x = t.clientX; p.py = p.y = t.clientY; }, { passive: true });
const rilascia = () => { p.attivo = false; p.x = p.y = -9999; };
window.addEventListener('pointerleave', rilascia);
window.addEventListener('touchend', rilascia);

function misura() {
	corde.forEach((c) => { c.rect = c.svg.getBoundingClientRect(); });
}
window.addEventListener('resize', misura);
window.addEventListener('scroll', misura, { passive: true });
misura();

function aggiorna(c) {
	const r = c.rect;
	const centroY = r.top + r.height / 2;
	const dy = p.y - centroY;
	const dentroX = p.x >= r.left && p.x <= r.right;

	// Attraversamento rapido: il puntatore è passato da un lato all'altro della linea
	const pdy = p.py - centroY;
	const attraversa = dentroX && p.py > -9000 && Math.sign(dy) !== Math.sign(pdy) && Math.abs(dy - pdy) > 2;

	if (dentroX && Math.abs(dy) < AGGANCIO) c.agganciata = true;
	if (c.agganciata && (!dentroX || Math.abs(dy) > MAX_TIRO || !p.attivo)) c.agganciata = false;

	const u = (p.x - r.left) / r.width; // posizione del puntatore lungo la corda 0..1

	if (c.agganciata) {
		// Trascino la corda verso il puntatore con una campana gaussiana
		for (let i = 1; i < PUNTI - 1; i++) {
			const d = i / (PUNTI - 1) - u;
			const peso = Math.exp(-(d * d) / 0.018);
			const bersaglio = dy * peso;
			c.y[i] += (bersaglio - c.y[i]) * 0.35;
			c.v[i] *= 0.5;
		}
	} else if (attraversa) {
		// Pizzicata veloce: impulso nella direzione del movimento
		const forza = Math.max(-40, Math.min(40, (p.y - p.py) * 0.9));
		for (let i = 1; i < PUNTI - 1; i++) {
			const d = i / (PUNTI - 1) - u;
			c.v[i] += forza * Math.exp(-(d * d) / 0.01);
		}
	}

	// Corda: equazione dell'onda discreta con smorzamento, estremi fissi
	for (let i = 1; i < PUNTI - 1; i++) {
		const a = TENSIONE * (c.y[i - 1] + c.y[i + 1] - 2 * c.y[i]) - RITORNO * c.y[i] - ATTRITO * c.v[i];
		c.v[i] += a;
	}
	for (let i = 1; i < PUNTI - 1; i++) c.y[i] += c.v[i] * (riduciMovimento ? 0.3 : 1);
}

function disegna(c) {
	const w = c.rect.width;
	const h = c.rect.height;
	const mid = h / 2;
	// Curva morbida: quadratiche passanti per i punti medi
	const pt = (i) => [(i / (PUNTI - 1)) * w, mid + c.y[i]];
	let d = `M0 ${mid + c.y[0]}`;
	for (let i = 1; i < PUNTI - 1; i++) {
		const [x0, y0] = pt(i);
		const [x1, y1] = pt(i + 1);
		d += ` Q${x0.toFixed(1)} ${y0.toFixed(1)} ${((x0 + x1) / 2).toFixed(1)} ${((y0 + y1) / 2).toFixed(1)}`;
	}
	d += ` L${w} ${mid + c.y[PUNTI - 1]}`;
	c.path.setAttribute('d', d);
	c.svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
}

function tick() {
	corde.forEach((c) => { aggiorna(c); disegna(c); });
	p.px = p.x;
	p.py = p.y;
	requestAnimationFrame(tick);
}
tick();
