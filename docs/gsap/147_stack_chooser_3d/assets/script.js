// 147 · Stack Chooser 3D
// Configuratore minimo: quando la scena entra nello schermo un piatto in gres (tornio three.js) cade dall'alto,
// passa dietro il titolo e si posa con un rimbalzo (gravità + restituzione, poi molla). Tre pillole aggiungono o
// tolgono piatti dalla pila: ogni arrivo dà un colpo alla pila, che ondeggia con una molla sul suo piede.
// Dietro, anelli concentrici luminosi (shader additivo) pulsano piano; sotto, la tabella evidenzia la colonna scelta.
// Senza interazione parte una dimostrazione automatica 1 → 2 → 3 (utile su touch e per l'anteprima).
import * as THREE from 'three';

gsap.registerPlugin(ScrollTrigger);

const riduci = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Lenis: una sola istanza sincronizzata col ticker GSAP ---------- */
const lenis = new Lenis({ lerp: 0.1 });
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add((t) => lenis.raf(t * 1000));
gsap.ticker.lagSmoothing(0);

/* ---------- elementi ---------- */
const scenaEl = document.querySelector('.scena');
const canvas = document.querySelector('.scena__canvas');
const titolo = document.querySelector('.scena__titolo span');
const pillole = [...document.querySelectorAll('.pillola')];
const luce = document.querySelector('.pillole__luce');
const stato = document.querySelector('.scelta__stato');
const tabella = document.querySelector('.tabella');
const tabLuce = document.querySelector('.tabella__luce');
const confronto = document.querySelector('.confronto');

/* ---------- renderer ---------- */
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.setClearColor(0x16100d, 1);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);

/* ---------- ambiente: studio scuro con una softbox calda e una rossa di controluce ---------- */
{
	const env = new THREE.Scene();
	env.add(new THREE.Mesh(new THREE.BoxGeometry(30, 16, 30), new THREE.MeshBasicMaterial({ color: 0x1c1512, side: THREE.BackSide })));
	const box = (w, h, c, pos, rot) => {
		const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: c }));
		m.position.set(...pos); m.rotation.set(...rot); env.add(m);
	};
	box(12, 6, new THREE.Color(2.4, 2.2, 2.0), [-6, 7.9, 4], [Math.PI / 2, 0, 0]);
	box(4, 10, new THREE.Color(1.6, 1.5, 1.4), [-14.9, 1, 2], [0, Math.PI / 2, 0]);
	box(14, 3, new THREE.Color(2.2, 0.55, 0.35), [0, 2, -14.9], [0, 0, 0]);
	const pmrem = new THREE.PMREMGenerator(renderer);
	scene.environment = pmrem.fromScene(env, 0.04).texture;
	pmrem.dispose();
}
const chiave = new THREE.DirectionalLight(0xfff0e0, 2.0);
chiave.position.set(-4, 8, 5);
const controluce = new THREE.DirectionalLight(0xff5a36, 2.2);
controluce.position.set(1, 3, -6);
scene.add(chiave, controluce, new THREE.HemisphereLight(0xffe9d6, 0x2a1a14, 0.35));

