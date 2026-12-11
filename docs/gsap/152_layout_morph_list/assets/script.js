// 152 · Layout Morph List
// Sezione fissata: a sinistra sette voci, a destra le stesse carte (un'unica InstancedMesh con un atlas delle nove
// foto) che passano senza stacco tra sette disposizioni. Ogni disposizione è una funzione che restituisce la posa
// di ogni carta (posizione, rotazione, misura, arrotolamento, ritaglio); lo scroll sceglie la coppia di pose da
// mescolare e ogni carta insegue la posa con una molla poco smorzata (passo fisso), così arriva con un rimbalzo.
// Il "Rotolo" piega il piano suddiviso nel vertex shader intorno a un cilindro che sale.
import * as THREE from 'three';

gsap.registerPlugin(ScrollTrigger);

const riduci = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const pin = document.querySelector('.lm-pin');
const riquadro = document.querySelector('.lm-riquadro');
const tela = document.querySelector('.lm-tela');
const bottoni = [...document.querySelectorAll('.lm-voci button')];
const freccia = document.querySelector('.lm-freccia');
const desc = document.querySelector('.lm-desc');
const contaN = document.querySelector('.lm-conta__n');
const NV = bottoni.length; // 7 voci

// ---------- Lenis (una sola istanza, sincronizzata col ticker GSAP) ----------
const lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add((t) => lenis.raf(t * 1000));
gsap.ticker.lagSmoothing(0);

// ---------- elenco: lettere doppie (grigia sopra, nera sotto) ----------
const parole = bottoni.map((b) => {
	const testo = b.textContent.trim();
	b.setAttribute('aria-label', testo);
	b.textContent = '';
	const parola = document.createElement('span');
	parola.className = 'lm-parola';
	parola.setAttribute('aria-hidden', 'true');
	const grigie = [];
	const nere = [];
	for (const ch of testo) {
		const l = document.createElement('span');
		l.className = 'lm-lettera';
		const a = document.createElement('i');
		const n = document.createElement('i');
		a.textContent = ch;
		n.textContent = ch;
		l.append(a, n);
		parola.append(l);
		grigie.push(a);
		nere.push(n);
	}
	b.append(parola);
	gsap.set(nere, { yPercent: 130 });
	return { parola, grigie, nere };
});

let voceAttiva = -1;
function attivaVoce(i) {
	if (i === voceAttiva) return;
	const prima = voceAttiva;
	voceAttiva = i;
	const mobile = window.innerWidth <= 760;
	bottoni.forEach((b, k) => {
		const d = Math.abs(k - i);
		// le altre voci sbiadiscono con la distanza
		const tono = d === 0 ? 0.3 : [0, 0.5, 0.36, 0.26, 0.2, 0.17, 0.15][d];
		b.style.setProperty('--tono', `rgba(28, 27, 25, ${tono})`);
		b.toggleAttribute('aria-current', d === 0);
	});
	const dur = riduci ? 0.01 : 0.55;
	if (prima >= 0) {
		const p = parole[prima];
		gsap.to(p.nere, { yPercent: 130, duration: dur * 0.8, ease: 'power3.inOut', stagger: 0.012, overwrite: true });
		gsap.to(p.grigie, { yPercent: 0, duration: dur * 0.8, ease: 'power3.inOut', stagger: 0.012, overwrite: true });
		gsap.to(p.parola, { x: 0, duration: dur, ease: 'power3.out', overwrite: true });
	}
	const p = parole[i];
	gsap.to(p.grigie, { yPercent: -130, duration: dur, ease: 'power3.inOut', stagger: 0.028, overwrite: true });
	gsap.to(p.nere, { yPercent: 0, duration: dur, ease: 'power3.inOut', stagger: 0.028, overwrite: true });
	if (!mobile) {
		const larghezza = freccia.getBoundingClientRect().width;
		gsap.to(p.parola, { x: larghezza * 1.15, duration: dur * 1.3, ease: 'back.out(1.6)', overwrite: true });
		gsap.to(freccia, { y: bottoni[i].offsetTop, duration: dur * 1.3, ease: 'back.out(1.4)', overwrite: true });
	}
	// descrizione e contatore
	gsap.fromTo(desc, { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: dur, ease: 'power2.out', overwrite: true });
	desc.textContent = bottoni[i].dataset.desc;
	contaN.textContent = String(i + 1).padStart(2, '0');
}

