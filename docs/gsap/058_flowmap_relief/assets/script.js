// 058 · Flowmap Relief
// Un pannello in gesso procedurale (foglie, corolle, anelli) emerge dove passa il puntatore.
// La scia è una flowmap GPU in ping-pong: ogni frame il render target precedente viene attenuato
// (dissipazione) e riceve una "spruzzata" gaussiana nel punto del puntatore. Il vertex shader
// solleva il rilievo in proporzione alla scia, il fragment lo illumina come gesso.
import * as THREE from 'three';

const canvas = document.querySelector('.relief-canvas');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- Smooth scroll ----------
const lenis = new Lenis({ lerp: 0.08 });
gsap.ticker.add((t) => lenis.raf(t * 1000));
gsap.ticker.lagSmoothing(0);

// ---------- Renderer, camera ----------
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setClearColor(0xe8e8e8, 1);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
camera.position.set(0, 0, 15);

// ---------- Flowmap (ping-pong) ----------
const FLOW_SIZE = 256;
const rtOptions = {
	type: THREE.HalfFloatType,
	minFilter: THREE.LinearFilter,
	magFilter: THREE.LinearFilter,
	depthBuffer: false,
};
let flowRead = new THREE.WebGLRenderTarget(FLOW_SIZE, FLOW_SIZE, rtOptions);
let flowWrite = new THREE.WebGLRenderTarget(FLOW_SIZE, FLOW_SIZE, rtOptions);

const flowScene = new THREE.Scene();
const flowCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const flowMaterial = new THREE.ShaderMaterial({
	uniforms: {
		uPrev: { value: null },
		uMouse: { value: new THREE.Vector2(-10, -10) },
		uVel: { value: new THREE.Vector2() },
		uStrength: { value: 0 },
		uAspect: { value: 1 },
		uRadius: { value: 0.12 },
		uDissVel: { value: 0.953 },
		uDissReveal: { value: 0.972 },
	},
	vertexShader: /* glsl */ `
		varying vec2 vUv;
		void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
	`,
	fragmentShader: /* glsl */ `
		precision highp float;
		uniform sampler2D uPrev;
		uniform vec2 uMouse, uVel;
		uniform float uStrength, uAspect, uRadius, uDissVel, uDissReveal;
		varying vec2 vUv;
		void main() {
			// avvezione leggera: la scia scivola nella direzione del movimento
			vec4 prev = texture2D(uPrev, vUv);
			prev = texture2D(uPrev, vUv - prev.rg * 0.0025);
			vec2 d = vUv - uMouse;
			d.x *= uAspect;
			float g = exp(-dot(d, d) / (uRadius * uRadius));
			vec2 vel = prev.rg * uDissVel + uVel * g;
			float reveal = min(prev.b * uDissReveal + g * uStrength, 1.4);
			gl_FragColor = vec4(vel, reveal, 1.0);
		}
	`,
	depthTest: false,
	depthWrite: false,
});
flowScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), flowMaterial));

// pulizia iniziale dei render target
renderer.setRenderTarget(flowRead); renderer.clear();
renderer.setRenderTarget(flowWrite); renderer.clear();
renderer.setRenderTarget(null);

