// 160 · Card Rain CTA
// Chiusura: quando la sezione dell'invito entra in vista, decine di carte (una InstancedMesh, un atlas con nove foto)
// piovono dall'alto con rotazioni morbide e si posano sparse intorno al blocco di testo, lasciando libera l'area
// centrale. Ogni carta ha una "casa" in coordinate di schermo; il bersaglio di ogni fotogramma è:
//   casa + spostamento dello scroll × parallasse (le carte vicine corrono più della pagina, le lontane meno)
//        + deriva lenta + spinta del puntatore (raggio morbido) + repulsione dal rettangolo del testo,
// e la carta lo insegue con una molla poco smorzata. Profondità di campo finta: le carte lontane sono più piccole,
// sfocate (mipmap) e velate di carta. Le carte veloci hanno una sottile separazione cromatica nello shader.
import * as THREE from 'three';

gsap.registerPlugin(ScrollTrigger);

const radice = document.documentElement;
const riduci = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Lenis: una sola istanza sincronizzata col ticker GSAP ---------- */
const lenis = new Lenis({ lerp: 0.1 });
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add((t) => lenis.raf(t * 1000));
gsap.ticker.lagSmoothing(0);

const tela = document.querySelector('.pioggia');
const invito = document.querySelector('.invito');
const blocco = document.querySelector('.invito__blocco');

/* ---------- utilità ---------- */
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const liscio = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
let seme = 160;
const caso = () => ((seme = (seme * 16807) % 2147483647) / 2147483647);
const DUE_PI = Math.PI * 2;

// prova a parte: se il contesto non c'è, niente renderer (e niente errori in console)
const conWebgl = (() => {
	try {
		const c = document.createElement('canvas');
		return !!(c.getContext('webgl2') || c.getContext('webgl'));
	} catch (e) {
		return false;
	}
})();
let renderer = null;
if (conWebgl) {
	try {
		renderer = new THREE.WebGLRenderer({ canvas: tela, antialias: false, alpha: false, powerPreference: 'high-performance' });
	} catch (e) {
		renderer = null;
	}
}
if (!renderer) radice.classList.add('senza-webgl');
else avvia(renderer);

