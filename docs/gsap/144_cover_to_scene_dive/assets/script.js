// 144 · Cover To Scene Dive
// Una copertina di rivista al centro di una sezione fissata. La "foto" della copertina è già la scena three.js,
// vista attraverso un ritaglio (clip-path) grande quanto la pagina. Con lo scroll:
//  1. il ritaglio si allarga fino a tutto schermo e il contenuto si ingrandisce con lui (stesso fattore della grafica);
//  2. la grafica (testata, sommari, codice a barre, bollo) si stacca a strati: ognuno ha una profondità, cresce e
//     scivola verso l'esterno con velocità diversa e sfuma;
//  3. la camera, che non si è mai fermata, continua ad avanzare sulla scrivania fino alla tazza fumante.
// Nessuno stacco: dall'inizio alla fine è la stessa inquadratura che cambia.
import * as THREE from 'three';

gsap.registerPlugin(ScrollTrigger);

const riduci = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Lenis: una sola istanza sincronizzata col ticker GSAP ---------- */
const lenis = new Lenis({ lerp: 0.1 });
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add((t) => lenis.raf(t * 1000));
gsap.ticker.lagSmoothing(0);

/* ---------- elementi ---------- */
const dive = document.querySelector('.dive');
const canvas = document.querySelector('.dive__scena');
const grana = document.querySelector('.dive__grana');
const cover = document.querySelector('.cover');
const ombraEl = document.querySelector('.cover__ombra');
const fine = document.querySelector('.dive__fine');
const velo = document.querySelector('.dive__velo');
const strati = [...document.querySelectorAll('.strato')].map((el) => ({ el, z: parseFloat(el.dataset.z), r: parseFloat(el.dataset.r || 0) }));

/* ---------- codice a barre disegnato (deterministico) ---------- */
{
	const svg = document.querySelector('.barre');
	let seme = 7;
	const rnd = () => ((seme = (seme * 16807) % 2147483647) / 2147483647);
	let x = 2;
	let html = '';
	while (x < 118) {
		const w = [0.8, 1.2, 1.8, 2.6][Math.floor(rnd() * 4)];
		const guardia = x < 5 || x > 113 || Math.abs(x - 60) < 2;
		html += `<rect x="${x.toFixed(2)}" y="0" width="${w}" height="${guardia ? 52 : 46}"/>`;
		x += w + [0.8, 1.2, 2][Math.floor(rnd() * 3)];
	}
	svg.innerHTML = html;
}

/* ---------- grana fotografica: una piastrella di rumore generata una volta ---------- */
{
	const c = document.createElement('canvas');
	c.width = c.height = 160;
	const g = c.getContext('2d');
	const img = g.createImageData(160, 160);
	for (let i = 0; i < img.data.length; i += 4) {
		const v = 128 + (Math.random() - 0.5) * 120;
		img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
		img.data[i + 3] = 255;
	}
	g.putImageData(img, 0, 0);
	grana.style.backgroundImage = `url(${c.toDataURL()})`;
}

/* ---------- renderer ---------- */
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.02;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x231e19);
const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 120);

