// 087 · Hover Liquid Morph
// Ogni foto è un piano WebGL agganciato al suo riquadro nel DOM (camera ortografica in pixel).
// Al passaggio del puntatore parte un morphing liquido verso la foto gemella: un fronte irregolare
// nasce dal punto d'ingresso e si allarga; dentro il fronte entrambe le immagini sono deformate da un
// campo di rumore fbm che scorre (A spinta avanti, B che arriva da dietro) con aberrazione cromatica.
// Su touch il morphing segue lo scroll (pieno quando la foto è al centro) e il tap lo inverte.
import * as THREE from 'three';

const riduci = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let touch = window.matchMedia('(hover: none), (pointer: coarse)').matches;

const lenis = new Lenis({ lerp: 0.09 });
gsap.ticker.add((t) => lenis.raf(t * 1000));
gsap.ticker.lagSmoothing(0);

const canvas = document.querySelector('.lm-canvas');
const figures = [...document.querySelectorAll('.lm-item')];

let renderer;
try {
	renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
} catch (err) {
	console.info('WebGL non disponibile: restano le immagini HTML');
}
if (renderer) init();

function init() {
	renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
	const scene = new THREE.Scene();
	const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -10, 10);
	const geometry = new THREE.PlaneGeometry(1, 1);
	const loader = new THREE.TextureLoader();

	const vertexShader = /* glsl */ `
		varying vec2 vUv;
		void main() {
			vUv = uv;
			gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
		}
	`;

	const fragmentShader = /* glsl */ `
		precision highp float;
		uniform sampler2D uA;
		uniform sampler2D uB;
		uniform vec2 uCoverA;   // scala uv per object-fit: cover
		uniform vec2 uCoverB;
		uniform float uP;       // avanzamento del morphing 0..1
		uniform vec2 uOrigin;   // punto da cui nasce il fronte (uv del piano)
		uniform vec2 uMouse;    // puntatore in uv del piano
		uniform float uHover;   // presenza del puntatore sulla foto 0..1
		uniform float uAspect;  // larghezza / altezza del piano
		uniform float uTime;
		varying vec2 vUv;

		float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
		float noise(vec2 p) {
			vec2 i = floor(p), f = fract(p);
			vec2 u = f * f * (3.0 - 2.0 * f);
			return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
		}
		float fbm(vec2 p) {
			float v = 0.0, a = 0.5;
			for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.03 + 17.1; a *= 0.5; }
			return v;
		}
		vec2 coverUv(vec2 uv, vec2 c) { return (uv - 0.5) * c + 0.5; }
		vec3 sampleRGB(sampler2D t, vec2 uv, vec2 c, vec2 off) {
			// aberrazione cromatica: i tre canali leggono in punti leggermente diversi
			return vec3(
				texture2D(t, coverUv(uv + off, c)).r,
				texture2D(t, coverUv(uv, c)).g,
				texture2D(t, coverUv(uv - off, c)).b
			);
		}

		void main() {
			vec2 uv = vUv;
			vec2 asp = vec2(uAspect, 1.0);
			float t = uTime;

			// increspatura morbida attorno al puntatore mentre si è sopra la foto
			vec2 dm = (uv - uMouse) * asp;
			float lm = length(dm);
			uv += normalize(dm + 1e-5) / asp * sin(lm * 34.0 - t * 3.2) * exp(-lm * 7.0) * 0.010 * uHover;

			// campo di flusso: gradiente "finto" da due fbm sfasati che scorrono
			vec2 q = uv * asp * 2.2;
			vec2 flow = vec2(fbm(q + vec2(0.0, t * 0.18)), fbm(q + vec2(5.2, 1.3) - vec2(t * 0.15, 0.0))) - 0.5;

			// fronte irregolare che nasce dal punto d'ingresso e si allarga
			float d = length((uv - uOrigin) * asp);
			float n = fbm(uv * asp * 3.0 + t * 0.12);
			// raggio che copre tutta la foto: distanza dall'origine all'angolo più lontano, più la banda
			vec2 o = uOrigin * asp;
			float reach = max(max(length(o), length(o - vec2(asp.x, 0.0))), max(length(o - vec2(0.0, 1.0)), length(o - asp))) + 0.36;
			float R = uP * reach;
			float tl = 1.0 - smoothstep(R - 0.24, R, d + (n - 0.5) * 0.42);
			if (uP <= 0.001) tl = 0.0;
			if (uP >= 0.999) tl = 1.0;

			// banda del fronte: dove la trasformazione è in corso la deformazione è massima
			float band = 4.0 * tl * (1.0 - tl);
			float k = 0.22;
			vec2 warpA = flow * k * (tl + band * 0.6);          // A spinta avanti
			vec2 warpB = -flow * k * ((1.0 - tl) + band * 0.6); // B arriva da dietro
			vec2 ca = flow * 0.035 * band + (uv - uOrigin) * 0.006 * band;

			vec3 colA = sampleRGB(uA, uv + warpA, uCoverA, ca);
			vec3 colB = sampleRGB(uB, uv + warpB, uCoverB, ca);
			vec3 col = mix(colA, colB, smoothstep(0.0, 1.0, tl));

			// leggero bagliore sul fronte, come un velo d'acqua
			col += vec3(0.95, 0.93, 0.88) * pow(band, 3.0) * 0.07;
			gl_FragColor = vec4(col, 1.0);
			#include <colorspace_fragment>
		}
	`;

	const items = figures.map((fig) => {
		const frame = fig.querySelector('.lm-frame');
		const img = frame.querySelector('img');
		const material = new THREE.ShaderMaterial({
			uniforms: {
				uA: { value: null }, uB: { value: null },
				uCoverA: { value: new THREE.Vector2(1, 1) }, uCoverB: { value: new THREE.Vector2(1, 1) },
				uP: { value: 0 }, uOrigin: { value: new THREE.Vector2(0.5, 0.5) }, uMouse: { value: new THREE.Vector2(0.5, 0.5) },
				uHover: { value: 0 }, uAspect: { value: 1 }, uTime: { value: 0 },
			},
			vertexShader,
			fragmentShader,
		});
		const mesh = new THREE.Mesh(geometry, material);
		mesh.visible = false;
		scene.add(mesh);
		return {
			fig, frame, img, mesh, material,
			srcA: img.currentSrc || img.src, srcB: fig.dataset.b,
			aspA: 4 / 3, aspB: 4 / 3,
			top: 0, left: 0, w: 1, h: 1,
			state: { p: 0, hover: 0 },
			mouse: new THREE.Vector2(0.5, 0.5),
			origin: new THREE.Vector2(0.5, 0.5),
			inside: false,
			flip: false, // su touch: il tap inverte il morphing
			scrollP: 0,
		};
	});

	const carica = (src) => new Promise((ok) => loader.load(src, (tex) => {
		tex.colorSpace = THREE.SRGBColorSpace;
		tex.anisotropy = 4;
		ok(tex);
	}, undefined, () => ok(null)));

	Promise.all(items.map(async (it) => {
		const [a, b] = await Promise.all([carica(it.srcA), carica(it.srcB)]);
		if (!a || !b) return;
		it.material.uniforms.uA.value = a;
		it.material.uniforms.uB.value = b;
		it.aspA = a.image.width / a.image.height;
		it.aspB = b.image.width / b.image.height;
		it.ready = true;
	})).then(() => {
		misura();
		document.documentElement.classList.add('gl-ready');
	});

	const cover = (imgAsp, planeAsp, v) => {
		if (imgAsp > planeAsp) v.set(planeAsp / imgAsp, 1); else v.set(1, imgAsp / planeAsp);
	};

	// misura dei riquadri in coordinate di documento (solo al resize)
	function misura() {
		const W = window.innerWidth, H = window.innerHeight;
		renderer.setSize(W, H, false);
		camera.left = -W / 2; camera.right = W / 2; camera.top = H / 2; camera.bottom = -H / 2;
		camera.updateProjectionMatrix();
		const sy = window.scrollY;
		for (const it of items) {
			const r = it.frame.getBoundingClientRect();
			it.top = r.top + sy; it.left = r.left; it.w = r.width; it.h = r.height;
			it.mesh.scale.set(r.width, r.height, 1);
			const pa = r.width / r.height;
			it.material.uniforms.uAspect.value = pa;
			cover(it.aspA, pa, it.material.uniforms.uCoverA.value);
			cover(it.aspB, pa, it.material.uniforms.uCoverB.value);
		}
	}
	window.addEventListener('resize', misura);
	if (document.fonts) document.fonts.ready.then(misura);

	// ---------- interazione ----------
	const uvDa = (it, e) => {
		const r = it.frame.getBoundingClientRect();
		return [THREE.MathUtils.clamp((e.clientX - r.left) / r.width, 0, 1), THREE.MathUtils.clamp(1 - (e.clientY - r.top) / r.height, 0, 1)];
	};

	items.forEach((it) => {
		const durata = riduci ? 0.01 : 1.15;
		it.frame.addEventListener('pointerenter', (e) => {
			if (e.pointerType !== 'mouse') return;
			const [u, v] = uvDa(it, e);
			// il fronte nasce dove entri, solo se il morphing era (quasi) a riposo
			if (it.state.p < 0.15) it.origin.set(u, v);
			it.mouse.set(u, v);
			it.inside = true;
			gsap.to(it.state, { p: 1, duration: durata * (1 - it.state.p * 0.5), ease: 'power2.inOut', overwrite: 'auto' });
			gsap.to(it.state, { hover: 1, duration: 0.5, ease: 'power2.out' });
		});
		it.frame.addEventListener('pointermove', (e) => {
			if (e.pointerType !== 'mouse') return;
			const [u, v] = uvDa(it, e);
			it.mouse.set(u, v);
		});
		it.frame.addEventListener('pointerleave', (e) => {
			if (e.pointerType !== 'mouse') return;
			it.inside = false;
			gsap.to(it.state, { p: 0, duration: durata * 0.85 * Math.max(it.state.p, 0.4), ease: 'power2.inOut', overwrite: 'auto' });
			gsap.to(it.state, { hover: 0, duration: 0.6, ease: 'power2.out' });
		});
		// tap su touch: inverte il morphing e sposta l'origine sul punto toccato
		it.frame.addEventListener('pointerdown', (e) => {
			if (e.pointerType === 'mouse') return;
			touch = true;
			const [u, v] = uvDa(it, e);
			it.origin.set(u, v);
			it.mouse.set(u, v);
			it.flip = !it.flip;
			gsap.fromTo(it.state, { hover: 1 }, { hover: 0, duration: 1.2, ease: 'power2.out' });
		});
	});

	// ---------- loop ----------
	gsap.ticker.add((time) => {
		const W = window.innerWidth, H = window.innerHeight;
		const sy = window.scrollY;
		for (const it of items) {
			const top = it.top - sy;
			const vis = it.ready && top < H + 100 && top + it.h > -100;
			it.mesh.visible = !!vis;
			if (!vis) continue;
			it.mesh.position.set(it.left + it.w / 2 - W / 2, H / 2 - (top + it.h / 2), 0);

			const u = it.material.uniforms;
			if (touch) {
				// parte quando la foto sale verso il centro dello schermo e si completa al centro
				const c = (top + it.h / 2 - H / 2) / (H * 0.5);
				const target = 1 - THREE.MathUtils.smoothstep(c, -0.04, 0.62);
				it.scrollP += (target - it.scrollP) * 0.12;
				const p = it.flip ? 1 - it.scrollP : it.scrollP;
				u.uP.value = p;
				// senza un tap il fronte sale dal bordo inferiore, come la foto
				if (!it.flip && it.scrollP < 0.05) it.origin.set(0.5, 0.0);
			} else {
				u.uP.value = it.state.p;
				// mentre sei sopra, l'origine del fronte segue piano il cursore
				if (it.inside) it.origin.lerp(it.mouse, 0.03);
			}
			u.uOrigin.value.copy(it.origin);
			u.uMouse.value.lerp(it.mouse, 0.15);
			u.uHover.value = it.state.hover;
			u.uTime.value = riduci ? 0 : time;
		}
		renderer.render(scene, camera);
	});
}
