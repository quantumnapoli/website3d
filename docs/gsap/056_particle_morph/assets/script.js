// 056 · Particle Morph
// Decine di migliaia di punti con quattro posizioni precalcolate (sfera, toro, onda, parola).
// Lo scroll dà un valore 0..3: il vertex shader mescola le due forme vicine e aggiunge turbolenza
// durante il passaggio. Tutto il lavoro è sulla GPU, il JS aggiorna solo due uniform.
import * as THREE from 'three';

gsap.registerPlugin(ScrollTrigger);
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

const lenis = new Lenis({ lerp: 0.08 });
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add(t => lenis.raf(t * 1000));
gsap.ticker.lagSmoothing(0);

const isSmall = Math.min(innerWidth, innerHeight) < 700;
const COUNT = isSmall ? 18000 : 32000;

const canvas = document.querySelector('.particles');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setClearColor(0x06070b, 1);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
camera.position.set(0, 0, 9);

// --- Forme
function sphere(i, out) {
	// distribuzione uniforme (spirale di Fibonacci) con un po' di spessore
	const y = 1 - (i / (COUNT - 1)) * 2;
	const r = Math.sqrt(1 - y * y);
	const th = i * 2.39996323;
	const R = 2.3 + (Math.random() - 0.5) * 0.12;
	out.set(Math.cos(th) * r * R, y * R, Math.sin(th) * r * R);
}
function torus(i, out) {
	const u = Math.random() * Math.PI * 2, v = Math.random() * Math.PI * 2;
	const R = 2.3, r = 0.75 + (Math.random() - 0.5) * 0.1;
	out.set((R + r * Math.cos(v)) * Math.cos(u), r * Math.sin(v), (R + r * Math.cos(v)) * Math.sin(u));
	out.applyAxisAngle(new THREE.Vector3(1, 0, 0), 1.1);
}
function wave(i, out) {
	const side = Math.ceil(Math.sqrt(COUNT));
	const gx = (i % side) / side - 0.5, gz = Math.floor(i / side) / side - 0.5;
	const x = gx * 9, z = gz * 9;
	out.set(x, Math.sin(x * 1.2) * 0.45 + Math.cos(z * 1.5 + x * 0.4) * 0.35 - 0.4, z);
}
// parola: campiono i pixel di un testo disegnato su canvas
function wordPoints(text) {
	const c = document.createElement('canvas');
	const W = 900, H = 260;
	c.width = W; c.height = H;
	const g = c.getContext('2d');
	g.fillStyle = '#fff';
	g.font = '700 210px ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
	g.textAlign = 'center';
	g.textBaseline = 'middle';
	g.fillText(text, W / 2, H / 2 + 8);
	const data = g.getImageData(0, 0, W, H).data;
	const pts = [];
	for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) if (data[(y * W + x) * 4 + 3] > 128) pts.push([x, y]);
	return { pts, W, H };
}
const word = wordPoints('FORMA');

const posA = new Float32Array(COUNT * 3), posB = new Float32Array(COUNT * 3);
const posC = new Float32Array(COUNT * 3), posD = new Float32Array(COUNT * 3);
const seed = new Float32Array(COUNT);
const v = new THREE.Vector3();
const wordScale = 7.4 / word.W;
for (let i = 0; i < COUNT; i++) {
	sphere(i, v); posA.set([v.x, v.y, v.z], i * 3);
	torus(i, v); posB.set([v.x, v.y, v.z], i * 3);
	wave(i, v); posC.set([v.x, v.y, v.z], i * 3);
	const [px, py] = word.pts[Math.floor(Math.random() * word.pts.length)];
	posD.set([(px - word.W / 2 + Math.random() * 2) * wordScale, -(py - word.H / 2 + Math.random() * 2) * wordScale, (Math.random() - 0.5) * 0.25], i * 3);
	seed[i] = Math.random();
}

const geo = new THREE.BufferGeometry();
geo.setAttribute('position', new THREE.BufferAttribute(posA, 3));
geo.setAttribute('aB', new THREE.BufferAttribute(posB, 3));
geo.setAttribute('aC', new THREE.BufferAttribute(posC, 3));
geo.setAttribute('aD', new THREE.BufferAttribute(posD, 3));
geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));

const uniforms = {
	uMorph: { value: 0 },
	uTime: { value: 0 },
	uSize: { value: 1 },
};

