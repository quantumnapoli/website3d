// 141 · Blueprint Curve To Logo
// Tavola tecnica in SVG guidata dallo scroll (sezione fissata):
// 1) una curva chiusa di quattro tratti di Bézier cubica, con ancore a metà dei lati e maniglie lunghe k·r,
//    passa da quadrato arrotondato (k = 1) a cerchio (k = 4/3·(√2−1) ≈ 0,5523); intanto si disegnano guide,
//    quota, formula e schizzi a matita (stroke-dashoffset). Lo scarto dal cerchio è calcolato davvero.
// 2) il cerchio si sdoppia: le due copie scivolano ai lati e diventano le O del marchio "OTTO", le T emergono.
// 3) la scala del marchio guida lo "zoom" della tavola: si allontana e il marchio si posa, inciso, nel piede
//    di un piatto visto da sotto.

gsap.registerPlugin(ScrollTrigger);

const NS = 'http://www.w3.org/2000/svg';
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s) => document.querySelector(s);
const pin = $('.bp-pin');
const svg = $('.bp-svg');
const world = $('.bp-world');
const plate = $('.bp-plate');
const grid = $('.bp-grid');
const guides = $('.bp-guides');
const sketch = $('.bp-sketch');
const handles = $('.bp-handles');
const curveA = $('.bp-curve--a');
const curveB = $('.bp-curve--b');
const letters = [$('.bp-letter--1'), $('.bp-letter--2')];
const logoWrap = $('.bp-logo-wrap');
const logoHi = $('.bp-logo-hi');
const logoLo = $('.bp-logo-lo');
const kEl = $('.bp-k');
const devEl = $('.bp-dev');
const stepEl = $('.bp-step__n');
const titleEl = $('.bp-title');
const bodyEl = $('.bp-body');

// ---------- Lenis (una sola istanza, sincronizzata col ticker GSAP) ----------
const lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add((t) => lenis.raf(t * 1000));
gsap.ticker.lagSmoothing(0);

// ---------- costanti geometriche (unità della viewBox, centro in 0,0) ----------
const R = 230; // raggio del cerchio
const KC = (4 / 3) * (Math.SQRT2 - 1); // 0,55228…
const RO = 95; // raggio delle O del marchio (asse del tratto)
const SW = 36; // spessore del tratto delle O e delle aste delle T
const XO = 318; // centro delle O
const XT = 95; // centro delle T
const TW = 160; // larghezza della barra delle T
const CAP = RO + SW / 2; // metà altezza delle lettere
const ZOOM_END = 0.3;

const el = (tag, attrs = {}, parent) => {
	const n = document.createElementNS(NS, tag);
	for (const k in attrs) n.setAttribute(k, attrs[k]);
	if (parent) parent.appendChild(n);
	return n;
};
const fmt = (v, d) => v.toFixed(d).replace('.', ',');
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const seg = (p, a, b) => clamp01((p - a) / (b - a));
const lerp = (a, b, t) => a + (b - a) * t;
const ioS = gsap.parseEase('sine.inOut');
const io2 = gsap.parseEase('power2.inOut');
const io3 = gsap.parseEase('power3.inOut');
const out3 = gsap.parseEase('power3.out');

// ---------- curva: quattro tratti di Bézier ----------
function curvePath(cx, cy, r, k) {
	const h = k * r;
	return `M${cx + r} ${cy}` +
		`C${cx + r} ${cy + h} ${cx + h} ${cy + r} ${cx} ${cy + r}` +
		`C${cx - h} ${cy + r} ${cx - r} ${cy + h} ${cx - r} ${cy}` +
		`C${cx - r} ${cy - h} ${cx - h} ${cy - r} ${cx} ${cy - r}` +
		`C${cx + h} ${cy - r} ${cx + r} ${cy - h} ${cx + r} ${cy}Z`;
}
// scarto radiale massimo dal cerchio (in %), su un quarto di curva
function deviation(k) {
	let max = 0;
	for (let i = 0; i <= 64; i++) {
		const t = i / 64, u = 1 - t;
		const x = u * u * u + 3 * u * u * t + 3 * u * t * t * k;
		const y = 3 * u * u * t * k + 3 * u * t * t + t * t * t;
		max = Math.max(max, Math.abs(Math.hypot(x, y) - 1));
	}
	return max * 100;
}
// T geometrica: barra + asta, come un solo tracciato
function letterT(cx) {
	const x0 = cx - TW / 2, y0 = -CAP;
	return `M${x0} ${y0}H${x0 + TW}V${y0 + SW}H${cx + SW / 2}V${CAP}H${cx - SW / 2}V${y0 + SW}H${x0}Z`;
}
letters[0].setAttribute('d', letterT(-XT));
letters[1].setAttribute('d', letterT(XT));

