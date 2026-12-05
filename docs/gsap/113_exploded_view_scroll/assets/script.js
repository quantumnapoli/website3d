// 113 · Exploded View Scroll
// Un diffusore modulare costruito in three.js procedurale: con lo scroll (sezione fissata)
// i sette strati si separano in verticale, l'insieme ruota in vista tre quarti e le linee di
// richiamo SVG si disegnano verso le etichette. La velocità dello scroll aggiunge un
// allungamento che rientra con una molla.
import * as THREE from 'three';

gsap.registerPlugin(ScrollTrigger);

const riduci = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Lenis: una sola istanza sincronizzata col ticker GSAP ---------- */
const lenis = new Lenis({ lerp: 0.1 });
window.__lenis = lenis;
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add((t) => lenis.raf(t * 1000));
gsap.ticker.lagSmoothing(0);

/* ---------- renderer e scena ---------- */
const pin = document.querySelector('.pin');
const canvas = document.querySelector('.stage');
const svg = document.querySelector('.leaders');
const lista = document.querySelector('.labels');
const pct = document.querySelector('.titleblock__pct');
const caption = document.querySelector('.caption');

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100);

// ambiente procedurale per i riflessi dei metalli: una stanza grigia con tre "softbox"
{
	const env = new THREE.Scene();
	const stanza = new THREE.Mesh(
		new THREE.BoxGeometry(20, 12, 20),
		new THREE.MeshBasicMaterial({ color: 0x6d6a64, side: THREE.BackSide })
	);
	env.add(stanza);
	const luce = (w, h, int, pos, rot) => {
		const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(int, int, int) }));
		m.position.set(...pos);
		m.rotation.set(...rot);
		env.add(m);
	};
	luce(8, 3, 6, [0, 5.9, 0], [Math.PI / 2, 0, 0]);
	luce(3, 8, 3.2, [-9.9, 1, 2], [0, Math.PI / 2, 0]);
	luce(4, 6, 1.6, [9.9, 0, -3], [0, -Math.PI / 2, 0]);
	luce(10, 1.2, 1.2, [0, -2, -9.9], [0, 0, 0]);
	const pmrem = new THREE.PMREMGenerator(renderer);
	scene.environment = pmrem.fromScene(env, 0.035).texture;
	pmrem.dispose();
}

const sole = new THREE.DirectionalLight(0xfff4e8, 1.4);
sole.position.set(-3, 6, 5);
scene.add(sole);
scene.add(new THREE.HemisphereLight(0xffffff, 0xb9b2a6, 0.35));

/* ---------- texture procedurali (canvas) ---------- */
function texCanvas(w, h, draw, repeat) {
	const c = document.createElement('canvas');
	c.width = w; c.height = h;
	draw(c.getContext('2d'), w, h);
	const t = new THREE.CanvasTexture(c);
	t.anisotropy = 8;
	if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
	return t;
}
// tessuto: trama fitta con piccole irregolarità
const tessuto = texCanvas(256, 256, (g, w, h) => {
	// melange grigio caldo: fili chiari e scuri alternati
	g.fillStyle = '#3c3c3d'; g.fillRect(0, 0, w, h);
	for (let y = 0; y < h; y += 4) {
		for (let x = 0; x < w; x += 4) {
			const v = 78 + ((x / 4 + y / 4) % 2) * 22 + Math.random() * 26;
			g.fillStyle = `rgb(${v + 3},${v + 1},${v - 2})`;
			g.fillRect(x, y, 3, 3);
		}
	}
}, [12, 3]);
tessuto.colorSpace = THREE.SRGBColorSpace;
// feritoie dell'alluminio della batteria
const feritoie = texCanvas(512, 64, (g, w, h) => {
	g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
	g.fillStyle = '#2a2a2a';
	for (let x = 6; x < w; x += 16) g.fillRect(x, 18, 6, 28);
}, [3, 1]);
// circuito stampato
const pcb = texCanvas(512, 512, (g, w, h) => {
	g.fillStyle = '#16382a'; g.fillRect(0, 0, w, h);
	g.strokeStyle = '#b8954a'; g.lineWidth = 3; g.lineCap = 'round';
	for (let i = 0; i < 70; i++) {
		let x = Math.random() * w, y = Math.random() * h;
		g.beginPath(); g.moveTo(x, y);
		for (let k = 0; k < 4; k++) {
			if (k % 2) y += (Math.random() - 0.5) * 160; else x += (Math.random() - 0.5) * 160;
			g.lineTo(x, y);
		}
		g.stroke();
		g.fillStyle = '#d3b062'; g.beginPath(); g.arc(x, y, 5, 0, Math.PI * 2); g.fill();
	}
	g.strokeStyle = 'rgba(235,235,225,.7)'; g.lineWidth = 2;
	for (let i = 0; i < 14; i++) g.strokeRect(Math.random() * w, Math.random() * h, 30 + Math.random() * 50, 20 + Math.random() * 30);
});
pcb.colorSpace = THREE.SRGBColorSpace;

