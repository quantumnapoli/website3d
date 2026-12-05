// 069 · Idle Avatars
// Personaggi 3D procedurali in idle (respiro, dondolio, sguardo che segue il puntatore).
// Click o tap su uno: animazione casuale (salto, saluto, giro) e cambio colore.
import * as THREE from 'three';

const canvas = document.querySelector('.team__canvas');
const listaEtichette = document.querySelector('.team__labels');
const riduciMovimento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);

// Luci morbide da studio
scene.add(new THREE.HemisphereLight(0xfff8ee, 0xb9ab95, 1.6));
const sole = new THREE.DirectionalLight(0xffffff, 2.2);
sole.position.set(4, 8, 6);
sole.castShadow = true;
sole.shadow.mapSize.set(1024, 1024);
sole.shadow.camera.left = -8;
sole.shadow.camera.right = 8;
sole.shadow.camera.top = 6;
sole.shadow.camera.bottom = -3;
sole.shadow.radius = 6;
scene.add(sole);

// Pavimento che riceve solo l'ombra
const pavimento = new THREE.Mesh(
	new THREE.PlaneGeometry(40, 40),
	new THREE.ShadowMaterial({ opacity: 0.16 })
);
pavimento.rotation.x = -Math.PI / 2;
pavimento.receiveShadow = true;
scene.add(pavimento);

// Palette: ogni click passa al colore successivo
const PALETTE = [0xe8743b, 0x3b6be8, 0x2f9e6e, 0xe8c23b, 0xc04f8a, 0x2b2b2b, 0x8a6be8];
const TEAM = [
	{ nome: 'Marta', ruolo: 'Direzione creativa', forma: 'alto' },
	{ nome: 'Luca', ruolo: 'Sviluppo WebGL', forma: 'tondo' },
	{ nome: 'Sara', ruolo: 'Motion design', forma: 'medio' },
	{ nome: 'Ivo', ruolo: 'Sound design', forma: 'basso' },
	{ nome: 'Nora', ruolo: 'Produzione', forma: 'medio' },
];
const FORME = {
	alto: { r: 0.42, h: 1.25 },
	medio: { r: 0.46, h: 0.95 },
	tondo: { r: 0.56, h: 0.6 },
	basso: { r: 0.44, h: 0.6 },
};

const pelle = new THREE.MeshStandardMaterial({ color: 0xf1d2b6, roughness: 0.6 });
const nero = new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.3 });

const avatar = [];

TEAM.forEach((dati, i) => {
	const f = FORME[dati.forma];
	const colore = PALETTE[i % PALETTE.length];
	const corpoMat = new THREE.MeshStandardMaterial({ color: colore, roughness: 0.55 });

	// Gerarchia: radice (posizione) > salto (y) > corpo (respiro/dondolio)
	const radice = new THREE.Group();
	const salto = new THREE.Group();
	const corpo = new THREE.Group();
	radice.add(salto);
	salto.add(corpo);

	const busto = new THREE.Mesh(new THREE.CapsuleGeometry(f.r, f.h, 8, 24), corpoMat);
	busto.position.y = f.r + f.h / 2;
	busto.castShadow = true;
	corpo.add(busto);

	const altezzaCollo = f.r * 2 + f.h;
	const testa = new THREE.Group();
	testa.position.y = altezzaCollo + 0.34;
	corpo.add(testa);

	const cranio = new THREE.Mesh(new THREE.SphereGeometry(0.4, 32, 24), pelle);
	cranio.castShadow = true;
	testa.add(cranio);

	// Occhi: gruppo che ruota per guardare il puntatore
	const occhi = new THREE.Group();
	testa.add(occhi);
	const occhiMesh = [-0.14, 0.14].map((x) => {
		const o = new THREE.Mesh(new THREE.SphereGeometry(0.055, 16, 12), nero);
		o.position.set(x, 0.05, 0.36);
		occhi.add(o);
		return o;
	});

	// Braccia: capsule incernierate alla spalla
	const braccia = [-1, 1].map((lato) => {
		const spalla = new THREE.Group();
		spalla.position.set(lato * (f.r + 0.06), f.r + f.h * 0.85, 0);
		const braccio = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.5, 6, 12), corpoMat);
		braccio.position.y = -0.36;
		braccio.castShadow = true;
		spalla.add(braccio);
		spalla.rotation.z = lato * 0.12;
		corpo.add(spalla);
		return spalla;
	});

	scene.add(radice);

	const li = document.createElement('li');
	li.innerHTML = `<b>${dati.nome}</b>${dati.ruolo}`;
	listaEtichette.appendChild(li);

	avatar.push({
		radice, salto, corpo, testa, occhi, occhiMesh, braccia, corpoMat, busto, li,
		altezza: altezzaCollo + 0.74,
		fase: Math.random() * Math.PI * 2,
		indiceColore: i,
		occupato: false,
		sguardo: new THREE.Vector2(),
	});
});

