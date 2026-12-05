// 081 · Ripple Reflection
// Riflesso planare scritto a mano: la scena viene renderizzata specchiata (scale.y = -1) su un render target,
// poi l'acqua la campiona in coordinate schermo. Una simulazione di onde (heightfield ping-pong su GPU)
// mossa dal puntatore deforma il riflesso e accende i riflessi del sole sulle creste.
import * as THREE from 'three';

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const isSmall = window.matchMedia('(max-width: 700px)').matches;

const canvas = document.querySelector('.stage');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
const DPR = Math.min(window.devicePixelRatio, 2);
renderer.setPixelRatio(DPR);
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(isSmall ? 58 : 40, window.innerWidth / window.innerHeight, 0.1, 200);
const CAM_BASE = isSmall ? new THREE.Vector3(0, 2.6, 13) : new THREE.Vector3(0, 2.1, 11.5);
camera.position.copy(CAM_BASE);

// ---------- Mondo da riflettere (tutto in un gruppo, così si specchia con una sola scala) ----------
const world = new THREE.Group();
scene.add(world);

// Cielo al tramonto: sfera a gradiente (DoubleSide perché nel passaggio specchiato l'avvolgimento si inverte)
const sky = new THREE.Mesh(
	new THREE.SphereGeometry(80, 48, 24),
	new THREE.ShaderMaterial({
		side: THREE.DoubleSide,
		depthWrite: false,
		vertexShader: /* glsl */ `
			varying vec3 vDir;
			void main() { vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
		`,
		fragmentShader: /* glsl */ `
			varying vec3 vDir;
			void main() {
				float y = vDir.y;
				vec3 horizon = vec3(0.97, 0.78, 0.63);
				vec3 mid = vec3(0.78, 0.55, 0.58);
				vec3 top = vec3(0.17, 0.21, 0.33);
				vec3 col = mix(horizon, mid, smoothstep(0.0, 0.18, y));
				col = mix(col, top, smoothstep(0.16, 0.7, y));
				// sole basso
				vec3 sunDir = normalize(vec3(-0.55, 0.09, -1.0));
				float s = max(dot(normalize(vDir), sunDir), 0.0);
				col += vec3(1.0, 0.86, 0.66) * (pow(s, 900.0) * 1.4 + pow(s, 24.0) * 0.25);
				gl_FragColor = vec4(col, 1.0);
				#include <colorspace_fragment>
			}
		`,
	})
);
world.add(sky);

// Luci (anche loro nel gruppo, così il riflesso è coerente)
const hemi = new THREE.HemisphereLight('#f6d9c4', '#30364d', 1.3);
world.add(hemi);
const sun = new THREE.DirectionalLight('#ffd6ad', 2.6);
sun.position.set(-6, 3, -9);
world.add(sun);
const fill = new THREE.DirectionalLight('#9fb4e0', 0.6);
fill.position.set(6, 4, 8);
world.add(fill);

const mat = (color, rough = 0.7) => new THREE.MeshStandardMaterial({ color, roughness: rough, side: THREE.DoubleSide });

// Sculture: arco, sfera, pila di pietre, colonna sottile, cilindro basso
const arch = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.32, 32, 96, Math.PI), mat('#efe6da', 0.55));
arch.position.set(-2.4, 0, -3.2);
arch.rotation.y = 0.35;
world.add(arch);

const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.85, 64, 32), mat('#c8664a', 0.45));
sphere.position.set(1.2, 0.85, -1.4);
world.add(sphere);

const stones = new THREE.Group();
[[1.0, 0.36], [0.78, 0.3], [0.55, 0.26], [0.34, 0.2]].forEach(([r, h], i, arr) => {
	const g = new THREE.SphereGeometry(r, 40, 20);
	g.scale(1, h / r, 1);
	const m = new THREE.Mesh(g, mat(i % 2 ? '#3b3f52' : '#56596b', 0.85));
	m.position.y = arr.slice(0, i).reduce((acc, [, hh]) => acc + hh * 1.7, h * 0.85);
	m.rotation.y = i * 0.8;
	stones.add(m);
});
stones.position.set(3.6, 0, -4.2);
world.add(stones);

