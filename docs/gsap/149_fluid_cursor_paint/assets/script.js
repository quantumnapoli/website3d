// 149 · Fluid Cursor Paint
// Il puntatore dipinge velocità in una texture fuori schermo a bassa risoluzione (ping-pong tra due render
// target in mezza precisione): ogni fotogramma la scia viene trascinata dalla propria velocità e da un rumore
// a ricciolo (curl noise), poi si spegne piano. Nel passaggio finale la texture sposta le UV della composizione
// (foto + tipografia disegnate in un canvas 2D) e separa R, G e B dove il gesto è più veloce.
// Senza input parte una traiettoria automatica a lemniscata, utile anche come anteprima.
import * as THREE from 'three';

const canvas = document.querySelector('.tela__canvas');
const bottoni = [...document.querySelectorAll('.intensita button')];
const riduci = matchMedia('(prefers-reduced-motion: reduce)').matches;

// tre intensità: deformazione, separazione dei canali, raggio del pennello
const PRESET = [
	{ deforma: 0.32, rgb: 0.5, raggio: 0.05 },
	{ deforma: 0.62, rgb: 1.0, raggio: 0.065 },
	{ deforma: 1.05, rgb: 1.7, raggio: 0.085 },
];
let preset = PRESET[1];
const target = { deforma: preset.deforma, rgb: preset.rgb, raggio: preset.raggio };

let renderer;
try {
	renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
} catch (err) {
	console.info('WebGL non disponibile');
}

// ---------- composizione: foto e tipografia in un canvas 2D ----------
const comp = document.createElement('canvas');
const ctx = comp.getContext('2d');
const foto = new Image();
let fotoPronta = false;
let tinte = null;   // colori del fondo della foto, campionati sul bordo sinistro

function campionaFondo() {
	const c = document.createElement('canvas');
	c.width = 8; c.height = 32;
	const k = c.getContext('2d');
	// striscia sinistra della foto ridotta a 8 × 32: una colonna di colori del fondo
	k.drawImage(foto, 0, 0, 40, foto.naturalHeight, 0, 0, 8, 32);
	const d = k.getImageData(0, 0, 8, 32).data;
	// solo la parte alta del bordo è fondo puro (più in basso entra la spalla): sotto si prosegue scurendo
	tinte = [];
	for (let y = 0; y < 14; y++) {
		let r = 0, g = 0, b = 0;
		for (let x = 0; x < 4; x++) { const i = (y * 8 + x) * 4; r += d[i]; g += d[i + 1]; b += d[i + 2]; }
		tinte.push([r / 4, g / 4, b / 4]);
	}
	const ult = tinte[tinte.length - 1];
	for (let k = 1; k <= 18; k++) {
		const f = 1 - 0.32 * (k / 18);
		tinte.push([ult[0] * f, ult[1] * f, ult[2] * f]);
	}
}

const SERIF = '"Iowan Old Style", "Palatino Linotype", Palatino, "Book Antiqua", Georgia, serif';
const SANS = 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", sans-serif';
const MONO = 'ui-monospace, "SF Mono", Menlo, Consolas, monospace';

function testoAcapo(testo, x, y, larg, riga) {
	const parole = testo.split(' ');
	let linea = '';
	for (const p of parole) {
		const prova = linea ? linea + ' ' + p : p;
		if (ctx.measureText(prova).width > larg && linea) {
			ctx.fillText(linea, x, y);
			y += riga;
			linea = p;
		} else linea = prova;
	}
	if (linea) ctx.fillText(linea, x, y);
	return y;
}

