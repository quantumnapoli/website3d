// 139 · Powers Of Ten Zoom
// Discesa continua dentro una fetta di pane, dal tavolo al singolo granulo di amido.
// Tutto il mondo è una funzione di un solo shader, in millimetri, con l'origine sul granulo finale:
// così la precisione dei float regge fino ai micron. Lo scroll muove z e il campo inquadrato vale
// 420 mm · 10^(−z) (zoom esponenziale). Le "scene" sono quattro rappresentazioni dello stesso mondo
// (colore, bianco e nero, microscopio in campo chiaro, luce polarizzata) che si scambiano quando il
// dettaglio successivo riempie lo schermo: l'alveolo, la parete di mollica, il granulo.
import * as THREE from 'three';

gsap.registerPlugin(ScrollTrigger);

const riduci = matchMedia('(prefers-reduced-motion: reduce)').matches;
if (!riduci) {
	const lenis = new Lenis({ lerp: 0.1 });
	lenis.on('scroll', ScrollTrigger.update);
	gsap.ticker.add((t) => lenis.raf(t * 1000));
	gsap.ticker.lagSmoothing(0);
}

const pin = document.querySelector('.zoom__pin');
const canvas = document.querySelector('.zoom__canvas');
const livelli = [...document.querySelectorAll('.livello')];
const scheda = document.querySelector('.scheda');
const schedaCampo = document.querySelector('.scheda__campo');
const schedaConta = document.querySelector('.scheda__conta');
const graf = document.querySelector('.scheda__graf');
const righello = document.querySelector('.righello');
const righelloVal = document.querySelector('.righello__val');
const asta = document.querySelector('.righello__asta');
const cursore = document.querySelector('.righello__cursore');

// ---------- scala ----------
const CAMPO0 = 420;          // mm inquadrati (lato corto dello schermo) all'inizio
const Z_FINE = 4.06;         // ultimo livello: circa 37 µm
// soste sui cinque livelli: [inizio progress, fine progress, z]
const SOSTE = [
	[0.0, 0.06, 0.0],
	[0.24, 0.3, 1.15],
	[0.48, 0.54, 2.25],
	[0.71, 0.76, 3.25],
	[0.94, 1.0, Z_FINE],
];
const easeViaggio = gsap.parseEase('sine.inOut');
function zDaProgress(p) {
	for (let i = 0; i < SOSTE.length; i++) {
		const [a, b, z] = SOSTE[i];
		if (p <= b) {
			if (p >= a || i === 0) return z;
			const [, bPrec, zPrec] = SOSTE[i - 1];
			return zPrec + (z - zPrec) * easeViaggio((p - bPrec) / (a - bPrec));
		}
	}
	return Z_FINE;
}

// punti di mira (mm): E sulla crosta, origine sulla parete di mollica e sul granulo finale
const E = { x: 0, y: 9.5 };
const D = { x: -20, y: -64 };   // scarto iniziale: si parte dal centro del tagliere
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function centro(z, campo) {
	const k = smooth(1.3, 2.2, z);
	const ax = E.x * (1 - k), ay = E.y * (1 - k);
	const f = (campo / CAMPO0) * (1 - smooth(2.0, 3.2, z));
	return [ax + D.x * f, ay + D.y * f];
}

// ---------- formattazione ----------
const fmt1 = new Intl.NumberFormat('it-IT', { maximumFractionDigits: 1, minimumFractionDigits: 1 });
const fmt0 = new Intl.NumberFormat('it-IT', { maximumFractionDigits: 0 });
function misura(mm) {
	if (mm >= 100) return fmt0.format(mm / 10) + ' cm';
	if (mm >= 10) return fmt1.format(mm / 10) + ' cm';
	if (mm >= 1) return fmt1.format(mm) + ' mm';
	return fmt0.format(mm * 1000) + ' µm';
}

