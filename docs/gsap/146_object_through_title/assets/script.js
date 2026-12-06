// 146 · Object Through Title
// Titolo su due righe fatto di lettere three.js (un piano con texture canvas per lettera), ognuna a una profondità
// propria. Con lo scroll (sezione fissata) il titolo si apre, le lettere si scalano in profondità e una lampada
// costruita al tornio arriva da lontano girando su sé stessa e passa fra le righe: il buffer di profondità la mette
// davanti ad alcune lettere e dietro ad altre. Poi un riquadro tratteggiato le si stringe attorno, si allarga fino a
// riempire lo schermo e diventa la cornice della foto della stessa lampada, che prende il posto del modello.
import * as THREE from 'three';

gsap.registerPlugin(ScrollTrigger);

const riduci = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Lenis: una sola istanza sincronizzata col ticker GSAP ---------- */
const lenis = new Lenis({ lerp: 0.1 });
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add((t) => lenis.raf(t * 1000));
gsap.ticker.lagSmoothing(0);

/* ---------- elementi ---------- */
const sezione = document.querySelector('.through');
const canvas = document.querySelector('.through__scena');
const foto = document.querySelector('.foto');
const fotoImg = foto.querySelector('img');
const rect = document.querySelector('.cornice__r');
const etichetta = document.querySelector('.cornice__k');
const fine = document.querySelector('.through__fine');

/* ---------- renderer ---------- */
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.setClearColor(0x000000, 0);

const scene = new THREE.Scene();
const FOV = 30, CAMZ = 10;
const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 200);
camera.position.set(0, 0, CAMZ);

/* ---------- ambiente da studio: softbox grandi per i riflessi morbidi della plastica lucida ---------- */
{
	const env = new THREE.Scene();
	env.add(new THREE.Mesh(new THREE.BoxGeometry(30, 20, 30), new THREE.MeshBasicMaterial({ color: 0xb9bcb0, side: THREE.BackSide })));
	const box = (w, h, c, pos, rot) => {
		const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c, c, c * 0.96) }));
		m.position.set(...pos); m.rotation.set(...rot); env.add(m);
	};
	box(16, 10, 3.2, [0, 9.9, 0], [Math.PI / 2, 0, 0]);
	box(4, 14, 2.6, [-14.9, 1, 3], [0, Math.PI / 2, 0]);
	box(3, 12, 1.4, [14.9, 0, 4], [0, -Math.PI / 2, 0]);
	box(18, 4, 0.9, [0, 0, 14.9], [0, Math.PI, 0]);
	const pmrem = new THREE.PMREMGenerator(renderer);
	scene.environment = pmrem.fromScene(env, 0.03).texture;
	pmrem.dispose();
}
const chiave = new THREE.DirectionalLight(0xfff2e6, 1.1);
chiave.position.set(-4, 7, 6);
scene.add(chiave, new THREE.HemisphereLight(0xffffff, 0x8e8a7c, 0.45));

/* ---------- la lampada: due profili al tornio ricampionati (curve morbide) ---------- */
const tornio = (pts, n = 120, seg = 128) => {
	const curva = new THREE.SplineCurve(pts.map(([x, y]) => new THREE.Vector2(x, y)));
	return new THREE.LatheGeometry(curva.getSpacedPoints(n).map((v) => new THREE.Vector2(Math.max(0, v.x), v.y)), seg);
};
const plastica = new THREE.MeshPhysicalMaterial({
	color: 0xc8430c, roughness: 0.2, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 1.1,
});
const lampada = new THREE.Group();     // centro di rotazione nel baricentro
const modello = new THREE.Group();     // origine alla base
lampada.add(modello);
modello.position.y = -0.82;
// base e stelo
modello.add(new THREE.Mesh(tornio([
	[0, 0], [0.3, 0], [0.42, 0.003], [0.448, 0.025], [0.45, 0.07], [0.43, 0.105], [0.36, 0.13], [0.26, 0.17],
	[0.18, 0.26], [0.14, 0.38], [0.13, 0.5], [0.15, 0.64], [0.2, 0.75], [0.26, 0.8], [0.0, 0.8],
]), plastica));
// cappello: sotto quasi piatto, bordo arrotondato, cupola con l'apertura in alto
modello.add(new THREE.Mesh(tornio([
	[0, 0.79], [0.4, 0.79], [0.8, 0.795], [1.02, 0.805], [1.1, 0.825], [1.125, 0.87], [1.12, 0.93], [1.09, 1.03],
	[1.0, 1.18], [0.86, 1.32], [0.68, 1.44], [0.5, 1.51], [0.42, 1.535], [0.385, 1.525], [0.36, 1.49], [0.2, 1.475], [0, 1.47],
]), plastica));
// ombra di contatto finta (si vede solo quando la lampada è posata)
const ombraTex = (() => {
	const c = document.createElement('canvas'); c.width = c.height = 256;
	const g = c.getContext('2d');
	const r = g.createRadialGradient(128, 128, 0, 128, 128, 128);
	r.addColorStop(0, 'rgba(60,50,40,.55)'); r.addColorStop(0.4, 'rgba(60,50,40,.2)'); r.addColorStop(1, 'rgba(60,50,40,0)');
	g.fillStyle = r; g.fillRect(0, 0, 256, 256);
	return new THREE.CanvasTexture(c);
})();
const ombra = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.4), new THREE.MeshBasicMaterial({ map: ombraTex, transparent: true, depthWrite: false, opacity: 0, toneMapped: false }));
ombra.rotation.x = -Math.PI / 2;
ombra.position.y = 0.002;
modello.add(ombra);
scene.add(lampada);
const TILT = 0.14;   // inclinazione finale: come la foto, vista appena dall'alto
const PROF = 1.7;    // distanza delle lettere dal piano del titolo (davanti o dietro)

