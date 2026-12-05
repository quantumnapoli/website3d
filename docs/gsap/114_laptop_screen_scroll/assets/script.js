// 114 · Laptop Screen Scroll
// Il portatile è costruito in CSS 3D a grandezza "reale": lo schermo misura quanto la finestra
// (o la copre, se la finestra è verticale) e all'inizio è lontano dalla camera. Lo scroll apre il
// coperchio, poi avvicina la camera finché lo schermo torna a scala 1 esattamente davanti
// all'osservatore: in quel momento il sito mostrato coincide con la finestra e, finito il pin,
// prosegue come pagina vera.
// tutto in un blocco: lenis.min.js dichiara variabili globali di una lettera (k, W, …)
(() => {
	gsap.registerPlugin(ScrollTrigger);

	/* ---------- Lenis: una sola istanza sincronizzata col ticker GSAP ---------- */
	const lenis = new Lenis({ lerp: 0.1 });
	window.__lenis = lenis;
	lenis.on('scroll', ScrollTrigger.update);
	gsap.ticker.add((t) => lenis.raf(t * 1000));
	gsap.ticker.lagSmoothing(0);

	const root = document.documentElement;
	const pin = document.querySelector('.pin');
	const stage = document.querySelector('.stage');
	const cam = document.querySelector('.cam');
	const lid = document.querySelector('.lid');
	const off = document.querySelector('.screen__off');
	const glare = document.querySelector('.screen__glare');

	/* ---------- tastiera essenziale: 5 file + barra spaziatrice ---------- */
	{
		const keys = document.querySelector('.keys');
		// ogni fila somma 28 colonne (tasto normale = 2)
		const file = [
			['fn', 14],
			[2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2],
			[3, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 3],
			[4, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 4],
			[4, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 4],
			[2, 2, 2, 4, 10, 4, 2, 2],
		];
		const frag = document.createDocumentFragment();
		for (const fila of file) {
			const lista = fila[0] === 'fn' ? Array(fila[1]).fill(2) : fila;
			for (const w of lista) {
				const k = document.createElement('span');
				k.className = 'key' + (w === 3 ? ' key--w3' : w === 4 ? ' key--w4' : w === 10 ? ' key--sp' : '') + (fila[0] === 'fn' ? ' key--fn' : '');
				frag.appendChild(k);
			}
		}
		keys.appendChild(frag);
	}

	/* ---------- misure ---------- */
	const APERTO = 14;   // inclinazione finale del coperchio oltre la verticale (gradi)
	let P = 2000;        // prospettiva (px)
	let s0 = 0.4;        // scala apparente iniziale
	let kYaw = 1;        // ampiezza della rotazione laterale (ridotta su schermi stretti)
	let piv = { y: 0, z: 0 };
	let piv0 = { y: 0, z: 0 }; // perno iniziale: centro del portatile chiuso

	function misura() {
		const VW = pin.clientWidth;
		const VH = pin.clientHeight;
		// schermo 16:10 che copre la finestra
		const Sw = Math.max(VW, VH * 1.6) + 6; // 3px di margine: nessun filo di cornice sui bordi
		const Sh = Sw / 1.6;
		const b = Sw * 0.028;          // cornice
		const chin = Sw * 0.045;       // mento sotto lo schermo
		const Lw = Sw + b * 2;
		const Lh = Sh + b + chin;
		const Bw = Lw * 1.015;
		const Bd = Lh * 0.93;
		const T = Lw * 0.016;
		const tk = Lw * 0.007;
		const vars = { vw: VW, vh: VH, sw: Sw, sh: Sh, b, chin, lw: Lw, lh: Lh, bw: Bw, bd: Bd, t: T, tk };
		for (const k in vars) root.style.setProperty('--' + k, vars[k].toFixed(2) + 'px');

		// la prospettiva deve restare oltre il bordo anteriore della base anche a zoom finito
		P = Math.max(Bd * 1.7, 1600);
		stage.style.perspective = P + 'px';

		// scala iniziale: il portatile occupa circa metà larghezza (di più su schermi stretti)
		kYaw = VW < 700 ? 0.35 : 1;
		const quota = VW < 700 ? 0.82 : VW / VH < 1.2 ? 0.66 : 0.46;
		s0 = (VW * quota) / Bw;

		// centro dello schermo rispetto alla cerniera, a coperchio aperto: diventa il perno della camera
		const hc = chin + Sh / 2;
		const a = APERTO * Math.PI / 180;
		piv = { y: hc * Math.cos(a), z: hc * Math.sin(a) };
		piv0 = { y: -T * 0.5, z: -Bd * 0.55 };
	}
	misura();

	/* ---------- avanzamento guidato dallo scroll ---------- */
	const st = { p: 0 };
	gsap.to(st, {
		p: 1,
		ease: 'none',
		scrollTrigger: {
			trigger: pin,
			start: 'top top',
			end: () => '+=' + Math.round(window.innerHeight * 2.6),
			pin: true,
			scrub: 0.7,
			invalidateOnRefresh: true,
			onRefreshInit: misura,
		},
	});

	const clamp = gsap.utils.clamp;
	const seg = (p, a, b) => clamp(0, 1, (p - a) / (b - a));
	const eApre = gsap.parseEase('power2.inOut');
	const eZoom = gsap.parseEase('sine.inOut');

	let ultimo = -1;
	function frame() {
		const p = st.p;
		if (p === ultimo) return;
		ultimo = p;

		const apre = eApre(seg(p, 0.03, 0.42));
		const zoom = eZoom(seg(p, 0.4, 0.93));

		const a = -90 + (90 + APERTO) * apre;                 // coperchio: chiuso → aperto
		const tilt = -32 + 8 * apre + (32 - 8 - APERTO) * zoom; // vista dall'alto → frontale
		const yaw = (-24 + 14 * apre + 10 * zoom) * kYaw;      // di tre quarti → di fronte
		// zoom in scala logaritmica: velocità percepita costante
		const sA = s0 * Math.pow(1.12, apre);
		const s = zoom >= 1 ? 1 : sA * Math.pow(1 / sA, zoom);
		const D = P * (1 / s - 1);
		// il perno passa dal centro del portatile chiuso al centro dello schermo (esatto a fine zoom)
		const mix = zoom >= 1 ? 1 : 0.6 * apre + 0.4 * zoom;
		const py = piv0.y + (piv.y - piv0.y) * mix;
		const pz = piv0.z + (piv.z - piv0.z) * mix;

		lid.style.transform = `rotateX(${a.toFixed(3)}deg)`;
		cam.style.transform =
			`translateZ(${(-D).toFixed(2)}px) rotateX(${tilt.toFixed(3)}deg) rotateY(${yaw.toFixed(3)}deg) ` +
			`translate3d(0px, ${py.toFixed(2)}px, ${pz.toFixed(2)}px)`;

		// lo schermo si accende mentre il coperchio si apre; il riflesso sparisce entrando nel sito
		off.style.opacity = (1 - seg(p, 0.2, 0.38)).toFixed(3);
		glare.style.opacity = (1 - seg(p, 0.6, 0.9)).toFixed(3);
	}
	gsap.ticker.add(frame);
	window.addEventListener('resize', () => { ultimo = -1; });
})();
