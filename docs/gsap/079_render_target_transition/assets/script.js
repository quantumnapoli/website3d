// 079 · Render Target Transition
// Due "stanze" sono due THREE.Scene separate. Durante il passaggio entrambe vengono renderizzate
// su due render target con la stessa camera (che intanto fa un movimento continuo), poi un pass
// a tutto schermo le fonde con una maschera di rumore, distorsione sul bordo e RGB shift.
import * as THREE from 'three';

const canvas = document.querySelector('.rt-canvas');
const root = document.querySelector('.rt');
const letterEl = document.querySelector('.rt-letter');
const titleEl = document.querySelector('.rt-title');
const copyEl = document.querySelector('.rt-copy');
const buttons = [...document.querySelectorAll('.rt-btn')];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

const ROOMS = [
	{ letter: 'A', title: 'Il giardino caldo', bg: '#2a1c16' },
	{ letter: 'B', title: 'La sala fredda', bg: '#0b1524' },
];

const renderer = new THREE.WebGLRenderer({ canvas, antialias: false });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));

const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 80);

// ---------- stanza A: corridoio di archi in una luce calda ----------
function buildRoomA() {
	const s = new THREE.Scene();
	const fogCol = new THREE.Color('#e08a5f');
	s.background = fogCol;
	s.fog = new THREE.Fog(fogCol, 6, 30);
	s.add(new THREE.HemisphereLight('#ffd9b8', '#7a3b25', 1.4));
	const sun = new THREE.DirectionalLight('#fff1dc', 2.2);
	sun.position.set(-4, 8, 2);
	s.add(sun);

	const ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 80), new THREE.MeshStandardMaterial({ color: '#c96b45', roughness: 0.95 }));
	ground.rotation.x = -Math.PI / 2;
	ground.position.z = -20;
	s.add(ground);

	// archi in fila
	const archMat = new THREE.MeshStandardMaterial({ color: '#f2c3a0', roughness: 0.8 });
	const archGeo = new THREE.TorusGeometry(2.6, 0.22, 16, 64, Math.PI);
	const legGeo = new THREE.CylinderGeometry(0.22, 0.22, 2.4, 16);
	for (let i = 0; i < 7; i++) {
		const g = new THREE.Group();
		const arch = new THREE.Mesh(archGeo, archMat);
		arch.position.y = 2.4;
		g.add(arch);
		for (const x of [-2.6, 2.6]) {
			const leg = new THREE.Mesh(legGeo, archMat);
			leg.position.set(x, 1.2, 0);
			g.add(leg);
		}
		g.position.z = -i * 4.2;
		s.add(g);
	}

	// sole sul fondo
	const disc = new THREE.Mesh(new THREE.CircleGeometry(3.2, 64), new THREE.MeshBasicMaterial({ color: '#fff0d6', fog: false }));
	disc.position.set(0, 4, -40);
	s.add(disc);

	// sfere sospese
	const balls = [];
	const ballGeo = new THREE.SphereGeometry(1, 32, 24);
	const palette = ['#f7e1c8', '#b9462b', '#efa36e', '#6d8f6a'];
	for (let i = 0; i < 18; i++) {
		const m = new THREE.Mesh(ballGeo, new THREE.MeshStandardMaterial({ color: palette[i % palette.length], roughness: 0.5 }));
		m.scale.setScalar(0.15 + Math.random() * 0.4);
		m.position.set((Math.random() - 0.5) * 7, 0.8 + Math.random() * 3.5, -Math.random() * 26);
		m.userData = { y: m.position.y, ph: Math.random() * 6.28 };
		s.add(m);
		balls.push(m);
	}
	return {
		scene: s,
		update(t) { for (const b of balls) b.position.y = b.userData.y + Math.sin(t * 0.8 + b.userData.ph) * 0.25; },
	};
}

