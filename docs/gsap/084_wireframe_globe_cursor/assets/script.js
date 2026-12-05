// 084 · Wireframe Globe Cursor
// Globo in wireframe (paralleli, meridiani e punti) trascinabile con inerzia. Il cursore di sistema è sostituito
// da una freccia a pixel "anni '90" ricostruita in voxel 3D, che segue il puntatore nello spazio e si inclina
// con la velocità. I punti del globo vicini al raggio del cursore si accendono.
import * as THREE from 'three';

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const isSmall = window.matchMedia('(max-width: 700px)').matches;

const canvas = document.querySelector('.stage');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.setClearColor(0x000000, 0);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(isSmall ? 50 : 38, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(0, 0, 9);

scene.add(new THREE.AmbientLight('#ffffff', 1.3));
const key = new THREE.DirectionalLight('#ffffff', 2.4);
key.position.set(-3, 4, 6);
scene.add(key);

const INK = new THREE.Color('#17171b');
const ACCENT = new THREE.Color('#e0401c');

// ---------- Globo ----------
const R = isSmall ? 1.75 : 2.35;
const globe = new THREE.Group();
globe.position.y = isSmall ? -0.15 : 0;
scene.add(globe);

// Paralleli e meridiani in un solo LineSegments
const linePts = [];
const SEG = 96;
for (let lat = -75; lat <= 75; lat += 15) {
	const phi = THREE.MathUtils.degToRad(lat);
	const r = Math.cos(phi) * R;
	const y = Math.sin(phi) * R;
	for (let i = 0; i < SEG; i++) {
		const a0 = (i / SEG) * Math.PI * 2;
		const a1 = ((i + 1) / SEG) * Math.PI * 2;
		linePts.push(Math.cos(a0) * r, y, Math.sin(a0) * r, Math.cos(a1) * r, y, Math.sin(a1) * r);
	}
}
for (let lon = 0; lon < 180; lon += 15) {
	const th = THREE.MathUtils.degToRad(lon);
	for (let i = 0; i < SEG; i++) {
		const p0 = (i / SEG) * Math.PI * 2;
		const p1 = ((i + 1) / SEG) * Math.PI * 2;
		linePts.push(
			Math.cos(p0) * Math.cos(th) * R, Math.sin(p0) * R, Math.cos(p0) * Math.sin(th) * R,
			Math.cos(p1) * Math.cos(th) * R, Math.sin(p1) * R, Math.cos(p1) * Math.sin(th) * R
		);
	}
}
const lineGeo = new THREE.BufferGeometry();
lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(linePts, 3));
// le linee sul retro sono più chiare: si calcola la profondità nel vertex shader
const lineMat = new THREE.ShaderMaterial({
	transparent: true,
	depthWrite: false,
	uniforms: { uInk: { value: INK } },
	vertexShader: /* glsl */ `
		varying float vFront;
		void main() {
			vec4 wp = modelMatrix * vec4(position, 1.0);
			vec3 n = normalize(wp.xyz - (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz);
			vFront = dot(n, normalize(cameraPosition - wp.xyz));
			gl_Position = projectionMatrix * viewMatrix * wp;
		}
	`,
	fragmentShader: /* glsl */ `
		uniform vec3 uInk;
		varying float vFront;
		void main() {
			float a = mix(0.14, 0.85, smoothstep(-0.2, 0.25, vFront));
			gl_FragColor = vec4(uInk, a);
			#include <colorspace_fragment>
		}
	`,
});
globe.add(new THREE.LineSegments(lineGeo, lineMat));

// Equatore marcato con un anello solido sottile
const equator = new THREE.Mesh(new THREE.TorusGeometry(R, 0.012, 6, 160), new THREE.MeshBasicMaterial({ color: ACCENT }));
equator.rotation.x = Math.PI / 2;
globe.add(equator);

