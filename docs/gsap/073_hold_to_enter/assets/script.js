// 073 · Hold to Enter
// Tieni premuto sul cristallo: l'anello si carica, il cristallo vibra e si contrae.
// Rilasciando prima della fine la carica torna indietro. A carica piena il cristallo implode
// e si entra in una di tre mini scene scelte a caso.
import * as THREE from 'three';

const root = document.querySelector('.hte');
const canvas = document.querySelector('.hte-canvas');
const ringFill = document.querySelector('.hte-ring-fill');
const gate = document.querySelector('.hte-gate');
const percent = document.querySelector('.hte-percent');
const room = document.querySelector('.hte-room');
const roomTitle = document.querySelector('.hte-room-title');
const backBtn = document.querySelector('.hte-back');
const flash = document.querySelector('.hte-flash');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

const RING = 2 * Math.PI * 54;
const CHARGE_TIME = 1.6; // secondi di pressione per entrare

// ---------- renderer ----------
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;

const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
camera.position.set(0, 0, 9);

// ---------- scena del cristallo ----------
const gateScene = new THREE.Scene();
gateScene.background = new THREE.Color('#0c0b10');

// cristallo: ottaedro allungato con piccole sfaccettature extra
const crystalGeo = new THREE.OctahedronGeometry(1, 1); // già non indicizzata: ogni faccia ha i suoi vertici
{
	const p = crystalGeo.attributes.position;
	for (let i = 0; i < p.count; i++) {
		const y = p.getY(i);
		p.setY(i, y * 1.65);
		// leggera irregolarità per un taglio "a mano": dipende dalla posizione,
		// così i vertici condivisi da più facce restano uniti
		const k = 1 + 0.08 * Math.sin(p.getX(i) * 12.9898 + p.getZ(i) * 78.233);
		p.setX(i, p.getX(i) * k);
		p.setZ(i, p.getZ(i) * k);
	}
	crystalGeo.computeVertexNormals();
}

const crystalMat = new THREE.ShaderMaterial({
	uniforms: {
		uTime: { value: 0 },
		uCharge: { value: 0 },
		uImplode: { value: 0 },
	},
	vertexShader: /* glsl */ `
		uniform float uTime;
		uniform float uCharge;
		uniform float uImplode;
		varying vec3 vView;
		varying vec3 vWorld;
		float hash(float n){ return fract(sin(n) * 43758.5453); }
		void main(){
			vec3 p = position;
			// contrazione con la carica
			p *= 1.0 - 0.18 * uCharge;
			// vibrazione ad alta frequenza, cresce con la carica
			float j = uCharge * uCharge * 0.045;
			p += normal * j * sin(uTime * 70.0 + hash(float(gl_VertexID / 3)) * 30.0);
			// implosione: ogni faccia collassa verso il centro con un ritardo casuale
			float d = hash(float(gl_VertexID / 3) + 7.0) * 0.35;
			float k = clamp((uImplode - d) / (1.0 - d), 0.0, 1.0);
			p *= 1.0 - k;
			vec4 world = modelMatrix * vec4(p, 1.0);
			vWorld = world.xyz;
			vec4 mv = viewMatrix * world;
			vView = mv.xyz;
			gl_Position = projectionMatrix * mv;
		}
	`,
	fragmentShader: /* glsl */ `
		uniform float uTime;
		uniform float uCharge;
		varying vec3 vView;
		varying vec3 vWorld;
		void main(){
			// normale piatta dalle derivate: ogni faccia ha la sua luce
			vec3 n = normalize(cross(dFdx(vView), dFdy(vView)));
			vec3 v = normalize(-vView);
			vec3 l = normalize(vec3(0.5, 0.8, 0.6));
			float diff = max(dot(n, l), 0.0);
			float fres = pow(1.0 - max(dot(n, v), 0.0), 2.5);
			// iridescenza: il colore dipende dall'orientamento della faccia
			vec3 iri = 0.5 + 0.5 * cos(6.2831 * (n.y * 0.6 + n.x * 0.3 + uTime * 0.05) + vec3(0.0, 2.1, 4.2));
			vec3 base = mix(vec3(0.10, 0.09, 0.16), iri * 0.55, 0.55);
			vec3 col = base * (0.25 + 0.9 * diff) + fres * vec3(0.95, 0.92, 1.0) * 0.9;
			// la carica scalda il cristallo
			col += uCharge * uCharge * vec3(0.55, 0.45, 0.9) * 0.6;
			gl_FragColor = vec4(col, 1.0);
		}
	`,
});
const crystal = new THREE.Mesh(crystalGeo, crystalMat);
crystal.scale.setScalar(0.72);
gateScene.add(crystal);

