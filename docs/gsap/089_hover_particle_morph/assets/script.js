// 089 · Hover Particle Morph
// Ogni foto è una nuvola di punti (uno per cella di una griglia, ~30k). Al passaggio del puntatore i punti
// si staccano partendo dal cursore, volano in un campo di flusso senza divergenza (curl) e si rimettono
// in ordine formando la foto gemella. Il percorso non è casuale: i punti delle due foto sono accoppiati
// per luminosità (il k-esimo più chiaro di A va dove sta il k-esimo più chiaro di B), così la seconda
// immagine "nasce" dalla prima. A riposo un piano con la texture vera tiene la foto nitida.
// Touch: il morphing segue lo scroll mentre la foto attraversa il centro dello schermo; il tap lo inverte.
import * as THREE from 'three';

const lenis = new Lenis({ lerp: 0.09 });
gsap.ticker.add((t) => lenis.raf(t * 1000));
gsap.ticker.lagSmoothing(0);

const canvas = document.querySelector('.pm-canvas');
const figures = [...document.querySelectorAll('.pm-item')];
const hoverMode = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const isSmall = () => window.innerWidth < 760;

let renderer;
try {
	renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true });
} catch (err) {
	console.info('WebGL non disponibile: restano le foto HTML');
}
if (renderer) init();

