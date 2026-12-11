// 157 · Phone Fly In Follow
// Sezione in pin "Su ogni dispositivo": uno smartphone procedurale (corpo estruso con bordo smussato in metallo, vetro
// davanti e dietro, isola della fotocamera con tre obiettivi, tasti laterali) arriva di taglio da destra, si raddrizza
// e mostra l'app; lo schermo è una texture disegnata in canvas 2D che cambia schermata durante lo scroll
// (Catalogo → Scheda → Raccolta). Al centro il telefono si inclina verso il puntatore con una molla poco smorzata;
// su touch (o col mouse fermo) oscilla da solo. Uscendo ruota mostrando il retro e se ne va a sinistra.
// La scena è disegnata in un render target e ripassata da uno shader finale che, in base alla velocità del telefono
// sullo schermo, stira i tre canali di colore in una scia (rosso più lungo, blu più corto) sopra il fondo carta.
import * as THREE from 'three';
import { creaSchermo } from './schermo.js';

gsap.registerPlugin(ScrollTrigger);

const riduci = matchMedia('(prefers-reduced-motion: reduce)').matches;
const touch = matchMedia('(pointer: coarse)').matches;

/* ---------- Lenis: una sola istanza sincronizzata col ticker GSAP ---------- */
const lenis = new Lenis({ lerp: 0.1 });
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add((t) => lenis.raf(t * 1000));
gsap.ticker.lagSmoothing(0);

/* ---------- elementi ---------- */
const sezione = document.querySelector('.dispositivo');
const pinEl = document.querySelector('.dispositivo__pin');
const canvas = document.querySelector('.dispositivo__canvas');
const voci = [...document.querySelectorAll('.schermata')];
const testoEl = document.querySelector('.testo');

/* ---------- misure del telefono (unità di scena) ---------- */
const TEL = { w: 0.72, h: 1.5, d: 0.078, r: 0.118, bs: 0.018, bt: 0.02 };
const SCR = { w: TEL.w - 0.062, h: TEL.h - 0.062, r: TEL.r - 0.034 };

/* ---------- lo schermo dell'app ---------- */
const schermo = creaSchermo(720, SCR.w / SCR.h);
const statoSchermo = { da: 0, a: 0, k: 1, scorri: 0 };
let schermoSporco = true;
let attiva = 0;
function vaiA(i) {
	if (i === attiva) return;
	statoSchermo.da = statoSchermo.k >= 0.5 ? statoSchermo.a : statoSchermo.da;
	statoSchermo.a = i;
	statoSchermo.k = 0;
	attiva = i;
	gsap.to(statoSchermo, {
		k: 1, duration: riduci ? 0.01 : 0.75, ease: 'none', overwrite: true,
		onUpdate: () => { schermoSporco = true; },
	});
	voci.forEach((v, j) => v.classList.toggle('is-on', j === i));
}
schermo.pronto.then(() => { schermoSporco = true; });

/* ---------- renderer (con ripiego) ---------- */
let renderer = null;
// prova silenziosa: se il browser non dà un contesto WebGL si passa subito al ripiego, senza errori in console
const provaGl = document.createElement('canvas');
const glProva = provaGl.getContext('webgl2') || provaGl.getContext('webgl');
const glOk = !!glProva;
glProva?.getExtension('WEBGL_lose_context')?.loseContext();
try {
	if (glOk) renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
} catch (err) {
	renderer = null;
}
if (!renderer) {
	document.documentElement.classList.add('senza-webgl');
	document.querySelector('.telefono-css__schermo').appendChild(schermo.canvas);
}

/* ---------- qualità: driver software (es. SwiftShader) → meno pixel e meno campioni nella scia ---------- */
let software = false;
if (renderer) {
	const gl = renderer.getContext();
	const info = gl.getExtension('WEBGL_debug_renderer_info');
	const nome = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : '';
	software = /swiftshader|llvmpipe|software/i.test(nome);
}
let dpr = Math.min(devicePixelRatio, software ? 1 : 2);
let campioni = software ? 7 : 14;