// ---------- righello logaritmico: da 1 m (alto) a 10 µm (basso) ----------
const LOG_ALTO = 3, LOG_BASSO = -2;
['1 m', '10 cm', '1 cm', '1 mm', '100 µm', '10 µm'].forEach((t, i) => {
	const tacca = document.createElement('span');
	tacca.className = 'righello__tacca';
	tacca.style.top = (i / 5) * 100 + '%';
	tacca.dataset.t = t;
	asta.appendChild(tacca);
	if (i < 5) for (let k = 2; k < 10; k++) {
		const m = document.createElement('span');
		m.className = 'righello__minore';
		m.style.top = ((i + 1 - Math.log10(k)) / 5) * 100 + '%';
		asta.appendChild(m);
	}
});

// ---------- hash identico allo shader, per contare gli alveoli del campione ----------
const fr = (x) => x - Math.floor(x);
function hash12(x, y) {
	let a = fr(x * 0.1031), b = fr(y * 0.1031), c = fr(x * 0.1031);
	const d = a * (b + 33.33) + b * (c + 33.33) + c * (a + 33.33);
	a += d; b += d; c += d;
	return fr((a + b) * c);
}
const CELLE = [5.0, 2.2, 0.9, 0.38];
(function istogramma() {
	// stessa regola dello shader: soglia di presenza, raggio, esclusione vicino all'origine
	const lato = 40; // campione 4 × 4 cm attorno all'origine
	const bins = new Array(12).fill(0);
	const LMIN = Math.log10(0.1), LMAX = Math.log10(5);
	let n = 0;
	CELLE.forEach((cell, k) => {
		const cw = cell, ch = cell * 1.25;
		for (let iy = Math.floor(-lato / 2 / ch); iy <= lato / 2 / ch; iy++) {
			for (let ix = Math.floor(-lato / 2 / cw); ix <= lato / 2 / cw; ix++) {
				const idx = ix + k * 37, idy = iy + k * 37;
				const h = hash12(idx + 11, idy + 11);
				if (h < 0.28) continue;
				const r = 0.1 + 0.3 * h * h;
				const dmm = 2 * r * cell;
				const b = Math.floor(((Math.log10(dmm) - LMIN) / (LMAX - LMIN)) * bins.length);
				if (b >= 0 && b < bins.length) bins[b]++;
				n++;
			}
		}
	});
	schedaConta.textContent = new Intl.NumberFormat('it-IT').format(n);
	const max = Math.max(...bins);
	const w = 240 / bins.length;
	let svg = '<line x1="0" y1="91.5" x2="240" y2="91.5" class="asse"/>';
	bins.forEach((v, i) => {
		const h = Math.max(1.5, (Math.sqrt(v / max)) * 84);
		svg += `<rect x="${(i * w + 2).toFixed(1)}" y="${(91 - h).toFixed(1)}" width="${(w - 4).toFixed(1)}" height="${h.toFixed(1)}"/>`;
	});
	graf.innerHTML = svg;
})();