// ---------- stanza B: sala di colonne al buio con un nodo metallico ----------
function buildRoomB() {
	const s = new THREE.Scene();
	const fogCol = new THREE.Color('#0b1524');
	s.background = fogCol;
	s.fog = new THREE.Fog(fogCol, 4, 26);
	s.add(new THREE.HemisphereLight('#5d7fb8', '#05080f', 0.7));
	const key = new THREE.PointLight('#8fd3ff', 60, 30, 2);
	key.position.set(0, 4, -8);
	s.add(key);
	const rim = new THREE.PointLight('#5b6cff', 40, 30, 2);
	rim.position.set(3, 1, -14);
	s.add(rim);

	const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 80), new THREE.MeshStandardMaterial({ color: '#111c2e', roughness: 0.35, metalness: 0.6 }));
	floor.rotation.x = -Math.PI / 2;
	floor.position.z = -20;
	s.add(floor);

	const colMat = new THREE.MeshStandardMaterial({ color: '#c9d6ea', roughness: 0.4, metalness: 0.2 });
	const colGeo = new THREE.BoxGeometry(0.55, 7, 0.55);
	for (let i = 0; i < 8; i++) {
		for (const x of [-3.2, 3.2]) {
			const c = new THREE.Mesh(colGeo, colMat);
			c.position.set(x, 3.5, -i * 3.6);
			s.add(c);
		}
	}

	const knot = new THREE.Mesh(
		new THREE.TorusKnotGeometry(1.2, 0.36, 220, 32, 2, 3),
		new THREE.MeshStandardMaterial({ color: '#dfe9ff', metalness: 0.55, roughness: 0.25, emissive: '#1a2a55', emissiveIntensity: 0.6 }),
	);
	knot.position.set(0, 2.4, -11);
	s.add(knot);
	return {
		scene: s,
		update(t) { knot.rotation.set(t * 0.3, t * 0.45, 0); },
	};
}

const rooms = [buildRoomA(), buildRoomB()];

// ---------- render target e pass di composizione ----------
const rtOpts = { type: THREE.HalfFloatType, samples: 4 };
const rtA = new THREE.WebGLRenderTarget(1, 1, rtOpts);
const rtB = new THREE.WebGLRenderTarget(1, 1, rtOpts);

const compUniforms = {
	tA: { value: rtA.texture },
	tB: { value: rtB.texture },
	uP: { value: 0 },
	uTime: { value: 0 },
	uRes: { value: new THREE.Vector2(1, 1) },
};
const compMat = new THREE.ShaderMaterial({
	uniforms: compUniforms,
	depthTest: false,
	vertexShader: /* glsl */ `
		varying vec2 vUv;
		void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
	`,
	fragmentShader: /* glsl */ `
		uniform sampler2D tA;
		uniform sampler2D tB;
		uniform float uP;
		uniform float uTime;
		uniform vec2 uRes;
		varying vec2 vUv;

		float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
		float noise(vec2 p){
			vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
			return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
		}
		float fbm(vec2 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++){ v += a * noise(p); p *= 2.03; a *= 0.5; } return v; }

		vec3 shifted(sampler2D t, vec2 uv, vec2 s){
			return vec3(texture2D(t, uv + s).r, texture2D(t, uv).g, texture2D(t, uv - s).b);
		}

		void main(){
			vec2 uv = vUv;
			vec2 asp = vec2(uRes.x / uRes.y, 1.0);
			float wave = sin(3.14159265 * uP);

			// maschera di rumore: la soglia avanza con il progresso
			float n = fbm(uv * asp * 2.2 + vec2(0.0, uTime * 0.05));
			n = mix(n, 1.0 - uv.y, 0.35); // la nuova stanza sale dal basso
			float th = uP * 1.3 - 0.15;
			float m = smoothstep(th + 0.06, th - 0.06, n);

			// distorsione forte sul fronte, leggera ovunque durante il passaggio
			float band = clamp(1.0 - abs(n - th) / 0.16, 0.0, 1.0);
			band *= band;
			vec2 dir = normalize((uv - 0.5) * asp + 1e-4);
			vec2 warp = dir / asp * (band * 0.06 + wave * 0.015) + vec2(0.0, band * 0.03);

			// RGB shift: cresce a metà transizione e sul bordo
			vec2 s = dir / asp * (wave * 0.006 + band * 0.012);

			vec2 uvA = (uv - 0.5) * (1.0 - 0.05 * wave) + 0.5 + warp;
			vec2 uvB = (uv - 0.5) * (1.0 + 0.04 * (1.0 - uP) * wave) + 0.5 - warp;
			vec3 a = shifted(tA, uvA, s);
			vec3 b = shifted(tB, uvB, s);
			vec3 col = mix(a, b, m);
			// lama di luce sul fronte
			col += band * wave * 0.25;

			gl_FragColor = vec4(col, 1.0);
			#include <colorspace_fragment>
		}
	`,
});
const compScene = new THREE.Scene();
compScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), compMat));
const compCam = new THREE.Camera();

