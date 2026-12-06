// 143 · Thermal Vision Slider
// Una scena 3D (tazza di caffè su piattino, lattiera fredda, tavolo di legno) viene disegnata due volte:
// 1) con la luce, in un render target HDR;
// 2) con una "mappa di calore" per oggetto (ogni materiale calcola la propria temperatura dalla posizione),
//    in un secondo render target a metà risoluzione.
// Un passaggio finale a tutto schermo mostra a sinistra la luce (ACES + sRGB) e a destra il calore rimappato su
// una rampa nero-blu-viola-magenta-arancio-giallo-bianco, con grana e righe da sensore. Il cursore si trascina
// (pointer events, anche touch); lo scroll fa passare il tempo: il caffè si raffredda e il calore si ritira.
import * as THREE from 'three';

gsap.registerPlugin(ScrollTrigger);

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const pin = document.querySelector('.tv-pin');
const canvas = document.querySelector('.tv-canvas');
const split = document.querySelector('.tv-split');
const spotCup = document.querySelector('.tv-spot--cup');
const spotJug = document.querySelector('.tv-spot--jug');
const minEl = document.querySelector('.tv-min');
const tCupEl = document.querySelector('.tv-t-cup');
const tJugEl = document.querySelector('.tv-t-jug');

// ---------- Lenis (una sola istanza, sincronizzata col ticker GSAP) ----------
const lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add((t) => lenis.raf(t * 1000));
gsap.ticker.lagSmoothing(0);

// ---------- modello termico (simulazione) ----------
const T_MIN = 10; // la rampa va da 10 a 90 °C
const T_MAX = 90;
const toH = (t) => (t - T_MIN) / (T_MAX - T_MIN);
const ROOM = 21;
const coffeeAt = (min) => ROOM + (84 - ROOM) * Math.exp(-0.045 * min); // raffreddamento esponenziale
const milkAt = (min) => 7 + (ROOM - 7) * (1 - Math.exp(-0.02 * min));
const MINUTES = 30;
const fmtT = (t) => t.toFixed(1).replace('.', ',') + ' °C';

// ---------- WebGL ----------
let renderer = null;
try {
	renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
} catch (e) {
	renderer = null;
}

