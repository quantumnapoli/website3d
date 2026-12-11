// 151 · Card Vortex To Wall
// Una sola scena three.js con decine di carte istanziate (una geometria, un atlas con le nove foto).
// Ogni carta ha una "posa" (posizione, rotazione, scala) calcolata per fase e inseguita da molle poco smorzate:
//  0. apertura (tempo): le carte arrivano sparse in un vortice e si ordinano in un cilindro verticale che ruota piano;
//  1. scroll (pin): il cilindro si srotola (la curvatura scende a zero conservando la lunghezza dell'arco);
//  2. la striscia si ridispone in una parete inclinata che scorre senza fine nella metà sinistra;
//  3. la parete si sgretola: le carte si staccano a gruppi, girano di taglio e volano via verso l'alto.
// La separazione cromatica è nello shader della carta: i tre canali (e la maschera) si spostano in base alla velocità.
import * as THREE from 'three';

gsap.registerPlugin(ScrollTrigger);

const radice = document.documentElement;
const riduci = matchMedia('(prefers-reduced-motion: reduce)').matches;
const conMouse = matchMedia('(hover: hover) and (pointer: fine)').matches;

/* ---------- Lenis: una sola istanza sincronizzata col ticker GSAP ---------- */
const lenis = new Lenis({ lerp: 0.1 });
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add((t) => lenis.raf(t * 1000));
gsap.ticker.lagSmoothing(0);

/* ---------- elementi ---------- */
const hero = document.querySelector('.hero');
const tela = document.querySelector('.hero__tela');
const titoli = [...document.querySelectorAll('.titolo')];
const scorri = document.querySelector('.hero__scorri');
const parte = document.querySelector('.parte');

const pin = ScrollTrigger.create({
	trigger: hero,
	start: 'top top',
	end: () => '+=' + Math.round(innerHeight * 3.4),
	pin: true,
	anticipatePin: 1,
	invalidateOnRefresh: true,
});

/* ---------- utilità ---------- */
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const liscio = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
const esceCubica = (t) => 1 - Math.pow(1 - t, 3);
let seme = 151;
const caso = () => ((seme = (seme * 16807) % 2147483647) / 2147483647);
const DUE_PI = Math.PI * 2;

/* ---------- testi DOM guidati dal progresso del pin ---------- */
let ultimoDom = -1;
function aggiornaDom(p) {
	if (Math.abs(p - ultimoDom) < 0.0005) return;
	ultimoDom = p;
	const via = liscio(0.015, 0.13, p);
	titoli.forEach((el, i) => {
		el.style.opacity = (1 - via).toFixed(3);
		el.style.translate = `0 ${(-via * (i ? 46 : 30)).toFixed(1)}px`;
	});
	scorri.style.opacity = (1 - liscio(0, 0.05, p)).toFixed(3);
	const dentro = liscio(0.3, 0.42, p);
	parte.style.opacity = dentro.toFixed(3);
	parte.style.visibility = dentro > 0.001 ? 'visible' : 'hidden';
	parte.style.translate = `0 ${((1 - dentro) * 34).toFixed(1)}px`;
}

/* ---------- WebGL (senza rifiutare il software: niente failIfMajorPerformanceCaveat) ---------- */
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

