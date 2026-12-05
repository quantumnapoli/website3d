// 083 · Fog Tunnel Scroll
// Card dei progetti disposte a spirale lungo un tunnel immerso nella nebbia. Rotellina, trascinamento e tastiera
// muovono una posizione virtuale con inerzia; le card si riavvolgono all'infinito e il percorso curva in lontananza.
// Il titolo del progetto più vicino al piano di fuoco compare in sovrimpressione.
import * as THREE from 'three';

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const isSmall = window.matchMedia('(max-width: 700px)').matches;

const canvas = document.querySelector('.stage');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;

const BG = new THREE.Color('#0d0e11');
const scene = new THREE.Scene();
scene.background = BG;
scene.fog = new THREE.Fog(BG, 6, 40);

const camera = new THREE.PerspectiveCamera(isSmall ? 72 : 55, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(0, 0, 7);

// ---------- Contenuti ----------
const PROJECTS = [
	{ title: 'Atlante', meta: 'Identità visiva · progetto dimostrativo' },
	{ title: 'Marea', meta: 'Sito editoriale · progetto dimostrativo' },
	{ title: 'Fonderia', meta: 'Campagna · progetto dimostrativo' },
	{ title: 'Solstizio', meta: 'Esperienza 3D · progetto dimostrativo' },
	{ title: 'Calce', meta: 'Packaging · progetto dimostrativo' },
	{ title: 'Velluto', meta: 'Film di prodotto · progetto dimostrativo' },
	{ title: 'Orizzonte', meta: 'Installazione · progetto dimostrativo' },
];
const N_IMG = 7;
const CARDS = 14; // ogni progetto compare due volte nel giro
const SPACING = 4.6;
const LENGTH = CARDS * SPACING;
const NEAR_Z = 9; // oltre questa quota la card si riavvolge in fondo
const FOCUS_Z = -1.5; // piano di fuoco per scegliere il titolo

// ---------- Card ----------
const loader = new THREE.TextureLoader();
const textures = Array.from({ length: N_IMG }, (_, i) => {
	const t = loader.load(`../_media/${i + 1}.jpg`);
	t.colorSpace = THREE.SRGBColorSpace;
	t.anisotropy = 4;
	return t;
});

const cardGeo = new THREE.PlaneGeometry(1, 0.746, 1, 1);
const cardW = isSmall ? 2.3 : 3.1;
const cards = [];
for (let i = 0; i < CARDS; i++) {
	const mat = new THREE.MeshBasicMaterial({ map: textures[i % N_IMG], fog: true, transparent: true, side: THREE.DoubleSide });
	const mesh = new THREE.Mesh(cardGeo, mat);
	mesh.scale.set(cardW, cardW, 1);
	// spirale: angolo che ruota di card in card, ellisse più larga che alta
	const a = i * 2.39996 + 0.6; // angolo aureo
	mesh.userData = {
		base: -i * SPACING,
		ax: Math.cos(a) * (isSmall ? 1.35 : 3.0),
		ay: Math.sin(a) * (isSmall ? 1.8 : 1.55),
		project: i % N_IMG,
	};
	scene.add(mesh);
	cards.push(mesh);
}

// ---------- Anelli del tunnel ----------
const RINGS = 18;
const RING_SPACING = LENGTH / RINGS;
const ringGeo = new THREE.BufferGeometry().setFromPoints(
	Array.from({ length: 129 }, (_, i) => {
		const a = (i / 128) * Math.PI * 2;
		return new THREE.Vector3(Math.cos(a) * (isSmall ? 3.0 : 5.4), Math.sin(a) * (isSmall ? 3.6 : 3.2), 0);
	})
);
const ringMat = new THREE.LineBasicMaterial({ color: '#8b8c95', transparent: true, opacity: 0.35, fog: true });
const rings = Array.from({ length: RINGS }, (_, i) => {
	const l = new THREE.Line(ringGeo, ringMat);
	l.userData.base = -i * RING_SPACING;
	scene.add(l);
	return l;
});

// ---------- Polvere ----------
const DUST = 700;
const dustPos = new Float32Array(DUST * 3);
for (let i = 0; i < DUST; i++) {
	dustPos[i * 3] = (Math.random() - 0.5) * 12;
	dustPos[i * 3 + 1] = (Math.random() - 0.5) * 8;
	dustPos[i * 3 + 2] = -Math.random() * LENGTH;
}
const dustGeo = new THREE.BufferGeometry();
dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: '#c9c6bd', size: 0.035, transparent: true, opacity: 0.6, fog: true }));
scene.add(dust);

// ---------- Utilità ----------
const wrap = (v, min, max) => {
	const r = max - min;
	return ((((v - min) % r) + r) % r) + min;
};
// curva del percorso: in lontananza il tunnel piega a destra e scende un poco
function curveOffset(z, t) {
	const d = Math.max(0, camera.position.z - z);
	return {
		x: d * d * 0.0042 + Math.sin(d * 0.08 + t * 0.15) * d * 0.03,
		y: -d * d * 0.0016,
	};
}

