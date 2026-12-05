// 077 · Glitch Transition
// Slider di immagini: il passaggio dura ~0,6 s e usa uno shader glitch con fasce orizzontali
// spostate, blocchi che saltano e cambiano immagine a caso, separazione RGB, scanline e rumore.
import * as THREE from 'three';

const canvas = document.querySelector('.gt-canvas');
const root = document.querySelector('.gt');
const indexEl = document.querySelector('.gt-index');
const totalEl = document.querySelector('.gt-total');
const titleEl = document.querySelector('.gt-title');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

const TITLES = ['Segnale', 'Rumore', 'Frequenza', 'Interferenza', 'Disturbo', 'Onda', 'Eco'];
const pad = (n) => String(n).padStart(2, '0');
totalEl.textContent = pad(TITLES.length);

const renderer = new THREE.WebGLRenderer({ canvas, antialias: false });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));

const loader = new THREE.TextureLoader();
const textures = TITLES.map((_, i) => {
	const t = loader.load(`../_media/${i + 1}.jpg`, () => render());
	t.colorSpace = THREE.SRGBColorSpace;
	t.minFilter = THREE.LinearFilter;
	t.generateMipmaps = false;
	return t;
});

const uniforms = {
	uFrom: { value: textures[0] },
	uTo: { value: textures[1] },
	uP: { value: 0 },
	uTime: { value: 0 },
	uRes: { value: new THREE.Vector2(1, 1) },
	uImgAspect: { value: 868 / 648 },
	uDir: { value: 1 },
};

const material = new THREE.ShaderMaterial({
	uniforms,
	vertexShader: /* glsl */ `
		varying vec2 vUv;
		void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
	`,
	fragmentShader: /* glsl */ `
		uniform sampler2D uFrom;
		uniform sampler2D uTo;
		uniform float uP;
		uniform float uTime;
		uniform vec2 uRes;
		uniform float uImgAspect;
		uniform float uDir;
		varying vec2 vUv;

		float rand(vec2 c){ return fract(sin(dot(c, vec2(12.9898, 78.233))) * 43758.5453); }

		// "object-fit: cover" per l'immagine
		vec2 cover(vec2 uv){
			float sa = uRes.x / uRes.y;
			vec2 s = sa > uImgAspect ? vec2(1.0, uImgAspect / sa) : vec2(sa / uImgAspect, 1.0);
			return (uv - 0.5) * s + 0.5;
		}

		// quale immagine mostra questo blocco: ogni blocco cambia in un istante diverso
		float pick(vec2 uv){
			vec2 bc = floor(uv * vec2(9.0, 13.0));
			float when = 0.18 + rand(bc * 1.37) * 0.64;
			// la fascia orizzontale anticipa o ritarda il blocco
			when += (rand(vec2(floor(uv.y * 31.0), 4.0)) - 0.5) * 0.2;
			return step(when, uP);
		}

		vec3 sampleMix(vec2 uv){
			uv = clamp(uv, 0.0, 1.0);
			vec2 c = cover(uv);
			return mix(texture2D(uFrom, c).rgb, texture2D(uTo, c).rgb, pick(uv));
		}

		void main(){
			vec2 uv = vUv;
			float I = sin(3.14159265 * uP);         // intensità: 0 ai capi, 1 a metà
			float tick = floor(uTime * 30.0);       // il glitch "scatta" a 30 fps

			// fasce orizzontali che scivolano
			float row = floor(uv.y * 34.0);
			float r1 = rand(vec2(row, tick));
			float shift = (r1 - 0.5) * 0.28 * I * step(0.58, r1) * uDir;

			// blocchi grandi che saltano
			vec2 bc = floor(uv * vec2(9.0, 13.0));
			float r2 = rand(bc + tick * 0.73);
			vec2 jump = step(0.84, r2) * (vec2(rand(bc + 1.3), rand(bc + 2.7)) - 0.5) * vec2(0.16, 0.05) * I;

			vec2 g = uv + vec2(shift, 0.0) + jump;

			// separazione RGB
			vec2 split = vec2(0.012 + 0.03 * r1, 0.0) * I;
			vec3 col;
			col.r = sampleMix(g + split).r;
			col.g = sampleMix(g).g;
			col.b = sampleMix(g - split).b;

			// qualche blocco in negativo
			col = mix(col, 1.0 - col, step(0.975, r2) * step(0.35, I));

			// scanline e rumore solo durante la transizione
			float scan = 0.9 + 0.1 * sin(uv.y * uRes.y * 1.6);
			col *= mix(1.0, scan, I);
			col += (rand(uv * uRes + tick) - 0.5) * 0.12 * I;

			// vignettatura leggera per leggere il titolo
			float vig = smoothstep(1.25, 0.35, length((uv - vec2(0.5, 0.45)) * vec2(1.0, 1.2)));
			col *= mix(0.62, 1.0, vig);
			col *= mix(0.78, 1.0, smoothstep(0.0, 0.45, uv.y));

			gl_FragColor = vec4(col, 1.0);
			#include <colorspace_fragment>
		}
	`,
	depthTest: false,
});

