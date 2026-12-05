// 129 · Liquid Wipe Scenes
// Scene fotografiche che salgono una sull'altra in una sezione fissata. Il bordo della scena che entra è una fila
// di punti-molla simulata su canvas 2D: la velocità dello scroll (getVelocity di ScrollTrigger, smorzata con quickTo)
// lo gonfia in avanti o lo incava all'indietro, gli strattoni iniettano onde che corrono lungo il bordo e,
// quando lo scroll si ferma, molle e smorzamento lo riportano piatto.
(() => {
	gsap.registerPlugin(ScrollTrigger);

	const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	const pin = document.querySelector('.lw-pin');
	const canvas = document.querySelector('.lw-canvas');
	const ctx = canvas.getContext('2d');
	const meter = document.querySelector('.lw-speed b');
	if (!ctx) return;
	document.documentElement.classList.add('has-canvas');

	// ---------- Lenis (una sola istanza, sincronizzata col ticker GSAP) ----------
	const lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
	lenis.on('scroll', ScrollTrigger.update);
	gsap.ticker.add((t) => lenis.raf(t * 1000));
	gsap.ticker.lagSmoothing(0);

	// ---------- scene ----------
	const scenes = [...document.querySelectorAll('.lw-scenes li')].map((li, i) => {
		const img = new Image();
		img.decoding = 'async';
		img.src = li.dataset.src;
		return {
			img,
			fx: parseFloat(li.dataset.fx || '0.5'),
			tone: li.dataset.tone || '#fff',
			title: li.querySelector('h2').textContent,
			sub: li.querySelector('p').textContent,
			n: String(i + 1).padStart(2, '0'),
		};
	});
	const N = scenes.length;

	// ---------- canvas ----------
	let W = 1, H = 1, dpr = 1;
	function resize() {
		dpr = Math.min(window.devicePixelRatio || 1, 2);
		W = pin.clientWidth;
		H = pin.clientHeight;
		canvas.width = Math.round(W * dpr);
		canvas.height = Math.round(H * dpr);
	}
	window.addEventListener('resize', resize);
	resize();

	// ---------- bordo a punti-molla ----------
	const COLS = 56;
	const h = new Float32Array(COLS); // spostamento verso l'alto (px)
	const vel = new Float32Array(COLS);
	const film = new Float32Array(COLS); // pellicola d'acqua che insegue il bordo con ritardo
	const filmVel = new Float32Array(COLS);
	let clock = 0;
	const bump = new Float32Array(COLS); // profilo del rigonfiamento: più alto al centro
	for (let i = 0; i < COLS; i++) bump[i] = Math.pow(Math.sin((Math.PI * i) / (COLS - 1)), 1.4);

	const K = 26; // molla verso la forma bersaglio
	const SPREAD = 2600; // accoppiamento tra vicini (fa correre le onde)
	const DAMP = 4.2; // smorzamento

	// velocità dello scroll, smorzata
	const speed = { v: 0 };
	const toSpeed = gsap.quickTo(speed, 'v', { duration: 0.35, ease: 'power2.out' });
	let lastRaw = 0;

	const st = ScrollTrigger.create({
		trigger: pin,
		start: 'top top',
		end: () => '+=' + (N - 1) * window.innerHeight * 1.2,
		pin: true,
		// ogni scena si posa da sola: lo scatto finale fa ondeggiare il bordo prima di distenderlo
		snap: { snapTo: 1 / (N - 1), duration: { min: 0.35, max: 0.9 }, delay: 0.12, ease: 'power2.inOut' },
		onUpdate: (self) => {
			const raw = self.getVelocity();
			toSpeed(raw);
			// strattone: una variazione brusca di velocità lancia onde da punti casuali
			const jerk = raw - lastRaw;
			lastRaw = raw;
			if (!reduceMotion && Math.abs(jerk) > 900) kick(Math.min(Math.abs(jerk) / 4000, 1.6) * Math.sign(jerk));
		},
	});

	function kick(power) {
		const count = 2 + Math.floor(Math.random() * 2);
		for (let c = 0; c < count; c++) {
			const at = Math.floor(Math.random() * COLS);
			const width = 3 + Math.random() * 5;
			for (let i = 0; i < COLS; i++) {
				const g = Math.exp(-((i - at) ** 2) / (2 * width * width));
				vel[i] += power * g * H * (0.55 + Math.random() * 0.3) * (c % 2 ? -0.6 : 1);
			}
		}
	}

	// progresso morbido (la rotellina è già lisciata da Lenis, il dito no)
	let prog = 0;

	function step(dt) {
		clock += dt;
		prog += (st.progress - prog) * Math.min(1, dt * 9);
		const vn = gsap.utils.clamp(-1.6, 1.6, speed.v / 1700);
		// fuori dallo schermo o a scena posata il bordo deve restare piatto
		const local = (prog * (N - 1)) % 1;
		const room = Math.min(1, local * 5, (1 - local) * 5);
		const amp = (reduceMotion ? 0.25 : 1) * H * 0.2 * room;
		for (let i = 0; i < COLS; i++) {
			// rigonfiamento + increspatura che corre lungo il bordo finché c'è velocità
			const target = vn * amp * bump[i] + Math.abs(vn) * amp * 0.1 * Math.sin(i * 0.42 - clock * 7);
			const left = h[i > 0 ? i - 1 : i];
			const right = h[i < COLS - 1 ? i + 1 : i];
			const acc = K * (target - h[i]) + (SPREAD / COLS) * (left + right - 2 * h[i]) * 1.6 - DAMP * vel[i];
			vel[i] += acc * dt;
		}
		for (let i = 0; i < COLS; i++) {
			h[i] += vel[i] * dt;
			// nessuna onda può uscire troppo dallo schermo
			const lim = H * 0.3 * Math.max(room, 0.05);
			if (h[i] > lim) { h[i] = lim; vel[i] *= -0.3; }
			if (h[i] < -lim) { h[i] = -lim; vel[i] *= -0.3; }
		}
		// la pellicola segue il bordo, un po' più alta e in ritardo
		for (let i = 0; i < COLS; i++) {
			const tgt = h[i] * 1.18 + Math.min(Math.abs(vn), 1) * H * 0.018 * room;
			filmVel[i] += (14 * (tgt - film[i]) - 3.2 * filmVel[i]) * dt;
			film[i] += filmVel[i] * dt;
		}
		meter.style.transform = `scaleY(${gsap.utils.clamp(-1, 1, vn / 1.2).toFixed(3)})`;
	}

	// ---------- disegno ----------
	function cover(img, fx, y, scale) {
		// disegna l'immagine "cover" spostata in verticale di y e ingrandita di scale
		if (!img.complete || !img.naturalWidth) return;
		const iw = img.naturalWidth, ih = img.naturalHeight;
		const s = Math.max(W / iw, H / ih) * scale;
		const dw = iw * s, dh = ih * s;
		const dx = gsap.utils.clamp(W - dw, 0, W / 2 - dw * fx);
		ctx.drawImage(img, dx, (H - dh) / 2 + y, dw, dh);
	}

	const isNarrow = () => W < 700;
	function label(sc, y, alpha) {
		ctx.save();
		ctx.globalAlpha = alpha;
		ctx.fillStyle = sc.tone;
		ctx.shadowColor = 'rgba(0,0,0,0.28)';
		ctx.shadowBlur = 30;
		const m = Math.max(20, Math.min(80, W * 0.05));
		const big = isNarrow() ? Math.min(W * 0.2, 96) : Math.min(W * 0.13, 210);
		ctx.textBaseline = 'alphabetic';
		ctx.font = `600 ${big}px "Inter Display", Inter, system-ui, sans-serif`;
		if ('letterSpacing' in ctx) ctx.letterSpacing = `${-big * 0.05}px`;
		const base = H - (isNarrow() ? 92 : Math.max(70, H * 0.1)) + y;
		ctx.fillText(sc.title, m - big * 0.04, base);
		if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
		ctx.font = `500 ${isNarrow() ? 14 : 16}px Inter, system-ui, sans-serif`;
		ctx.shadowBlur = 16;
		ctx.fillText(sc.sub, m, base - big * 0.86 - 10);
		ctx.textAlign = 'right';
		ctx.font = `500 ${isNarrow() ? 14 : 15}px Inter, system-ui, sans-serif`;
		ctx.fillText(`${sc.n} / ${String(N).padStart(2, '0')}`, W - m, isNarrow() ? 74 : 86 + y * 0.4);
		ctx.restore();
	}

	function edgePath(baseY, arr = h) {
		// curva morbida passante per i punti medi
		const pts = [];
		for (let i = 0; i < COLS; i++) pts.push([(i / (COLS - 1)) * W, baseY - arr[i]]);
		ctx.beginPath();
		ctx.moveTo(-2, pts[0][1]);
		for (let i = 0; i < COLS - 1; i++) {
			const mx = (pts[i][0] + pts[i + 1][0]) / 2;
			const my = (pts[i][1] + pts[i + 1][1]) / 2;
			ctx.quadraticCurveTo(pts[i][0], pts[i][1], mx, my);
		}
		ctx.lineTo(W + 2, pts[COLS - 1][1]);
	}

	function draw() {
		ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		const P = prog * (N - 1);
		const i = Math.min(Math.floor(P), N - 2);
		const e = gsap.utils.clamp(0, 1, P - i);
		const A = scenes[i], B = scenes[i + 1];
		const baseY = H * (1 - e);

		// scena sotto: sale appena e si scurisce mentre viene coperta
		cover(A.img, A.fx, -e * H * 0.18, 1.04);
		label(A, -e * H * 0.18, 1 - e * 0.6);
		ctx.fillStyle = `rgba(4, 8, 10, ${e * 0.45})`;
		ctx.fillRect(0, 0, W, H);

		if (e > 0.0005) {
			// ombra proiettata sopra il bordo
			ctx.save();
			edgePath(baseY);
			ctx.lineTo(W + 2, H + 2);
			ctx.lineTo(-2, H + 2);
			ctx.closePath();
			ctx.shadowColor = 'rgba(0, 10, 14, 0.55)';
			ctx.shadowBlur = 50;
			ctx.shadowOffsetY = -8;
			ctx.fillStyle = '#05090b';
			ctx.fill();
			ctx.restore();

			// pellicola: velo trasparente della scena che entra, appena sopra il bordo
			const off = (1 - e) * H * 0.35;
			ctx.save();
			edgePath(baseY, film);
			ctx.lineTo(W + 2, H + 2);
			ctx.lineTo(-2, H + 2);
			ctx.closePath();
			ctx.clip();
			ctx.globalAlpha = 0.38;
			cover(B.img, B.fx, off - 6, 1.06 + (1 - e) * 0.08);
			ctx.globalAlpha = 1;
			edgePath(baseY, film);
			ctx.lineWidth = 1;
			ctx.strokeStyle = 'rgba(235, 250, 250, 0.35)';
			ctx.stroke();
			ctx.restore();

			// scena che entra, ritagliata dal bordo liquido
			ctx.save();
			edgePath(baseY);
			ctx.lineTo(W + 2, H + 2);
			ctx.lineTo(-2, H + 2);
			ctx.closePath();
			ctx.clip();
			cover(B.img, B.fx, off, 1.04 + (1 - e) * 0.08);
			label(B, off, 1);
			// riflesso sotto la superficie: più chiaro vicino al bordo
			const top = baseY - H * 0.3;
			const g = ctx.createLinearGradient(0, top, 0, baseY + H * 0.12);
			g.addColorStop(0, 'rgba(255,255,255,0.16)');
			g.addColorStop(1, 'rgba(255,255,255,0)');
			ctx.fillStyle = g;
			ctx.fillRect(0, top, W, H * 0.42);
			ctx.restore();

			// menisco: filo di luce lungo il bordo
			ctx.save();
			edgePath(baseY);
			ctx.lineWidth = 1.5;
			ctx.strokeStyle = 'rgba(235, 250, 250, 0.75)';
			ctx.stroke();
			ctx.restore();
		}
	}

	gsap.ticker.add((time, deltaMs) => {
		const dt = Math.min(deltaMs / 1000, 1 / 30);
		// passi piccoli per la stabilità della simulazione
		step(dt / 2);
		step(dt / 2);
		draw();
	});
})();