// ---------- resize ----------
function resize() {
	const w = innerWidth, h = innerHeight;
	renderer.setSize(w, h, false);
	const size = renderer.getDrawingBufferSize(new THREE.Vector2());
	rtA.setSize(size.x, size.y);
	rtB.setSize(size.x, size.y);
	compUniforms.uRes.value.copy(size);
	camera.aspect = w / h;
	camera.fov = w / h < 0.8 ? 62 : 45;
	camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();

// ---------- navigazione ----------
const state = { p: 0 };
let current = 0;
let busy = false;

function go(index) {
	if (busy || index === current || index < 0 || index >= ROOMS.length) return;
	busy = true;
	const room = ROOMS[index];
	buttons.forEach((b, i) => b.classList.toggle('is-active', i === index));
	const d = reduced ? 0.5 : 1.8;
	gsap.timeline({ onComplete: () => { current = index; busy = false; } })
		.to(state, { p: index, duration: d, ease: 'power2.inOut' }, 0)
		.to(copyEl, { autoAlpha: 0, y: -16, duration: d * 0.25, ease: 'power2.in' }, 0)
		.add(() => {
			letterEl.textContent = room.letter;
			titleEl.textContent = room.title;
			document.body.style.background = room.bg;
		}, d * 0.4)
		.fromTo(copyEl, { y: 22 }, { autoAlpha: 1, y: 0, duration: d * 0.4, ease: 'power3.out' }, d * 0.55);
}

buttons.forEach((b) => b.addEventListener('click', () => go(+b.dataset.room)));
addEventListener('wheel', (e) => { if (Math.abs(e.deltaY) > 12) go(e.deltaY > 0 ? current + 1 : current - 1); }, { passive: true });
addEventListener('keydown', (e) => {
	if (e.key === 'ArrowDown' || e.key === 'ArrowRight') go(current + 1);
	if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') go(current - 1);
});
let downY = 0, downX = 0;
root.addEventListener('pointerdown', (e) => { downY = e.clientY; downX = e.clientX; });
root.addEventListener('pointerup', (e) => {
	if (e.target.closest('.rt-nav')) return;
	const dy = e.clientY - downY, dx = e.clientX - downX;
	const d = Math.abs(dy) > Math.abs(dx) ? dy : dx;
	if (Math.abs(d) > 40) go(d < 0 ? current + 1 : current - 1);
});

// sguardo che segue il puntatore
const look = new THREE.Vector2();
const lookTarget = new THREE.Vector2();
addEventListener('pointermove', (e) => lookTarget.set((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1));

// anteprima ferma per screenshot e catalogo: ?p=0.5
const freeze = parseFloat(new URLSearchParams(location.search).get('p'));
if (!Number.isNaN(freeze)) state.p = freeze;

// ---------- loop ----------
const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
	const t = clock.getElapsedTime();
	const p = state.p;
	const wave = Math.sin(Math.PI * p);
	look.lerp(lookTarget, 0.04);

	// movimento di camera condiviso dalle due stanze: avanza e rolla durante il passaggio
	camera.position.set(look.x * 0.5, 1.6 - look.y * 0.25 + wave * 0.4, 8 - p * 2.2 - wave * 1.4);
	camera.lookAt(look.x * 0.8, 1.9 - wave * 0.3, -12);
	camera.rotateZ(wave * 0.06);

	compUniforms.uP.value = p;
	compUniforms.uTime.value = t;

	// renderizzo solo le stanze visibili
	if (p < 0.999) {
		rooms[0].update(t);
		renderer.setRenderTarget(rtA);
		renderer.render(rooms[0].scene, camera);
	}
	if (p > 0.001) {
		rooms[1].update(t);
		renderer.setRenderTarget(rtB);
		renderer.render(rooms[1].scene, camera);
	}
	renderer.setRenderTarget(null);
	renderer.render(compScene, compCam);
});
