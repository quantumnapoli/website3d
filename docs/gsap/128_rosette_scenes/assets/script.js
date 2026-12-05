// 128 · Rosette Scenes
// Sequenza fissata di scene a tutto schermo. In ogni passaggio si apre dal centro un rosone che ha la forma
// dell'inviluppo di uno spirografo (ipotrocoide/epitrocoide generato qui): dentro mostra la scena successiva,
// divisa in anelli concentrici che ruotano in versi opposti e si fermano allineati quando il rosone copre lo schermo.
// Il tracciato dello spirografo è disegnato sopra in SVG e svanisce man mano che il rosone si apre.
import * as THREE from 'three';

gsap.registerPlugin(ScrollTrigger);

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const pin = document.querySelector('.rs-pin');
const canvas = document.querySelector('.rs-canvas');
const tracePath = document.querySelector('.rs-trace path');
const traceG = document.querySelector('.rs-trace g');
const traceSvg = document.querySelector('.rs-trace');
const items = [...document.querySelectorAll('.rs-scenes li')];
const N = items.length;

// ---------- Lenis (una sola istanza, sincronizzata col ticker GSAP) ----------
const lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add((t) => lenis.raf(t * 1000));
gsap.ticker.lagSmoothing(0);

// ---------- Spirografi: un tracciato diverso per ogni passaggio ----------
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
const SPIRO = [
	{ type: 'ipo', R: 7, r: 2, d: 1.55 },
	{ type: 'epi', R: 6, r: 1, d: 0.62 },
	{ type: 'ipo', R: 10, r: 3, d: 2.2 },
	{ type: 'epi', R: 8, r: 3, d: 1.35 },
];

const ENV_SIZE = 1024;
function buildSpiro({ type, R, r, d }) {
	const turns = r / gcd(R, r); // giri necessari per chiudere la curva
	const steps = 2400 * turns;
	const pts = [];
	let max = 0;
	for (let i = 0; i <= steps; i++) {
		const t = (i / steps) * Math.PI * 2 * turns;
		let x, y;
		if (type === 'ipo') {
			x = (R - r) * Math.cos(t) + d * Math.cos(((R - r) / r) * t);
			y = (R - r) * Math.sin(t) - d * Math.sin(((R - r) / r) * t);
		} else {
			x = (R + r) * Math.cos(t) - d * Math.cos(((R + r) / r) * t);
			y = (R + r) * Math.sin(t) - d * Math.sin(((R + r) / r) * t);
		}
		pts.push([x, y]);
		max = Math.max(max, Math.hypot(x, y));
	}
	// inviluppo polare: per ogni angolo il raggio massimo raggiunto dalla curva (normalizzato a 1)
	const env = new Float32Array(ENV_SIZE).fill(0);
	for (const [x, y] of pts) {
		const a = (Math.atan2(y, x) / (Math.PI * 2) + 1) % 1;
		const k = Math.floor(a * ENV_SIZE) % ENV_SIZE;
		env[k] = Math.max(env[k], Math.hypot(x, y) / max);
	}
	// riempie eventuali buchi e ammorbidisce appena
	for (let k = 0; k < ENV_SIZE; k++) if (!env[k]) env[k] = Math.max(env[(k + ENV_SIZE - 1) % ENV_SIZE], env[(k + 1) % ENV_SIZE]);
	const smooth = new Float32Array(ENV_SIZE);
	for (let k = 0; k < ENV_SIZE; k++) {
		let s = 0;
		for (let j = -2; j <= 2; j++) s += env[(k + j + ENV_SIZE) % ENV_SIZE];
		smooth[k] = s / 5;
	}
	let envMin = 1;
	for (const v of smooth) envMin = Math.min(envMin, v);
	// path SVG nello spazio -1..1 (un punto ogni 3 per alleggerire)
	let dStr = '';
	for (let i = 0; i < pts.length; i += 3) {
		const [x, y] = pts[i];
		dStr += (i ? 'L' : 'M') + (x / max).toFixed(4) + ' ' + (y / max).toFixed(4);
	}
	const data = new Uint8Array(ENV_SIZE * 4);
	for (let k = 0; k < ENV_SIZE; k++) {
		const v = Math.round(smooth[k] * 255);
		data[k * 4] = v; data[k * 4 + 1] = v; data[k * 4 + 2] = v; data[k * 4 + 3] = 255;
	}
	const tex = new THREE.DataTexture(data, ENV_SIZE, 1, THREE.RGBAFormat);
	tex.wrapS = THREE.RepeatWrapping;
	tex.magFilter = THREE.LinearFilter;
	tex.minFilter = THREE.LinearFilter;
	tex.needsUpdate = true;
	return { tex, envMin, d: dStr };
}
const spiros = SPIRO.map(buildSpiro);

// ---------- WebGL ----------
let renderer;
try {
	renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false });
} catch (e) {
	renderer = null;
}

