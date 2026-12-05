// 126 · Dolly Zoom Scroll
// Effetto vertigine vero in three.js, dentro una sezione fissata (pin + scrub).
// Un ritratto incorniciato su un piedistallo sta a z = 0, il corridoio di porte si allontana verso -z.
// Lo scroll porta la camera da 2,6 a 26 m di distanza e ricalcola il campo visivo perché l'altezza inquadrata
// sul piano del ritratto resti costante: fov = 2·atan(h / 2d). Il soggetto non cambia, le porte dietro sì.
// Rendering solo quando cambia qualcosa (scroll, resize, texture), su un unico ciclo: il ticker di GSAP.
import * as THREE from 'three';

gsap.registerPlugin(ScrollTrigger);

const riduci = matchMedia('(prefers-reduced-motion: reduce)').matches;

if (!riduci) {
	const lenis = new Lenis({ lerp: 0.1 });
	lenis.on('scroll', ScrollTrigger.update);
	gsap.ticker.add((t) => lenis.raf(t * 1000));
	gsap.ticker.lagSmoothing(0);
}

const pin = document.querySelector('.vertigo__pin');
const canvas = document.querySelector('.vertigo__canvas');
const hudDist = document.querySelector('.hud__dist');
const hudFoc = document.querySelector('.hud__foc');
const hudBarra = document.querySelector('.hud__barra span');
const fine = document.querySelector('.vertigo__fine');
const velo = document.querySelector('.vertigo__velo');

// ---------- costanti della scena ----------
const LARGO = 4.4;          // larghezza del corridoio
const ALTO = 3.6;           // altezza del soffitto
const PASSO = 3;            // distanza tra una porta e l'altra
const N_PORTE = 26;
const FONDO = -(N_PORTE * PASSO + 4);   // parete luminosa in fondo
const DAVANTI = 32;         // il corridoio continua anche alle spalle della camera
const OCCHI = 1.35;         // altezza della camera
const D0 = 2.6, D1 = 26;    // distanza iniziale e finale dal ritratto

const C = {
	parete: '#22403a',
	cornice: '#e3d6bd',
	soffitto: '#121c1a',
	nebbia: '#0d1615',
	luce: '#ffd9a0',
};

let renderer;
try {
	renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
} catch (err) {
	console.info('WebGL non disponibile');
}
if (renderer) avvia();