const scene = new THREE.Scene();
const camera = new THREE.Camera();
scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material));

function render() { renderer.render(scene, camera); }

function resize() {
	renderer.setSize(innerWidth, innerHeight, false);
	renderer.getDrawingBufferSize(uniforms.uRes.value);
	render();
}
addEventListener('resize', resize);
resize();

// ---------- navigazione ----------
let current = 0;
let busy = false;

function go(dir) {
	if (busy) return;
	busy = true;
	const next = (current + dir + TITLES.length) % TITLES.length;
	uniforms.uFrom.value = textures[current];
	uniforms.uTo.value = textures[next];
	uniforms.uDir.value = dir;
	uniforms.uP.value = 0;

	const tl = gsap.timeline({
		onUpdate: render,
		onComplete() {
			current = next;
			uniforms.uFrom.value = textures[current];
			uniforms.uP.value = 0;
			render();
			busy = false;
		},
	});
	tl.to(uniforms.uP, { value: 1, duration: reduced ? 0.25 : 0.62, ease: 'none' }, 0);
	// il tempo dello shader corre solo durante la transizione: il glitch cambia ogni fotogramma
	tl.to(uniforms.uTime, { value: `+=${0.62}`, duration: 0.62, ease: 'none' }, 0);

	// il titolo trema e cambia a metà
	tl.to(titleEl, { x: () => gsap.utils.random(-18, 18), skewX: () => gsap.utils.random(-12, 12), opacity: 0.6, duration: 0.05, repeat: 5, yoyo: true, ease: 'steps(1)' }, 0);
	tl.add(() => {
		titleEl.textContent = TITLES[next];
		indexEl.textContent = pad(next + 1);
	}, 0.3);
	tl.to(titleEl, { x: 0, skewX: 0, opacity: 1, duration: 0.2, ease: 'power2.out' }, 0.45);
}

document.querySelector('.gt-next').addEventListener('click', (e) => { e.stopPropagation(); go(1); });
document.querySelector('.gt-prev').addEventListener('click', (e) => { e.stopPropagation(); go(-1); });
addEventListener('keydown', (e) => {
	if (e.key === 'ArrowRight') go(1);
	if (e.key === 'ArrowLeft') go(-1);
});

// click/tap sull'immagine = avanti; swipe orizzontale = avanti/indietro
let downX = 0, downY = 0, downT = 0;
root.addEventListener('pointerdown', (e) => { downX = e.clientX; downY = e.clientY; downT = performance.now(); });
root.addEventListener('pointerup', (e) => {
	if (e.target.closest('.gt-nav')) return;
	const dx = e.clientX - downX, dy = e.clientY - downY;
	if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? 1 : -1);
	else if (Math.abs(dx) < 8 && Math.abs(dy) < 8 && performance.now() - downT < 400) go(1);
});

// anteprima ferma per screenshot e catalogo: ?p=0.5 blocca la transizione a metà
const freeze = parseFloat(new URLSearchParams(location.search).get('p'));
if (!Number.isNaN(freeze)) {
	uniforms.uTo.value = textures[1];
	uniforms.uP.value = freeze;
	uniforms.uTime.value = 1.37;
	render();
}