// polvere attorno al cristallo
const dust = (() => {
	const n = 420;
	const pos = new Float32Array(n * 3);
	for (let i = 0; i < n; i++) {
		const r = 2.2 + Math.random() * 4.5;
		const a = Math.random() * Math.PI * 2;
		const y = (Math.random() - 0.5) * 6;
		pos.set([Math.cos(a) * r, y, Math.sin(a) * r - 1], i * 3);
	}
	const g = new THREE.BufferGeometry();
	g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
	const m = new THREE.PointsMaterial({ color: '#b9b2d6', size: 0.025, transparent: true, opacity: 0.55, depthWrite: false });
	return new THREE.Points(g, m);
})();
gateScene.add(dust);

// ---------- mini scene ----------
function makeFloatingSpheres() {
	const scene = new THREE.Scene();
	scene.background = new THREE.Color('#f1e6dc');
	scene.add(new THREE.HemisphereLight('#fff7ee', '#c8a48a', 1.6));
	const dir = new THREE.DirectionalLight('#ffffff', 1.4);
	dir.position.set(3, 5, 4);
	scene.add(dir);
	const colors = ['#e8735a', '#f2b45a', '#7fa38f', '#e9d8c4', '#c9583f'];
	const geo = new THREE.SphereGeometry(1, 48, 32);
	const items = [];
	for (let i = 0; i < 26; i++) {
		const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: colors[i % colors.length], roughness: 0.55 }));
		const s = 0.18 + Math.random() * 0.55;
		mesh.scale.setScalar(s);
		mesh.position.set((Math.random() - 0.5) * 9, (Math.random() - 0.5) * 6, (Math.random() - 0.5) * 4 - 1);
		mesh.userData = { y: mesh.position.y, ph: Math.random() * 6.28, sp: 0.4 + Math.random() * 0.6 };
		scene.add(mesh);
		items.push(mesh);
	}
	return {
		scene, title: 'Sfere sospese', fg: '#2a1d16',
		update(t) {
			for (const m of items) m.position.y = m.userData.y + Math.sin(t * m.userData.sp + m.userData.ph) * 0.35;
		},
	};
}

function makeMoon() {
	const scene = new THREE.Scene();
	scene.background = new THREE.Color('#05060b');
	// stelle
	const n = 900, pos = new Float32Array(n * 3);
	for (let i = 0; i < n; i++) {
		const v = new THREE.Vector3().randomDirection().multiplyScalar(30 + Math.random() * 20);
		pos.set([v.x, v.y, v.z], i * 3);
	}
	const sg = new THREE.BufferGeometry();
	sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
	scene.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: '#ffffff', size: 0.08, sizeAttenuation: true })));
	// luna con crateri procedurali nello shader
	const moon = new THREE.Mesh(
		new THREE.SphereGeometry(1.9, 96, 64),
		new THREE.ShaderMaterial({
			uniforms: { uLight: { value: new THREE.Vector3(-0.7, 0.3, 0.65).normalize() } },
			vertexShader: /* glsl */ `
				varying vec3 vN; varying vec3 vP;
				void main(){ vN = normalize(normalMatrix * normal); vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }
			`,
			fragmentShader: /* glsl */ `
				uniform vec3 uLight; varying vec3 vN; varying vec3 vP;
				float hash(vec3 p){ return fract(sin(dot(p, vec3(127.1,311.7,74.7))) * 43758.5453); }
				float noise(vec3 p){
					vec3 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
					return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
					           mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);
				}
				float craters(vec3 p){
					vec3 c = floor(p), f = fract(p); float m = 1.0;
					for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){
						vec3 g = vec3(x,y,z); vec3 o = vec3(hash(c+g), hash(c+g+3.1), hash(c+g+7.7));
						m = min(m, length(g + o - f));
					}
					return smoothstep(0.18, 0.42, m);
				}
				void main(){
					vec3 p = normalize(vP);
					float n = noise(p*3.0)*0.5 + noise(p*7.0)*0.3 + noise(p*18.0)*0.2;
					float cr = craters(p*4.0) * 0.6 + craters(p*9.0) * 0.4;
					vec3 col = mix(vec3(0.42,0.41,0.40), vec3(0.86,0.85,0.82), n) * mix(0.72, 1.0, cr);
					float d = max(dot(normalize(vN), normalize((viewMatrix*vec4(uLight,0.0)).xyz)), 0.0);
					gl_FragColor = vec4(col * (0.04 + 1.05 * pow(d, 0.8)), 1.0);
				}
			`,
		}),
	);
	moon.rotation.z = 0.35;
	scene.add(moon);
	return {
		scene, title: 'Luna lenta', fg: '#f1efe9',
		update(t) { moon.rotation.y = t * 0.18; },
	};
}