function avvia() {
	renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
	renderer.outputColorSpace = THREE.SRGBColorSpace;
	renderer.toneMapping = THREE.ACESFilmicToneMapping;
	renderer.toneMappingExposure = 1.05;

	const scene = new THREE.Scene();
	scene.background = new THREE.Color(C.nebbia);
	scene.fog = new THREE.Fog(C.nebbia, 10, 80);
	const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 260);
	const maxAniso = renderer.capabilities.getMaxAnisotropy();

	let sporco = true;   // serve un nuovo render

	// ---------- texture procedurali ----------
	function texCanvas(w, h, disegna) {
		const c = document.createElement('canvas');
		c.width = w; c.height = h;
		disegna(c.getContext('2d'), w, h);
		const t = new THREE.CanvasTexture(c);
		t.colorSpace = THREE.SRGBColorSpace;
		t.anisotropy = maxAniso;
		return t;
	}
	// rumore leggero per dare grana ai materiali
	function grana(ctx, w, h, forza, n) {
		for (let i = 0; i < n; i++) {
			const v = Math.random() < 0.5 ? 0 : 255;
			ctx.fillStyle = `rgba(${v},${v},${v},${Math.random() * forza})`;
			ctx.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2);
		}
	}

	// pavimento a scacchi di marmo, venature appena accennate
	const texScacchi = texCanvas(512, 512, (ctx, w, h) => {
		const m = w / 2;
		for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) {
			ctx.fillStyle = (x + y) % 2 ? '#14181a' : '#e7e1d4';
			ctx.fillRect(x * m, y * m, m, m);
		}
		ctx.globalAlpha = 0.18;
		ctx.lineWidth = 1.2;
		for (let i = 0; i < 18; i++) {
			ctx.strokeStyle = i % 2 ? '#8d8576' : '#5d6266';
			ctx.beginPath();
			let x = Math.random() * w, y = Math.random() * h;
			ctx.moveTo(x, y);
			for (let k = 0; k < 6; k++) { x += (Math.random() - 0.3) * 120; y += (Math.random() - 0.5) * 80; ctx.lineTo(x, y); }
			ctx.stroke();
		}
		ctx.globalAlpha = 1;
		grana(ctx, w, h, 0.06, 9000);
		// fughe tra le lastre
		ctx.strokeStyle = 'rgba(0,0,0,0.35)';
		ctx.lineWidth = 2;
		ctx.strokeRect(0, 0, w, h);
		ctx.beginPath(); ctx.moveTo(m, 0); ctx.lineTo(m, h); ctx.moveTo(0, m); ctx.lineTo(w, m); ctx.stroke();
	});
	texScacchi.wrapS = texScacchi.wrapT = THREE.RepeatWrapping;
	const lato = LARGO / 3;   // tre coppie di lastre nella larghezza
	texScacchi.repeat.set(LARGO / lato, (DAVANTI - FONDO) / lato);

	// parete: boiserie in basso, intonaco sopra, una modanatura come corrimano; un modulo per ogni passo
	const texParete = texCanvas(512, 614, (ctx, w, h) => {
		const g = ctx.createLinearGradient(0, 0, 0, h);
		g.addColorStop(0, '#1b332e');
		g.addColorStop(0.65, C.parete);
		g.addColorStop(1, '#1a302b');
		ctx.fillStyle = g;
		ctx.fillRect(0, 0, w, h);
		const yZoccolo = h * (1 - 1.05 / ALTO);
		// pannelli della boiserie
		ctx.fillStyle = '#1a322d';
		ctx.fillRect(0, yZoccolo, w, h - yZoccolo);
		ctx.strokeStyle = 'rgba(227,214,189,0.22)';
		ctx.lineWidth = 3;
		ctx.strokeRect(w * 0.12, yZoccolo + 22, w * 0.76, h - yZoccolo - 50);
		// corrimano
		ctx.fillStyle = 'rgba(227,214,189,0.55)';
		ctx.fillRect(0, yZoccolo - 6, w, 8);
		// battiscopa
		ctx.fillStyle = '#0e1a18';
		ctx.fillRect(0, h - 18, w, 18);
		grana(ctx, w, h, 0.05, 12000);
	});
	texParete.wrapS = THREE.RepeatWrapping;
	texParete.repeat.set((DAVANTI - FONDO) / PASSO, 1);

	// macchia di luce morbida per i coni delle lampade (additiva)
	const texAlone = texCanvas(256, 256, (ctx, w, h) => {
		const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
		g.addColorStop(0, 'rgba(255,255,255,1)');
		g.addColorStop(0.35, 'rgba(255,255,255,0.45)');
		g.addColorStop(1, 'rgba(255,255,255,0)');
		ctx.fillStyle = g;
		ctx.fillRect(0, 0, w, h);
	});

	// ---------- corridoio ----------
	const lunghezza = DAVANTI - FONDO;
	const centroZ = (DAVANTI + FONDO) / 2;

	const pavimento = new THREE.Mesh(
		new THREE.PlaneGeometry(LARGO, lunghezza),
		new THREE.MeshStandardMaterial({ map: texScacchi, roughness: 0.28, metalness: 0.0 })
	);
	pavimento.rotation.x = -Math.PI / 2;
	pavimento.position.set(0, 0, centroZ);
	scene.add(pavimento);

	const matParete = new THREE.MeshStandardMaterial({ map: texParete, roughness: 0.85 });
	const sinistra = new THREE.Mesh(new THREE.PlaneGeometry(lunghezza, ALTO), matParete);
	sinistra.rotation.y = Math.PI / 2;
	sinistra.position.set(-LARGO / 2, ALTO / 2, centroZ);
	scene.add(sinistra);
	const destra = sinistra.clone();
	destra.rotation.y = -Math.PI / 2;
	destra.position.x = LARGO / 2;
	scene.add(destra);

	const soffitto = new THREE.Mesh(
		new THREE.PlaneGeometry(LARGO, lunghezza),
		new THREE.MeshStandardMaterial({ color: C.soffitto, roughness: 1 })
	);
	soffitto.rotation.x = Math.PI / 2;
	soffitto.position.set(0, ALTO, centroZ);
	scene.add(soffitto);

	// porte: muretti con apertura e una cornice chiara in rilievo, tutto in due InstancedMesh di cubi
	const scatola = new THREE.BoxGeometry(1, 1, 1);
	const pezziMuro = [], pezziCornice = [];
	const LUCE_L = 2.7, LUCE_H = 2.75;   // apertura della porta
	const SP = 0.28;                     // spessore del muro
	for (let i = 0; i < N_PORTE; i++) {
		const z = -2.2 - i * PASSO;
		const fianco = (LARGO - LUCE_L) / 2;
		// muro attorno all'apertura
		pezziMuro.push([-(LUCE_L / 2 + fianco / 2), ALTO / 2, z, fianco, ALTO, SP]);
		pezziMuro.push([LUCE_L / 2 + fianco / 2, ALTO / 2, z, fianco, ALTO, SP]);
		pezziMuro.push([0, (LUCE_H + ALTO) / 2, z, LUCE_L, ALTO - LUCE_H, SP]);
		// cornice: stipiti e architrave, appena più profondi del muro
		const t = 0.16, sp2 = SP + 0.08;
		pezziCornice.push([-(LUCE_L / 2 + t / 2), LUCE_H / 2, z, t, LUCE_H, sp2]);
		pezziCornice.push([LUCE_L / 2 + t / 2, LUCE_H / 2, z, t, LUCE_H, sp2]);
		pezziCornice.push([0, LUCE_H + t / 2, z, LUCE_L + t * 2, t, sp2]);
		// cimasa sopra l'architrave
		pezziCornice.push([0, LUCE_H + t + 0.05, z, LUCE_L + t * 2 + 0.16, 0.1, sp2 + 0.06]);
	}
	function istanze(pezzi, materiale) {
		const mesh = new THREE.InstancedMesh(scatola, materiale, pezzi.length);
		const m = new THREE.Matrix4();
		pezzi.forEach(([x, y, z, sx, sy, sz], i) => {
			m.makeScale(sx, sy, sz);
			m.setPosition(x, y, z);
			mesh.setMatrixAt(i, m);
		});
		mesh.instanceMatrix.needsUpdate = true;
		scene.add(mesh);
		return mesh;
	}
	istanze(pezziMuro, new THREE.MeshStandardMaterial({ color: '#1f3b35', roughness: 0.8 }));
	istanze(pezziCornice, new THREE.MeshStandardMaterial({ color: C.cornice, roughness: 0.55 }));

	// lampade: una plafoniera calda a metà di ogni campata, con alone sul pavimento e sulle pareti
	const lampade = [], aloniPav = [], aloniParete = [];
	for (let i = -Math.floor(DAVANTI / PASSO); i < N_PORTE; i++) {
		const z = -2.2 - i * PASSO + PASSO / 2;
		if (z < FONDO + 1 || z > DAVANTI - 1) continue;
		lampade.push([0, ALTO - 0.03, z, 0.7, 0.05, 0.7]);
		aloniPav.push(z);
		aloniParete.push(z);
	}
	istanze(lampade, new THREE.MeshBasicMaterial({ color: C.luce, fog: true }));

	const matAlone = new THREE.MeshBasicMaterial({
		map: texAlone, color: C.luce, transparent: true, opacity: 0.32,
		blending: THREE.AdditiveBlending, depthWrite: false, fog: true,
	});
	const pianoAlone = new THREE.PlaneGeometry(1, 1);
	const aloni = new THREE.InstancedMesh(pianoAlone, matAlone, aloniPav.length + aloniParete.length * 2);
	{
		const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
		let k = 0;
		const eul = new THREE.Euler();
		aloniPav.forEach((z) => {
			q.setFromEuler(eul.set(-Math.PI / 2, 0, 0));
			m.compose(p.set(0, 0.01, z), q, s.set(3.4, 3.0, 1));
			aloni.setMatrixAt(k++, m);
		});
		aloniParete.forEach((z) => {
			q.setFromEuler(eul.set(0, Math.PI / 2, 0));
			m.compose(p.set(-LARGO / 2 + 0.01, ALTO - 0.6, z), q, s.set(2.6, 2.2, 1));
			aloni.setMatrixAt(k++, m);
			q.setFromEuler(eul.set(0, -Math.PI / 2, 0));
			m.compose(p.set(LARGO / 2 - 0.01, ALTO - 0.6, z), q, s.set(2.6, 2.2, 1));
			aloni.setMatrixAt(k++, m);
		});
		aloni.instanceMatrix.needsUpdate = true;
	}
	scene.add(aloni);

	// in fondo: una parete luminosa, il punto di fuga
	const fondo = new THREE.Mesh(
		new THREE.PlaneGeometry(LARGO, ALTO),
		new THREE.MeshBasicMaterial({ color: '#f3dcb0', fog: false })
	);
	fondo.position.set(0, ALTO / 2, FONDO);
	scene.add(fondo);

	// ---------- il soggetto: ritratto incorniciato su un piedistallo ----------
	const soggetto = new THREE.Group();
	scene.add(soggetto);
	const BASE_H = 0.86;
	const piedistallo = new THREE.Mesh(
		new THREE.BoxGeometry(0.66, BASE_H, 0.44),
		new THREE.MeshStandardMaterial({ color: '#d8cfbf', roughness: 0.6 })
	);
	piedistallo.position.y = BASE_H / 2;
	soggetto.add(piedistallo);
	const plinto = new THREE.Mesh(
		new THREE.BoxGeometry(0.74, 0.06, 0.52),
		new THREE.MeshStandardMaterial({ color: '#bfb4a2', roughness: 0.6 })
	);
	plinto.position.y = BASE_H + 0.03;
	soggetto.add(plinto);

	const FOTO_W = 0.84, FOTO_H = FOTO_W * 868 / 648;
	const PASSE = 0.08, BORDO = 0.075, PROF = 0.07;
	const telaioY = BASE_H + 0.06 + 0.02 + (FOTO_H + PASSE * 2 + BORDO * 2) / 2;
	const quadro = new THREE.Group();
	quadro.position.set(0, telaioY, 0);
	quadro.rotation.x = -0.035;   // appena inclinato all'indietro, come appoggiato
	soggetto.add(quadro);

	const matTelaio = new THREE.MeshStandardMaterial({ color: '#b48a4a', roughness: 0.32, metalness: 0.75 });
	const ow = FOTO_W + PASSE * 2 + BORDO * 2, oh = FOTO_H + PASSE * 2 + BORDO * 2;
	[
		[0, oh / 2 - BORDO / 2, ow, BORDO],
		[0, -oh / 2 + BORDO / 2, ow, BORDO],
		[-ow / 2 + BORDO / 2, 0, BORDO, oh - BORDO * 2],
		[ow / 2 - BORDO / 2, 0, BORDO, oh - BORDO * 2],
	].forEach(([x, y, w, h]) => {
		const lista = new THREE.Mesh(new THREE.BoxGeometry(w, h, PROF), matTelaio);
		lista.position.set(x, y, 0);
		quadro.add(lista);
	});
	const passe = new THREE.Mesh(
		new THREE.PlaneGeometry(FOTO_W + PASSE * 2, FOTO_H + PASSE * 2),
		new THREE.MeshStandardMaterial({ color: '#f1ebdf', roughness: 0.9 })
	);
	passe.position.z = -0.005;
	quadro.add(passe);
	const retro = new THREE.Mesh(new THREE.BoxGeometry(ow, oh, 0.02), new THREE.MeshStandardMaterial({ color: '#2a2018' }));
	retro.position.z = -PROF / 2;
	quadro.add(retro);

	// la stampa non passa dal tone mapping: i colori della foto restano fedeli
	const matFoto = new THREE.MeshBasicMaterial({ color: '#555', toneMapped: false });
	const foto = new THREE.Mesh(new THREE.PlaneGeometry(FOTO_W, FOTO_H), matFoto);
	foto.position.z = 0.002;
	quadro.add(foto);
	new THREE.TextureLoader().load('../_media/3.jpg', (t) => {
		t.colorSpace = THREE.SRGBColorSpace;
		t.anisotropy = maxAniso;
		matFoto.map = t;
		matFoto.color.set('#ece8e2');
		matFoto.needsUpdate = true;
		sporco = true;
	});

	// ombra di contatto sotto il piedistallo
	const ombra = new THREE.Mesh(
		new THREE.PlaneGeometry(1.5, 1.2),
		new THREE.MeshBasicMaterial({ map: texAlone, color: '#000000', transparent: true, opacity: 0.6, depthWrite: false })
	);
	ombra.rotation.x = -Math.PI / 2;
	ombra.position.set(0, 0.012, 0);
	scene.add(ombra);

	// ---------- luci ----------
	scene.add(new THREE.HemisphereLight('#f6e6cc', '#1b2a27', 0.75));
	const chiave = new THREE.SpotLight('#ffe2b8', 34, 14, 0.42, 0.6, 1.6);
	chiave.position.set(0.9, ALTO - 0.15, 2.6);
	chiave.target.position.set(0, 1.5, 0);
	scene.add(chiave, chiave.target);
	const riempimento = new THREE.DirectionalLight('#9fc2bb', 0.5);
	riempimento.position.set(-2, 2, 6);
	scene.add(riempimento);
	// lampade reali solo nelle prime campate dietro il soggetto: danno i riflessi sul marmo
	for (let i = 0; i < 4; i++) {
		const l = new THREE.PointLight(C.luce, 9, 9, 1.8);
		l.position.set(0, ALTO - 0.3, -0.7 - i * PASSO);
		scene.add(l);
	}

	// ---------- camera: il cuore dell'effetto ----------
	let W = 1, H = 1, h = 3;
	function dimensiona() {
		W = pin.clientWidth;
		H = pin.clientHeight;
		renderer.setSize(W, H, false);
		camera.aspect = W / H;
		// altezza inquadrata sul piano del ritratto: in verticale serve più margine ai lati
		h = Math.max(3.8, 2.5 / camera.aspect);
		aggiornaCamera();
	}

	const stato = { p: 0 };
	const easeCarrello = gsap.parseEase('power1.inOut');
	const fmt = new Intl.NumberFormat('it-IT', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

	function aggiornaCamera() {
		const p = stato.p;
		const k = easeCarrello(Math.min(1, Math.max(0, (p - 0.06) / 0.76)));
		// interpolazione geometrica: lo zoom percepito procede regolare
		const d = D0 * Math.pow(D1 / D0, k);
		camera.position.set(0, OCCHI, d);
		camera.lookAt(0, OCCHI, -1);
		camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(h / 2 / d));
		camera.updateProjectionMatrix();
		// la nebbia si misura dal soggetto, non dalla camera: il corridoio resta identico, cambia solo la prospettiva
		scene.fog.near = d + 3;
		scene.fog.far = d + 78;

		// HUD: distanza e focale equivalente su pieno formato (24 mm di altezza)
		const focale = 12 / Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
		hudDist.textContent = fmt.format(d) + ' m';
		hudFoc.textContent = Math.round(focale) + ' mm';
		hudBarra.style.transform = `scaleX(${k})`;

		const m = Math.min(1, Math.max(0, (p - 0.84) / 0.11));
		fine.style.opacity = m;
		velo.style.opacity = m;
		fine.style.transform = `translate3d(0, ${(1 - m) * 30}px, 0)`;
		sporco = true;
	}

	gsap.to(stato, {
		p: 1,
		ease: 'none',
		onUpdate: aggiornaCamera,
		scrollTrigger: {
			trigger: '.vertigo',
			pin: pin,
			start: 'top top',
			end: () => '+=' + Math.round(window.innerHeight * 3.4),
			scrub: 0.8,
			invalidateOnRefresh: true,
		},
	});

	window.addEventListener('resize', dimensiona);
	dimensiona();

	gsap.ticker.add(() => {
		if (!sporco) return;
		sporco = false;
		renderer.render(scene, camera);
	});
}
