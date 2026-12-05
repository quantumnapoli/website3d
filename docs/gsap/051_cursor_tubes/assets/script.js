// 051 · Cursor Tubes
// Tubi WebGL che seguono la scia del puntatore. Due "ospiti" simulati si muovono da soli
// per dare l'idea di una presenza condivisa (in produzione arriverebbero via websocket).
import * as THREE from 'three';

const canvas = document.querySelector('.stage__canvas');
const tagEls = [...document.querySelectorAll('.tag')];
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setClearColor(0x07070a, 1);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
camera.position.set(0, 0, 14);

// --- Shader del tubo: gradiente lungo la scia, luce diffusa + speculare + bordo luminoso
const tubeVert = /* glsl */ `
	attribute float aAlong;
	varying vec3 vNormal;
	varying vec3 vView;
	varying float vAlong;
	void main() {
		vec4 mv = modelViewMatrix * vec4(position, 1.0);
		vNormal = normalize(normalMatrix * normal);
		vView = normalize(-mv.xyz);
		vAlong = aAlong;
		gl_Position = projectionMatrix * mv;
	}
`;
const tubeFrag = /* glsl */ `
	uniform vec3 uColA;
	uniform vec3 uColB;
	uniform float uTime;
	varying vec3 vNormal;
	varying vec3 vView;
	varying float vAlong;
	void main() {
		vec3 n = normalize(vNormal);
		vec3 l = normalize(vec3(-0.4, 0.7, 0.6));
		float diff = max(dot(n, l), 0.0);
		vec3 h = normalize(l + vView);
		float spec = pow(max(dot(n, h), 0.0), 48.0);
		float rim = pow(1.0 - max(dot(n, vView), 0.0), 2.2);
		// la luce scorre lungo il tubo
		float pulse = 0.5 + 0.5 * sin(vAlong * 14.0 - uTime * 3.0);
		vec3 base = mix(uColA, uColB, vAlong);
		vec3 col = base * (0.28 + 0.8 * diff) + spec * 0.9 + rim * base * 1.4 + base * pulse * 0.12;
		gl_FragColor = vec4(col, 1.0);
	}
`;

const SEG = 90;      // punti della scia
const MAX_LEN = 11;  // lunghezza massima della scia (unità mondo); la coda si ritira a velocità `retract`
const RAD = 10;      // lati della sezione