// Punti su sfera di Fibonacci
const PTS = isSmall ? 900 : 1600;
const ptPos = new Float32Array(PTS * 3);
const ptSeed = new Float32Array(PTS);
for (let i = 0; i < PTS; i++) {
	const y = 1 - (i / (PTS - 1)) * 2;
	const r = Math.sqrt(1 - y * y);
	const th = i * 2.39996323;
	ptPos[i * 3] = Math.cos(th) * r * R * 1.004;
	ptPos[i * 3 + 1] = y * R * 1.004;
	ptPos[i * 3 + 2] = Math.sin(th) * r * R * 1.004;
	ptSeed[i] = Math.random();
}
const ptGeo = new THREE.BufferGeometry();
ptGeo.setAttribute('position', new THREE.BufferAttribute(ptPos, 3));
ptGeo.setAttribute('aSeed', new THREE.BufferAttribute(ptSeed, 1));
const ptMat = new THREE.ShaderMaterial({
	transparent: true,
	depthWrite: false,
	uniforms: {
		uRayO: { value: new THREE.Vector3() },
		uRayD: { value: new THREE.Vector3(0, 0, -1) },
		uInk: { value: INK },
		uAccent: { value: ACCENT },
		uPixel: { value: renderer.getPixelRatio() },
		uTime: { value: 0 },
	},
	vertexShader: /* glsl */ `
		uniform vec3 uRayO;
		uniform vec3 uRayD;
		uniform float uPixel;
		uniform float uTime;
		attribute float aSeed;
		varying float vHot;
		varying float vFront;
		void main() {
			// distanza del punto dal raggio del cursore (in spazio locale del globo)
			vec3 w = position - uRayO;
			float d = length(cross(w, uRayD));
			vHot = smoothstep(0.75, 0.0, d);
			vec4 wp = modelMatrix * vec4(position, 1.0);
			vec3 n = normalize(wp.xyz - (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz);
			vFront = dot(n, normalize(cameraPosition - wp.xyz));
			vec4 mv = viewMatrix * wp;
			float twinkle = 0.8 + 0.2 * sin(uTime * 2.0 + aSeed * 40.0);
			gl_PointSize = (2.2 + vHot * 6.5 * step(0.0, vFront)) * twinkle * uPixel;
			gl_Position = projectionMatrix * mv;
		}
	`,
	fragmentShader: /* glsl */ `
		uniform vec3 uInk;
		uniform vec3 uAccent;
		varying float vHot;
		varying float vFront;
		void main() {
			vec2 c = gl_PointCoord - 0.5;
			// punti quadrati, coerenti con l'estetica a pixel
			if (max(abs(c.x), abs(c.y)) > 0.5) discard;
			float front = smoothstep(-0.2, 0.2, vFront);
			vec3 col = mix(uInk, uAccent, vHot * front);
			float a = mix(0.18, 1.0, front);
			gl_FragColor = vec4(col, a);
			#include <colorspace_fragment>
		}
	`,
});
globe.add(new THREE.Points(ptGeo, ptMat));

// ---------- Cursore a pixel in voxel ----------
// X = bordo nero, O = riempimento bianco (freccia classica 12×19)
const ARROW = [
	'X...........',
	'XX..........',
	'XOX.........',
	'XOOX........',
	'XOOOX.......',
	'XOOOOX......',
	'XOOOOOX.....',
	'XOOOOOOX....',
	'XOOOOOOOX...',
	'XOOOOOOOOX..',
	'XOOOOOOOOOX.',
	'XOOOOOOXXXXX',
	'XOOOXOOX....',
	'XOOXXOOX....',
	'XOX..XOOX...',
	'XX...XOOX...',
	'X.....XOOX..',
	'......XOOX..',
	'.......XX...',
];
const PX = isSmall ? 0.034 : 0.04;
const voxels = [];
ARROW.forEach((row, r) => {
	[...row].forEach((ch, c) => {
		if (ch !== '.') voxels.push({ c, r, ink: ch === 'X' });
	});
});
const voxGeo = new THREE.BoxGeometry(PX * 0.98, PX * 0.98, PX);
const voxMat = new THREE.MeshStandardMaterial({ roughness: 0.55, metalness: 0, flatShading: true });
const cursor3d = new THREE.InstancedMesh(voxGeo, voxMat, voxels.length);
const vm = new THREE.Matrix4();
const WHITE = new THREE.Color('#fbfaf6');
voxels.forEach((v, i) => {
	// i pixel del bordo sono più spessi: la freccia ha un rilievo
	const depth = v.ink ? 2.2 : 1.4;
	vm.makeScale(1, 1, depth);
	vm.setPosition(v.c * PX + PX / 2, -(v.r * PX + PX / 2), (depth * PX) / 2);
	cursor3d.setMatrixAt(i, vm);
	cursor3d.setColorAt(i, v.ink ? INK : WHITE);
});
cursor3d.instanceMatrix.needsUpdate = true;
const cursorRig = new THREE.Group();
cursorRig.add(cursor3d);
scene.add(cursorRig);

// ---------- Input ----------
const raycaster = new THREE.Raycaster();
const ndc = new THREE.Vector2();
const cursorPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -2.6); // piano z = 2.6, davanti al globo
const hit = new THREE.Vector3();
const cursorTarget = new THREE.Vector3(0.8, 0.4, 2.6);
const cursorPos = cursorTarget.clone();
const cursorVel = new THREE.Vector3();
let hasPointer = false;
let lastPointerTime = -10;

const spin = { x: 0.35, y: 0, vx: 0, vy: 0.0025 };
let drag = null;

