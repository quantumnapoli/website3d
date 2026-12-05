// 080 · Underwater Dive
// La camera scende con lo scroll e attraversa una superficie d'acqua animata nel vertex shader.
// Sopra: cielo, riflesso a fresnel e riflesso del sole. Sotto: nebbia blu, caustiche sul fondale,
// raggi di luce e particelle sospese. Il passaggio è coperto da un velo sottile sincronizzato con la quota.
import * as THREE from 'three';

gsap.registerPlugin(ScrollTrigger);

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const isSmall = window.matchMedia('(max-width: 700px)').matches;

// ---------- Smooth scroll (una sola istanza, sincronizzata con il ticker GSAP) ----------
const lenis = new Lenis({ lerp: 0.08, smoothWheel: true });
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add((t) => lenis.raf(t * 1000));
gsap.ticker.lagSmoothing(0);

// ---------- Renderer, scena, camera ----------
const canvas = document.querySelector('.stage');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
const SKY = new THREE.Color('#bcd6dd');
const DEEP = new THREE.Color('#062a3c');
scene.background = SKY.clone();
scene.fog = new THREE.Fog(SKY.clone(), 24, 150);

const camera = new THREE.PerspectiveCamera(isSmall ? 62 : 48, window.innerWidth / window.innerHeight, 0.03, 400);

// Luci
const hemi = new THREE.HemisphereLight('#eaf6fb', '#2b5566', 1.4);
scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff4e0', 2.2);
sun.position.set(-12, 18, -8);
scene.add(sun);

// ---------- Onde: stessa funzione in GLSL per vertex e fragment ----------
const WAVES_GLSL = /* glsl */ `
	float waveH(vec2 p, float t) {
		float h = 0.0;
		h += 0.20 * sin(p.x * 0.42 + t * 0.9);
		h += 0.14 * sin(p.y * 0.55 - t * 1.1 + p.x * 0.18);
		h += 0.07 * sin((p.x + p.y) * 1.25 + t * 1.7);
		h += 0.035 * sin((p.x * 2.3 - p.y * 1.9) + t * 2.6);
		return h;
	}
`;

// ---------- Cielo (sfera a gradiente, visibile solo sopra) ----------
const sky = new THREE.Mesh(
	new THREE.SphereGeometry(190, 32, 16),
	new THREE.ShaderMaterial({
		side: THREE.BackSide,
		depthWrite: false,
		fog: false,
		uniforms: {},
		vertexShader: /* glsl */ `
			varying vec3 vDir;
			void main() {
				vDir = normalize(position);
				gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
			}
		`,
		fragmentShader: /* glsl */ `
			varying vec3 vDir;
			void main() {
				float y = vDir.y;
				vec3 horizon = vec3(0.86, 0.92, 0.93);
				vec3 zenith = vec3(0.38, 0.62, 0.74);
				vec3 col = mix(horizon, zenith, smoothstep(0.0, 0.55, y));
				// alone del sole
				vec3 sunDir = normalize(vec3(-12.0, 18.0, -8.0));
				col += vec3(1.0, 0.92, 0.78) * pow(max(dot(vDir, sunDir), 0.0), 64.0) * 0.6;
				col = mix(vec3(0.05, 0.2, 0.28), col, smoothstep(-0.05, 0.02, y));
				gl_FragColor = vec4(col, 1.0);
				#include <colorspace_fragment>
			}
		`,
	})
);
scene.add(sky);