/* ---------- texture disegnate in canvas ---------- */
function tela(w, h, draw) {
	const c = document.createElement('canvas');
	c.width = w; c.height = h;
	draw(c.getContext('2d'), w, h);
	return c;
}
function tex(c, { srgb = true, repeat = null } = {}) {
	const t = new THREE.CanvasTexture(c);
	if (srgb) t.colorSpace = THREE.SRGBColorSpace;
	t.anisotropy = 8;
	if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
	return t;
}
// rovere chiaro: venature lunghe e ondulate
const legno = tex(tela(1024, 512, (g, w, h) => {
	g.fillStyle = '#b48a5e'; g.fillRect(0, 0, w, h);
	for (let i = 0; i < 260; i++) {
		const y0 = Math.random() * h;
		const a = 2 + Math.random() * 8, f = 0.002 + Math.random() * 0.006, ph = Math.random() * 6;
		g.strokeStyle = Math.random() < 0.5 ? `rgba(120,78,44,${0.08 + Math.random() * 0.2})` : `rgba(222,186,140,${0.06 + Math.random() * 0.16})`;
		g.lineWidth = 0.6 + Math.random() * 2.4;
		g.beginPath();
		for (let x = 0; x <= w; x += 16) {
			const y = y0 + Math.sin(x * f + ph) * a;
			x ? g.lineTo(x, y) : g.moveTo(x, y);
		}
		g.stroke();
	}
	// due nodi morbidi
	for (const [x, y] of [[300, 180], [780, 360]]) {
		const r = g.createRadialGradient(x, y, 2, x, y, 40);
		r.addColorStop(0, 'rgba(95,60,32,.5)'); r.addColorStop(1, 'rgba(95,60,32,0)');
		g.fillStyle = r; g.beginPath(); g.ellipse(x, y, 60, 18, 0, 0, 7); g.fill();
	}
}), { repeat: [2, 1] });
// intonaco: tinta calda con macchie e puntinatura
const intonaco = tela(512, 512, (g, w, h) => {
	g.fillStyle = '#ddd2c1'; g.fillRect(0, 0, w, h);
	for (let i = 0; i < 900; i++) {
		const x = Math.random() * w, y = Math.random() * h, r = 6 + Math.random() * 40;
		const rg = g.createRadialGradient(x, y, 0, x, y, r);
		const c = Math.random() < 0.5 ? '255,250,240' : '170,150,125';
		rg.addColorStop(0, `rgba(${c},0.05)`); rg.addColorStop(1, `rgba(${c},0)`);
		g.fillStyle = rg; g.fillRect(x - r, y - r, r * 2, r * 2);
	}
	const d = g.getImageData(0, 0, w, h);
	for (let i = 0; i < d.data.length; i += 4) {
		const n = (Math.random() - 0.5) * 10;
		d.data[i] += n; d.data[i + 1] += n; d.data[i + 2] += n;
	}
	g.putImageData(d, 0, 0);
});
const intonacoMap = tex(intonaco, { repeat: [3, 2] });
const intonacoBump = tex(intonaco, { srgb: false, repeat: [3, 2] });
// smalto puntinato della ceramica
const puntini = tex(tela(512, 256, (g, w, h) => {
	g.fillStyle = '#ece5d6'; g.fillRect(0, 0, w, h);
	for (let i = 0; i < 1400; i++) {
		g.fillStyle = `rgba(90,70,50,${0.15 + Math.random() * 0.5})`;
		g.beginPath(); g.arc(Math.random() * w, Math.random() * h, Math.random() * 1.3 + 0.3, 0, 7); g.fill();
	}
}));
// gobo: la finestra fuori campo con le foglie davanti, sfocata
const gobo = tex(tela(512, 512, (g, w, h) => {
	g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
	g.filter = 'blur(7px)';
	g.fillStyle = '#fff';
	const cx = w / 2, cy = h / 2, pw = 118, ph = 150, sp = 14;
	for (const [i, j] of [[-1, -1], [0, -1], [-1, 0], [0, 0]]) g.fillRect(cx + i * (pw + sp) + sp / 2, cy + j * (ph + sp) + sp / 2, pw, ph);
	g.filter = 'blur(5px)';
	g.fillStyle = '#000';
	for (let i = 0; i < 34; i++) {
		const x = 120 + Math.random() * 150, y = 90 + Math.random() * 200;
		g.save(); g.translate(x, y); g.rotate(Math.random() * 3.14);
		g.beginPath(); g.ellipse(0, 0, 16 + Math.random() * 14, 6 + Math.random() * 4, 0, 0, 7); g.fill();
		g.restore();
	}
	g.lineWidth = 3; g.strokeStyle = '#000';
	g.beginPath(); g.moveTo(80, 330); g.quadraticCurveTo(190, 220, 280, 110); g.stroke();
}), { srgb: true });

/* ---------- ambiente per i riflessi: stanza calda con una finestra luminosa a sinistra ---------- */
{
	const env = new THREE.Scene();
	env.add(new THREE.Mesh(new THREE.BoxGeometry(30, 14, 30), new THREE.MeshBasicMaterial({ color: 0x6b5d4f, side: THREE.BackSide })));
	const pannello = (w, h, c, pos, rot) => {
		const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: c }));
		m.position.set(...pos); m.rotation.set(...rot); env.add(m);
	};
	pannello(10, 7, new THREE.Color(5, 4.6, 4), [-14.9, 2, 2], [0, Math.PI / 2, 0]);
	pannello(14, 5, new THREE.Color(0.9, 0.85, 0.8), [0, 6.9, 0], [Math.PI / 2, 0, 0]);
	pannello(8, 4, new THREE.Color(1.2, 1.1, 1), [14.9, 1, -2], [0, -Math.PI / 2, 0]);
	const pmrem = new THREE.PMREMGenerator(renderer);
	scene.environment = pmrem.fromScene(env, 0.04).texture;
	pmrem.dispose();
}

