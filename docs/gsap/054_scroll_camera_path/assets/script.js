// 054 · Scroll Camera Path
// Paesaggio procedurale (dune, monoliti, archi, nebbia) attraversato da una camera
// che scorre su una CatmullRomCurve3. Lo scroll (ScrollTrigger scrub) dà solo il progresso 0..1;
// lo sguardo punta un po' più avanti sulla curva per anticipare le svolte.
import * as THREE from 'three';

gsap.registerPlugin(ScrollTrigger);
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

const lenis = new Lenis({ lerp: 0.08 });
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add(t => lenis.raf(t * 1000));
gsap.ticker.lagSmoothing(0);

// --- Renderer, scena, nebbia
const canvas = document.querySelector('.world');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const SKY = new THREE.Color('#e9d8c4');
const scene = new THREE.Scene();
scene.background = SKY;
scene.fog = new THREE.Fog(SKY, 6, 62);

const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 200);

scene.add(new THREE.HemisphereLight('#fff3e2', '#a0583a', 1.4));
const sun = new THREE.DirectionalLight('#ffd9b0', 2.4);
sun.position.set(-20, 30, -40);
scene.add(sun);

// --- Percorso della camera
const curve = new THREE.CatmullRomCurve3([
	new THREE.Vector3(0, 2.2, 8),
	new THREE.Vector3(1.5, 2.0, -6),
	new THREE.Vector3(-2.5, 2.6, -20),
	new THREE.Vector3(0, 1.8, -34),
	new THREE.Vector3(4, 3.4, -48),
	new THREE.Vector3(1, 4.2, -62),
	new THREE.Vector3(-3, 5.2, -74),
	new THREE.Vector3(-2, 6.2, -86),
], false, 'catmullrom', 0.4);

// --- Dune: piano deformato con rumore a sinusoidi
const ground = new THREE.PlaneGeometry(160, 200, 160, 200);
ground.rotateX(-Math.PI / 2);
const gp = ground.attributes.position;
for (let i = 0; i < gp.count; i++) {
	const x = gp.getX(i), z = gp.getZ(i);
	// lungo il percorso il terreno resta più basso, ai lati sale
	const nearPath = Math.min(Math.abs(x - Math.sin(z * 0.08) * 2) / 18, 1);
	const h = Math.sin(x * 0.12 + z * 0.05) * 1.2 + Math.sin(x * 0.31 - z * 0.17) * 0.5 + Math.cos(z * 0.09) * 0.8;
	gp.setY(i, h * (0.4 + nearPath * 1.6) - 0.6);
}
ground.computeVertexNormals();
ground.translate(0, 0, -40);
const groundMesh = new THREE.Mesh(ground, new THREE.MeshStandardMaterial({ color: '#d9a983', roughness: 1 }));
scene.add(groundMesh);

// --- Monoliti ai lati del percorso
const rand = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
const monoMat = new THREE.MeshStandardMaterial({ color: '#b0583a', roughness: 0.85 });
const monoDark = new THREE.MeshStandardMaterial({ color: '#6e3522', roughness: 0.75 });
const monoGeo = new THREE.BoxGeometry(1, 1, 1);
for (let i = 0; i < 46; i++) {
	const t = i / 46;
	const p = curve.getPointAt(Math.min(t * 0.95, 1));
	const side = i % 2 ? 1 : -1;
	const m = new THREE.Mesh(monoGeo, rand() > 0.7 ? monoDark : monoMat);
	const h = 3 + rand() * 9;
	m.scale.set(0.8 + rand() * 1.6, h, 0.8 + rand() * 1.6);
	m.position.set(p.x + side * (5.5 + rand() * 10), h / 2 - 0.8, p.z - rand() * 4);
	m.rotation.y = rand() * Math.PI;
	scene.add(m);
}

// --- Archi: la camera ci passa dentro
const archMat = new THREE.MeshStandardMaterial({ color: '#f3e6d6', roughness: 0.6 });
[0.22, 0.42, 0.62].forEach((t, i) => {
	const p = curve.getPointAt(t);
	const tan = curve.getTangentAt(t);
	const arch = new THREE.Mesh(new THREE.TorusGeometry(4.2 + i * 0.6, 0.45, 20, 64, Math.PI), archMat);
	arch.position.set(p.x, -0.6, p.z);
	arch.rotation.y = Math.atan2(tan.x, tan.z);
	scene.add(arch);
});

// --- Sole basso sull'orizzonte
const sunDisk = new THREE.Mesh(new THREE.CircleGeometry(9, 64), new THREE.MeshBasicMaterial({ color: '#ff9e6b', fog: false }));
sunDisk.position.set(-10, 14, -150);
scene.add(sunDisk);

// --- Capitoli: compaiono attorno al loro punto del percorso
const chapters = [...document.querySelectorAll('.chapter')].map(el => ({ el, at: +el.dataset.at }));
const bar = document.querySelector('.progress__bar');

let target = 0, progress = 0;
ScrollTrigger.create({
	trigger: '.scroll-space',
	start: 'top top',
	end: 'bottom bottom',
	scrub: true,
	onUpdate: self => { target = self.progress; },
});

function resize() {
	const w = innerWidth, h = innerHeight;
	renderer.setSize(w, h, false);
	camera.aspect = w / h;
	// su schermi verticali allargo il campo visivo
	camera.fov = w < h ? 62 : 50;
	camera.updateProjectionMatrix();
}
resize();
addEventListener('resize', resize);

const smooth = x => { const t = Math.min(Math.max(x, 0), 1); return t * t * (3 - 2 * t); };
const look = new THREE.Vector3();
const sway = new THREE.Vector3();
function tick(time) {
	progress += (target - progress) * (reduceMotion ? 1 : 0.08);
	const p = Math.min(Math.max(progress, 0), 0.999);
	camera.position.copy(curve.getPointAt(p));
	const ahead = Math.min(p + 0.035, 1);
	curve.getPointAt(ahead, look);
	// a fine percorso il punto davanti coincide con la camera: proseguo lungo la tangente
	if (ahead - p < 0.03) look.add(curve.getTangentAt(ahead).multiplyScalar(4));
	// lieve respiro della camera
	if (!reduceMotion) sway.set(Math.sin(time * 0.6) * 0.15, Math.sin(time * 0.9) * 0.1, 0);
	camera.position.add(sway);
	look.y -= 0.25;
	camera.lookAt(look);

	chapters.forEach(({ el, at }) => {
		// entra tra at-0.05 e at, resta fino a at+0.1, esce entro at+0.15 (l'ultimo resta)
		const fadeIn = smooth((p - (at - 0.05)) / 0.05);
		const fadeOut = at > 0.8 ? 1 : 1 - smooth((p - (at + 0.1)) / 0.05);
		const o = Math.min(fadeIn, fadeOut);
		const y = (1 - fadeIn) * 40 - (1 - fadeOut) * 40;
		el.style.opacity = o.toFixed(3);
		el.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0)`;
	});
	bar.style.transform = `scaleY(${p.toFixed(4)})`;

	renderer.render(scene, camera);
}
gsap.ticker.add(time => tick(time));