// ---------- Superficie dell'acqua ----------
const waterUniforms = THREE.UniformsUtils.merge([
	THREE.UniformsLib.fog,
	{ uTime: { value: 0 } },
]);
const water = new THREE.Mesh(
	new THREE.PlaneGeometry(320, 320, isSmall ? 160 : 260, isSmall ? 160 : 260),
	new THREE.ShaderMaterial({
		side: THREE.DoubleSide,
		fog: true,
		uniforms: waterUniforms,
		vertexShader: /* glsl */ `
			uniform float uTime;
			varying vec3 vWorld;
			${WAVES_GLSL}
			#include <fog_pars_vertex>
			void main() {
				vec4 wp = modelMatrix * vec4(position, 1.0);
				wp.y += waveH(wp.xz, uTime);
				vWorld = wp.xyz;
				vec4 mvPosition = viewMatrix * wp;
				gl_Position = projectionMatrix * mvPosition;
				#include <fog_vertex>
			}
		`,
		fragmentShader: /* glsl */ `
			uniform float uTime;
			varying vec3 vWorld;
			${WAVES_GLSL}
			#include <fog_pars_fragment>
			void main() {
				// normale per differenze finite sulla stessa funzione d'onda
				float e = 0.08;
				float hx = waveH(vWorld.xz + vec2(e, 0.0), uTime) - waveH(vWorld.xz - vec2(e, 0.0), uTime);
				float hz = waveH(vWorld.xz + vec2(0.0, e), uTime) - waveH(vWorld.xz - vec2(0.0, e), uTime);
				// micro increspature
				float r = sin(vWorld.x * 2.3 + vWorld.z * 0.9 + uTime * 2.0) * sin(vWorld.z * 2.1 - vWorld.x * 0.6 - uTime * 1.6);
				vec3 n = normalize(vec3(-hx / (2.0 * e) + r * 0.03, 1.0, -hz / (2.0 * e) + r * 0.03));
				vec3 V = normalize(cameraPosition - vWorld);
				vec3 sunDir = normalize(vec3(-12.0, 18.0, -8.0));
				vec3 col;
				if (gl_FrontFacing) {
					// vista dall'alto: acqua profonda + riflesso del cielo a fresnel + sole
					float F = 0.02 + 0.98 * pow(1.0 - max(dot(n, V), 0.0), 5.0);
					vec3 deep = vec3(0.03, 0.2, 0.27);
					vec3 skyc = vec3(0.74, 0.86, 0.9);
					col = mix(deep, skyc, F);
					float crest = smoothstep(0.18, 0.38, vWorld.y);
					col += vec3(0.06, 0.18, 0.18) * crest;
					vec3 Hh = normalize(sunDir + V);
					col += vec3(1.0, 0.95, 0.85) * pow(max(dot(n, Hh), 0.0), 220.0) * 1.6;
				} else {
					// vista da sotto: finestra di Snell luminosa, riflessione totale scura ai lati
					n = -n;
					float up = clamp(-V.y, 0.0, 1.0);
					float window = smoothstep(0.62, 0.9, up + r * 0.04);
					vec3 dark = vec3(0.07, 0.33, 0.41);
					vec3 bright = vec3(0.66, 0.9, 0.92);
					col = mix(dark, bright, window);
					// luccichio mobile della superficie vista da sotto
					float sh = sin(vWorld.x * 3.1 + uTime * 1.4 + sin(vWorld.z * 2.0 + uTime)) * sin(vWorld.z * 2.7 - uTime * 1.2 + sin(vWorld.x * 1.7));
					col += vec3(0.45, 0.75, 0.78) * pow(max(sh, 0.0), 5.0) * 0.35;
				}
				gl_FragColor = vec4(col, 1.0);
				#include <colorspace_fragment>
				#include <fog_fragment>
			}
		`,
	})
);
water.rotation.x = -Math.PI / 2;
scene.add(water);

// ---------- Fondale con caustiche procedurali ----------
const FLOOR_Y = -11;
const floorUniforms = THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uTime: { value: 0 } }]);
const floor = new THREE.Mesh(
	new THREE.PlaneGeometry(160, 160, 120, 120),
	new THREE.ShaderMaterial({
		fog: true,
		uniforms: floorUniforms,
		vertexShader: /* glsl */ `
			varying vec3 vWorld;
			#include <fog_pars_vertex>
			void main() {
				vec4 wp = modelMatrix * vec4(position, 1.0);
				// dune leggere
				wp.y += 0.6 * sin(wp.x * 0.22) * cos(wp.z * 0.18) + 0.25 * sin(wp.x * 0.7 + wp.z * 0.5);
				vWorld = wp.xyz;
				vec4 mvPosition = viewMatrix * wp;
				gl_Position = projectionMatrix * mvPosition;
				#include <fog_vertex>
			}
		`,
		fragmentShader: /* glsl */ `
			uniform float uTime;
			varying vec3 vWorld;
			#include <fog_pars_fragment>
			// caustiche iterative (variante del classico pattern tileable)
			float caustic(vec2 uv, float t) {
				const float TAU = 6.28318530718;
				vec2 p = mod(uv * TAU, TAU) - 250.0;
				vec2 i = p;
				float c = 1.0;
				float inten = 0.005;
				for (int n = 0; n < 4; n++) {
					float tt = t * (1.0 - (3.5 / float(n + 1)));
					i = p + vec2(cos(tt - i.x) + sin(tt + i.y), sin(tt - i.y) + cos(tt + i.x));
					c += 1.0 / length(vec2(p.x / (sin(i.x + tt) / inten), p.y / (cos(i.y + tt) / inten)));
				}
				c /= 4.0;
				c = 1.17 - pow(c, 1.4);
				return pow(abs(c), 8.0);
			}
			void main() {
				vec3 sand = vec3(0.55, 0.6, 0.52);
				float grain = fract(sin(dot(floor(vWorld.xz * 14.0), vec2(12.9898, 78.233))) * 43758.5453);
				sand *= 0.9 + grain * 0.12;
				float c = caustic(vWorld.xz * 0.06, uTime * 0.45);
				vec3 col = sand * 0.42 + vec3(0.7, 0.95, 0.95) * clamp(c, 0.0, 1.0) * 0.9;
				gl_FragColor = vec4(col, 1.0);
				#include <colorspace_fragment>
				#include <fog_fragment>
			}
		`,
	})
);
floor.rotation.x = -Math.PI / 2;
floor.position.y = FLOOR_Y;
scene.add(floor);