/* ---------- luci ---------- */
const sole = new THREE.SpotLight(0xffe0b8, 3.4, 0, 0.46, 0.55, 0);
sole.position.set(-13, 12, 9);
sole.target.position.set(0.5, 0, -1.5);
sole.map = gobo;
sole.castShadow = true;
sole.shadow.mapSize.set(2048, 2048);
sole.shadow.camera.near = 8;
sole.shadow.camera.far = 40;
sole.shadow.bias = -0.0004;
sole.shadow.normalBias = 0.02;
sole.shadow.radius = 4;
scene.add(sole, sole.target);
scene.add(new THREE.HemisphereLight(0xf1e4d2, 0x5a4a3a, 0.75));
const riempimento = new THREE.DirectionalLight(0xc9d4ec, 0.28);
riempimento.position.set(8, 5, 6);
scene.add(riempimento);

/* ---------- materiali ---------- */
const M = {
	legno: new THREE.MeshStandardMaterial({ map: legno, roughness: 0.5, metalness: 0 }),
	legnoBordo: new THREE.MeshStandardMaterial({ color: 0x8a6440, roughness: 0.6 }),
	muro: new THREE.MeshStandardMaterial({ map: intonacoMap, bumpMap: intonacoBump, bumpScale: 0.6, roughness: 1 }),
	smalto: new THREE.MeshPhysicalMaterial({ map: puntini, roughness: 0.32, clearcoat: 0.7, clearcoatRoughness: 0.12, envMapIntensity: 0.8 }),
	argilla: new THREE.MeshStandardMaterial({ color: 0xb07a55, roughness: 0.9 }),
	caffe: new THREE.MeshPhysicalMaterial({
		roughness: 0.2, clearcoat: 0.5, clearcoatRoughness: 0.2, envMapIntensity: 0.6,
		map: tex(tela(256, 256, (g, w, h) => {
			const r = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
			r.addColorStop(0, '#2b170b'); r.addColorStop(0.72, '#3a2112'); r.addColorStop(0.9, '#7a4a28'); r.addColorStop(1, '#a8794e');
			g.fillStyle = r; g.fillRect(0, 0, w, h);
		})),
	}),
	vaso: new THREE.MeshStandardMaterial({ color: 0xa4573a, roughness: 0.78 }),
	ramo: new THREE.MeshStandardMaterial({ color: 0x4a3626, roughness: 0.9 }),
	foglia: new THREE.MeshStandardMaterial({ color: 0x8b9a7c, roughness: 0.7, side: THREE.DoubleSide }),
	pagine: new THREE.MeshStandardMaterial({ color: 0xeee6d4, roughness: 0.95 }),
	libro1: new THREE.MeshStandardMaterial({ color: 0x5f6d58, roughness: 0.8 }),
	libro2: new THREE.MeshStandardMaterial({ color: 0xc89a4a, roughness: 0.75 }),
	libro3: new THREE.MeshStandardMaterial({ color: 0x3b3a44, roughness: 0.8 }),
	quaderno: new THREE.MeshStandardMaterial({ color: 0x2f3b36, roughness: 0.7 }),
	elastico: new THREE.MeshStandardMaterial({ color: 0x14120f, roughness: 0.6 }),
	matita: new THREE.MeshStandardMaterial({ color: 0xd9a63b, roughness: 0.45 }),
	cedro: new THREE.MeshStandardMaterial({ color: 0xd8b48a, roughness: 0.8 }),
	grafite: new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.4, metalness: 0.3 }),
	cornice: new THREE.MeshStandardMaterial({ color: 0x2b241e, roughness: 0.55 }),
	passe: new THREE.MeshStandardMaterial({ color: 0xf2ede3, roughness: 0.95 }),
};

const ombreggia = (o) => o.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
// profilo ricampionato a passo costante: curve morbide e UV senza stiramenti (la v segue la lunghezza)
const tornio = (pts, seg = 96, n = 90) => {
	const curva = new THREE.SplineCurve(pts.map(([x, y]) => new THREE.Vector2(x, y)));
	const punti = curva.getSpacedPoints(n).map((v) => new THREE.Vector2(Math.max(0, v.x), v.y));
	return new THREE.LatheGeometry(punti, seg);
};