// Tubo con raggio rastremato: geometria ricalcolata a mano ogni frame (trasporto parallelo del frame)
class Trail {
	constructor(colA, colB, radius, retract) {
		this.radius = radius;
		this.retract = retract;
		this.points = Array.from({ length: SEG }, () => new THREE.Vector3());
		this.head = new THREE.Vector3();
		this.target = new THREE.Vector3();
		const vCount = SEG * (RAD + 1);
		const geo = new THREE.BufferGeometry();
		this.pos = new Float32Array(vCount * 3);
		this.nor = new Float32Array(vCount * 3);
		const along = new Float32Array(vCount);
		for (let i = 0; i < SEG; i++) for (let j = 0; j <= RAD; j++) along[i * (RAD + 1) + j] = i / (SEG - 1);
		const idx = [];
		for (let i = 0; i < SEG - 1; i++) {
			for (let j = 0; j < RAD; j++) {
				const a = i * (RAD + 1) + j, b = (i + 1) * (RAD + 1) + j;
				idx.push(a, b, a + 1, b, b + 1, a + 1);
			}
		}
		geo.setIndex(idx);
		geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
		geo.setAttribute('normal', new THREE.BufferAttribute(this.nor, 3).setUsage(THREE.DynamicDrawUsage));
		geo.setAttribute('aAlong', new THREE.BufferAttribute(along, 1));
		this.material = new THREE.ShaderMaterial({
			vertexShader: tubeVert,
			fragmentShader: tubeFrag,
			uniforms: { uColA: { value: new THREE.Color(colA) }, uColB: { value: new THREE.Color(colB) }, uTime: { value: 0 } },
		});
		this.mesh = new THREE.Mesh(geo, this.material);
		this.mesh.frustumCulled = false;
		scene.add(this.mesh);
		this._t = new THREE.Vector3(); this._n = new THREE.Vector3(); this._b = new THREE.Vector3();
	}
	reset(v) {
		this.head.copy(v); this.target.copy(v);
		this.history = [v.clone()];
		this.points.forEach(p => p.copy(v));
	}
	update(dt) {
		// la testa insegue il bersaglio con inerzia
		const k = 1 - Math.pow(0.0008, dt);
		this.head.lerp(this.target, k);
		const h = this.history;
		if (h[0].distanceToSquared(this.head) > 0.0004) h.unshift(this.head.clone());
		else h[0].copy(this.head);
		// la coda si ritira sempre un po' e la scia non supera MAX_LEN
		let total = 0;
		for (let i = 1; i < h.length; i++) total += h[i].distanceTo(h[i - 1]);
		const allowed = Math.max(Math.min(MAX_LEN, total - dt * this.retract), 0);
		let acc = 0;
		for (let i = 1; i < h.length; i++) {
			const d = h[i].distanceTo(h[i - 1]);
			if (acc + d >= allowed) {
				if (d > 0) h[i].lerpVectors(h[i - 1], h[i], (allowed - acc) / d);
				h.length = i + 1;
				break;
			}
			acc += d;
		}
		this.length = Math.min(allowed, total);
		this.resample();
		this.build();
	}
	// SEG punti equidistanti lungo la polilinea della storia
	resample() {
		const h = this.history, pts = this.points;
		const step = this.length / (SEG - 1);
		let seg = 1, segStart = 0;
		for (let i = 0; i < SEG; i++) {
			const target = i * step;
			while (seg < h.length && segStart + h[seg].distanceTo(h[seg - 1]) < target) {
				segStart += h[seg].distanceTo(h[seg - 1]);
				seg++;
			}
			if (seg >= h.length) { pts[i].copy(h[h.length - 1]); continue; }
			const d = h[seg].distanceTo(h[seg - 1]);
			pts[i].lerpVectors(h[seg - 1], h[seg], d > 0 ? (target - segStart) / d : 0);
		}
	}
	build() {
		const { points, pos, nor } = this;
		const t = this._t, n = this._n, b = this._b;
		n.set(0, 0, 1);
		const total = Math.max(this.length, 1e-4);
		const capU = Math.min(0.32 / total, 0.5);
		for (let i = 0; i < SEG; i++) {
			const p0 = points[Math.max(i - 1, 0)], p1 = points[Math.min(i + 1, SEG - 1)];
			t.subVectors(p0, p1);
			if (t.lengthSq() < 1e-8) t.set(1, 0, 0);
			t.normalize();
			// trasporto parallelo: tolgo dalla normale la componente lungo la tangente
			n.addScaledVector(t, -n.dot(t));
			if (n.lengthSq() < 1e-6) n.set(0, 0, 1).addScaledVector(t, -t.z);
			n.normalize();
			b.crossVectors(t, n);
			const u = i / (SEG - 1);
			// testa arrotondata, coda che si assottiglia fino a chiudersi
			const r = this.radius * radiusScale * Math.sqrt(Math.max(1 - Math.pow(1 - Math.min(u / capU, 1), 2), 0)) * Math.pow(1 - u, 0.6) * Math.min(0.35 + total / 3, 1);
			for (let j = 0; j <= RAD; j++) {
				const a = (j / RAD) * Math.PI * 2;
				const cx = Math.cos(a), sx = Math.sin(a);
				const nx = n.x * cx + b.x * sx, ny = n.y * cx + b.y * sx, nz = n.z * cx + b.z * sx;
				const k = (i * (RAD + 1) + j) * 3;
				pos[k] = points[i].x + nx * r; pos[k + 1] = points[i].y + ny * r; pos[k + 2] = points[i].z + nz * r;
				nor[k] = nx; nor[k + 1] = ny; nor[k + 2] = nz;
			}
		}
		this.mesh.geometry.attributes.position.needsUpdate = true;
		this.mesh.geometry.attributes.normal.needsUpdate = true;
	}
}