// ---------- Oggetti: scoglio che attraversa la superficie, boe, rocce e alghe sul fondo ----------
function rockGeometry(radius, detail, seed, squash = 1) {
	const g = new THREE.IcosahedronGeometry(radius, detail);
	const pos = g.attributes.position;
	const v = new THREE.Vector3();
	for (let i = 0; i < pos.count; i++) {
		v.fromBufferAttribute(pos, i);
		const n = Math.sin(v.x * 1.7 + seed) * Math.cos(v.y * 1.3 + seed * 2.1) * Math.sin(v.z * 1.9 + seed * 0.7);
		v.multiplyScalar(1 + n * 0.28);
		v.y *= squash;
		pos.setXYZ(i, v.x, v.y, v.z);
	}
	g.computeVertexNormals();
	return g;
}

const rockMat = new THREE.MeshStandardMaterial({ color: '#5f6b66', roughness: 0.95, flatShading: true });
const rockDark = new THREE.MeshStandardMaterial({ color: '#3d4a48', roughness: 1, flatShading: true });

// Scoglio principale: metà fuori e metà sotto
const islet = new THREE.Mesh(rockGeometry(5.2, 2, 1.3, 1.5), rockMat);
islet.position.set(7.5, -2.6, -6);
scene.add(islet);
const islet2 = new THREE.Mesh(rockGeometry(2.6, 2, 4.1, 1.7), rockMat);
islet2.position.set(-9, -1.6, -10);
scene.add(islet2);

// Boe galleggianti
const buoyMat = new THREE.MeshStandardMaterial({ color: '#e5533d', roughness: 0.5 });
const buoyWhite = new THREE.MeshStandardMaterial({ color: '#f1eee6', roughness: 0.5 });
const buoys = [];
[[-3.5, 2], [1.8, -1.5], [-6.5, -4]].forEach(([x, z], k) => {
	const g = new THREE.Group();
	const body = new THREE.Mesh(new THREE.SphereGeometry(0.5, 24, 16), k % 2 ? buoyWhite : buoyMat);
	const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.3, 8), buoyWhite);
	pole.position.y = 0.75;
	const cap = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 8), buoyMat);
	cap.position.y = 1.45;
	g.add(body, pole, cap);
	g.position.set(x, 0, z);
	g.userData.phase = k * 1.7;
	scene.add(g);
	buoys.push(g);
});

// Rocce sul fondo
for (let i = 0; i < 22; i++) {
	const r = 0.5 + Math.random() * 1.8;
	const m = new THREE.Mesh(rockGeometry(r, 1, Math.random() * 10, 0.7), i % 3 ? rockDark : rockMat);
	const a = Math.random() * Math.PI * 2;
	const d = 3 + Math.random() * 20;
	m.position.set(Math.cos(a) * d, FLOOR_Y + r * 0.3, Math.sin(a) * d - 4);
	m.rotation.set(Math.random(), Math.random() * 3, Math.random());
	scene.add(m);
}

// Alghe: steli che ondeggiano (piegati nel vertex shader del materiale standard)
const kelpMat = new THREE.MeshStandardMaterial({ color: '#3f7d5c', roughness: 0.8, side: THREE.DoubleSide });
const kelpUniform = { value: 0 };
kelpMat.onBeforeCompile = (shader) => {
	shader.uniforms.uTime = kelpUniform;
	shader.vertexShader = shader.vertexShader
		.replace('#include <common>', '#include <common>\nuniform float uTime;')
		.replace(
			'#include <begin_vertex>',
			`#include <begin_vertex>
			float hh = max(position.y, 0.0);
			float sway = sin(uTime * 0.9 + modelMatrix[3].x * 0.7 + hh * 0.5) * 0.12 * hh * hh * 0.08;
			transformed.x += sway * 8.0;
			transformed.z += cos(uTime * 0.7 + modelMatrix[3].z) * 0.04 * hh * hh * 0.3;`
		);
};
const kelpGeo = new THREE.PlaneGeometry(0.35, 7, 1, 16);
kelpGeo.translate(0, 3.5, 0);
for (let i = 0; i < 46; i++) {
	const k = new THREE.Mesh(kelpGeo, kelpMat);
	const a = Math.random() * Math.PI * 2;
	const d = 5 + Math.random() * 16;
	k.position.set(Math.cos(a) * d, FLOOR_Y - 0.2, Math.sin(a) * d - 8);
	if (k.position.z > 0 && Math.abs(k.position.x) < 6) k.position.z -= 10; // lascia libero il campo della camera
	k.scale.y = 0.5 + Math.random() * 0.8;
	k.rotation.y = Math.random() * Math.PI;
	scene.add(k);
}

