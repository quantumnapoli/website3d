// 157 · Phone Fly In Follow — lo schermo dell'app, disegnato in canvas 2D.
// Tre schermate (Catalogo, Scheda, Raccolta) progettate in punti su una larghezza di 390, poi scalate sul canvas.
// Il passaggio tra due schermate è una spinta laterale (la nuova entra da destra, la vecchia arretra e si scurisce).

const PT = 390;                       // larghezza di progetto in punti
const C = {
	carta: '#f3f1ec', carta2: '#e9e5dc', inchiostro: '#1c1b19', tenue: '#7a756d',
	terracotta: '#b4532f', crema: '#ede6d8', blu: '#1f2c4a', linea: 'rgba(28,27,25,0.12)',
};
const SANS = '"Inter", "Helvetica Neue", Helvetica, Arial, sans-serif';
const MONO = 'ui-monospace, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace';

const CARTE = [
	{ f: 'vaso-s', nome: 'Vaso da piedistallo', cat: 'Ceramica' },
	{ f: 'poster-forma-s', nome: 'Locandina Forma', cat: 'Stampe' },
	{ f: 'argilla-s', nome: 'Al tornio', cat: 'Ceramica' },
	{ f: 'lino-s', nome: 'Lino inchiostro', cat: 'Tessuti' },
	{ f: 'espresso-s', nome: 'Tazzina su ardesia', cat: 'Cucina' },
	{ f: 'poster-luce-s', nome: 'Locandina Luce', cat: 'Stampe' },
	{ f: 'pane-s', nome: 'Pane di casa', cat: 'Cucina' },
	{ f: 'scala-s', nome: 'Scala bianca', cat: 'Luoghi' },
];

