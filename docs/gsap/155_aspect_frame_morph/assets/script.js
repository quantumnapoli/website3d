// 155 · Aspect Frame Morph
// Sezione in pin: a destra una cornice nera passa allo scroll tra sei formati (9:16 → 3:4 → 4:5 → 1:1 → 4:3 → 16:9).
// Larghezza e altezza inseguono il formato con molle poco smorzate (piccolo rimbalzo all'arrivo); tutte le cornici hanno
// la stessa area, così il passaggio si legge come "si allarga e si abbassa". Intorno, le guide tratteggiate degli altri
// formati con le loro fasce a righe. Dentro, un solo renderer three.js disegna nel rettangolo della cornice (viewport +
// scissor, angoli col clip-path del canvas) una spirale di carte che gira: nei formati alti è un'elica a più giri, nei
// formati larghi si apre in un anello unico; la camera si riadatta a ogni fotogramma al formato vivo della cornice.
// A sinistra le pillole di formato, risoluzione e fotogrammi si accendono in sincronia; un tocco su un formato porta
// lo scroll a quel formato, un tocco su risoluzione o fps lo forza finché il formato non cambia.
import * as THREE from 'three';

gsap.registerPlugin(ScrollTrigger);

const riduci = matchMedia('(prefers-reduced-motion: reduce)').matches;
const touch = matchMedia('(pointer: coarse)').matches;

/* ---------- Lenis: una sola istanza sincronizzata col ticker GSAP ---------- */
const lenis = new Lenis({ lerp: 0.1 });
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add((t) => lenis.raf(t * 1000));
gsap.ticker.lagSmoothing(0);

/* ---------- dati: i sei formati, ognuno con la sua uscita tipica ---------- */
const FORMATI = [
	{ v: '9:16', a: 9 / 16, uso: 'Storie e reel', ris: 1080, fps: 30 },
	{ v: '3:4', a: 3 / 4, uso: 'Ritratto', ris: 1440, fps: 25 },
	{ v: '4:5', a: 4 / 5, uso: 'Griglia verticale', ris: 1080, fps: 24 },
	{ v: '1:1', a: 1, uso: 'Griglia quadrata', ris: 720, fps: 30 },
	{ v: '4:3', a: 4 / 3, uso: 'Presentazione', ris: 1440, fps: 25 },
	{ v: '16:9', a: 16 / 9, uso: 'Sito e schermi', ris: 2160, fps: 60 },
];
const A_MIN = FORMATI[0].a, A_MAX = FORMATI[FORMATI.length - 1].a;

/* ---------- elementi ---------- */
const sezione = document.querySelector('.formati');
const pinEl = document.querySelector('.formati__pin');
const palco = document.querySelector('.palco');
const canvas = document.querySelector('.palco__canvas');
const svg = document.querySelector('.guide');
const fondo = document.querySelector('.cornice--fondo');
const sopra = document.querySelector('.cornice--sopra');
const imgFallback = document.querySelector('.cornice__img');
const hudFmt = document.querySelector('.hud__fmt');
const hudPx = document.querySelector('.hud__px');
const hudTc = document.querySelector('.hud__tc');
const barra = document.querySelector('.cornice__barra i');
const freccia = document.querySelector('.titolo__freccia');
const letturaUso = document.querySelector('.lettura__uso');
const letturaPx = document.querySelector('.lettura__px');
const righe = Object.fromEntries([...document.querySelectorAll('.pillole')].map((el) => [el.dataset.riga, {
	el, luce: el.querySelector('.pillole__luce'), btn: [...el.querySelectorAll('.pillola')],
}]));

/* ---------- molla: ω = 2π/0,6 s, smorzamento basso, passo fisso ---------- */
const OMEGA = (2 * Math.PI) / 0.6;
const ZETA = riduci ? 1 : 0.38;
const molla = (x) => ({ x, v: 0, t: x });
function passoMolla(m, dt) {
	m.v += (-OMEGA * OMEGA * (m.x - m.t) - 2 * ZETA * OMEGA * m.v) * dt;
	m.x += m.v * dt;
}

/* ---------- stato ---------- */
let indice = 0;                 // formato attivo
let forzaRis = null, forzaFps = null;
const fw = molla(100), fh = molla(100);   // misure della cornice (px)
let box = { w: 600, h: 600, cx: 300, cy: 300, area: 1 };