// ---------- Raggi di luce sotto la superficie (additivi) ----------
const rayMat = new THREE.ShaderMaterial({
	transparent: true,
	depthWrite: false,
	blending: THREE.AdditiveBlending,
	side: THREE.DoubleSide,
	uniforms: { uTime: { value: 0 }, uUnder: { value: 0 } },
	vertexShader: /* glsl */ `
		varying vec2 vUv;
		void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
	`,
	fragmentShader: /* glsl */ `
		uniform float uTime;
		uniform float uUnder;
		varying vec2 vUv;
		void main() {
			float edge = smoothstep(0.0, 0.5, vUv.x) * smoothstep(1.0, 0.5, vUv.x);
			float fall = pow(vUv.y, 1.6);
			float flick = 0.75 + 0.25 * sin(uTime * 1.3 + vUv.x * 9.0);
			float a = edge * fall * flick * 0.3 * uUnder;
			gl_FragColor = vec4(vec3(0.7, 0.95, 1.0) * a, a);
		}
	`,
});
const rays = new THREE.Group();
for (let i = 0; i < 7; i++) {
	const p = new THREE.Mesh(new THREE.PlaneGeometry(1.6 + Math.random() * 2, 12), rayMat);
	p.position.set(-10 + i * 3.4 + Math.random(), -6.2, -6 + Math.random() * 6);
	p.rotation.set(0, Math.random() * Math.PI, 0.22);
	rays.add(p);
}
scene.add(rays);

// ---------- Particelle in sospensione ----------
const PCOUNT = isSmall ? 900 : 1800;
const pGeo = new THREE.BufferGeometry();
const pPos = new Float32Array(PCOUNT * 3);
const pSeed = new Float32Array(PCOUNT);
for (let i = 0; i < PCOUNT; i++) {
	pPos[i * 3] = (Math.random() - 0.5) * 40;
	pPos[i * 3 + 1] = FLOOR_Y + 0.5 + Math.random() * 10.2;
	pPos[i * 3 + 2] = (Math.random() - 0.5) * 36 - 2;
	pSeed[i] = Math.random();
}
pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
pGeo.setAttribute('aSeed', new THREE.BufferAttribute(pSeed, 1));
const particles = new THREE.Points(
	pGeo,
	new THREE.ShaderMaterial({
		transparent: true,
		depthWrite: false,
		fog: true,
		uniforms: THREE.UniformsUtils.merge([
			THREE.UniformsLib.fog,
			{ uTime: { value: 0 }, uPixel: { value: renderer.getPixelRatio() } },
		]),
		vertexShader: /* glsl */ `
			uniform float uTime;
			uniform float uPixel;
			attribute float aSeed;
			varying float vSeed;
			#include <fog_pars_vertex>
			void main() {
				vec3 p = position;
				p.x += sin(uTime * 0.2 + aSeed * 30.0) * 0.6;
				p.y += sin(uTime * 0.15 + aSeed * 12.0) * 0.4;
				p.z += cos(uTime * 0.18 + aSeed * 21.0) * 0.6;
				vSeed = aSeed;
				vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
				gl_PointSize = (1.2 + aSeed * 2.4) * uPixel * (14.0 / -mvPosition.z);
				gl_Position = projectionMatrix * mvPosition;
				#include <fog_vertex>
			}
		`,
		fragmentShader: /* glsl */ `
			varying float vSeed;
			#include <fog_pars_fragment>
			void main() {
				float d = length(gl_PointCoord - 0.5);
				float a = smoothstep(0.5, 0.0, d) * (0.35 + vSeed * 0.5);
				gl_FragColor = vec4(vec3(0.82, 0.95, 0.96), a);
				#include <fog_fragment>
			}
		`,
	})
);
scene.add(particles);