if (renderer) {
	document.documentElement.classList.add('has-webgl');
	const DPR = Math.min(window.devicePixelRatio || 1, 2);
	renderer.setPixelRatio(DPR);
	renderer.shadowMap.enabled = true;
	renderer.shadowMap.type = THREE.PCFSoftShadowMap;
	renderer.shadowMap.autoUpdate = false; // scena statica: l'ombra si calcola una volta

	const scene = new THREE.Scene();
	const BG = new THREE.Color(0x15100c);
	scene.background = BG;
	scene.fog = new THREE.Fog(0x15100c, 7, 16);
	const fogRef = scene.fog;

	const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 50);
	const lookAt = new THREE.Vector3(-0.15, 0.42, 0);

	// ----- ambiente per i riflessi: una stanza scura con una finestra luminosa -----
	const pmrem = new THREE.PMREMGenerator(renderer);
	const envScene = new THREE.Scene();
	envScene.add(new THREE.Mesh(new THREE.BoxGeometry(12, 12, 12), new THREE.MeshBasicMaterial({ color: 0x241a12, side: THREE.BackSide })));
	const win = new THREE.Mesh(new THREE.PlaneGeometry(5, 3.2), new THREE.MeshBasicMaterial({ color: new THREE.Color(5.0, 4.4, 3.6) }));
	win.position.set(-5.9, 2.2, 1.0);
	win.rotation.y = Math.PI / 2;
	envScene.add(win);
	const fill = new THREE.Mesh(new THREE.PlaneGeometry(6, 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.9, 0.7, 0.5) }));
	fill.position.set(3, 5.9, 0);
	fill.rotation.x = Math.PI / 2;
	envScene.add(fill);
	scene.environment = pmrem.fromScene(envScene, 0.04).texture;
	scene.environmentIntensity = 0.55;

	// ----- luci -----
	scene.add(new THREE.HemisphereLight(0xffe7cc, 0x2a1a10, 0.35));
	const key = new THREE.DirectionalLight(0xffe2bf, 2.6);
	key.position.set(-3.2, 4.2, 2.2);
	key.castShadow = true;
	key.shadow.mapSize.set(1024, 1024);
	key.shadow.camera.left = -2.5;
	key.shadow.camera.right = 2.5;
	key.shadow.camera.top = 2.5;
	key.shadow.camera.bottom = -2.5;
	key.shadow.camera.near = 1;
	key.shadow.camera.far = 12;
	key.shadow.radius = 6;
	key.shadow.bias = -0.0008;
	key.shadow.normalBias = 0.02;
	scene.add(key);
	const rim = new THREE.DirectionalLight(0xbcd4ff, 0.6);
	rim.position.set(3, 2.5, -3);
	scene.add(rim);

	// ----- texture procedurali in canvas -----
	function woodTexture() {
		const c = document.createElement('canvas');
		c.width = 1024;
		c.height = 1024;
		const g = c.getContext('2d');
		g.fillStyle = '#4e3726';
		g.fillRect(0, 0, 1024, 1024);
		// venature: linee ondulate a bassa opacità
		for (let i = 0; i < 260; i++) {
			const y0 = Math.random() * 1024;
			const amp = 4 + Math.random() * 14;
			const fr = 0.002 + Math.random() * 0.006;
			const ph = Math.random() * 6.28;
			g.strokeStyle = Math.random() < 0.5 ? `rgba(40,24,12,${0.05 + Math.random() * 0.14})` : `rgba(160,118,80,${0.04 + Math.random() * 0.1})`;
			g.lineWidth = 0.6 + Math.random() * 2.6;
			g.beginPath();
			for (let x = 0; x <= 1024; x += 16) {
				const y = y0 + Math.sin(x * fr + ph) * amp + Math.sin(x * fr * 3.1 + ph * 2) * amp * 0.25;
				x ? g.lineTo(x, y) : g.moveTo(x, y);
			}
			g.stroke();
		}
		// giunti tra le doghe
		g.fillStyle = 'rgba(20,12,6,0.55)';
		for (let y = 0; y < 1024; y += 256) g.fillRect(0, y, 1024, 2);
		const t = new THREE.CanvasTexture(c);
		t.colorSpace = THREE.SRGBColorSpace;
		t.wrapS = t.wrapT = THREE.RepeatWrapping;
		t.repeat.set(2, 2);
		t.anisotropy = 4;
		return t;
	}
	function coffeeTexture() {
		const c = document.createElement('canvas');
		c.width = c.height = 512;
		const g = c.getContext('2d');
		const r = g.createRadialGradient(256, 256, 0, 256, 256, 256);
		r.addColorStop(0, '#2a150b');
		r.addColorStop(0.55, '#3b2012');
		r.addColorStop(0.82, '#7a4a28');
		r.addColorStop(0.93, '#9b6a40');
		r.addColorStop(1, '#4a2a16');
		g.fillStyle = r;
		g.fillRect(0, 0, 512, 512);
		// bollicine di crema
		for (let i = 0; i < 380; i++) {
			const a = Math.random() * Math.PI * 2;
			const d = 150 + Math.pow(Math.random(), 0.5) * 100;
			g.fillStyle = `rgba(190,140,90,${0.08 + Math.random() * 0.2})`;
			g.beginPath();
			g.arc(256 + Math.cos(a) * d, 256 + Math.sin(a) * d, 0.8 + Math.random() * 2.4, 0, 7);
			g.fill();
		}
		const t = new THREE.CanvasTexture(c);
		t.colorSpace = THREE.SRGBColorSpace;
		return t;
	}

	// ----- oggetti -----
	const objects = []; // { mesh, kind }
	const add = (mesh, kind, cast = true, receive = true) => {
		mesh.castShadow = cast;
		mesh.receiveShadow = receive;
		scene.add(mesh);
		objects.push({ mesh, kind });
		return mesh;
	};
	const V = (x, y) => new THREE.Vector2(x, y);

	// tavolo
	const table = add(new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.MeshStandardMaterial({ map: woodTexture(), roughness: 0.62, metalness: 0 })), 4, false, true);
	table.rotation.x = -Math.PI / 2;

	// piattino
	const ceramic = new THREE.MeshPhysicalMaterial({ color: 0xefe8dc, roughness: 0.32, clearcoat: 0.7, clearcoatRoughness: 0.18 });
	const saucerProfile = [V(0, 0.012), V(0.46, 0.012), V(0.5, 0.0), V(0.56, 0.006), V(0.74, 0.07), V(0.78, 0.088), V(0.765, 0.098), V(0.72, 0.084), V(0.5, 0.042), V(0.3, 0.036), V(0, 0.036)];
	add(new THREE.Mesh(new THREE.LatheGeometry(saucerProfile, 96), ceramic), 3);

	// tazza (parete esterna, bordo, parete interna)
	const mugProfile = [
		V(0, 0.036), V(0.3, 0.036), V(0.34, 0.04), V(0.37, 0.07), V(0.385, 0.14), V(0.405, 0.6), V(0.42, 0.9), V(0.428, 0.97),
		V(0.424, 0.985), V(0.414, 0.99), V(0.404, 0.975), V(0.396, 0.9), V(0.38, 0.6), V(0.36, 0.2), V(0.33, 0.13), V(0, 0.12),
	];
	const mug = add(new THREE.Mesh(new THREE.LatheGeometry(mugProfile, 128), ceramic), 1);
	// manico: arco di toro schiacciato
	const arc = Math.PI * 1.18;
	const handleGeo = new THREE.TorusGeometry(0.2, 0.042, 20, 64, arc);
	handleGeo.rotateZ(-arc / 2);
	const handle = add(new THREE.Mesh(handleGeo, ceramic), 2);
	handle.position.set(0.41, 0.56, 0);
	handle.scale.set(1.0, 1.18, 1.0);
	// caffè
	const coffeeGeo = new THREE.CircleGeometry(0.395, 96);
	coffeeGeo.rotateX(-Math.PI / 2);
	const coffee = add(new THREE.Mesh(coffeeGeo, new THREE.MeshPhysicalMaterial({ map: coffeeTexture(), roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05 })), 0, false, false);
	coffee.position.y = 0.84;

	// lattiera (fredda)
	const jugMat = new THREE.MeshPhysicalMaterial({ color: 0x9aa7a3, roughness: 0.45, clearcoat: 0.4 });
	const jugProfile = [V(0, 0), V(0.2, 0), V(0.23, 0.03), V(0.25, 0.2), V(0.22, 0.42), V(0.2, 0.5), V(0.215, 0.56), V(0.2, 0.57), V(0.18, 0.52), V(0.19, 0.42), V(0.215, 0.2), V(0.19, 0.06), V(0, 0.05)];
	const jug = add(new THREE.Mesh(new THREE.LatheGeometry(jugProfile, 96), jugMat), 5);
	jug.position.set(-1.25, 0, -0.75);
	const jugHandleGeo = new THREE.TorusGeometry(0.11, 0.025, 14, 40, Math.PI * 1.1);
	jugHandleGeo.rotateZ(-Math.PI * 0.55);
	const jugHandle = add(new THREE.Mesh(jugHandleGeo, jugMat), 5);
	jugHandle.position.set(-1.25 - 0.22, 0.3, -0.75);
	jugHandle.rotation.y = Math.PI;
	const milkGeo = new THREE.CircleGeometry(0.19, 64);
	milkGeo.rotateX(-Math.PI / 2);
	const milk = add(new THREE.Mesh(milkGeo, new THREE.MeshPhysicalMaterial({ color: 0xf4efe6, roughness: 0.25 })), 5, false, false);
	milk.position.set(-1.25, 0.44, -0.75);

	// ombra di contatto finta sotto il piattino (piano con gradiente radiale)
	{
		const c = document.createElement('canvas');
		c.width = c.height = 256;
		const g = c.getContext('2d');
		const r = g.createRadialGradient(128, 128, 0, 128, 128, 128);
		r.addColorStop(0, 'rgba(0,0,0,0.6)');
		r.addColorStop(0.55, 'rgba(0,0,0,0.25)');
		r.addColorStop(1, 'rgba(0,0,0,0)');
		g.fillStyle = r;
		g.fillRect(0, 0, 256, 256);
		const tex = new THREE.CanvasTexture(c);
		const sh = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 2.1), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
		sh.rotation.x = -Math.PI / 2;
		sh.position.y = 0.002;
		scene.add(sh);
		const sh2 = sh.clone();
		sh2.scale.setScalar(0.42);
		sh2.position.set(-1.25, 0.002, -0.75);
		scene.add(sh2);
		objects.push({ mesh: sh, kind: -1 }, { mesh: sh2, kind: -1 });
	}

	// ----- vapore: piani con rumore, additivi -----
	const steamUniforms = { uTime: { value: 0 }, uHeat: { value: 1 }, uMode: { value: 0 }, uCoffeeH: { value: 0.9 }, uAmbH: { value: 0.23 } };
	const steamMat = new THREE.ShaderMaterial({
		uniforms: steamUniforms,
		transparent: true,
		depthWrite: false,
		blending: THREE.AdditiveBlending,
		side: THREE.DoubleSide,
		vertexShader: /* glsl */ `
			varying vec2 vUv;
			void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
		`,
		fragmentShader: /* glsl */ `
			precision highp float;
			varying vec2 vUv;
			uniform float uTime, uHeat, uMode, uCoffeeH, uAmbH;
			float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
			float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
				return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
			float fbm(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { s += a * n(p); p *= 2.03; a *= 0.5; } return s; }
			void main() {
				vec2 uv = vUv;
				float t = uTime * 0.35;
				// filo che ondeggia salendo
				float x = uv.x - 0.5 + 0.16 * sin(uv.y * 5.0 - t * 2.2) * uv.y + (fbm(vec2(uv.y * 2.0 - t, 1.7)) - 0.5) * 0.3 * uv.y;
				float wisp = exp(-x * x / (0.0025 + 0.012 * uv.y));
				float tex = fbm(vec2(uv.x * 3.0, uv.y * 4.0 - t * 1.6));
				float a = wisp * smoothstep(0.0, 0.12, uv.y) * (1.0 - smoothstep(0.45, 1.0, uv.y)) * smoothstep(0.35, 0.75, tex);
				a *= uHeat;
				if (uMode < 0.5) {
					gl_FragColor = vec4(vec3(0.9, 0.86, 0.8) * a * 0.22, 1.0);
				} else {
					gl_FragColor = vec4((uCoffeeH - uAmbH) * a * 0.28, 0.0, 0.0, 1.0);
				}
			}
		`,
	});
	const steam = [];
	for (let i = 0; i < 3; i++) {
		const m = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 1.6), steamMat);
		m.position.set((i - 1) * 0.1, 0.86 + 0.8, (i - 1) * 0.05);
		m.userData.phase = i * 2.1;
		scene.add(m);
		steam.push(m);
	}

	// ----- materiali "di calore" (uno per tipo di oggetto) -----
	const heatShared = {
		uCoffeeH: { value: 0.93 },
		uMilkH: { value: 0.08 },
		uAmbH: { value: toH(ROOM) },
		uCam: { value: new THREE.Vector3() },
		uJug: { value: new THREE.Vector3(-1.25, 0, -0.75) },
	};
	const heatVS = /* glsl */ `
		varying vec3 vW; varying vec3 vN; varying vec3 vL;
		void main() {
			vec4 w = modelMatrix * vec4(position, 1.0);
			vW = w.xyz; vL = position;
			vN = normalize(mat3(modelMatrix) * normal);
			gl_Position = projectionMatrix * viewMatrix * w;
		}
	`;
	const heatFS = /* glsl */ `
		precision highp float;
		varying vec3 vW; varying vec3 vN; varying vec3 vL;
		uniform float uCoffeeH, uMilkH, uAmbH;
		uniform vec3 uCam, uJug;
		float hh(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
		void main() {
			float heat = uAmbH;
			float r = length(vW.xz);
			#if KIND == 0
				// caffè: il centro è il punto più caldo, il bordo cede calore alla tazza
				heat = mix(uCoffeeH, mix(uAmbH, uCoffeeH, 0.9), smoothstep(0.1, 0.4, r));
			#elif KIND == 1
				// tazza: più calda dove tocca il caffè, il piede resta più fresco
				float fill = smoothstep(0.12, 0.8, vW.y) * (1.0 - smoothstep(0.86, 0.99, vW.y) * 0.35);
				heat = mix(uAmbH, uCoffeeH, 0.35 + 0.45 * fill);
			#elif KIND == 2
				// manico: si scalda poco, più vicino alla parete
				heat = mix(uAmbH, uCoffeeH, 0.12 + 0.28 * smoothstep(0.62, 0.44, vW.x));
			#elif KIND == 3
				// piattino: alone sotto la tazza
				heat = mix(uAmbH, uCoffeeH, 0.42 * exp(-r * r / 0.1));
			#elif KIND == 4
				// tavolo: alone caldo sotto il piattino, alone freddo sotto la lattiera, grana del legno
				heat = uAmbH + (uCoffeeH - uAmbH) * 0.2 * exp(-r * r / 0.45);
				vec2 dj = vW.xz - uJug.xz;
				heat -= (uAmbH - uMilkH) * 0.35 * exp(-dot(dj, dj) / 0.12);
				heat += (hh(floor(vW.xz * 40.0)) - 0.5) * 0.008;
			#elif KIND == 5
				// lattiera: fredda, il bordo alto si scalda appena
				heat = mix(uMilkH, uAmbH, 0.15 + 0.25 * smoothstep(0.3, 0.57, vW.y));
			#endif
			// emissività: ai bordi visti di taglio gli oggetti "riflettono" la stanza
			float ndv = clamp(dot(normalize(vN), normalize(uCam - vW)), 0.0, 1.0);
			#if KIND != 4 && KIND != 0
				heat = mix(uAmbH, heat, 0.72 + 0.28 * ndv);
			#endif
			gl_FragColor = vec4(heat, 0.0, 0.0, 1.0);
		}
	`;
	const heatMats = {};
	for (const k of [0, 1, 2, 3, 4, 5]) {
		heatMats[k] = new THREE.ShaderMaterial({ uniforms: heatShared, defines: { KIND: k }, vertexShader: heatVS, fragmentShader: heatFS });
	}
	for (const o of objects) {
		o.mesh.userData.colorMat = o.mesh.material;
		o.mesh.userData.heatMat = o.kind >= 0 ? heatMats[o.kind] : null;
	}

	// ----- render target -----
	const rtColor = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
	const rtHeat = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: true });
	rtHeat.texture.minFilter = rtHeat.texture.magFilter = THREE.LinearFilter;

	// ----- passaggio finale -----
	const post = new THREE.Scene();
	const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
	const postU = {
		tColor: { value: rtColor.texture },
		tHeat: { value: rtHeat.texture },
		uSplit: { value: 0.56 },
		uTime: { value: 0 },
		uRes: { value: new THREE.Vector2(1, 1) },
		uDpr: { value: DPR },
	};
	post.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
		uniforms: postU,
		depthTest: false,
		depthWrite: false,
		toneMapped: false,
		vertexShader: /* glsl */ `
			varying vec2 vUv;
			void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
		`,
		fragmentShader: /* glsl */ `
			precision highp float;
			varying vec2 vUv;
			uniform sampler2D tColor, tHeat;
			uniform float uSplit, uTime, uDpr;
			uniform vec2 uRes;

			vec3 aces(vec3 x) {
				return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
			}
			vec3 toSRGB(vec3 c) {
				return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
			}
			// rampa termica (stessi stop della legenda in CSS, già in sRGB)
			vec3 ramp(float h) {
				h = clamp(h, 0.0, 1.0);
				vec3 c0 = vec3(0.020, 0.016, 0.059);
				vec3 c1 = vec3(0.078, 0.078, 0.388);
				vec3 c2 = vec3(0.353, 0.102, 0.588);
				vec3 c3 = vec3(0.761, 0.157, 0.541);
				vec3 c4 = vec3(0.973, 0.443, 0.110);
				vec3 c5 = vec3(1.000, 0.824, 0.227);
				vec3 c6 = vec3(1.000, 0.984, 0.910);
				if (h < 0.15) return mix(c0, c1, h / 0.15);
				if (h < 0.32) return mix(c1, c2, (h - 0.15) / 0.17);
				if (h < 0.48) return mix(c2, c3, (h - 0.32) / 0.16);
				if (h < 0.65) return mix(c3, c4, (h - 0.48) / 0.17);
				if (h < 0.82) return mix(c4, c5, (h - 0.65) / 0.17);
				return mix(c5, c6, (h - 0.82) / 0.18);
			}
			float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

			void main() {
				vec2 px = 1.0 / uRes;
				float x = vUv.x;
				vec3 col;
				if (x < uSplit) {
					vec3 c = texture2D(tColor, vUv).rgb * 1.05;
					col = toSRGB(aces(c));
					// vignetta morbida
					vec2 q = vUv - 0.5;
					col *= 1.0 - 0.35 * dot(q, q) * 1.6;
				} else {
					// il sensore termico è morbido: media su 9 campioni
					float o = 2.0 * uDpr;
					float h = 0.0;
					h += texture2D(tHeat, vUv).r * 0.2;
					h += texture2D(tHeat, vUv + vec2( o, 0.0) * px).r * 0.1;
					h += texture2D(tHeat, vUv + vec2(-o, 0.0) * px).r * 0.1;
					h += texture2D(tHeat, vUv + vec2(0.0,  o) * px).r * 0.1;
					h += texture2D(tHeat, vUv + vec2(0.0, -o) * px).r * 0.1;
					h += texture2D(tHeat, vUv + vec2( o,  o) * px * 1.6).r * 0.1;
					h += texture2D(tHeat, vUv + vec2(-o,  o) * px * 1.6).r * 0.1;
					h += texture2D(tHeat, vUv + vec2( o, -o) * px * 1.6).r * 0.1;
					h += texture2D(tHeat, vUv + vec2(-o, -o) * px * 1.6).r * 0.1;
					// un filo di luminanza per leggere le forme
					vec3 c = texture2D(tColor, vUv).rgb;
					float lum = dot(aces(c), vec3(0.2126, 0.7152, 0.0722));
					h += (lum - 0.2) * 0.08;
					// grana del sensore (cambia a scatti, come un video a 30 fps)
					float frame = floor(uTime * 30.0);
					h += (hash(floor(gl_FragCoord.xy / (1.5 * uDpr)) + frame) - 0.5) * 0.035;
					col = ramp(h);
					// righe leggere
					float line = sin(gl_FragCoord.y / uDpr * 3.14159 * 0.5);
					col *= 0.94 + 0.06 * line * line;
					vec2 q = vUv - 0.5;
					col *= 1.0 - 0.3 * dot(q, q) * 1.6;
				}
				// dithering
				col += (hash(gl_FragCoord.xy + fract(uTime)) - 0.5) / 255.0;
				gl_FragColor = vec4(col, 1.0);
			}
		`,
	})));

	// ----- dimensioni e inquadratura -----
	let W = 1, H = 1;
	const camBase = new THREE.Vector3(1.7, 2.75, 5.9);
	function resize() {
		W = pin.clientWidth;
		H = pin.clientHeight;
		renderer.setSize(W, H, false);
		const pw = Math.round(W * DPR), ph = Math.round(H * DPR);
		rtColor.setSize(pw, ph);
		rtHeat.setSize(Math.round(pw / 2), Math.round(ph / 2));
		postU.uRes.value.set(pw, ph);
		camera.aspect = W / H;
		// in verticale la camera si allontana per tenere dentro tazza e lattiera
		const a = W / H;
		const k = a < 1.2 ? 1 + (1.2 - a) * 0.72 : 1;
		lookAt.x = a < 0.8 ? -0.4 : -0.15;
		camera.userData.k = k;
		camera.fov = a < 1 ? 32 : 28;
		camera.updateProjectionMatrix();
		renderer.shadowMap.needsUpdate = true;
		dirty = true;
	}
	let dirty = true;
	window.addEventListener('resize', resize);
	resize();

	// ----- stato -----
	const state = {
		split: 0.56, // posizione visibile del cursore (0..1)
		splitTarget: 0.56,
		minutes: 0,
		minTarget: 0,
	};

	// lo scroll fa passare il tempo e sposta il cursore da solo
	ScrollTrigger.create({
		trigger: pin,
		start: 'top top',
		end: () => '+=' + window.innerHeight * 2.4,
		pin: true,
		onUpdate: (self) => {
			const p = self.progress;
			state.minTarget = p * MINUTES;
			state.splitTarget = gsap.utils.interpolate(0.56, 0.22, gsap.parseEase('sine.inOut')(p));
		},
	});

	// trascinamento: su tutta la scena (in orizzontale) e sulla maniglia
	let dragging = false;
	const setFromX = (clientX) => {
		const r = pin.getBoundingClientRect();
		state.splitTarget = gsap.utils.clamp(0.04, 0.96, (clientX - r.left) / r.width);
	};
	const startDrag = (e) => {
		dragging = true;
		split.classList.add('is-drag');
		e.currentTarget.setPointerCapture?.(e.pointerId);
		setFromX(e.clientX);
	};
	const moveDrag = (e) => { if (dragging) setFromX(e.clientX); };
	const endDrag = () => { dragging = false; split.classList.remove('is-drag'); };
	for (const el of [canvas, split]) {
		el.addEventListener('pointerdown', startDrag);
		el.addEventListener('pointermove', moveDrag);
		el.addEventListener('pointerup', endDrag);
		el.addEventListener('pointercancel', endDrag);
	}
	split.addEventListener('keydown', (e) => {
		if (e.key === 'ArrowLeft') state.splitTarget = Math.max(0.04, state.splitTarget - 0.05);
		if (e.key === 'ArrowRight') state.splitTarget = Math.min(0.96, state.splitTarget + 0.05);
	});

	// visibile solo quando la sezione è a schermo
	let inView = true;
	new IntersectionObserver((en) => { inView = en[0].isIntersecting; }).observe(pin);

	// ----- proiezione dei marcatori -----
	const pCup = new THREE.Vector3(0, 0.845, 0.0);
	const pJug = new THREE.Vector3(-1.25, 0.3, -0.53);
	const tmp = new THREE.Vector3();
	function placeSpot(el, p, text) {
		tmp.copy(p).project(camera);
		const sx = (tmp.x * 0.5 + 0.5) * W;
		const sy = (-tmp.y * 0.5 + 0.5) * H;
		// visibile solo dal lato termico (a destra del cursore)
		const o = gsap.utils.clamp(0, 1, (sx - state.split * W - 10) / 40);
		el.style.setProperty('--sx', sx.toFixed(1) + 'px');
		el.style.setProperty('--sy', sy.toFixed(1) + 'px');
		el.style.setProperty('--so', o.toFixed(3));
		el.lastElementChild.textContent = text;
	}

	// ----- ciclo unico -----
	let lastMinShown = -1;
	gsap.ticker.add((time) => {
		// molle morbide
		state.split += (state.splitTarget - state.split) * (dragging ? 0.35 : 0.1);
		state.minutes += (state.minTarget - state.minutes) * 0.08;
		if (!inView) return;

		const min = state.minutes;
		const tCup = coffeeAt(min);
		const tMilk = milkAt(min);
		heatShared.uCoffeeH.value = toH(tCup);
		heatShared.uMilkH.value = toH(tMilk);
		steamUniforms.uCoffeeH.value = toH(tCup);
		steamUniforms.uAmbH.value = toH(ROOM);
		steamUniforms.uHeat.value = gsap.utils.clamp(0, 1, (tCup - 30) / 50);
		steamUniforms.uTime.value = reduceMotion ? 0 : time;

		// camera: leggero respiro
		const k = camera.userData.k || 1;
		const sway = reduceMotion ? 0 : Math.sin(time * 0.25) * 0.08;
		camera.position.set(camBase.x * k + sway, camBase.y * k, camBase.z * k);
		camera.lookAt(lookAt);
		heatShared.uCam.value.copy(camera.position);
		// il vapore guarda la camera (solo rotazione su Y)
		for (const s of steam) {
			s.rotation.y = Math.atan2(camera.position.x - s.position.x, camera.position.z - s.position.z);
			s.position.x = (s.userData.phase - 2.1) * 0.04 + (reduceMotion ? 0 : Math.sin(time * 0.6 + s.userData.phase) * 0.03);
		}

		// 1) luce
		renderer.setRenderTarget(rtColor);
		renderer.render(scene, camera);
		// 2) calore: si scambiano i materiali, sfondo = parete leggermente più fresca della stanza
		for (const o of objects) {
			if (o.kind < 0) o.mesh.visible = false;
			else o.mesh.material = o.mesh.userData.heatMat;
		}
		steamUniforms.uMode.value = 1;
		scene.background = null;
		scene.fog = null;
		renderer.setClearColor(new THREE.Color(toH(ROOM - 4), 0, 0), 1);
		renderer.setRenderTarget(rtHeat);
		renderer.clear();
		renderer.render(scene, camera);
		for (const o of objects) {
			if (o.kind < 0) o.mesh.visible = true;
			else o.mesh.material = o.mesh.userData.colorMat;
		}
		steamUniforms.uMode.value = 0;
		scene.background = BG;
		scene.fog = fogRef;
		// 3) composizione
		postU.uSplit.value = state.split;
		postU.uTime.value = time;
		renderer.setRenderTarget(null);
		renderer.render(post, postCam);

		// interfaccia
		split.style.setProperty('--x', (state.split * W).toFixed(1) + 'px');
		split.setAttribute('aria-valuenow', Math.round(state.split * 100));
		placeSpot(spotCup, pCup, fmtT(tCup));
		placeSpot(spotJug, pJug, fmtT(tMilk));
		const m = Math.round(min);
		if (m !== lastMinShown) {
			lastMinShown = m;
			minEl.textContent = String(m).padStart(2, '0');
		}
		tCupEl.textContent = fmtT(tCup);
		tJugEl.textContent = fmtT(tMilk);
	});
}