// ---------- matita: tratti un po' tremolanti, generati qui ----------
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) - 0.5;
function wobble(points, amp = 2.2) {
	// spezza i segmenti e aggiunge un tremolio morbido
	const out = [];
	for (let i = 0; i < points.length - 1; i++) {
		const [x1, y1] = points[i], [x2, y2] = points[i + 1];
		const n = Math.max(2, Math.round(Math.hypot(x2 - x1, y2 - y1) / 26));
		for (let j = 0; j < n; j++) {
			const t = j / n;
			out.push([x1 + (x2 - x1) * t + rnd() * amp, y1 + (y2 - y1) * t + rnd() * amp]);
		}
	}
	out.push(points[points.length - 1]);
	let d = `M${out[0][0].toFixed(1)} ${out[0][1].toFixed(1)}`;
	for (let i = 1; i < out.length - 1; i++) {
		const mx = (out[i][0] + out[i + 1][0]) / 2, my = (out[i][1] + out[i + 1][1]) / 2;
		d += `Q${out[i][0].toFixed(1)} ${out[i][1].toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)}`;
	}
	const L = out[out.length - 1];
	return d + `L${L[0].toFixed(1)} ${L[1].toFixed(1)}`;
}
const arcPts = (r, a0, a1, cx = 0, cy = 0, n = 24) => {
	const pts = [];
	for (let i = 0; i <= n; i++) {
		const a = ((a0 + (a1 - a0) * (i / n)) * Math.PI) / 180;
		pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
	}
	return pts;
};
const arrowHead = (x, y, ang, s = 14) => {
	const a = (ang * Math.PI) / 180;
	const l = [x - Math.cos(a - 0.45) * s, y - Math.sin(a - 0.45) * s];
	const r = [x - Math.cos(a + 0.45) * s, y - Math.sin(a + 0.45) * s];
	return wobble([l, [x, y], r], 1);
};

// ogni elemento "disegnabile" ha una finestra [a, b] di progresso in cui si traccia
const drawables = [];
function pencil(d, a, b, cls = 'bp-pencil', parent = sketch) {
	const p = el('path', { d, class: cls, pathLength: 1 }, parent);
	p.style.strokeDasharray = '1 1';
	p.style.strokeDashoffset = '1';
	drawables.push({ node: p, a, b, type: 'stroke' });
	return p;
}
function note(text, x, y, a, b, cls = 'bp-note', parent = sketch, rot = 0) {
	const t = el('text', { x, y, class: cls, transform: rot ? `rotate(${rot} ${x} ${y})` : '' }, parent);
	t.textContent = text;
	t.style.opacity = 0;
	drawables.push({ node: t, a, b, type: 'fade' });
	return t;
}
function guide(d, a, b, mod = '') {
	const p = el('path', { d, class: 'bp-guide ' + mod }, guides);
	p.style.opacity = 0;
	drawables.push({ node: p, a, b, type: 'fade' });
	return p;
}

// ---------- guide (linee di costruzione) ----------
guide(`M${-R} ${-R}H${R}V${R}H${-R}Z`, 0.0, 0.06, 'bp-guide--dash');
guide('M-430 0H430M0 -430V430', 0.02, 0.08, 'bp-guide--dot');
guide('M-320 -320L320 320M320 -320L-320 320', 0.06, 0.12, 'bp-guide--dot');
guide(`M${R} 0A${R} ${R} 0 1 1 ${-R} 0A${R} ${R} 0 1 1 ${R} 0`, 0.1, 0.18, 'bp-guide--ref');
guide('M-9 0H9M0 -9V9', 0.02, 0.06);
{
	const t = el('text', { x: R + 12, y: -R - 12, class: 'bp-guide-text' }, guides);
	t.textContent = 'A';
	t.style.opacity = 0;
	drawables.push({ node: t, a: 0.03, b: 0.08, type: 'fade' });
	const t2 = el('text', { x: 14, y: -14, class: 'bp-guide-text' }, guides);
	t2.textContent = 'O';
	t2.style.opacity = 0;
	drawables.push({ node: t2, a: 0.03, b: 0.08, type: 'fade' });
}