/* ---------- scena ---------- */
let scene, camera, telefono, rt, postScene, postCam, postMat, texSchermo, ombra, matOmbra;
if (renderer) {
	renderer.setPixelRatio(dpr);
	renderer.outputColorSpace = THREE.SRGBColorSpace;
	scene = new THREE.Scene();
	camera = new THREE.PerspectiveCamera(24, 1, 0.1, 60);

	// ambiente fatto in casa: una stanza chiara con softbox, da cui il metallo e i vetri prendono i riflessi
	{
		const env = new THREE.Scene();
		env.add(new THREE.Mesh(new THREE.BoxGeometry(20, 12, 20), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.32, 0.30, 0.28), side: THREE.BackSide })));
		const box = (w, h, c, pos, rot) => {
			const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide }));
			m.position.set(...pos); m.rotation.set(...rot); env.add(m);
		};
		box(10, 5, new THREE.Color(3.2, 3.1, 2.95), [0, 5.9, 1], [Math.PI / 2, 0, 0]);          // soffitto
		box(2.2, 9, new THREE.Color(2.6, 2.5, 2.4), [-9.9, 0.5, 1.5], [0, Math.PI / 2, 0]);     // striscia a sinistra
		box(1.6, 9, new THREE.Color(2.2, 1.45, 1.0), [9.9, 0.5, -1], [0, -Math.PI / 2, 0]);     // striscia calda a destra
		box(7, 2.2, new THREE.Color(1.4, 1.38, 1.34), [0, 1.8, 9.9], [0, Math.PI, 0]);         // pannello davanti
		box(20, 4, new THREE.Color(0.12, 0.11, 0.1), [0, -5.9, 0], [-Math.PI / 2, 0, 0]);       // pavimento scuro
		const pmrem = new THREE.PMREMGenerator(renderer);
		scene.environment = pmrem.fromScene(env, 0.03).texture;
		pmrem.dispose();
	}
	const chiave = new THREE.DirectionalLight(0xfff4ea, 1.6);
	chiave.position.set(-3, 4, 5);
	scene.add(chiave);

	/* ---------- il telefono ---------- */
	const tondo = (w, h, r) => {
		const s = new THREE.Shape();
		const x = -w / 2, y = -h / 2;
		s.moveTo(x + r, y);
		s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false);
		s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false);
		s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false);
		s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
		return s;
	};
	const uvPiane = (geo, w, h) => {
		const p = geo.attributes.position, uv = geo.attributes.uv;
		for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5);
		uv.needsUpdate = true;
		return geo;
	};

	telefono = new THREE.Group();
	telefono.rotation.order = 'YXZ';
	scene.add(telefono);

	// materiali
	const metallo = new THREE.MeshPhysicalMaterial({ color: 0xc8c1b5, metalness: 1, roughness: 0.27, envMapIntensity: 1.05 });
	const vetroNero = new THREE.MeshPhysicalMaterial({ color: 0x060606, metalness: 0, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 0.9 });
	const retro = new THREE.MeshPhysicalMaterial({ color: 0xa65a3c, metalness: 0, roughness: 0.5, clearcoat: 0.7, clearcoatRoughness: 0.35, envMapIntensity: 0.8 });
	const isola = new THREE.MeshPhysicalMaterial({ color: 0x9c5236, metalness: 0, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 0.9 });
	const lente = new THREE.MeshPhysicalMaterial({ color: 0x05060a, metalness: 0.2, roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 1.3 });
	const iride = new THREE.MeshPhysicalMaterial({ color: 0x1b2a4a, metalness: 0.6, roughness: 0.15, iridescence: 1, iridescenceIOR: 1.6, envMapIntensity: 1.2 });

	// corpo: rettangolo arrotondato estruso con smusso → gruppo 0 = facce piane (vetro nero), gruppo 1 = fianchi (metallo)
	const profondita = TEL.d - TEL.bt * 2;
	const corpoGeo = new THREE.ExtrudeGeometry(tondo(TEL.w - TEL.bs * 2, TEL.h - TEL.bs * 2, TEL.r - TEL.bs), {
		depth: profondita, bevelEnabled: true, bevelThickness: TEL.bt, bevelSize: TEL.bs,
		bevelSegments: 10, curveSegments: 36,
	});
	corpoGeo.translate(0, 0, -profondita / 2);
	const corpo = new THREE.Mesh(corpoGeo, [vetroNero, metallo]);
	telefono.add(corpo);

	// schermo: texture canvas 2D, emissiva, sotto un vetro lucido che riflette l'ambiente
	texSchermo = new THREE.CanvasTexture(schermo.canvas);
	texSchermo.colorSpace = THREE.SRGBColorSpace;
	texSchermo.anisotropy = 4;
	const schermoMesh = new THREE.Mesh(
		uvPiane(new THREE.ShapeGeometry(tondo(SCR.w, SCR.h, SCR.r), 24), SCR.w, SCR.h),
		new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: texSchermo, emissiveIntensity: 1, roughness: 0.06, metalness: 0, envMapIntensity: 0.22 }),
	);
	schermoMesh.position.z = TEL.d / 2 + 0.0012;
	telefono.add(schermoMesh);

	// retro in vetro satinato color terracotta
	const retroMesh = new THREE.Mesh(new THREE.ShapeGeometry(tondo(TEL.w - TEL.bs * 2 - 0.006, TEL.h - TEL.bs * 2 - 0.006, TEL.r - TEL.bs - 0.003), 24), retro);
	retroMesh.position.z = -TEL.d / 2 - 0.0012;
	retroMesh.rotation.y = Math.PI;
	telefono.add(retroMesh);

	// isola della fotocamera (dietro, in alto a sinistra guardando il retro → x positiva vista da davanti)
	const IS = { x: 0.155, y: 0.545, s: 0.32 };
	const isolaGeo = new THREE.ExtrudeGeometry(tondo(IS.s - 0.012, IS.s - 0.012, 0.07), {
		depth: 0.006, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 5, curveSegments: 24,
	});
	const isolaMesh = new THREE.Mesh(isolaGeo, isola);
	isolaMesh.position.set(IS.x, IS.y, -TEL.d / 2 - 0.0012);
	isolaMesh.rotation.y = Math.PI;
	telefono.add(isolaMesh);
	const zIsola = -TEL.d / 2 - 0.018;
	const anello = new THREE.CylinderGeometry(0.057, 0.06, 0.018, 48);
	const vetroL = new THREE.CylinderGeometry(0.045, 0.045, 0.02, 48);
	const cuore = new THREE.CylinderGeometry(0.019, 0.019, 0.021, 32);
	[[0.072, 0.072], [0.072, -0.072], [-0.07, 0]].forEach(([dx, dy]) => {
		const g = new THREE.Group();
		g.add(new THREE.Mesh(anello, metallo), new THREE.Mesh(vetroL, lente), new THREE.Mesh(cuore, iride));
		g.rotation.x = Math.PI / 2;
		g.position.set(IS.x + dx, IS.y + dy, zIsola);
		telefono.add(g);
	});
	const flash = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.012, 24), new THREE.MeshStandardMaterial({ color: 0xf4ecd8, roughness: 0.3, emissive: 0x3a3428 }));
	flash.rotation.x = Math.PI / 2;
	flash.position.set(IS.x - 0.07, IS.y + 0.09, zIsola + 0.006);
	telefono.add(flash);

	// tasti laterali: capsule appiattite che sporgono appena dal bordo
	const tasto = (lung, x, y) => {
		const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, lung, 6, 16), metallo);
		m.scale.set(0.62, 1, 1);
		m.position.set(x, y, 0);
		telefono.add(m);
	};
	const bordo = TEL.w / 2 - 0.004;
	tasto(0.045, -bordo, 0.47);   // tasto azione
	tasto(0.1, -bordo, 0.33);     // volume su
	tasto(0.1, -bordo, 0.19);     // volume giù
	tasto(0.16, bordo, 0.27);     // accensione

	/* ---------- ombra morbida sul fondo, dietro il telefono ---------- */
	{
		const c = document.createElement('canvas');
		c.width = 256; c.height = 448;
		const g = c.getContext('2d');
		g.shadowColor = 'rgba(0,0,0,1)';
		g.shadowBlur = 46;
		g.shadowOffsetX = 1000;
		g.fillStyle = '#000';
		const x = -1000 + 64, y = 64, w = 128, h = 320, r = 22;
		g.beginPath();
		g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h);
		g.fill();
		const t = new THREE.CanvasTexture(c);
		matOmbra = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, opacity: 0.32, color: 0x2a1d14 });
		ombra = new THREE.Mesh(new THREE.PlaneGeometry(TEL.w * 2, TEL.h * 1.4 * (448 / 320) / 1.4), matOmbra);
		ombra.renderOrder = -1;
		scene.add(ombra);
	}

	/* ---------- render target e passaggio finale con la scia cromatica ---------- */
	const gl2 = renderer.capabilities.isWebGL2;
	rt = new THREE.WebGLRenderTarget(4, 4, { samples: gl2 ? (software ? 2 : 4) : 0, colorSpace: THREE.SRGBColorSpace });
	postMat = new THREE.ShaderMaterial({
		depthTest: false, depthWrite: false,
		uniforms: {
			tScena: { value: rt.texture },
			uScia: { value: new THREE.Vector2() },
			uForza: { value: 0 },
			uN: { value: campioni },
			uCarta: { value: new THREE.Color('#f3f1ec') },
		},
		vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
		fragmentShader: /* glsl */`
			uniform sampler2D tScena; uniform vec2 uScia; uniform float uForza; uniform int uN; uniform vec3 uCarta;
			varying vec2 vUv;
			void main(){
				vec3 col;
				if (uForza < 0.0015) {
					vec4 c = texture2D(tScena, vUv);
					col = uCarta * (1.0 - c.a) + c.rgb;
				} else {
					// scia: ogni pixel raccoglie ciò che il telefono ha appena attraversato (uScia punta nel verso del moto,
					// quindi la scia resta dietro); il rosso è stirato più del verde, il verde più del blu.
					// Un piccolo rumore per pixel sposta i campioni e fonde le copie in una scia continua.
					float rumore = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
					vec3 somma = vec3(0.0), alfa = vec3(0.0); float pesi = 0.0;
					for (int i = 0; i < 16; i++) {
						if (i >= uN) break;
						float t = (float(i) + rumore) / float(uN);
						float w = 1.0 - t * 0.7;
						vec4 r = texture2D(tScena, vUv + uScia * t);
						vec4 g = texture2D(tScena, vUv + uScia * t * 0.58);
						vec4 b = texture2D(tScena, vUv + uScia * t * 0.2);
						somma += vec3(r.r, g.g, b.b) * w;
						alfa += vec3(r.a, g.a, b.a) * w;
						pesi += w;
					}
					float k = clamp(uForza * 4.5, 0.0, 0.8);
					somma *= k / pesi; alfa *= k / pesi;
					vec3 dietro = uCarta * (1.0 - alfa) + somma;
					// il telefono "presente" resta nitido sopra la sua scia
					vec4 c = texture2D(tScena, vUv);
					col = dietro * (1.0 - c.a) + c.rgb;
				}
				gl_FragColor = vec4(col, 1.0);
				#include <colorspace_fragment>
			}`,
	});
	postScene = new THREE.Scene();
	const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), postMat);
	quad.frustumCulled = false;
	postScene.add(quad);
	postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
}