/* ---------- materiali ---------- */
const M = {
	alluminio: new THREE.MeshStandardMaterial({ color: 0xc8c7c3, metalness: 1, roughness: 0.3 }),
	alluminioScuro: new THREE.MeshStandardMaterial({ color: 0x4a4b4e, metalness: 1, roughness: 0.38 }),
	feritoie: new THREE.MeshStandardMaterial({ color: 0xbdbcb8, metalness: 1, roughness: 0.34, map: feritoie, side: THREE.DoubleSide }),
	tessuto: new THREE.MeshStandardMaterial({ map: tessuto, bumpMap: tessuto, bumpScale: 1.4, roughness: 1, metalness: 0, side: THREE.DoubleSide }),
	plastica: new THREE.MeshStandardMaterial({ color: 0x1d1e20, roughness: 0.55, metalness: 0 }),
	gomma: new THREE.MeshStandardMaterial({ color: 0x18191a, roughness: 0.85, metalness: 0 }),
	cono: new THREE.MeshStandardMaterial({ color: 0x2a2a2b, roughness: 0.9, metalness: 0, side: THREE.DoubleSide }),
	cupola: new THREE.MeshStandardMaterial({ color: 0xd9d5cc, roughness: 0.25, metalness: 0.35 }),
	pcb: new THREE.MeshStandardMaterial({ map: pcb, roughness: 0.6, metalness: 0.1 }),
	chip: new THREE.MeshStandardMaterial({ color: 0x0f1011, roughness: 0.4, metalness: 0.2 }),
	oro: new THREE.MeshStandardMaterial({ color: 0xd8b25e, roughness: 0.25, metalness: 1 }),
	cella: new THREE.MeshStandardMaterial({ color: 0x2f6066, roughness: 0.35, metalness: 0.1 }),
	led: new THREE.MeshStandardMaterial({ color: 0xfff1dc, emissive: 0xffb764, emissiveIntensity: 1.3, roughness: 0.4 }),
};

/* ---------- geometrie ---------- */
const R = 0.75; // raggio del diffusore
const SEG = 96;
const tornio = (punti) => new THREE.LatheGeometry(punti.map(([x, y]) => new THREE.Vector2(x, y)), SEG);
const manicotto = (h, mat, r = R) => {
	const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, SEG, 1, true), mat);
	m.position.y = h / 2;
	return m;
};
const anello = (ri, re, y, mat) => {
	const m = new THREE.Mesh(new THREE.RingGeometry(ri, re, SEG), mat);
	m.rotation.x = -Math.PI / 2; m.position.y = y;
	return m;
};

// ogni strato: gruppo con origine alla base, altezza h, nome ed etichetta
const strati = [];
function strato(h, nome, sotto, build) {
	const g = new THREE.Group();
	build(g);
	scene.add(g);
	strati.push({ g, h, nome, sotto });
}