const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 4.2, 32), mat('#efe6da', 0.6));
pillar.position.set(-0.4, 2.1, -6.5);
world.add(pillar);

const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.26, 64), mat('#a9a2b8', 0.6));
disc.position.set(-4.6, 0.13, -0.6);
world.add(disc);

// ---------- Simulazione delle onde (ping-pong su render target) ----------
const SIM = isSmall ? 256 : 384;
const SIM_SIZE = 34; // metri coperti dalla simulazione
const SIM_CENTER = new THREE.Vector2(0, -3);
const rtOpts = {
	type: THREE.HalfFloatType,
	format: THREE.RGBAFormat,
	minFilter: THREE.LinearFilter,
	magFilter: THREE.LinearFilter,
	depthBuffer: false,
	stencilBuffer: false,
};
let simA = new THREE.WebGLRenderTarget(SIM, SIM, rtOpts);
let simB = new THREE.WebGLRenderTarget(SIM, SIM, rtOpts);

const simScene = new THREE.Scene();
const simCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const simMat = new THREE.ShaderMaterial({
	uniforms: {
		uPrev: { value: null },
		uTexel: { value: new THREE.Vector2(1 / SIM, 1 / SIM) },
		uDrop: { value: new THREE.Vector2(-1, -1) },
		uDropRadius: { value: 0.02 },
		uDropStrength: { value: 0 },
	},
	vertexShader: /* glsl */ `
		varying vec2 vUv;
		void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
	`,
	fragmentShader: /* glsl */ `
		precision highp float;
		uniform sampler2D uPrev;
		uniform vec2 uTexel;
		uniform vec2 uDrop;
		uniform float uDropRadius;
		uniform float uDropStrength;
		varying vec2 vUv;
		void main() {
			vec4 d = texture2D(uPrev, vUv);
			float avg = (
				texture2D(uPrev, vUv + vec2(uTexel.x, 0.0)).r +
				texture2D(uPrev, vUv - vec2(uTexel.x, 0.0)).r +
				texture2D(uPrev, vUv + vec2(0.0, uTexel.y)).r +
				texture2D(uPrev, vUv - vec2(0.0, uTexel.y)).r
			) * 0.25;
			// r = altezza, g = velocità
			d.g += (avg - d.r) * 2.0;
			d.g *= 0.992;
			d.r += d.g;
			d.r *= 0.997;
			// goccia morbida
			float dist = length(vUv - uDrop);
			float drop = max(0.0, 1.0 - dist / uDropRadius);
			drop = 0.5 - cos(drop * 3.14159265) * 0.5;
			d.r += drop * uDropStrength;
			// bordo assorbente
			float edge = smoothstep(0.0, 0.04, vUv.x) * smoothstep(1.0, 0.96, vUv.x) * smoothstep(0.0, 0.04, vUv.y) * smoothstep(1.0, 0.96, vUv.y);
			d.rg *= mix(0.9, 1.0, edge);
			gl_FragColor = d;
		}
	`,
});
simScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), simMat));

function simStep() {
	simMat.uniforms.uPrev.value = simA.texture;
	renderer.setRenderTarget(simB);
	renderer.render(simScene, simCam);
	const t = simA; simA = simB; simB = t;
	simMat.uniforms.uDropStrength.value = 0; // la goccia vale un solo passo
}

// ---------- Render target del riflesso ----------
const REFL_SCALE = 0.75;
const reflRT = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, colorSpace: THREE.LinearSRGBColorSpace });
function sizeReflection() {
	reflRT.setSize(Math.floor(window.innerWidth * DPR * REFL_SCALE), Math.floor(window.innerHeight * DPR * REFL_SCALE));
}
sizeReflection();

