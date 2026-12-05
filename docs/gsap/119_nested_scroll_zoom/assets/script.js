// 119 · Nested Scroll Zoom
// Cinque strati grandi quanto lo schermo, impilati: ogni strato ha un buco rettangolare (clip-path evenodd) con le
// proporzioni dello schermo, e lo strato successivo è posato esattamente lì dentro, rimpicciolito di s.
// Tra lo strato k e il k+1 la camera ingrandisce da 1 a 1/s attorno al PUNTO FISSO F = h / (1 - s) della
// similitudine che porta lo strato k nel buco (h = angolo del buco): a fine tratto il k+1 combacia con lo schermo.
// Lo zoom è esponenziale (velocità percepita costante) e ogni tratto ha un ease morbido, così la camera
// "posa lo sguardo" su ogni foto senza tagli.
gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });

const riduci = matchMedia('(prefers-reduced-motion: reduce)').matches;
const tocco = matchMedia('(hover: none), (pointer: coarse)').matches;

const lenis = new Lenis({ lerp: 0.1 });
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add((t) => lenis.raf(t * 1000));
gsap.ticker.lagSmoothing(0);

// tutto il resto in un blocco: lenis.min.js lascia nomi brevi (W, z, x…) nello scope globale
{
	const NOMI = ['Il muro bianco', 'Ori al sole', 'Sabbia e lana', 'Cielo aperto', 'Canyon rosso'];

	const scena = document.querySelector('.scena');
	const strati = gsap.utils.toArray('.strato').map((el, i) => {
		const dato = el.dataset.buco ? el.dataset.buco.split(',').map(Number) : null;
		const cornice = el.querySelector('.cornice');
		if (cornice) cornice.dataset.tipo = el.dataset.cornice;
		el.style.zIndex = 10 - i; // il primo strato sta sopra: gli altri si vedono dai buchi
		return {
			el,
			foto: el.querySelector('.strato__foto'),
			cornice,
			// buco: centro (frazioni dello strato) e scala s = larghezza buco / larghezza strato
			cx: dato ? dato[0] : 0,
			cy: dato ? dato[1] : 0,
			s: dato ? dato[2] : 1,
			hx: 0, hy: 0, // angolo in alto a sinistra del buco, in px dello strato
			o: { x: 0, y: 0 }, // origine nel mondo (coordinate dello strato 0)
			S: 1, // scala nel mondo
		};
	});
	const N = strati.length - 1; // numero di passaggi
	const hudI = document.querySelector('.hud__i');
	const hudNome = document.querySelector('.hud__nome');
	const barre = gsap.utils.toArray('.hud__barra span');
	const fine = gsap.utils.toArray('.scena__fine > *');
	const velo = document.querySelector('.scena__velo');

	let W = 1;
	let H = 1;

	function misura() {
		W = scena.clientWidth;
		H = scena.clientHeight;
		const verticale = H > W;
		let o = { x: 0, y: 0 };
		let S = 1;
		strati.forEach((st, k) => {
			st.o = { ...o };
			st.S = S;
			if (k === N) return;
			// su schermo verticale i buchi si avvicinano al centro, dove il ritaglio della foto è più leggibile
			let cx = verticale ? 0.5 + (st.cx - 0.5) * 0.8 : st.cx;
			let cy = verticale ? 0.5 + (st.cy - 0.5) * 0.85 : st.cy;
			let s = verticale ? Math.min(0.42, st.s * 1.2) : st.s;
			// eventuale posizione dedicata allo schermo verticale (data-buco-m)
			if (verticale && st.el.dataset.bucoM) [cx, cy, s] = st.el.dataset.bucoM.split(',').map(Number);
			st.sEff = s;
			const bw = W * s;
			const bh = H * s;
			st.hx = W * cx - bw / 2;
			st.hy = H * cy - bh / 2;
			// buco: rettangolo esterno + rettangolo interno, regola evenodd
			st.foto.style.clipPath = `path(evenodd, "M0 0H${W}V${H}H0Z M${st.hx} ${st.hy}h${bw}v${bh}h${-bw}Z")`;
			Object.assign(st.cornice.style, {
				left: st.hx + 'px', top: st.hy + 'px', width: bw + 'px', height: bh + 'px',
			});
			st.cornice.style.setProperty('--t', Math.max(5, bw * 0.045) + 'px');
			o = { x: o.x + S * st.hx, y: o.y + S * st.hy };
			S *= s;
		});
	}

	const clamp01 = (v) => Math.min(1, Math.max(0, v));
	const ease = (t) => -(Math.cos(Math.PI * t) - 1) / 2; // sine.inOut

	let ultimo = -1;
	function disegna(p) {
		const q = Math.min(N - 1e-6, p * N * 1.0);
		const k = Math.floor(q);
		const f = ease(q - k);
		const A = strati[k];
		const s = A.sEff;
		const z = Math.pow(1 / s, f);
		// punto fisso nel sistema dello strato k
		const Fx = A.hx / (1 - s);
		const Fy = A.hy / (1 - s);

		strati.forEach((st, j) => {
			if (j < k) {
				st.el.style.visibility = 'hidden';
				return;
			}
			st.el.style.visibility = 'visible';
			const rel = st.S / A.S; // scala dello strato j rispetto al k
			const ox = (st.o.x - A.o.x) / A.S;
			const oy = (st.o.y - A.o.y) / A.S;
			const sc = rel * z;
			const tx = Fx + (ox - Fx) * z;
			const ty = Fy + (oy - Fy) * z;
			st.el.style.transform = `translate3d(${tx}px, ${ty}px, 0) scale(${sc})`;
		});

		// indicatore: la foto "corrente" cambia a metà passaggio
		const corrente = Math.min(N, Math.round(p * N));
		if (corrente !== ultimo) {
			ultimo = corrente;
			hudI.textContent = String(corrente + 1).padStart(2, '0');
			hudNome.textContent = NOMI[corrente];
		}
		barre.forEach((b, i) => {
			b.style.backgroundSize = `${clamp01(p * N - i) * 100}% 100%`;
		});

		const msg = clamp01((p - 0.93) / 0.07);
		velo.style.opacity = msg;
		fine.forEach((el, i) => {
			const t = clamp01(msg * 1.4 - i * 0.4);
			el.style.opacity = t;
			el.style.transform = `translateY(${(1 - t) * 26}px)`;
		});
	}

	// il pin dura un po' più dei passaggi: l'ultima foto resta ferma per leggere il messaggio
	const stato = { p: 0 };
	misura();
	disegna(0);

	const tl = gsap.timeline({
		scrollTrigger: {
			trigger: scena,
			start: 'top top',
			end: () => '+=' + Math.round(innerHeight * (riduci ? 1 : 4.6)),
			pin: true,
			scrub: riduci ? false : tocco ? 0.6 : true,
			invalidateOnRefresh: true,
			onRefreshInit: misura,
			onRefresh: () => disegna(stato.p),
		},
	});
	tl.to(stato, { p: 1, duration: 1, ease: 'none', onUpdate: () => disegna(stato.p) })
		.to({}, { duration: 0.08 });
}