// ---------- Input: rotellina, trascinamento, tastiera ----------
const state = { target: 0, current: 0, velocity: 0, lastInput: 0 };
const now = () => performance.now() / 1000;

window.addEventListener('wheel', (e) => {
	e.preventDefault();
	const delta = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
	state.target += delta * 0.006;
	state.lastInput = now();
}, { passive: false });

let drag = null;
canvas.addEventListener('pointerdown', (e) => {
	drag = { y: e.clientY, x: e.clientX };
	canvas.setPointerCapture(e.pointerId);
	canvas.classList.add('is-dragging');
	state.lastInput = now();
});
canvas.addEventListener('pointermove', (e) => {
	if (!drag) return;
	const dy = e.clientY - drag.y;
	const dx = e.clientX - drag.x;
	// trascinare verso l'alto (o a sinistra) fa avanzare
	state.target += (-dy - dx * 0.5) * (isSmall ? 0.03 : 0.02);
	drag = { y: e.clientY, x: e.clientX };
	state.lastInput = now();
});
const endDrag = () => { drag = null; canvas.classList.remove('is-dragging'); };
canvas.addEventListener('pointerup', endDrag);
canvas.addEventListener('pointercancel', endDrag);

window.addEventListener('keydown', (e) => {
	if (e.key === 'ArrowDown' || e.key === 'ArrowRight' || e.key === ' ') state.target += SPACING;
	if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') state.target -= SPACING;
	state.lastInput = now();
});

// ---------- Didascalia ----------
const numEl = document.querySelector('.caption__num');
const totEl = document.querySelector('.caption__tot');
const titleEl = document.querySelector('.caption__title');
const metaEl = document.querySelector('.caption__meta');
totEl.textContent = String(N_IMG).padStart(2, '0');
let shown = 0;
function showProject(idx, dir) {
	if (idx === shown) return;
	shown = idx;
	const p = PROJECTS[idx];
	gsap.killTweensOf(titleEl);
	gsap.to(titleEl, {
		yPercent: dir > 0 ? -110 : 110,
		duration: reduceMotion ? 0 : 0.25,
		ease: 'power2.in',
		onComplete: () => {
			titleEl.textContent = p.title;
			metaEl.textContent = p.meta;
			numEl.textContent = String(idx + 1).padStart(2, '0');
			gsap.fromTo(titleEl, { yPercent: dir > 0 ? 110 : -110 }, { yPercent: 0, duration: reduceMotion ? 0 : 0.6, ease: 'expo.out' });
		},
	});
}
metaEl.textContent = PROJECTS[0].meta;

// ---------- Ciclo ----------
const clock = new THREE.Clock();
let running = true;
document.addEventListener('visibilitychange', () => { running = !document.hidden; });

function tick() {
	if (!running) return;
	const t = clock.getElapsedTime();

	// avanzamento lento automatico quando nessuno interagisce
	if (!reduceMotion && now() - state.lastInput > 3) state.target += 0.012;

	const prev = state.current;
	state.current += (state.target - state.current) * 0.075;
	state.velocity = state.current - prev;

	let best = null;
	let bestDist = Infinity;
	for (const c of cards) {
		const z = wrap(c.userData.base + state.current, NEAR_Z - LENGTH, NEAR_Z);
		const off = curveOffset(z, t);
		c.position.set(c.userData.ax + off.x, c.userData.ay + off.y, z);
		// leggera inclinazione verso il centro e reazione alla velocità
		c.rotation.y = -c.userData.ax * 0.06 + state.velocity * 0.15;
		c.rotation.x = state.velocity * 0.25;
		// dissolvenza quando passa accanto alla camera
		c.material.opacity = THREE.MathUtils.clamp((camera.position.z - 3.2 - z) / 3.4, 0, 1);
		const dz = Math.abs(z - FOCUS_Z);
		if (z < camera.position.z - 3.5 && dz < bestDist) {
			bestDist = dz;
			best = c;
		}
	}
	for (const r of rings) {
		const z = wrap(r.userData.base + state.current, NEAR_Z - LENGTH, NEAR_Z);
		const off = curveOffset(z, t);
		r.position.set(off.x, off.y, z);
	}
	dust.position.z = wrap(state.current * 0.6, 0, LENGTH);

	if (best) showProject(best.userData.project, state.velocity >= 0 ? 1 : -1);

	// la camera guarda leggermente verso la curva
	const look = curveOffset(-12, t);
	camera.lookAt(look.x * 0.5, look.y * 0.5, -12);

	renderer.render(scene, camera);
}
gsap.ticker.add(tick);

window.addEventListener('resize', () => {
	camera.aspect = window.innerWidth / window.innerHeight;
	camera.updateProjectionMatrix();
	renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
	renderer.setSize(window.innerWidth, window.innerHeight);
});