// quota del diametro sotto il cerchio
{
	const y = R + 72;
	const g = el('g', { class: 'bp-dim-g' }, guides);
	g.style.opacity = 0;
	drawables.push({ node: g, a: 0.3, b: 0.38, type: 'fade' });
	el('path', { class: 'bp-dim', d: `M${-R} ${R + 14}V${y + 16}M${R} ${R + 14}V${y + 16}M${-R} ${y}H${R}` }, g);
	el('path', { class: 'bp-dim', d: `M${-R + 16} ${y - 7}L${-R} ${y}L${-R + 16} ${y + 7}M${R - 16} ${y - 7}L${R} ${y}L${R - 16} ${y + 7}` }, g);
	const t = el('text', { x: -46, y: y - 14, class: 'bp-dim-text' }, g);
	t.textContent = 'Ø 120';
	const u = el('text', { x: 46, y: y - 14, class: 'bp-dim-unit' }, g);
	u.textContent = 'mm';
}
// riquadro con la formula
{
	const g = el('g', { class: 'bp-formula-g' }, guides);
	g.style.opacity = 0;
	drawables.push({ node: g, a: 0.24, b: 0.32, type: 'fade' });
	el('rect', { x: -480, y: -470, width: 348, height: 92, rx: 4, class: 'bp-formula-box' }, g);
	const t1 = el('text', { x: -462, y: -434, class: 'bp-formula' }, g);
	t1.textContent = 'k = 4/3 · (√2 − 1) ≈ 0,5523';
	const t2 = el('text', { x: -462, y: -398, class: 'bp-formula bp-formula--sub' }, g);
	t2.textContent = 'maniglia = k · r';
}

// ---------- schizzi a matita ----------
// raggio con freccia e "r"
{
	const a = (-38 * Math.PI) / 180;
	const ex = Math.cos(a) * (R - 4), ey = Math.sin(a) * (R - 4);
	pencil(wobble([[0, 0], [ex, ey]], 1.6), 0.12, 0.2);
	pencil(arrowHead(ex, ey, -38), 0.19, 0.21);
	note('r', ex * 0.48 + 8, ey * 0.48 - 10, 0.18, 0.22);
}
// arco di compasso fuori dal cerchio, con tacche alle estremità
pencil(wobble(arcPts(R + 58, 196, 292), 1.8), 0.14, 0.26, 'bp-pencil bp-pencil--soft');
pencil(wobble([[...arcPts(R + 46, 196, 196, 0, 0, 1)[0]], [...arcPts(R + 72, 196, 196, 0, 0, 1)[0]]], 0.8), 0.25, 0.27);
pencil(wobble([[...arcPts(R + 46, 292, 292, 0, 0, 1)[0]], [...arcPts(R + 72, 292, 292, 0, 0, 1)[0]]], 0.8), 0.26, 0.28);
note('quattro archi uguali', -R - 160, -R - 52, 0.26, 0.32, 'bp-note', sketch, -14);
// tangente nell'ancora di destra, con angolo retto
pencil(wobble([[R, -150], [R, 150]], 1.4), 0.2, 0.28, 'bp-pencil bp-pencil--soft');
pencil(wobble([[R - 22, 0], [R - 22, -22], [R, -22]], 0.6), 0.27, 0.3);
note('tangente', R + 16, 118, 0.27, 0.32);
// diagonale: dove l'angolo si scioglie
pencil(wobble([[0, 0], [R + 6, R + 6]], 1.4), 0.32, 0.4, 'bp-pencil bp-pencil--soft');
{
	const m = R * 0.7071;
	pencil(wobble(arcPts(18, 0, 360, m, m, 18), 0.8), 0.38, 0.42);
	pencil(wobble([[m + 22, m + 18], [m + 70, m + 86], [m + 120, m + 92]], 1.2), 0.4, 0.44);
	note('nessuno spigolo', m + 128, m + 100, 0.42, 0.46);
}
// piccolo profilo del piatto (sezione) in basso a sinistra
{
	const ox = -470, oy = 404;
	pencil(wobble([[ox, oy], [ox + 40, oy], [ox + 48, oy + 16], [ox + 96, oy + 16], [ox + 104, oy], [ox + 150, oy - 6], [ox + 196, oy - 30]], 1), 0.3, 0.4);
	pencil(wobble([[ox, oy - 8], [ox + 46, oy - 8], [ox + 100, oy - 8], [ox + 150, oy - 14], [ox + 192, oy - 38]], 1), 0.34, 0.42, 'bp-pencil bp-pencil--soft');
	note('sezione · piede', ox, oy + 52, 0.4, 0.46);
}

