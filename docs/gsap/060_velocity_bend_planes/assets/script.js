// 060 · Velocity Bend Planes
// Ogni immagine della griglia è un piano WebGL agganciato al suo slot nel DOM (camera ortografica
// in pixel). Il vertex shader piega il piano in modo quadratico in base alla velocità di scroll;
// all'hover il piano rimpicciolisce, si scurisce e prende un bordo, e il cursore dice "Apri progetto".
import * as THREE from 'three';

const lenis = new Lenis({ lerp: 0.085 });
gsap.ticker.add((t) => lenis.raf(t * 1000));
gsap.ticker.lagSmoothing(0);

const canvas = document.querySelector('.bend-canvas');
const cursor = document.querySelector('.bend-cursor');
const links = [...document.querySelectorAll('.bend-link')];

let renderer;
try {
	renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
} catch (err) {
	// senza WebGL restano le immagini del DOM
	console.info('WebGL non disponibile, uso le immagini HTML');
}

if (renderer) init();

function init() {
	renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
	const scene = new THREE.Scene();
	const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -1000, 1000);
	const geometry = new THREE.PlaneGeometry(1, 1, 24, 24);
	const loader = new THREE.TextureLoader();

	const vertexShader = /* glsl */ `
		uniform float uBend;   // flessione in unità dell'altezza del piano
		uniform float uHover;
		varying vec2 vUv;
		void main() {
			vUv = uv;
			vec3 p = position;
			float x = p.x * 2.0;            // -1..1 sulla larghezza
			p.y -= uBend * (1.0 - x * x);    // curva quadratica: il centro resta indietro
			p.xy *= 1.0 - 0.06 * uHover;     // all'hover il piano rientra
			gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
		}
	`;
	const fragmentShader = /* glsl */ `
		precision highp float;
		uniform sampler2D uTex;
		uniform vec2 uCover;   // scala uv per l'effetto object-fit: cover
		uniform vec2 uSize;    // dimensioni del piano in px
		uniform float uHover;
		varying vec2 vUv;
		void main() {
			vec2 uv = (vUv - 0.5) * uCover * (1.0 - 0.05 * uHover) + 0.5;
			vec3 col = texture2D(uTex, uv).rgb;
			col *= 1.0 - 0.38 * uHover;
			// bordo scuro di 2px che compare all'hover
			vec2 px = min(vUv, 1.0 - vUv) * uSize * (1.0 - 0.06 * uHover);
			float edge = 1.0 - step(2.0, min(px.x, px.y));
			col = mix(col, vec3(0.012), edge * uHover);
			gl_FragColor = vec4(col, 1.0);
			#include <colorspace_fragment>
		}
	`;

	const items = links.map((link) => {
		const img = link.querySelector('img');
		const figure = link.querySelector('figure');
		const material = new THREE.ShaderMaterial({
			uniforms: {
				uTex: { value: null },
				uCover: { value: new THREE.Vector2(1, 1) },
				uSize: { value: new THREE.Vector2(1, 1) },
				uBend: { value: 0 },
				uHover: { value: 0 },
			},
			vertexShader,
			fragmentShader,
		});
		const mesh = new THREE.Mesh(geometry, material);
		mesh.visible = false;
		scene.add(mesh);
		const item = { link, figure, img, mesh, material, top: 0, left: 0, w: 1, h: 1, hover: { v: 0 }, aspect: 4 / 3 };
		return item;
	});

	// caricamento delle texture
	Promise.all(items.map((item) => new Promise((resolve) => {
		loader.load(item.img.currentSrc || item.img.src, (tex) => {
			tex.colorSpace = THREE.SRGBColorSpace;
			tex.anisotropy = 4;
			item.material.uniforms.uTex.value = tex;
			item.aspect = tex.image.width / tex.image.height;
			item.mesh.visible = true;
			resolve();
		}, undefined, resolve);
	}))).then(() => {
		measure();
		document.documentElement.classList.add('gl-ready');
	});

	// misura degli slot (in coordinate di documento) solo al resize
	function measure() {
		const W = window.innerWidth;
		const H = window.innerHeight;
		renderer.setSize(W, H, false);
		camera.left = -W / 2; camera.right = W / 2;
		camera.top = H / 2; camera.bottom = -H / 2;
		camera.updateProjectionMatrix();
		const sy = window.scrollY;
		for (const it of items) {
			const r = it.figure.getBoundingClientRect();
			it.top = r.top + sy;
			it.left = r.left;
			it.w = r.width;
			it.h = r.height;
			it.mesh.scale.set(r.width, r.height, 1);
			const planeAspect = r.width / r.height;
			// cover: riduce l'asse in eccesso
			if (it.aspect > planeAspect) it.material.uniforms.uCover.value.set(planeAspect / it.aspect, 1);
			else it.material.uniforms.uCover.value.set(1, it.aspect / planeAspect);
			it.material.uniforms.uSize.value.set(r.width, r.height);
		}
	}
	window.addEventListener('resize', measure);
	if (document.fonts) document.fonts.ready.then(measure);

	// ---------- Hover, tap e cursore ----------
	const pointer = { x: -200, y: -200 };
	const cursorPos = { x: -200, y: -200 };
	let cursorShown = false;
	function showCursor(on) {
		if (on === cursorShown) return;
		cursorShown = on;
		gsap.to(cursor, { opacity: on ? 1 : 0, duration: 0.25, ease: 'power2.out', overwrite: 'auto' });
	}
	window.addEventListener('pointermove', (e) => { pointer.x = e.clientX; pointer.y = e.clientY; }, { passive: true });

	items.forEach((it) => {
		const to = (v) => gsap.to(it.hover, { v, duration: 0.6, ease: 'power3.out', overwrite: true });
		it.link.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { to(1); showCursor(true); } });
		it.link.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') { to(0); showCursor(false); } });
		it.link.addEventListener('focus', () => to(1));
		it.link.addEventListener('blur', () => to(0));
		// su touch il tap mostra lo stato hover per un istante
		it.link.addEventListener('pointerdown', (e) => {
			if (e.pointerType === 'mouse') return;
			pointer.x = cursorPos.x = e.clientX;
			pointer.y = cursorPos.y = e.clientY;
			to(1);
			showCursor(true);
			gsap.delayedCall(1.1, () => { to(0); showCursor(false); });
		});
		// demo: niente navigazione
		it.link.addEventListener('click', (e) => e.preventDefault());
	});

	// ---------- Loop ----------
	let lastScroll = window.scrollY;
	let bendPx = 0;
	gsap.ticker.add((time, deltaMs) => {
		const dt = Math.max(deltaMs, 1) / 16.667;
		const sy = window.scrollY;
		const vel = (sy - lastScroll) / dt;
		lastScroll = sy;
		const target = THREE.MathUtils.clamp(vel * 1.6, -90, 90);
		bendPx += (target - bendPx) * 0.12;

		const W = window.innerWidth;
		const H = window.innerHeight;
		for (const it of items) {
			const top = it.top - sy;
			it.mesh.position.set(it.left + it.w / 2 - W / 2, H / 2 - (top + it.h / 2), 0);
			// fuori schermo: non disegnare
			it.mesh.visible = !!it.material.uniforms.uTex.value && top < H + 200 && top + it.h > -200;
			it.material.uniforms.uBend.value = bendPx / it.h;
			it.material.uniforms.uHover.value = it.hover.v;
		}

		cursorPos.x += (pointer.x - cursorPos.x) * 0.22;
		cursorPos.y += (pointer.y - cursorPos.y) * 0.22;
		cursor.style.transform = `translate3d(${cursorPos.x}px, ${cursorPos.y}px, 0)`;

		renderer.render(scene, camera);
	});
}