// ---------- Acqua ----------
const water = new THREE.Mesh(
	new THREE.PlaneGeometry(160, 160, 1, 1),
	new THREE.ShaderMaterial({
		uniforms: {
			uReflect: { value: reflRT.texture },
			uSim: { value: null },
			uTexel: { value: new THREE.Vector2(1 / SIM, 1 / SIM) },
			uSimCenter: { value: SIM_CENTER },
			uSimSize: { value: SIM_SIZE },
			uResolution: { value: new THREE.Vector2() },
			uTime: { value: 0 },
		},
		vertexShader: /* glsl */ `
			varying vec3 vWorld;
			void main() {
				vec4 wp = modelMatrix * vec4(position, 1.0);
				vWorld = wp.xyz;
				gl_Position = projectionMatrix * viewMatrix * wp;
			}
		`,
		fragmentShader: /* glsl */ `
			uniform sampler2D uReflect;
			uniform sampler2D uSim;
			uniform vec2 uTexel;
			uniform vec2 uSimCenter;
			uniform float uSimSize;
			uniform vec2 uResolution;
			uniform float uTime;
			varying vec3 vWorld;
			void main() {
				vec2 suv = (vWorld.xz - uSimCenter) / uSimSize + 0.5;
				suv.y = 1.0 - suv.y;
				float inside = step(0.0, suv.x) * step(suv.x, 1.0) * step(0.0, suv.y) * step(suv.y, 1.0);
				float hL = texture2D(uSim, suv - vec2(uTexel.x, 0.0)).r;
				float hR = texture2D(uSim, suv + vec2(uTexel.x, 0.0)).r;
				float hD = texture2D(uSim, suv - vec2(0.0, uTexel.y)).r;
				float hU = texture2D(uSim, suv + vec2(0.0, uTexel.y)).r;
				vec2 grad = vec2(hR - hL, hU - hD) * inside;
				// increspatura di fondo leggerissima, sempre viva
				float t = uTime;
				grad += vec2(sin(vWorld.x * 1.3 + t * 0.7 + vWorld.z * 0.4), cos(vWorld.z * 1.7 - t * 0.6)) * 0.0025;
				vec3 n = normalize(vec3(-grad.x * 6.0, 1.0, grad.y * 6.0));

				vec2 screen = gl_FragCoord.xy / uResolution;
				vec2 ruv = screen + grad * vec2(1.0, -1.0) * 1.4;
				vec3 refl = texture2D(uReflect, ruv).rgb;

				vec3 V = normalize(cameraPosition - vWorld);
				float F = 0.35 + 0.65 * pow(1.0 - max(dot(n, V), 0.0), 4.0);
				vec3 deep = vec3(0.07, 0.09, 0.16);
				vec3 col = mix(deep, refl * 0.92, F);

				// riflessi del sole sulle creste
				vec3 sunDir = normalize(vec3(-6.0, 3.0, -9.0));
				vec3 H = normalize(sunDir + V);
				col += vec3(1.0, 0.85, 0.65) * pow(max(dot(n, H), 0.0), 380.0) * 2.2;
				// creste chiare
				col += vec3(0.95, 0.85, 0.8) * smoothstep(0.012, 0.05, length(grad)) * 0.12;
				gl_FragColor = vec4(col, 1.0);
				#include <colorspace_fragment>
			}
		`,
	})
);
water.rotation.x = -Math.PI / 2;
scene.add(water);

function sizeAll() {
	const w = window.innerWidth;
	const h = window.innerHeight;
	camera.aspect = w / h;
	camera.updateProjectionMatrix();
	renderer.setSize(w, h);
	water.material.uniforms.uResolution.value.set(w * DPR, h * DPR);
	sizeReflection();
}
sizeAll();
window.addEventListener('resize', sizeAll);

// ---------- Puntatore: raggio sul piano dell'acqua ----------
const raycaster = new THREE.Raycaster();
const ndc = new THREE.Vector2();
const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const hit = new THREE.Vector3();
const pointer = { x: 0, y: 0, active: false, moved: false, last: null };

function worldToSimUv(p) {
	return new THREE.Vector2((p.x - SIM_CENTER.x) / SIM_SIZE + 0.5, 1 - ((p.z - SIM_CENTER.y) / SIM_SIZE + 0.5));
}
function pointerToSim(clientX, clientY) {
	ndc.set((clientX / window.innerWidth) * 2 - 1, -(clientY / window.innerHeight) * 2 + 1);
	raycaster.setFromCamera(ndc, camera);
	if (!raycaster.ray.intersectPlane(plane, hit)) return null;
	return worldToSimUv(hit);
}

