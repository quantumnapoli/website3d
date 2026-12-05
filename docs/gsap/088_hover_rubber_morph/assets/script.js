// 088 · Hover Rubber Morph
// Ogni foto è un piano WebGL molto suddiviso, agganciato al suo riquadro nel DOM (camera ortografica in px).
// - Il cursore preme la superficie come gomma: i vertici si allontanano (rigonfiamento) e la luce segue le pendenze;
//   all'uscita una molla elastica GSAP la riporta piatta, con un piccolo rimbalzo.
// - Con il morphing la cornice passa da rettangolo a forma organica ondulata (SDF nel fragment shader) e
//   l'immagine diventa la gemella lungo le pieghe: le creste cambiano per prime.
// - Sotto ogni foto un'ombra morbida disegnata dalla stessa SDF.
// Su touch il morphing segue lo scroll (completo quando la foto è al centro) e il tap lo inverte con una "pressione".
import * as THREE from 'three';

const riduci = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let touch = window.matchMedia('(hover: none), (pointer: coarse)').matches;

const lenis = new Lenis({ lerp: 0.09 });
gsap.ticker.add((t) => lenis.raf(t * 1000));
gsap.ticker.lagSmoothing(0);

const canvas = document.querySelector('.rm-canvas');
const figures = [...document.querySelectorAll('.rm-item')];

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
	const geoFoto = new THREE.PlaneGeometry(1, 1, 96, 120);
	const geoOmbra = new THREE.PlaneGeometry(1, 1);
	const loader = new THREE.TextureLoader();

	// funzioni condivise: forma della cornice (SDF) e onde del bordo
	const glslForma = /* glsl */ `
		float sdRoundBox(vec2 p, vec2 b, float r) {
			vec2 q = abs(p) - b + r;
			return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
		}
		// distanza dalla cornice in unità dell'altezza: < 0 dentro
		float forma(vec2 uv, float aspect, float p, float t) {
			vec2 q = (uv - 0.5) * vec2(aspect, 1.0);
			vec2 hb = vec2(aspect, 1.0) * 0.5;
			float rad = 0.2 * p;
			float ang = atan(q.y, q.x);
			float onda = sin(ang * 5.0 + t * 1.3) * 0.55 + sin(ang * 3.0 - t * 0.9 + 1.7) * 0.45;
			float inset = 0.035 * p;
			return sdRoundBox(q, hb - inset, rad) + onda * 0.03 * p;
		}
	`;

	const vertexFoto = /* glsl */ `
		uniform vec2 uMouse;    // cursore in uv (con ritardo, per la sensazione di gomma)
		uniform float uPress;   // pressione 0..1 (molla elastica: può andare sotto zero)
		uniform float uP;       // morphing 0..1
		uniform float uAspect;
		uniform float uTime;
		varying vec2 vUv;
		varying float vH;       // altezza della superficie
		varying float vFold;    // piega del morphing -1..1
		void main() {
			vUv = uv;
			vec3 p = position;
			vec2 d = (uv - uMouse) * vec2(uAspect, 1.0);
			float r2 = dot(d, d);
			float fall = exp(-r2 * 7.0);
			// rigonfiamento: i vertici vicini al cursore si allontanano da lui
			p.xy += (uv - uMouse) * fall * uPress * 0.24;
			float h = fall * uPress;
			// pieghe del morphing: massime a metà trasformazione
			float fold = sin(uv.x * 8.0 + uTime * 1.1 + sin(uv.y * 3.5 + uTime * 0.7) * 1.6) * sin(uv.y * 6.0 - uTime * 0.8);
			float mid = sin(uP * 3.14159);
			h += fold * 0.45 * mid;
			p.xy += vec2(fold * 0.006, -fold * 0.008) * mid;
			vH = h;
			vFold = fold;
			gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
		}
	`;

	const fragmentFoto = /* glsl */ `
		precision highp float;
		uniform sampler2D uA;
		uniform sampler2D uB;
		uniform vec2 uCoverA;
		uniform vec2 uCoverB;
		uniform float uP;
		uniform float uAspect;
		uniform float uTime;
		uniform vec2 uSize;
		varying vec2 vUv;
		varying float vH;
		varying float vFold;
		${glslForma}
		vec2 coverUv(vec2 uv, vec2 c) { return (uv - 0.5) * c + 0.5; }
		void main() {
			float sd = forma(vUv, uAspect, uP, uTime);
			float fw = max(fwidth(sd), 1.0 / uSize.y);
			float alpha = 1.0 - smoothstep(-fw, fw, sd);
			if (alpha <= 0.0) discard;

			// normale dalla pendenza della superficie (derivate in schermo)
			vec2 slope = vec2(dFdx(vH), dFdy(vH)) * uSize.y * 0.06;
			vec3 n = normalize(vec3(-slope, 1.0));
			vec3 L = normalize(vec3(-0.45, 0.55, 0.7));

			// l'immagine si sposta un poco con la pendenza, come una pellicola tesa
			vec2 uv = vUv - slope * 0.018;
			vec3 a = texture2D(uA, coverUv(uv, uCoverA)).rgb;
			vec3 b = texture2D(uB, coverUv(uv, uCoverB)).rgb;
			// dissolvenza lungo le pieghe: le creste cambiano per prime
			float f = 0.5 + 0.5 * vFold;
			float m = smoothstep(f - 0.22, f + 0.22, uP * 1.5 - 0.25);
			vec3 col = mix(a, b, m);

			float shade = 1.0 + 0.55 * (dot(n, L) - L.z);
			float spec = pow(max(dot(reflect(-L, n), vec3(0.0, 0.0, 1.0)), 0.0), 24.0) * (1.0 - n.z) * 6.0;
			col = col * shade + vec3(1.0, 0.98, 0.95) * spec * 0.35;
			gl_FragColor = vec4(col, alpha);
			#include <colorspace_fragment>
		}
	`;

	const vertexOmbra = /* glsl */ `
		varying vec2 vUv;
		void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
	`;
	const fragmentOmbra = /* glsl */ `
		precision highp float;
		uniform float uP;
		uniform float uPress;
		uniform float uAspect;
		uniform float uTime;
		uniform float uPad;     // margine dell'ombra rispetto alla foto (frazione)
		varying vec2 vUv;
		${glslForma}
		void main() {
			// riporta le uv dell'ombra nello spazio della foto, spostata in basso
			vec2 uv = (vUv - 0.5) * (1.0 + 2.0 * uPad) + 0.5 + vec2(0.0, 0.035 + 0.02 * uPress);
			float sd = forma(uv, uAspect, uP, uTime);
			float blur = 0.05 + 0.05 * uPress + 0.03 * uP;
			float a = 1.0 - smoothstep(-blur, blur, sd);
			gl_FragColor = vec4(vec3(0.05, 0.06, 0.05), a * (0.16 + 0.12 * uPress));
		}
	`;

	const items = figures.map((fig) => {
		const frame = fig.querySelector('.rm-frame');
		const img = frame.querySelector('img');
		const uniforms = {
			uA: { value: null }, uB: { value: null },
			uCoverA: { value: new THREE.Vector2(1, 1) }, uCoverB: { value: new THREE.Vector2(1, 1) },
			uP: { value: 0 }, uPress: { value: 0 }, uMouse: { value: new THREE.Vector2(0.5, 0.5) },
			uAspect: { value: 0.8 }, uTime: { value: 0 }, uSize: { value: new THREE.Vector2(1, 1) },
			uPad: { value: 0.24 },
		};
		const foto = new THREE.Mesh(geoFoto, new THREE.ShaderMaterial({
			uniforms, vertexShader: vertexFoto, fragmentShader: fragmentFoto, transparent: true,
		}));
		const ombra = new THREE.Mesh(geoOmbra, new THREE.ShaderMaterial({
			uniforms, vertexShader: vertexOmbra, fragmentShader: fragmentOmbra, transparent: true, depthWrite: false,
		}));
		ombra.renderOrder = 0;
		foto.renderOrder = 1;
		foto.visible = ombra.visible = false;
		scene.add(ombra, foto);
		return {
			fig, frame, img, foto, ombra, uniforms,
			srcA: img.currentSrc || img.src, srcB: fig.dataset.b,
			aspA: 1, aspB: 1, top: 0, left: 0, w: 1, h: 1,
			state: { p: 0, press: 0 },
			mouse: new THREE.Vector2(0.5, 0.5),
			flip: false, scrollP: 0,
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
		it.uniforms.uA.value = a;
		it.uniforms.uB.value = b;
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

	function misura() {
		const W = window.innerWidth, H = window.innerHeight;
		renderer.setSize(W, H, false);
		camera.left = -W / 2; camera.right = W / 2; camera.top = H / 2; camera.bottom = -H / 2;
		camera.updateProjectionMatrix();
		const sy = window.scrollY;
		for (const it of items) {
			const r = it.frame.getBoundingClientRect();
			it.top = r.top + sy; it.left = r.left; it.w = r.width; it.h = r.height;
			it.foto.scale.set(r.width, r.height, 1);
			const pad = it.uniforms.uPad.value;
			it.ombra.scale.set(r.width * (1 + 2 * pad), r.height * (1 + 2 * pad), 1);
			const pa = r.width / r.height;
			it.uniforms.uAspect.value = pa;
			it.uniforms.uSize.value.set(r.width, r.height);
			cover(it.aspA, pa, it.uniforms.uCoverA.value);
			cover(it.aspB, pa, it.uniforms.uCoverB.value);
		}
	}
	window.addEventListener('resize', misura);
	if (document.fonts) document.fonts.ready.then(misura);

	// ---------- interazione ----------
	const uvDa = (it, e) => {
		const r = it.frame.getBoundingClientRect();
		return [(e.clientX - r.left) / r.width, 1 - (e.clientY - r.top) / r.height];
	};

	items.forEach((it) => {
		const durata = riduci ? 0.01 : 1.3;
		it.frame.addEventListener('pointerenter', (e) => {
			if (e.pointerType !== 'mouse') return;
			const [u, v] = uvDa(it, e);
			it.mouse.set(u, v);
			it.uniforms.uMouse.value.set(u, v);
			gsap.to(it.state, { p: 1, duration: durata * (1 - it.state.p * 0.5), ease: 'power2.inOut', overwrite: 'auto' });
			gsap.to(it.state, { press: 1, duration: 0.7, ease: 'power3.out', overwrite: 'auto' });
		});
		it.frame.addEventListener('pointermove', (e) => {
			if (e.pointerType !== 'mouse') return;
			const [u, v] = uvDa(it, e);
			it.mouse.set(u, v);
		});
		it.frame.addEventListener('pointerleave', (e) => {
			if (e.pointerType !== 'mouse') return;
			gsap.to(it.state, { p: 0, duration: durata * 0.85 * Math.max(it.state.p, 0.4), ease: 'power2.inOut', overwrite: 'auto' });
			// molla elastica: la gomma torna piatta con un piccolo rimbalzo
			gsap.to(it.state, { press: 0, duration: riduci ? 0.01 : 1.6, ease: 'elastic.out(1.1, 0.32)', overwrite: 'auto' });
		});
		// tap su touch: "pressione" nel punto toccato e inversione del morphing
		it.frame.addEventListener('pointerdown', (e) => {
			if (e.pointerType === 'mouse') return;
			touch = true;
			const [u, v] = uvDa(it, e);
			it.mouse.set(u, v);
			it.uniforms.uMouse.value.set(u, v);
			it.flip = !it.flip;
			gsap.timeline({ overwrite: 'auto' })
				.to(it.state, { press: 1, duration: 0.25, ease: 'power2.out' })
				.to(it.state, { press: 0, duration: 1.4, ease: 'elastic.out(1.1, 0.3)' });
		});
	});

	// ---------- loop ----------
	gsap.ticker.add((time) => {
		const W = window.innerWidth, H = window.innerHeight;
		const sy = window.scrollY;
		for (const it of items) {
			const top = it.top - sy;
			const vis = it.ready && top < H + 120 && top + it.h > -120;
			it.foto.visible = it.ombra.visible = !!vis;
			if (!vis) continue;
			const x = it.left + it.w / 2 - W / 2, y = H / 2 - (top + it.h / 2);
			it.foto.position.set(x, y, 0);
			it.ombra.position.set(x, y, -1);

			const u = it.uniforms;
			if (touch) {
				const c = (top + it.h / 2 - H / 2) / (H * 0.5);
				const target = 1 - THREE.MathUtils.smoothstep(c, -0.04, 0.62);
				it.scrollP += (target - it.scrollP) * 0.12;
				u.uP.value = it.flip ? 1 - it.scrollP : it.scrollP;
			} else {
				u.uP.value = it.state.p;
			}
			u.uPress.value = it.state.press;
			// il punto di pressione insegue il cursore con ritardo: sensazione di materia elastica
			u.uMouse.value.lerp(it.mouse, 0.12);
			u.uTime.value = riduci ? 0 : time;
		}
		renderer.render(scene, camera);
	});
}