if (!renderer) {
	radice.classList.add('senza-webgl');
	gsap.ticker.add(() => aggiornaDom(pin.progress));
} else {
	avvia(renderer);
}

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
	const FOV = 32;
	const DIST = 10;
	const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 60);
	camera.position.set(0, 0, DIST);

	/* ---------- atlas 3×3 delle nove foto, con margine ripetuto per la sfocatura dei mipmap ---------- */
	const FOTO = ['vaso', 'poster-forma', 'argilla', 'lino', 'espresso', 'poster-luce', 'pane', 'scala', 'poster-terra'];
	const CW = 360, CH = 480, M = 20;
	const AW = 3 * (CW + 2 * M), AH = 3 * (CH + 2 * M);
	const carica = (n) => new Promise((ok, ko) => {
		const im = new Image();
		im.decoding = 'async';
		im.onload = () => ok(im);
		im.onerror = ko;
		im.src = `assets/img/${n}-s.webp`;
	});

	/* ---------- carte ---------- */
	const N_MAX = 80;
	let n = N_MAX;
	const COLONNE_CIL = 16;
	const LARG = 0.6, ALT = 0.8; // misura della carta in unità locali
	const R_CIL = (COLONNE_CIL * (LARG + 0.05)) / DUE_PI;
	const PASSO_Y = ALT + 0.07;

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
			uRetro: { value: new THREE.Color(0xd9d1c2) },
			uRaggio: { value: 0.035 },
			uNebbia: { value: 0.42 },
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
			uniform vec3 uRetro;
			uniform float uRaggio;
			uniform float uNebbia;
			varying vec2 vUv;
			varying vec2 vCella;
			varying vec4 vFx; // xy spostamento cromatico (in uv della carta), z opacità, w profondità 0..1

			// distanza con segno dal bordo arrotondato della carta (3:4)
			float bordo(vec2 uv) {
				vec2 p = (uv - 0.5) * vec2(0.75, 1.0);
				vec2 b = vec2(0.375, 0.5) - uRaggio;
				vec2 q = abs(p) - b;
				return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - uRaggio;
			}
			float maschera(vec2 uv) {
				float d = bordo(uv);
				float aa = fwidth(d) * 0.85;
				return 1.0 - smoothstep(-aa, aa, d);
			}
			vec3 foto(vec2 uv) {
				uv = clamp(uv, 0.004, 0.996);
				return texture2D(uAtlas, vCella + uv * uCella).rgb;
			}
			void main() {
				vec2 uv = vUv;
				if (!gl_FrontFacing) uv.x = 1.0 - uv.x;
				vec2 o = vFx.xy;
				float aR = maschera(uv + o);
				float aG = maschera(uv);
				float aB = maschera(uv - o);
				vec3 c = vec3(foto(uv + o).r, foto(uv).g, foto(uv - o).b);
				// filo chiaro sottile lungo il bordo
				float d = bordo(uv);
				c = mix(c, vec3(1.0), (1.0 - smoothstep(0.0, 0.006, -d)) * 0.4);
				// il retro è la stessa foto, spenta e velata di crema
				if (!gl_FrontFacing) c = mix(c * 0.7, uRetro, 0.55);
				// profondità: le carte lontane sfumano nel colore della carta
				c = mix(c, uCarta, vFx.w * uNebbia);
				vec3 a = vec3(aR, aG, aB);
				float A = max(aG, max(aR, aB));
				// dove un canale manca resta il fondo: frange cromatiche sottili, come in una foto mossa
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
	const gruppo = new THREE.Group();
	gruppo.add(mesh);
	scena.add(gruppo);

	/* ---------- dati per carta ---------- */
	const K = 7; // x y z, rx ry rz, scala
	const stato = new Float32Array(N_MAX * K);
	const vel = new Float32Array(N_MAX * K);
	const meta = new Float32Array(N_MAX * K);
	const alfa = new Float32Array(N_MAX);
	const carte = [];
	for (let i = 0; i < N_MAX; i++) {
		carte.push({
			foto: (i * 4 + Math.floor(i / 9)) % 9, // mescola le foto tra righe vicine
			r: [caso(), caso(), caso(), caso(), caso(), caso()],
			ritardo: 0,
			colP: 0, rigaP: 0, // posto nella parete
			giri: 0, // quante volte la carta ha fatto il giro della colonna (parete infinita)
			stagger: 0,
		});
	}
	// cella dell'atlas (coordinate texture con flipY: v cresce verso l'alto)
	for (let i = 0; i < N_MAX; i++) {
		const f = carte[i].foto;
		const cx = f % 3, cy = Math.floor(f / 3);
		aCella.array[i * 2] = (cx * (CW + 2 * M) + M) / AW;
		aCella.array[i * 2 + 1] = 1 - (cy * (CH + 2 * M) + M + CH) / AH;
	}

	/* ---------- impaginazione per formato ---------- */
	const L = { hh: 1, hw: 1, mobile: false, s: 1, cil: [0, 0, 0], parete: null };
	function impagina() {
		const w = hero.clientWidth, h = hero.clientHeight;
		renderer.setSize(w, h, false);
		camera.aspect = w / h;
		camera.updateProjectionMatrix();
		L.hh = DIST * Math.tan(THREE.MathUtils.degToRad(FOV / 2));
		L.hw = L.hh * camera.aspect;
		L.mobile = w <= 760 || camera.aspect < 0.8;
		const righe = Math.ceil(n / COLONNE_CIL);
		const altCil = righe * PASSO_Y;
		const largCil = 2 * R_CIL + LARG * 0.4;
		if (!L.mobile) {
			L.s = Math.min((2 * L.hh * 0.6) / altCil, (2 * L.hw * 0.3) / largCil);
			L.cil = [0, 0.03 * L.hh, 0];
			L.parete = { c: [-0.52 * L.hw, -0.06 * L.hh, -0.4], rot: [-0.86, 0.34, 0.58], scala: L.s * 1.02, colonne: 6 };
		} else {
			L.s = Math.min((2 * L.hh * 0.4) / altCil, (2 * L.hw * 0.84) / largCil);
			L.cil = [0, 0.02 * L.hh, 0];
			L.parete = { c: [0.0, 0.44 * L.hh, -0.4], rot: [-0.82, 0.12, 0.44], scala: L.s * 1.22, colonne: 5 };
		}
		const e = new THREE.Euler(...L.parete.rot, 'XYZ');
		L.parete.m = new THREE.Matrix4().makeRotationFromEuler(e);
		L.nebbiaVicino = DIST - R_CIL * L.s;
		L.nebbiaLontano = DIST + R_CIL * L.s * 2.6;
	}

	/* ---------- assegnazione dei posti nella parete (da sinistra a destra come nella striscia srotolata) ---------- */
	let fasePhi = 0; // rotazione del cilindro, ferma durante lo srotolamento
	const righeColonna = [];
	function assegnaParete() {
		const ordine = [];
		for (let i = 0; i < n; i++) {
			const p = posaCilindro(i, 1, 1, 0);
			ordine.push({ i, x: p.arco, y: p.yl });
		}
		ordine.sort((a, b) => a.x - b.x);
		const C = L.parete.colonne;
		righeColonna.length = 0;
		for (let c = 0; c < C; c++) {
			const da = Math.round((c * n) / C), a = Math.round(((c + 1) * n) / C);
			const gruppoC = ordine.slice(da, a).sort((p, q) => q.y - p.y);
			righeColonna.push(gruppoC.length);
			gruppoC.forEach((o, j) => {
				const ca = carte[o.i];
				ca.colP = c;
				ca.rigaP = j;
				ca.giri = null; // allineato al primo fotogramma
				ca.stagger = (c / (C - 1)) * 0.75 + ca.r[4] * 0.25;
			});
		}
	}

	/* ---------- pose ---------- */
	const tmp = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, sc: 1, arco: 0, yl: 0 };
	const vTmp = new THREE.Vector3();
	// cilindro (k = avanzamento del vortice d'ingresso, u = srotolamento 0..1)
	function posaCilindro(i, k, _u, u) {
		const ca = carte[i];
		const col = i % COLONNE_CIL;
		const riga = Math.floor(i / COLONNE_CIL);
		const righe = Math.ceil(n / COLONNE_CIL);
		let theta = (col / COLONNE_CIL) * DUE_PI + fasePhi + (riga % 2) * (Math.PI / COLONNE_CIL) * 0.5;
		theta = Math.atan2(Math.sin(theta), Math.cos(theta)); // relativo al fronte, in -π..π
		let yl = (riga - (righe - 1) / 2) * -PASSO_Y;
		const arco = theta * R_CIL;
		const e = 1 - k;
		// vortice: angolo extra, raggio più largo, quote sparse
		const swirl = e * e * (3.4 + ca.r[0] * 1.6);
		const raggio = R_CIL * (1 + e * 2.8);
		yl = yl * (1 + e * 0.5) + e * (ca.r[1] - 0.5) * 5.5;
		// srotolamento: curvatura che scende a zero (la lunghezza dell'arco resta la stessa)
		const kappa = ((1 - u) * (1 - u * 0.15)) / raggio;
		const a = arco * (raggio / R_CIL);
		const ang = Math.abs(kappa) > 1e-5 ? a * kappa : 0;
		let x, z;
		if (Math.abs(kappa) > 1e-5) {
			x = Math.sin(ang) / kappa;
			z = Math.cos(ang) / kappa - 1 / kappa + raggio;
		} else {
			x = a;
			z = raggio;
		}
		// rotazione del vortice intorno all'asse
		const cs = Math.cos(swirl), sn = Math.sin(swirl);
		const xr = x * cs + z * sn, zr = -x * sn + z * cs;
		// inclinazione leggera del cilindro verso la camera (si vede il bordo alto)
		const incl = 0.2 * (1 - u * 0.6);
		vTmp.set(xr, yl, zr).applyAxisAngle(ASSE_X, incl).multiplyScalar(L.s);
		tmp.x = vTmp.x + L.cil[0];
		tmp.y = vTmp.y + L.cil[1];
		tmp.z = vTmp.z + L.cil[2];
		tmp.rx = incl + e * (ca.r[2] - 0.5) * 1.6;
		tmp.ry = ang + swirl;
		tmp.rz = e * (ca.r[3] - 0.5) * 2.4;
		tmp.sc = L.s * (LARG / 0.75) * (1 - e * 0.25);
		tmp.arco = arco;
		tmp.yl = yl;
		return tmp;
	}
	const ASSE_X = new THREE.Vector3(1, 0, 0);

	// parete infinita inclinata: colonne sfalsate che scorrono e si richiudono su se stesse
	const PASSO_PX = LARG + 0.09, PASSO_PY = ALT + 0.09;
	const parete = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, sc: 1, giri: 0, dx: 0, dy: 0, dz: 0, bordo: 1, gruppo: 0 };
	function posaParete(i, scorrimento) {
		const ca = carte[i];
		const P = L.parete;
		const C = P.colonne;
		const righe = righeColonna[ca.colP] || 1;
		const lung = righe * PASSO_PY;
		const lx = (ca.colP - (C - 1) / 2) * PASSO_PX;
		let ly = ((righe - 1) / 2 - ca.rigaP) * PASSO_PY + (ca.colP % 2) * PASSO_PY * 0.5 - scorrimento;
		// finestra della colonna spostata verso l'alto: la parte lontana è più compressa e ne serve di più
		const giri = Math.floor((ly + lung * 0.4) / lung);
		ly -= giri * lung;
		// le carte vicine alla cucitura sfumano, così il giro non si vede mai
		parete.bordo = liscio(0, PASSO_PY * 1.2, Math.min(ly + lung * 0.4, lung * 0.6 - ly));
		// ritardo di distacco per posizione: prima l'alto e le colonne verso il testo, a gruppi
		const g = (1 - (ly + lung * 0.4) / lung) * 0.62 + (1 - ca.colP / (C - 1)) * 0.38;
		parete.gruppo = Math.floor(g * 7) / 7 + ca.r[5] * 0.04;
		vTmp.set(lx, ly, 0).applyMatrix4(P.m).multiplyScalar(P.scala);
		parete.x = vTmp.x + P.c[0];
		parete.y = vTmp.y + P.c[1];
		parete.z = vTmp.z + P.c[2];
		parete.rx = P.rot[0];
		parete.ry = P.rot[1];
		parete.rz = P.rot[2];
		parete.sc = P.scala * (LARG / 0.75);
		parete.giri = giri;
		// spostamento mondo di un giro intero (serve a teletrasportare la molla insieme al bersaglio)
		vTmp.set(0, lung, 0).applyMatrix4(P.m).multiplyScalar(P.scala);
		parete.dx = vTmp.x;
		parete.dy = vTmp.y;
		parete.dz = vTmp.z;
		return parete;
	}

	/* ---------- molle (ω = 2π/0,6 s, smorzamento 0,38, passo fisso 1/240 s) ---------- */
	const OM = DUE_PI / 0.6, ZETA = 0.38, PASSO = 1 / 240;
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

	/* ---------- inclinazione verso il puntatore (molla a parte) ---------- */
	const punt = { x: 0, y: 0, attivo: false };
	const incl = { x: 0, y: 0, vx: 0, vy: 0 };
	if (conMouse) {
		addEventListener('pointermove', (e) => {
			if (e.pointerType !== 'mouse') return;
			punt.x = (e.clientX / innerWidth) * 2 - 1;
			punt.y = (e.clientY / innerHeight) * 2 - 1;
			punt.attivo = true;
		}, { passive: true });
		document.addEventListener('pointerleave', () => { punt.attivo = false; });
	}

	/* ---------- ciclo ---------- */
	let inizio = -1;
	let tempo = 0;
	let scorrimentoTempo = 0;
	let srotolaPrima = 0;
	let visibile = true;
	new IntersectionObserver(([v]) => { visibile = v.isIntersecting; }).observe(hero);

	const ordine = new Uint16Array(N_MAX);
	const profondita = new Float32Array(N_MAX);
	const mat = new THREE.Matrix4();
	const pos = new THREE.Vector3();
	const quat = new THREE.Quaternion();
	const scala = new THREE.Vector3();
	const eul = new THREE.Euler();
	const mondo = new THREE.Vector3();

	// misura dei fotogrammi: se sono lenti scende la risoluzione, poi il numero di carte
	let campioni = 0, somma = 0, livello = 0;
	function qualita(dt) {
		if (livello >= 2 || tempo < 1.2) return;
		somma += dt;
		if (++campioni < 40) return;
		const medio = somma / campioni;
		campioni = 0; somma = 0;
		if (medio > 0.055) {
			livello++;
			if (livello === 1 && dpr > 1) { dpr = 1; renderer.setPixelRatio(1); impagina(); }
			else { n = Math.max(48, n - 16); impagina(); assegnaParete(); livello = 2; }
		}
	}

	function fotogramma(_t, deltaMs) {
		const p = pin.progress;
		aggiornaDom(p);
		if (!visibile || inizio < 0) return;
		const dt = Math.min(deltaMs / 1000, 0.1);
		tempo += dt;
		qualita(dt);
		const tIntro = riduci ? 99 : tempo;

		// fasi globali
		const u = liscio(0.02, 0.2, p);
		if (u <= 0) {
			if (srotolaPrima > 0) fasePhi = fasePhi % DUE_PI;
			fasePhi += dt * (riduci ? 0.03 : 0.13);
		}
		if (u > 0 && srotolaPrima <= 0) assegnaParete();
		srotolaPrima = u;
		// la parete scorre col tempo e con lo scroll; durante lo sgretolamento resta ferma
		if (p < 0.55) scorrimentoTempo += dt * 0.2;
		const scorrimento = scorrimentoTempo + Math.min(p, 0.55) * 2.2;

		// inclinazione: puntatore con mouse, oscillazione lenta su touch o a riposo
		const ox = Math.sin(tempo * 0.31) * 0.035, oy = Math.sin(tempo * 0.43) * 0.07;
		const tx = punt.attivo ? punt.y * 0.1 : ox;
		const ty = punt.attivo ? punt.x * 0.16 : oy;
		incl.vx += ((tx - incl.x) * 40 - incl.vx * 9) * dt;
		incl.vy += ((ty - incl.y) * 40 - incl.vy * 9) * dt;
		incl.x += incl.vx * dt;
		incl.y += incl.vy * dt;
		gruppo.rotation.set(incl.x, incl.y, 0);

		// bersagli
		for (let i = 0; i < n; i++) {
			const ca = carte[i];
			const o = i * K;
			const rit = (ca.r[0] * 0.7 + (Math.floor(i / COLONNE_CIL) / 5) * 0.35);
			const k = esceCubica(clamp((tIntro - rit) / 1.9));
			const A = posaCilindro(i, k, 0, u);
			let x = A.x, y = A.y, z = A.z, rx = A.rx, ry = A.ry, rz = A.rz, sc = A.sc;
			let al = liscio(0, 0.3, k);

			const v = u > 0 ? liscio(0.15 + ca.stagger * 0.12, 0.29 + ca.stagger * 0.12, p) : 0;
			if (v > 0) {
				const B = posaParete(i, scorrimento);
				// distacco: per gruppi, poi la carta gira di taglio e vola in alto
				const c = clamp((p - 0.56 - B.gruppo * 0.26) / 0.13);
				if (ca.giri === null) ca.giri = B.giri;
				if (c <= 0 && B.giri !== ca.giri) {
					const d = (B.giri - ca.giri) * v;
					stato[o] -= B.dx * d;
					stato[o + 1] -= B.dy * d;
					stato[o + 2] -= B.dz * d;
					ca.giri = B.giri;
				}
				x = mix(x, B.x, v); y = mix(y, B.y, v); z = mix(z, B.z, v);
				rx = mix(rx, B.rx, v); ry = mix(ry, B.ry, v); rz = mix(rz, B.rz, v);
				sc = mix(sc, B.sc, v);
				al *= mix(1, B.bordo, v);
				if (c > 0) {
					const cc = c * c;
					x += (ca.r[1] - 0.35) * 3.2 * L.s * cc;
					y += (7 + ca.r[2] * 3) * L.s * cc;
					z += (1.5 + ca.r[3] * 2.5) * L.s * cc;
					rx += (0.5 + ca.r[4]) * 1.3 * c;
					ry += (ca.r[5] > 0.5 ? 1 : -1) * 1.57 * c;
					rz += (ca.r[0] - 0.5) * 1.2 * c;
					sc *= 1 - 0.2 * c;
					al *= 1 - liscio(0.55, 1, c);
				}
			}
			meta[o] = x; meta[o + 1] = y; meta[o + 2] = z;
			// rotazioni: la molla prende sempre la strada più corta
			for (let q = 3; q < 6; q++) {
				const T = q === 3 ? rx : q === 4 ? ry : rz;
				const giro = Math.round((stato[o + q] - T) / DUE_PI);
				if (giro) stato[o + q] -= giro * DUE_PI;
				meta[o + q] = T;
			}
			meta[o + 6] = sc;
			alfa[i] = al;
		}

		if (!inizio0) {
			// prima posa: le carte partono già sparse nel vortice
			stato.set(meta);
			inizio0 = true;
		}
		molle(dt);

		// matrici, ordinate dal fondo verso la camera (le carte sono trasparenti sui bordi)
		gruppo.updateMatrixWorld();
		for (let i = 0; i < n; i++) {
			const o = i * K;
			mondo.set(stato[o], stato[o + 1], stato[o + 2]).applyMatrix4(gruppo.matrixWorld);
			profondita[i] = DIST - mondo.z;
			ordine[i] = i;
		}
		const ord = Array.from(ordine.subarray(0, n)).sort((a, b) => profondita[b] - profondita[a]);
		const pxUnita = tela.clientHeight / (2 * L.hh);
		for (let s = 0; s < n; s++) {
			const i = ord[s];
			const o = i * K;
			pos.set(stato[o], stato[o + 1], stato[o + 2]);
			eul.set(stato[o + 3], stato[o + 4], stato[o + 5], 'XYZ');
			quat.setFromEuler(eul);
			const sc = Math.max(stato[o + 6], 0.001);
			scala.set(sc, sc, sc);
			mat.compose(pos, quat, scala);
			mat.toArray(mesh.instanceMatrix.array, s * 16);
			// separazione cromatica dalla velocità sullo schermo, ruotata nel riferimento della carta
			const largPx = 0.75 * sc * pxUnita;
			let vx = vel[o] * pxUnita, vy = vel[o + 1] * pxUnita;
			const vr = (Math.abs(vel[o + 4]) + Math.abs(vel[o + 3]) * 0.5) * largPx * 0.3;
			vx += Math.sign(vx || 1) * vr;
			let ox = (vx / 60) * 0.4 / Math.max(largPx, 1);
			let oy = (vy / 60) * 0.4 / Math.max(largPx, 1);
			const lun = Math.hypot(ox, oy);
			const max = 0.032;
			if (lun > max) { ox *= max / lun; oy *= max / lun; }
			const cr = Math.cos(-stato[o + 5]), sr = Math.sin(-stato[o + 5]);
			aFx.array[s * 4] = ox * cr - oy * sr;
			aFx.array[s * 4 + 1] = ox * sr + oy * cr;
			aFx.array[s * 4 + 2] = alfa[i];
			aFx.array[s * 4 + 3] = clamp((profondita[i] - L.nebbiaVicino) / (L.nebbiaLontano - L.nebbiaVicino));
			aCella.array[s * 2] = celle[i * 2];
			aCella.array[s * 2 + 1] = celle[i * 2 + 1];
		}
		mesh.count = n;
		mesh.instanceMatrix.needsUpdate = true;
		aFx.needsUpdate = true;
		aCella.needsUpdate = true;
		renderer.render(scena, camera);
	}
	let inizio0 = false;
	const celle = Float32Array.from(aCella.array);

	impagina();
	addEventListener('resize', () => { impagina(); if (srotolaPrima > 0) assegnaParete(); });
	gsap.ticker.add(fotogramma);

	Promise.all(FOTO.map(carica)).then((imgs) => {
		const c = document.createElement('canvas');
		c.width = AW;
		c.height = AH;
		const g = c.getContext('2d');
		g.fillStyle = '#ede6d8';
		g.fillRect(0, 0, AW, AH);
		imgs.forEach((im, i) => {
			const x = (i % 3) * (CW + 2 * M), y = Math.floor(i / 3) * (CH + 2 * M);
			g.drawImage(im, x, y, CW + 2 * M, CH + 2 * M); // margine: la stessa foto un poco più grande
			g.drawImage(im, x + M, y + M, CW, CH);
		});
		const tex = new THREE.CanvasTexture(c);
		tex.colorSpace = THREE.NoColorSpace; // valori sRGB usati così come sono, come nel CSS
		tex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
		tex.generateMipmaps = true;
		tex.minFilter = THREE.LinearMipmapLinearFilter;
		materiale.uniforms.uAtlas.value = tex;
		// compila prima di mostrare, così il primo fotogramma non scatta
		renderer.compile(scena, camera);
		inizio = performance.now();
		tempo = 0;
		radice.classList.add('pronto');
	}).catch(() => {
		radice.classList.add('senza-webgl');
	});
}