// ---------- shader ----------
const vert = /* glsl */ `
	void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

const frag = /* glsl */ `
	precision highp float;
	uniform vec2 uRes;
	uniform vec2 uCentro;
	uniform float uCampo;
	uniform float uZ;

	const vec2 S_C = vec2(-20.0, -60.0);    // centro della fetta
	const vec2 S_R = vec2(96.0, 72.0);      // semiassi della fetta
	const vec2 B_C = vec2(-20.0, -58.0);    // centro del tagliere
	const vec2 B_H = vec2(178.0, 130.0);    // semilati del tagliere
	const float PARETE = 0.35;              // raggio della parete di mollica senza alveoli attorno all'origine
	const vec2 LUCE = vec2(-0.6, 0.8);
	const float CELL_G = 0.032;             // passo dei granuli di amido (mm)
	const float R0 = 0.0125;                // raggio del granulo finale

	float hash12(vec2 p) {
		vec3 p3 = fract(vec3(p.xyx) * 0.1031);
		p3 += dot(p3, p3.yzx + 33.33);
		return fract((p3.x + p3.y) * p3.z);
	}
	vec2 hash22(vec2 p) {
		vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
		p3 += dot(p3, p3.yzx + 33.33);
		return fract((p3.xx + p3.yz) * p3.zy);
	}
	// 1 sotto e0, 0 sopra e1 (smoothstep con estremi invertiti non è definito in GLSL)
	float scende(float e0, float e1, float x) { return 1.0 - smoothstep(e0, e1, x); }
	float rumore(vec2 p) {
		vec2 i = floor(p), f = fract(p);
		vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
		float a = hash12(i), b = hash12(i + vec2(1.0, 0.0));
		float c = hash12(i + vec2(0.0, 1.0)), d = hash12(i + vec2(1.0, 1.0));
		return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
	}
	// fbm con livello di dettaglio: le ottave più fini del pixel si spengono
	float fbm(vec2 p, float scalaPx) {
		float s = 0.0, a = 0.5, n = 0.0;
		for (int i = 0; i < 5; i++) {
			float w = scende(0.25, 0.6, scalaPx);   // scalaPx = dimensione del pixel in unità di questa ottava
			s += a * mix(0.5, rumore(p), w);
			n += a;
			p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.3;
			a *= 0.5;
			scalaPx *= 2.0;
		}
		return s / n;
	}
	float lum(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }

	// ---------- tavolo, tagliere, fetta ----------
	vec3 tavolo(vec2 p, float px) {
		float fila = floor(p.y / 140.0);
		float fy = fract(p.y / 140.0);
		float h = hash12(vec2(fila, 3.0));
		float g = fbm(vec2(p.x * 0.004 + h * 17.0, p.y * 0.06), px * 0.06);
		float ven = sin(p.y * 0.35 + g * 14.0) * 0.5 + 0.5;
		vec3 c = mix(vec3(0.24, 0.15, 0.09), vec3(0.42, 0.28, 0.17), g);
		c = mix(c, c * 0.8, smoothstep(0.55, 1.0, ven) * 0.5);
		c *= 0.86 + 0.24 * h;
		float aa = px / 140.0 * 1.5 + 0.002;
		float fuga = smoothstep(0.0, aa + 0.006, fy) * scende(1.0 - aa - 0.006, 1.0, fy);
		return c * mix(0.3, 1.0, fuga);
	}
	float sdBox(vec2 p, vec2 h, float r) {
		vec2 q = abs(p) - h + r;
		return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
	}
	float fetta(vec2 p) {
		vec2 q = (p - S_C) / S_R;
		float r = pow(pow(abs(q.x), 2.6) + pow(abs(q.y), 2.6), 1.0 / 2.6);
		vec2 dir = q / max(length(q), 1e-4);
		r += 0.014 * (rumore(dir * 2.2 + 3.0) - 0.5);
		float d = (r - 1.0) * 80.0;
		d += (rumore(p * 0.45) - 0.5) * 1.0 + (rumore(p * 2.3) - 0.5) * 0.35;
		return d;
	}

	// alveoli su quattro ottave: x = maschera del vuoto, y = fattore di luce interno
	vec2 alveoli(vec2 p, float px) {
		float vuoto = 0.0, luce = 1.0;
		for (int k = 0; k < 4; k++) {
			float cell = k == 0 ? 5.0 : k == 1 ? 2.2 : k == 2 ? 0.9 : 0.38;
			float w = smoothstep(1.5, 5.0, cell / px);
			if (w <= 0.0) continue;
			vec2 sc = vec2(cell, cell * 1.25);
			vec2 q = p / sc;
			vec2 i = floor(q), f = fract(q);
			for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
				vec2 g = vec2(float(x), float(y));
				vec2 id = i + g + float(k) * 37.0;
				float h = hash12(id + 11.0);
				if (h < 0.28) continue;
				vec2 c = g + 0.15 + 0.7 * hash22(id);
				float r = 0.1 + 0.3 * h * h;
				vec2 cw = (i + c) * sc;
				if (length(cw) < r * cell * 1.3 + PARETE) continue;   // parete piena attorno all'origine
				vec2 dv = f - c;
				dv.x *= 1.0 + 0.16 * (hash12(id + 5.0) - 0.5);
				float d = length(dv);
				vec2 dir = dv / max(d, 1e-4);
				// contorno irregolare: lobi lenti attorno al centro più una frastagliatura fine
				float lobi = rumore(dir * 1.6 + id * 1.3) - 0.5;
				float fine = rumore(dv / r * 3.0 + id) - 0.5;
				float rr = r * (1.0 + 0.32 * lobi + 0.07 * fine);
				float aa = px / cell * 1.2;
				float m = (1.0 - smoothstep(rr - aa, rr + aa, d)) * w;
				if (m <= 0.0) continue;
				m *= 1.0 - vuoto;   // niente alveoli dentro un alveolo più grande
				// cavità: il labbro dal lato della luce getta un'ombra netta, il resto della parete è illuminato
				float dl = length(dv + LUCE * 0.42 * rr);
				float illum = 1.0 - smoothstep(rr - aa * 1.5 - 0.04 * rr, rr + aa * 1.5, dl);
				float t = clamp(d / rr, 0.0, 1.0);
				float l = mix(0.26, 0.34, t);
				l = mix(l, mix(0.5, 0.74, smoothstep(0.15, 1.0, t)), illum);
				vuoto = max(vuoto, m);
				luce = mix(luce, l, m);
			}
		}
		return vec2(vuoto, luce);
	}

	vec3 pane(vec2 p, float px, out float vuoto) {
		vuoto = 0.0;
		vec3 col = tavolo(p, px);
		// ombra del tagliere sul tavolo
		float dbo = sdBox(p - B_C - vec2(10.0, -16.0), B_H, 24.0);
		col *= mix(0.45, 1.0, smoothstep(-12.0, 34.0, dbo));
		// tagliere di faggio
		float db = sdBox(p - B_C, B_H, 24.0);
		float aab = px * 1.2;
		if (db < aab) {
			float g = fbm(vec2(p.x * 0.006 + 4.0, p.y * 0.11), px * 0.11);
			vec3 tg = mix(vec3(0.66, 0.48, 0.30), vec3(0.80, 0.63, 0.43), g);
			tg *= 0.94 + 0.08 * sin(p.y * 0.9 + g * 20.0);
			tg *= 1.0 + 0.14 * smoothstep(-6.0, -1.0, db) * smoothstep(0.0, 1.0, dot(normalize(p - B_C), vec2(-0.3, 0.95)));   // spigolo
			// ombra della fetta sul tagliere
			float dso = fetta(p - vec2(5.0, -7.0));
			tg *= mix(0.55, 1.0, smoothstep(-3.0, 16.0, dso));
			col = mix(tg, col, smoothstep(-aab, aab, db));
		}
		// fetta
		float d = fetta(p);
		float aa = px * 1.2;
		if (d < aa) {
			float t = clamp(-d / 4.6, 0.0, 1.0);     // profondità nella crosta
			float bolle = fbm(p * 1.7, px * 1.7);
			float crepe = 1.0 - abs(2.0 * fbm(p * 0.6 + 9.0, px * 0.6) - 1.0);
			vec3 crosta = mix(vec3(0.22, 0.11, 0.05), vec3(0.50, 0.28, 0.11), smoothstep(0.0, 0.45, t));
			crosta = mix(crosta, vec3(0.80, 0.58, 0.31), smoothstep(0.45, 1.0, t));
			crosta *= 0.82 + 0.36 * bolle;
			crosta *= 1.0 - 0.45 * smoothstep(0.82, 0.97, crepe) * (1.0 - t);
			// mollica
			float g = fbm(p * 3.0 + 2.0, px * 3.0);
			vec3 mol = mix(vec3(0.84, 0.75, 0.58), vec3(0.95, 0.90, 0.78), g);
			mol = mix(vec3(0.83, 0.68, 0.45), mol, smoothstep(4.6, 9.0, -d));   // ingiallisce vicino alla crosta
			float micro = fbm(p * 22.0, px * 22.0);
			mol *= 0.93 + 0.12 * micro;
			// rilievo della parete sotto il millimetro: luce radente sulle micro-pieghe della mollica
			float wRel = scende(0.0012, 0.005, px);
			if (wRel > 0.0) {
				float e = 0.012;
				float h0 = fbm(p * 7.0 + 3.1, px * 7.0);
				float h1 = fbm((p - LUCE * e) * 7.0 + 3.1, px * 7.0);
				float rel = clamp(1.0 + (h0 - h1) / e * 0.035, 0.78, 1.2);
				mol *= mix(1.0, rel * (0.96 + 0.06 * h0), wRel);
			}
			vec2 alv = alveoli(p, px);
			float prof = smoothstep(4.6, 6.5, -d);   // niente alveoli dentro la crosta
			vuoto = alv.x * prof;
			mol = mix(mol, mol * alv.y * vec3(1.0, 0.93, 0.82) + vec3(0.04, 0.025, 0.0) * alv.x, prof);
			vec3 f = mix(crosta, mol, smoothstep(0.92, 1.0, t));
			col = mix(f, col, smoothstep(-aa, aa, d));
		}
		return col;
	}

	// ---------- granuli di amido ----------
	// restituisce: xy = posizione locale normalizzata, z = distanza normalizzata, w = id
	vec4 granulo(vec2 p, float px, out vec2 centro) {
		vec4 best = vec4(0.0, 0.0, 9.0, 0.0);
		centro = vec2(0.0);
		vec2 q = p / CELL_G;
		vec2 i = floor(q);
		for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
			vec2 id = i + vec2(float(x), float(y));
			if (hash12(id + 2.0) < 0.3) continue;
			vec2 c = (id + 0.22 + 0.56 * hash22(id * 1.7 + 4.0)) * CELL_G;
			float hr = hash12(id + 9.0);
			float r = mix(0.0045, 0.0125, hr * hr * (3.0 - 2.0 * hr));
			if (length(c) < r + R0 + 0.003) continue;
			float a = hash12(id + 21.0) * 3.1416;
			float asp = mix(0.78, 1.0, hash12(id + 31.0));
			vec2 l = mat2(cos(a), sin(a), -sin(a), cos(a)) * (p - c);
			l.y /= asp;
			float nd = length(l) / r;
			if (nd < best.z) { best = vec4(l / r, nd, hash12(id + 41.0)); centro = c; }
		}
		// il granulo finale, sempre all'origine
		{
			float a = 0.5;
			vec2 l = mat2(cos(a), sin(a), -sin(a), cos(a)) * p;
			l.y /= 0.88;
			float nd = length(l) / R0;
			if (nd < best.z) { best = vec4(l / R0, nd, 0.37); centro = vec2(0.0); }
		}
		return best;
	}
	// granuli piccoli (tipo B), solo in campo chiaro
	float granuliPiccoli(vec2 p, float px) {
		float cell = 0.0085;
		vec2 i = floor(p / cell);
		float m = 0.0;
		for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
			vec2 id = i + vec2(float(x), float(y)) + 91.0;
			if (hash12(id) < 0.7) continue;
			vec2 c = (i + vec2(float(x), float(y)) + 0.2 + 0.6 * hash22(id)) * cell;
			float r = mix(0.0011, 0.0024, hash12(id + 3.0));
			if (length(c) < R0 + r + 0.002) continue;
			float w = smoothstep(1.5, 4.0, r / px);
			m = max(m, (1.0 - smoothstep(r - px, r + px, length(p - c))) * w);
		}
		return m;
	}

	vec3 campoChiaro(vec2 p, float px, float vuoto, vec4 g) {
		vec2 w = vec2(fbm(p * 28.0, px * 28.0), fbm(p * 28.0 + 5.2, px * 28.0));
		float fib = fbm(vec2(p.x * 90.0, p.y * 26.0) + w * 3.0, px * 90.0);
		vec3 bg = mix(vec3(0.94, 0.91, 0.83), vec3(0.80, 0.71, 0.56), smoothstep(0.3, 0.75, fib));
		bg = mix(bg, vec3(0.985, 0.975, 0.95), vuoto);
		float nd = g.z;
		float aa = px / 0.01 * 1.5;
		// alone chiaro appena fuori dal bordo (rifrazione)
		bg += 0.06 * scende(1.02, 1.25, nd) * step(1.0, nd);
		// alcuni granuli stanno fuori dal piano di fuoco: bordo morbido e colore più slavato
		float fuoco = step(0.72, fract(g.w * 7.31));
		aa = max(aa, fuoco * 0.16);
		vec3 gr = mix(vec3(0.55, 0.49, 0.80), vec3(0.27, 0.2, 0.5), nd * nd);
		gr += 0.2 * scende(0.0, 0.55, length(g.xy - vec2(-0.3, 0.35)));   // riflesso
		gr *= 1.0 - 0.42 * smoothstep(0.82, 1.0, nd) * (1.0 - fuoco);        // bordo scuro
		gr = mix(gr, mix(gr, bg, 0.45), fuoco);
		float m = 1.0 - smoothstep(1.0 - aa, 1.0 + aa, nd);
		vec3 col = mix(bg, gr, m * (1.0 - vuoto));
		float b = granuliPiccoli(p, px) * (1.0 - vuoto);
		col = mix(col, vec3(0.34, 0.28, 0.6), b * 0.85);
		return col;
	}

	vec3 polarizzata(vec2 p, float px, float vuoto, vec4 g, vec2 c) {
		float fib = fbm(p * 40.0, px * 40.0);
		vec3 col = vec3(0.025, 0.024, 0.04) + 0.03 * fib * (1.0 - vuoto);
		float nd = g.z;
		// la croce si allinea ai filtri (assi dello schermo), con centro sull'ilo
		float rg = R0 * mix(0.5, 1.0, step(0.001, length(c)));
		vec2 v = p - c - vec2(0.12, -0.08) * rg;
		float th = atan(v.y, v.x);
		float croce = pow(abs(sin(2.0 * th)), 1.7);
		float anelli = 0.86 + 0.14 * sin(nd * 44.0 + 2.5 * rumore(g.xy * 3.0 + g.w * 9.0));
		float bordo = scende(0.86, 1.02, nd);
		float ilo = smoothstep(0.0, 0.22, nd);
		float I = croce * anelli * bordo * ilo;
		vec3 tinta = mix(vec3(1.0, 0.93, 0.80), vec3(0.78, 0.86, 1.0), 0.5 + 0.5 * sin(nd * 5.0 + g.w * 6.0));
		col += I * tinta * 0.95 * (1.0 - vuoto);
		col += 0.09 * croce * scende(1.0, 1.4, nd) * step(1.0, nd) * vec3(0.9, 0.85, 1.0);   // bagliore
		return col;
	}

	void main() {
		vec2 fc = gl_FragCoord.xy - 0.5 * uRes;
		float mn = min(uRes.x, uRes.y);
		float px = uCampo / mn;
		vec2 p = uCentro + fc / mn * uCampo;

		float wBN = smoothstep(1.55, 1.95, uZ);
		float wC = smoothstep(2.66, 2.95, uZ);
		float wD = smoothstep(3.55, 3.85, uZ);

		vec3 col = vec3(0.0);
		float vuoto = 0.0;
		if (wC < 1.0) {
			vec3 a = pane(p, px, vuoto);
			float l = lum(a);
			l = smoothstep(0.1, 0.9, l);
			l = pow(l, 0.92);
			vec3 bn = mix(vec3(0.07, 0.07, 0.075), vec3(0.96, 0.955, 0.94), l);
			col = mix(a, bn, wBN);
		}
		if (wC > 0.0) {
			if (wC >= 1.0) vuoto = alveoli(p, px).x;
			vec2 c;
			vec4 g = granulo(p, px, c);
			vec3 m = vec3(0.0);
			if (wD < 1.0) m = campoChiaro(p, px, vuoto, g);
			if (wD > 0.0) m = mix(m, polarizzata(p, px, vuoto, g, c), wD);
			// diaframma del microscopio: bordo circolare scuro
			float r = length(fc) / (0.5 * length(uRes));
			m *= 1.0 - 0.75 * smoothstep(0.78, 1.02, r) * (1.0 - wD * 0.6);
			col = mix(col, m, wC);
		}
		// vignettatura morbida comune
		float v = length(fc / uRes);
		col *= 1.0 - 0.28 * smoothstep(0.35, 0.8, v);
		gl_FragColor = vec4(col, 1.0);
	}