// ---------- maniglie e ancore ----------
const handleParts = [];
for (let i = 0; i < 4; i++) {
	const g = el('g', {}, handles);
	const line = el('path', { class: 'bp-handle-line' }, g);
	const d1 = el('circle', { r: 6, class: 'bp-handle-dot' }, g);
	const d2 = el('circle', { r: 6, class: 'bp-handle-dot' }, g);
	const an = el('rect', { width: 13, height: 13, class: 'bp-anchor' }, g);
	handleParts.push({ line, d1, d2, an });
}
function setHandles(k, r) {
	const h = k * r;
	// ancore: destra, basso, sinistra, alto (con le tangenti)
	const A = [[r, 0, 0, 1], [0, r, -1, 0], [-r, 0, 0, -1], [0, -r, 1, 0]];
	A.forEach(([x, y, tx, ty], i) => {
		const p = handleParts[i];
		const x1 = x - tx * h, y1 = y - ty * h, x2 = x + tx * h, y2 = y + ty * h;
		p.line.setAttribute('d', `M${x1} ${y1}L${x2} ${y2}`);
		p.d1.setAttribute('cx', x1); p.d1.setAttribute('cy', y1);
		p.d2.setAttribute('cx', x2); p.d2.setAttribute('cy', y2);
		p.an.setAttribute('x', x - 6.5); p.an.setAttribute('y', y - 6.5);
	});
}

// ---------- piatto: anelli di tornitura ----------
{
	const rings = $('.bp-rings');
	for (let r = 790; r < 1480; r += 46 + Math.round((rnd() + 0.5) * 30)) el('circle', { r }, rings);
	const throwG = $('.bp-throw');
	for (let r = 120; r < 640; r += 34 + Math.round((rnd() + 0.5) * 26)) el('circle', { r, 'stroke-opacity': (0.5 + rnd()).toFixed(2) }, throwG);
}

// ---------- testi per fase ----------
const STEPS = [
	{ t: 'Quattro ancore', b: 'Un quadrato con gli angoli addolciti: quattro punti a metà dei lati e otto maniglie lunghe quanto il raggio.' },
	{ t: 'Maniglie più corte', b: 'Accorciando le maniglie i lati si gonfiano e gli angoli rientrano. A 0,5523 del raggio ogni quarto è un arco quasi perfetto.' },
	{ t: 'Il cerchio si sdoppia', b: 'Due cerchi identici scivolano ai lati e diventano le due O del marchio; le T arrivano in mezzo.' },
	{ t: 'Inciso sul pezzo', b: 'La tavola si allontana e il marchio si posa nel piede del piatto, inciso nell\'argilla non smaltata.' },
];
let stepShown = 0;
function setStep(i) {
	if (i === stepShown) return;
	const dir = i > stepShown ? 1 : -1;
	stepShown = i;
	gsap.killTweensOf([titleEl, bodyEl]);
	gsap.timeline()
		.to([titleEl, bodyEl], { y: -16 * dir, autoAlpha: 0, duration: 0.22, ease: 'power2.in' })
		.add(() => {
			titleEl.textContent = STEPS[i].t;
			bodyEl.textContent = STEPS[i].b;
			stepEl.textContent = String(i + 1).padStart(2, '0');
		})
		.fromTo([titleEl, bodyEl], { y: 16 * dir, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.5, ease: 'power3.out', stagger: 0.05 });
}

// ---------- colori dell'incisione ----------
const colLogo = gsap.utils.interpolate('#f0e6d6', '#3e3127');
const colHi = '#a08670';
const colLo = '#20180f';