/* ---------- scrivania e parete ---------- */
const piano = new THREE.Mesh(new THREE.BoxGeometry(34, 0.5, 9), [M.legnoBordo, M.legnoBordo, M.legno, M.legnoBordo, M.legnoBordo, M.legnoBordo]);
piano.position.set(0, -0.25, 0.5);
piano.receiveShadow = true;
scene.add(piano);
const muro = new THREE.Mesh(new THREE.PlaneGeometry(40, 18), M.muro);
muro.position.set(0, 6, -4);
muro.receiveShadow = true;
scene.add(muro);

/* ---------- tazza e piattino (unità: 10 cm) ---------- */
const tazza = new THREE.Group();
{
	const piattino = new THREE.Mesh(tornio([[0, 0.02], [0.36, 0.02], [0.4, 0], [0.48, 0], [0.52, 0.03], [0.62, 0.07], [0.76, 0.13], [0.8, 0.15], [0.79, 0.165], [0.72, 0.15], [0.58, 0.1], [0.46, 0.085], [0, 0.085]]), M.smalto);
	tazza.add(piattino);
	const piede = new THREE.Mesh(tornio([[0, 0.085], [0.26, 0.085], [0.28, 0.1], [0.28, 0.16], [0, 0.16]]), M.argilla);
	tazza.add(piede);
	// parete esterna e interna in un solo profilo: dal piede al bordo e giù dentro
	const corpo = new THREE.Mesh(tornio([
		[0.27, 0.16], [0.33, 0.2], [0.39, 0.32], [0.42, 0.5], [0.43, 0.7], [0.44, 0.86], [0.445, 0.9],
		[0.43, 0.905], [0.405, 0.87], [0.395, 0.7], [0.38, 0.5], [0.34, 0.3], [0.2, 0.22], [0, 0.21],
	]), M.smalto);
	tazza.add(corpo);
	const caffe = new THREE.Mesh(new THREE.CircleGeometry(0.4, 64), M.caffe);
	caffe.rotation.x = -Math.PI / 2;
	caffe.position.y = 0.74;
	tazza.add(caffe);
	const manico = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.045, 20, 48, Math.PI * 1.25), M.smalto);
	manico.rotation.z = -Math.PI * 0.62;
	manico.position.set(0.46, 0.56, 0);
	manico.scale.set(1, 1.15, 1);
	tazza.add(manico);
	tazza.position.set(0, 0, 0.4);
	tazza.rotation.y = -0.55;
	ombreggia(tazza);
	scene.add(tazza);
}

/* ---------- quaderno e matita ---------- */
{
	const q = new THREE.Group();
	const corpo = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.12, 2.9), [M.pagine, M.quaderno, M.quaderno, M.quaderno, M.pagine, M.pagine]);
	corpo.position.y = 0.06;
	const elastico = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.125, 2.92), M.elastico);
	elastico.position.set(0.82, 0.062, 0);
	q.add(corpo, elastico);
	const matita = new THREE.Group();
	const asta = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.6, 6), M.matita);
	const punta = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.16, 6), M.cedro);
	punta.position.y = 0.88;
	const mina = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.05, 6), M.grafite);
	mina.position.y = 0.975;
	matita.add(asta, punta, mina);
	matita.rotation.set(Math.PI / 2, 0, 0.5);
	matita.position.set(-0.15, 0.165, 0.1);
	q.add(matita);
	q.position.set(2.15, 0, 1.0);
	q.rotation.y = 0.32;
	ombreggia(q);
	scene.add(q);
}

/* ---------- pila di libri ---------- */
{
	const libro = (w, h, d, mat) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [M.pagine, mat, mat, mat, M.pagine, M.pagine]);
	const a = libro(3.0, 0.34, 2.2, M.libro1);
	a.position.set(0, 0.17, 0);
	const b = libro(2.6, 0.26, 1.9, M.libro2);
	b.position.set(0.12, 0.47, 0.05); b.rotation.y = 0.12;
	const c = libro(2.3, 0.2, 1.7, M.libro3);
	c.position.set(-0.06, 0.7, -0.02); c.rotation.y = -0.07;
	const pila = new THREE.Group();
	pila.add(a, b, c);
	pila.position.set(-2.9, 0, -1.7);
	pila.rotation.y = 0.18;
	ombreggia(pila);
	scene.add(pila);
}