function misura(a) {
	const w = Math.sqrt(box.area * a);
	return { w, h: w / a };
}

/* ---------- impaginazione del palco e delle guide ---------- */
const NS = 'http://www.w3.org/2000/svg';
function disegnaGuide() {
	svg.innerHTML = '';
	svg.setAttribute('viewBox', `0 0 ${box.W} ${box.H}`);
	// fasce a righe: l'unione di tutti i formati (una maschera), che la cornice nera copre al centro
	const rettangoli = FORMATI.map((f) => {
		const { w, h } = misura(f.a);
		return `<rect x="${box.cx - w / 2}" y="${box.cy - h / 2}" width="${w}" height="${h}" rx="10" fill="#fff"/>`;
	}).join('');
	svg.innerHTML = `<defs>
		<pattern id="righe" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="1" height="8" fill="rgba(28,27,25,0.16)"/></pattern>
		<mask id="unione" maskUnits="userSpaceOnUse" x="0" y="0" width="${box.W}" height="${box.H}">${rettangoli}</mask>
	</defs>
	<rect class="guide__fascia" x="0" y="0" width="${box.W}" height="${box.H}" mask="url(#unione)"/>`;
	FORMATI.forEach((f, i) => {
		const { w, h } = misura(f.a);
		const r = document.createElementNS(NS, 'rect');
		r.setAttribute('class', 'guide__linea');
		r.setAttribute('x', box.cx - w / 2); r.setAttribute('y', box.cy - h / 2);
		r.setAttribute('width', w); r.setAttribute('height', h);
		r.setAttribute('rx', 10);
		svg.appendChild(r);
		// etichette alternate sugli angoli in alto (sinistra / destra), così non si sovrappongono
		const t = document.createElementNS(NS, 'text');
		const sx = i % 2 === 0;
		t.setAttribute('x', sx ? box.cx - w / 2 : box.cx + w / 2);
		t.setAttribute('y', box.cy - h / 2 - 8);
		t.setAttribute('text-anchor', sx ? 'start' : 'end');
		t.textContent = f.v;
		svg.appendChild(t);
	});
}

function impagina() {
	const W = palco.clientWidth, H = palco.clientHeight;
	const pad = W < 520 ? 4 : 10, padV = 22;
	const maxW = W - pad * 2, maxH = H - padV * 2;
	// stessa area per tutti i formati, la più grande che fa stare sia il 9:16 sia il 16:9
	const area = Math.min(maxW * maxW / A_MAX, maxH * maxH * A_MIN);
	box = { W, H, cx: W / 2, cy: H / 2 + 4, area };
	disegnaGuide();
	const m = misura(FORMATI[indice].a);
	fw.t = m.w; fh.t = m.h;
	if (!avviato) { fw.x = m.w; fh.x = m.h; }
	if (renderer) renderer.setSize(W, H, false);
	muoviLuci(true);
}

/* ---------- pillole ---------- */
function attiva(riga, valore) {
	const r = righe[riga];
	r.btn.forEach((b) => b.setAttribute('aria-checked', String(b.dataset.v === String(valore))));
}
function muoviLuci(subito) {
	Object.values(righe).forEach((r) => {
		const b = r.btn.find((x) => x.getAttribute('aria-checked') === 'true') || r.btn[0];
		gsap.to(r.luce, {
			x: b.offsetLeft, width: b.offsetWidth,
			duration: subito || riduci ? 0 : 0.6, ease: 'back.out(1.5)', overwrite: true,
		});
	});
}
function aggiornaLettura() {
	const f = FORMATI[indice];
	const ris = forzaRis ?? f.ris, fps = forzaFps ?? f.fps;
	const [x, y] = f.v.split(':').map(Number);
	const corto = ris, lungo = Math.round((ris * Math.max(x, y) / Math.min(x, y)) / 2) * 2;
	const pw = x >= y ? lungo : corto, ph = x >= y ? corto : lungo;
	attiva('formato', f.v);
	attiva('ris', ris);
	attiva('fps', fps);
	letturaUso.textContent = f.uso;
	letturaPx.textContent = `${pw} × ${ph} px · ${fps} fps`;
	hudFmt.textContent = f.v;
	hudPx.textContent = `${pw}×${ph}`;
	muoviLuci(false);
}