// ---------- Rilievo ----------
// funzioni di altezza condivise tra vertex e fragment shader
const heightGLSL = /* glsl */ `
	float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

	// lente (vesica) di Inigo Quilez: forma di foglia allungata sull'asse y
	float sdVesica(vec2 p, float r, float d) {
		p = abs(p);
		float b = sqrt(r * r - d * d);
		return ((p.y - b) * d > p.x * b) ? length(p - vec2(0.0, b)) : length(p - vec2(-d, 0.0)) - r;
	}

	float shape(vec2 p, vec2 cell) {
		vec2 c = cell + 0.28 + 0.44 * vec2(hash(cell), hash(cell + 19.19));
		vec2 q = p - c;
		float a = hash(cell + 3.1) * 6.2831;
		q = mat2(cos(a), -sin(a), sin(a), cos(a)) * q;
		float t = hash(cell + 7.7);
		float h = 0.0;
		if (t < 0.5) {
			// foglia con nervatura centrale
			float d = sdVesica(q, 0.62, 0.47);
			h = sqrt(clamp(-d / 0.16, 0.0, 1.0));
			h -= smoothstep(0.03, 0.0, abs(q.x)) * step(d, -0.02) * 0.22;
			h -= smoothstep(0.02, 0.0, abs(fract(q.y * 6.0 + abs(q.x) * 4.0) - 0.5) - 0.46) * step(d, -0.04) * 0.06;
		} else if (t < 0.82) {
			// corolla a cinque petali con bottone centrale
			float r = length(q);
			float th = atan(q.y, q.x);
			float petal = 0.36 * (0.5 + 0.5 * abs(cos(2.5 * th)));
			h = sqrt(clamp(-(r - petal) / 0.12, 0.0, 1.0)) * 0.8;
			h += smoothstep(0.11, 0.0, r) * 0.35;
		} else {
			// anelli concentrici come un'onda nell'acqua
			float r = length(q);
			h = (0.5 + 0.5 * cos(r * 30.0)) * smoothstep(0.46, 0.18, r) * 0.55;
		}
		return h;
	}

	float reliefHeight(vec2 p) {
		vec2 g = floor(p);
		float m = 0.0;
		for (int j = -1; j <= 1; j++) {
			for (int i = -1; i <= 1; i++) {
				m = max(m, shape(p, g + vec2(float(i), float(j))));
			}
		}
		// fondo appena ondulato
		return m + 0.05 * sin(p.x * 2.3 + sin(p.y * 1.7) * 1.5);
	}
`;

const reliefMaterial = new THREE.ShaderMaterial({
	uniforms: {
		uFlow: { value: null },
		uScroll: { value: 0 },
		uDensity: { value: new THREE.Vector2(4, 3) },
		uAmp: { value: 0.55 },
		uBase: { value: 0.09 },
		uTime: { value: 0 },
	},
	vertexShader: /* glsl */ `
		uniform sampler2D uFlow;
		uniform float uScroll, uAmp, uBase;
		uniform vec2 uDensity;
		varying vec2 vUv;
		${heightGLSL}
		void main() {
			vUv = uv;
			vec2 p = uv * uDensity + vec2(0.0, -uScroll);
			float reveal = clamp(texture2D(uFlow, uv).b, 0.0, 1.0);
			float h = reliefHeight(p) * mix(uBase, 1.0, reveal);
			vec3 pos = position + vec3(0.0, 0.0, h * uAmp);
			gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
		}
	`,
	fragmentShader: /* glsl */ `
		precision highp float;
		uniform sampler2D uFlow;
		uniform float uScroll, uAmp, uBase, uTime;
		uniform vec2 uDensity;
		varying vec2 vUv;
		${heightGLSL}

		float revealAt(vec2 uv) { return clamp(texture2D(uFlow, uv).b, 0.0, 1.0); }
		float H(vec2 uv) {
			vec2 p = uv * uDensity + vec2(0.0, -uScroll);
			return reliefHeight(p) * mix(uBase, 1.0, revealAt(uv));
		}

		void main() {
			vec2 e = vec2(1.2 / 900.0, 0.0);
			float h = H(vUv);
			float hx = H(vUv + e.xy);
			float hy = H(vUv + e.yx);
			// pendenza in unità del rilievo (uDensity converte da uv a celle)
			vec2 grad = vec2((hx - h) / (e.x * uDensity.x), (hy - h) / (e.x * uDensity.y));
			vec3 n = normalize(vec3(-grad * 0.55, 1.0));

			vec3 L = normalize(vec3(-0.55, 0.65, 0.6));
			float diff = max(dot(n, L), 0.0);
			float rim = pow(1.0 - n.z, 1.5);

			vec3 plaster = vec3(0.91);
			vec3 col = plaster * (0.62 + 0.42 * diff);
			// ombra di cavità: le zone basse vicino ai rilievi si scuriscono appena
			col *= 0.92 + 0.08 * smoothstep(0.0, 0.25, h);
			// grana del gesso
			col += (fract(sin(dot(vUv * 1800.0, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * 0.025;

			// tinta iridescente sui fianchi più ripidi, solo dove il rilievo è sveglio
			float reveal = revealAt(vUv);
			vec3 irid = 0.5 + 0.5 * cos(6.2831 * (rim * 1.6 + vec3(0.0, 0.33, 0.67) + uTime * 0.04));
			col = mix(col, col * (0.75 + 0.5 * irid), smoothstep(0.08, 0.55, rim) * 0.35 * reveal);

			gl_FragColor = vec4(col, 1.0);
			#include <colorspace_fragment>
		}
	`,
});

