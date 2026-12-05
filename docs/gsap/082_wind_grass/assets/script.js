// 082 · Wind Grass
// Prato di decine di migliaia di fili in un solo InstancedMesh. Il vento è rumore che scorre nel vertex shader
// (piega cresce col quadrato dell'altezza), il puntatore schiaccia e apre l'erba vicina con un raggio morbido.
import * as THREE from 'three';

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const isSmall = window.matchMedia('(max-width: 700px)').matches;

const canvas = document.querySelector('.stage');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(isSmall ? 62 : 42, window.innerWidth / window.innerHeight, 0.05, 200);
const CAM_BASE = new THREE.Vector3(0, isSmall ? 3.0 : 2.5, 7.5);

const HORIZON = new THREE.Color('#e4e2cd');
const FOG_NEAR = 12;
const FOG_FAR = 60;

// ---------- Cielo ----------
const sky = new THREE.Mesh(
	new THREE.SphereGeometry(120, 48, 24),
	new THREE.ShaderMaterial({
		side: THREE.BackSide,
		depthWrite: false,
		uniforms: { uTime: { value: 0 } },
		vertexShader: /* glsl */ `
			varying vec3 vDir;
			void main() { vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
		`,
		fragmentShader: /* glsl */ `
			uniform float uTime;
			varying vec3 vDir;
			float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
			float noise(vec2 p) {
				vec2 i = floor(p); vec2 f = fract(p);
				vec2 u = f * f * (3.0 - 2.0 * f);
				return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
			}
			void main() {
				float y = vDir.y;
				vec3 horizon = vec3(0.894, 0.886, 0.804);
				vec3 top = vec3(0.47, 0.64, 0.78);
				vec3 col = mix(horizon, top, smoothstep(-0.02, 0.55, y));
				// nuvole leggere che scorrono
				vec2 p = vDir.xz / max(y, 0.08) * 1.6 + vec2(uTime * 0.02, 0.0);
				float c = noise(p) * 0.6 + noise(p * 2.3) * 0.3 + noise(p * 5.1) * 0.1;
				c = smoothstep(0.55, 0.85, c) * smoothstep(0.06, 0.4, y);
				col = mix(col, vec3(0.97, 0.96, 0.92), c * 0.6);
				// sole
				vec3 sunDir = normalize(vec3(0.6, 0.25, -1.0));
				col += vec3(1.0, 0.93, 0.78) * pow(max(dot(normalize(vDir), sunDir), 0.0), 40.0) * 0.25 * smoothstep(0.0, 0.15, y);
				gl_FragColor = vec4(col, 1.0);
				#include <colorspace_fragment>
			}
		`,
	})
);
scene.add(sky);

// ---------- Terreno ----------
const ground = new THREE.Mesh(
	new THREE.PlaneGeometry(200, 200),
	new THREE.ShaderMaterial({
		uniforms: { uFogColor: { value: HORIZON } },
		vertexShader: /* glsl */ `
			varying float vDist;
			void main() {
				vec4 mv = modelViewMatrix * vec4(position, 1.0);
				vDist = -mv.z;
				gl_Position = projectionMatrix * mv;
			}
		`,
		fragmentShader: /* glsl */ `
			uniform vec3 uFogColor;
			varying float vDist;
			void main() {
				vec3 col = vec3(0.05, 0.1, 0.03);
				float f = smoothstep(${FOG_NEAR.toFixed(1)}, ${FOG_FAR.toFixed(1)}, vDist);
				col = mix(col, uFogColor, f);
				gl_FragColor = vec4(col, 1.0);
				#include <colorspace_fragment>
			}
		`,
	})
);
ground.rotation.x = -Math.PI / 2;
scene.add(ground);

// ---------- Filo d'erba: piano sottile rastremato nello shader ----------
const COUNT = isSmall ? 26000 : 60000;
const blade = new THREE.PlaneGeometry(0.09, 1, 1, 5);
blade.translate(0, 0.5, 0);

const grassUniforms = {
	uTime: { value: 0 },
	uPointer: { value: new THREE.Vector2(999, 999) },
	uPress: { value: 0 },
	uRadius: { value: 2.2 },
	uFogColor: { value: HORIZON },
};

