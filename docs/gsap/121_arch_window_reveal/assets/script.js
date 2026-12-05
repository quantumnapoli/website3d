// 121 · Arch Window Reveal
// La parete è un solo <path> SVG: un rettangolo grande quanto lo schermo con N fori ad arco (regola evenodd).
// A ogni frame si ricalcolano margine esterno, larghezza dei pilastri, imposta e davanzale: le finestre si
// allargano, i pilastri vanno a zero e gli archi salgono oltre il bordo, finché la vista è piena.
// Dettagli disegnati: spessore del muro (sguancio) dentro ogni foro, davanzali, capitelli, una scritta incisa.
// L'intonaco è un rumore generato una volta su canvas e usato come pattern.
gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });

const riduci = matchMedia('(prefers-reduced-motion: reduce)').matches;
const tocco = matchMedia('(hover: none), (pointer: coarse)').matches;

const lenis = new Lenis({ lerp: 0.1 });
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add((t) => lenis.raf(t * 1000));
gsap.ticker.lagSmoothing(0);

// tutto il resto in un blocco: lenis.min.js lascia nomi brevi nello scope globale
{
	const NS = 'http://www.w3.org/2000/svg';
	const scena = document.querySelector('.scena');
	const svg = document.querySelector('.muro');
	const parete = document.querySelector('.muro__parete');
	const luce = document.querySelector('.muro__luce');
	const dettagli = document.querySelector('.muro__dettagli');
	const scritte = document.querySelectorAll('.scritta');
	const foto = document.querySelector('.scena__vista img');
	const velo = document.querySelector('.scena__velo');
	const fine = gsap.utils.toArray('.scena__fine > *');

	// intonaco: colore di base + rumore fine + qualche macchia morbida, generato una volta
	(function intonaco() {
		const c = document.createElement('canvas');
		c.width = c.height = 256;
		const g = c.getContext('2d');
		g.fillStyle = '#d4a186';
		g.fillRect(0, 0, 256, 256);
		const img = g.getImageData(0, 0, 256, 256);
		const d = img.data;
		for (let i = 0; i < d.length; i += 4) {
			const n = (Math.random() - 0.5) * 18;
			d[i] += n; d[i + 1] += n * 0.9; d[i + 2] += n * 0.8;
		}
		g.putImageData(img, 0, 0);
		for (let i = 0; i < 26; i++) {
			const x = Math.random() * 256;
			const y = Math.random() * 256;
			const r = 10 + Math.random() * 40;
			const gr = g.createRadialGradient(x, y, 0, x, y, r);
			const chiaro = Math.random() > 0.5;
			gr.addColorStop(0, chiaro ? 'rgba(255,236,220,0.06)' : 'rgba(120,60,35,0.05)');
			gr.addColorStop(1, 'rgba(0,0,0,0)');
			g.fillStyle = gr;
			// ripete la macchia sui bordi così il pattern non ha cuciture
			for (const ox of [-256, 0, 256]) for (const oy of [-256, 0, 256]) {
				g.save(); g.translate(ox, oy); g.fillRect(x - r, y - r, r * 2, r * 2); g.restore();
			}
		}
		document.querySelector('.intonaco__img').setAttribute('href', c.toDataURL('image/png'));
	})();

	const clamp01 = (v) => Math.min(1, Math.max(0, v));
	const tratto = (p, a, b) => clamp01((p - a) / (b - a));
	const ease = (t) => -(Math.cos(Math.PI * t) - 1) / 2;
	const lerp = (a, b, t) => a + (b - a) * t;
	const f = (v) => Math.round(v * 10) / 10;

	let W = 1;
	let H = 1;
	let N = 5;
	let sguanci = [];
	let davanzali = [];
	let capitelli = [];
	let clip = [];

	// crea gli elementi di dettaglio per N finestre
	function prepara() {
		W = scena.clientWidth;
		H = scena.clientHeight;
		svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
		const n = W < 700 ? 4 : 5;
		if (n === N && sguanci.length) return;
		N = n;
		dettagli.textContent = '';
		svg.querySelectorAll('defs clipPath').forEach((c) => c.remove());
		sguanci = []; davanzali = []; capitelli = []; clip = [];
		const defs = svg.querySelector('defs');
		for (let i = 0; i < N; i++) {
			const cp = document.createElementNS(NS, 'clipPath');
			cp.id = 'arco' + i;
			const cpp = document.createElementNS(NS, 'path');
			cp.appendChild(cpp);
			defs.appendChild(cp);
			clip.push(cpp);
			const s = document.createElementNS(NS, 'path');
			s.setAttribute('clip-path', `url(#arco${i})`);
			s.setAttribute('fill', '#7d4029');
			s.setAttribute('fill-opacity', '0.78');
			s.setAttribute('fill-rule', 'evenodd');
			dettagli.appendChild(s);
			sguanci.push(s);
			const dv = document.createElementNS(NS, 'path');
			dv.setAttribute('fill', '#e8c3ad');
			dettagli.appendChild(dv);
			davanzali.push(dv);
		}
		for (let i = 0; i < N + 1; i++) {
			const c = document.createElementNS(NS, 'path');
			c.setAttribute('fill', '#e2b8a0');
			dettagli.appendChild(c);
			capitelli.push(c);
		}
	}

	// tracciato di una finestra ad arco a tutto sesto
	const arco = (x0, x1, ys, yb) => {
		const r = (x1 - x0) / 2;
		return `M${f(x0)} ${f(yb)}V${f(ys)}A${f(r)} ${f(r)} 0 0 1 ${f(x1)} ${f(ys)}V${f(yb)}Z`;
	};

	function disegna(p) {
		const aL = ease(tratto(p, 0.03, 0.72)); // larghezza
		const aA = ease(tratto(p, 0.12, 0.86)); // altezza
		const verticale = H > W;
		const m = lerp(verticale ? 0.075 : 0.1, -0.03, aL) * W; // margine esterno
		const pil = lerp(verticale ? 0.055 : 0.042, 0, Math.pow(aL, 0.85)) * W; // pilastro
		const w = (W - 2 * m - (N - 1) * pil) / N;
		const ys = lerp(verticale ? 0.36 : 0.36, -0.04, aA) * H - lerp(0, w * 0.5, aA); // imposta dell'arco
		const yb = lerp(verticale ? 0.84 : 0.87, 1.1, aA) * H; // davanzale
		const prof = pil * 0.32; // spessore visibile del muro

		let fori = '';
		for (let i = 0; i < N; i++) {
			const x0 = m + i * (w + pil);
			const x1 = x0 + w;
			const forma = arco(x0, x1, ys, yb);
			fori += forma;
			clip[i].setAttribute('d', forma);
			// sguancio: il foro meno lo stesso foro spostato (si vede la parete interna a destra e sotto)
			sguanci[i].setAttribute('d', `M${f(x0 - 10)} ${f(ys - w)}H${f(x1 + 10)}V${f(yb + 10)}H${f(x0 - 10)}Z` + arco(x0 - prof, x1 - prof * 0.4, ys - prof * 0.5, yb - prof * 0.9));
			// davanzale sporgente con ombra
			const sp = pil * 0.18;
			const hs = Math.max(0, pil * 0.16);
			davanzali[i].setAttribute('d', `M${f(x0 - sp)} ${f(yb)}H${f(x1 + sp)}V${f(yb + hs)}H${f(x0 - sp)}Z`);
		}
		// capitelli all'imposta, sui pilastri (e sulle due spalle esterne)
		for (let i = 0; i <= N; i++) {
			const xc = m + i * (w + pil) - pil / 2;
			const lw = pil * 1.25;
			const hc = pil * 0.22;
			const g = i === 0 ? m : i === N ? W - (m + N * (w + pil) - pil) : 0;
			capitelli[i].setAttribute('d', pil > 0.5 ? `M${f(xc - lw / 2)} ${f(ys - hc)}H${f(xc + lw / 2)}V${f(ys)}H${f(xc - lw / 2)}Z` : '');
			capitelli[i].style.display = (i === 0 || i === N) && g <= 0 ? 'none' : '';
		}
		const muro = `M-20 -20H${W + 20}V${H + 20}H-20Z` + fori;
		parete.setAttribute('d', muro);
		luce.setAttribute('d', muro);

		// scritta incisa nella fascia sopra gli archi
		const cima = ys - w / 2;
		const fs = Math.max(11, Math.min(W * 0.017, 26));
		scritte.forEach((t, i) => {
			t.setAttribute('x', W / 2);
			t.setAttribute('y', cima * 0.52 + fs * 0.35 + (i === 0 ? 1.2 : 0));
			t.setAttribute('font-size', fs);
		});

		// quando i pilastri sono a zero restano solo fili di antialiasing: il muro svanisce del tutto
		svg.style.opacity = 1 - tratto(p, 0.72, 0.84);

		// la vista dietro si assesta
		foto.style.transform = `scale(${1.16 - 0.16 * aA}) translateY(${(1 - aA) * 2}%)`;

		const msg = tratto(p, 0.88, 0.98);
		velo.style.opacity = msg;
		fine.forEach((el, i) => {
			const t = clamp01(msg * 1.4 - i * 0.4);
			el.style.opacity = t;
			el.style.transform = `translateY(${(1 - t) * 24}px)`;
		});
	}

	const stato = { p: 0 };
	prepara();
	disegna(0);
	gsap.to(stato, {
		p: 1,
		ease: 'none',
		onUpdate: () => disegna(stato.p),
		scrollTrigger: {
			trigger: scena,
			start: 'top top',
			end: () => '+=' + Math.round(innerHeight * (riduci ? 1 : 2.8)),
			pin: true,
			scrub: riduci ? false : tocco ? 0.6 : true,
			invalidateOnRefresh: true,
			onRefresh: () => { prepara(); disegna(stato.p); },
		},
	});
}