// ---------- scroll: il pin dura sette "schermate" ----------
let progresso = 0; // 0..1 sul pin
const tratto = () => window.innerHeight * (window.innerWidth <= 760 ? 0.8 : 0.95);
const st = ScrollTrigger.create({
	trigger: pin,
	start: 'top top',
	end: () => '+=' + tratto() * NV,
	pin: true,
	anticipatePin: 1,
	invalidateOnRefresh: true,
	onUpdate: (self) => { progresso = self.progress; },
});

// clic/tap su una voce: lo scroll va a metà della sua sosta
bottoni.forEach((b, i) => {
	b.addEventListener('click', () => {
		const y = st.start + ((i + 0.25) / NV) * (st.end - st.start);
		lenis.scrollTo(y, { duration: 1.4, easing: (x) => 1 - Math.pow(1 - x, 3) });
	});
});

// mappa il progresso del pin sulla coppia di disposizioni: ogni voce resta ferma per il 55% del suo tratto,
// nel restante 45% si passa alla successiva
const SOSTA = 0.55;
function posizioneVoce(pr) {
	const p = Math.min(pr * NV, NV - 1e-4);
	const i = Math.floor(p);
	const f = p - i;
	let m = 0;
	if (i < NV - 1 && f > SOSTA) {
		const x = (f - SOSTA) / (1 - SOSTA);
		m = x * x * (3 - 2 * x);
	}
	return { i, f, m }; // voce corrente, frazione locale, mescola verso la successiva
}

attivaVoce(0);

// ================================================================================================
// WebGL
// ================================================================================================
const FOTO = ['vaso', 'poster-forma', 'argilla', 'lino', 'espresso', 'poster-luce', 'pane', 'scala', 'poster-terra'];
const N = 72; // carte in tutto (il Campo le usa tutte)
const PRINCIPALE = 5; // la carta del rotolo e della rivelazione (locandina Luce)
const SOPRA = 0; // la carta che si apre sopra nella rivelazione (vaso)

// prima una prova su un canvas a parte: senza WebGL si passa al ripiego senza errori in console
function webglDisponibile() {
	try {
		const c = document.createElement('canvas');
		return !!(c.getContext('webgl2') || c.getContext('webgl'));
	} catch (e) {
		return false;
	}
}
let renderer = null;
if (webglDisponibile()) {
	try {
		renderer = new THREE.WebGLRenderer({ canvas: tela, antialias: true, alpha: true, powerPreference: 'high-performance' });
	} catch (e) {
		renderer = null;
	}
}
if (!renderer || !renderer.getContext()) {
	document.documentElement.classList.add('senza-webgl');
} else {
	avviaScena(renderer).catch((err) => {
		console.warn('Scena non avviata:', err);
		document.documentElement.classList.add('senza-webgl');
	});
}

function caricaImg(src) {
	return new Promise((ok, ko) => {
		const img = new Image();
		img.decoding = 'async';
		img.onload = () => ok(img);
		img.onerror = ko;
		img.src = src;
	});
}