// dal basso verso l'alto
strato(0.12, 'Base in gomma', 'appoggio smorzato', (g) => {
	g.add(new THREE.Mesh(tornio([[0, 0], [0.68, 0], [0.73, 0.012], [R, 0.04], [R, 0.12], [0, 0.12]]), M.gomma));
});
strato(0.36, 'Modulo batteria', 'sei celle in corona', (g) => {
	g.add(manicotto(0.36, M.feritoie));
	g.add(anello(0, R, 0.004, M.alluminioScuro));
	const cg = new THREE.CylinderGeometry(0.13, 0.13, 0.3, 32);
	const tg = new THREE.CylinderGeometry(0.06, 0.06, 0.02, 24);
	for (let i = 0; i < 7; i++) {
		const a = (i / 6) * Math.PI * 2;
		const r = i === 6 ? 0 : 0.42;
		const c = new THREE.Mesh(cg, M.cella);
		c.position.set(Math.cos(a) * r, 0.16, Math.sin(a) * r);
		const t = new THREE.Mesh(tg, M.alluminio);
		t.position.set(c.position.x, 0.32, c.position.z);
		g.add(c, t);
	}
});
strato(0.1, 'Scheda di controllo', 'amplificatore e radio', (g) => {
	g.add(manicotto(0.1, M.alluminio));
	const d = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.02, SEG), [M.oro, M.pcb, M.chip]);
	d.position.y = 0.05;
	g.add(d);
	const chips = [[0, 0, 0.26, 0.26], [0.36, 0.12, 0.16, 0.12], [-0.34, -0.2, 0.2, 0.14], [-0.1, 0.4, 0.12, 0.12], [0.2, -0.38, 0.22, 0.1]];
	for (const [x, z, w, d2] of chips) {
		const c = new THREE.Mesh(new THREE.BoxGeometry(w, 0.035, d2), M.chip);
		c.position.set(x, 0.078, z);
		g.add(c);
	}
	const cap = new THREE.CylinderGeometry(0.045, 0.045, 0.09, 20);
	for (const [x, z] of [[0.45, -0.2], [0.5, -0.05], [-0.48, 0.18]]) {
		const c = new THREE.Mesh(cap, M.alluminio);
		c.position.set(x, 0.105, z);
		g.add(c);
	}
});
strato(0.62, 'Woofer', 'cono in carta, sospensione in gomma', (g) => {
	g.add(manicotto(0.62, M.tessuto));
	g.add(anello(0.6, R, 0.62, M.plastica));
	g.add(anello(0, R, 0.004, M.plastica));
	const sosp = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.04, 16, SEG), M.gomma);
	sosp.rotation.x = Math.PI / 2; sosp.position.y = 0.6;
	g.add(sosp);
	g.add(new THREE.Mesh(tornio([[0.12, 0.42], [0.25, 0.47], [0.4, 0.53], [0.53, 0.6]]), M.cono));
	const cap = new THREE.Mesh(new THREE.SphereGeometry(0.15, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2), M.alluminioScuro);
	cap.scale.y = 0.45; cap.position.y = 0.41;
	g.add(cap);
});
strato(0.3, 'Tweeter a cupola', 'alte frequenze a 360°', (g) => {
	g.add(manicotto(0.3, M.tessuto));
	g.add(anello(0.24, R, 0.3, M.plastica));
	g.add(anello(0, R, 0.004, M.plastica));
	const guida = new THREE.Mesh(tornio([[0.24, 0.3], [0.21, 0.27], [0.19, 0.22]]), M.alluminioScuro);
	g.add(guida);
	const dome = new THREE.Mesh(new THREE.SphereGeometry(0.19, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2), M.cupola);
	dome.scale.y = 0.55; dome.position.y = 0.21;
	g.add(dome);
});
strato(0.05, 'Anello luminoso', 'stato e volume', (g) => {
	g.add(new THREE.Mesh(tornio([[0.62, 0], [R, 0], [R, 0.05], [0.62, 0.05], [0.62, 0]]), M.led));
});
strato(0.14, 'Calotta in alluminio', 'tasti a sfioramento', (g) => {
	g.add(new THREE.Mesh(tornio([[0, 0], [R, 0], [R, 0.11], [0.735, 0.135], [0.7, 0.14], [0, 0.14]]), M.alluminio));
	const tg = new THREE.CylinderGeometry(0.075, 0.075, 0.012, 32);
	[-0.26, 0, 0.26].forEach((x) => {
		const t = new THREE.Mesh(tg, M.alluminioScuro);
		t.position.set(x, 0.143, 0.18);
		g.add(t);
	});
	const scan = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.004, 8, SEG), M.alluminioScuro);
	scan.rotation.x = Math.PI / 2; scan.position.y = 0.141;
	g.add(scan);
});

// ombra di contatto finta sotto la base
const ombra = new THREE.Mesh(
	new THREE.PlaneGeometry(3.2, 3.2),
	new THREE.MeshBasicMaterial({
		transparent: true, depthWrite: false, toneMapped: false,
		map: texCanvas(256, 256, (g, w, h) => {
			const r = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
			r.addColorStop(0, 'rgba(40,34,26,.55)'); r.addColorStop(0.35, 'rgba(40,34,26,.25)'); r.addColorStop(1, 'rgba(40,34,26,0)');
			g.fillStyle = r; g.fillRect(0, 0, w, h);
		}),
	})
);
ombra.rotation.x = -Math.PI / 2;
scene.add(ombra);

