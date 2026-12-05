// 091 · Hover Ripple Morph
// Ogni foto della galleria è un piano WebGL agganciato al suo riquadro nel DOM (camera ortografica in pixel).
// Lo shader ha due onde circolari: dentro il cerchio si vede la foto gemella (B), fuori quella di partenza (A).
// Sul bordo dell'onda c'è un anello che rifrange l'immagine (spostamento UV), con aberrazione cromatica e un filo di luce.
//   onda 2 = interazione: si apre dal punto in cui il cursore entra, si richiude verso il punto in cui esce
//            (su touch: un tap la apre o la richiude dal punto toccato);
//   onda 1 = solo su touch: sale dal basso mentre la foto attraversa il centro dello schermo (legata allo scroll).
// Dove le onde si sovrappongono lo stato si inverte, così il tap su mobile funziona anche a morphing avvenuto.
import * as THREE from 'three';

gsap.registerPlugin(ScrollTrigger);

const riduci = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mouseFine = matchMedia('(hover: hover) and (pointer: fine)').matches;

// smooth scroll: una sola istanza di Lenis sincronizzata col ticker di GSAP
const lenis = new Lenis({ lerp: 0.09 });
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add((t) => lenis.raf(t * 1000));
gsap.ticker.lagSmoothing(0);

const canvas = document.querySelector('.rm-canvas');
let renderer = null;
try {
	renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
} catch (err) {
	// senza WebGL restano le <img> del DOM: la galleria è comunque completa
	console.info('WebGL non disponibile: restano le immagini HTML');
}
if (renderer) avvia();