/* ---------- vaso con un ramo ---------- */
{
	const g = new THREE.Group();
	g.add(new THREE.Mesh(tornio([[0, 0], [0.42, 0], [0.5, 0.15], [0.58, 0.55], [0.55, 0.95], [0.36, 1.35], [0.2, 1.62], [0.19, 1.78], [0.24, 1.84], [0.17, 1.84], [0.14, 1.7], [0, 1.6]], 64), M.vaso));
	const rami = [
		[[0, 1.6, 0], [0.05, 2.6, 0.1], [-0.25, 3.7, 0.15], [-0.7, 4.6, 0.1]],
		[[0, 1.6, 0], [0.2, 2.4, 0], [0.55, 3.2, -0.1], [1.1, 3.8, -0.2]],
		[[0, 1.6, 0], [-0.1, 2.3, 0.05], [-0.6, 2.9, 0.2], [-1.0, 3.2, 0.25]],
	];
	const fogliaGeo = new THREE.CircleGeometry(0.13, 16);
	rami.forEach((pts, i) => {
		const curva = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
		g.add(new THREE.Mesh(new THREE.TubeGeometry(curva, 40, 0.022 - i * 0.004, 6), M.ramo));
		for (let k = 0; k < 9; k++) {
			const t = 0.3 + (k / 9) * 0.68;
			const p = curva.getPointAt(t);
			const f = new THREE.Mesh(fogliaGeo, M.foglia);
			f.position.copy(p).add(new THREE.Vector3((k % 2 ? 1 : -1) * 0.12, 0, 0.02));
			f.rotation.set(Math.random() * 0.8 - 0.4, Math.random() * 3, Math.random() * 3);
			f.scale.setScalar(0.7 + Math.random() * 0.6);
			g.add(f);
		}
	});
	g.position.set(-1.2, 0, -2.75);
	ombreggia(g);
	scene.add(g);
}

/* ---------- stampa incorniciata alla parete ---------- */
{
	const g = new THREE.Group();
	const L = 2.7, sp = 0.09;
	const telaio = new THREE.Mesh(new THREE.BoxGeometry(L, L, sp), M.cornice);
	const passe = new THREE.Mesh(new THREE.PlaneGeometry(L - 0.16, L - 0.16), M.passe);
	passe.position.z = sp / 2 + 0.002;
	const stampa = new THREE.Mesh(new THREE.PlaneGeometry(L - 0.75, L - 0.75), new THREE.MeshStandardMaterial({ roughness: 0.9 }));
	stampa.position.z = sp / 2 + 0.004;
	new THREE.TextureLoader().load('assets/img/stampa.jpg', (t) => {
		t.colorSpace = THREE.SRGBColorSpace;
		t.anisotropy = 8;
		stampa.material.map = t;
		stampa.material.needsUpdate = true;
	});
	g.add(telaio, passe, stampa);
	g.position.set(2.5, 3.85, -4 + sp / 2 + 0.01);
	g.rotation.z = 0.006;
	ombreggia(g);
	scene.add(g);
}