`;

// ---------- renderer ----------
let renderer;
try {
	renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
} catch (err) {
	console.info('WebGL non disponibile');
}

const stato = { p: 0 };
let sporco = true;
let uniforms;

if (renderer) {
	renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
	const scene = new THREE.Scene();
	const camera = new THREE.Camera();
	uniforms = {
		uRes: { value: new THREE.Vector2(1, 1) },
		uCentro: { value: new THREE.Vector2() },
		uCampo: { value: CAMPO0 },
		uZ: { value: 0 },
	};
	const quad = new THREE.Mesh(
		new THREE.PlaneGeometry(2, 2),
		new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false })
	);
	scene.add(quad);

	const dimensiona = () => {
		const w = pin.clientWidth, h = pin.clientHeight;
		renderer.setSize(w, h, false);
		renderer.getDrawingBufferSize(uniforms.uRes.value);
		sporco = true;
	};
	window.addEventListener('resize', dimensiona);
	dimensiona();

	gsap.ticker.add(() => {
		if (!sporco) return;
		sporco = false;
		renderer.render(scene, camera);
	});
}

// ---------- aggiornamento allo scroll ----------
function aggiorna() {
	const z = zDaProgress(stato.p);
	const campo = CAMPO0 * Math.pow(10, -z);
	if (uniforms) {
		const [cx, cy] = centro(z, campo);
		uniforms.uZ.value = z;
		uniforms.uCampo.value = campo;
		uniforms.uCentro.value.set(cx, cy);
		sporco = true;
	}
	// testi dei livelli: visibili vicino alla loro sosta
	livelli.forEach((el, i) => {
		const d = z - SOSTE[i][2];
		const o = 1 - smooth(0.22, 0.42, Math.abs(d));
		el.style.opacity = o;
		el.style.transform = `translate3d(0, ${(-d * 46).toFixed(1)}px, 0)`;
		el.style.visibility = o > 0.001 ? 'visible' : 'hidden';
	});
	// scheda tecnica del livello in bianco e nero
	const os = 1 - smooth(0.18, 0.4, Math.abs(z - SOSTE[2][2]));
	scheda.style.opacity = os;
	scheda.style.transform = `translate3d(${((1 - os) * 24).toFixed(1)}px, 0, 0)`;
	scheda.style.visibility = os > 0.001 ? 'visible' : 'hidden';
	schedaCampo.textContent = misura(campo);
	// righello
	const lg = Math.log10(campo);
	cursore.style.top = ((LOG_ALTO - lg) / (LOG_ALTO - LOG_BASSO)) * 100 + '%';
	righelloVal.textContent = misura(campo);
	righello.classList.toggle('righello--notte', z > 3.6);
	righello.classList.toggle('righello--chiaro', z > 0.75 && z <= 3.6);
}

gsap.to(stato, {
	p: 1,
	ease: 'none',
	onUpdate: aggiorna,
	scrollTrigger: {
		trigger: '.zoom',
		pin: pin,
		start: 'top top',
		end: () => '+=' + Math.round(window.innerHeight * 6),
		scrub: 0.9,
		invalidateOnRefresh: true,
	},
});
aggiorna();