const grassMat = new THREE.ShaderMaterial({
	side: THREE.DoubleSide,
	uniforms: grassUniforms,
	vertexShader: /* glsl */ `
		uniform float uTime;
		uniform vec2 uPointer;
		uniform float uPress;
		uniform float uRadius;
		attribute vec4 aRand;
		varying float vH;
		varying vec4 vRand;
		varying float vDist;
		varying float vCrush;
		float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
		float noise(vec2 p) {
			vec2 i = floor(p); vec2 f = fract(p);
			vec2 u = f * f * (3.0 - 2.0 * f);
			return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
		}
		void main() {
			float h = uv.y;
			vec3 pos = position;
			pos.x *= (1.0 - h * 0.92); // punta sottile
			vec4 world = modelMatrix * instanceMatrix * vec4(pos, 1.0);
			vec3 root = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
			float bladeH = world.y - root.y;

			// vento: un rumore lento per le raffiche, uno veloce per il tremolio
			float gust = noise(root.xz * 0.09 + vec2(uTime * 0.32, uTime * 0.07));
			float flutter = noise(root.xz * 0.7 + vec2(uTime * 1.3, -uTime * 0.6)) - 0.5;
			float bend = (0.25 + gust * 1.1) + flutter * 0.35;
			float k = h * h;
			world.x += bend * k * 0.55 * (0.6 + aRand.w * 0.6);
			world.z -= bend * k * 0.25;
			world.y -= bend * bend * k * 0.1;

			// puntatore: spinge fuori e schiaccia
			vec2 d = root.xz - uPointer;
			float dist = length(d);
			float crush = smoothstep(uRadius, 0.0, dist) * uPress;
			world.xz += normalize(d + 0.0001) * crush * k * 1.1;
			world.y -= crush * bladeH * 0.75;
			vCrush = crush;

			vH = h;
			vRand = aRand;
			vec4 mv = viewMatrix * world;
			vDist = -mv.z;
			gl_Position = projectionMatrix * mv;
		}
	`,
	fragmentShader: /* glsl */ `
		uniform vec3 uFogColor;
		varying float vH;
		varying vec4 vRand;
		varying float vDist;
		varying float vCrush;
		void main() {
			vec3 base = vec3(0.03, 0.08, 0.02);
			vec3 tipA = vec3(0.34, 0.5, 0.14);
			vec3 tipB = vec3(0.6, 0.6, 0.26);
			vec3 tip = mix(tipA, tipB, vRand.z);
			vec3 col = mix(base, tip, smoothstep(0.0, 1.0, pow(vH, 0.8)));
			// luce radente e un filo più chiaro dove l'erba è schiacciata
			col *= 0.65 + vRand.y * 0.5;
			col += vec3(0.16, 0.13, 0.03) * vCrush * vH;
			float f = smoothstep(${FOG_NEAR.toFixed(1)}, ${FOG_FAR.toFixed(1)}, vDist);
			col = mix(col, uFogColor, f);
			gl_FragColor = vec4(col, 1.0);
			#include <colorspace_fragment>
		}
	`,
});

const grass = new THREE.InstancedMesh(blade, grassMat, COUNT);
const aRand = new Float32Array(COUNT * 4);
const m = new THREE.Matrix4();
const q = new THREE.Quaternion();
const sc = new THREE.Vector3();
const p = new THREE.Vector3();
const up = new THREE.Vector3(0, 1, 0);
for (let i = 0; i < COUNT; i++) {
	// distribuzione a cuneo: più fili dove guarda la camera, più fitti vicino
	const depth = Math.pow(Math.random(), 1.7);
	const z = 6.5 - depth * 70;
	const half = 2.5 + (6.5 - z) * 0.62;
	p.set((Math.random() * 2 - 1) * half, 0, z);
	q.setFromAxisAngle(up, Math.random() * Math.PI);
	const height = 0.32 + Math.random() * 0.4 + (Math.random() < 0.08 ? 0.25 : 0);
	sc.set(0.7 + Math.random() * 0.6, height, 1);
	m.compose(p, q, sc);
	grass.setMatrixAt(i, m);
	aRand[i * 4] = Math.random();
	aRand[i * 4 + 1] = Math.random();
	aRand[i * 4 + 2] = Math.random();
	aRand[i * 4 + 3] = Math.random();
}
blade.setAttribute('aRand', new THREE.InstancedBufferAttribute(aRand, 4));
grass.frustumCulled = false;
scene.add(grass);

// ---------- Puntatore sul piano del terreno ----------
const raycaster = new THREE.Raycaster();
const ndc = new THREE.Vector2();
const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const hit = new THREE.Vector3();
const target = new THREE.Vector2(999, 999);
const smooth = new THREE.Vector2(999, 999);
let pressTarget = 0;
let camTilt = { x: 0, y: 0 };

function updatePointer(e) {
	ndc.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
	camTilt.x = ndc.x;
	camTilt.y = ndc.y;
	raycaster.setFromCamera(ndc, camera);
	if (raycaster.ray.intersectPlane(groundPlane, hit)) {
		if (smooth.x > 900) smooth.set(hit.x, hit.z);
		target.set(hit.x, hit.z);
		pressTarget = 1;
	} else {
		pressTarget = 0;
	}
}
canvas.addEventListener('pointermove', (e) => {
	if (e.pointerType === 'mouse' || e.buttons) updatePointer(e);
});
canvas.addEventListener('pointerdown', updatePointer);
canvas.addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') pressTarget = 0; });
canvas.addEventListener('pointerleave', () => { pressTarget = 0; });

// ---------- Ciclo ----------
const clock = new THREE.Clock();
let running = true;
document.addEventListener('visibilitychange', () => { running = !document.hidden; if (running) loop(); });

function loop() {
	if (!running) return;
	requestAnimationFrame(loop);
	const t = reduceMotion ? 3 : clock.getElapsedTime();
	grassUniforms.uTime.value = t;
	sky.material.uniforms.uTime.value = t;

	smooth.lerp(target, 0.14);
	grassUniforms.uPointer.value.copy(smooth);
	grassUniforms.uPress.value += (pressTarget - grassUniforms.uPress.value) * 0.08;

	const drift = reduceMotion ? 0 : Math.sin(t * 0.1) * 0.4;
	camera.position.set(CAM_BASE.x + drift + camTilt.x * 0.3, CAM_BASE.y + camTilt.y * 0.08, CAM_BASE.z);
	camera.lookAt(drift * 0.5, 0.0, -5);
	renderer.render(scene, camera);
}
loop();

window.addEventListener('resize', () => {
	camera.aspect = window.innerWidth / window.innerHeight;
	camera.updateProjectionMatrix();
	renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
	renderer.setSize(window.innerWidth, window.innerHeight);
});