// ---------- aggiornamento in base al progresso (0..1) ----------
function update(p) {
	// tracciati che si disegnano o compaiono
	const fadeDraw = 1 - io2(seg(p, 0.5, 0.6)); // a metà tutto il disegno tecnico si ritira
	for (const d of drawables) {
		const t = seg(p, d.a, d.b);
		if (d.type === 'stroke') {
			d.node.style.strokeDashoffset = (1 - out3(t)).toFixed(4);
			d.node.style.opacity = fadeDraw.toFixed(3);
		} else {
			d.node.style.opacity = (t * fadeDraw).toFixed(3);
		}
	}
	grid.style.opacity = (seg(p, 0, 0.06) * fadeDraw).toFixed(3);

	// 1) quadrato → cerchio
	const m = io3(seg(p, 0.08, 0.44));
	const k = lerp(1, KC, m);
	kEl.textContent = fmt(k, 3);
	devEl.textContent = fmt(deviation(k), k < 0.56 ? 2 : 1);

	// 2) sdoppiamento: le copie scivolano ai lati e si restringono, il tratto si ispessisce
	const e = io3(seg(p, 0.58, 0.76));
	const r = lerp(R, RO, e);
	const sw = lerp(1.6, SW, io2(seg(p, 0.54, 0.74)));
	const xa = lerp(0, -XO, e), xb = lerp(0, XO, e);
	curveA.setAttribute('d', curvePath(xa, 0, r, k));
	curveB.setAttribute('d', curvePath(xb, 0, r, k));
	curveA.setAttribute('stroke-width', sw.toFixed(2));
	curveB.setAttribute('stroke-width', sw.toFixed(2));
	// la curva si traccia all'inizio
	const draw = out3(seg(p, 0.0, 0.08));
	curveA.style.strokeDasharray = draw < 1 ? '1 1' : 'none';
	curveA.style.strokeDashoffset = (1 - draw).toFixed(4);
	curveB.style.opacity = e > 0.002 ? 1 : 0;

	// maniglie: compaiono dopo la curva, spariscono prima dello sdoppiamento
	setHandles(k, R);
	handles.style.opacity = (seg(p, 0.04, 0.09) * (1 - seg(p, 0.46, 0.54))).toFixed(3);

	// le T emergono dal basso, sfalsate
	letters.forEach((L, i) => {
		const t = io2(seg(p, 0.66 + i * 0.03, 0.77 + i * 0.03));
		L.setAttribute('transform', `translate(0 ${(1 - t) * 60})`);
		L.style.opacity = t.toFixed(3);
	});

	// 3) zoom indietro: il marchio rimpicciolisce e si posa nel piede del piatto
	const z = io2(seg(p, 0.8, 0.97));
	const s = lerp(1, ZOOM_END, z);
	world.setAttribute('transform', `scale(${s.toFixed(4)})`);
	plate.setAttribute('opacity', ioS(seg(p, 0.79, 0.9)).toFixed(3));
	const eng = ioS(seg(p, 0.86, 0.97));
	logoWrap.style.color = colLogo(eng);
	// rilievo dell'incisione: copie chiara e scura sfalsate di ~1,3 px a schermo
	const unitPx = svg.getBoundingClientRect().width / 1000;
	const off = 1.3 / Math.max(0.001, s * unitPx);
	logoHi.setAttribute('transform', `translate(${off.toFixed(2)} ${off.toFixed(2)})`);
	logoLo.setAttribute('transform', `translate(${(-off).toFixed(2)} ${(-off).toFixed(2)})`);
	logoHi.style.color = colHi;
	logoLo.style.color = colLo;
	logoHi.setAttribute('opacity', eng.toFixed(3));
	logoLo.setAttribute('opacity', (eng * 0.9).toFixed(3));

	setStep(p < 0.1 ? 0 : p < 0.52 ? 1 : p < 0.8 ? 2 : 3);
}

// ---------- scroll: sezione fissata, progresso smorzato ----------
const state = { p: 0, target: 0 };
ScrollTrigger.create({
	trigger: pin,
	start: 'top top',
	end: () => '+=' + window.innerHeight * 5,
	pin: true,
	onUpdate: (self) => { state.target = self.progress; },
	onRefresh: (self) => { state.target = self.progress; },
});
let last = -1;
gsap.ticker.add(() => {
	state.p += (state.target - state.p) * (reduceMotion ? 1 : 0.12);
	if (Math.abs(state.p - state.target) < 0.00005) state.p = state.target;
	if (state.p !== last) {
		last = state.p;
		update(state.p);
	}
});
update(0);
window.addEventListener('resize', () => { last = -1; });
