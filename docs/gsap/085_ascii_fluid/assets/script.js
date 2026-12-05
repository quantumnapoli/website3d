// 085 · ASCII Fluid
// Simulazione di fluido "stable fluids" (Jos Stam) su una griglia piccola in JavaScript: ogni cella della griglia è
// un carattere. La densità sceglie il carattere da una rampa, la velocità scalda il colore. Il puntatore (o il dito)
// spinge il fluido e lo colora; da fermo un emettitore lento lo tiene vivo.
(() => {
	const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	const isSmall = window.matchMedia('(max-width: 700px)').matches;

	const RAMP = ' .:-=+*#%@';
	const CELL_W = isSmall ? 9 : 10;
	const CELL_H = isSmall ? 15 : 16;
	const FONT_PX = isSmall ? 12 : 13;
	const ITER = 14;

	const canvas = document.querySelector('.stage');
	const ctx = canvas.getContext('2d');
	const sizeEl = document.querySelector('.grid-size');
	const bgLayer = document.createElement('canvas');

	let W, H, DPR, cols, rows, size;
	let u, v, u0, v0, dens, dens0, heat, heat0;

	const IX = (i, j) => i + (cols + 2) * j;

	function setup() {
		DPR = Math.min(window.devicePixelRatio || 1, 2);
		W = window.innerWidth;
		H = window.innerHeight;
		canvas.width = Math.round(W * DPR);
		canvas.height = Math.round(H * DPR);
		cols = Math.floor(W / CELL_W);
		rows = Math.floor(H / CELL_H);
		size = (cols + 2) * (rows + 2);
		u = new Float32Array(size); v = new Float32Array(size);
		u0 = new Float32Array(size); v0 = new Float32Array(size);
		dens = new Float32Array(size); dens0 = new Float32Array(size);
		heat = new Float32Array(size); heat0 = new Float32Array(size);
		sizeEl.textContent = `${cols} × ${rows}`;

		// livello di sfondo: griglia di puntini appena visibile, disegnata una volta sola
		bgLayer.width = canvas.width;
		bgLayer.height = canvas.height;
		const b = bgLayer.getContext('2d');
		b.setTransform(DPR, 0, 0, DPR, 0, 0);
		b.fillStyle = '#111110';
		b.fillRect(0, 0, W, H);
		b.font = `500 ${FONT_PX}px ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace`;
		b.textBaseline = 'top';
		b.fillStyle = 'rgba(236, 230, 217, 0.08)';
		for (let j = 0; j < rows; j++) {
			for (let i = 0; i < cols; i++) b.fillText('·', i * CELL_W + 1, j * CELL_H);
		}
	}

	// ---------- Solver ----------
	function setBnd(b, x) {
		for (let i = 1; i <= cols; i++) {
			x[IX(i, 0)] = b === 2 ? -x[IX(i, 1)] : x[IX(i, 1)];
			x[IX(i, rows + 1)] = b === 2 ? -x[IX(i, rows)] : x[IX(i, rows)];
		}
		for (let j = 1; j <= rows; j++) {
			x[IX(0, j)] = b === 1 ? -x[IX(1, j)] : x[IX(1, j)];
			x[IX(cols + 1, j)] = b === 1 ? -x[IX(cols, j)] : x[IX(cols, j)];
		}
		x[IX(0, 0)] = 0.5 * (x[IX(1, 0)] + x[IX(0, 1)]);
		x[IX(0, rows + 1)] = 0.5 * (x[IX(1, rows + 1)] + x[IX(0, rows)]);
		x[IX(cols + 1, 0)] = 0.5 * (x[IX(cols, 0)] + x[IX(cols + 1, 1)]);
		x[IX(cols + 1, rows + 1)] = 0.5 * (x[IX(cols, rows + 1)] + x[IX(cols + 1, rows)]);
	}

	function linSolve(b, x, x0, a, c) {
		const inv = 1 / c;
		const stride = cols + 2;
		for (let k = 0; k < ITER; k++) {
			for (let j = 1; j <= rows; j++) {
				let idx = 1 + stride * j;
				for (let i = 1; i <= cols; i++, idx++) {
					x[idx] = (x0[idx] + a * (x[idx - 1] + x[idx + 1] + x[idx - stride] + x[idx + stride])) * inv;
				}
			}
			setBnd(b, x);
		}
	}

	// avvezione semi-lagrangiana; velocità in celle per passo
	function advect(b, d, d0, uu, vv, dt) {
		for (let j = 1; j <= rows; j++) {
			for (let i = 1; i <= cols; i++) {
				const idx = IX(i, j);
				let x = i - dt * uu[idx];
				let y = j - dt * vv[idx];
				if (x < 0.5) x = 0.5; if (x > cols + 0.5) x = cols + 0.5;
				if (y < 0.5) y = 0.5; if (y > rows + 0.5) y = rows + 0.5;
				const i0 = x | 0, i1 = i0 + 1;
				const j0 = y | 0, j1 = j0 + 1;
				const s1 = x - i0, s0 = 1 - s1;
				const t1 = y - j0, t0 = 1 - t1;
				d[idx] = s0 * (t0 * d0[IX(i0, j0)] + t1 * d0[IX(i0, j1)]) + s1 * (t0 * d0[IX(i1, j0)] + t1 * d0[IX(i1, j1)]);
			}
		}
		setBnd(b, d);
	}

	function project(uu, vv, p, div) {
		for (let j = 1; j <= rows; j++) {
			for (let i = 1; i <= cols; i++) {
				const idx = IX(i, j);
				div[idx] = -0.5 * (uu[idx + 1] - uu[idx - 1] + vv[IX(i, j + 1)] - vv[IX(i, j - 1)]);
				p[idx] = 0;
			}
		}
		setBnd(0, div); setBnd(0, p);
		linSolve(0, p, div, 1, 4);
		for (let j = 1; j <= rows; j++) {
			for (let i = 1; i <= cols; i++) {
				const idx = IX(i, j);
				uu[idx] -= 0.5 * (p[idx + 1] - p[idx - 1]);
				vv[idx] -= 0.5 * (p[IX(i, j + 1)] - p[IX(i, j - 1)]);
			}
		}
		setBnd(1, uu); setBnd(2, vv);
	}

	// confinamento della vorticità: ridà energia ai piccoli vortici che il solver tende a smorzare
	let curl = null;
	function vorticity(eps) {
		if (!curl || curl.length !== size) curl = new Float32Array(size);
		for (let j = 1; j <= rows; j++) {
			for (let i = 1; i <= cols; i++) {
				const idx = IX(i, j);
				curl[idx] = 0.5 * (v[idx + 1] - v[idx - 1] - u[IX(i, j + 1)] + u[IX(i, j - 1)]);
			}
		}
		for (let j = 2; j < rows; j++) {
			for (let i = 2; i < cols; i++) {
				const idx = IX(i, j);
				let nx = 0.5 * (Math.abs(curl[idx + 1]) - Math.abs(curl[idx - 1]));
				let ny = 0.5 * (Math.abs(curl[IX(i, j + 1)]) - Math.abs(curl[IX(i, j - 1)]));
				const len = Math.hypot(nx, ny) + 1e-5;
				nx /= len; ny /= len;
				u[idx] += eps * ny * curl[idx];
				v[idx] -= eps * nx * curl[idx];
			}
		}
	}

	function step() {
		const dt = 1;
		vorticity(0.22);
		// velocità
		project(u, v, u0, v0);
		u0.set(u); v0.set(v);
		advect(1, u, u0, u0, v0, dt);
		advect(2, v, v0, u0, v0, dt);
		project(u, v, u0, v0);
		// densità e "calore" (colore) trasportati dal flusso
		dens0.set(dens); heat0.set(heat);
		advect(0, dens, dens0, u, v, dt);
		advect(0, heat, heat0, u, v, dt);
		for (let k = 0; k < size; k++) {
			dens[k] *= 0.976;
			heat[k] *= 0.97;
			u[k] *= 0.995;
			v[k] *= 0.995;
		}
	}

	// ---------- Iniezione ----------
	function splat(cx, cy, fx, fy, amount, radius) {
		const r = Math.ceil(radius);
		const ci = Math.round(cx), cj = Math.round(cy);
		for (let j = cj - r; j <= cj + r; j++) {
			if (j < 1 || j > rows) continue;
			for (let i = ci - r; i <= ci + r; i++) {
				if (i < 1 || i > cols) continue;
				// le celle sono più alte che larghe: si corregge la distanza
				const dx = i - cx, dy = (j - cy) * (CELL_H / CELL_W);
				const f = Math.exp(-(dx * dx + dy * dy) / (radius * radius));
				const idx = IX(i, j);
				u[idx] += fx * f;
				v[idx] += fy * f;
				dens[idx] = Math.min(1.6, dens[idx] + amount * f);
				heat[idx] = Math.min(1.2, heat[idx] + Math.hypot(fx, fy) * 0.12 * f);
			}
		}
	}

	// ---------- Puntatore ----------
	const pointer = { x: 0, y: 0, px: 0, py: 0, has: false, down: false, last: -10 };
	const now = () => performance.now() / 1000;
	function toCell(e) {
		return { x: e.clientX / CELL_W + 0.5, y: e.clientY / CELL_H + 0.5 };
	}
	canvas.addEventListener('pointermove', (e) => {
		if (e.pointerType !== 'mouse' && !pointer.down) return;
		const c = toCell(e);
		if (!pointer.has) { pointer.px = c.x; pointer.py = c.y; }
		pointer.x = c.x; pointer.y = c.y;
		pointer.has = true;
		pointer.last = now();
	});
	canvas.addEventListener('pointerdown', (e) => {
		canvas.setPointerCapture(e.pointerId);
		const c = toCell(e);
		pointer.x = pointer.px = c.x;
		pointer.y = pointer.py = c.y;
		pointer.has = true;
		pointer.down = true;
		pointer.last = now();
		splat(c.x, c.y, 0, 0, 1.2, 4);
	});
	const up = () => { pointer.down = false; };
	canvas.addEventListener('pointerup', up);
	canvas.addEventListener('pointercancel', up);
	canvas.addEventListener('pointerleave', () => { pointer.has = false; });

	// ---------- Disegno ----------
	// colore a livelli: dall'avorio al rame man mano che il fluido si "scalda"
	const LEVELS = 6;
	const palette = Array.from({ length: LEVELS }, (_, k) => {
		const t = k / (LEVELS - 1);
		const r = Math.round(236 + (224 - 236) * t);
		const g = Math.round(230 + (132 - 230) * t);
		const b = Math.round(217 + (82 - 217) * t);
		return `rgb(${r}, ${g}, ${b})`;
	});
	const buckets = Array.from({ length: LEVELS * 3 }, () => []);
	const ALPHAS = [0.45, 0.75, 1];

	function draw() {
		ctx.setTransform(1, 0, 0, 1, 0, 0);
		ctx.drawImage(bgLayer, 0, 0);
		ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
		ctx.font = `600 ${FONT_PX}px ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace`;
		ctx.textBaseline = 'top';
		for (const b of buckets) b.length = 0;
		const n = RAMP.length;
		for (let j = 1; j <= rows; j++) {
			for (let i = 1; i <= cols; i++) {
				const idx = IX(i, j);
				const d = dens[idx];
				if (d < 0.07) continue;
				const ci = Math.min(n - 1, Math.floor(Math.pow(Math.min(d, 1), 0.7) * n));
				if (ci === 0) continue;
				const lvl = Math.min(LEVELS - 1, Math.floor(heat[idx] * LEVELS));
				const a = d < 0.2 ? 0 : d < 0.5 ? 1 : 2;
				buckets[lvl * 3 + a].push((i - 1) * CELL_W + 1, (j - 1) * CELL_H, ci);
			}
		}
		for (let k = 0; k < buckets.length; k++) {
			const list = buckets[k];
			if (!list.length) continue;
			ctx.fillStyle = palette[(k / 3) | 0];
			ctx.globalAlpha = ALPHAS[k % 3];
			for (let q = 0; q < list.length; q += 3) ctx.fillText(RAMP[list[q + 2]], list[q], list[q + 1]);
		}
		ctx.globalAlpha = 1;
	}

	// ---------- Ciclo ----------
	let running = true;
	let t0 = performance.now();
	document.addEventListener('visibilitychange', () => { running = !document.hidden; if (running) requestAnimationFrame(loop); });

	function loop(ts) {
		if (!running) return;
		requestAnimationFrame(loop);
		const t = (ts - t0) / 1000;

		if (pointer.has && now() - pointer.last < 0.5) {
			const dx = pointer.x - pointer.px;
			const dy = pointer.y - pointer.py;
			const steps = Math.max(1, Math.min(8, Math.ceil(Math.hypot(dx, dy) / 2)));
			for (let s = 1; s <= steps; s++) {
				const k = s / steps;
				splat(pointer.px + dx * k, pointer.py + dy * k, dx * 0.9 / steps * 2, dy * 0.9 / steps * 2, 0.5 / steps + 0.08, isSmall ? 2.6 : 3.2);
			}
			pointer.px = pointer.x;
			pointer.py = pointer.y;
		} else if (!reduceMotion && now() - pointer.last > 2) {
			// emettitore automatico su una traiettoria di Lissajous
			const ex = cols * (0.5 + 0.32 * Math.sin(t * 0.53));
			const ey = rows * (0.5 + 0.3 * Math.sin(t * 0.71 + 1.2));
			const ex2 = cols * (0.5 + 0.32 * Math.sin((t + 0.05) * 0.53));
			const ey2 = rows * (0.5 + 0.3 * Math.sin((t + 0.05) * 0.71 + 1.2));
			splat(ex, ey, (ex2 - ex) * 18, (ey2 - ey) * 18, 0.35, isSmall ? 2.4 : 3);
		}

		if (!reduceMotion || pointer.has) step();
		draw();
	}

	setup();
	requestAnimationFrame(loop);
	let resizeTimer;
	window.addEventListener('resize', () => {
		clearTimeout(resizeTimer);
		resizeTimer = setTimeout(setup, 150);
	});
})();