if (renderer) {
	document.documentElement.classList.add('has-webgl');
	renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
	renderer.outputColorSpace = THREE.SRGBColorSpace;

	const scene = new THREE.Scene();
	const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
	const loader = new THREE.TextureLoader();
	const slides = items.map((li) => {
		const s = { tex: null, aspect: 1.6, fx: parseFloat(li.dataset.fx || '0.5') };
		s.tex = loader.load(li.dataset.src, (t) => {
			s.aspect = t.image.width / t.image.height;
			dirty = true;
		});
		s.tex.colorSpace = THREE.SRGBColorSpace;
		s.tex.generateMipmaps = false;
		s.tex.minFilter = THREE.LinearFilter;
		return s;
	});

	const uniforms = {
		uA: { value: slides[0].tex },
		uB: { value: slides[1].tex },
		uAspA: { value: 1.6 },
		uAspB: { value: 1.6 },
		uFxA: { value: 0.5 },
		uFxB: { value: 0.5 },
		uEnv: { value: spiros[0].tex },
		uRes: { value: new THREE.Vector2(1, 1) },
		uRad: { value: 0 }, // raggio esterno del rosone in px (CSS)
		uSpin: { value: 0 }, // rotazione d'insieme
		uTwist: { value: 0 }, // rotazione degli anelli (0 = allineati)
		uLines: { value: 0 }, // visibilità dei bordi degli anelli
		uDpr: { value: 1 },
	};

	const material = new THREE.ShaderMaterial({
		uniforms,
		vertexShader: /* glsl */ `
			varying vec2 vUv;
			void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
		`,
		fragmentShader: /* glsl */ `
			precision highp float;
			varying vec2 vUv;
			uniform sampler2D uA, uB, uEnv;
			uniform float uAspA, uAspB, uFxA, uFxB, uRad, uSpin, uTwist, uLines;
			uniform vec2 uRes;
			const float PI = 3.14159265;
			const float RINGS = 6.0;

			// coordinate "cover" con punto focale orizzontale
			vec2 cover(vec2 uv, float asp, float fx) {
				float scr = uRes.x / uRes.y;
				vec2 s = scr > asp ? vec2(1.0, asp / scr) : vec2(scr / asp, 1.0);
				vec2 c = vec2(clamp(fx, s.x * 0.5, 1.0 - s.x * 0.5), 0.5);
				return (uv - 0.5) * s + c;
			}
			vec2 rot(vec2 p, float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c) * p; }

			void main() {
				vec2 px = (vUv - 0.5) * uRes;           // pixel dal centro
				float d = length(px);
				float a = atan(px.y, px.x);
				float env = texture2D(uEnv, vec2(fract((a - uSpin) / (2.0 * PI)), 0.5)).r;
				float edge = uRad * env;
				float inside = 1.0 - smoothstep(edge - 1.2, edge + 1.2, d);

				// scena corrente: si allontana appena e si scurisce attorno al rosone
				float grow = clamp(uRad / length(uRes) , 0.0, 1.0);
				vec2 uvA = (vUv - 0.5) * (1.0 - 0.06 * grow) + 0.5;
				vec3 colA = texture2D(uA, cover(uvA, uAspA, uFxA)).rgb;
				float shade = smoothstep(edge, edge + 90.0, d);
				colA *= mix(0.45, 1.0, shade) * (1.0 - 0.25 * grow);

				// scena successiva: anelli concentrici che ruotano in versi opposti
				float rn = d / max(uRad, 1.0);
				float ring = floor(rn * RINGS);
				float dir = mod(ring, 2.0) < 0.5 ? 1.0 : -1.0;
				float ang = dir * uTwist * (0.55 + ring * 0.22);
				vec2 pr = rot(px, ang);
				float zoom = 1.0 + 0.22 * (1.0 - smoothstep(0.0, 1.0, grow * 1.4));
				vec2 uvB = pr / uRes / zoom + 0.5;
				vec3 colB = texture2D(uB, cover(uvB, uAspB, uFxB)).rgb;
				// leggera vignetta interna lungo il bordo
				colB *= mix(0.78, 1.0, smoothstep(edge - 1.0, edge - 70.0, d));

				// filetti tra un anello e l'altro
				float ringW = max(uRad, 1.0) / RINGS;
				float distLine = abs(fract(rn * RINGS + 0.5) - 0.5) * ringW;
				float line = (1.0 - smoothstep(0.4, 1.6, distLine)) * uLines * step(0.5, rn * RINGS);
				colB = mix(colB, vec3(0.97, 0.92, 0.82), line * 0.55);

				// bordo luminoso del rosone
				float rim = 1.0 - smoothstep(0.0, 2.2, abs(d - edge));
				vec3 col = mix(colA, colB, inside);
				col = mix(col, vec3(0.98, 0.9, 0.74), rim * 0.85 * uLines);
				gl_FragColor = vec4(col, 1.0);
				#include <colorspace_fragment>
			}
		`,
	});
	scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material));

	let dirty = true;
	let W = 1, H = 1;
	function resize() {
		W = pin.clientWidth;
		H = pin.clientHeight;
		renderer.setSize(W, H, false);
		uniforms.uRes.value.set(W, H);
		dirty = true;
	}
	window.addEventListener('resize', resize);
	resize();

	// ---------- stato dallo scroll ----------
	const state = { p: 0 };
	let shown = -1;
	const curEl = document.querySelector('.rs-cur');
	const titleEl = document.querySelector('.rs-title');
	const textEl = document.querySelector('.rs-text');
	document.querySelector('.rs-tot').textContent = String(N).padStart(2, '0');
	let activeSpiro = -1;

	function setCaption(i) {
		if (i === shown) return;
		const dir = i > shown ? 1 : -1;
		shown = i;
		const li = items[i];
		curEl.textContent = String(i + 1).padStart(2, '0');
		gsap.killTweensOf([titleEl, textEl]);
		gsap.timeline()
			.to([titleEl, textEl], { yPercent: -30 * dir, autoAlpha: 0, duration: 0.25, ease: 'power2.in' })
			.add(() => {
				titleEl.textContent = li.querySelector('h2').textContent;
				textEl.textContent = li.querySelector('p').textContent;
			})
			.fromTo([titleEl, textEl], { yPercent: 30 * dir, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.55, ease: 'power3.out', stagger: 0.06 });
	}

	function update() {
		const segs = N - 1;
		const P = state.p * segs;
		const i = Math.min(Math.floor(P), segs - 1);
		const s = P - i; // avanzamento del passaggio i → i+1
		// piccola sosta a inizio e fine di ogni passaggio
		const t = gsap.utils.clamp(0, 1, (s - 0.08) / 0.84);
		const c = gsap.utils.clamp(0, 1, t / 0.9); // a c = 1 il rosone ha coperto lo schermo

		const A = slides[i], B = slides[i + 1];
		uniforms.uA.value = A.tex; uniforms.uAspA.value = A.aspect; uniforms.uFxA.value = A.fx;
		uniforms.uB.value = B.tex; uniforms.uAspB.value = B.aspect; uniforms.uFxB.value = B.fx;
		const sp = spiros[i % spiros.length];
		uniforms.uEnv.value = sp.tex;

		// crescita esponenziale da un forellino di 3 px fino a coprire gli angoli
		const halfDiag = Math.hypot(W, H) / 2;
		const rMax = (halfDiag / sp.envMin) * 1.04;
		const r0 = 3;
		const rad = t <= 0 ? 0 : r0 * Math.pow(rMax / r0, gsap.parseEase('sine.out')(c));
		uniforms.uRad.value = rad;
		const settle = Math.pow(1 - c, 2);
		uniforms.uSpin.value = settle * 1.6 * (i % 2 ? -1 : 1);
		uniforms.uTwist.value = reduceMotion ? 0 : settle * 1.9;
		uniforms.uLines.value = t <= 0 ? 0 : 1 - gsap.utils.clamp(0, 1, (c - 0.55) / 0.4);

		// tracciato SVG: si disegna dal centro e poi svanisce
		if (activeSpiro !== i) {
			activeSpiro = i;
			tracePath.setAttribute('d', sp.d);
			tracePath.setAttribute('pathLength', '1');
		}
		const draw = gsap.utils.clamp(0, 1, c / 0.45);
		const fade = t <= 0 ? 0 : 1 - gsap.utils.clamp(0, 1, (c - 0.5) / 0.42);
		tracePath.style.strokeDasharray = '1 1';
		tracePath.style.strokeDashoffset = String(1 - draw);
		traceSvg.style.opacity = (fade * 0.9).toFixed(3);
		// la viewBox si stringe attorno al rosone: così il tratto resta sottile a ogni scala
		if (rad > 0) {
			const h = Math.min(W, H) / (2 * rad);
			traceSvg.setAttribute('viewBox', `${-h} ${-h} ${2 * h} ${2 * h}`);
			traceG.setAttribute('transform', `rotate(${(uniforms.uSpin.value * 180) / Math.PI})`);
		}

		setCaption(Math.min(N - 1, i + (c > 0.6 ? 1 : 0)));
		dirty = true;
	}

	ScrollTrigger.create({
		trigger: pin,
		start: 'top top',
		end: () => '+=' + (N - 1) * window.innerHeight * 1.25,
		pin: true,
		scrub: 0.8,
		onUpdate: (self) => {
			state.p = self.progress;
			update();
		},
		onRefresh: (self) => {
			state.p = self.progress;
			update();
		},
	});

	gsap.ticker.add(() => {
		if (!dirty) return;
		dirty = false;
		renderer.render(scene, camera);
	});
	update();
}