// sagoma a schermo della lampada: proietta un vertice ogni tanto delle due superfici al tornio
const superfici = modello.children.filter((m) => m.geometry.type === 'LatheGeometry');
const vtmp = new THREE.Vector3();
function sagoma(pad) {
	let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
	for (const m of superfici) {
		const a = m.geometry.attributes.position;
		for (let i = 0; i < a.count; i += 5) {
			vtmp.fromBufferAttribute(a, i).applyMatrix4(m.matrixWorld).project(camera);
			const x = (vtmp.x * 0.5 + 0.5) * W, y = (-vtmp.y * 0.5 + 0.5) * H;
			if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
		}
	}
	return { x0: x0 - pad, y0: y0 - pad, x1: x1 + pad, y1: y1 + pad };
}

/* ---------- il titolo: una texture canvas per lettera ---------- */
const RIGHE = ['Luce', 'morbida'];
// chi sta davanti (+1) e chi dietro (−1) al passaggio della lampada
const LATI = [[-1, 1, -1, 1], [1, -1, 1, -1, 1, -1, 1]];
const FS = 320;                          // corpo del testo nelle texture (px)
const FONT = `800 ${FS}px "Inter Display", "Helvetica Neue", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`;
const TRACK = -0.045 * FS;
const PAD = 0.08 * FS;
const BASE = 0.84 * FS;                  // linea di base dentro la texture
const ALT = 1.04 * FS;                   // altezza della texture
const LH = 0.84 * FS;                    // distanza fra le linee di base
const INK = new THREE.Color(0x2b1f18);
const lettere = [];
let larghezze = [];

function creaLettere() {
	const misura = document.createElement('canvas').getContext('2d');
	misura.font = FONT;
	larghezze = RIGHE.map((r) => [...r].reduce((a, ch) => a + misura.measureText(ch).width + TRACK, -TRACK));
	RIGHE.forEach((riga, li) => {
		let x = -larghezze[li] / 2;
		[...riga].forEach((ch, ci) => {
			const w = misura.measureText(ch).width;
			const c = document.createElement('canvas');
			c.width = Math.ceil(w + PAD * 2); c.height = Math.ceil(ALT);
			const g = c.getContext('2d');
			g.font = FONT;
			g.fillStyle = '#fff';
			g.textBaseline = 'alphabetic';
			g.fillText(ch, PAD, BASE);
			const t = new THREE.CanvasTexture(c);
			t.colorSpace = THREE.SRGBColorSpace;
			t.anisotropy = 8;
			const m = new THREE.Mesh(
				new THREE.PlaneGeometry(1, 1),
				new THREE.MeshBasicMaterial({ map: t, color: INK, transparent: true, depthWrite: false, toneMapped: false })
			);
			scene.add(m);
			lettere.push({ m, li, ci, lato: LATI[li][ci], cx: x - PAD + c.width / 2, cw: c.width, ch: c.height });
			x += w + TRACK;
		});
	});
}

/* ---------- scroll ---------- */
const st = { p: 0 };
gsap.to(st, {
	p: 1,
	ease: 'none',
	scrollTrigger: {
		trigger: sezione,
		start: 'top top',
		end: () => '+=' + Math.round(innerHeight * 4.4),
		pin: true,
		scrub: 0.8,
		invalidateOnRefresh: true,
	},
});

/* ---------- impaginazione ---------- */
let W = 1, H = 1, vh = 1, vw = 1, wpp = 1, s = 1, mobile = false;
let R = { x: 0, y: 0, w: 1, h: 1 };            // cornice finale
const meta = { pos: new THREE.Vector3(), scala: 1 }; // lampada sopra la lampada della foto
let scalaVolo = 1;
const percorso = new THREE.CatmullRomCurve3([new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], false, 'centripetal');