/* ---------- molle: ω = 2π/0,6 s, smorzamento basso, passo fisso ---------- */
const OMEGA = (2 * Math.PI) / 0.6;
const ZETA = riduci ? 1 : 0.36;
const CHIAVI = ['x', 'y', 'rx', 'ry', 'rz'];
const posa = Object.fromEntries(CHIAVI.map((k) => [k, { x: 0, v: 0, t: 0 }]));
function passo(dt) {
	for (const k of CHIAVI) {
		const m = posa[k];
		m.v += (-OMEGA * OMEGA * (m.x - m.t) - 2 * ZETA * OMEGA * m.v) * dt;
		m.x += m.v * dt;
	}
}

/* ---------- impaginazione: dove sta il telefono e quanto è grande ---------- */
let W = 1, H = 1, stretto = false;
const vista = { mezzaH: 1, mezzaW: 1, cx: 0, cy: 0, fuori: 4 };
function impagina() {
	W = pinEl.clientWidth; H = pinEl.clientHeight;
	stretto = W < 860;
	if (!renderer) return;
	renderer.setSize(W, H, false);
	rt.setSize(Math.round(W * dpr), Math.round(H * dpr));
	camera.aspect = W / H;
	// il telefono occupa il 74% dell'altezza (56% su schermi stretti, e non più del 60% della larghezza)
	const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
	const quota = stretto ? 0.56 : 0.74;
	let d = TEL.h / (quota * 2 * tan);
	d = Math.max(d, TEL.w / (0.6 * 2 * tan * camera.aspect));
	camera.position.set(0, 0, d);
	camera.lookAt(0, 0, 0);
	camera.updateProjectionMatrix();
	vista.mezzaH = d * tan;
	vista.mezzaW = vista.mezzaH * camera.aspect;
	vista.cx = stretto ? 0 : vista.mezzaW * 0.26;
	vista.cy = stretto ? -vista.mezzaH * 0.05 : 0;
	vista.fuori = vista.mezzaW + TEL.h * 0.9;
	if (!avviato) { aggiornaBersagli(0, 0); CHIAVI.forEach((k) => { posa[k].x = posa[k].t; }); }
}