function scegliFormato(i) {
	if (i === indice) return;
	indice = i;
	forzaRis = forzaFps = null;
	const m = misura(FORMATI[i].a);
	fw.t = m.w; fh.t = m.h;
	aggiornaLettura();
	if (!riduci) gsap.fromTo(freccia, { x: -14 }, { x: 0, duration: 0.7, ease: 'back.out(2.2)', overwrite: true });
	if (imgFallback && document.documentElement.classList.contains('senza-webgl')) {
		const foto = ['vaso', 'poster-forma', 'argilla', 'lino', 'espresso', 'poster-luce'];
		imgFallback.src = `assets/img/${foto[i]}-s.webp`;
	}
}

/* ---------- pin e scroll ---------- */
let velScroll = 0;
const st = ScrollTrigger.create({
	trigger: sezione,
	pin: pinEl,
	start: 'top top',
	end: () => '+=' + Math.round(innerHeight * 4.2),
	invalidateOnRefresh: true,
	onUpdate: (self) => {
		const i = Math.min(FORMATI.length - 1, Math.floor(self.progress * FORMATI.length));
		scegliFormato(i);
		barra.style.transform = `scaleX(${self.progress.toFixed(4)})`;
		velScroll = self.getVelocity();
	},
});
righe.formato.btn.forEach((b, i) => b.addEventListener('click', () => {
	// la posizione di scroll resta la fonte di verità: porta lo scroll al centro della fascia di quel formato
	const y = st.start + (st.end - st.start) * ((i + 0.5) / FORMATI.length);
	lenis.scrollTo(y, { duration: riduci ? 0 : 1.1, immediate: riduci });
	scegliFormato(i);
}));
righe.ris.btn.forEach((b) => b.addEventListener('click', () => { forzaRis = +b.dataset.v; aggiornaLettura(); }));
righe.fps.btn.forEach((b) => b.addEventListener('click', () => { forzaFps = +b.dataset.v; aggiornaLettura(); }));
// frecce della tastiera dentro un gruppo di pillole
Object.values(righe).forEach((r) => r.el.addEventListener('keydown', (e) => {
	if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
	const i = r.btn.indexOf(document.activeElement);
	if (i < 0) return;
	e.preventDefault();
	const j = (i + (e.key === 'ArrowRight' ? 1 : -1) + r.btn.length) % r.btn.length;
	r.btn[j].focus();
	r.btn[j].click();
}));

/* ---------- three.js: spirale di carte dentro la cornice ---------- */
let renderer = null;
// prova silenziosa: se il browser non dà un contesto WebGL si passa subito al ripiego, senza errori in console
const provaGl = document.createElement('canvas');
const glProva = provaGl.getContext('webgl2') || provaGl.getContext('webgl');
const glOk = !!glProva;
glProva?.getExtension('WEBGL_lose_context')?.loseContext();
try {
	if (glOk) renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
} catch (err) {
	renderer = null;
}
let avviato = false;
if (!renderer) document.documentElement.classList.add('senza-webgl');

const N_MAX = 22;
const CARTA = { w: 0.78, h: 1.04 };
const FOTO = ['vaso', 'poster-forma', 'argilla', 'lino', 'espresso', 'poster-luce', 'pane', 'scala', 'poster-terra'];

let scene, camera, carte, sfondo, matCarte, nCarte = N_MAX;
const dummy = new THREE.Object3D();

