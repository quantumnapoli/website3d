// 078 · Hold Veil Reveal
// Tenendo premuto, un "velo" parte dal punto premuto e si allarga: sul bordo l'immagine di sopra
// viene stirata verso l'esterno e attraversata da onde, dentro compare l'immagine di sotto.
// Al rilascio il velo si richiude. Se si tiene fino a coprire tutto, l'immagine cambia.
import * as THREE from 'three';

const canvas = document.querySelector('.hv-canvas');
const root = document.querySelector('.hv');
const countEl = document.querySelector('.hv-count');
const totalEl = document.querySelector('.hv-total');
const barEl = document.querySelector('.hv-bar i');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

const COUNT = 7;
const OPEN_TIME = 2.0;   // secondi per coprire tutto lo schermo
const pad = (n) => String(n).padStart(2, '0');
totalEl.textContent = pad(COUNT);

const renderer = new THREE.WebGLRenderer({ canvas });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));

const loader = new THREE.TextureLoader();
const textures = Array.from({ length: COUNT }, (_, i) => {
	const t = loader.load(`../_media/${i + 1}.jpg`);
	t.colorSpace = THREE.SRGBColorSpace;
	return t;
});

const uniforms = {
	uTop: { value: textures[0] },
	uBottom: { value: textures[1] },
	uCenter: { value: new THREE.Vector2(0.5, 0.5) },
	uR: { value: 0 },
	uTime: { value: 0 },
	uRes: { value: new THREE.Vector2(1, 1) },
	uImgAspect: { value: 868 / 648 },
	uWave: { value: reduced ? 0 : 1 },
};

const material = new THREE.ShaderMaterial({
	uniforms,
	depthTest: false,
	vertexShader: /* glsl */ `
		varying vec2 vUv;
		void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
	`,
	fragmentShader: /* glsl */ `
		uniform sampler2D uTop;
		uniform sampler2D uBottom;
		uniform vec2 uCenter;
		uniform float uR;
		uniform float uTime;
		uniform vec2 uRes;
		uniform float uImgAspect;
		uniform float uWave;
		varying vec2 vUv;

		vec2 cover(vec2 uv){
			float sa = uRes.x / uRes.y;
			vec2 s = sa > uImgAspect ? vec2(1.0, uImgAspect / sa) : vec2(sa / uImgAspect, 1.0);
			return clamp((uv - 0.5) * s + 0.5, 0.001, 0.999);
		}
		float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
		float noise(vec2 p){
			vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
			return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
		}

		void main(){
			vec2 uv = vUv;
			vec2 asp = vec2(uRes.x / uRes.y, 1.0);
			vec2 rel = (uv - uCenter) * asp;
			float d = length(rel);
			vec2 dir = rel / max(d, 1e-4);

			// raggio: cresce con una curva morbida fino a coprire l'angolo più lontano
			float far = length(max(uCenter, 1.0 - uCenter) * asp) + 0.25;
			float p = uR * uR * (3.0 - 2.0 * uR);
			float on = smoothstep(0.0, 0.06, uR);
			// bordo irregolare che "respira"
			float wob = (noise(dir * 2.5 + uTime * 0.6) - 0.5) * 0.14 + (noise(uv * 7.0 - uTime * 0.4) - 0.5) * 0.05;
			float edge = p * far + wob * on;

			float inside = smoothstep(edge + 0.012, edge - 0.012, d) * on;
			// banda deformata a cavallo del bordo
			float band = 0.26;
			float k = clamp(1.0 - abs(d - edge) / band, 0.0, 1.0);
			k = k * k * on;
			float wave = sin(d * 46.0 - uTime * 7.0) * uWave;

			// sopra: l'immagine viene stirata verso l'esterno (smear) con qualche campione lungo la direzione
			vec3 top = vec3(0.0);
			for (int i = 0; i < 5; i++) {
				float s = float(i) / 4.0;
				vec2 off = dir / asp * (k * (0.05 + 0.09 * s) + wave * k * 0.012);
				top += texture2D(uTop, cover(uv - off)).rgb;
			}
			top /= 5.0;

			// sotto: entra con una leggera lente che si rilassa verso il centro
			vec2 offB = dir / asp * (k * 0.07 * (1.0 - inside * 0.4) + wave * k * 0.01);
			vec3 bot = texture2D(uBottom, cover(uv + offB)).rgb;

			vec3 col = mix(top, bot, inside);
			// filo di luce sul bordo
			float rim = smoothstep(0.03, 0.0, abs(d - edge)) * on;
			col += rim * 0.18 + k * 0.05;

			gl_FragColor = vec4(col, 1.0);
			#include <colorspace_fragment>
		}
	`,
});

const scene = new THREE.Scene();
const camera = new THREE.Camera();
scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material));

function resize() {
	renderer.setSize(innerWidth, innerHeight, false);
	renderer.getDrawingBufferSize(uniforms.uRes.value);
}
addEventListener('resize', resize);
resize();

// ---------- interazione ----------
let holding = false;
let full = false;
let current = 0;
const target = new THREE.Vector2(0.5, 0.5);

function toUv(e) { return target.set(e.clientX / innerWidth, 1 - e.clientY / innerHeight); }

root.addEventListener('pointerdown', (e) => {
	toUv(e);
	// se il velo è chiuso parte esattamente dal punto premuto
	if (uniforms.uR.value < 0.02) uniforms.uCenter.value.copy(target);
	holding = true;
	root.setPointerCapture?.(e.pointerId);
});
root.addEventListener('pointermove', (e) => { if (holding) toUv(e); });
const release = () => {
	holding = false;
	if (full) swap();
};
root.addEventListener('pointerup', release);
root.addEventListener('pointercancel', release);
root.addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('keydown', (e) => {
	if (e.code !== 'Space' || holding) return;
	e.preventDefault();
	if (uniforms.uR.value < 0.02) uniforms.uCenter.value.set(0.5, 0.5);
	target.set(0.5, 0.5);
	holding = true;
});
addEventListener('keyup', (e) => { if (e.code === 'Space') release(); });

// a velo completo l'immagine di sotto diventa quella di sopra
function swap() {
	full = false;
	current = (current + 1) % COUNT;
	uniforms.uTop.value = textures[current];
	uniforms.uBottom.value = textures[(current + 1) % COUNT];
	uniforms.uR.value = 0;
	countEl.textContent = pad(current + 1);
}

// ---------- loop ----------
const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
	const dt = Math.min(clock.getDelta(), 0.05);
	uniforms.uTime.value = clock.elapsedTime;
	const r = uniforms.uR;
	r.value = holding ? Math.min(1, r.value + dt / OPEN_TIME) : Math.max(0, r.value - dt * 1.1);
	if (r.value >= 1) full = true;
	// mentre si tiene premuto il centro insegue lentamente il dito
	if (holding) uniforms.uCenter.value.lerp(target, 0.04);
	barEl.style.transform = `scaleX(${r.value})`;
	renderer.render(scene, camera);
});