function avvia(renderer) {
	const gl = renderer.getContext();
	let software = false;
	try {
		const info = gl.getExtension('WEBGL_debug_renderer_info');
		const nome = info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : '';
		software = /swiftshader|llvmpipe|software|basic render/i.test(nome);
	} catch (e) { /* nome non disponibile */ }
	let dpr = Math.min(devicePixelRatio || 1, software ? 1 : 2);
	renderer.setPixelRatio(dpr);
	renderer.setClearColor(0xf3f1ec, 1);

	const scena = new THREE.Scene();
	const FOV = 30;
	const camera = new THREE.PerspectiveCamera(FOV, 1, 1, 6000);
	let D = 1000; // distanza della camera: 1 unità del piano z = 0 vale 1 pixel

	/* ---------- atlas 3×3 con margini ripetuti (servono alla sfocatura dei mipmap) ---------- */
	const FOTO = ['vaso', 'poster-forma', 'argilla', 'lino', 'espresso', 'poster-luce', 'pane', 'scala', 'poster-terra'];
	const CW = 360, CH = 480, M = 28;
	const AW = 3 * (CW + 2 * M), AH = 3 * (CH + 2 * M);
	const carica = (n) => new Promise((ok, ko) => {
		const im = new Image();
		im.decoding = 'async';
		im.onload = () => ok(im);
		im.onerror = ko;
		im.src = `assets/img/${n}-s.webp`;
	});

	const N_MAX = 80;
	const geo = new THREE.PlaneGeometry(0.75, 1);
	const aCella = new THREE.InstancedBufferAttribute(new Float32Array(N_MAX * 2), 2);
	const aFx = new THREE.InstancedBufferAttribute(new Float32Array(N_MAX * 4), 4);
	aCella.setUsage(THREE.DynamicDrawUsage);
	aFx.setUsage(THREE.DynamicDrawUsage);
	geo.setAttribute('aCella', aCella);
	geo.setAttribute('aFx', aFx);

	const materiale = new THREE.ShaderMaterial({
		uniforms: {
			uAtlas: { value: null },
			uCella: { value: new THREE.Vector2(CW / AW, CH / AH) },
			uCarta: { value: new THREE.Color(0xf3f1ec) },
			uRaggio: { value: 0.035 },
			uNebbia: { value: 0.38 },
			uSfoca: { value: 3.2 },
		},
		vertexShader: /* glsl */ `
			attribute vec2 aCella;
			attribute vec4 aFx;
			varying vec2 vUv;
			varying vec2 vCella;
			varying vec4 vFx;
			void main() {
				vUv = uv;
				vCella = aCella;
				vFx = aFx;
				gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
			}
		`,
		fragmentShader: /* glsl */ `
			uniform sampler2D uAtlas;
			uniform vec2 uCella;
			uniform vec3 uCarta;
			uniform float uRaggio;
			uniform float uNebbia;
			uniform float uSfoca;
			varying vec2 vUv;
			varying vec2 vCella;
			varying vec4 vFx; // xy spostamento cromatico, z opacità, w profondità 0 (vicino) .. 1 (lontano)

			float bordo(vec2 uv) {
				vec2 p = (uv - 0.5) * vec2(0.75, 1.0);
				vec2 b = vec2(0.375, 0.5) - uRaggio;
				vec2 q = abs(p) - b;
				return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - uRaggio;
			}
			float maschera(vec2 uv, float morbido) {
				float d = bordo(uv);
				float aa = fwidth(d) * 0.85 + morbido;
				return 1.0 - smoothstep(-aa, aa, d);
			}
			vec3 foto(vec2 uv, float bias) {
				uv = clamp(uv, 0.004, 0.996);
				return texture2D(uAtlas, vCella + uv * uCella, bias).rgb;
			}
			void main() {
				vec2 uv = vUv;
				if (!gl_FrontFacing) uv.x = 1.0 - uv.x;
				float lontano = vFx.w;
				float sf = lontano * lontano;
				float bias = sf * uSfoca;
				float morbido = sf * 0.022;
				vec2 o = vFx.xy;
				float aR = maschera(uv + o, morbido);
				float aG = maschera(uv, morbido);
				float aB = maschera(uv - o, morbido);
				vec3 c = vec3(foto(uv + o, bias).r, foto(uv, bias).g, foto(uv - o, bias).b);
				float d = bordo(uv);
				c = mix(c, vec3(1.0), (1.0 - smoothstep(0.0, 0.006, -d)) * 0.4 * (1.0 - sf));
				if (!gl_FrontFacing) c = mix(c * 0.7, vec3(0.85, 0.82, 0.76), 0.55);
				c = mix(c, uCarta, lontano * uNebbia);
				vec3 a = vec3(aR, aG, aB);
				float A = max(aG, max(aR, aB));
				vec3 col = c * a + uCarta * (A - a);
				float al = vFx.z;
				gl_FragColor = vec4(col * al, A * al);
				if (gl_FragColor.a < 0.003) discard;
			}
		`,
		transparent: true,
		depthWrite: false,
		depthTest: false,
		side: THREE.DoubleSide,
		blending: THREE.CustomBlending,
		blendSrc: THREE.OneFactor,
		blendDst: THREE.OneMinusSrcAlphaFactor,
	});

	const mesh = new THREE.InstancedMesh(geo, materiale, N_MAX);
	mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
	mesh.frustumCulled = false;
	mesh.count = 0;
	scena.add(mesh);

	/* ---------- carte ---------- */
	const K = 7; // x y z (mondo), rx ry rz, scala
	const stato = new Float32Array(N_MAX * K);
	const vel = new Float32Array(N_MAX * K);
	const meta = new Float32Array(N_MAX * K);
	const carte = [];
	let n = 0;
	const L = { w: 1, h: 1, mobile: false, base: 150 };
	const Z_VICINO = 90, Z_LONTANO = -760;

	function impagina() {
		L.w = innerWidth;
		L.h = innerHeight;
		renderer.setSize(L.w, L.h, false);
		camera.aspect = L.w / L.h;
		D = L.h / 2 / Math.tan(THREE.MathUtils.degToRad(FOV / 2));
		camera.position.set(0, 0, D);
		camera.near = 10;
		camera.far = D + 2000;
		camera.updateProjectionMatrix();
		L.mobile = L.w <= 760;
		L.base = L.mobile ? clamp(L.w * 0.19, 60, 86) : clamp(L.w * 0.088, 96, 150);
		semina();
	}

	// rettangolo del testo come apparirebbe con la sezione centrata nello schermo
	function rettangoloCentrato() {
		const rs = invito.getBoundingClientRect();
		const rb = blocco.getBoundingClientRect();
		const dy = L.h / 2 - (rs.top + rs.height / 2);
		return { x0: rb.left, x1: rb.right, y0: rb.top + dy, y1: rb.bottom + dy };
	}

	// case delle carte: griglia con scarto casuale, solo fuori dal rettangolo del testo
	function semina() {
		seme = 160;
		const r = rettangoloCentrato();
		const cella = L.base * (L.mobile ? 1.12 : 1.08);
		const x0 = -L.w * 0.04, x1 = L.w * 1.04;
		const y0 = -L.h * 0.42, y1 = L.h * 1.42;
		const colonne = Math.max(3, Math.round((x1 - x0) / cella));
		const righe = Math.max(4, Math.round((y1 - y0) / cella));
		const cw = (x1 - x0) / colonne, ch = (y1 - y0) / righe;
		const margine = L.base * 0.12;
		const nuove = [];
		for (let j = 0; j < righe; j++) {
			for (let i = 0; i < colonne; i++) {
				const hx = x0 + (i + 0.5 + (caso() - 0.5) * 0.7) * cw;
				const hy = y0 + (j + 0.5 + (caso() - 0.5) * 0.7) * ch;
				const z = mix(Z_LONTANO, Z_VICINO, Math.pow(caso(), 1.35));
				const pr = D / (D - z);
				const meta = L.base * 0.5 * pr + margine;
				const dentro = hx > r.x0 - meta && hx < r.x1 + meta && hy > r.y0 - meta && hy < r.y1 + meta;
				const rr = [caso(), caso(), caso(), caso(), caso(), caso()];
				if (dentro) continue;
				nuove.push({ hx, hy, z, r: rr });
			}
		}
		// mescola e limita
		for (let i = nuove.length - 1; i > 0; i--) {
			const k = Math.floor(caso() * (i + 1));
			[nuove[i], nuove[k]] = [nuove[k], nuove[i]];
		}
		const limite = Math.min(N_MAX, software && L.mobile ? 44 : N_MAX);
		const scelte = nuove.slice(0, limite);
		// dal fondo verso la camera (le carte hanno bordi trasparenti): ordinate qui sotto
		const vecchie = carte.length;
		carte.length = 0;
		scelte.forEach((s, i) => { s.foto = i % 9; }); // foto distribuite in parti uguali, in ordine sparso
		scelte.sort((a, b) => a.z - b.z);
		scelte.forEach((s) => {
			const pr = D / (D - s.z);
			carte.push({
				...s,
				pr,
				par: 1 + (pr - 1) * 1.8, // parallasse esagerata
				larg: L.base * (0.78 + s.r[1] * 0.42),
				rx: (s.r[2] - 0.5) * 0.5,
				ry: (s.r[3] - 0.5) * 0.6,
				rz: (s.r[4] - 0.5) * 0.7,
				ritardo: s.r[5] * 1.3 + clamp(s.hy / L.h, -0.4, 1.4) * 0.25,
				durata: 1.25 + (1 - pr) * 2.2 + s.r[1] * 0.4,
				fase: s.r[0] * DUE_PI,
			});
		});
		n = carte.length;
		for (let i = 0; i < n; i++) {
			const f = carte[i].foto;
			aCella.array[i * 2] = ((f % 3) * (CW + 2 * M) + M) / AW;
			aCella.array[i * 2 + 1] = 1 - (Math.floor(f / 3) * (CH + 2 * M) + M + CH) / AH;
		}
		aCella.needsUpdate = true;
		if (vecchie && piovuto) inizializzaStato(true);
	}

	/* ---------- molle (ω = 2π/0,6 s, smorzamento 0,42, passo fisso 1/240 s) ---------- */
	const OM = DUE_PI / 0.6, ZETA = 0.42, PASSO = 1 / 240;
	let accumulo = 0;
	function molle(dt) {
		accumulo += Math.min(dt, 1 / 12);
		const kk = OM * OM, cc = 2 * ZETA * OM;
		while (accumulo >= PASSO) {
			accumulo -= PASSO;
			for (let j = 0, m = n * K; j < m; j++) {
				const a = kk * (meta[j] - stato[j]) - cc * vel[j];
				vel[j] += a * PASSO;
				stato[j] += vel[j] * PASSO;
			}
		}
	}

	/* ---------- puntatore: mouse e dito allo stesso modo ---------- */
	const punt = { x: -9999, y: -9999, forza: 0, bersaglio: 0, ultimo: 0 };
	const segna = (x, y) => { punt.x = x; punt.y = y; punt.bersaglio = 1; punt.ultimo = performance.now(); };
	addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') segna(e.clientX, e.clientY); }, { passive: true });
	document.addEventListener('pointerleave', () => { punt.bersaglio = 0; });
	addEventListener('touchstart', (e) => { const t = e.touches[0]; if (t) segna(t.clientX, t.clientY); }, { passive: true });
	addEventListener('touchmove', (e) => { const t = e.touches[0]; if (t) segna(t.clientX, t.clientY); }, { passive: true });
	addEventListener('touchend', () => { punt.ultimo = performance.now() - 400; }, { passive: true });

	/* ---------- pioggia: parte quando l'invito entra in vista ---------- */
	let piovuto = false;
	let tPioggia = 0;
	function inizializzaStato(gia) {
		// prima posa: tutte le carte sopra lo schermo (oppure già a casa se la pioggia è finita)
		for (let i = 0; i < n; i++) {
			const ca = carte[i];
			const o = i * K;
			const sx = gia ? ca.hx : ca.hx + (ca.r[2] - 0.5) * 160;
			const sy = gia ? ca.hy : -L.h * (0.25 + ca.r[3] * 0.55);
			const k = (D - ca.z) / D;
			stato[o] = (sx - L.w / 2) * k;
			stato[o + 1] = -(sy - L.h / 2) * k;
			stato[o + 2] = ca.z;
			stato[o + 3] = ca.rx + (gia ? 0 : (ca.r[4] - 0.5) * 2);
			stato[o + 4] = ca.ry + (gia ? 0 : (ca.r[5] - 0.5) * 2);
			stato[o + 5] = ca.rz + (gia ? 0 : (ca.r[0] - 0.5) * 3);
			stato[o + 6] = ca.larg / 0.75;
			for (let q = 0; q < K; q++) vel[o + q] = 0;
		}
	}
	ScrollTrigger.create({
		trigger: invito,
		start: 'top 68%',
		once: true,
		onEnter: () => {
			if (piovuto) return;
			piovuto = true;
			tPioggia = 0;
			inizializzaStato(riduci);
		},
	});

	let visibile = false;
	new IntersectionObserver(([v]) => {
		visibile = v.isIntersecting;
		tela.classList.toggle('attiva', visibile);
	}, { rootMargin: '10% 0px' }).observe(invito);

	/* ---------- qualità adattiva: risoluzione, poi meno carte ---------- */
	let campioni = 0, somma = 0, livello = 0;
	function qualita(dt) {
		if (livello >= 2 || tPioggia < 1) return;
		somma += dt;
		if (++campioni < 40) return;
		const medio = somma / campioni;
		campioni = 0; somma = 0;
		if (medio > 0.055) {
			livello++;
			if (dpr > 1) { dpr = 1; renderer.setPixelRatio(1); }
			else { livello = 2; carte.forEach((c, i) => { if (i % 3 === 1) c.spenta = true; }); }
		}
	}

	/* ---------- ciclo ---------- */
	let tempo = 0;
	const mat = new THREE.Matrix4();
	const pos = new THREE.Vector3();
	const quat = new THREE.Quaternion();
	const scala = new THREE.Vector3();
	const eul = new THREE.Euler();

	function fotogramma(_t, deltaMs) {
		if (!visibile || !pronto) return;
		const dt = Math.min(deltaMs / 1000, 0.1);
		tempo += dt;
		if (!piovuto) { renderer.render(scena, camera); return; }
		tPioggia += dt;
		qualita(dt);

		// spostamento della sezione rispetto al centro dello schermo (0 = centrata)
		const rs = invito.getBoundingClientRect();
		const c = rs.top + rs.height / 2 - L.h / 2;
		const rb = blocco.getBoundingClientRect();

		// forza del puntatore: si spegne piano dopo l'ultimo movimento del dito
		if (performance.now() - punt.ultimo > 1400 && punt.bersaglio && matchMedia('(pointer: coarse)').matches) punt.bersaglio = 0;
		punt.forza += (punt.bersaglio - punt.forza) * Math.min(1, dt * 6);
		const raggio = L.mobile ? 140 : 230;
		const spinta = L.mobile ? 100 : 190;

		for (let i = 0; i < n; i++) {
			const ca = carte[i];
			const o = i * K;
			// pioggia: discesa con leggero rallentamento all'arrivo, rotazioni che si sciolgono
			const tl = riduci ? 1 : clamp((tPioggia - ca.ritardo) / ca.durata);
			const f = 1 - Math.pow(1 - tl, 2.4);
			const deriva = riduci ? 0 : 1;
			let sx = ca.hx + Math.sin(tempo * 0.37 + ca.fase) * 12 * ca.pr * deriva;
			let sy = ca.hy + c * ca.par + Math.cos(tempo * 0.29 + ca.fase * 1.3) * 10 * ca.pr * deriva;
			let rx = ca.rx + Math.sin(tempo * 0.5 + ca.fase) * 0.05 * deriva;
			let ry = ca.ry + Math.cos(tempo * 0.43 + ca.fase) * 0.06 * deriva;
			let rz = ca.rz + Math.sin(tempo * 0.31 + ca.fase * 0.7) * 0.03 * deriva;
			if (f < 1) {
				const sy0 = -L.h * (0.25 + ca.r[3] * 0.55) - ca.larg;
				sx = mix(ca.hx + (ca.r[2] - 0.5) * 160, sx, f);
				sy = mix(sy0, sy, f);
				const e = 1 - f;
				rx += e * (ca.r[4] - 0.5) * 2;
				ry += e * (ca.r[5] - 0.5) * 2;
				rz += e * (ca.r[0] - 0.5) * 3 + Math.sin(tl * 7 + ca.fase) * 0.25 * e;
			}

			// spinta del puntatore con raggio morbido; la carta si inclina allontanandosi
			if (punt.forza > 0.001) {
				const dx = sx - punt.x, dy = sy - punt.y;
				const dist = Math.hypot(dx, dy) || 1;
				const r2 = raggio * (0.7 + ca.pr * 0.3);
				if (dist < r2) {
					const k = Math.pow(1 - dist / r2, 2) * spinta * punt.forza * ca.pr;
					sx += (dx / dist) * k;
					sy += (dy / dist) * k;
					ry += (dx / dist) * k * 0.004;
					rx += (dy / dist) * k * 0.004;
				}
			}

			// repulsione dal testo, per ultima (nemmeno il puntatore spinge una carta sopra le parole):
			// distanza con segno dal rettangolo allargato, poi una soft-plus che spinge fuori
			const marg = ca.larg * 0.5 * ca.pr + (L.mobile ? 14 : 30);
			const cx = (rb.left + rb.right) / 2, cy = (rb.top + rb.bottom) / 2;
			const bx = (rb.right - rb.left) / 2 + marg, by = (rb.bottom - rb.top) / 2 + marg;
			const qx = Math.abs(sx - cx) - bx, qy = Math.abs(sy - cy) - by;
			const fuori = Math.hypot(Math.max(qx, 0), Math.max(qy, 0));
			const sd = fuori + Math.min(Math.max(qx, qy), 0);
			const morbido = L.mobile ? 26 : 44;
			const sd2 = morbido * Math.log1p(Math.exp(sd / morbido));
			if (sd2 - sd > 0.01) {
				let nx, ny;
				if (fuori > 0) { nx = Math.max(qx, 0) / fuori; ny = Math.max(qy, 0) / fuori; }
				else if (qx > qy) { nx = 1; ny = 0; } else { nx = 0; ny = 1; }
				const spost = sd2 - sd;
				sx += nx * Math.sign(sx - cx || 1) * spost;
				sy += ny * Math.sign(sy - cy || 1) * spost;
			}

			const kz = (D - ca.z) / D;
			meta[o] = (sx - L.w / 2) * kz;
			meta[o + 1] = -(sy - L.h / 2) * kz;
			meta[o + 2] = ca.z;
			const R = [rx, ry, rz];
			for (let q = 0; q < 3; q++) {
				const giro = Math.round((stato[o + 3 + q] - R[q]) / DUE_PI);
				if (giro) stato[o + 3 + q] -= giro * DUE_PI;
				meta[o + 3 + q] = R[q];
			}
			meta[o + 6] = ca.larg / 0.75;
			ca.alfa = mix(ca.alfa ?? 0, ca.spenta ? 0 : liscio(0, 0.12, tl), Math.min(1, dt * 8));
		}
		molle(dt);

		let s = 0;
		for (let i = 0; i < n; i++) {
			const ca = carte[i];
			if (ca.alfa < 0.003) continue;
			const o = i * K;
			pos.set(stato[o], stato[o + 1], stato[o + 2]);
			eul.set(stato[o + 3], stato[o + 4], stato[o + 5], 'XYZ');
			quat.setFromEuler(eul);
			scala.setScalar(stato[o + 6]);
			mat.compose(pos, quat, scala);
			mat.toArray(mesh.instanceMatrix.array, s * 16);
			// separazione cromatica dalla velocità sullo schermo
			const larg = ca.larg * ca.pr;
			let ox = ((vel[o] * ca.pr) / 60) * 0.3 / larg;
			let oy = ((vel[o + 1] * ca.pr) / 60) * 0.3 / larg;
			const lun = Math.hypot(ox, oy), max = 0.024;
			if (lun > max) { ox *= max / lun; oy *= max / lun; }
			const cr = Math.cos(-stato[o + 5]), sr = Math.sin(-stato[o + 5]);
			aFx.array[s * 4] = ox * cr - oy * sr;
			aFx.array[s * 4 + 1] = ox * sr + oy * cr;
			aFx.array[s * 4 + 2] = ca.alfa;
			aFx.array[s * 4 + 3] = clamp((Z_VICINO - 40 - ca.z) / (Z_VICINO - 40 - Z_LONTANO));
			aCella.array[s * 2] = celle[i * 2];
			aCella.array[s * 2 + 1] = celle[i * 2 + 1];
			s++;
		}
		mesh.count = s;
		mesh.instanceMatrix.needsUpdate = true;
		aFx.needsUpdate = true;
		aCella.needsUpdate = true;
		renderer.render(scena, camera);
	}

	// copia delle celle per carta (gli slot delle istanze cambiano quando una carta è spenta)
	let celle = new Float32Array(N_MAX * 2);
	let pronto = false;
	function aggiornaCelle() { celle = Float32Array.from(aCella.array); }

	impagina();
	aggiornaCelle();
	let attesa;
	addEventListener('resize', () => {
		clearTimeout(attesa);
		attesa = setTimeout(() => { impagina(); aggiornaCelle(); }, 120);
	});
	gsap.ticker.add(fotogramma);

	Promise.all(FOTO.map(carica)).then((imgs) => {
		const cv = document.createElement('canvas');
		cv.width = AW;
		cv.height = AH;
		const g = cv.getContext('2d');
		g.fillStyle = '#ede6d8';
		g.fillRect(0, 0, AW, AH);
		imgs.forEach((im, i) => {
			const x = (i % 3) * (CW + 2 * M), y = Math.floor(i / 3) * (CH + 2 * M);
			g.drawImage(im, x, y, CW + 2 * M, CH + 2 * M);
			g.drawImage(im, x + M, y + M, CW, CH);
		});
		const tex = new THREE.CanvasTexture(cv);
		tex.colorSpace = THREE.NoColorSpace;
		tex.generateMipmaps = true;
		tex.minFilter = THREE.LinearMipmapLinearFilter;
		tex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
		materiale.uniforms.uAtlas.value = tex;
		renderer.compile(scena, camera);
		pronto = true;
	}).catch(() => radice.classList.add('senza-webgl'));
}