if (renderer) {
	renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
	renderer.outputColorSpace = THREE.SRGBColorSpace;
	renderer.autoClear = false;
	renderer.setClearColor(0x000000, 0);
	scene = new THREE.Scene();
	camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100);

	// atlas 3×3 delle nove foto (450×600 ciascuna): una texture per tutte le carte
	const atlasCv = document.createElement('canvas');
	atlasCv.width = 450 * 3; atlasCv.height = 600 * 3;
	const ag = atlasCv.getContext('2d');
	ag.fillStyle = '#ede6d8'; ag.fillRect(0, 0, atlasCv.width, atlasCv.height);
	const atlas = new THREE.CanvasTexture(atlasCv);
	atlas.colorSpace = THREE.SRGBColorSpace;
	atlas.anisotropy = 4;
	atlas.generateMipmaps = true;
	// le foto si caricano tutte, poi l'atlas si compone e si carica una volta sola
	Promise.all(FOTO.map((nome) => {
		const im = new Image();
		im.src = `assets/img/${nome}-s.webp`;
		return im.decode().then(() => im, () => null);
	})).then((foto) => {
		foto.forEach((im, i) => { if (im) ag.drawImage(im, (i % 3) * 450, Math.floor(i / 3) * 600, 450, 600); });
		atlas.needsUpdate = true;
	});

	// fondo della cornice: nero caldo con una luce morbida al centro e un velo di grana
	sfondo = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
		depthTest: false, depthWrite: false,
		uniforms: { uA: { value: 1 } },
		vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
		fragmentShader: /* glsl */`
			uniform float uA; varying vec2 vUv;
			float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
			void main(){
				vec2 p = (vUv - vec2(0.5, 0.56)) * vec2(uA, 1.0);
				float r = length(p) / max(uA, 1.0);
				vec3 base = vec3(0.0075, 0.0070, 0.0062);
				vec3 luce = vec3(0.026, 0.022, 0.018);
				vec3 col = mix(luce, base, smoothstep(0.0, 0.75, r));
				col += (h(gl_FragCoord.xy) - 0.5) * 0.006;
				gl_FragColor = vec4(col, 1.0);
				#include <colorspace_fragment>
			}`,
	}));
	sfondo.frustumCulled = false;
	sfondo.renderOrder = -10;
	scene.add(sfondo);

	// le carte: una geometria, N istanze, indice della foto per istanza
	const geo = new THREE.PlaneGeometry(CARTA.w, CARTA.h, 1, 1);
	const idx = new Float32Array(N_MAX);
	for (let i = 0; i < N_MAX; i++) idx[i] = i % FOTO.length;
	geo.setAttribute('aIdx', new THREE.InstancedBufferAttribute(idx, 1));
	matCarte = new THREE.ShaderMaterial({
		side: THREE.DoubleSide,
		alphaToCoverage: true,
		uniforms: {
			uAtlas: { value: atlas },
			uCroma: { value: 0 },
			uNebbia: { value: new THREE.Vector2(6, 12) },
		},
		vertexShader: /* glsl */`
			attribute float aIdx;
			varying vec2 vUv; varying float vIdx; varying float vFronte; varying float vProf;
			void main(){
				vUv = uv; vIdx = aIdx;
				vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
				vec3 n = normalize(normalMatrix * mat3(instanceMatrix) * vec3(0.0, 0.0, 1.0));
				vFronte = dot(n, normalize(-mv.xyz));
				vProf = -mv.z;
				gl_Position = projectionMatrix * mv;
			}`,
		fragmentShader: /* glsl */`
			uniform sampler2D uAtlas; uniform float uCroma; uniform vec2 uNebbia;
			varying vec2 vUv; varying float vIdx; varying float vFronte; varying float vProf;
			float rett(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
			vec2 cella(vec2 uv){
				// indice arrotondato: il varying interpolato può valere 2,9999 invece di 3
				float k = floor(vIdx + 0.5);
				float c = mod(k, 3.0), r = floor(k / 3.0 + 0.001);
				uv = clamp(uv, 0.004, 0.996);
				return vec2((c + uv.x) / 3.0, 1.0 - (r + 1.0 - uv.y) / 3.0);
			}
			void main(){
				vec2 p = (vUv - 0.5) * vec2(0.75, 1.0);
				float d = rett(p, vec2(0.375, 0.5), 0.045);
				float aa = fwidth(d) * 0.9;
				float a = 1.0 - smoothstep(-aa, aa, d);
				if (a < 0.01) discard;
				bool fronte = gl_FrontFacing;
				vec2 uv = fronte ? vUv : vec2(1.0 - vUv.x, vUv.y);
				vec3 col;
				if (fronte) {
					// separazione cromatica leggera quando la spirale gira veloce
					float o = uCroma * 0.012;
					col = (vec3(texture2D(uAtlas, cella(uv + vec2(o, 0.0))).r,
					               texture2D(uAtlas, cella(uv)).g,
					               texture2D(uAtlas, cella(uv - vec2(o, 0.0))).b));
					col *= 0.62 + 0.38 * clamp(abs(vFronte), 0.0, 1.0);
					// bordo sottile chiaro
					col = mix(col, vec3(0.93, 0.9, 0.85), (1.0 - smoothstep(0.0, 0.006, abs(d + 0.004))) * 0.35);
				} else {
					// retro: cartoncino scuro con un'ombra della foto
					vec3 foto = texture2D(uAtlas, cella(uv)).rgb;
					col = mix(vec3(0.05, 0.047, 0.043), foto * 0.18, 0.35);
				}
				float neb = smoothstep(uNebbia.x, uNebbia.y, vProf);
				col = mix(col, vec3(0.008, 0.0075, 0.0068), neb * 0.85);
				gl_FragColor = vec4(col, a);
				#include <colorspace_fragment>
			}`,
	});
	carte = new THREE.InstancedMesh(geo, matCarte, N_MAX);
	carte.frustumCulled = false;
	scene.add(carte);
}