let pendingDrops = [];
function queueDrop(uv, radius, strength) {
	if (!uv || uv.x < 0 || uv.x > 1 || uv.y < 0 || uv.y > 1) return;
	pendingDrops.push({ uv, radius, strength });
}

let lastInteraction = -10;
canvas.addEventListener('pointermove', (e) => {
	pointer.x = e.clientX;
	pointer.y = e.clientY;
	const uv = pointerToSim(e.clientX, e.clientY);
	if (uv && pointer.last) {
		// scia: più gocce lungo il tratto percorso
		const dist = uv.distanceTo(pointer.last);
		const steps = Math.min(6, Math.ceil(dist / 0.006));
		for (let i = 1; i <= steps; i++) {
			const p = pointer.last.clone().lerp(uv, i / steps);
			queueDrop(p, 0.012, Math.min(0.03, 0.006 + dist * 0.4));
		}
	}
	pointer.last = uv;
	lastInteraction = performance.now() / 1000;
});
canvas.addEventListener('pointerleave', () => { pointer.last = null; });
canvas.addEventListener('pointerdown', (e) => {
	const uv = pointerToSim(e.clientX, e.clientY);
	queueDrop(uv, 0.03, 0.35);
	pointer.last = uv;
	lastInteraction = performance.now() / 1000;
});
canvas.addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') pointer.last = null; });

// ---------- Ciclo ----------
const clock = new THREE.Clock();
let nextAuto = 0.4;
let running = true;
document.addEventListener('visibilitychange', () => { running = !document.hidden; if (running) loop(); });

function loop() {
	if (!running) return;
	requestAnimationFrame(loop);
	const t = clock.getElapsedTime();

	// gocce automatiche quando nessuno tocca l'acqua (anche per mobile e anteprime)
	if (!reduceMotion && t - lastInteraction > 2.5 && t > nextAuto) {
		const p = new THREE.Vector3((Math.random() - 0.5) * 12, 0, -6 + Math.random() * 9);
		queueDrop(worldToSimUv(p), 0.018 + Math.random() * 0.015, 0.12 + Math.random() * 0.12);
		nextAuto = t + 0.9 + Math.random() * 1.4;
	}

	// due passi di simulazione per frame; le gocce in coda si applicano al primo
	for (let s = 0; s < 2; s++) {
		const d = pendingDrops.shift();
		if (d) {
			simMat.uniforms.uDrop.value.copy(d.uv);
			simMat.uniforms.uDropRadius.value = d.radius;
			simMat.uniforms.uDropStrength.value = d.strength;
		}
		simStep();
	}
	// se restano molte gocce (movimento rapido), applicale con passi extra limitati
	let extra = 0;
	while (pendingDrops.length && extra < 4) {
		const d = pendingDrops.shift();
		simMat.uniforms.uDrop.value.copy(d.uv);
		simMat.uniforms.uDropRadius.value = d.radius;
		simMat.uniforms.uDropStrength.value = d.strength;
		simStep();
		extra++;
	}
	pendingDrops.length = 0;

	// leggero respiro della camera e delle sculture
	if (!reduceMotion) {
		camera.position.x = CAM_BASE.x + Math.sin(t * 0.12) * 0.5;
		camera.position.y = CAM_BASE.y + Math.sin(t * 0.17) * 0.12;
		sphere.position.y = 0.85 + Math.sin(t * 0.8) * 0.05;
		stones.rotation.y = Math.sin(t * 0.2) * 0.15;
	}
	camera.lookAt(0, 1.1, -3);

	// 1) riflesso: mondo specchiato sull'asse Y, acqua nascosta, tagliato sotto il pelo dell'acqua
	water.visible = false;
	world.scale.y = -1;
	renderer.clippingPlanes = [new THREE.Plane(new THREE.Vector3(0, -1, 0), 0.02)];
	renderer.setRenderTarget(reflRT);
	renderer.render(scene, camera);
	renderer.clippingPlanes = [];
	world.scale.y = 1;
	water.visible = true;

	// 2) scena finale
	water.material.uniforms.uSim.value = simA.texture;
	water.material.uniforms.uTime.value = t;
	renderer.setRenderTarget(null);
	renderer.render(scene, camera);
}
loop();
