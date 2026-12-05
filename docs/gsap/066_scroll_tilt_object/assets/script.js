// 066 · Scroll Tilt Object
// Un anello con pietra, tutto procedurale: la rotazione sull'asse X segue lo scroll, quella
// sull'asse Y continua lenta anche da fermi. Il materiale della pietra usa trasmissione,
// dispersione e iridescenza; l'ambiente riflesso è una piccola scena "da studio" generata
// in codice e convertita con PMREMGenerator (nessuna HDR esterna).
import * as THREE from 'three';

const lenis = new Lenis({ lerp: 0.085 });
gsap.ticker.add((t) => lenis.raf(t * 1000));
gsap.ticker.lagSmoothing(0);

const canvas = document.querySelector('.gem-canvas');
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const BG = new THREE.Color('#EDEBE7');
const scene = new THREE.Scene();
scene.background = BG;
const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
camera.position.set(0, 0.2, 8.5);

// ---------- Ambiente da studio generato ----------
function buildEnvironment() {
	const env = new THREE.Scene();
	env.background = new THREE.Color(0x202024);
	const panel = (w, h, intensity, color, pos, look) => {
		const m = new THREE.Mesh(
			new THREE.PlaneGeometry(w, h),
			new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(intensity), side: THREE.DoubleSide }),
		);
		m.position.set(...pos);
		m.lookAt(...look);
		env.add(m);
	};
	panel(6, 2.2, 6, '#ffffff', [0, 5, 0], [0, 0, 0]);       // softbox dall'alto
	panel(1.2, 6, 4, '#ffffff', [-5, 0.5, 1], [0, 0, 0]);    // striscia sinistra
	panel(1.2, 6, 3, '#fff1df', [5, 0.5, -1], [0, 0, 0]);    // striscia destra calda
	panel(8, 3, 1.2, '#dfe8ff', [0, -1, -6], [0, 0, 0]);     // fondo freddo
	panel(3, 3, 2.5, '#ffffff', [0, 1, 6], [0, 0, 0]);       // luce frontale
	// pavimento chiaro come lo sfondo della pagina
	const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshBasicMaterial({ color: BG.clone().multiplyScalar(0.7) }));
	floor.rotation.x = -Math.PI / 2;
	floor.position.y = -4;
	env.add(floor);
	const pmrem = new THREE.PMREMGenerator(renderer);
	const rt = pmrem.fromScene(env, 0.02);
	pmrem.dispose();
	return rt.texture;
}
scene.environment = buildEnvironment();

// ---------- Oggetto ----------
const jewel = new THREE.Group();
scene.add(jewel);

// pietra: taglio a brillante semplificato (profilo ruotato con 12 facce)
const profile = [
	new THREE.Vector2(0.001, -1.0),  // punta del padiglione
	new THREE.Vector2(1.0, 0.0),     // cintura
	new THREE.Vector2(1.0, 0.1),
	new THREE.Vector2(0.6, 0.48),    // corona
	new THREE.Vector2(0.001, 0.48),  // tavola
];
const gemGeo = new THREE.LatheGeometry(profile, 12);
const gemMat = new THREE.MeshPhysicalMaterial({
	color: '#ffffff',
	metalness: 0,
	roughness: 0.02,
	transmission: 1,
	thickness: 1.4,
	ior: 2.1,
	dispersion: 4,
	iridescence: 0.55,
	iridescenceIOR: 1.5,
	attenuationColor: new THREE.Color('#cfe0ff'),
	attenuationDistance: 3,
	specularIntensity: 1,
	envMapIntensity: 1.6,
	flatShading: true,
});
const gem = new THREE.Mesh(gemGeo, gemMat);
gem.scale.setScalar(0.62);
gem.position.y = 1.55;
jewel.add(gem);

// castone: quattro griffe sottili
const gold = new THREE.MeshPhysicalMaterial({
	color: '#d8b57a', metalness: 1, roughness: 0.16, clearcoat: 0.6, clearcoatRoughness: 0.2, envMapIntensity: 1.3,
});
for (let i = 0; i < 4; i++) {
	const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
	const prong = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.42, 4, 10), gold);
	prong.position.set(Math.cos(a) * 0.5, 1.42, Math.sin(a) * 0.5);
	prong.rotation.z = -Math.cos(a) * 0.35;
	prong.rotation.x = Math.sin(a) * 0.35;
	jewel.add(prong);
}

// anello: toro verticale sotto la pietra
const ring = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.11, 48, 160), gold);
ring.position.y = 0.05;
jewel.add(ring);
jewel.position.y = -0.35;

// ombra morbida a terra (texture radiale disegnata su canvas)
const shadowTex = (() => {
	const c = document.createElement('canvas');
	c.width = c.height = 128;
	const g = c.getContext('2d');
	const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
	grd.addColorStop(0, 'rgba(40,36,30,0.55)');
	grd.addColorStop(1, 'rgba(40,36,30,0)');
	g.fillStyle = grd;
	g.fillRect(0, 0, 128, 128);
	return new THREE.CanvasTexture(c);
})();
const shadow = new THREE.Mesh(
	new THREE.PlaneGeometry(3.6, 1.1),
	new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, toneMapped: false }),
);
shadow.rotation.x = -Math.PI / 2;
shadow.position.y = -1.75;
scene.add(shadow);

// ---------- Dimensioni ----------
let mobile = false;
function resize() {
	const w = window.innerWidth;
	const h = window.innerHeight;
	mobile = w < 760;
	renderer.setSize(w, h, false);
	camera.aspect = w / h;
	camera.position.z = mobile ? 14.5 : 8.5;
	camera.updateProjectionMatrix();
}
resize();
window.addEventListener('resize', resize);

// ---------- Scroll e loop ----------
let progress = 0;      // 0..1 su tutta la pagina
let tilt = 0;          // rotazione X smussata
let side = 1;          // lato dello schermo opposto al testo
lenis.on('scroll', ({ progress: p }) => { progress = p || 0; });

gsap.ticker.add((time, deltaMs) => {
	const dt = Math.min(deltaMs, 50) / 1000;

	// inclinazione legata allo scroll: da leggermente rialzata a piegata in avanti
	const targetTilt = -0.15 + progress * Math.PI * 0.62;
	tilt += (targetTilt - tilt) * 0.08;
	jewel.rotation.x = tilt;
	if (!reduce) jewel.rotation.y += dt * 0.35;

	// l'oggetto si sposta dal lato libero: sezioni pari testo a sinistra, dispari a destra
	const section = Math.round(window.scrollY / window.innerHeight);
	side = section % 2 === 0 ? 1 : -1;
	const targetX = mobile ? 0 : side * (section === 0 ? 2.3 : 1.9);
	const targetY = mobile ? 1.5 : -0.2;
	jewel.position.x += (targetX - jewel.position.x) * 0.05;
	jewel.position.y += (targetY - jewel.position.y) * 0.05;
	shadow.position.x = jewel.position.x;
	shadow.position.y = jewel.position.y - 1.4;
	shadow.material.opacity = 1 - Math.min(Math.abs(Math.sin(tilt)) * 0.5, 0.5);

	renderer.render(scene, camera);
});