/* ---------- forma della spirale in funzione del formato vivo della cornice ---------- */
const forma = { giri: 1, raggio: 1, salita: 0, incl: 0.3 };
function calcolaForma(a) {
	// t: 0 nel 9:16, 1 nel 16:9 (scala logaritmica, così 1:1 sta a metà)
	const t = THREE.MathUtils.clamp(Math.log(a / A_MIN) / Math.log(A_MAX / A_MIN), 0, 1);
	const s = t * t * (3 - 2 * t);
	forma.giri = THREE.MathUtils.lerp(3.0, 1.0, s);
	const passo = CARTA.w * 1.1;                         // arco tra due carte vicine: quasi tangenti
	const perGiro = nCarte / forma.giri;
	forma.raggio = (perGiro * passo) / (Math.PI * 2);
	const elica = THREE.MathUtils.smoothstep(forma.giri, 1.0, 1.7);
	forma.salita = CARTA.h * 1.14 * elica;               // salita per giro: le file non si toccano
	forma.incl = THREE.MathUtils.lerp(0.2, 0.32, s);     // inclinazione dell'asse: più aperta nei formati larghi
	return t;
}

let giro = 0;            // angolo della spirale
const incl = { x: molla(0), y: molla(0) };   // inclinazione verso il puntatore
const punt = { x: 0, y: 0, ultimo: -10 };
addEventListener('pointermove', (e) => {
	if (e.pointerType !== 'mouse') return;
	punt.x = (e.clientX / innerWidth) * 2 - 1;
	punt.y = (e.clientY / innerHeight) * 2 - 1;
	punt.ultimo = performance.now() / 1000;
}, { passive: true });

const _v = new THREE.Vector3();
function posaCarte(a, tempo) {
	calcolaForma(a);
	const { giri, raggio, salita, incl: inc } = forma;
	const perGiro = nCarte / giri;
	const gruppo = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(inc + incl.y.x, incl.x.x, 0, 'YXZ'));
	let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
	for (let i = 0; i < nCarte; i++) {
		const th = (i / perGiro) * Math.PI * 2 + giro;
		const y = (i / perGiro - giri / 2 + 0.5 / perGiro) * salita;
		dummy.position.set(Math.sin(th) * raggio, y, Math.cos(th) * raggio);
		dummy.rotation.set(0, th, 0);
		// un respiro appena percettibile per carta
		dummy.position.y += riduci ? 0 : Math.sin(tempo * 1.3 + i * 0.7) * 0.025;
		dummy.updateMatrix();
		dummy.matrix.premultiply(gruppo);
		carte.setMatrixAt(i, dummy.matrix);
		_v.setFromMatrixPosition(dummy.matrix);
		minX = Math.min(minX, _v.x); maxX = Math.max(maxX, _v.x);
		minY = Math.min(minY, _v.y); maxY = Math.max(maxY, _v.y);
	}
	carte.count = nCarte;
	carte.instanceMatrix.needsUpdate = true;
	// mezze misure della spirale vista di fronte (centri + mezza carta)
	return {
		x: Math.max(Math.abs(minX), Math.abs(maxX)) + CARTA.w * 0.5,
		y: Math.max(Math.abs(minY), Math.abs(maxY)) + CARTA.h * 0.55,
	};
}

function inquadra(a, est) {
	camera.aspect = a;
	const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
	const riemp = 0.86;    // quota della cornice occupata
	const d = Math.max(est.x / (tan * a * riemp), est.y / (tan * riemp)) + forma.raggio * 0.35;
	camera.position.set(0, 0, d);
	camera.lookAt(0, 0, 0);
	camera.near = Math.max(0.1, d - forma.raggio * 3);
	camera.far = d + forma.raggio * 3 + 4;
	camera.updateProjectionMatrix();
	matCarte.uniforms.uNebbia.value.set(d - forma.raggio * 0.2, d + forma.raggio * 1.25);
	sfondo.material.uniforms.uA.value = a;
}