function avvia() {
	renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
	renderer.outputColorSpace = THREE.SRGBColorSpace;
	const scene = new THREE.Scene();
	const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -10, 10);
	const geometry = new THREE.PlaneGeometry(1, 1);
	const loader = new THREE.TextureLoader();

	// larghezza dell'anello in "unità altezza" del piano (lo spazio dello shader ha y in 0..1 e x in 0..aspect)
	const W = 0.13;

	const vertexShader = /* glsl */ `
		varying vec2 vUv;
		void main() {
			vUv = uv;
			gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
		}
	`;

	const fragmentShader = /* glsl */ `
		precision highp float;
		uniform sampler2D uA;
		uniform sampler2D uB;
		uniform vec2 uCoverA;   // scala per l'object-fit: cover di ciascuna foto
		uniform vec2 uCoverB;
		uniform float uAspect;  // larghezza / altezza del piano
		uniform vec2 uC1;       // centro onda 1 (spazio aspetto)
		uniform float uR1;      // raggio onda 1
		uniform vec2 uC2;       // centro onda 2
		uniform float uR2;      // raggio onda 2
		uniform float uW;       // larghezza dell'anello
		uniform vec2 uMouse;    // cursore, per le increspature secondarie
		uniform float uRip;     // intensità delle increspature 0..1
		uniform float uTime;
		uniform float uAlpha;
		varying vec2 vUv;

		vec2 cover(vec2 uv, vec2 s) { return clamp((uv - 0.5) * s + 0.5, 0.0, 1.0); }

		// un'onda: maschera "dentro", spostamento radiale dell'anello, intensità della cresta e filo di luce
		void onda(vec2 p, vec2 c, float r, inout float m, inout vec2 off, inout float cresta, inout float filo) {
			vec2 d = p - c;
			float dist = length(d);
			vec2 dir = dist > 1e-4 ? d / dist : vec2(0.0);
			float x = (dist - r) / uW;                // 0 sulla cresta, <0 dentro, >0 fuori
			float attiva = smoothstep(-uW, 0.0, r);   // a onda chiusa non resta nessun segno al centro
			float anello = exp(-x * x * 2.2) * attiva;
			m = smoothstep(0.3, -0.3, x) * attiva;
			// derivata della gaussiana: davanti alla cresta spinge fuori, dietro tira dentro (effetto lente)
			// appena nata l'onda è tutta anello: la lente parte morbida e cresce col raggio
			float nascita = mix(0.3, 1.0, smoothstep(0.0, 2.5 * uW, r));
			off += dir * (-x * anello) * uW * 0.38 * nascita;
			cresta += anello;
			filo += exp(-pow((x - 0.18) * 7.0, 2.0)) * attiva;
		}

		void main() {
			vec2 p = vec2(vUv.x * uAspect, vUv.y);
			float m1 = 0.0, m2 = 0.0, cresta = 0.0, filo = 0.0;
			vec2 off = vec2(0.0);
			onda(p, uC1, uR1, m1, off, cresta, filo);
			onda(p, uC2, uR2, m2, off, cresta, filo);
			// dove le due onde si sovrappongono lo stato si inverte
			float m = mix(m1, 1.0 - m1, m2);

			// increspature secondarie attorno al cursore, solo sulla foto gemella
			vec2 dm = p - uMouse;
			float dd = length(dm);
			float rip = sin(dd * 95.0 - uTime * 6.5) * exp(-dd * 8.0) * uRip;
			off += (dd > 1e-4 ? dm / dd : vec2(0.0)) * rip * 0.0055 * m;

			vec2 o = vec2(off.x / uAspect, off.y);
			vec2 uv = vUv + o;
			// aberrazione cromatica lungo lo spostamento, più forte sulla cresta
			vec2 ca = o * (0.45 + 1.1 * cresta) + vec2(0.0008) * cresta;

			vec3 a = vec3(
				texture2D(uA, cover(uv + ca, uCoverA)).r,
				texture2D(uA, cover(uv, uCoverA)).g,
				texture2D(uA, cover(uv - ca, uCoverA)).b);
			vec3 b = vec3(
				texture2D(uB, cover(uv + ca, uCoverB)).r,
				texture2D(uB, cover(uv, uCoverB)).g,
				texture2D(uB, cover(uv - ca, uCoverB)).b);
			vec3 col = mix(a, b, m);

			// la cresta schiarisce appena e il filo di luce corre sul bordo esterno
			col += vec3(1.0, 0.97, 0.92) * (0.06 * cresta + 0.32 * filo * cresta);
			// un velo d'ombra subito dietro la cresta dà spessore all'onda
			col *= 1.0 - 0.1 * cresta * smoothstep(0.0, 0.6, m);
			gl_FragColor = vec4(col, uAlpha);
		}
	`;

	const vista = { w: innerWidth, h: innerHeight };
	function dimensiona() {
		vista.w = innerWidth;
		vista.h = innerHeight;
		renderer.setSize(vista.w, vista.h, false);
		camera.left = -vista.w / 2;
		camera.right = vista.w / 2;
		camera.top = vista.h / 2;
		camera.bottom = -vista.h / 2;
		camera.updateProjectionMatrix();
	}
	dimensiona();
	addEventListener('resize', dimensiona);

	const carica = (url) => new Promise((ok, ko) => loader.load(url, (t) => {
		t.colorSpace = THREE.SRGBColorSpace;
		t.minFilter = THREE.LinearFilter;
		t.generateMipmaps = false;
		ok(t);
	}, undefined, ko));

	const figure = [...document.querySelectorAll('.rm-item')];
	const voci = figure.map((fig) => {
		const media = fig.querySelector('.rm-media');
		const uniforms = {
			uA: { value: null }, uB: { value: null },
			uCoverA: { value: new THREE.Vector2(1, 1) }, uCoverB: { value: new THREE.Vector2(1, 1) },
			uAspect: { value: 1 },
			uC1: { value: new THREE.Vector2(0.5, 0) }, uR1: { value: -W },
			uC2: { value: new THREE.Vector2(0.5, 0.5) }, uR2: { value: -W },
			uW: { value: W },
			uMouse: { value: new THREE.Vector2(-9, -9) }, uRip: { value: 0 },
			uTime: { value: 0 }, uAlpha: { value: 0 },
		};
		const mat = new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader, transparent: true });
		const mesh = new THREE.Mesh(geometry, mat);
		mesh.visible = false;
		scene.add(mesh);
		return {
			fig, media, uniforms, mesh,
			rect: null, aspetto: 1,
			dentro: false, ultimoMoto: 0,
			mouseTarget: new THREE.Vector2(-9, -9),
			scroll1: 0, // progresso dello scroll (solo touch)
			statoB: false,
		};
	});

	// ---------- geometria: spazio "aspetto" del piano ----------
	const inAspetto = (v, e) => {
		const r = v.media.getBoundingClientRect();
		return new THREE.Vector2(((e.clientX - r.left) / r.width) * v.aspetto, 1 - (e.clientY - r.top) / r.height);
	};
	// raggio che serve per coprire tutto il piano partendo da c (più l'anello, così la cresta esce del tutto)
	const raggioPieno = (v, c) => {
		const a = v.aspetto;
		return Math.max(c.distanceTo(new THREE.Vector2(0, 0)), c.distanceTo(new THREE.Vector2(a, 0)),
			c.distanceTo(new THREE.Vector2(0, 1)), c.distanceTo(new THREE.Vector2(a, 1))) + W * 1.6;
	};
	const durata = (dist) => (riduci ? 0.35 : 0.7 + dist * 0.75);

	// apre l'onda 2 da p, oppure (se è già aperta) sposta il centro verso p e la allarga
	function apri(v, p) {
		const u = v.uniforms;
		const chiusa = u.uR2.value <= -W * 0.9;
		if (chiusa) u.uC2.value.copy(p);
		else gsap.to(u.uC2.value, { x: p.x, y: p.y, duration: 0.45, ease: 'power2.out', overwrite: true });
		const R = raggioPieno(v, p);
		gsap.to(u.uR2, { value: R, duration: durata(R), ease: 'sine.inOut', overwrite: true });
	}
	// richiude l'onda 2 verso p: centro e raggio si muovono insieme, quindi nessun salto del bordo
	function chiudi(v, p) {
		const u = v.uniforms;
		const d = Math.max(0.2, u.uR2.value);
		gsap.to(u.uC2.value, { x: p.x, y: p.y, duration: durata(d) * 0.8, ease: 'power2.out', overwrite: true });
		gsap.to(u.uR2, { value: -W, duration: durata(d), ease: 'power2.inOut', overwrite: true });
	}

	for (const v of voci) {
		const { media } = v;
		if (mouseFine) {
			// ---------- desktop: hover ----------
			media.addEventListener('pointerenter', (e) => {
				if (e.pointerType !== 'mouse') return;
				v.dentro = true;
				const p = inAspetto(v, e);
				v.mouseTarget.copy(p);
				v.uniforms.uMouse.value.copy(p);
				apri(v, p);
			});
			media.addEventListener('pointermove', (e) => {
				if (e.pointerType !== 'mouse') return;
				v.mouseTarget.copy(inAspetto(v, e));
				v.ultimoMoto = performance.now();
			});
			media.addEventListener('pointerleave', (e) => {
				if (e.pointerType !== 'mouse') return;
				v.dentro = false;
				chiudi(v, inAspetto(v, e));
			});
		} else {
			// ---------- touch: l'onda 1 segue lo scroll, il tap apre o richiude l'onda 2 ----------
			ScrollTrigger.create({
				trigger: media,
				start: 'center 62%',
				end: 'center 26%',
				onUpdate: (st) => { v.scroll1 = st.progress; },
			});
			let giu = null;
			media.addEventListener('pointerdown', (e) => { giu = { x: e.clientX, y: e.clientY, t: performance.now() }; });
			media.addEventListener('pointerup', (e) => {
				if (!giu) return;
				const breve = performance.now() - giu.t < 450 && Math.hypot(e.clientX - giu.x, e.clientY - giu.y) < 12;
				giu = null;
				if (!breve) return;
				const p = inAspetto(v, e);
				v.mouseTarget.copy(p);
				v.uniforms.uMouse.value.copy(p);
				v.ultimoMoto = performance.now();
				if (v.uniforms.uR2.value > raggioPieno(v, p) * 0.5) chiudi(v, p);
				else apri(v, p);
			});
		}
	}

	// ---------- caricamento ----------
	Promise.all(voci.map(async (v) => {
		const [a, b] = await Promise.all([carica(v.fig.dataset.a), carica(v.fig.dataset.b)]);
		v.uniforms.uA.value = a;
		v.uniforms.uB.value = b;
		v.imgA = a.image.width / a.image.height;
		v.imgB = b.image.width / b.image.height;
	})).then(() => {
		document.documentElement.classList.add('has-webgl');
		for (const v of voci) gsap.to(v.uniforms.uAlpha, { value: 1, duration: 0.6, ease: 'power1.out' });
	}).catch(() => {
		// se una foto non arriva si resta sulle <img>
		for (const v of voci) v.mesh.visible = false;
		renderer = null;
	});

	const coverDi = (pa, ia, out) => (pa > ia ? out.set(1, ia / pa) : out.set(pa / ia, 1));

	// ---------- ciclo unico ----------
	const t0 = performance.now();
	gsap.ticker.add(() => {
		if (!renderer) return;
		const ora = performance.now();
		let visibili = 0;
		for (const v of voci) {
			const u = v.uniforms;
			if (!u.uA.value) continue;
			const r = v.media.getBoundingClientRect();
			const fuori = r.bottom < -40 || r.top > vista.h + 40 || r.width === 0;
			v.mesh.visible = !fuori;
			if (fuori) continue;
			visibili++;

			// il piano copre esattamente il riquadro del DOM
			v.mesh.scale.set(r.width, r.height, 1);
			v.mesh.position.set(r.left + r.width / 2 - vista.w / 2, vista.h / 2 - r.top - r.height / 2, 0);
			v.aspetto = r.width / r.height;
			u.uAspect.value = v.aspetto;
			coverDi(v.aspetto, v.imgA, u.uCoverA.value);
			coverDi(v.aspetto, v.imgB, u.uCoverB.value);
			u.uTime.value = (ora - t0) / 1000;

			// onda 1 (touch): sale dal centro del bordo basso in base allo scroll
			if (!mouseFine) {
				u.uC1.value.set(v.aspetto / 2, -0.04);
				const R1 = raggioPieno(v, u.uC1.value);
				const k = gsap.parseEase('sine.inOut')(v.scroll1);
				const target = -W + (R1 + W) * k;
				u.uR1.value += (target - u.uR1.value) * 0.18;
			}

			// increspature: seguono il cursore con un po' di ritardo e si spengono quando resta fermo
			u.uMouse.value.lerp(v.mouseTarget, 0.14);
			const vivo = !riduci && (v.dentro || !mouseFine) && ora - v.ultimoMoto < 900;
			const ripTarget = vivo ? 1 : v.dentro ? 0.22 : 0;
			u.uRip.value += (ripTarget - u.uRip.value) * 0.06;

			// didascalia: quale foto si vede al centro del riquadro
			const centro = new THREE.Vector2(v.aspetto / 2, 0.5);
			const b1 = u.uR1.value > u.uC1.value.distanceTo(centro);
			const b2 = u.uR2.value > u.uC2.value.distanceTo(centro);
			const statoB = b1 !== b2;
			if (statoB !== v.statoB) {
				v.statoB = statoB;
				v.fig.classList.toggle('is-b', statoB);
			}
		}
		if (visibili) renderer.render(scene, camera);
		else renderer.clear();
	});

	// i riquadri cambiano misura quando cambia il layout: ScrollTrigger ricalcola start/end
	addEventListener('load', () => ScrollTrigger.refresh());
}