// ---------- Percorso della camera legato allo scroll ----------
const cam = { y: 5.6, z: 17, lookY: 1.4, lookZ: -4 };
const tl = gsap.timeline({ paused: true, defaults: { ease: 'none' } });
tl.to(cam, { y: 1.1, z: 12, lookY: 0.1, duration: 0.42, ease: 'sine.inOut' })
	.to(cam, { y: -1.4, z: 10.5, lookY: -1.6, duration: 0.14, ease: 'none' })
	.to(cam, { y: -6.4, z: 8, lookY: -9.5, lookZ: -6, duration: 0.44, ease: 'sine.inOut' });

ScrollTrigger.create({
	trigger: '.scroller',
	start: 'top top',
	end: 'bottom bottom',
	scrub: reduceMotion ? true : 0.8,
	animation: tl,
});

// ---------- Bottone Tuffati / Risali ----------
const btn = document.querySelector('.dive');
btn.addEventListener('click', () => {
	const goingDown = !document.body.classList.contains('is-under');
	lenis.scrollTo(goingDown ? lenis.limit : 0, { duration: reduceMotion ? 0.01 : 3.2 });
});

// ---------- Parallasse leggera col puntatore ----------
const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
window.addEventListener('pointermove', (e) => {
	pointer.x = e.clientX / window.innerWidth - 0.5;
	pointer.y = e.clientY / window.innerHeight - 0.5;
});

// ---------- Ciclo di rendering ----------
const veil = document.querySelector('.waterline');
const tmpColor = new THREE.Color();
let wasUnder = false;
const clock = new THREE.Clock();

function waveAt(x, z, t) {
	return 0.2 * Math.sin(x * 0.42 + t * 0.9) + 0.14 * Math.sin(z * 0.55 - t * 1.1 + x * 0.18) + 0.07 * Math.sin((x + z) * 1.25 + t * 1.7) + 0.035 * Math.sin((x * 2.3 - z * 1.9) + t * 2.6);
}

function render() {
	const t = reduceMotion ? 2 : clock.getElapsedTime();
	waterUniforms.uTime.value = t;
	floorUniforms.uTime.value = t;
	kelpUniform.value = t;
	rayMat.uniforms.uTime.value = t;
	particles.material.uniforms.uTime.value = t;

	pointer.sx += (pointer.x - pointer.sx) * 0.05;
	pointer.sy += (pointer.y - pointer.sy) * 0.05;

	camera.position.set(pointer.sx * 1.6, cam.y - pointer.sy * 0.5, cam.z);
	camera.lookAt(pointer.sx * 0.6, cam.lookY, cam.lookZ);

	// Boe che galleggiano sulla stessa onda dello shader
	buoys.forEach((b) => {
		b.position.y = waveAt(b.position.x, b.position.z, t) - 0.12;
		b.rotation.z = Math.sin(t * 1.1 + b.userData.phase) * 0.12;
		b.rotation.x = Math.cos(t * 0.9 + b.userData.phase) * 0.1;
	});

	// Quota rispetto alla superficie locale: guida nebbia, sfondo, velo
	const surf = waveAt(camera.position.x, camera.position.z, t);
	const depth = camera.position.y - surf;
	const u = THREE.MathUtils.smoothstep(-depth, -0.25, 0.25); // 0 sopra, 1 sotto
	tmpColor.copy(SKY).lerp(DEEP, u);
	scene.background.copy(tmpColor);
	scene.fog.color.copy(tmpColor);
	scene.fog.near = THREE.MathUtils.lerp(24, 0.5, u);
	scene.fog.far = THREE.MathUtils.lerp(150, 26, u);
	sky.visible = u < 0.5;
	rayMat.uniforms.uUnder.value = u;
	hemi.intensity = THREE.MathUtils.lerp(1.4, 0.9, u);
	hemi.color.set(u > 0.5 ? '#7fd0dc' : '#eaf6fb');

	veil.style.opacity = Math.max(0, 1 - Math.abs(depth) / 0.55).toFixed(3);

	const under = depth < 0;
	if (under !== wasUnder) {
		wasUnder = under;
		document.body.classList.toggle('is-under', under);
		btn.textContent = under ? 'Risali' : 'Tuffati';
	}

	renderer.render(scene, camera);
}

let running = true;
gsap.ticker.add(() => { if (running) render(); });
document.addEventListener('visibilitychange', () => { running = !document.hidden; });

window.addEventListener('resize', () => {
	camera.aspect = window.innerWidth / window.innerHeight;
	camera.updateProjectionMatrix();
	renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
	renderer.setSize(window.innerWidth, window.innerHeight);
	particles.material.uniforms.uPixel.value = renderer.getPixelRatio();
	ScrollTrigger.refresh();
});