/* ---------- la storia sullo scroll ---------- */
const ENTRA = [0.03, 0.26], ESCE = [0.8, 0.99];
let progresso = 0;
const punt = { x: 0, y: 0, ultimo: -10 };
addEventListener('pointermove', (e) => {
	if (e.pointerType !== 'mouse') return;
	punt.x = (e.clientX / innerWidth) * 2 - 1;
	punt.y = (e.clientY / innerHeight) * 2 - 1;
	punt.ultimo = performance.now() / 1000;
}, { passive: true });

const liscio = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function aggiornaBersagli(p, tempo) {
	const e = liscio(ENTRA[0], ENTRA[1], p);
	const u = liscio(ESCE[0], ESCE[1], p);
	// arrivo: di taglio da destra (schermo rivolto verso la direzione di marcia); prima corre, poi si raddrizza
	const corsa = 1 - Math.pow(1 - liscio(ENTRA[0], ENTRA[0] + (ENTRA[1] - ENTRA[0]) * 0.7, p), 2);
	const gira = liscio(ENTRA[0] + (ENTRA[1] - ENTRA[0]) * 0.35, ENTRA[1], p);
	let x = THREE.MathUtils.lerp(vista.fuori, vista.cx, corsa);
	let y = vista.cy + (1 - e) * -0.16;
	let ry = THREE.MathUtils.lerp(-1.45, 0, gira);
	let rx = (1 - gira) * 0.2;
	let rz = (1 - gira) * -0.3;
	// uscita: ruota mostrando il retro e se ne va a sinistra
	x = THREE.MathUtils.lerp(x, -vista.fuori, u * u);
	ry += u * 2.1;
	rz += u * 0.3;
	y += u * 0.12;
	// al centro: segue il puntatore (o oscilla da solo su touch / con il mouse fermo)
	const centro = e * (1 - u);
	let px = punt.x, py = punt.y;
	if (touch || tempo - punt.ultimo > 3) {
		px = riduci ? 0 : Math.sin(tempo * 0.62) * 0.55;
		py = riduci ? 0 : Math.sin(tempo * 0.47 + 0.8) * 0.35;
	}
	const fuoco = stretto ? 0.7 : 1;
	ry += px * 0.42 * centro * fuoco;
	rx += py * 0.28 * centro * fuoco;
	x += px * 0.07 * centro;
	y -= py * 0.04 * centro;
	Object.assign(posa.x, { t: x }); posa.y.t = y; posa.rx.t = rx; posa.ry.t = ry; posa.rz.t = rz;
}