/* ---------- vapore: due piani con rumore animato, sempre rivolti alla camera ---------- */
const vaporeMat = new THREE.ShaderMaterial({
	transparent: true,
	depthWrite: false,
	uniforms: { uT: { value: 0 }, uA: { value: 1 } },
	vertexShader: /* glsl */`
		varying vec2 vUv;
		void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
	fragmentShader: /* glsl */`
		uniform float uT; uniform float uA; varying vec2 vUv;
		float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
		float n(vec2 p) {
			vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
			return mix(mix(h(i), h(i + vec2(1.0, 0.0)), f.x), mix(h(i + vec2(0.0, 1.0)), h(i + 1.0), f.x), f.y);
		}
		void main() {
			float y = vUv.y;
			float x = vUv.x - 0.5 + sin(y * 5.0 - uT * 1.1) * 0.07 * y + (n(vec2(y * 2.5 - uT * 0.5, 3.0)) - 0.5) * 0.3 * y;
			float w = mix(0.07, 0.3, y);
			float banda = smoothstep(w, 0.0, abs(x));
			float m = n(vec2(vUv.x * 5.0, y * 3.5 - uT * 0.8)) * 0.6 + n(vec2(vUv.x * 11.0, y * 7.0 - uT * 1.4)) * 0.4;
			float a = banda * smoothstep(0.25, 0.9, m + 0.25) * smoothstep(0.0, 0.18, y) * smoothstep(1.0, 0.45, y) * uA;
			gl_FragColor = vec4(vec3(1.0, 0.98, 0.95), min(1.0, a * 0.85));
		}`,
});
const vapore = new THREE.Group();
for (let i = 0; i < 2; i++) {
	const v = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.9), vaporeMat);
	v.position.set(i ? 0.08 : -0.06, 0.95, i ? -0.05 : 0.05);
	v.rotation.y = i ? 0.5 : -0.3;
	v.renderOrder = 2;
	vapore.add(v);
}
vapore.position.copy(tazza.position);
scene.add(vapore);

/* ---------- percorso della camera ---------- */
const percorso = new THREE.CatmullRomCurve3([
	new THREE.Vector3(0.0, 2.75, 8.8),
	new THREE.Vector3(0.1, 2.4, 6.4),
	new THREE.Vector3(0.3, 2.1, 4.8),
	new THREE.Vector3(0.45, 1.95, 3.7),
], false, 'centripetal');
const mira = new THREE.CatmullRomCurve3([
	new THREE.Vector3(0.1, 1.45, -0.8),
	new THREE.Vector3(0.05, 1.15, -0.3),
	new THREE.Vector3(0.02, 0.9, 0.1),
	new THREE.Vector3(-0.05, 0.78, 0.3),
], false, 'centripetal');

/* ---------- scroll ---------- */
const st = { p: 0 };
gsap.to(st, {
	p: 1,
	ease: 'none',
	scrollTrigger: {
		trigger: dive,
		start: 'top top',
		end: () => '+=' + Math.round(innerHeight * 4.2),
		pin: true,
		scrub: 0.8,
		invalidateOnRefresh: true,
	},
});

/* ---------- impaginazione della copertina ---------- */
const FC = THREE.MathUtils.degToRad(33); // campo verticale dentro la copertina
const RAPPORTO = 0.75;                   // larghezza / altezza della copertina
let W = 1, H = 1, c0 = { x: 0, y: 0, w: 1, h: 1 }, magFine = 1;
function impagina() {
	W = dive.clientWidth; H = dive.clientHeight;
	renderer.setSize(W, H, false);
	const h0 = Math.min(H * 0.8, (W * 0.84) / RAPPORTO);
	const w0 = h0 * RAPPORTO;
	c0 = { x: (W - w0) / 2, y: (H - h0) / 2, w: w0, h: h0 };
	// a tutto schermo il contenuto si è ingrandito come la pagina, ma non oltre 1.35 (su telefono)
	magFine = Math.min(H / h0, 1.35);
	// fine corsa: in orizzontale la tazza va a destra (didascalia a sinistra), in verticale sale (didascalia sotto)
	const verticale = W < H;
	mira.points[3].set(verticale ? -0.02 : -0.95, verticale ? 0.32 : 0.74, 0.3);
	mira.points[2].set(verticale ? 0.0 : -0.3, verticale ? 0.7 : 0.88, 0.1);
	mira.updateArcLengths();
	Object.assign(cover.style, { left: c0.x + 'px', top: c0.y + 'px', width: w0 + 'px', height: h0 + 'px' });
	cover.style.setProperty('--cw', w0 + 'px');
	// centro di ogni livello rispetto al centro della copertina (per farli "esplodere" verso l'esterno)
	strati.forEach((s) => {
		s.el.style.transform = `rotate(${s.r}deg)`;
		const r = s.el.getBoundingClientRect();
		const rc = cover.getBoundingClientRect();
		s.dx = r.left + r.width / 2 - (rc.left + rc.width / 2);
		s.dy = r.top + r.height / 2 - (rc.top + rc.height / 2);
	});
}
addEventListener('resize', () => { impagina(); });
impagina();

/* ---------- puntatore: leggera parallasse della camera (su touch resta ferma) ---------- */
const pt = { x: 0, y: 0, tx: 0, ty: 0 };
addEventListener('pointermove', (e) => {
	if (e.pointerType !== 'mouse') return;
	pt.tx = (e.clientX / innerWidth - 0.5) * 2;
	pt.ty = (e.clientY / innerHeight - 0.5) * 2;
});

/* ---------- visibilità: si disegna solo quando la sezione è a schermo ---------- */
let visibile = true;
new IntersectionObserver(([e]) => { visibile = e.isIntersecting; }).observe(dive);

/* ---------- ciclo ---------- */
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const seg = (p, a, b) => clamp01((p - a) / (b - a));
const lerp = (a, b, t) => a + (b - a) * t;
const eIO = gsap.parseEase('power2.inOut');
const eApri = gsap.parseEase('power2.inOut');
const eViaggio = gsap.parseEase('sine.inOut');
const pos = new THREE.Vector3(), bersaglio = new THREE.Vector3();
let granaPasso = 0;

function frame(time) {
	if (!visibile) return;
	const p = st.p;

	// 1 · la pagina si apre fino a tutto schermo
	const k = eApri(seg(p, 0.03, 0.42));
	const cx = lerp(c0.x, 0, k), cy = lerp(c0.y, 0, k), cw = lerp(c0.w, W, k), ch = lerp(c0.h, H, k);
	const raggio = lerp(3, 0, k);
	const clip = `inset(${cy.toFixed(1)}px ${(W - cx - cw).toFixed(1)}px ${(H - cy - ch).toFixed(1)}px ${cx.toFixed(1)}px round ${raggio.toFixed(1)}px)`;
	canvas.style.clipPath = clip;
	grana.style.clipPath = clip;
	grana.style.opacity = String(lerp(0.34, 0.2, k));
	Object.assign(ombraEl.style, {
		width: cw + 'px', height: ch + 'px',
		transform: `translate(${(cx - c0.x).toFixed(1)}px, ${(cy - c0.y).toFixed(1)}px)`,
		opacity: String(1 - k),
	});

	// ingrandimento del contenuto: identico per la foto (campo della camera) e per la grafica
	const mag = lerp(1, magFine, k);
	camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(FC / 2) * (H / c0.h) / mag));
	camera.aspect = W / H;
	camera.updateProjectionMatrix();

	// 2 · la grafica si stacca a strati: più "vicino" è il livello, più cresce e scappa
	const g = seg(p, 0.02, 0.3);
	strati.forEach((s) => {
		const t = eIO(clamp01(g * (0.75 + s.z * 0.35)));
		const sc = mag * (1 + t * s.z * 1.5);
		const fuga = 1 + t * s.z * 2.2;
		const x = s.dx * (mag * fuga - 1);
		const y = s.dy * (mag * fuga - 1) - t * s.z * 40;
		s.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${sc.toFixed(4)}) rotate(${(s.r * (1 - t * 0.6)).toFixed(2)}deg)`;
		s.el.style.opacity = String(1 - seg(t, 0.2, 0.7));
	});

	// 3 · la camera avanza sulla scrivania fino alla tazza (non si ferma mai)
	const u = eViaggio(seg(p, 0.0, 0.96));
	percorso.getPointAt(u, pos);
	mira.getPointAt(u, bersaglio);
	pt.x += (pt.tx - pt.x) * 0.05;
	pt.y += (pt.ty - pt.y) * 0.05;
	const amp = riduci ? 0 : lerp(0.28, 0.08, u);
	const respiro = riduci ? 0 : Math.sin(time * 0.6) * 0.03;
	camera.position.set(pos.x + pt.x * amp, pos.y - pt.y * amp * 0.6 + respiro, pos.z);
	camera.lookAt(bersaglio);

	// vapore: più visibile da vicino, rivolto alla camera
	vaporeMat.uniforms.uT.value = time;
	vaporeMat.uniforms.uA.value = lerp(0.65, 1, u);
	vapore.rotation.y = Math.atan2(camera.position.x - vapore.position.x, camera.position.z - vapore.position.z);

	// grana che "vibra" come pellicola (12 volte al secondo)
	if (!riduci && (granaPasso = (granaPasso + 1) % 5) === 0) {
		grana.style.backgroundPosition = `${(Math.random() * 160) | 0}px ${(Math.random() * 160) | 0}px`;
	}

	// didascalia finale
	const f = seg(p, 0.86, 0.96);
	fine.style.opacity = String(f);
	velo.style.opacity = String(f);
	fine.style.transform = `translateY(${((1 - f) * 18).toFixed(1)}px)`;

	renderer.render(scene, camera);
}
gsap.ticker.add(frame);
addEventListener('load', () => ScrollTrigger.refresh());