/* ---------- etichette e linee di richiamo ---------- */
const NS = 'http://www.w3.org/2000/svg';
const N = strati.length;
// le etichette si leggono dall'alto in basso: numerazione dalla calotta
strati.forEach((s, i) => {
	const num = N - i;
	s.lato = num % 2 ? 1 : -1; // dispari a destra, pari a sinistra
	const li = document.createElement('li');
	li.className = 'label ' + (s.lato > 0 ? 'is-right' : 'is-left');
	li.innerHTML = `<span class="label__n">${String(num).padStart(2, '0')}</span><span class="label__t">${s.nome}</span><span class="label__s">${s.sotto}</span>`;
	lista.appendChild(li);
	s.el = li;
	s.path = document.createElementNS(NS, 'path');
	s.dot = document.createElementNS(NS, 'circle');
	s.dot.setAttribute('r', '3');
	svg.append(s.path, s.dot);
});

/* ---------- stato guidato dallo scroll ---------- */
const st = { p: 0 };          // avanzamento del pin 0..1
const molla = { x: 0, v: 0 }; // sovra-allungamento a molla
const vel = { v: 0 };
const velTo = gsap.quickTo(vel, 'v', { duration: 0.35, ease: 'power2.out' });

const clamp = gsap.utils.clamp;
const seg = (p, a, b) => clamp(0, 1, (p - a) / (b - a));
const easeIO = gsap.parseEase('power3.inOut');
const easeO = gsap.parseEase('power2.out');

const trigger = gsap.to(st, {
	p: 1,
	ease: 'none',
	scrollTrigger: {
		trigger: pin,
		start: 'top top',
		end: () => '+=' + Math.round(window.innerHeight * 3.2),
		pin: true,
		scrub: 0.8,
		invalidateOnRefresh: true,
		onUpdate: (self) => velTo(clamp(-1, 1, self.getVelocity() / 2600)),
	},
}).scrollTrigger;

/* ---------- dimensioni ---------- */
let W = 1, H = 1, mobile = false;
function resize() {
	W = pin.clientWidth; H = pin.clientHeight;
	mobile = W < 700;
	renderer.setSize(W, H, false);
	camera.aspect = W / H;
	camera.updateProjectionMatrix();
	svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
	strati.forEach((s) => { s.lw = 0; });
}
window.addEventListener('resize', resize);
resize();

/* ---------- ciclo di render ---------- */
const GAP = 0.5;             // distanza aggiunta fra gli strati a esploso completo
const v3 = new THREE.Vector3();
const destra = new THREE.Vector3();
let ultimo = performance.now();

function proietta(v) {
	v3.copy(v).project(camera);
	return [(v3.x * 0.5 + 0.5) * W, (-v3.y * 0.5 + 0.5) * H];
}