function disegnaComposizione(W, H) {
	comp.width = W; comp.height = H;
	// fondo: gradiente verticale con i colori del fondo della foto, più una luce morbida
	const grad = ctx.createLinearGradient(0, 0, 0, H);
	(tinte || [[60, 90, 110], [84, 128, 152]]).forEach((c, i, a) => {
		grad.addColorStop(i / (a.length - 1), `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`);
	});
	ctx.fillStyle = grad;
	ctx.fillRect(0, 0, W, H);

	const verticale = W / H < 0.85;
	const u = Math.min(W, H * 1.6) / 100;   // unità tipografica
	let fx, fy, fw, fh;
	if (verticale) {
		fw = W; fh = Math.round(H * 0.6); fx = 0; fy = 0;
	} else {
		fh = H; fw = Math.round(Math.min(W * 0.48, H * 0.82)); fx = W - fw; fy = 0;
	}
	if (fotoPronta) {
		// "cover" della foto nel suo riquadro, centrata sul volto
		const ir = foto.naturalWidth / foto.naturalHeight, rr = fw / fh;
		let sw, sh, sx, sy;
		if (ir > rr) { sh = foto.naturalHeight; sw = sh * rr; sx = (foto.naturalWidth - sw) * 0.5; sy = 0; }
		else { sw = foto.naturalWidth; sh = sw / rr; sx = 0; sy = (foto.naturalHeight - sh) * 0.22; }
		// la foto passa da un canvas di appoggio: una maschera a gradiente la fa sfumare nel fondo senza giunture
		const tmp = document.createElement('canvas');
		tmp.width = fw; tmp.height = fh;
		const t = tmp.getContext('2d');
		t.drawImage(foto, sx, sy, sw, sh, 0, 0, fw, fh);
		const m = verticale ? t.createLinearGradient(0, fh * 0.7, 0, fh) : t.createLinearGradient(0, 0, fw * 0.3, 0);
		if (verticale) { m.addColorStop(0, 'rgba(0,0,0,1)'); m.addColorStop(1, 'rgba(0,0,0,0)'); }
		else { m.addColorStop(0, 'rgba(0,0,0,0)'); m.addColorStop(1, 'rgba(0,0,0,1)'); }
		t.globalCompositeOperation = 'destination-in';
		t.fillStyle = m;
		t.fillRect(0, 0, fw, fh);
		ctx.drawImage(tmp, fx, fy);
	}

	// tipografia
	ctx.fillStyle = '#f3ebdd';
	ctx.textBaseline = 'alphabetic';
	const mx = verticale ? W * 0.07 : Math.max(W * 0.06, 40);
	const larg = verticale ? W * 0.86 : (fx - mx) * 0.92;
	const corpo = verticale ? W * 0.17 : Math.min(larg / 4.6, H * 0.15);
	const riga = corpo * 0.92;
	const righe = ['Il gesto', 'lascia', 'una scia.'];
	let y;
	if (verticale) y = fy + fh * 0.86;
	else y = H * 0.5 - riga * 1.15;
	// kicker
	ctx.font = `500 ${Math.round(Math.max(11, corpo * 0.13))}px ${MONO}`;
	ctx.globalAlpha = 0.82;
	ctx.fillText('STUDIO DI LUCE · TELA 07', mx, y - corpo * 1.0);
	ctx.globalAlpha = 1;
	ctx.font = `400 ${Math.round(corpo)}px ${SERIF}`;
	righe.forEach((r, i) => ctx.fillText(r, mx - corpo * 0.04, y + i * riga));
	// paragrafo
	const pc = Math.round(Math.max(13, Math.min(corpo * 0.16, u * 1.25)));
	ctx.font = `400 ${pc}px ${SANS}`;
	ctx.globalAlpha = 0.86;
	const py = y + riga * 2 + corpo * 0.62;
	testoAcapo('Il puntatore deposita velocità in una texture fuori schermo: la scia si spegne piano, il rumore la arriccia e l\'immagine si piega dove passa.', mx, py, Math.min(larg, pc * 30), pc * 1.45);
	ctx.globalAlpha = 1;
	// filetto e didascalia in basso
	if (!verticale) {
		const k = W / window.innerWidth;
		ctx.fillStyle = 'rgba(243,235,221,0.5)';
		ctx.fillRect(mx, H - 112 * k, Math.min(larg, 220 * k), Math.max(1, k));
		ctx.fillStyle = 'rgba(243,235,221,0.75)';
		ctx.font = `500 ${Math.max(11 * k, Math.round(pc * 0.78))}px ${MONO}`;
		ctx.fillText('RITRATTO SU FONDO BLU POLVERE', mx, H - 88 * k);
	}
}