function makeCubeRain() {
	const scene = new THREE.Scene();
	scene.background = new THREE.Color('#1c2b4a');
	scene.fog = new THREE.Fog('#1c2b4a', 6, 16);
	scene.add(new THREE.HemisphereLight('#bcd2ff', '#1c2b4a', 1.2));
	const dir = new THREE.DirectionalLight('#ffffff', 2);
	dir.position.set(2, 6, 5);
	scene.add(dir);
	const n = 140;
	const mesh = new THREE.InstancedMesh(
		new THREE.BoxGeometry(0.32, 0.32, 0.32),
		new THREE.MeshStandardMaterial({ color: '#f4c86a', roughness: 0.35, metalness: 0.1 }),
		n,
	);
	const data = [];
	for (let i = 0; i < n; i++) {
		data.push({
			x: (Math.random() - 0.5) * 11, y: Math.random() * 14 - 7, z: (Math.random() - 0.5) * 6 - 1,
			v: 1.4 + Math.random() * 2.2, rx: Math.random() * 3, ry: Math.random() * 3, s: 0.5 + Math.random() * 0.9,
		});
	}
	const o = new THREE.Object3D();
	scene.add(mesh);
	let last = 0;
	return {
		scene, title: 'Pioggia di cubi', fg: '#f4efe2',
		update(t) {
			const dt = Math.min(t - last, 0.05); last = t;
			for (let i = 0; i < n; i++) {
				const d = data[i];
				d.y -= d.v * dt;
				if (d.y < -7) d.y = 7;
				o.position.set(d.x, d.y, d.z);
				o.rotation.set(t * d.rx, t * d.ry, 0);
				o.scale.setScalar(d.s);
				o.updateMatrix();
				mesh.setMatrixAt(i, o.matrix);
			}
			mesh.instanceMatrix.needsUpdate = true;
		},
	};
}

const rooms = [makeFloatingSpheres(), makeMoon(), makeCubeRain()];
let currentRoom = null;
let lastRoomIndex = -1;

// ---------- stato della carica ----------
let charge = 0;
let holding = false;
let entering = false;
let pointerX = 0, pointerY = 0;

function setCharge(v) {
	charge = v;
	crystalMat.uniforms.uCharge.value = v;
	ringFill.style.strokeDashoffset = RING * (1 - v);
	percent.textContent = Math.round(v * 100) + '%';
}

root.addEventListener('pointerdown', (e) => {
	if (currentRoom || entering || e.target.closest('.hte-back')) return;
	holding = true;
	root.setPointerCapture?.(e.pointerId);
});
const release = () => { holding = false; };
root.addEventListener('pointerup', release);
root.addEventListener('pointercancel', release);
root.addEventListener('pointermove', (e) => {
	pointerX = (e.clientX / innerWidth) * 2 - 1;
	pointerY = (e.clientY / innerHeight) * 2 - 1;
});
// niente menu contestuale con la pressione lunga su mobile
root.addEventListener('contextmenu', (e) => e.preventDefault());
// tastiera: spazio o invio tenuti premuti fanno lo stesso
addEventListener('keydown', (e) => { if ((e.code === 'Space' || e.code === 'Enter') && !currentRoom) { holding = true; e.preventDefault(); } });
addEventListener('keyup', (e) => { if (e.code === 'Space' || e.code === 'Enter') holding = false; });