function setFromClient(x, y) {
	ndc.set((x / window.innerWidth) * 2 - 1, -(y / window.innerHeight) * 2 + 1);
	raycaster.setFromCamera(ndc, camera);
	if (raycaster.ray.intersectPlane(cursorPlane, hit)) cursorTarget.copy(hit);
	hasPointer = true;
	lastPointerTime = performance.now() / 1000;
}

canvas.addEventListener('pointermove', (e) => {
	setFromClient(e.clientX, e.clientY);
	if (drag) {
		const dx = e.clientX - drag.x;
		const dy = e.clientY - drag.y;
		const k = isSmall ? 0.009 : 0.006;
		spin.vy = dx * k;
		spin.vx = dy * k;
		spin.y += spin.vy;
		spin.x += spin.vx;
		drag = { x: e.clientX, y: e.clientY };
	}
});
canvas.addEventListener('pointerdown', (e) => {
	canvas.setPointerCapture(e.pointerId);
	setFromClient(e.clientX, e.clientY);
	drag = { x: e.clientX, y: e.clientY };
});
const endDrag = (e) => {
	drag = null;
	if (e && e.pointerType !== 'mouse') hasPointer = false; // su touch il cursore torna a vagare
};
canvas.addEventListener('pointerup', endDrag);
canvas.addEventListener('pointercancel', endDrag);
canvas.addEventListener('pointerleave', () => { if (!drag) hasPointer = false; });

// ---------- Readout ----------
const latEl = document.querySelector('.lat');
const lonEl = document.querySelector('.lon');
const velEl = document.querySelector('.vel');
const fmt = (v, int) => (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(1).padStart(int + 2, '0');

// ---------- Ciclo ----------
const clock = new THREE.Clock();
const inv = new THREE.Matrix4();
const localO = new THREE.Vector3();
const localD = new THREE.Vector3();
let running = true;
document.addEventListener('visibilitychange', () => { running = !document.hidden; if (running) loop(); });

function loop() {
	if (!running) return;
	requestAnimationFrame(loop);
	const t = clock.getElapsedTime();

	// inerzia del globo, con una lenta rotazione di base
	if (!drag) {
		spin.vx *= 0.94;
		spin.vy = spin.vy * 0.95 + (reduceMotion ? 0 : 0.0025) * 0.05;
		spin.x += spin.vx;
		spin.y += spin.vy;
	}
	spin.x = THREE.MathUtils.clamp(spin.x, -1.2, 1.2);
	globe.rotation.set(spin.x, spin.y, 0);

	// senza puntatore (touch a riposo, anteprima) il cursore vaga attorno al globo
	if (!hasPointer || performance.now() / 1000 - lastPointerTime > 4) {
		if (!drag) {
			const a = t * 0.45;
			cursorTarget.set(Math.cos(a) * R * 0.9 + 0.2, Math.sin(a * 1.3) * R * 0.55 + 0.25, 2.6);
		}
	}
	const prev = cursorPos.clone();
	cursorPos.lerp(cursorTarget, reduceMotion ? 1 : 0.22);
	cursorVel.subVectors(cursorPos, prev);

	cursorRig.position.copy(cursorPos);
	// rotazione di base per mostrare lo spessore dei voxel + inclinazione con la velocità
	cursorRig.rotation.y = -0.45 + Math.sin(t * 0.8) * 0.12 + cursorVel.x * 6;
	cursorRig.rotation.x = 0.12 - cursorVel.y * 6;
	cursorRig.rotation.z = -cursorVel.x * 2.5;
	const s = drag ? 0.86 : 1;
	cursorRig.scale.lerp(new THREE.Vector3(s, s, s), 0.2);

	// raggio dalla camera verso il cursore, portato nello spazio locale del globo
	globe.updateMatrixWorld();
	inv.copy(globe.matrixWorld).invert();
	localO.copy(camera.position).applyMatrix4(inv);
	localD.copy(cursorPos).applyMatrix4(inv).sub(localO).normalize();
	ptMat.uniforms.uRayO.value.copy(localO);
	ptMat.uniforms.uRayD.value.copy(localD);
	ptMat.uniforms.uTime.value = t;

	// readout: latitudine/longitudine della vista
	const lat = THREE.MathUtils.radToDeg(spin.x);
	const lon = ((THREE.MathUtils.radToDeg(-spin.y) % 360) + 540) % 360 - 180;
	latEl.textContent = fmt(lat, 2);
	lonEl.textContent = fmt(lon, 3);
	velEl.textContent = Math.min(9.99, Math.hypot(spin.vx, spin.vy) * 100).toFixed(2);

	renderer.render(scene, camera);
}
loop();

window.addEventListener('resize', () => {
	camera.aspect = window.innerWidth / window.innerHeight;
	camera.updateProjectionMatrix();
	renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
	renderer.setSize(window.innerWidth, window.innerHeight);
	ptMat.uniforms.uPixel.value = renderer.getPixelRatio();
});