// --- Layout responsivo: in fila su desktop, su due file su mobile ----------
function layout() {
	const w = window.innerWidth;
	const h = window.innerHeight;
	renderer.setSize(w, h, false);
	camera.aspect = w / h;

	const mobile = w / h < 0.9;
	if (mobile) {
		// Due file sfalsate
		const pos = [[-1.25, 0, 4.6], [1.25, 0, 4.6], [-2.1, 0, -2.6], [0, 0, -2.6], [2.1, 0, -2.6]];
		avatar.forEach((a, i) => a.radice.position.set(...pos[i]));
		camera.fov = 44;
		camera.position.set(0, 10.5, 17);
		camera.lookAt(0, -0.4, -0.2);
	} else {
		const passo = 2.35;
		avatar.forEach((a, i) => a.radice.position.set((i - (avatar.length - 1) / 2) * passo, 0, 0));
		camera.fov = 30;
		camera.position.set(0, 3.2, 15);
		camera.lookAt(0, 0.9, 0);
		// Spazio per il titolo in alto a sinistra: scena un po' più in basso
		camera.position.y = 4.1;
		camera.lookAt(0, 1.9, 0);
	}
	camera.updateProjectionMatrix();
}
window.addEventListener('resize', layout);
layout();

// --- Puntatore: gli occhi lo seguono --------------------------------------
const puntatore = new THREE.Vector2(0, 0);
const puntatoreMondo = new THREE.Vector3(0, 1.5, 6);
window.addEventListener('pointermove', (e) => {
	puntatore.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
});

// --- Click / tap: animazione casuale ---------------------------------------
const raycaster = new THREE.Raycaster();
const busti = () => avatar.map((a) => a.busto).concat(avatar.map((a) => a.testa.children[0]));

function trovaAvatar(obj) {
	return avatar.find((a) => a.busto === obj || a.testa.children[0] === obj);
}

const AZIONI = {
	salto(a) {
		return gsap.timeline()
			.to(a.corpo.scale, { y: 0.82, x: 1.1, z: 1.1, duration: 0.14, ease: 'power2.out' })
			.to(a.salto.position, { y: 1.3, duration: 0.38, ease: 'power2.out' })
			.to(a.corpo.scale, { y: 1.08, x: 0.95, z: 0.95, duration: 0.2 }, '<')
			.to(a.salto.position, { y: 0, duration: 0.32, ease: 'power2.in' })
			.to(a.corpo.scale, { y: 0.86, x: 1.08, z: 1.08, duration: 0.1 })
			.to(a.corpo.scale, { y: 1, x: 1, z: 1, duration: 0.6, ease: 'elastic.out(1, 0.4)' });
	},
	saluto(a) {
		const braccio = a.braccia[1];
		return gsap.timeline()
			.to(braccio.rotation, { z: 2.6, duration: 0.3, ease: 'back.out(2)' })
			.to(braccio.rotation, { x: 0.35, duration: 0.14, repeat: 5, yoyo: true, ease: 'sine.inOut' })
			.to(braccio.rotation, { z: 0.12, x: 0, duration: 0.45, ease: 'power2.inOut' });
	},
	giro(a) {
		return gsap.timeline()
			.to(a.salto.position, { y: 0.35, duration: 0.25, ease: 'power2.out' })
			.to(a.salto.rotation, { y: `+=${Math.PI * 2}`, duration: 0.8, ease: 'power3.inOut' }, 0)
			.to(a.salto.position, { y: 0, duration: 0.3, ease: 'bounce.out' }, 0.5);
	},
};