/* ---------- ciclo unico ---------- */
let visibile = true;
new IntersectionObserver(([e]) => { visibile = e.isIntersecting; }).observe(sezione);
let fps = { somma: 0, n: 0, ridotto: false };
let tc = 0;

function frame(time, deltaMs) {
	const delta = Math.min(0.1, deltaMs / 1000);
	// molle a passo fisso
	let resto = delta;
	while (resto > 1e-6) {
		const dt = Math.min(1 / 240, resto);
		passoMolla(fw, dt); passoMolla(fh, dt);
		passoMolla(incl.x, dt); passoMolla(incl.y, dt);
		resto -= dt;
	}
	if (!visibile) return;

	// cornice: posizione e misure vive
	const w = Math.max(40, fw.x), h = Math.max(40, fh.x);
	const x = box.cx - w / 2, y = box.cy - h / 2;
	const tr = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0)`;
	sopra.classList.toggle('is-stretta', w < 300);
	for (const el of [fondo, sopra]) {
		el.style.transform = tr;
		el.style.width = w.toFixed(2) + 'px';
		el.style.height = h.toFixed(2) + 'px';
	}

	// codice di tempo al ritmo dei fotogrammi scelti
	const f = FORMATI[indice];
	const fr = forzaFps ?? f.fps;
	if (!riduci) tc += delta;
	const tot = Math.floor(tc * fr);
	const ss = Math.floor(tot / fr) % 60, mm = Math.floor(tot / fr / 60) % 60, ff = tot % fr;
	hudTc.textContent = `${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}:${String(ff).padStart(2, '0')}`;

	if (!renderer) return;

	// inclinazione verso il puntatore; su touch (o mouse fermo) un'oscillazione lenta
	const fermo = time - punt.ultimo > 2.5;
	if (touch || fermo) {
		incl.x.t = riduci ? 0 : Math.sin(time * 0.45) * 0.16;
		incl.y.t = riduci ? 0 : Math.sin(time * 0.33 + 1) * 0.06;
	} else {
		incl.x.t = punt.x * 0.32;
		incl.y.t = punt.y * 0.16;
	}
	// rotazione: lenta di base, spinta dalla velocità dello scroll
	const spinta = THREE.MathUtils.clamp(velScroll / 2500, -1.5, 1.5);
	velScroll *= 0.9;
	giro += delta * ((riduci ? 0.06 : 0.28) + spinta * 0.9);
	matCarte.uniforms.uCroma.value += (Math.min(1, Math.abs(spinta)) - matCarte.uniforms.uCroma.value) * 0.12;

	const a = w / h;
	const est = posaCarte(a, time);
	inquadra(a, est);

	// angoli arrotondati: il canvas è ritagliato sul rettangolo della cornice
	const r = innerWidth < 860 ? 14 : 18;
	canvas.style.clipPath = `inset(${y.toFixed(1)}px ${(box.W - x - w).toFixed(1)}px ${(box.H - y - h).toFixed(1)}px ${x.toFixed(1)}px round ${r}px)`;

	renderer.setScissorTest(false);
	renderer.clear();
	renderer.setScissorTest(true);
	const yGl = box.H - y - h;
	renderer.setViewport(x, yGl, w, h);
	renderer.setScissor(x, yGl, w, h);
	renderer.render(scene, camera);

	// qualità adattiva: se i fotogrammi sono lenti, meno pixel e meno carte
	fps.somma += deltaMs; fps.n++;
	if (fps.n === 60) {
		if (!fps.ridotto && fps.somma / fps.n > 42) {
			fps.ridotto = true;
			renderer.setPixelRatio(1);
			renderer.setSize(box.W, box.H, false);
			nCarte = 16;
		}
		fps.somma = 0; fps.n = 0;
	}
}

/* ---------- avvio ---------- */
impagina();
aggiornaLettura();
avviato = true;
addEventListener('resize', impagina);
gsap.ticker.add(frame);
addEventListener('load', () => { ScrollTrigger.refresh(); impagina(); });