let relief = null;

// ---------- Dimensioni ----------
const viewSize = { w: 1, h: 1 };
function resize() {
	const w = window.innerWidth;
	const h = window.innerHeight;
	renderer.setSize(w, h, false);
	camera.aspect = w / h;
	camera.updateProjectionMatrix();

	// il piano riempie esattamente l'inquadratura
	viewSize.h = 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
	viewSize.w = viewSize.h * camera.aspect;

	if (relief) { relief.geometry.dispose(); scene.remove(relief); }
	const segX = Math.round(Math.min(320, 160 * Math.max(1, camera.aspect)));
	const segY = Math.round(segX / camera.aspect);
	relief = new THREE.Mesh(new THREE.PlaneGeometry(viewSize.w * 1.1, viewSize.h * 1.1, segX, segY), reliefMaterial);
	scene.add(relief);

	// circa 3 file di forme in altezza, colonne in proporzione
	const rows = w < 600 ? 5.4 : 3.1;
	reliefMaterial.uniforms.uDensity.value.set(rows * camera.aspect, rows);
	flowMaterial.uniforms.uAspect.value = camera.aspect;
	flowMaterial.uniforms.uRadius.value = w < 600 ? 0.16 : 0.11;
}
resize();
window.addEventListener('resize', resize);

// ---------- Puntatore ----------
const pointer = { x: 0.5, y: 0.5, px: 0.5, py: 0.5, active: false, lastMove: -10 };
function onPointer(e) {
	pointer.x = e.clientX / window.innerWidth;
	pointer.y = 1 - e.clientY / window.innerHeight;
	if (!pointer.active) { pointer.px = pointer.x; pointer.py = pointer.y; }
	pointer.active = true;
	pointer.lastMove = performance.now() / 1000;
}
window.addEventListener('pointermove', onPointer, { passive: true });
window.addEventListener('pointerdown', onPointer, { passive: true });

// ---------- Loop ----------
let scrollTarget = 0;
let scrollSmooth = 0;
lenis.on('scroll', ({ scroll }) => { scrollTarget = scroll; });

const clock = new THREE.Clock();
function frame() {
	const t = clock.getElapsedTime();
	const now = performance.now() / 1000;

	// sweep automatico quando il puntatore è fermo da più di 2 secondi
	const idle = now - pointer.lastMove > 2;
	let mx = pointer.x;
	let my = pointer.y;
	if (idle && !reduceMotion) {
		const s = t * 0.35;
		mx = 0.5 + 0.38 * Math.sin(s * 1.3) * Math.cos(s * 0.4);
		my = 0.5 + 0.32 * Math.sin(s * 0.9 + 1.2);
	}
	const vx = mx - pointer.px;
	const vy = my - pointer.py;
	pointer.px = mx;
	pointer.py = my;
	const speed = Math.hypot(vx, vy);

	const fu = flowMaterial.uniforms;
	fu.uPrev.value = flowRead.texture;
	fu.uMouse.value.set(mx, my);
	fu.uVel.value.set(vx * 12, vy * 12);
	fu.uStrength.value = (pointer.active || idle) ? Math.min(speed * 26, 0.55) : 0;

	renderer.setRenderTarget(flowWrite);
	renderer.render(flowScene, flowCamera);
	renderer.setRenderTarget(null);
	[flowRead, flowWrite] = [flowWrite, flowRead];

	// lo scroll fa scorrere il pannello: 1 schermata = circa 1,4 file di forme
	scrollSmooth += (scrollTarget - scrollSmooth) * 0.2;
	const ru = reliefMaterial.uniforms;
	ru.uFlow.value = flowRead.texture;
	ru.uScroll.value = (scrollSmooth / window.innerHeight) * 1.4;
	ru.uTime.value = t;

	// leggero parallasse di camera verso il puntatore
	camera.position.x += ((mx - 0.5) * 0.35 - camera.position.x) * 0.04;
	camera.position.y += ((my - 0.5) * 0.25 - camera.position.y) * 0.04;
	camera.lookAt(0, 0, 0);

	renderer.render(scene, camera);
}
gsap.ticker.add(frame);

// in background il loop si ferma (gsap.ticker usa requestAnimationFrame)
document.addEventListener('visibilitychange', () => {
	if (document.hidden) lenis.stop(); else lenis.start();
});