function frame() {
	const now = performance.now();
	const dt = Math.min(0.05, (now - ultimo) / 1000);
	ultimo = now;
	const p = st.p;

	// fasi: esploso 0.08→0.62, rotazione 0.04→0.7, linee 0.42→0.86, didascalia 0.88→1
	const e = easeIO(seg(p, 0.08, 0.62));
	const r = easeIO(seg(p, 0.02, 0.7));

	// molla: il bersaglio è la velocità smorzata, la risposta oscilla e rientra
	const bersaglio = riduci ? 0 : vel.v * 0.55;
	const k = 140, c = 11;
	molla.v += (k * (bersaglio - molla.x) - c * molla.v) * dt;
	molla.x += molla.v * dt;
	const stretch = 1 + molla.x * (0.25 + e * 0.75);

	// impilamento con gli spazi dell'esploso
	let y = 0;
	strati.forEach((s, i) => {
		s.y = y;
		y += s.h + (i < N - 1 ? GAP * e * stretch : 0);
	});
	const totale = y;
	const offset = -totale / 2;
	strati.forEach((s) => { s.g.position.y = s.y + offset; });
	ombra.position.y = offset - 0.002;
	ombra.material.opacity = 1 - e * 0.55;
	ombra.scale.setScalar(1 - e * 0.25);

	// rotazione: da frontale a tre quarti; tutto il prodotto gira su Y
	const rotY = -0.25 - r * 0.62 + Math.sin(now * 0.00035) * 0.03 * (1 - r);
	strati.forEach((s, i) => {
		s.g.rotation.y = rotY - (i - N / 2) * 0.05 * e; // leggera torsione a ventaglio
	});

	// camera: si alza e si allontana per inquadrare l'esploso
	const alto = 0.08 + r * 0.42;
	const fitH = Math.max(2.7, totale);
	const fov = THREE.MathUtils.degToRad(camera.fov);
	let dist = (fitH * 0.5 + 0.35) / Math.tan(fov / 2) * 1.12;
	if (mobile) dist = Math.max(dist, (R * 2 + 0.2) / (Math.tan(fov / 2) * camera.aspect) * (1.2 + e * 0.55));
	else dist *= 1.05;
	camera.position.set(0, Math.sin(alto) * dist, Math.cos(alto) * dist);
	camera.lookAt(0, 0, 0);
	camera.updateMatrixWorld();

	renderer.render(scene, camera);

	// linee di richiamo: punto sul bordo visibile di ogni strato → etichetta
	destra.setFromMatrixColumn(camera.matrixWorld, 0).normalize();
	const centro = proietta(new THREE.Vector3(0, 0, 0));
	const lineeT = seg(p, 0.42, 0.86);
	strati.forEach((s, i) => {
		const ordine = N - 1 - i; // dall'alto verso il basso
		const t0 = ordine / N * 0.62;
		const t = easeO(seg(lineeT, t0, t0 + 0.38));
		const ym = s.g.position.y + s.h * 0.5;
		const a = proietta(new THREE.Vector3(0, ym, 0).addScaledVector(destra, R * 0.96 * s.lato));
		const raggioPx = Math.abs(a[0] - centro[0]);
		const colonna = centro[0] + s.lato * (raggioPx + (mobile ? 26 : Math.min(150, W * 0.09)));
		const gomito = centro[0] + s.lato * (raggioPx + (mobile ? 12 : 40));
		const ly = a[1];
		const d = `M${a[0].toFixed(1)},${a[1].toFixed(1)} L${gomito.toFixed(1)},${ly.toFixed(1)} L${colonna.toFixed(1)},${ly.toFixed(1)}`;
		s.path.setAttribute('d', d);
		const len = Math.abs(colonna - a[0]) + 1;
		s.path.style.strokeDasharray = `${len} ${len}`;
		s.path.style.strokeDashoffset = String(len * (1 - t));
		s.dot.setAttribute('cx', a[0].toFixed(1));
		s.dot.setAttribute('cy', a[1].toFixed(1));
		s.dot.style.opacity = t > 0 ? 1 : 0;
		const tl = seg(t, 0.55, 1);
		// su schermi stretti l'etichetta occupa lo spazio rimasto fino al bordo e va a capo
		if (mobile) {
			const libero = Math.floor(s.lato > 0 ? W - colonna - 22 : colonna - 22);
			if (s.maxW !== libero) { s.el.style.maxWidth = libero + 'px'; s.maxW = libero; s.lw = 0; }
		} else if (s.maxW) { s.el.style.maxWidth = ''; s.maxW = 0; s.lw = 0; }
		// misure dell'etichetta lette solo quando cambiano (niente layout a ogni frame)
		if (!s.lw) { s.lw = s.el.offsetWidth; s.lh = s.el.offsetHeight; }
		const lw = s.lw, lh = s.lh;
		const lx = s.lato > 0 ? colonna + 10 : colonna - 10 - lw;
		s.el.style.transform = `translate(${(lx + s.lato * (1 - tl) * 14).toFixed(1)}px, ${(ly - lh * 0.5 - 2).toFixed(1)}px)`;
		s.el.style.opacity = tl;
	});

	pct.textContent = String(Math.round(e * 100)).padStart(3, '0');
	const cp = seg(p, 0.88, 0.98);
	caption.style.opacity = cp;
	caption.style.transform = `translateY(${(1 - cp) * 16}px)`;
}
gsap.ticker.add(frame);

// se la finestra cambia, ScrollTrigger ricalcola il pin
window.addEventListener('load', () => ScrollTrigger.refresh());
void trigger;