/* ---------- anelli luminosi: un quad a tutto schermo disegnato prima di tutto ---------- */
const anelliMat = new THREE.ShaderMaterial({
	depthTest: false,
	depthWrite: false,
	transparent: false,               // disegnato fra gli opachi, per primo (renderOrder): i piatti gli stanno davanti
	blending: THREE.AdditiveBlending,
	uniforms: {
		uT: { value: 0 },
		uA: { value: 0 },        // presenza (entra con lo scroll)
		uC: { value: new THREE.Vector2(0.5, 0.45) }, // centro in uv dello schermo
		uR: { value: 1 },        // rapporto larghezza/altezza
		uS: { value: 1 },        // scala degli anelli
		uK: { value: 0 },        // colpo: si accende quando un piatto atterra
	},
	vertexShader: /* glsl */`
		varying vec2 vUv;
		void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
	fragmentShader: /* glsl */`
		uniform float uT, uA, uR, uS, uK; uniform vec2 uC; varying vec2 vUv;
		void main() {
			vec2 p = (vUv - uC) * vec2(uR, 1.0);
			float d = length(p) / uS;
			vec3 col = vec3(0.0);
			vec3 brace = vec3(1.0, 0.3, 0.17);
			float fronte = (1.0 - uK) * 1.1;   // un fronte che parte dal centro e si allarga
			for (int i = 0; i < 7; i++) {
				float fi = float(i);
				float r = 0.17 + fi * 0.085 + fi * fi * 0.006;
				// onda che si allontana dal centro: ogni anello respira con un ritardo
				float onda = 0.55 + 0.45 * sin(uT * 1.1 - fi * 0.75);
				// il colpo dell'atterraggio accende gli anelli che il fronte d'onda sta attraversando
				onda += uK * 1.2 * exp(-abs(r - fronte) * 9.0);
				float x = abs(d - r);
				float nucleo = exp(-x * x * 90000.0 / (1.0 + fi * 0.4));
				float alone = exp(-x * 38.0) * 0.32;
				float svanisce = 1.0 - fi / 8.0;
				col += brace * (nucleo * 0.9 + alone) * onda * svanisce;
			}
			// bagliore al centro, dietro il prodotto
			col += brace * exp(-d * d * 7.0) * 0.18;
			gl_FragColor = vec4(col * uA, 1.0);
		}`,
});
const anelli = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), anelliMat);
anelli.frustumCulled = false;
anelli.renderOrder = -10;
scene.add(anelli);

/* ---------- i piatti ---------- */
const STEP = 0.2;                 // salita della pila per ogni piatto (2,5 cm)
const SMALTI = ['#b9532e', '#d6ad74', '#8ea38c'];
function smalto(colore) {
	// tela verticale: in basso (v≈0) il piede in argilla grezza, poi lo smalto; puntini sparsi
	const c = document.createElement('canvas');
	c.width = 512; c.height = 512;
	const g = c.getContext('2d');
	const sfumato = g.createLinearGradient(0, 512, 0, 0);
	sfumato.addColorStop(0, '#9c7a5e');
	sfumato.addColorStop(0.12, '#a5836a');
	sfumato.addColorStop(0.135, colore);
	sfumato.addColorStop(1, colore);
	g.fillStyle = sfumato; g.fillRect(0, 0, 512, 512);
	// lo smalto si addensa sul bordo: una fascia leggermente più scura
	g.fillStyle = 'rgba(40,20,10,0.12)'; g.fillRect(0, 512 * 0.38, 512, 512 * 0.1);
	for (let i = 0; i < 1600; i++) {
		g.fillStyle = `rgba(50,32,22,${0.12 + Math.random() * 0.35})`;
		g.beginPath(); g.arc(Math.random() * 512, Math.random() * 512, Math.random() * 1.2 + 0.3, 0, 7); g.fill();
	}
	const t = new THREE.CanvasTexture(c);
	t.colorSpace = THREE.SRGBColorSpace;
	t.anisotropy = 8;
	return t;
}
// profilo unico: piede, parete esterna, bordo arrotondato, cavo interno (ricampionato a passo costante)
const PROFILO = [
	[0.0, 0.035], [0.4, 0.035], [0.45, 0.0], [0.53, 0.0], [0.57, 0.04], [0.72, 0.075], [0.86, 0.13],
	[0.96, 0.2], [1.02, 0.27], [1.05, 0.305], [1.04, 0.322], [1.0, 0.31], [0.92, 0.26], [0.78, 0.18],
	[0.58, 0.115], [0.32, 0.092], [0.0, 0.088],
];
const geoPiatto = (() => {
	const curva = new THREE.SplineCurve(PROFILO.map(([x, y]) => new THREE.Vector2(x, y)));
	return new THREE.LatheGeometry(curva.getSpacedPoints(140).map((v) => new THREE.Vector2(Math.max(0, v.x), v.y)), 128);
})();

const pila = new THREE.Group();   // ondeggia sul piede
scene.add(pila);
const pezzi = SMALTI.map((col, i) => {
	const m = new THREE.Mesh(geoPiatto, new THREE.MeshPhysicalMaterial({
		map: smalto(col), roughness: 0.34, clearcoat: 0.8, clearcoatRoughness: 0.14, envMapIntensity: 1,
	}));
	m.rotation.y = i * 1.3;
	m.visible = false;
	pila.add(m);
	return { m, i, y: 0, v: 0, base: i * STEP, attivo: false, fase: 'fermo', rimbalzi: 0 };
});

// ombra di contatto finta
const ombra = (() => {
	const c = document.createElement('canvas'); c.width = c.height = 256;
	const g = c.getContext('2d');
	const r = g.createRadialGradient(128, 128, 0, 128, 128, 128);
	r.addColorStop(0, 'rgba(0,0,0,.75)'); r.addColorStop(0.45, 'rgba(0,0,0,.35)'); r.addColorStop(1, 'rgba(0,0,0,0)');
	g.fillStyle = r; g.fillRect(0, 0, 256, 256);
	const m = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 3.2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, opacity: 0 }));
	m.rotation.x = -Math.PI / 2;
	m.position.y = -0.001;
	scene.add(m);
	return m;
})();

/* ---------- fisica: caduta, rimbalzo, molla; ondeggiamento della pila ---------- */
const G = 38, ALTO = 9;
const ondeggio = { x: 0, z: 0, vx: 0, vz: 0 };
let colpo = 0;

function entra(pz, ritardo = 0) {
	gsap.killTweensOf(pz);
	gsap.delayedCall(ritardo, () => {
		pz.attivo = true;
		pz.m.visible = true;
		pz.m.material.opacity = 1;
		pz.m.material.transparent = false;
		pz.fase = 'cade';
		pz.y = riduci ? pz.base : pz.base + ALTO;
		pz.v = 0;
		pz.rimbalzi = 0;
		if (riduci) pz.fase = 'fermo';
	});
}
function esce(pz, ritardo = 0) {
	pz.fase = 'via';
	gsap.killTweensOf(pz);
	gsap.to(pz, {
		y: pz.base + ALTO, duration: riduci ? 0.01 : 0.6, delay: ritardo, ease: 'power2.in',
		onStart: () => { spinta(0.25); },
		onComplete: () => { pz.attivo = false; pz.m.visible = false; pz.fase = 'fermo'; },
	});
}
function spinta(forza) {
	const a = Math.random() * Math.PI * 2;
	ondeggio.vx += Math.cos(a) * forza;
	ondeggio.vz += Math.sin(a) * forza;
}

function fisica(dt) {
	pezzi.forEach((pz) => {
		if (!pz.attivo) return;
		if (pz.fase === 'cade') {
			pz.v -= G * dt;
			pz.y += pz.v * dt;
			if (pz.y <= pz.base) {
				const impatto = -pz.v;
				pz.y = pz.base;
				if (pz.rimbalzi === 0) { spinta(Math.min(1.4, impatto * 0.07)); colpo = 1; }
				pz.rimbalzi++;
				pz.v = impatto * 0.3;
				if (pz.v < 0.6 || pz.rimbalzi > 2) { pz.v = 0; pz.fase = 'fermo'; }
			}
		}
		pz.m.position.y = pz.y;
	});
	// molla di torsione sul piede della pila: più pezzi, più lenta
	const n = pezzi.filter((p) => p.attivo && p.fase !== 'via').length || 1;
	const k = 70 / (0.7 + n * 0.3), c = 3.2;
	ondeggio.vx += (-k * ondeggio.x - c * ondeggio.vx) * dt;
	ondeggio.vz += (-k * ondeggio.z - c * ondeggio.vz) * dt;
	ondeggio.x += ondeggio.vx * dt;
	ondeggio.z += ondeggio.vz * dt;
	pila.rotation.x = ondeggio.x * 0.08;
	pila.rotation.z = ondeggio.z * 0.08;
	colpo = Math.max(0, colpo - dt * 1.6);
}

/* ---------- scelta ---------- */
let scelta = 0;      // pezzi richiesti
let avviato = false;
let automatico = null;
const STATI = ['', 'Uno · pila alta 4 cm', 'Coppia · pila alta 6,5 cm', 'Tris · pila alta 9 cm'];

function scegli(n, daUtente) {
	if (daUtente && automatico) { automatico.kill(); automatico = null; }
	if (n === scelta) return;
	const prima = scelta;
	scelta = n;
	if (n > prima) {
		for (let i = prima; i < n; i++) entra(pezzi[i], (i - prima) * 0.32);
	} else {
		for (let i = prima - 1, k = 0; i >= n; i--, k++) esce(pezzi[i], k * 0.12);
	}
	pillole.forEach((b) => b.setAttribute('aria-checked', String(+b.dataset.n === n)));
	tabella.querySelectorAll('[data-n]').forEach((el) => {
		if (el.tagName === 'BUTTON') return;
		el.classList.toggle('is-on', +el.dataset.n === n);
	});
	stato.textContent = STATI[n];
	muoviLuci(false);
}

function muoviLuci(subito) {
	const b = pillole[Math.max(0, scelta - 1)];
	const dur = subito ? 0 : 0.55;
	gsap.to(luce, { x: b.offsetLeft, width: b.offsetWidth, duration: dur, ease: 'back.out(1.6)' });
	const th = tabella.querySelector(`thead th[data-n="${Math.max(1, scelta)}"]`);
	const rc = confronto.getBoundingClientRect();
	const r = th.getBoundingClientRect();
	const rt = tabella.getBoundingClientRect();
	gsap.to(tabLuce, {
		x: r.left - rc.left, y: r.top - rc.top - 14,
		width: r.width, height: rt.bottom - r.top + 18,
		duration: dur, ease: 'power3.out',
	});
}

pillole.forEach((b) => b.addEventListener('click', () => { avvia(); scegli(+b.dataset.n, true); }));
tabella.querySelectorAll('thead button').forEach((b) => b.addEventListener('click', () => { avvia(); scegli(+b.dataset.n, true); }));

/* ---------- entrata con lo scroll ---------- */
gsap.set(titolo, { yPercent: 100 });
function avvia() {
	if (avviato) return;
	avviato = true;
	gsap.to(titolo, { yPercent: 0, duration: 1.1, ease: 'expo.out' });
	scegli(1, false);
	// dimostrazione automatica: 2 e poi 3 piatti, finché nessuno tocca
	automatico = gsap.timeline({ delay: 1.7 })
		.call(() => scegli(2, false))
		.call(() => scegli(3, false), null, '+=1.5');
}
ScrollTrigger.create({ trigger: scenaEl, start: 'top 55%', onEnter: avvia });
// gli anelli si accendono mentre la scena entra
const presenza = { v: 0 };
ScrollTrigger.create({
	trigger: scenaEl, start: 'top bottom', end: 'top 20%', scrub: 0.8,
	onUpdate: (self) => { presenza.v = self.progress; },
});

/* ---------- impaginazione ---------- */
let W = 1, H = 1;
const CENTRO = new THREE.Vector3(0, 0.25, 0);
function impagina() {
	W = scenaEl.clientWidth; H = scenaEl.clientHeight;
	renderer.setSize(W, H, false);
	camera.aspect = W / H;
	// distanza: il piatto occupa al più il 26% della larghezza (62% su telefono)
	const quota = W < 700 ? 0.58 : 0.26;
	const tanV = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
	const distLarg = 2.1 / (quota * 2 * tanV * camera.aspect);
	const dist = Math.max(7.2, distLarg);
	const el = THREE.MathUtils.degToRad(17);
	camera.position.set(0, Math.sin(el) * dist + CENTRO.y, Math.cos(el) * dist);
	// la pila sta appena sotto il centro dello schermo, con il bordo alto dentro le lettere del titolo
	camera.lookAt(CENTRO.x, CENTRO.y + dist * (W < 700 ? -0.045 : 0.036), CENTRO.z);
	camera.updateProjectionMatrix();
	camera.updateMatrixWorld();
	// centro degli anelli sul prodotto
	const v = CENTRO.clone().project(camera);
	anelliMat.uniforms.uC.value.set(v.x * 0.5 + 0.5, v.y * 0.5 + 0.5);
	anelliMat.uniforms.uR.value = W / H;
	anelliMat.uniforms.uS.value = W < 700 ? 0.72 : 1;
	muoviLuci(true);
}
addEventListener('resize', impagina);
impagina();

let visibile = true;
new IntersectionObserver(([e]) => { visibile = e.isIntersecting; }).observe(scenaEl);

/* ---------- ciclo ---------- */
function frame(time, delta) {
	// sottopassi fissi: la caduta ha la stessa durata anche se i fotogrammi rallentano
	let resto = Math.min(0.12, delta / 1000);
	while (resto > 0) { const dt = Math.min(1 / 120, resto); fisica(dt); resto -= dt; }
	if (!visibile) return;
	const vis = pezzi.filter((p) => p.attivo).length;
	ombra.material.opacity = Math.min(1, vis) * 0.9;
	ombra.scale.setScalar(1 + (vis - 1) * 0.04);
	pila.rotation.y = riduci ? 0 : Math.sin(time * 0.25) * 0.15;
	anelliMat.uniforms.uT.value = riduci ? 0 : time;
	anelliMat.uniforms.uA.value = presenza.v;
	anelliMat.uniforms.uK.value = colpo;
	renderer.render(scene, camera);
}
gsap.ticker.add(frame);
addEventListener('load', () => { ScrollTrigger.refresh(); muoviLuci(true); });