function init() {
	const dpr = Math.min(window.devicePixelRatio, 2);
	renderer.setPixelRatio(dpr);
	const scene = new THREE.Scene();
	const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -10, 10);
	const loader = new THREE.TextureLoader();
	const planeGeo = new THREE.PlaneGeometry(1, 1);

	// ---------- shader dei punti ----------
	const pointsVertex = /* glsl */ `
		uniform sampler2D uTexA;
		uniform sampler2D uTexB;
		uniform vec2 uCoverA;
		uniform vec2 uCoverB;
		uniform vec2 uSize;      // dimensioni della foto in px CSS
		uniform float uProgress; // 0 = foto A, 1 = foto B
		uniform vec2 uOrigin;    // punto da cui parte l'onda (uv, v verso il basso)
		uniform float uTime;
		uniform float uPoint;    // lato del punto in px del dispositivo
		uniform float uFly;      // ampiezza del volo (0 con reduced motion)
		attribute vec2 aStart;   // cella in A (uv, v verso il basso)
		attribute vec2 aEnd;     // cella in B
		attribute vec3 aRand;
		varying vec3 vColor;
		varying float vLift;

		// curl di un potenziale fatto di seni: campo di flusso senza divergenza, i punti girano senza ammassarsi
		vec2 flow(vec2 p, float t) {
			float a = 1.7 * p.x + t;
			float b = 1.3 * p.y - 0.6 * t;
			float c = 3.1 * p.y + 2.3 * p.x + 1.1 * t;
			float dx = 1.7 * cos(a) * cos(b) + 1.15 * cos(c);
			float dy = -1.3 * sin(a) * sin(b) + 1.55 * cos(c);
			return vec2(dy, -dx);
		}
		vec2 coverUv(vec2 uv, vec2 s) {
			vec2 c = (uv - 0.5) * s + 0.5;
			return vec2(c.x, 1.0 - c.y); // la texture ha la v verso l'alto
		}

		void main() {
			// ritardo per punto: prima partono quelli vicini al cursore
			float d = distance(aStart, uOrigin);
			float start = d * 0.55 + aRand.x * 0.14;
			float t = clamp((uProgress * 1.54 - start) / 0.62, 0.0, 1.0);
			float e = t * t * (3.0 - 2.0 * t);
			float lift = sin(3.14159265 * t);

			vec2 sp = (aStart - 0.5) * uSize;
			vec2 ep = (aEnd - 0.5) * uSize;
			vec2 pos = mix(sp, ep, e);
			// volo: vento curl + una spinta via dal cursore, nulli agli estremi
			vec2 q = mix(aStart, aEnd, e) * 2.6 + aRand.yz * 0.7;
			vec2 f = flow(q, uTime * 0.35 + aRand.x * 2.0);
			pos += f * lift * uSize.x * 0.06 * (0.55 + aRand.y) * uFly;
			vec2 away = aStart - uOrigin;
			pos += normalize(away + 1e-4) * lift * uSize.x * 0.045 * aRand.z * uFly;

			vec3 colA = texture2D(uTexA, coverUv(aStart, uCoverA)).rgb;
			vec3 colB = texture2D(uTexB, coverUv(aEnd, uCoverB)).rgb;
			vColor = mix(colA, colB, smoothstep(0.3, 0.7, t));
			vLift = lift;

			gl_PointSize = uPoint * (1.0 - 0.42 * lift);
			gl_Position = projectionMatrix * modelViewMatrix * vec4(pos.x, -pos.y, 0.0, 1.0);
		}
	`;
	const pointsFragment = /* glsl */ `
		precision highp float;
		varying vec3 vColor;
		varying float vLift;
		void main() {
			// a riposo quadrati pieni (niente buchi), in volo dischetti
			vec2 c = gl_PointCoord - 0.5;
			if (vLift > 0.08 && dot(c, c) > 0.25) discard;
			gl_FragColor = vec4(vColor, 1.0);
			#include <colorspace_fragment>
		}
	`;

	// ---------- shader del piano a riposo (foto nitida) ----------
	const planeVertex = /* glsl */ `
		varying vec2 vUv;
		void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
	`;
	const planeFragment = /* glsl */ `
		precision highp float;
		uniform sampler2D uTex;
		uniform vec2 uCover;
		uniform float uOpacity;
		varying vec2 vUv;
		void main() {
			vec2 uv = (vUv - 0.5) * uCover + 0.5;
			gl_FragColor = vec4(texture2D(uTex, uv).rgb, uOpacity);
			#include <colorspace_fragment>
		}
	`;

	const items = figures.map((fig) => {
		const frame = fig.querySelector('.pm-frame');
		const img = frame.querySelector('img');
		const pointsMat = new THREE.ShaderMaterial({
			uniforms: {
				uTexA: { value: null }, uTexB: { value: null },
				uCoverA: { value: new THREE.Vector2(1, 1) }, uCoverB: { value: new THREE.Vector2(1, 1) },
				uSize: { value: new THREE.Vector2(1, 1) },
				uProgress: { value: 0 }, uOrigin: { value: new THREE.Vector2(0.5, 0.5) },
				uTime: { value: 0 }, uPoint: { value: 2 }, uFly: { value: reduced ? 0 : 1 },
			},
			vertexShader: pointsVertex,
			fragmentShader: pointsFragment,
			depthTest: false,
		});
		const planeMat = new THREE.ShaderMaterial({
			uniforms: { uTex: { value: null }, uCover: { value: new THREE.Vector2(1, 1) }, uOpacity: { value: 1 } },
			vertexShader: planeVertex,
			fragmentShader: planeFragment,
			transparent: true,
			depthTest: false,
		});
		const plane = new THREE.Mesh(planeGeo, planeMat);
		const points = new THREE.Points(new THREE.BufferGeometry(), pointsMat);
		points.frustumCulled = false;
		points.renderOrder = 1;
		plane.visible = points.visible = false;
		scene.add(plane, points);
		return {
			fig, frame, img, plane, points, pointsMat, planeMat,
			texA: null, texB: null, state: { p: 0 }, shown: 0, inverted: false,
			left: 0, top: 0, w: 1, h: 1, built: '',
		};
	});

	const loadTex = (src) => new Promise((resolve) => {
		loader.load(src, (tex) => { tex.colorSpace = THREE.SRGBColorSpace; resolve(tex); }, undefined, () => resolve(null));
	});

	Promise.all(items.map(async (it) => {
		const [a, b] = await Promise.all([loadTex(it.img.currentSrc || it.img.src), loadTex(it.fig.dataset.twin)]);
		it.texA = a; it.texB = b;
	})).then(() => {
		if (items.some((it) => !it.texA || !it.texB)) return; // senza texture restano le foto HTML
		measure(true);
		document.documentElement.classList.add('gl-ready');
	});

	// fattori "cover" per una texture dentro un riquadro
	function cover(tex, w, h) {
		const ia = tex.image.width / tex.image.height;
		const fa = w / h;
		return ia > fa ? new THREE.Vector2(fa / ia, 1) : new THREE.Vector2(1, ia / fa);
	}

	// luminanza delle celle della griglia, con la foto ritagliata in modalità cover
	const scratch = document.createElement('canvas');
	const sctx = scratch.getContext('2d', { willReadFrequently: true });
	function sampleLum(image, cols, rows, coverScale) {
		scratch.width = cols; scratch.height = rows;
		const sw = image.width * coverScale.x;
		const sh = image.height * coverScale.y;
		sctx.drawImage(image, (image.width - sw) / 2, (image.height - sh) / 2, sw, sh, 0, 0, cols, rows);
		const d = sctx.getImageData(0, 0, cols, rows).data;
		const lum = new Float32Array(cols * rows);
		for (let i = 0; i < lum.length; i++) lum[i] = (0.2126 * d[i * 4] + 0.7152 * d[i * 4 + 1] + 0.0722 * d[i * 4 + 2]) / 255;
		return lum;
	}

	// costruisce la nuvola: griglia proporzionata al riquadro e accoppiamento per luminosità
	function build(it) {
		const area = it.w * it.h;
		const cap = isSmall() ? 13000 : 34000;
		const cell = Math.max(Math.sqrt(area / cap), isSmall() ? 2.2 : 2.3);
		const cols = Math.max(8, Math.round(it.w / cell));
		const rows = Math.max(8, Math.round(it.h / cell));
		const key = `${cols}x${rows}`;
		if (key === it.built) return;
		it.built = key;
		const n = cols * rows;
		const coverA = cover(it.texA, it.w, it.h);
		const coverB = cover(it.texB, it.w, it.h);
		const lumA = sampleLum(it.texA.image, cols, rows, coverA);
		const lumB = sampleLum(it.texB.image, cols, rows, coverB);
		// chiave = luminosità + un filo di posizione verticale: l'ordine dell'immagine non si perde del tutto
		const order = (lum) => {
			const idx = new Uint32Array(n);
			const k = new Float32Array(n);
			for (let i = 0; i < n; i++) { idx[i] = i; k[i] = lum[i] + 0.07 * (Math.floor(i / cols) / rows) + Math.random() * 0.004; }
			return Array.from(idx).sort((x, y) => k[x] - k[y]);
		};
		const oa = order(lumA);
		const ob = order(lumB);
		const aStart = new Float32Array(n * 2);
		const aEnd = new Float32Array(n * 2);
		const aRand = new Float32Array(n * 3);
		for (let j = 0; j < n; j++) {
			const s = oa[j];
			const e = ob[j];
			aStart[j * 2] = ((s % cols) + 0.5) / cols;
			aStart[j * 2 + 1] = (Math.floor(s / cols) + 0.5) / rows;
			aEnd[j * 2] = ((e % cols) + 0.5) / cols;
			aEnd[j * 2 + 1] = (Math.floor(e / cols) + 0.5) / rows;
			aRand[j * 3] = Math.random();
			aRand[j * 3 + 1] = Math.random();
			aRand[j * 3 + 2] = Math.random();
		}
		const g = new THREE.BufferGeometry();
		g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); // posizione calcolata nello shader
		g.setAttribute('aStart', new THREE.BufferAttribute(aStart, 2));
		g.setAttribute('aEnd', new THREE.BufferAttribute(aEnd, 2));
		g.setAttribute('aRand', new THREE.BufferAttribute(aRand, 3));
		it.points.geometry.dispose();
		it.points.geometry = g;
		const u = it.pointsMat.uniforms;
		u.uTexA.value = it.texA; u.uTexB.value = it.texB;
		u.uCoverA.value.copy(coverA); u.uCoverB.value.copy(coverB);
		u.uPoint.value = (it.w / cols) * dpr * 1.12;
	}

	function measure(force) {
		const W = window.innerWidth;
		const H = window.innerHeight;
		renderer.setSize(W, H, false);
		camera.left = -W / 2; camera.right = W / 2; camera.top = H / 2; camera.bottom = -H / 2;
		camera.updateProjectionMatrix();
		const sy = window.scrollY;
		for (const it of items) {
			if (!it.texA) continue;
			const r = it.frame.getBoundingClientRect();
			it.top = r.top + sy; it.left = r.left; it.w = r.width; it.h = r.height;
			if (force) it.built = '';
			build(it);
			it.pointsMat.uniforms.uSize.value.set(r.width, r.height);
			it.plane.scale.set(r.width, r.height, 1);
		}
	}
	let resizeTimer;
	window.addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(() => measure(false), 160); });
	if (document.fonts) document.fonts.ready.then(() => items[0].texA && measure(false));

	// ---------- interazione ----------
	const localUv = (it, e) => {
		const r = it.frame.getBoundingClientRect();
		return new THREE.Vector2(THREE.MathUtils.clamp((e.clientX - r.left) / r.width, 0, 1), THREE.MathUtils.clamp((e.clientY - r.top) / r.height, 0, 1));
	};
	items.forEach((it) => {
		const origin = it.pointsMat.uniforms.uOrigin.value;
		// desktop: hover. L'origine dell'onda si sposta solo a morphing fermo, così l'inversione a metà non salta
		it.frame.addEventListener('pointerenter', (e) => {
			if (e.pointerType !== 'mouse' || !hoverMode) return;
			if (it.state.p < 0.002) origin.copy(localUv(it, e));
			gsap.to(it.state, { p: 1, duration: reduced ? 0.8 : 2.1, ease: 'none', overwrite: true });
		});
		it.frame.addEventListener('pointerleave', (e) => {
			if (e.pointerType !== 'mouse' || !hoverMode) return;
			if (it.state.p > 0.998) origin.copy(localUv(it, e));
			gsap.to(it.state, { p: 0, duration: reduced ? 0.7 : 1.7, ease: 'none', overwrite: true });
		});
		// touch: il tap inverte il verso del morphing legato allo scroll
		it.frame.addEventListener('pointerup', (e) => {
			if (e.pointerType === 'mouse' && hoverMode) return;
			if (it.shown < 0.01 || it.shown > 0.99) origin.copy(localUv(it, e));
			it.inverted = !it.inverted;
		});
	});

	// ---------- loop ----------
	gsap.ticker.add((time) => {
		if (!items[0].texA || !items[0].built) return;
		const W = window.innerWidth;
		const H = window.innerHeight;
		const sy = window.scrollY;
		for (const it of items) {
			const top = it.top - sy;
			const onScreen = top < H + 100 && top + it.h > -100;
			let p;
			if (hoverMode) {
				p = it.state.p;
			} else {
				// la foto attraversa il centro: dal 72% al 30% dell'altezza dello schermo
				const c = (top + it.h / 2) / H;
				const s = THREE.MathUtils.clamp((0.72 - c) / 0.42, 0, 1);
				const target = it.inverted ? 1 - s : s;
				it.state.p += (target - it.state.p) * 0.12;
				if (Math.abs(target - it.state.p) < 0.0005) it.state.p = target;
				p = it.state.p;
				if (p < 0.002) it.pointsMat.uniforms.uOrigin.value.set(0.5, 1.0); // l'onda sale dal basso
			}
			it.shown = p;
			const x = it.left + it.w / 2 - W / 2;
			const y = H / 2 - (top + it.h / 2);
			it.plane.position.set(x, y, 0);
			it.points.position.set(x, y, 0);
			// piano nitido agli estremi, punti in mezzo (dissolvenza breve per nascondere il cambio)
			const fromA = p < 0.5;
			it.planeMat.uniforms.uTex.value = fromA ? it.texA : it.texB;
			it.planeMat.uniforms.uCover.value.copy(fromA ? it.pointsMat.uniforms.uCoverA.value : it.pointsMat.uniforms.uCoverB.value);
			const op = fromA ? 1 - THREE.MathUtils.smoothstep(p, 0.0, 0.035) : THREE.MathUtils.smoothstep(p, 0.965, 1.0);
			it.planeMat.uniforms.uOpacity.value = op;
			it.plane.visible = onScreen && op > 0.001;
			it.points.visible = onScreen && p > 0.0005 && p < 0.9995;
			it.pointsMat.uniforms.uProgress.value = p;
			it.pointsMat.uniforms.uTime.value = time;
		}
		renderer.render(scene, camera);
	});
}