function enter() {
	entering = true;
	holding = false;
	let i;
	do { i = Math.floor(Math.random() * rooms.length); } while (i === lastRoomIndex);
	lastRoomIndex = i;
	const next = rooms[i];
	const u = crystalMat.uniforms.uImplode;
	gsap.timeline()
		.to(u, { value: 1, duration: reduced ? 0.01 : 0.55, ease: 'power3.in' })
		.to(gate, { autoAlpha: 0, duration: 0.25 }, 0)
		.to(flash, { opacity: 1, duration: 0.12, ease: 'power1.in' }, '-=0.08')
		.add(() => {
			currentRoom = next;
			roomTitle.textContent = next.title;
			room.style.color = next.fg;
			room.hidden = false;
		})
		.to(flash, { opacity: 0, duration: 0.9, ease: 'power2.out' })
		.fromTo(room.children, { y: 24, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.8, stagger: 0.08, ease: 'power3.out' }, '<0.1')
		.add(() => { entering = false; backBtn.focus({ preventScroll: true }); });
}

backBtn.addEventListener('click', () => {
	if (entering) return;
	entering = true;
	gsap.timeline()
		.to(room.children, { autoAlpha: 0, y: -12, duration: 0.3, stagger: 0.04 })
		.to(flash, { opacity: 1, duration: 0.15 })
		.add(() => {
			currentRoom = null;
			room.hidden = true;
			setCharge(0);
			crystalMat.uniforms.uImplode.value = 1;
		})
		.to(flash, { opacity: 0, duration: 0.6 })
		.to(gate, { autoAlpha: 1, duration: 0.5 }, '<')
		.to(crystalMat.uniforms.uImplode, { value: 0, duration: 1.1, ease: 'expo.out' }, '<')
		.add(() => { entering = false; });
});

// ---------- resize e loop ----------
function resize() {
	const w = innerWidth, h = innerHeight;
	renderer.setSize(w, h, false);
	camera.aspect = w / h;
	// su schermi stretti allontano la camera per lasciare spazio all'anello
	camera.position.z = w / h < 0.8 ? 16 : 9;
	camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();

const clock = new THREE.Clock();
let tiltX = 0, tiltY = 0;
renderer.setAnimationLoop(() => {
	const dt = Math.min(clock.getDelta(), 0.05);
	const t = clock.elapsedTime;

	if (currentRoom) {
		currentRoom.update(t);
		camera.position.x += (pointerX * 0.6 - camera.position.x) * 0.04;
		camera.position.y += (-pointerY * 0.4 - camera.position.y) * 0.04;
		camera.lookAt(0, 0, 0);
		renderer.render(currentRoom.scene, camera);
		return;
	}

	// la carica sale tenendo premuto e scende più in fretta al rilascio
	if (!entering) {
		const next = holding ? charge + dt / CHARGE_TIME : charge - dt * 1.8;
		setCharge(THREE.MathUtils.clamp(next, 0, 1));
		if (charge >= 1) enter();
	}

	crystalMat.uniforms.uTime.value = t;
	tiltX += (pointerY * 0.25 - tiltX) * 0.05;
	tiltY += (pointerX * 0.35 - tiltY) * 0.05;
	crystal.rotation.y = t * (0.35 + charge * 2.2) + tiltY;
	crystal.rotation.x = tiltX;
	crystal.position.y = reduced ? 0 : Math.sin(t * 1.1) * 0.08;
	dust.rotation.y = t * 0.03 + charge * 0.6;
	camera.position.set(0, 0, camera.position.z);
	camera.lookAt(0, 0, 0);
	renderer.render(gateScene, camera);
});