async function avviaScena(renderer) {
	renderer.setClearColor(0x000000, 0);
	let dpr = Math.min(window.devicePixelRatio || 1, 2);
	renderer.setPixelRatio(dpr);

	// ---------- atlas 3×3 delle nove foto, con un bordo di sicurezza per i mipmap ----------
	const IW = 450, IH = 600, PAD = 8;
	const CW = IW + PAD * 2, CH = IH + PAD * 2;
	const atlas = document.createElement('canvas');
	atlas.width = CW * 3;
	atlas.height = CH * 3;
	const ctx = atlas.getContext('2d');
	const immagini = await Promise.all(FOTO.map((n) => caricaImg(`assets/img/${n}-s.webp`)));
	immagini.forEach((img, k) => {
		const x = (k % 3) * CW, y = Math.floor(k / 3) * CH;
		ctx.drawImage(img, x, y, CW, CH); // allunga sotto: riempie il bordo con i colori del margine
		ctx.drawImage(img, x + PAD, y + PAD, IW, IH);
	});
	const tex = new THREE.CanvasTexture(atlas);
	tex.colorSpace = THREE.SRGBColorSpace;
	tex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
	tex.generateMipmaps = true;
	tex.minFilter = THREE.LinearMipmapLinearFilter;

	// ---------- scena ----------
	const scena = new THREE.Scene();
	const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 200);
	camera.position.set(0, 0, 20);
	const FOV_H = 2 * 20 * Math.tan(THREE.MathUtils.degToRad(15)); // altezza visibile a z = 0

	// piano 3:4 suddiviso in altezza (serve al rotolo)
	const geo = new THREE.PlaneGeometry(0.75, 1, 1, 96);
	const aTile = new Float32Array(N);
	const aRoll = new Float32Array(N);
	const aClip = new Float32Array(N * 2);
	const aVel = new Float32Array(N);
	for (let k = 0; k < N; k++) { aTile[k] = k % 9; aClip[k * 2 + 1] = 1; }
	const attTile = new THREE.InstancedBufferAttribute(aTile, 1);
	const attRoll = new THREE.InstancedBufferAttribute(aRoll, 1);
	const attClip = new THREE.InstancedBufferAttribute(aClip, 2);
	const attVel = new THREE.InstancedBufferAttribute(aVel, 1);
	[attRoll, attClip, attVel].forEach((a) => a.setUsage(THREE.DynamicDrawUsage));
	geo.setAttribute('aTile', attTile);
	geo.setAttribute('aRoll', attRoll);
	geo.setAttribute('aClip', attClip);
	geo.setAttribute('aVel', attVel);

	const mat = new THREE.ShaderMaterial({
		side: THREE.DoubleSide,
		transparent: false,
		alphaToCoverage: true,
		uniforms: {
			uAtlas: { value: tex },
			uCella: { value: new THREE.Vector4(CW / atlas.width, CH / atlas.height, PAD / atlas.width, PAD / atlas.height) },
			uImg: { value: new THREE.Vector2(IW / atlas.width, IH / atlas.height) },
			uRaggio: { value: 0.07 },
			uFondo: { value: new THREE.Color('#e9e5dc') },
			uRetro: { value: new THREE.Color('#ede6d8') },
			uNebbia: { value: new THREE.Vector2(20.5, 28) },
		},
		vertexShader: /* glsl */ `
			attribute float aTile;
			attribute float aRoll;
			attribute vec2 aClip;
			attribute float aVel;
			uniform float uRaggio;
			varying vec2 vUv;
			varying float vTile;
			varying vec2 vClip;
			varying float vVel;
			varying vec3 vN;
			varying float vProf;
			void main() {
				vec3 p = position;
				vec3 n = vec3(0.0, 0.0, 1.0);
				// rotolo: la parte sotto il fronte si avvolge intorno a un cilindro (spirale che si stringe)
				if (aRoll > 0.0) {
					float yc = -0.5 + aRoll;
					float d = yc - p.y;
					if (d > 0.0) {
						float th0 = d / uRaggio;
						float rr = uRaggio * (1.0 - 0.055 * th0 / 6.2832);
						float th = d / rr;
						p.y = yc - rr * sin(th);
						p.z = rr * (1.0 - cos(th));
						n = vec3(0.0, sin(th), cos(th));
					}
				}
				vUv = uv;
				vTile = aTile;
				vClip = aClip;
				vVel = aVel;
				vN = normalize(mat3(instanceMatrix) * n);
				vec4 mv = modelViewMatrix * instanceMatrix * vec4(p, 1.0);
				vProf = -mv.z;
				gl_Position = projectionMatrix * mv;
			}
		`,
		fragmentShader: /* glsl */ `
			uniform sampler2D uAtlas;
			uniform vec4 uCella;
			uniform vec2 uImg;
			uniform vec3 uFondo;
			uniform vec3 uRetro;
			uniform vec2 uNebbia;
			varying vec2 vUv;
			varying float vTile;
			varying vec2 vClip;
			varying float vVel;
			varying vec3 vN;
			varying float vProf;

			float sdBox(vec2 p, vec2 b, float r) {
				vec2 q = abs(p) - b + r;
				return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
			}
			vec3 campiona(vec2 uv) {
				uv = clamp(uv, 0.002, 0.998);
				float t = floor(vTile + 0.5);
				vec2 cella = vec2(mod(t, 3.0), floor(t / 3.0));
				// il canvas ha la riga 0 in alto, la texture è capovolta
				vec2 a = vec2(cella.x * uCella.x + uCella.z + uv.x * uImg.x,
				              1.0 - (cella.y * uCella.y + uCella.w + (1.0 - uv.y) * uImg.y));
				return texture2D(uAtlas, a).rgb;
			}
			void main() {
				// angoli arrotondati (in unità carta: 0.75 × 1)
				vec2 q = (vUv - 0.5) * vec2(0.75, 1.0);
				float d = sdBox(q, vec2(0.375, 0.5), 0.028);
				float aa = fwidth(d) * 1.2;
				float alfa = 1.0 - smoothstep(-aa, aa, d);
				// ritaglio orizzontale che scorre (rivelazione)
				float bx = fwidth(vUv.x) * 1.2;
				alfa *= smoothstep(vClip.x - bx, vClip.x + bx, vUv.x) * (1.0 - smoothstep(vClip.y - bx, vClip.y + bx, vUv.x));
				if (alfa < 0.01) discard;

				vec3 L = normalize(vec3(-0.25, 0.55, 1.0));
				vec3 col;
				if (gl_FrontFacing) {
					// separazione cromatica leggera sulle carte veloci
					float o = min(vVel, 1.0) * 0.022;
					col = vec3(campiona(vUv + vec2(o, 0.0)).r, campiona(vUv).g, campiona(vUv - vec2(o, 0.0)).b);
					col *= 0.8 + 0.23 * max(dot(normalize(vN), L), 0.0);
				} else {
					// retro della carta: carta crema con un'ombra morbida dove si piega
					float luce = 0.62 + 0.38 * max(dot(-normalize(vN), L), 0.0);
					col = uRetro * luce;
				}
				// filo sottile sul bordo, appena più scuro
				col *= 1.0 - 0.1 * smoothstep(-0.006, 0.0, d);
				// lontananza: le carte in fondo sbiadiscono verso il colore del riquadro
				float nb = smoothstep(uNebbia.x, uNebbia.y, vProf);
				col = mix(col, uFondo, nb * 0.45);
				gl_FragColor = vec4(col, alfa);
				#include <colorspace_fragment>
			}
		`,
	});

	const mesh = new THREE.InstancedMesh(geo, mat, N);
	mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
	mesh.frustumCulled = false;
	scena.add(mesh);

	// ---------- misure del riquadro in unità di scena ----------
	const vis = { w: 1, h: 1, U: 1, mobile: false };
	function misura() {
		const r = riquadro.getBoundingClientRect();
		const w = Math.max(1, r.width), h = Math.max(1, r.height);
		renderer.setSize(w, h, false);
		camera.aspect = w / h;
		camera.updateProjectionMatrix();
		vis.h = FOV_H;
		vis.w = FOV_H * camera.aspect;
		vis.U = Math.min(vis.w, vis.h) / 2;
		vis.mobile = window.innerWidth <= 760;
	}
	misura();
	new ResizeObserver(misura).observe(riquadro);

	// ---------- pose ----------
	// buffer: pos(3) quat(4) scala(1) roll(1) clip(2)
	const nuovaPosa = () => ({
		pos: new Float32Array(N * 3), quat: new Float32Array(N * 4), sc: new Float32Array(N),
		roll: new Float32Array(N), clip: new Float32Array(N * 2),
	});
	const posaA = nuovaPosa(), posaB = nuovaPosa(), bersaglio = nuovaPosa();
	const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3();
	const _G = new THREE.Quaternion();

	function metti(P, k, x, y, z, q, s, roll = 0, lo = 0, hi = 1) {
		P.pos[k * 3] = x; P.pos[k * 3 + 1] = y; P.pos[k * 3 + 2] = z;
		P.quat[k * 4] = q.x; P.quat[k * 4 + 1] = q.y; P.quat[k * 4 + 2] = q.z; P.quat[k * 4 + 3] = q.w;
		P.sc[k] = s; P.roll[k] = roll; P.clip[k * 2] = lo; P.clip[k * 2 + 1] = hi;
	}
	const qE = (x, y, z, ord = 'XYZ') => _q.setFromEuler(_e.set(x, y, z, ord));
	// le carte non usate si raccolgono, minuscole, dietro il centro
	function nascondi(P, k) {
		metti(P, k, 0, 0, -vis.U * 0.6, qE(0, 0, 0), 0.0001);
	}

	// numeri pseudo-casuali stabili per carta
	const hash = (k, s) => { const x = Math.sin(k * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };

	// altezza massima di una carta "grande" che sta nel riquadro
	const altezzaPiena = (marg) => Math.min(vis.h * marg, (vis.w * marg) / 0.75);

	const LAYOUT = [
		// 0 · Carosello: anello inclinato che ruota
		function carosello(P, u, t) {
			const M = 12;
			const R = vis.U * (vis.mobile ? 0.68 : 0.84);
			const h = vis.U * (vis.mobile ? 0.5 : 0.55);
			_G.setFromEuler(_e.set(0.3, 0, -0.1));
			for (let k = 0; k < N; k++) {
				if (k >= M) { nascondi(P, k); continue; }
				const a = (k / M) * Math.PI * 2 + t * 0.22 + u * 0.8;
				_v.set(Math.sin(a) * R, 0, Math.cos(a) * R).applyQuaternion(_G);
				_q2.setFromEuler(_e.set(0, a, 0));
				_q.copy(_G).multiply(_q2);
				metti(P, k, _v.x, _v.y + vis.U * 0.04, _v.z, _q, h);
			}
		},
		// 1 · Anello: corona a raggiera, ogni carta col lato lungo verso l'esterno
		function anello(P, u, t) {
			const M = 16;
			const h = vis.U * 0.42;
			const r0 = vis.U * 0.5;
			_G.setFromEuler(_e.set(Math.sin(t * 0.5) * 0.12, Math.cos(t * 0.4) * 0.14, 0));
			for (let k = 0; k < N; k++) {
				if (k >= M) { nascondi(P, k); continue; }
				const a = (k / M) * Math.PI * 2 + t * 0.09 + u * 0.6;
				const rc = r0 + h * 0.5 + Math.sin(t * 1.1 + k * 0.8) * vis.U * 0.015;
				_v.set(Math.cos(a) * rc, Math.sin(a) * rc, k * 0.006).applyQuaternion(_G);
				// petalo: la carta ruota sul piano e si apre appena verso chi guarda
				_q2.setFromEuler(_e.set(0, 0, a - Math.PI / 2));
				_q.copy(_G).multiply(_q2);
				metti(P, k, _v.x, _v.y, _v.z, _q, h);
			}
		},
		// 2 · Griglia: tutta la collezione, poi zoom sulla carta principale fino a riempire il riquadro
		function griglia(P, u) {
			const cols = vis.mobile ? 4 : 5;
			const rows = vis.mobile ? 5 : 4;
			const gap = 0.14;
			const hCella = Math.min(vis.h * 0.86 / (rows + gap * (rows - 1)), (vis.w * 0.88) / (cols * 0.75 + gap * 0.75 * (cols - 1)));
			const wCella = hCella * 0.75;
			const passoX = wCella * (1 + gap), passoY = hCella + wCella * gap;
			const M = cols * rows;
			// la carta principale sta nella cella centrale
			const cc = Math.floor(cols / 2), rc = Math.floor((rows - 1) / 2);
			const centro = rc * cols + cc;
			const ordine = [];
			for (let k = 0; k < M; k++) ordine.push(k);
			ordine[PRINCIPALE] = centro; ordine[centro] = PRINCIPALE;
			const x0 = -((cols - 1) * passoX) / 2, y0 = ((rows - 1) * passoY) / 2;
			// zoom legato allo scroll della voce
			const zx = Math.min(1, Math.max(0, (u - 0.08) / 0.47));
			const z = zx * zx * (3 - 2 * zx);
			const Z = 1 + (altezzaPiena(0.9) / hCella - 1) * z;
			const tx = x0 + cc * passoX, ty = y0 - rc * passoY;
			for (let k = 0; k < N; k++) {
				if (k >= M) { nascondi(P, k); continue; }
				const cella = ordine[k];
				const c = cella % cols, r = Math.floor(cella / cols);
				const x = x0 + c * passoX, y = y0 - r * passoY;
				// scala intorno alla carta principale e la porta al centro
				const X = (x - tx) * Z + tx * (1 - z);
				const Y = (y - ty) * Z + ty * (1 - z);
				metti(P, k, X, Y, k === PRINCIPALE ? 0.02 : 0, qE(0, 0, 0), hCella * Z);
			}
		},
		// 3 · Rotolo: la carta principale si arrotola e si srotola come un foglio
		function rotolo(P, u, t) {
			const h = altezzaPiena(0.8);
			const a = 0.03 + 0.52 * (0.5 - 0.5 * Math.cos((t * Math.PI * 2) / 5.2));
			for (let k = 0; k < N; k++) {
				if (k !== PRINCIPALE) { nascondi(P, k); continue; }
				// il foglio scende un poco mentre si arrotola, così la parte visibile resta al centro del riquadro
				metti(P, k, 0, -a * h * 0.45, 0, qE(-0.3, 0.34 + Math.sin(t * 0.6) * 0.06, 0.04), h, a);
			}
		},
		// 4 · Campo: nuvola di carte minuscole che convergono e si allargano
		function campo(P, u, t) {
			const M = Math.min(N, qualita.campo);
			const h = vis.U * (vis.mobile ? 0.22 : 0.15);
			const giro = t * 0.16 + u * 0.9;
			for (let k = 0; k < N; k++) {
				if (k >= M) { nascondi(P, k); continue; }
				// direzione di Fibonacci sulla sfera
				const y = 1 - ((k + 0.5) / M) * 2;
				const rr = Math.sqrt(1 - y * y);
				const phi = k * 2.39996 + giro;
				const fondo = 0.45 + 0.55 * hash(k, 1);
				// respiro: si stringono al centro e si allargano, con un'onda dal centro verso fuori
				const resp = 0.5 - 0.5 * Math.cos((t * Math.PI * 2) / 5.0 - fondo * 1.6);
				const R = vis.U * (0.16 + 1.02 * resp) * fondo;
				const x = Math.cos(phi) * rr * R * 1.12;
				const z = Math.sin(phi) * rr * R;
				metti(P, k, x, y * R * 0.92, z, qE(0, 0, (hash(k, 2) - 0.5) * 0.8), h * (0.75 + 0.5 * hash(k, 3)));
			}
		},
		// 5 · Rivelazione: la seconda carta si apre sopra la principale con un ritaglio che scorre
		function rivelazione(P, u, t) {
			const h = altezzaPiena(0.74);
			const ciclo = 4.6;
			const ph = (t / ciclo) % 1;
			const e = (x) => { x = Math.min(1, Math.max(0, x)); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
			const hi = e(ph / 0.42);
			const lo = e((ph - 0.5) / 0.42);
			let pila = 0;
			for (let k = 0; k < N; k++) {
				if (k === PRINCIPALE) { metti(P, k, 0, 0, 0, qE(0, 0, 0), h); continue; }
				if (k === SOPRA) { metti(P, k, 0, 0, 0.02, qE(0, 0, 0), h, 0, lo, hi); continue; }
				if (k < 9) {
					// le altre carte formano una pila ordinata dietro, appena sfalsata
					pila++;
					const s = pila % 2 ? 1 : -1;
					metti(P, k, s * pila * h * 0.012, -pila * h * 0.012, -pila * 0.03, qE(0, 0, s * pila * 0.018), h);
					continue;
				}
				nascondi(P, k);
			}
		},
		// 6 · Scia: carte in fila che si inseguono lungo una curva a otto
		function scia(P, u, t) {
			const M = 18;
			const A = vis.U * (vis.mobile ? 0.66 : 0.8), B = vis.U * (vis.mobile ? 0.9 : 0.62), C = vis.U * 0.7;
			for (let k = 0; k < N; k++) {
				if (k >= M) { nascondi(P, k); continue; }
				const s = (t * 0.075 + u * 0.35 - k * 0.03) * Math.PI * 2;
				const x = Math.sin(s) * A;
				const y = Math.sin(2 * s) * B * 0.5;
				const z = Math.cos(s) * C;
				const dx = Math.cos(s) * A, dy = Math.cos(2 * s) * B;
				const ang = Math.atan2(dy, dx);
				const h = vis.U * 0.34 * (1 - (k / M) * 0.5);
				metti(P, k, x, y, z, qE(0, Math.cos(s) * 0.55, ang * 0.25, 'YXZ'), h);
			}
		},
	];

	// ---------- molle: ω = 2π/0,6 s, smorzamento 0,38, passo fisso 1/240 s ----------
	const OM = (Math.PI * 2) / 0.6, ZETA = 0.38, PASSO = 1 / 240;
	const S = {
		pos: new Float32Array(N * 3), vpos: new Float32Array(N * 3),
		quat: new Float32Array(N * 4), vquat: new Float32Array(N * 4),
		sc: new Float32Array(N), vsc: new Float32Array(N),
		roll: new Float32Array(N), vroll: new Float32Array(N),
	};
	// partenza: carte sparse e invisibili, poi entrano nella prima disposizione
	for (let k = 0; k < N; k++) {
		S.pos[k * 3] = (hash(k, 7) - 0.5) * vis.U * 4;
		S.pos[k * 3 + 1] = (hash(k, 8) - 0.5) * vis.U * 3;
		S.pos[k * 3 + 2] = -vis.U * (1 + hash(k, 9) * 2);
		_q.setFromEuler(_e.set(hash(k, 4) * 3, hash(k, 5) * 3, hash(k, 6) * 3));
		S.quat[k * 4] = _q.x; S.quat[k * 4 + 1] = _q.y; S.quat[k * 4 + 2] = _q.z; S.quat[k * 4 + 3] = _q.w;
		S.sc[k] = 0;
	}
	const molla = (x, v, b) => -OM * OM * (x - b) - 2 * ZETA * OM * v;
	function passoMolle() {
		const B = bersaglio;
		for (let i = 0; i < N * 3; i++) {
			S.vpos[i] += molla(S.pos[i], S.vpos[i], B.pos[i]) * PASSO;
			S.pos[i] += S.vpos[i] * PASSO;
		}
		for (let k = 0; k < N; k++) {
			// stesso emisfero del quaternione bersaglio
			let dot = 0;
			for (let j = 0; j < 4; j++) dot += S.quat[k * 4 + j] * B.quat[k * 4 + j];
			const sg = dot < 0 ? -1 : 1;
			for (let j = 0; j < 4; j++) {
				const i = k * 4 + j;
				S.vquat[i] += molla(S.quat[i], S.vquat[i], B.quat[i] * sg) * PASSO;
				S.quat[i] += S.vquat[i] * PASSO;
			}
			S.vsc[k] += molla(S.sc[k], S.vsc[k], B.sc[k]) * PASSO;
			S.sc[k] += S.vsc[k] * PASSO;
			S.vroll[k] += molla(S.roll[k], S.vroll[k], B.roll[k]) * PASSO;
			S.roll[k] += S.vroll[k] * PASSO;
		}
	}

	// mescola due pose nel bersaglio
	function mescola(A, Bp, m) {
		const T = bersaglio;
		const n = 1 - m;
		for (let i = 0; i < N * 3; i++) T.pos[i] = A.pos[i] * n + Bp.pos[i] * m;
		for (let k = 0; k < N; k++) {
			_q.fromArray(A.quat, k * 4);
			_q2.fromArray(Bp.quat, k * 4);
			_q.slerp(_q2, m);
			_q.toArray(T.quat, k * 4);
			T.sc[k] = A.sc[k] * n + Bp.sc[k] * m;
			T.roll[k] = A.roll[k] * n + Bp.roll[k] * m;
			T.clip[k * 2] = A.clip[k * 2] * n + Bp.clip[k * 2] * m;
			T.clip[k * 2 + 1] = A.clip[k * 2 + 1] * n + Bp.clip[k * 2 + 1] * m;
		}
	}

	// ---------- qualità adattiva ----------
	const qualita = { campo: N, misure: [], fatta: false };
	function controllaQualita(dt) {
		if (qualita.fatta) return;
		qualita.misure.push(dt);
		if (qualita.misure.length < 50) return;
		qualita.fatta = true;
		const ord = [...qualita.misure].sort((a, b) => a - b);
		const med = ord[Math.floor(ord.length / 2)];
		if (med > 0.034) {
			// fotogrammi lenti (es. WebGL software): meno carte e meno pixel
			qualita.campo = med > 0.06 ? 36 : 48;
			dpr = 1;
			renderer.setPixelRatio(dpr);
			misura();
		}
		document.documentElement.dataset.qualita = String(qualita.campo);
	}

	// ---------- ciclo unico (ticker GSAP) ----------
	const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _qq = new THREE.Quaternion();
	let visibile = true;
	new IntersectionObserver(([en]) => { visibile = en.isIntersecting; }, { rootMargin: '10% 0px' }).observe(riquadro);
	let accum = 0;
	let tPrec = performance.now() / 1000;
	let tScena = 0;
	const prevPos = new Float32Array(N * 3);

	gsap.ticker.add(() => {
		const ora = performance.now() / 1000;
		const dt = Math.min(0.1, ora - tPrec);
		tPrec = ora;
		if (!visibile) return;
		controllaQualita(dt);
		tScena += dt * (riduci ? 0.3 : 1);

		const { i, f, m } = posizioneVoce(progresso);
		attivaVoce(m > 0.5 ? i + 1 : i);
		LAYOUT[i](posaA, f, tScena);
		if (m > 0) {
			LAYOUT[i + 1](posaB, 0, tScena);
			mescola(posaA, posaB, m);
		} else {
			mescola(posaA, posaA, 0);
		}

		prevPos.set(S.pos);
		accum += dt;
		let passi = 0;
		while (accum >= PASSO && passi < 48) { passoMolle(); accum -= PASSO; passi++; }
		if (passi >= 48) accum = 0;

		for (let k = 0; k < N; k++) {
			_p.fromArray(S.pos, k * 3);
			_qq.fromArray(S.quat, k * 4).normalize();
			const s = Math.max(0, S.sc[k]);
			_s.set(s, s, s);
			_m.compose(_p, _qq, _s);
			mesh.setMatrixAt(k, _m);
			aRoll[k] = Math.max(0, Math.min(0.95, S.roll[k]));
			aClip[k * 2] = bersaglio.clip[k * 2];
			aClip[k * 2 + 1] = bersaglio.clip[k * 2 + 1];
			// velocità per la separazione cromatica
			const vx = S.vpos[k * 3], vy = S.vpos[k * 3 + 1], vz = S.vpos[k * 3 + 2];
			const v = Math.sqrt(vx * vx + vy * vy + vz * vz) / (vis.U * 5);
			aVel[k] = aVel[k] * 0.8 + Math.min(1, v) * 0.2;
		}
		mesh.instanceMatrix.needsUpdate = true;
		attRoll.needsUpdate = true;
		attClip.needsUpdate = true;
		attVel.needsUpdate = true;

		renderer.render(scena, camera);
	});
	document.documentElement.classList.add('webgl-pronto');
}