function impagina() {
	W = sezione.clientWidth; H = sezione.clientHeight;
	mobile = W < 700;
	renderer.setSize(W, H, false);
	camera.aspect = W / H;
	camera.updateProjectionMatrix();
	vh = 2 * CAMZ * Math.tan(THREE.MathUtils.degToRad(FOV / 2));
	vw = vh * camera.aspect;
	wpp = vh / H;

	// titolo: largo quasi quanto lo schermo, mai più alto di metà schermo
	const larg = Math.max(...larghezze);
	s = Math.min((vw * (mobile ? 0.9 : 0.86)) / larg, (vh * 0.56) / (LH + 0.74 * FS));
	const base2 = -(LH + 0.74 * FS) / 2;
	lettere.forEach((L) => {
		L.sx = L.cw * s; L.sy = L.ch * s;
		L.x0 = L.cx * s;
		const base = (L.li === 0 ? base2 + LH : base2) * s;
		// centro della texture: la linea di base sta a BASE px dal bordo alto
		L.y0 = base + (BASE - L.ch / 2) * s;
	});

	// volo della lampada: da lontano in alto a destra, fra le righe, fino davanti
	scalaVolo = Math.min(1, (vw * 0.5) / 2.25);
	percorso.points[0].set(vw * 0.42, vh * 0.32, -42);
	percorso.points[1].set(vw * 0.16, vh * 0.12, -15);
	percorso.points[2].set(vw * 0.03, vh * 0.0, -2.5);
	percorso.points[3].set(0, -vh * 0.015, 0.25);
	percorso.updateArcLengths();

	// cornice finale e foto: la lampada della foto occupa al più l'80% della larghezza
	const M = mobile ? 12 : 20;
	R = { x: M, y: M, w: W - M * 2, h: H - M * 2 };
	const sc = Math.min(Math.max(R.w / 1120, R.h / 712), (0.8 * R.w) / 445);
	const iw = 1120 * sc, ih = 712 * sc;
	const il = (R.w - iw) / 2, it = (R.h - ih) / 2;
	Object.assign(foto.style, { left: R.x + 'px', top: R.y + 'px', width: R.w + 'px', height: R.h + 'px' });
	Object.assign(fotoImg.style, { width: iw + 'px', height: ih + 'px', left: il + 'px', top: it + 'px' });
	// nella foto (1120×712) la lampada va da x 340 a 785, base a y 530
	const cxPx = R.x + il + 562 * sc;
	const basePx = R.y + it + 530 * sc;
	meta.scala = (445 * sc * wpp) / 2.25;
	meta.pos.set((cxPx - W / 2) * wpp, -(basePx - H / 2) * wpp + 0.82 * meta.scala, 0);
	// taratura sulla sagoma vera (vertici proiettati): stessa larghezza, stesso centro e stessa base della foto
	camera.updateMatrixWorld();
	for (let i = 0; i < 4; i++) {
		lampada.position.copy(meta.pos);
		lampada.scale.setScalar(meta.scala);
		lampada.rotation.set(TILT, 0, 0);
		lampada.updateMatrixWorld(true);
		const b = sagoma(0);
		meta.scala *= (445 * sc) / (b.x1 - b.x0);
		meta.pos.x += (cxPx - (b.x0 + b.x1) / 2) * wpp;
		meta.pos.y -= (basePx - b.y1) * wpp;
	}
}

/* ---------- puntatore: parallasse col mouse, oscillazione automatica su touch ---------- */
const pt = { x: 0, y: 0, tx: 0, ty: 0, mouse: false };
addEventListener('pointermove', (e) => {
	if (e.pointerType !== 'mouse') return;
	pt.mouse = true;
	pt.tx = (e.clientX / innerWidth - 0.5) * 2;
	pt.ty = (e.clientY / innerHeight - 0.5) * 2;
});

let visibile = true;
new IntersectionObserver(([e]) => { visibile = e.isIntersecting; }).observe(sezione);

/* ---------- ciclo ---------- */
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const seg = (p, a, b) => clamp01((p - a) / (b - a));
const lerp = (a, b, t) => a + (b - a) * t;
const eIO = gsap.parseEase('power2.inOut');
const eVolo = gsap.parseEase('power2.out');
const eOut = gsap.parseEase('power3.out');
const v3 = new THREE.Vector3();
const posVolo = new THREE.Vector3();

function bboxSchermo() {
	const b = sagoma(mobile ? 14 : 22);
	return { x: b.x0, y: b.y0, w: b.x1 - b.x0, h: b.y1 - b.y0 };
}

