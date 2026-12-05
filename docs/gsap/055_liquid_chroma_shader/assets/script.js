// 055 · Liquid Chroma Shader
// Shader a tutto schermo: domain warping (fbm dentro fbm) colorato con una palette iridescente.
// Il puntatore "tira" il liquido verso di sé con inerzia; da fermo il liquido continua a muoversi.
import * as THREE from 'three';

const canvas = document.querySelector('.stage__canvas');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

const renderer = new THREE.WebGLRenderer({ canvas, antialias: false });
// lo shader è a frammenti pesante: densità limitata a 1.5
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));

const scene = new THREE.Scene();
const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

const uniforms = {
	uTime: { value: 0 },
	uRes: { value: new THREE.Vector2(1, 1) },
	uMouse: { value: new THREE.Vector2(0.5, 0.5) },
	uVel: { value: 0 },
};

const material = new THREE.ShaderMaterial({
	uniforms,
	vertexShader: /* glsl */ `
		varying vec2 vUv;
		void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
	`,
	fragmentShader: /* glsl */ `
		precision highp float;
		uniform float uTime;
		uniform vec2 uRes;
		uniform vec2 uMouse;
		uniform float uVel;
		varying vec2 vUv;

		float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
		float noise(vec2 p) {
			vec2 i = floor(p), f = fract(p);
			vec2 u = f * f * (3.0 - 2.0 * f);
			return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
		}
		float fbm(vec2 p) {
			float v = 0.0, a = 0.5;
			mat2 r = mat2(0.8, -0.6, 0.6, 0.8);
			for (int i = 0; i < 5; i++) { v += a * noise(p); p = r * p * 2.02 + 3.1; a *= 0.5; }
			return v;
		}
		// palette coseno (iridescenza)
		vec3 palette(float t) {
			return 0.5 + 0.5 * cos(6.28318 * (vec3(1.0, 1.0, 1.0) * t + vec3(0.0, 0.33, 0.67)));
		}

		void main() {
			vec2 asp = vec2(uRes.x / uRes.y, 1.0);
			vec2 p = vUv * asp;
			vec2 m = uMouse * asp;

			// il puntatore attira e torce lo spazio intorno a sé
			vec2 toM = m - p;
			float d = length(toM);
			float pull = exp(-d * d * 7.0);
			p += toM * pull * (0.35 + uVel * 0.6);
			float ang = pull * (1.2 + uVel * 2.0);
			p = m + mat2(cos(ang), -sin(ang), sin(ang), cos(ang)) * (p - m);

			float t = uTime * 0.07;
			vec2 q = vec2(fbm(p * 1.6 + t), fbm(p * 1.6 + vec2(5.2, 1.3) - t));
			vec2 r = vec2(fbm(p * 1.6 + 3.0 * q + vec2(1.7, 9.2) + t * 1.4), fbm(p * 1.6 + 3.0 * q + vec2(8.3, 2.8) - t));
			float f = fbm(p * 1.6 + 3.2 * r);

			vec3 col = palette(f * 1.1 + r.x * 0.6 + 0.62);
			// bande lucide come su una pellicola d'olio
			float sheen = smoothstep(0.55, 0.95, f + 0.25 * length(r));
			col = mix(col * vec3(0.22, 0.2, 0.3), col, smoothstep(0.15, 0.85, f));
			col += sheen * 0.35;
			// vignetta
			vec2 v = vUv - 0.5;
			col *= 1.0 - dot(v, v) * 0.9;
			gl_FragColor = vec4(col, 1.0);
		}
	`,
});
scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material));

function resize() {
	renderer.setSize(innerWidth, innerHeight, false);
	const s = renderer.getDrawingBufferSize(new THREE.Vector2());
	uniforms.uRes.value.copy(s);
}
resize();
addEventListener('resize', resize);

// puntatore con inerzia; senza input il punto d'attrazione vaga da solo
const target = new THREE.Vector2(0.62, 0.55);
const prev = new THREE.Vector2(0.62, 0.55);
let lastInput = -10;
function onPointer(e) {
	target.set(e.clientX / innerWidth, 1 - e.clientY / innerHeight);
	lastInput = performance.now() / 1000;
}
addEventListener('pointermove', onPointer, { passive: true });
addEventListener('pointerdown', onPointer);

let running = true;
document.addEventListener('visibilitychange', () => {
	running = !document.hidden;
	if (running) { last = performance.now(); requestAnimationFrame(loop); }
});

let last = performance.now();
let time = 0;
function loop(now) {
	if (!running) return;
	const dt = Math.min((now - last) / 1000, 0.05);
	last = now;
	time += dt * (reduceMotion ? 0.3 : 1);
	if (now / 1000 - lastInput > 3) {
		target.set(0.5 + Math.sin(time * 0.31) * 0.28, 0.5 + Math.cos(time * 0.23) * 0.22);
	}
	const m = uniforms.uMouse.value;
	prev.copy(m);
	m.lerp(target, 1 - Math.pow(0.02, dt));
	const vel = prev.distanceTo(m) / Math.max(dt, 1e-3);
	uniforms.uVel.value += (Math.min(vel * 0.8, 1) - uniforms.uVel.value) * 0.1;
	uniforms.uTime.value = time;
	renderer.render(scene, camera);
	requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