const material = new THREE.ShaderMaterial({
	uniforms,
	transparent: true,
	depthWrite: false,
	blending: THREE.AdditiveBlending,
	vertexShader: /* glsl */ `
		attribute vec3 aB;
		attribute vec3 aC;
		attribute vec3 aD;
		attribute float aSeed;
		uniform float uMorph;
		uniform float uTime;
		uniform float uSize;
		varying float vMix;
		varying float vSeed;

		vec3 shape(float k) {
			if (k < 0.5) return position;
			if (k < 1.5) return aB;
			if (k < 2.5) return aC;
			return aD;
		}
		// campo vorticoso economico (somma di seni sfasati, simile a un curl noise)
		vec3 swirl(vec3 p, float t) {
			return vec3(
				sin(p.y * 1.7 + t) + sin(p.z * 2.3 - t * 0.7),
				sin(p.z * 1.9 + t * 1.1) + sin(p.x * 2.1 + t * 0.5),
				sin(p.x * 1.5 - t * 0.9) + sin(p.y * 2.7 + t)
			);
		}
		void main() {
			float i0 = floor(uMorph);
			float f = uMorph - i0;
			// ogni particella parte con un piccolo ritardo diverso: il cambio di forma "scorre"
			float local = smoothstep(aSeed * 0.35, aSeed * 0.35 + 0.65, f);
			vec3 a = shape(i0), b = shape(min(i0 + 1.0, 3.0));
			vec3 p = mix(a, b, local);
			// turbolenza: massima a metà del passaggio, leggera sempre
			float mid = sin(local * 3.14159);
			p += swirl(p * 0.8 + aSeed * 6.0, uTime * 0.6) * (0.04 + mid * 0.45);
			vMix = uMorph / 3.0;
			vSeed = aSeed;
			vec4 mv = modelViewMatrix * vec4(p, 1.0);
			gl_Position = projectionMatrix * mv;
			gl_PointSize = uSize * (1.5 + aSeed * 2.0) * (9.0 / -mv.z);
		}
	`,
	fragmentShader: /* glsl */ `
		varying float vMix;
		varying float vSeed;
		void main() {
			vec2 c = gl_PointCoord - 0.5;
			float d = length(c);
			if (d > 0.5) discard;
			float a = smoothstep(0.5, 0.0, d);
			vec3 cold = vec3(0.45, 0.62, 1.0);
			vec3 warm = vec3(1.0, 0.55, 0.38);
			vec3 col = mix(cold, warm, clamp(vMix + (vSeed - 0.5) * 0.3, 0.0, 1.0));
			gl_FragColor = vec4(col, a * 0.7);
		}
	`,
});
const points = new THREE.Points(geo, material);
scene.add(points);

function resize() {
	const w = innerWidth, h = innerHeight;
	renderer.setSize(w, h, false);
	camera.aspect = w / h;
	// allontano la camera quanto serve perché la parola (larga ~7.6) entri in larghezza
	const fit = (8.2 / camera.aspect) / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
	camera.position.z = Math.max(9, fit);
	camera.updateProjectionMatrix();
	uniforms.uSize.value = renderer.getPixelRatio() * (camera.position.z / 9) * 0.9;
}
resize();
addEventListener('resize', resize);

// --- Scroll → morph 0..3 (scrub), passo attivo nell'indice laterale
const steps = [...document.querySelectorAll('.step')];
let target = 0;
ScrollTrigger.create({
	trigger: '.sections',
	start: 'top top',
	end: 'bottom bottom',
	scrub: true,
	onUpdate: self => { target = self.progress * 3; },
});

// leggera rotazione col puntatore (su touch resta l'autorotazione)
let px = 0, py = 0;
addEventListener('pointermove', e => {
	if (e.pointerType !== 'mouse') return;
	px = e.clientX / innerWidth - 0.5;
	py = e.clientY / innerHeight - 0.5;
}, { passive: true });

let morph = 0, activeStep = 0;
gsap.ticker.add((time, delta) => {
	morph += (target - morph) * (reduceMotion ? 1 : 0.07);
	uniforms.uMorph.value = morph;
	uniforms.uTime.value = reduceMotion ? 0 : time;
	// la parola deve stare dritta e frontale: riduco la rotazione verso la fine
	const free = 1 - THREE.MathUtils.smoothstep(morph, 2.2, 3);
	points.rotation.y += ((reduceMotion ? 0 : time * 0.15) * free + px * 0.6 - points.rotation.y) * 0.05;
	points.rotation.x += (py * 0.4 * free + (morph > 1.5 && morph < 2.6 ? 0.45 : 0) * free - points.rotation.x) * 0.05;
	const s = Math.round(morph);
	if (s !== activeStep) { steps[activeStep].classList.remove('is-active'); steps[s].classList.add('is-active'); activeStep = s; }
	renderer.render(scene, camera);
});