function frame(time) {
	if (!visibile) return;
	const p = st.p;

	// fasi
	const apri = eIO(seg(p, 0.08, 0.4));     // il titolo si apre e prende profondità
	const u = eVolo(seg(p, 0.0, 0.56));     // volo della lampada
	const fuga = eIO(seg(p, 0.56, 0.78));    // le lettere se ne vanno
	const quadro = eOut(seg(p, 0.52, 0.6));  // compare la cornice tratteggiata
	const allarga = eIO(seg(p, 0.6, 0.84));  // la cornice riempie lo schermo, la lampada si posa sulla foto
	const scatto = seg(p, 0.81, 0.89);        // la foto sostituisce il modello

	// lettere
	const gap = vh * (mobile ? 0.06 : 0.085) * apri;
	lettere.forEach((L, i) => {
		const verso = L.li === 0 ? 1 : -1;
		const spread = 1 + apri * 0.07 + fuga * 1.1;
		const ritardo = clamp01(fuga * 1.4 - (L.lato > 0 ? 0 : 0.25));
		// profondità compensata: avvicinata o allontanata, la lettera resta dov'era sullo schermo e della stessa
		// grandezza (il titolo si legge sempre), ma per il buffer di profondità sta davanti o dietro alla lampada
		const zp = L.lato * apri * PROF;
		const f = (CAMZ - zp) / CAMZ;
		L.m.position.set(
			L.x0 * spread * f,
			(L.y0 + verso * (gap + ritardo * vh * 0.35)) * f,
			zp + ritardo * (L.lato > 0 ? 6 : 3)
		);
		L.m.scale.set(L.sx * f, L.sy * f, 1);
		L.m.material.opacity = 1 - seg(ritardo, 0.2, 0.9);
		L.m.visible = L.m.material.opacity > 0.001;
	});

	// lampada: volo lungo il percorso con giri che si smorzano, poi si posa sulla foto
	pt.x += (pt.tx - pt.x) * 0.06;
	pt.y += (pt.ty - pt.y) * 0.06;
	const libero = riduci ? 0 : 1 - allarga;
	const auto = pt.mouse ? 0 : Math.sin(time * 0.9) * 0.35;      // touch: oscillazione automatica
	const autoX = pt.mouse ? 0 : Math.sin(time * 0.6 + 1) * 0.08;
	percorso.getPointAt(u, posVolo);
	posVolo.y += Math.sin(time * 1.1) * 0.05 * libero;
	lampada.position.lerpVectors(posVolo, meta.pos, allarga);
	lampada.scale.setScalar(lerp(scalaVolo, meta.scala, allarga));
	const giro = (1 - u) * 6.6;
	lampada.rotation.set(
		TILT + (1 - u) * 0.9 + (pt.y * 0.3 + autoX) * libero,
		giro + (pt.x * 0.7 + auto) * libero,
		Math.sin(u * Math.PI) * 0.35 * (1 - allarga)
	);
	lampada.updateMatrixWorld(true);
	ombra.material.opacity = seg(allarga, 0.5, 1) * 0.8;

	// cornice tratteggiata: nasce attorno alla lampada e si allarga fino a R
	if (quadro > 0) {
		const b = bboxSchermo();
		const k = allarga;
		const x = lerp(b.x, R.x, k), y = lerp(b.y, R.y, k), w = lerp(b.w, R.w, k), h = lerp(b.h, R.h, k);
		const sc = lerp(0.92, 1, quadro);
		const cx = x + w / 2, cy = y + h / 2;
		rect.setAttribute('x', (cx - (w * sc) / 2).toFixed(1));
		rect.setAttribute('y', (cy - (h * sc) / 2).toFixed(1));
		rect.setAttribute('width', (w * sc).toFixed(1));
		rect.setAttribute('height', (h * sc).toFixed(1));
		rect.style.opacity = String(quadro);
		etichetta.style.opacity = String(quadro);
		etichetta.style.transform = `translate(${(cx - (w * sc) / 2).toFixed(1)}px, ${(cy - (h * sc) / 2 - 18).toFixed(1)}px)`;
		if (k > 0.98) etichetta.style.transform = `translate(${(R.x + 12).toFixed(1)}px, ${(R.y + 14).toFixed(1)}px)`;
	} else {
		rect.style.opacity = '0';
		etichetta.style.opacity = '0';
	}

	// la foto prende il posto del modello
	foto.style.opacity = String(scatto);
	lampada.visible = scatto < 1;

	// didascalia
	const f = seg(p, 0.88, 0.97);
	fine.style.opacity = String(f);
	fine.style.transform = `translateY(${((1 - f) * 16).toFixed(1)}px)`;

	renderer.render(scene, camera);
}

const avvia = () => {
	creaLettere();
	impagina();
	addEventListener('resize', impagina);
	gsap.ticker.add(frame);
	ScrollTrigger.refresh();
};
(document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(avvia);