function schermataDa(p) {
	return p < 0.45 ? 0 : p < 0.63 ? 1 : 2;
}

let avviato = false;
ScrollTrigger.create({
	trigger: sezione,
	pin: pinEl,
	start: 'top top',
	end: () => '+=' + Math.round(innerHeight * 3.6),
	invalidateOnRefresh: true,
	onUpdate: (self) => {
		progresso = self.progress;
		vaiA(schermataDa(progresso));
		// il testo si fa da parte mentre il telefono esce passando sopra la colonna di sinistra
		testoEl.style.opacity = (1 - 0.85 * liscio(0.8, 0.9, progresso)).toFixed(3);
		// la griglia del catalogo scorre un poco mentre è in scena
		const sc = liscio(0.2, 0.45, progresso) * 150;
		if (Math.abs(sc - statoSchermo.scorri) > 0.4) { statoSchermo.scorri = sc; schermoSporco = true; }
	},
});

// il testo a lato entra quando la sezione arriva
gsap.from('.testo > *', {
	y: 28, autoAlpha: 0, duration: 0.9, stagger: 0.08, ease: 'power3.out',
	scrollTrigger: { trigger: sezione, start: 'top 70%', toggleActions: 'play none none reverse' },
});

/* ---------- ciclo unico ---------- */
let visibile = true;
new IntersectionObserver(([e]) => { visibile = e.isIntersecting; }).observe(sezione);
const _a = new THREE.Vector3(), _b = new THREE.Vector3();
const puntiPrima = [new THREE.Vector2(), new THREE.Vector2(), new THREE.Vector2()];
const LOCALI = [new THREE.Vector3(0, 0, 0), new THREE.Vector3(TEL.w / 2, TEL.h * 0.3, 0), new THREE.Vector3(-TEL.w / 2, -TEL.h * 0.3, 0)];
const scia = new THREE.Vector2();
const lento = { somma: 0, n: 0, fatto: false };
let primo = true;