function attiva(a) {
	if (a.occupato) return;
	a.occupato = true;
	// Cambio colore con interpolazione
	a.indiceColore = (a.indiceColore + 1 + Math.floor(Math.random() * 3)) % PALETTE.length;
	const nuovo = new THREE.Color(PALETTE[a.indiceColore]);
	gsap.to(a.corpoMat.color, { r: nuovo.r, g: nuovo.g, b: nuovo.b, duration: 0.5 });

	const nomi = Object.keys(AZIONI);
	const azione = nomi[Math.floor(Math.random() * nomi.length)];
	const tl = AZIONI[azione](a);
	tl.eventCallback('onComplete', () => { a.occupato = false; });
}

canvas.addEventListener('pointerdown', (e) => {
	const p = new THREE.Vector2((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
	puntatore.copy(p);
	raycaster.setFromCamera(p, camera);
	const hit = raycaster.intersectObjects(busti(), false)[0];
	if (hit) attiva(trovaAvatar(hit.object));
});

// Cursore a manina sopra i personaggi
canvas.addEventListener('pointermove', (e) => {
	if (e.pointerType !== 'mouse') return;
	raycaster.setFromCamera(puntatore, camera);
	canvas.style.cursor = raycaster.intersectObjects(busti(), false).length ? 'pointer' : 'default';
});

// --- Ciclo di animazione ----------------------------------------------------
const vTmp = new THREE.Vector3();
const orologio = new THREE.Clock();
let visibile = true;
document.addEventListener('visibilitychange', () => { visibile = !document.hidden; });

function aggiornaEtichette() {
	const w = window.innerWidth;
	const h = window.innerHeight;
	avatar.forEach((a) => {
		vTmp.copy(a.radice.position).project(camera);
		const x = (vTmp.x * 0.5 + 0.5) * w;
		const y = (-vTmp.y * 0.5 + 0.5) * h + 18;
		a.li.style.transform = `translate(${x}px, ${y}px) translate(-50%, 0)`;
	});
}

function tick() {
	requestAnimationFrame(tick);
	if (!visibile) return;
	const t = orologio.getElapsedTime();
	const ampiezza = riduciMovimento ? 0.2 : 1;

	// Punto del mondo verso cui guardare: davanti ai personaggi, all'altezza del puntatore
	puntatoreMondo.set(puntatore.x * 7, 1.6 + puntatore.y * 3, 6);

	avatar.forEach((a) => {
		const p = a.fase;
		// Respiro (scala y del corpo) e dondolio (rotazione z)
		if (!a.occupato) {
			a.corpo.scale.y = 1 + Math.sin(t * 2 + p) * 0.025 * ampiezza;
			a.corpo.rotation.z = Math.sin(t * 0.9 + p) * 0.045 * ampiezza;
			a.braccia[0].rotation.z = -0.12 - Math.sin(t * 2 + p) * 0.05 * ampiezza;
			a.braccia[1].rotation.z = 0.12 + Math.sin(t * 2 + p) * 0.05 * ampiezza;
		}

		// Sguardo: la testa ruota verso il punto, con inerzia
		vTmp.copy(puntatoreMondo).sub(a.radice.position);
		const yaw = THREE.MathUtils.clamp(Math.atan2(vTmp.x, vTmp.z), -0.7, 0.7);
		const pitch = THREE.MathUtils.clamp(-Math.atan2(vTmp.y - 2, vTmp.z) * 0.6, -0.35, 0.35);
		a.sguardo.x += (yaw - a.sguardo.x) * 0.08;
		a.sguardo.y += (pitch - a.sguardo.y) * 0.08;
		a.testa.rotation.y = a.sguardo.x;
		a.testa.rotation.x = a.sguardo.y;

		// Battito di ciglia ogni tanto
		const ciclo = (t + p * 3) % 4.2;
		const chiuso = ciclo < 0.12 ? 0.1 : 1;
		a.occhiMesh.forEach((o) => { o.scale.y = chiuso; });
	});

	renderer.render(scene, camera);
	aggiornaEtichette();
}
tick();