export function creaSchermo(larghezza, rapporto) {
	const canvas = document.createElement('canvas');
	canvas.width = larghezza;
	canvas.height = Math.round(larghezza / rapporto);
	const g = canvas.getContext('2d');
	const s = larghezza / PT;                 // punti → pixel
	const H = canvas.height / s;              // altezza in punti
	const img = {};

	const pronto = Promise.all([...CARTE.map((c) => c.f), 'vaso', 'lino'].map((nome) => new Promise((ok) => {
		const im = new Image();
		im.onload = () => { img[nome] = im; ok(); };
		im.onerror = () => ok();
		im.src = `assets/img/${nome}.webp`;
	})));

	/* ---------- primitive ---------- */
	function rr(x, y, w, h, r) {
		g.beginPath();
		g.moveTo(x + r, y);
		g.arcTo(x + w, y, x + w, y + h, r);
		g.arcTo(x + w, y + h, x, y + h, r);
		g.arcTo(x, y + h, x, y, r);
		g.arcTo(x, y, x + w, y, r);
		g.closePath();
	}
	function testo(t, x, y, font, colore, allinea = 'left') {
		g.font = font;
		g.fillStyle = colore;
		g.textAlign = allinea;
		g.textBaseline = 'alphabetic';
		g.fillText(t, x, y);
	}
	function spaziato(t, x, y, px, colore, spazio) {
		g.font = `500 ${px}px ${MONO}`;
		g.fillStyle = colore;
		g.textAlign = 'left';
		let cx = x;
		for (const ch of t) { g.fillText(ch, cx, y); cx += g.measureText(ch).width + spazio; }
	}
	function foto(nome, x, y, w, h, r) {
		g.save();
		rr(x, y, w, h, r);
		g.clip();
		const im = img[nome];
		if (im) {
			const ar = im.width / im.height, br = w / h;
			let sw = im.width, sh = im.height, sx = 0, sy = 0;
			if (ar > br) { sw = im.height * br; sx = (im.width - sw) / 2; } else { sh = im.width / br; sy = (im.height - sh) / 2; }
			g.drawImage(im, sx, sy, sw, sh, x, y, w, h);
		} else {
			g.fillStyle = C.carta2; g.fillRect(x, y, w, h);
		}
		g.restore();
	}
	function cuore(cx, cy, k, pieno) {
		g.save();
		g.translate(cx, cy); g.scale(k, k);
		g.beginPath();
		g.moveTo(0, 5);
		g.bezierCurveTo(-9, -1, -6, -9, 0, -4.5);
		g.bezierCurveTo(6, -9, 9, -1, 0, 5);
		g.closePath();
		g.lineWidth = 1.5 / k;
		if (pieno) { g.fillStyle = C.terracotta; g.fill(); } else { g.strokeStyle = C.inchiostro; g.stroke(); }
		g.restore();
	}

	/* ---------- barra di stato e indicatore home ---------- */
	function barraStato(chiaro) {
		const col = chiaro ? '#fff' : C.inchiostro;
		testo('9:41', 34, 36, `600 16px ${SANS}`, col);
		g.fillStyle = '#000';
		rr(PT / 2 - 62, 11, 124, 36, 18); g.fill();
		// tacche del segnale
		g.fillStyle = col;
		for (let i = 0; i < 4; i++) { rr(290 + i * 5.5, 32 - (i + 1) * 2.6, 3.6, (i + 1) * 2.6, 1); g.fill(); }
		// rete
		g.strokeStyle = col; g.lineWidth = 1.8; g.lineCap = 'round';
		for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(320, 33, 3 + i * 3.6, -Math.PI * 0.75, -Math.PI * 0.25); g.stroke(); }
		// batteria
		g.lineWidth = 1.2; g.globalAlpha = 0.5; rr(334, 23, 25, 12.5, 3.5); g.stroke(); g.globalAlpha = 1;
		rr(336, 25, 18, 8.5, 2); g.fill();
		rr(360.5, 27, 1.8, 4.5, 1); g.fill();
	}
	function home(chiaro) {
		g.fillStyle = chiaro ? 'rgba(255,255,255,.9)' : C.inchiostro;
		rr(PT / 2 - 67, H - 13, 134, 5, 2.5); g.fill();
	}
	function tabBar(attiva) {
		const y = H - 84;
		g.fillStyle = 'rgba(243,241,236,0.96)';
		g.fillRect(0, y, PT, 84);
		g.fillStyle = C.linea; g.fillRect(0, y, PT, 1);
		const voci = ['Catalogo', 'Cerca', 'Salvati', 'Profilo'];
		voci.forEach((v, i) => {
			const cx = 49 + i * 97.5;
			const on = i === attiva;
			const col = on ? C.inchiostro : '#a19c93';
			g.strokeStyle = col; g.fillStyle = col; g.lineWidth = 1.7; g.lineJoin = 'round';
			const iy = y + 22;
			if (i === 0) { for (let k = 0; k < 4; k++) { rr(cx - 10 + (k % 2) * 11, iy - 9 + Math.floor(k / 2) * 11, 9, 9, 2.2); on ? g.fill() : g.stroke(); } }
			if (i === 1) { g.beginPath(); g.arc(cx - 2, iy - 1, 7, 0, 7); g.stroke(); g.beginPath(); g.moveTo(cx + 3, iy + 4); g.lineTo(cx + 9, iy + 10); g.stroke(); }
			if (i === 2) cuore(cx, iy + 1, 1.25, on);
			if (i === 3) { g.beginPath(); g.arc(cx, iy - 4, 4.5, 0, 7); g.stroke(); g.beginPath(); g.arc(cx, iy + 11, 9, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); }
			testo(v, cx, y + 47, `${on ? 600 : 500} 10.5px ${SANS}`, col, 'center');
		});
		home(false);
	}

	/* ---------- schermata 1: catalogo ---------- */
	function catalogo(scorri) {
		g.fillStyle = C.carta; g.fillRect(0, 0, PT, H);
		const top = 196 - scorri;
		const cw = (PT - 40 - 12) / 2, ch = cw * 4 / 3;
		CARTE.slice(0, 8).forEach((c, i) => {
			const x = 20 + (i % 2) * (cw + 12);
			const y = top + Math.floor(i / 2) * (ch + 58) + (i % 2) * 28;
			if (y > H || y + ch + 50 < 120) return;
			foto(c.f, x, y, cw, ch, 14);
			// cuore su fondo chiaro
			g.fillStyle = 'rgba(243,241,236,0.92)';
			g.beginPath(); g.arc(x + cw - 20, y + 20, 13, 0, 7); g.fill();
			cuore(x + cw - 20, y + 21, 0.95, i === 1);
			testo(c.nome, x + 2, y + ch + 22, `600 14px ${SANS}`, C.inchiostro);
			testo(c.cat, x + 2, y + ch + 40, `400 12.5px ${SANS}`, C.tenue);
		});
		// intestazione su fondo pieno (il contenuto le scorre sotto)
		const grad = g.createLinearGradient(0, 168, 0, 196);
		grad.addColorStop(0, 'rgba(243,241,236,1)'); grad.addColorStop(1, 'rgba(243,241,236,0)');
		g.fillStyle = C.carta; g.fillRect(0, 0, PT, 178);
		g.fillStyle = grad; g.fillRect(0, 178, PT, 18);
		barraStato(false);
		spaziato('ATELIER ARDESIA', 22, 84, 10.5, C.tenue, 1.4);
		testo('Catalogo', 19, 124, `700 36px ${SANS}`, C.inchiostro);
		g.fillStyle = C.carta2; g.beginPath(); g.arc(PT - 40, 110, 19, 0, 7); g.fill();
		g.strokeStyle = C.inchiostro; g.lineWidth = 1.7;
		g.beginPath(); g.arc(PT - 42, 108, 6.5, 0, 7); g.stroke();
		g.beginPath(); g.moveTo(PT - 37, 113); g.lineTo(PT - 32, 118); g.stroke();
		// filtri
		let x = 20;
		['Tutto', 'Ceramica', 'Tessuti', 'Stampe', 'Cucina'].forEach((t, i) => {
			g.font = `${i === 0 ? 600 : 500} 13.5px ${SANS}`;
			const w = g.measureText(t).width + 30;
			rr(x, 144, w, 32, 16);
			if (i === 0) { g.fillStyle = C.inchiostro; g.fill(); } else { g.strokeStyle = 'rgba(28,27,25,0.2)'; g.lineWidth = 1; g.stroke(); }
			testo(t, x + w / 2, 165, g.font, i === 0 ? C.carta : C.inchiostro, 'center');
			x += w + 8;
		});
		tabBar(0);
	}

	/* ---------- schermata 2: scheda ---------- */
	function scheda() {
		g.fillStyle = C.carta; g.fillRect(0, 0, PT, H);
		foto('vaso', 0, 0, PT, 500, 0);
		barraStato(false);
		// pulsanti tondi sulla foto
		[[38, 76], [PT - 38, 76]].forEach(([cx, cy], i) => {
			g.fillStyle = 'rgba(243,241,236,0.9)'; g.beginPath(); g.arc(cx, cy, 20, 0, 7); g.fill();
			if (i === 0) {
				g.strokeStyle = C.inchiostro; g.lineWidth = 1.9; g.lineCap = 'round'; g.lineJoin = 'round';
				g.beginPath(); g.moveTo(cx + 3, cy - 7); g.lineTo(cx - 4, cy); g.lineTo(cx + 3, cy + 7); g.stroke();
			} else cuore(cx, cy + 1, 1.15, true);
		});
		// puntini della galleria
		[0, 1, 2].forEach((i) => {
			g.fillStyle = i === 0 ? '#fff' : 'rgba(255,255,255,.5)';
			rr(PT / 2 - 22 + i * 16 + (i > 0 ? 8 : 0), 446, i === 0 ? 18 : 6, 6, 3); g.fill();
		});
		// foglio chiaro con angoli tondi
		g.fillStyle = C.carta;
		rr(0, 470, PT, H - 470 + 30, 28); g.fill();
		spaziato('CERAMICA · TERRACOTTA', 22, 512, 10.5, C.tenue, 1.2);
		testo('Vaso da piedistallo', 20, 548, `700 27px ${SANS}`, C.inchiostro);
		testo('Una forma semplice in terracotta,', 21, 580, `400 15px ${SANS}`, C.tenue);
		testo('pensata per stare da sola.', 21, 600, `400 15px ${SANS}`, C.tenue);
		// finiture
		testo('Finitura', 21, 640, `600 13px ${SANS}`, C.inchiostro);
		[C.terracotta, C.crema, '#3b3a37'].forEach((col, i) => {
			const cx = 34 + i * 40;
			if (i === 0) { g.strokeStyle = C.inchiostro; g.lineWidth = 1.5; g.beginPath(); g.arc(cx, 670, 16, 0, 7); g.stroke(); }
			g.fillStyle = col; g.beginPath(); g.arc(cx, 670, 12, 0, 7); g.fill();
			if (i === 1) { g.strokeStyle = 'rgba(28,27,25,.15)'; g.lineWidth = 1; g.stroke(); }
		});
		// pulsante
		rr(20, H - 112, PT - 40, 56, 28);
		g.fillStyle = C.inchiostro; g.fill();
		testo('Salva nella raccolta', PT / 2, H - 78, `600 16px ${SANS}`, C.carta, 'center');
		home(false);
	}

	/* ---------- schermata 3: raccolta ---------- */
	function raccolta() {
		g.fillStyle = C.carta; g.fillRect(0, 0, PT, H);
		barraStato(false);
		spaziato('3 CARTE SALVATE', 22, 84, 10.5, C.tenue, 1.4);
		testo('Raccolta', 19, 124, `700 36px ${SANS}`, C.inchiostro);
		// ventaglio di tre carte
		const fan = [['lino-s', -9, -70], ['poster-luce-s', 8, 70], ['vaso-s', 0, 0]];
		fan.forEach(([f, deg, dx]) => {
			g.save();
			g.translate(PT / 2 + dx, 290 + Math.abs(dx) * 0.12);
			g.rotate((deg * Math.PI) / 180);
			g.shadowColor = 'rgba(28,27,25,.22)'; g.shadowBlur = 24; g.shadowOffsetY = 10;
			g.fillStyle = C.carta; rr(-74, -99, 148, 198, 14); g.fill();
			g.shadowColor = 'transparent';
			foto(f, -74, -99, 148, 198, 14);
			g.restore();
		});
		// elenco
		const righe = [['lino-s', 'Lino inchiostro', 'Tessuti'], ['vaso-s', 'Vaso da piedistallo', 'Ceramica'], ['poster-luce-s', 'Locandina Luce', 'Stampe']];
		righe.forEach(([f, n, c], i) => {
			const y = 432 + i * 74;
			g.fillStyle = C.linea; g.fillRect(20, y - 10, PT - 40, 1);
			foto(f, 20, y, 54, 54, 10);
			testo(n, 88, y + 24, `600 15px ${SANS}`, C.inchiostro);
			testo(c, 88, y + 43, `400 13px ${SANS}`, C.tenue);
			g.strokeStyle = '#a19c93'; g.lineWidth = 1.7; g.lineCap = 'round';
			g.beginPath(); g.moveTo(PT - 34, y + 21); g.lineTo(PT - 28, y + 27); g.lineTo(PT - 34, y + 33); g.stroke();
		});
		rr(20, H - 166, PT - 40, 52, 26);
		g.strokeStyle = C.inchiostro; g.lineWidth = 1.5; g.stroke();
		testo('Condividi la raccolta', PT / 2, H - 134, `600 15px ${SANS}`, C.inchiostro, 'center');
		tabBar(2);
	}

	const SCHERMATE = [catalogo, scheda, raccolta];
	function una(i, scorri) {
		SCHERMATE[i](scorri);
	}

	/** disegna lo stato: da → a con avanzamento k (0..1), scorri = spostamento della griglia del catalogo */
	function disegna({ da, a, k, scorri }) {
		g.setTransform(s, 0, 0, s, 0, 0);
		if (k <= 0 || da === a) { una(da, scorri); return; }
		if (k >= 1) { una(a, scorri); return; }
		const e = 1 - Math.pow(1 - k, 3);
		const avanti = a > da;
		// la vecchia arretra di un terzo e si scurisce, la nuova entra intera dal lato
		g.save();
		g.translate((avanti ? -0.3 : 0.3) * PT * e, 0);
		una(da, scorri);
		g.fillStyle = `rgba(20,19,17,${0.28 * e})`; g.fillRect(-PT, 0, PT * 3, H);
		g.restore();
		g.save();
		g.translate((avanti ? 1 : -1) * PT * (1 - e), 0);
		g.shadowColor = 'rgba(0,0,0,.25)'; g.shadowBlur = 30;
		g.fillStyle = C.carta; g.fillRect(0, 0, PT, H);
		g.shadowColor = 'transparent';
		una(a, scorri);
		g.restore();
	}

	return { canvas, disegna, pronto };
}