function frame(time, deltaMs) {
	const delta = Math.min(0.1, deltaMs / 1000);
	if (schermoSporco) {
		schermo.disegna(statoSchermo);
		if (texSchermo) texSchermo.needsUpdate = true;
		schermoSporco = false;
	}
	if (!renderer) return;
	aggiornaBersagli(progresso, time);
	let resto = delta;
	while (resto > 1e-6) { const dt = Math.min(1 / 240, resto); passo(dt); resto -= dt; }
	if (!visibile) return;

	telefono.position.set(posa.x.x, posa.y.x, 0);
	telefono.rotation.set(posa.rx.x, posa.ry.x, posa.rz.x);
	telefono.updateMatrixWorld();

	// ombra sul fondo: segue il telefono, si stringe quando è di taglio
	const largo = Math.max(0.08, Math.abs(Math.cos(posa.ry.x)));
	ombra.position.set(posa.x.x + 0.1, posa.y.x - 0.13, -0.75);
	ombra.scale.set(largo, 1, 1);
	ombra.rotation.z = posa.rz.x;
	matOmbra.opacity = 0.3 * Math.pow(largo, 1.5);

	// velocità sullo schermo: il punto del telefono che corre di più decide la scia
	let migliore = 0;
	LOCALI.forEach((l, i) => {
		_a.copy(l).applyMatrix4(telefono.matrixWorld).project(camera);
		const vx = (_a.x - puntiPrima[i].x) * 0.5, vy = (_a.y - puntiPrima[i].y) * 0.5;
		puntiPrima[i].set(_a.x, _a.y);
		const v = Math.hypot(vx, vy) / Math.max(delta, 1 / 240);
		if (v > migliore && delta > 0 && !primo) {
			migliore = v;
			_b.set(vx / delta, vy / delta, 0);
		}
	});
	// inseguimento a tempo (non a fotogrammi): la scia è la stessa a 60 fps e su una macchina lenta
	const segui = 1 - Math.exp(-delta * 16);
	let tx = 0, ty = 0;
	if (!riduci && migliore > 0.05) {
		const lung = Math.min(0.42, migliore * 0.28);
		tx = _b.x * lung / migliore;
		ty = _b.y * lung / migliore;
	}
	scia.x += (tx - scia.x) * segui;
	scia.y += (ty - scia.y) * segui;
	primo = false;
	postMat.uniforms.uScia.value.copy(scia);
	postMat.uniforms.uForza.value = scia.length();
	postMat.uniforms.uN.value = campioni;

	renderer.setRenderTarget(rt);
	renderer.setClearColor(0x000000, 0);
	renderer.clear();
	renderer.render(scene, camera);
	renderer.setRenderTarget(null);
	renderer.render(postScene, postCam);

	// qualità adattiva: se i fotogrammi restano lenti, meno pixel e meno campioni
	lento.somma += deltaMs; lento.n++;
	if (lento.n === 90) {
		if (!lento.fatto && lento.somma / lento.n > 40) {
			lento.fatto = true;
			dpr = 1; campioni = 6;
			renderer.setPixelRatio(1);
			impagina();
		}
		lento.somma = 0; lento.n = 0;
	}
}

impagina();
avviato = true;
addEventListener('resize', impagina);
gsap.ticker.add(frame);
addEventListener('load', () => ScrollTrigger.refresh());