// ---------- shader ----------
const vert = /* glsl */ `
	varying vec2 vUv;
	void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

const simFrag = /* glsl */ `
	precision highp float;
	varying vec2 vUv;
	uniform sampler2D uPrec;
	uniform vec2 uTexel;
	uniform float uAspect;
	uniform vec2 uA;          // puntatore al fotogramma prima (uv)
	uniform vec2 uB;          // puntatore ora (uv)
	uniform vec2 uVel;        // velocità del puntatore in uv per fotogramma a 60 Hz
	uniform float uRaggio;
	uniform float uAttivo;
	uniform float uTempo;
	uniform float uDt;

	float hash12(vec2 p) {
		vec3 p3 = fract(vec3(p.xyx) * 0.1031);
		p3 += dot(p3, p3.yzx + 33.33);
		return fract((p3.x + p3.y) * p3.z);
	}
	float rumore(vec2 p) {
		vec2 i = floor(p), f = fract(p);
		vec2 u = f * f * (3.0 - 2.0 * f);
		return mix(mix(hash12(i), hash12(i + vec2(1, 0)), u.x), mix(hash12(i + vec2(0, 1)), hash12(i + vec2(1, 1)), u.x), u.y);
	}
	float potenziale(vec2 p) {
		return rumore(p) * 0.65 + rumore(p * 2.1 + 3.7) * 0.35;
	}
	// rumore a ricciolo: rotore del potenziale, quindi un campo senza sorgenti né pozzi
	vec2 ricciolo(vec2 p) {
		float e = 0.01;
		float n1 = potenziale(p + vec2(0.0, e)), n2 = potenziale(p - vec2(0.0, e));
		float n3 = potenziale(p + vec2(e, 0.0)), n4 = potenziale(p - vec2(e, 0.0));
		return vec2(n1 - n2, -(n3 - n4)) / (2.0 * e);
	}
	float distSegmento(vec2 p, vec2 a, vec2 b) {
		vec2 pa = p - a, ba = b - a;
		float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-8), 0.0, 1.0);
		return length(pa - ba * h);
	}

	void main() {
		vec2 uv = vUv;
		vec4 s0 = texture2D(uPrec, uv);
		vec2 asp = vec2(uAspect, 1.0);
		// trasporto: la scia segue la propria velocità e il ricciolo, che la fa arricciare mentre sfuma
		vec2 c = ricciolo(uv * asp * 3.2 + vec2(0.0, uTempo * 0.06));
		vec2 indietro = uv - (s0.xy * 0.55 + c * 0.0009 * (0.3 + s0.z)) * (uDt * 60.0) / asp;
		vec4 s = texture2D(uPrec, indietro);
		// dissolvenza indipendente dalla frequenza dei fotogrammi
		s.xy *= pow(0.972, uDt * 60.0);
		s.z *= pow(0.982, uDt * 60.0);
		// pennello: segmento tra la posizione precedente e quella attuale, profilo gaussiano
		float d = distSegmento(uv * asp, uA * asp, uB * asp);
		float pen = exp(-d * d / (uRaggio * uRaggio)) * uAttivo;
		s.xy += uVel * asp * pen * 0.9 * (uDt * 60.0);
		s.z += pen * min(1.0, length(uVel) * 40.0) * min(1.0, uDt * 60.0);
		s.xy = clamp(s.xy, vec2(-0.25), vec2(0.25));
		s.z = min(s.z, 1.2);
		gl_FragColor = s;
	}
`;

const finFrag = /* glsl */ `
	precision highp float;
	varying vec2 vUv;
	uniform sampler2D uFluido;
	uniform sampler2D uImg;
	uniform float uDeforma;
	uniform float uRgb;
	uniform float uAspect;

	void main() {
		vec4 f = texture2D(uFluido, vUv);
		vec2 v = f.xy / vec2(uAspect, 1.0);
		float vel = length(f.xy);
		vec2 off = -v * uDeforma;
		// separazione dei canali lungo la direzione del gesto, solo dove è veloce
		vec2 dir = vel > 1e-5 ? v / max(length(v), 1e-5) : vec2(0.0);
		float sep = min(vel * uRgb * 0.18, 0.018);
		vec2 uv = vUv + off;
		float r = texture2D(uImg, uv + dir * sep).r;
		float g = texture2D(uImg, uv).g;
		float b = texture2D(uImg, uv - dir * sep).b;
		vec3 col = vec3(r, g, b);
		// lucentezza appena accennata sulla scia, come vernice ancora fresca
		col += vec3(1.0, 0.96, 0.9) * smoothstep(0.0, 1.0, f.z) * 0.035;
		gl_FragColor = vec4(col, 1.0);
		#include <colorspace_fragment>
	}