const you = new Trail('#ffd166', '#ff4f79', 0.34, 2.0);
const ghosts = [new Trail('#6ee7ff', '#7b61ff', 0.26, 0.5), new Trail('#b8ff6a', '#1fbf8f', 0.26, 0.5)];
const trails = [you, ...ghosts];

// --- Dimensioni e conversione schermo → piano z=0
let viewW = 1, viewH = 1;
let radiusScale = 1; // su schermi stretti i tubi si assottigliano
function resize() {
	const w = innerWidth, h = innerHeight;
	renderer.setSize(w, h, false);
	camera.aspect = w / h;
	camera.updateProjectionMatrix();
	viewH = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z;
	viewW = viewH * camera.aspect;
	radiusScale = Math.sqrt(Math.min(1, viewW / 14));
}
resize();
addEventListener('resize', resize);

function toWorld(x, y, out) {
	return out.set((x / innerWidth - 0.5) * viewW, -(y / innerHeight - 0.5) * viewH, 0);
}

// --- Puntatore: finché non si muove, la scia "tu" segue un percorso automatico
let pointerActive = false;
let idleTimer = 0;
const pointerTarget = new THREE.Vector3();
addEventListener('pointermove', e => {
	toWorld(e.clientX, e.clientY, pointerTarget);
	pointerActive = true;
	idleTimer = 0;
}, { passive: true });
addEventListener('pointerdown', e => {
	toWorld(e.clientX, e.clientY, pointerTarget);
	pointerActive = true;
	idleTimer = 0;
});

// traiettorie organiche (somma di sinusoidi) per gli ospiti e per l'autopilota
function path(time, seed, out) {
	const sx = viewW * 0.38, sy = viewH * 0.34;
	return out.set(
		Math.sin(time * 0.41 + seed) * sx + Math.sin(time * 0.93 + seed * 2.1) * sx * 0.25,
		Math.cos(time * 0.37 + seed * 1.7) * sy + Math.sin(time * 1.21 + seed) * sy * 0.2,
		Math.sin(time * 0.5 + seed * 3.0) * 1.2
	);
}

const tmp = new THREE.Vector3();
trails.forEach((tr, i) => tr.reset(path(0, i * 2.3, tmp)));

// --- Etichette agganciate alla testa di ogni tubo
const proj = new THREE.Vector3();
function placeTag(el, v, show) {
	proj.copy(v).project(camera);
	const x = (proj.x * 0.5 + 0.5) * innerWidth + 16;
	const y = (-proj.y * 0.5 + 0.5) * innerHeight - 30;
	el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
	el.classList.toggle('is-on', show);
}

// --- Ciclo
let last = performance.now();
let time = 0;
let running = true;
document.addEventListener('visibilitychange', () => {
	running = !document.hidden;
	if (running) { last = performance.now(); requestAnimationFrame(loop); }
});

function loop(now) {
	if (!running) return;
	const dt = Math.min((now - last) / 1000, 0.05);
	last = now;
	time += dt * (reduceMotion ? 0.35 : 1);
	idleTimer += dt;
	if (idleTimer > 4) pointerActive = false;

	if (pointerActive) you.target.copy(pointerTarget);
	else path(time * 0.8, 0.6, you.target);
	ghosts.forEach((g, i) => path(time * (0.85 + i * 0.2), 2.3 + i * 2.9, g.target));

	trails.forEach(tr => { tr.update(dt); tr.material.uniforms.uTime.value = time; });

	placeTag(tagEls[0], you.head, pointerActive);
	placeTag(tagEls[1], ghosts[0].head, true);
	placeTag(tagEls[2], ghosts[1].head, true);

	renderer.render(scene, camera);
	requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
