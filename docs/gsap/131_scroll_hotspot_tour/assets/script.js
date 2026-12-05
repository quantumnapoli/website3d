// 131 · Scroll Hotspot Tour
// Una sola grande mappa illustrata (SVG generato qui con un generatore pseudo-casuale fisso) attraversata da una
// "camera": lo scroll di una sezione fissata sposta e ingrandisce la viewBox su un punto per capitolo, con un volo
// che si allontana a metà tragitto. Ogni punto ha un marcatore numerato e una scheda; la cronologia a lato
// (in alto su mobile) è collegata al marcatore attivo da una linea guida che lo segue durante il volo.
(() => {
	gsap.registerPlugin(ScrollTrigger);

	const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	const lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
	lenis.on('scroll', ScrollTrigger.update);
	gsap.ticker.add((t) => lenis.raf(t * 1000));
	gsap.ticker.lagSmoothing(0);

	const NS = 'http://www.w3.org/2000/svg';
	const MW = 2400, MH = 1600; // dimensioni della mappa in unità
	const pin = document.querySelector('.ht-pin');
	const svg = document.querySelector('.ht-map');

	// ---------- utilità ----------
	function rng(seed) {
		return () => {
			seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
			let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
			t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
			return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
		};
	}
	const rand = rng(31);
	const el = (tag, attrs, parent = svg) => {
		const n = document.createElementNS(NS, tag);
		for (const k in attrs) n.setAttribute(k, attrs[k]);
		parent.appendChild(n);
		return n;
	};
	// curva morbida (Catmull-Rom → Bézier cubiche) per una lista di punti
	function smooth(pts, closed = false) {
		const p = closed ? [pts[pts.length - 1], ...pts, pts[0], pts[1]] : [pts[0], ...pts, pts[pts.length - 1]];
		let d = `M${p[1][0].toFixed(1)} ${p[1][1].toFixed(1)}`;
		for (let i = 1; i < p.length - 2; i++) {
			const [x0, y0] = p[i - 1], [x1, y1] = p[i], [x2, y2] = p[i + 1], [x3, y3] = p[i + 2];
			d += `C${(x1 + (x2 - x0) / 6).toFixed(1)} ${(y1 + (y2 - y0) / 6).toFixed(1)} ${(x2 - (x3 - x1) / 6).toFixed(1)} ${(y2 - (y3 - y1) / 6).toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
		}
		return d + (closed ? 'Z' : '');
	}
	// contorno irregolare chiuso attorno a un centro
	function blob(cx, cy, rx, ry, wob, n = 48, seed = 1) {
		const ph = [seed * 1.3, seed * 2.1, seed * 0.7];
		const pts = [];
		for (let i = 0; i < n; i++) {
			const a = (i / n) * Math.PI * 2;
			const k = 1 + wob * (0.55 * Math.sin(3 * a + ph[0]) + 0.3 * Math.sin(5 * a + ph[1]) + 0.18 * Math.sin(9 * a + ph[2]));
			pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]);
		}
		return pts;
	}

	// ---------- isola ----------
	const IC = [1250, 800], IR = [990, 640];
	const coastK = (a) => 1 + 0.09 * Math.sin(3 * a + 0.4) + 0.06 * Math.sin(5 * a + 2.0) + 0.035 * Math.sin(11 * a + 1.1) + 0.02 * Math.sin(17 * a);
	const coastAt = (a) => [IC[0] + Math.cos(a) * IR[0] * coastK(a), IC[1] + Math.sin(a) * IR[1] * coastK(a)];
	const coast = [];
	for (let i = 0; i < 160; i++) coast.push(coastAt((i / 160) * Math.PI * 2));
	const coastD = smooth(coast, true);

	// tappe (coordinate della mappa) e contenuti, tutti inventati
	const pierA = Math.PI * 1.0;
	const lightA = 0.42;
	const pierP = coastAt(pierA);
	const lightP = coastAt(lightA);
	const STOPS = [
		{ p: [pierP[0] + 40, pierP[1] - 6], t: 'Il molo', h: 'ore 08:10', km: 'km 0,0', x: 'Il traghetto del mattino attracca al molo di legno. Da qui la strada sale verso il paese tra i muretti a secco.' },
		{ p: [560, 690], t: 'Il mercato coperto', h: 'ore 09:00', km: 'km 1,2', x: 'Sotto la tettoia di ferro si vendono pane, frutta e reti da pesca. Si riparte dalla piazza, verso sud.' },
		{ p: [905, 1005], t: 'Il ponte di pietra', h: 'ore 10:30', km: 'km 3,4', x: "Tre archi bassi sul fiume. D'estate l'acqua è così bassa che si attraversa anche a piedi." },
		{ p: [1500, 540], t: 'Il lago alto', h: 'ore 12:15', km: 'km 6,1', x: "Uno specchio d'acqua tra due colli: la sosta più lunga della giornata, con il pranzo al sacco." },
		{ p: [1860, 860], t: 'Il bosco dei castagni', h: 'ore 15:00', km: 'km 8,7', x: 'Ombra fitta e un sentiero di foglie. Il rumore del mare torna soltanto all\'uscita dal bosco.' },
		{ p: [lightP[0] - 34, lightP[1] - 20], t: 'Il faro', h: 'ore 18:40', km: 'km 11,3', x: 'Il punto più a est, giusto in tempo per il tramonto. Il ritorno al molo è in barca.' },
	];

	// strade (anche percorso dell'itinerario): punti intermedi per ogni tratto
	const LEGS = [
		[STOPS[0].p, [430, 760], [500, 720], STOPS[1].p],
		[STOPS[1].p, [640, 820], [760, 930], STOPS[2].p],
		[STOPS[2].p, [1060, 960], [1220, 820], [1330, 700], [1420, 600], STOPS[3].p],
		[STOPS[3].p, [1610, 610], [1700, 720], [1780, 800], STOPS[4].p],
		[STOPS[4].p, [1950, 930], [2030, 990], STOPS[5].p],
	];

	// ---------- disegno della mappa ----------
	function drawMap() {
		const defs = el('defs', {});
		const pat = el('pattern', { id: 'campi', width: 14, height: 14, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(35)' }, defs);
		el('rect', { width: 14, height: 14, fill: '#e7dcc1' }, pat);
		el('line', { x1: 0, y1: 0, x2: 0, y2: 14, stroke: '#cdbd95', 'stroke-width': 3 }, pat);

		// mare con onde concentriche lungo la costa
		el('rect', { x: -2000, y: -2000, width: MW + 4000, height: MH + 4000, fill: '#c3d6d5' });
		for (let i = 0; i < 40; i++) {
			const y = 40 + rand() * (MH - 80), x = rand() * MW;
			el('path', { d: `M${x} ${y} q12 -8 24 0 t24 0`, fill: 'none', stroke: '#aac4c3', 'stroke-width': 2, 'stroke-linecap': 'round' });
		}
		[[150, '#cddfdd'], [100, '#d6e5e2'], [56, '#dfebe7'], [22, '#e8f0ec']].forEach(([w, c]) => el('path', { d: coastD, fill: 'none', stroke: c, 'stroke-width': w, 'stroke-linejoin': 'round' }));
		el('path', { d: coastD, fill: '#ede4cf', stroke: '#9d8f72', 'stroke-width': 2 });

		// campi a tratteggio
		[[980, 1120, 260, 150, -12], [1260, 1180, 220, 130, 8], [380, 520, 200, 120, 18], [700, 1180, 170, 110, -4]].forEach(([x, y, w, h, r]) => {
			el('rect', { x: x - w / 2, y: y - h / 2, width: w, height: h, fill: 'url(#campi)', stroke: '#c9b88f', 'stroke-width': 1.5, transform: `rotate(${r} ${x} ${y})`, rx: 4 });
		});

		// colli con curve di livello
		[[1330, 430, 230, 170, 2], [1720, 420, 210, 150, 5], [1660, 690, 170, 120, 8], [1060, 520, 150, 110, 11]].forEach(([cx, cy, rx, ry, s]) => {
			for (let k = 0; k < 6; k++) {
				const f = 1 - k * 0.15;
				const tone = 236 - k * 6;
				el('path', { d: smooth(blob(cx + k * 6, cy - k * 5, rx * f, ry * f, 0.12, 40, s + k * 0.4), true), fill: `rgb(${tone},${tone - 9},${tone - 32})`, stroke: '#bba97f', 'stroke-width': 1.3 });
			}
		});

		// fiume dal lago al mare
		const mouth = coastAt(Math.PI * 0.79);
		const river = smooth([[1500, 560], [1390, 690], [1230, 760], [1080, 870], STOPS[2].p, [760, 1060], [640, 1110], [mouth[0] + 10, mouth[1] - 10], [mouth[0] - 60, mouth[1] + 30]]);
		el('path', { d: river, fill: 'none', stroke: '#9dbcbe', 'stroke-width': 22, 'stroke-linecap': 'round' });
		el('path', { d: river, fill: 'none', stroke: '#bcd3d3', 'stroke-width': 11, 'stroke-linecap': 'round' });
		// lago
		el('path', { d: smooth(blob(1500, 545, 105, 62, 0.16, 36, 3), true), fill: '#bcd3d3', stroke: '#8fb0b2', 'stroke-width': 2.5 });

		// bosco: chiome come piccoli cerchi
		const forest = el('g', {});
		for (let i = 0; i < 320; i++) {
			const a = rand() * Math.PI * 2, r = Math.sqrt(rand());
			const x = 1880 + Math.cos(a) * 250 * r, y = 860 + Math.sin(a) * 250 * r;
			const k = coastK(Math.atan2(y - IC[1], x - IC[0]));
			if (Math.hypot((x - IC[0]) / (IR[0] * k), (y - IC[1]) / (IR[1] * k)) > 0.92) continue;
			const rr = 8 + rand() * 7;
			el('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r: rr.toFixed(1), fill: rand() > 0.5 ? '#aebb8c' : '#b9c497', stroke: '#86916a', 'stroke-width': 1.2 }, forest);
		}
		// alberi sparsi
		for (let i = 0; i < 90; i++) {
			const p = coastAt(rand() * Math.PI * 2);
			const f = 0.45 + rand() * 0.4;
			const x = IC[0] + (p[0] - IC[0]) * f, y = IC[1] + (p[1] - IC[1]) * f;
			el('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r: (6 + rand() * 5).toFixed(1), fill: '#b9c497', stroke: '#86916a', 'stroke-width': 1.1 });
		}

		// strade: bordo e carreggiata
		LEGS.forEach((leg) => el('path', { d: smooth(leg), fill: 'none', stroke: '#cdbf9f', 'stroke-width': 13, 'stroke-linecap': 'round' }));
		const extra = [smooth([STOPS[1].p, [640, 560], [760, 470], [960, 420]]), smooth([STOPS[2].p, [960, 1160], [1120, 1260], [1300, 1290]])];
		extra.forEach((d) => el('path', { d, fill: 'none', stroke: '#cdbf9f', 'stroke-width': 10, 'stroke-linecap': 'round' }));
		LEGS.forEach((leg) => el('path', { d: smooth(leg), fill: 'none', stroke: '#fbf7ee', 'stroke-width': 8, 'stroke-linecap': 'round' }));
		extra.forEach((d) => el('path', { d, fill: 'none', stroke: '#fbf7ee', 'stroke-width': 5.5, 'stroke-linecap': 'round' }));

		// paese: isolati attorno alla piazza del mercato
		const town = el('g', {});
		for (let i = 0; i < 90; i++) {
			const a = rand() * Math.PI * 2, r = 40 + Math.pow(rand(), 0.8) * 150;
			const x = 560 + Math.cos(a) * r * 1.1, y = 700 + Math.sin(a) * r * 0.8;
			const w = 16 + rand() * 22, h = 12 + rand() * 16;
			el('rect', { x: (x - w / 2).toFixed(1), y: (y - h / 2).toFixed(1), width: w.toFixed(1), height: h.toFixed(1), fill: rand() > 0.3 ? '#dca88a' : '#e6c0a5', stroke: '#b57e60', 'stroke-width': 1.2, transform: `rotate(${((rand() - 0.5) * 30).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)})` }, town);
		}
		el('rect', { x: 528, y: 664, width: 64, height: 52, fill: '#f4ecdc', stroke: '#b57e60', 'stroke-width': 1.5, rx: 3 });

		// molo
		el('rect', { x: pierP[0] - 120, y: pierP[1] - 9, width: 150, height: 18, fill: '#c8ad86', stroke: '#8f7556', 'stroke-width': 1.5 });
		for (let i = 0; i < 6; i++) el('line', { x1: pierP[0] - 110 + i * 24, y1: pierP[1] - 9, x2: pierP[0] - 110 + i * 24, y2: pierP[1] + 9, stroke: '#8f7556', 'stroke-width': 1 });
		// barca
		el('path', { d: `M${pierP[0] - 200} ${pierP[1] + 40} l60 0 l-10 14 l-42 0 Z`, fill: '#f8f3e8', stroke: '#6e6450', 'stroke-width': 1.5 });
		// ponte
		el('rect', { x: STOPS[2].p[0] - 22, y: STOPS[2].p[1] - 9, width: 44, height: 18, fill: '#d8ccb3', stroke: '#8d7f62', 'stroke-width': 1.5, transform: `rotate(-38 ${STOPS[2].p[0]} ${STOPS[2].p[1]})` });
		// faro
		const [fx, fy] = lightP;
		el('circle', { cx: fx - 6, cy: fy - 2, r: 44, fill: '#f6e7b9', opacity: 0.55 });
		el('path', { d: `M${fx - 14} ${fy + 8} L${fx - 9} ${fy - 30} L${fx - 3} ${fy - 30} L${fx + 2} ${fy + 8} Z`, fill: '#f8f3e8', stroke: '#6e6450', 'stroke-width': 1.5 });
		el('rect', { x: fx - 10, y: fy - 18, width: 8, height: 6, fill: '#c4532d' });

		// itinerario: tratteggio di fondo e tratto pieno che si disegna con lo scroll
		const legEls = LEGS.map((leg) => {
			const d = smooth(leg);
			el('path', { d, fill: 'none', stroke: '#c4532d', 'stroke-width': 3, 'stroke-dasharray': '2 9', 'stroke-linecap': 'round', opacity: 0.7 });
			const solid = el('path', { d, fill: 'none', stroke: '#c4532d', 'stroke-width': 4.5, 'stroke-linecap': 'round' });
			const len = solid.getTotalLength();
			solid.style.strokeDasharray = `${len} ${len}`;
			solid.style.strokeDashoffset = len;
			return { solid, len };
		});

		// toponimi
		const label = (x, y, txt, size, cls = '', rot = 0) => {
			const t = el('text', { x, y, 'font-size': size, 'text-anchor': 'middle', class: cls, transform: rot ? `rotate(${rot} ${x} ${y})` : '' });
			t.textContent = txt;
		};
		label(300, 170, 'MARE DI PONENTE', 34, 'sea-label', -6);
		label(2150, 1500, 'CANALE DEL SOLE', 30, 'sea-label', -4);
		label(1330, 300, 'Colle Grande', 26);
		label(1730, 300, 'Monte Rado', 24);
		label(1060, 420, 'Poggio', 22);
		label(560, 590, 'Borgo', 26);
		label(1880, 1130, 'Bosco dei Castagni', 24);
		label(1500, 640, 'Lago Alto', 22);
		label(1130, 1080, 'Campi', 20);
		label(690, 1095, 'fiume Lento', 20, '', -18);
		return legEls;
	}
	const legEls = drawMap();

	// ---------- marcatori, cronologia e scheda ----------
	const markerBox = document.querySelector('.ht-markers');
	const markers = STOPS.map((s, i) => {
		const m = document.createElement('span');
		m.className = 'ht-marker';
		m.textContent = String(i + 1).padStart(2, '0');
		markerBox.appendChild(m);
		return m;
	});
	const ol = document.querySelector('.ht-timeline ol');
	const fill = document.createElement('span');
	fill.className = 'ht-fill';
	ol.appendChild(fill);
	const rows = STOPS.map((s, i) => {
		const li = document.createElement('li');
		li.innerHTML = `<button type="button" aria-label="Tappa ${i + 1}: ${s.t}"><span class="ht-dot">${String(i + 1).padStart(2, '0')}</span><span class="ht-tl-text"><b>${s.t}</b><small>${s.h}</small></span></button>`;
		ol.appendChild(li);
		return li;
	});
	const card = document.querySelector('.ht-card');
	const cardN = card.querySelector('.ht-card__n');
	const cardTime = card.querySelector('.ht-card__time');
	const cardKm = card.querySelector('.ht-card__km');
	const cardTitle = card.querySelector('.ht-card__title');
	const cardText = card.querySelector('.ht-card__text');
	const leader = document.querySelector('.ht-leader path');
	const leaderDot = document.querySelector('.ht-leader circle');

	// ---------- camera ----------
	let W = 1, H = 1, mobile = false;
	function resize() {
		W = pin.clientWidth;
		H = pin.clientHeight;
		mobile = W < 760;
		svg.setAttribute('width', W);
		svg.setAttribute('height', H);
		dirty = true;
	}
	let dirty = true;
	// zoom e punto dello schermo su cui centrare la tappa (lasciando liberi cronologia e scheda)
	// panoramica: l'isola intera nello spazio lasciato libero dalla cronologia
	const SIDE = 300;
	const overviewZoom = () => (mobile ? W / (MW * 0.86) : Math.min((W - SIDE) / (MW * 0.84), H / (MH * 0.86)));
	const overviewFocus = () => (mobile ? [W / 2, H * 0.47] : [SIDE + (W - SIDE) / 2, H / 2]);
	const stopZoom = () => (mobile ? 0.95 : Math.max(W / MW, H / MH) * 2.3);
	const focus = () => (mobile ? [W * 0.5, H * 0.38] : [W * 0.58, H * 0.42]);
	const KEYS = [{ p: IC, z: 'o' }, ...STOPS.map((s) => ({ p: s.p, z: 's' }))];

	const cam = { x: IC[0], y: IC[1], z: 1, fx: 0, fy: 0 };
	let active = -1;
	const ease = gsap.parseEase('power2.inOut');

	function computeCamera(prog) {
		const segs = KEYS.length - 1;
		const P = prog * segs;
		const i = Math.min(Math.floor(P), segs - 1);
		const raw = P - i;
		// sosta su ogni tappa: il volo occupa la parte centrale del tratto
		const t = ease(gsap.utils.clamp(0, 1, (raw - 0.22) / 0.6));
		const A = KEYS[i], B = KEYS[i + 1];
		const zA = A.z === 'o' ? overviewZoom() : stopZoom();
		const zB = B.z === 'o' ? overviewZoom() : stopZoom();
		// il volo si allontana a metà strada, in proporzione alla distanza
		const dist = Math.hypot(B.p[0] - A.p[0], B.p[1] - A.p[1]);
		const dip = reduceMotion ? 0 : Math.min(0.42, dist / 2200) * Math.sin(Math.PI * t);
		cam.x = A.p[0] + (B.p[0] - A.p[0]) * t;
		cam.y = A.p[1] + (B.p[1] - A.p[1]) * t;
		cam.z = Math.exp(Math.log(zA) + (Math.log(zB) - Math.log(zA)) * t) * (1 - dip);
		// il punto di fuoco passa dal centro dello schermo (panoramica) al punto libero
		const [fx, fy] = focus();
		const fA = A.z === 'o' ? overviewFocus() : [fx, fy];
		const fB = B.z === 'o' ? overviewFocus() : [fx, fy];
		cam.fx = fA[0] + (fB[0] - fA[0]) * t;
		cam.fy = fA[1] + (fB[1] - fA[1]) * t;
		return { i, t };
	}

	const toScreen = ([x, y]) => [(x - cam.x) * cam.z + cam.fx, (y - cam.y) * cam.z + cam.fy];

	function setActive(k) {
		if (k === active) return;
		const dir = k > active ? 1 : -1;
		active = k;
		markers.forEach((m, j) => {
			m.classList.toggle('is-on', j === k);
			m.classList.toggle('is-done', j < k);
		});
		rows.forEach((r, j) => {
			r.classList.toggle('is-on', j === k);
			r.classList.toggle('is-done', j < k);
		});
		const s = STOPS[Math.max(0, k)];
		const show = k >= 0;
		gsap.killTweensOf(card);
		gsap.timeline()
			.to(card, { autoAlpha: 0, y: 14 * dir, duration: 0.2, ease: 'power2.in' })
			.add(() => {
				cardN.textContent = String(Math.max(0, k) + 1).padStart(2, '0');
				cardTime.textContent = s.h;
				cardKm.textContent = s.km;
				cardTitle.textContent = s.t;
				cardText.textContent = s.x;
			})
			.to(card, { autoAlpha: show ? 1 : 0, y: 0, duration: 0.45, ease: 'power3.out' });
	}

	let prog = 0, target = 0;
	const st = ScrollTrigger.create({
		trigger: pin,
		start: 'top top',
		end: () => '+=' + (KEYS.length - 1) * window.innerHeight * 1.1,
		pin: true,
		onUpdate: (self) => { target = self.progress; },
		onRefresh: (self) => { target = self.progress; resize(); },
	});

	// clic/tap su una tappa della cronologia: scorre fino al suo capitolo
	rows.forEach((r, j) => r.querySelector('button').addEventListener('click', () => {
		const y = st.start + ((j + 1) / (KEYS.length - 1)) * (st.end - st.start);
		lenis.scrollTo(y, { duration: 1.4 });
	}));

	function render() {
		const { i, t } = computeCamera(prog);
		const vw = W / cam.z, vh = H / cam.z;
		const vx = cam.x - cam.fx / cam.z, vy = cam.y - cam.fy / cam.z;
		svg.setAttribute('viewBox', `${vx.toFixed(2)} ${vy.toFixed(2)} ${vw.toFixed(2)} ${vh.toFixed(2)}`);

		// marcatori a dimensione costante sullo schermo
		markers.forEach((m, j) => {
			const [sx, sy] = toScreen(STOPS[j].p);
			m.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0)`;
		});

		// tappa attiva e percorso disegnato fin lì
		const segs = KEYS.length - 1;
		const P = prog * segs;
		const k = P < 0.5 ? -1 : Math.min(STOPS.length - 1, Math.round(P) - 1);
		setActive(k);
		legEls.forEach((leg, j) => {
			// il tratto j collega la tappa j alla j+1 (KEYS j+1 → j+2)
			const local = j + 1 === i ? t : j + 1 < i ? 1 : 0;
			leg.solid.style.strokeDashoffset = (leg.len * (1 - local)).toFixed(1);
		});
		fill.style[mobile ? 'width' : 'height'] = '0';
		if (k >= 0) {
			const r0 = rows[0].querySelector('.ht-dot').getBoundingClientRect();
			const rk = rows[k].querySelector('.ht-dot').getBoundingClientRect();
			fill.style[mobile ? 'width' : 'height'] = (mobile ? rk.left - r0.left : rk.top - r0.top) + 'px';
		}
		fill.style[mobile ? 'height' : 'width'] = '';

		// linea guida dalla riga della cronologia al marcatore
		if (k >= 0) {
			const pr = pin.getBoundingClientRect();
			const dot = rows[k].querySelector('.ht-dot').getBoundingClientRect();
			const [mx, my] = toScreen(STOPS[k].p);
			let sx, sy, d;
			if (mobile) {
				sx = dot.left + dot.width / 2 - pr.left;
				sy = dot.bottom - pr.top + 4;
				d = `M${sx} ${sy} C${sx} ${sy + 60} ${mx} ${my - 80} ${mx} ${my - 22}`;
			} else {
				const panel = document.querySelector('.ht-timeline').getBoundingClientRect();
				sx = panel.right - pr.left + 6;
				sy = dot.top + dot.height / 2 - pr.top;
				const cx = (sx + mx) / 2;
				d = `M${sx} ${sy} C${cx} ${sy} ${cx} ${my} ${mx - 22} ${my}`;
			}
			leader.setAttribute('d', d);
			leaderDot.setAttribute('cx', sx);
			leaderDot.setAttribute('cy', sy);
			leader.parentNode.style.opacity = '1';
		} else {
			leader.parentNode.style.opacity = '0';
		}
	}

	window.addEventListener('resize', () => { resize(); });
	resize();
	gsap.set(card, { autoAlpha: 0 });

	gsap.ticker.add((time, dms) => {
		const k = Math.min(1, (dms / 1000) * 8);
		const before = prog;
		prog += (target - prog) * k;
		if (Math.abs(target - prog) < 1e-5) prog = target;
		if (prog !== before || dirty) {
			dirty = false;
			render();
		}
	});
})();