`;

// ---------- WebGL ----------
if (renderer) avvia();

function avvia() {
	renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
	renderer.outputColorSpace = THREE.SRGBColorSpace;
	const camera = new THREE.Camera();
	const geo = new THREE.PlaneGeometry(2, 2);

	const opzRT = {
		type: THREE.HalfFloatType,
		format: THREE.RGBAFormat,
		minFilter: THREE.LinearFilter,
		magFilter: THREE.LinearFilter,
		depthBuffer: false,
		stencilBuffer: false,
		wrapS: THREE.ClampToEdgeWrapping,
		wrapT: THREE.ClampToEdgeWrapping,
	};
	let rtA = new THREE.WebGLRenderTarget(4, 4, opzRT);
	let rtB = new THREE.WebGLRenderTarget(4, 4, opzRT);

	const sim = new THREE.ShaderMaterial({
		vertexShader: vert,
		fragmentShader: simFrag,
		uniforms: {
			uPrec: { value: null },
			uTexel: { value: new THREE.Vector2() },
			uAspect: { value: 1 },
			uA: { value: new THREE.Vector2(0.5, 0.5) },
			uB: { value: new THREE.Vector2(0.5, 0.5) },
			uVel: { value: new THREE.Vector2() },
			uRaggio: { value: preset.raggio },
			uAttivo: { value: 0 },
			uTempo: { value: 0 },
			uDt: { value: 1 / 60 },
		},
		depthTest: false,
		depthWrite: false,
	});
	const scenaSim = new THREE.Scene();
	scenaSim.add(new THREE.Mesh(geo, sim));

	const texImg = new THREE.CanvasTexture(comp);
	texImg.colorSpace = THREE.SRGBColorSpace;
	texImg.minFilter = THREE.LinearFilter;
	texImg.generateMipmaps = false;
	const fin = new THREE.ShaderMaterial({
		vertexShader: vert,
		fragmentShader: finFrag,
		uniforms: {
			uFluido: { value: null },
			uImg: { value: texImg },
			uDeforma: { value: preset.deforma },
			uRgb: { value: preset.rgb },
			uAspect: { value: 1 },
		},
		depthTest: false,
		depthWrite: false,
	});
	const scenaFin = new THREE.Scene();
	scenaFin.add(new THREE.Mesh(geo, fin));

	function svuota() {
		renderer.setClearColor(0x000000, 0);
		[rtA, rtB].forEach((rt) => { renderer.setRenderTarget(rt); renderer.clear(); });
		renderer.setRenderTarget(null);
	}

	function dimensiona() {
		const w = window.innerWidth, h = window.innerHeight;
		renderer.setSize(w, h, false);
		const dpr = renderer.getPixelRatio();
		const W = Math.min(2560, Math.round(w * dpr)), H = Math.round(W * h / w);
		disegnaComposizione(W, H);
		texImg.dispose();
		texImg.needsUpdate = true;
		// simulazione a bassa risoluzione: la scia è morbida per natura
		const sw = Math.max(64, Math.round(w / 5)), sh = Math.max(64, Math.round(h / 5));
		rtA.setSize(sw, sh);
		rtB.setSize(sw, sh);
		svuota();
		sim.uniforms.uTexel.value.set(1 / sw, 1 / sh);
		sim.uniforms.uAspect.value = w / h;
		fin.uniforms.uAspect.value = w / h;
	}
	window.addEventListener('resize', dimensiona);
	dimensiona();

	foto.onload = () => {
		fotoPronta = true;
		campionaFondo();
		dimensiona();
	};
	foto.src = '../_media/7.jpg';

	// ---------- puntatore e traiettoria automatica ----------
	const punt = { x: 0.5, y: 0.5, px: 0.5, py: 0.5, mosso: false, giu: false };
	let ultimoInput = -Infinity;
	let auto = !riduci;
	let tAuto = 0;
	const autoPrec = { x: 0, y: 0, ok: false };

	function daEvento(e) {
		return { x: e.clientX / window.innerWidth, y: 1 - e.clientY / window.innerHeight };
	}
	window.addEventListener('pointermove', (e) => {
		if (e.target.closest && e.target.closest('.intensita')) return;
		const p = daEvento(e);
		// al primo contatto non si traccia una riga dal punto precedente
		if (!punt.mosso || (e.pointerType !== 'mouse' && !punt.giu)) { punt.px = p.x; punt.py = p.y; }
		punt.x = p.x; punt.y = p.y;
		punt.mosso = true;
		ultimoInput = performance.now();
		auto = false;
	}, { passive: true });
	window.addEventListener('pointerdown', (e) => {
		if (e.target.closest && e.target.closest('.intensita')) return;
		const p = daEvento(e);
		punt.x = punt.px = p.x; punt.y = punt.py = p.y;
		punt.giu = true;
		punt.mosso = true;
		ultimoInput = performance.now();
		auto = false;
	});
	const su = () => { punt.giu = false; };
	window.addEventListener('pointerup', su);
	window.addEventListener('pointercancel', su);

	// selettore dell'intensità
	bottoni.forEach((b) => b.addEventListener('click', () => {
		bottoni.forEach((x) => x.setAttribute('aria-checked', String(x === b)));
		preset = PRESET[Number(b.dataset.livello)];
		Object.assign(target, preset);
	}));

	// ---------- ciclo unico ----------
	let tPrec = performance.now();
	let tempo = 0;
	function ciclo(ora) {
		requestAnimationFrame(ciclo);
		const dt = Math.min(0.05, Math.max(0.001, (ora - tPrec) / 1000));
		tPrec = ora;
		tempo += dt;

		// dopo 3 s senza input riparte la lemniscata
		if (!auto && !riduci && ora - ultimoInput > 3000 && !punt.giu) { auto = true; autoPrec.ok = false; }

		let ax, ay, bx, by, attivo = 0;
		if (auto) {
			tAuto += dt * 1.5;
			// lemniscata di Bernoulli centrata sulla composizione
			const s = Math.sin(tAuto), c = Math.cos(tAuto), k = 1 + s * s;
			const asp = window.innerWidth / window.innerHeight;
			const a = asp > 1 ? 0.34 : 0.42;
			bx = 0.5 + (a * c / k) / asp * Math.min(asp, 1.6);
			by = 0.5 + (a * s * c / k) * (asp > 1 ? 1.15 : 0.9);
			if (!autoPrec.ok) { autoPrec.x = bx; autoPrec.y = by; autoPrec.ok = true; }
			ax = autoPrec.x; ay = autoPrec.y;
			autoPrec.x = bx; autoPrec.y = by;
			attivo = 1;
		} else {
			ax = punt.px; ay = punt.py; bx = punt.x; by = punt.y;
			attivo = punt.mosso ? 1 : 0;
			punt.px = punt.x; punt.py = punt.y;
		}

		// le intensità cambiano con una molla morbida, mai a scatti
		const kk = 1 - Math.pow(0.002, dt);
		fin.uniforms.uDeforma.value += (target.deforma - fin.uniforms.uDeforma.value) * kk;
		fin.uniforms.uRgb.value += (target.rgb - fin.uniforms.uRgb.value) * kk;
		sim.uniforms.uRaggio.value += (target.raggio - sim.uniforms.uRaggio.value) * kk;

		const u = sim.uniforms;
		u.uPrec.value = rtA.texture;
		u.uA.value.set(ax, ay);
		u.uB.value.set(bx, by);
		// velocità indipendente dalla frequenza dei fotogrammi, limitata per i salti del puntatore
		const f60 = 1 / (dt * 60);
		let vx = (bx - ax) * f60, vy = (by - ay) * f60;
		const vl = Math.hypot(vx, vy);
		if (vl > 0.06) { vx *= 0.06 / vl; vy *= 0.06 / vl; }
		u.uVel.value.set(vx, vy);
		u.uAttivo.value = attivo;
		u.uTempo.value = tempo;
		u.uDt.value = dt;
		renderer.setRenderTarget(rtB);
		renderer.render(scenaSim, camera);
		renderer.setRenderTarget(null);
		[rtA, rtB] = [rtB, rtA];

		fin.uniforms.uFluido.value = rtA.texture;
		renderer.render(scenaFin, camera);
	}
	requestAnimationFrame(ciclo);
}
