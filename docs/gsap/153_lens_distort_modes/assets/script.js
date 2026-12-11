// 153 · Lens Distort Modes
// Un mosaico di nove foto (disegnato una volta in un canvas 2D, più grande dello schermo) passa da un unico shader
// a tutto schermo con tre lenti che si possono mescolare:
//  - Bagliore: ogni pixel raccoglie la luce delle parti chiare lungo il raggio verso il centro (scie radiali additive),
//    modulata da striature che girano piano;
//  - Prisma: rosso, verde e blu letti a scale diverse dal centro, con scarto che cresce verso i bordi (più campioni
//    pesati sullo spettro = frange morbide e sfocatura radiale);
//  - Curva: lente a barile (fisheye) che ingrandisce il centro, piega le fughe in archi e spegne il bordo.
// Allo scroll (sezione fissata) la lente cambia da sola; pillole e cursore permettono la scelta manuale, che vale
// finché non si scorre oltre una soglia.
import * as THREE from 'three';

gsap.registerPlugin(ScrollTrigger);

const riduci = matchMedia('(prefers-reduced-motion: reduce)').matches;
const tocco = matchMedia('(pointer: coarse)').matches;
const radice = document.documentElement;

/* ---------- Lenis: una sola istanza sincronizzata col ticker GSAP ---------- */
const lenis = new Lenis({ lerp: 0.1 });
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add((t) => lenis.raf(t * 1000));
gsap.ticker.lagSmoothing(0);

/* ---------- elementi ---------- */
const sezione = document.getElementById('lente');
const tela = sezione.querySelector('.lente__tela');
const pillole = [...sezione.querySelectorAll('.pillola')];
const indicatore = sezione.querySelector('.pillole__ind');
const cursore = sezione.querySelector('.intensita__cursore');
const uscita = sezione.querySelector('.intensita__val');
const statoN = sezione.querySelector('.stato__n');
const statoNome = sezione.querySelector('.stato__nome');
const statoModo = sezione.querySelector('.stato__modo');

const NOMI_MODI = ['Nessuno', 'Bagliore', 'Prisma', 'Curva'];

/* ---------- impaginazione del mosaico (coordinate 0..1 dell'area allargata) ---------- */
// Ogni colonna: [larghezza, [[foto, altezza, fuoco verticale], …]]. Le righe non sono allineate tra colonne.
const IMPAGINATI = {
	orizzontale: [
		[0.22, [['limoni', 0.42, 0.5], ['poster-luce', 0.58, 0.55]]],
		[0.27, [['vaso', 0.6, 0.45], ['lino', 0.4, 0.5]]],
		[0.26, [['studio', 0.34, 0.5], ['scala', 0.66, 0.45]]],
		[0.25, [['poster-forma', 0.56, 0.35], ['espresso', 0.44, 0.5]]],
	],
	verticale: [
		[0.52, [['argilla', 0.3, 0.5], ['vaso', 0.38, 0.45], ['poster-luce', 0.32, 0.4]]],
		[0.48, [['lino', 0.27, 0.5], ['scala', 0.37, 0.45], ['poster-forma', 0.36, 0.3]]],
	],
};
const ALLARGA = 1.3; // il mosaico copre 1,3 volte lo schermo: lenti e curva pescano anche fuori dal bordo

const immagini = {};
const NOMI = [...new Set(Object.values(IMPAGINATI).flatMap((cols) => cols.flatMap(([, celle]) => celle.map((c) => c[0]))))];
function carica(nome) {
	return new Promise((ok) => {
		const img = new Image();
		img.decoding = 'async';
		img.onload = () => { immagini[nome] = img; ok(); };
		img.onerror = () => ok(); // una foto mancante lascia la sua cella scura, non blocca la demo
		img.src = `assets/img/${nome}.webp`;
	});
}

const piano = document.createElement('canvas');
piano.className = 'lente__piano';
piano.setAttribute('aria-hidden', 'true');
sezione.insertBefore(piano, tela.nextSibling);
const g2 = piano.getContext('2d');

function disegnaMosaico() {
	const w = sezione.clientWidth;
	const h = sezione.clientHeight;
	const scala = Math.min(1.5, Math.max(1, devicePixelRatio || 1));
	let W = Math.round(w * ALLARGA * scala);
	let H = Math.round(h * ALLARGA * scala);
	const tetto = 2400 / Math.max(W, H);
	if (tetto < 1) { W = Math.round(W * tetto); H = Math.round(H * tetto); }
	piano.width = W;
	piano.height = H;
	g2.fillStyle = '#0f0e0d';
	g2.fillRect(0, 0, W, H);
	const fuga = Math.max(4, Math.round(Math.min(W, H) * 0.0065));
	const cols = w / h >= 0.95 ? IMPAGINATI.orizzontale : IMPAGINATI.verticale;
	let x = 0;
	for (const [cw, celle] of cols) {
		let y = 0;
		for (const [nome, ch, fy] of celle) {
			const dx = Math.round(x * W + fuga / 2);
			const dy = Math.round(y * H + fuga / 2);
			const dw = Math.round(cw * W - fuga);
			const dh = Math.round(ch * H - fuga);
			const img = immagini[nome];
			if (img) {
				// "cover" con fuoco verticale per cella
				const s = Math.max(dw / img.naturalWidth, dh / img.naturalHeight);
				const sw = dw / s;
				const sh = dh / s;
				const sx = (img.naturalWidth - sw) / 2;
				const sy = (img.naturalHeight - sh) * fy;
				g2.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
			}
			y += ch;
		}
		x += cw;
	}
}

/* ---------- shader ---------- */
const VERT = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const FRAG = /* glsl */ `
precision highp float;
uniform sampler2D uMosaico;
uniform vec2 uRis;
uniform float uAllarga;
uniform vec2 uCentro;
uniform float uBagliore;
uniform float uPrisma;
uniform float uCurva;
uniform float uTempo;
uniform float uPassi;
varying vec2 vUv;

const vec3 FUGA = vec3(0.059, 0.055, 0.051);

vec3 mosaico(vec2 uv) {
	vec2 m = 0.5 + (uv - 0.5) / uAllarga;
	vec3 c = texture2D(uMosaico, clamp(m, 0.0, 1.0)).rgb;
	vec2 d = step(vec2(0.0), m) * step(m, vec2(1.0));
	return mix(FUGA, c, d.x * d.y);
}
float luma(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }

void main() {
	vec2 asp = vec2(uRis.x / uRis.y, 1.0);
	vec2 p = (vUv - uCentro) * asp;
	float r = length(p) / length(asp * 0.5);   // circa 1 negli angoli

	// 1 · Curva: barile attorno al centro della lente (il centro si ingrandisce, i margini si comprimono)
	float k = uCurva;
	float f = (1.0 + 1.3 * k * r * r) * (1.0 - 0.4 * k);
	vec2 uv = uCentro + (p * f) / asp;

	// 2 · Prisma: campioni a scale diverse, pesati sullo spettro (rosso fuori, blu dentro)
	vec3 col;
	if (uPrisma > 0.001) {
		vec3 somma = vec3(0.0);
		vec3 pesi = vec3(0.0);
		float forza = uPrisma * (0.008 + 0.075 * r * r);
		for (int i = 0; i < 14; i++) {
			float x = float(i) / 13.0;
			vec3 w = max(vec3(0.0), 1.0 - abs(vec3(x) - vec3(1.0, 0.5, 0.0)) * 2.1);
			float s = 1.0 + (x - 0.5) * 2.0 * forza;
			somma += mosaico(uCentro + (uv - uCentro) * s) * w;
			pesi += w;
		}
		col = somma / pesi;
		// un filo di contrasto in più sulle frange
		col = mix(col, col * col * 1.25, 0.12 * uPrisma);
	} else {
		col = mosaico(uv);
	}

	// 3 · Bagliore: luce delle parti chiare trascinata lungo il raggio, verso l'esterno
	if (uBagliore > 0.001) {
		vec3 luce = vec3(0.0);
		float lung = 0.2 + 0.38 * uBagliore;
		vec2 d = uv - uCentro;
		float peso = 1.0;
		float totale = 0.0;
		// sfasamento casuale per pixel: niente gradini tra un campione e l'altro, solo una grana fine
		float sfasa = fract(sin(dot(gl_FragCoord.xy, vec2(41.31, 289.17))) * 15731.743);
		for (int i = 0; i < 40; i++) {
			if (float(i) >= uPassi) break;
			float t = (float(i) + sfasa) / uPassi;
			vec3 c = mosaico(uCentro + d * (1.0 - t * lung));
			float b = smoothstep(0.55, 0.95, luma(c));
			luce += c * b * peso;
			totale += peso;
			peso *= 0.95;
		}
		luce /= totale;
		// striature: somme di seni con frequenze intere, così non c'è cucitura a ±π
		float a = atan(p.y, p.x);
		float raggi = 0.3
			+ 0.9 * pow(0.5 + 0.5 * sin(a * 11.0 + 0.8 * sin(a * 3.0 + uTempo * 0.21)), 5.0)
			+ 0.7 * pow(0.5 + 0.5 * sin(a * 27.0 - uTempo * 0.13 + 1.7), 9.0)
			+ 0.4 * pow(0.5 + 0.5 * sin(a * 5.0 + uTempo * 0.08), 3.0);
		float lontano = smoothstep(0.0, 0.35, r);
		vec3 fascio = luce * vec3(1.0, 0.9, 0.76) * raggi * (0.5 + lontano) * uBagliore * 2.1;
		// alone caldo al centro della lente
		fascio += vec3(1.0, 0.84, 0.64) * exp(-r * r * 20.0) * uBagliore * 0.38;
		// fusione "schermo": la luce si somma senza bruciare i bianchi
		col = 1.0 - (1.0 - col) * (1.0 - clamp(fascio, 0.0, 1.0));
		col = mix(col, col * 1.04 + vec3(0.02, 0.016, 0.01), uBagliore * 0.5);
	}

	// bordo: vignetta leggera sempre, bordo scuro sfumato con la curva
	float vig = smoothstep(0.4, 1.2, r);
	col *= 1.0 - vig * (0.2 + 0.72 * uCurva);

	// grana fotografica
	float g = fract(sin(dot(gl_FragCoord.xy + fract(uTempo) * 91.7, vec2(12.9898, 78.233))) * 43758.5453);
	col += (g - 0.5) * 0.03;

	gl_FragColor = vec4(col, 1.0);
}`;

/* ---------- stato ---------- */
const stato = {
	modo: 0,             // modo attivo (0 nessuno, 1 bagliore, 2 prisma, 3 curva)
	intensita: 0.7,      // obiettivo 0..1
	pesi: [0, 0, 0],     // pesi inseguiti di bagliore, prisma, curva
	quanto: 0.7,         // intensità inseguita
	manuale: false,
	manualeY: 0,
	progresso: 0,
};
const centro = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5, vx: 0, vy: 0 };
const ridotto = tocco ? 0.78 : 1; // su touch le distorsioni sono un po' più leggere

/* ---------- interfaccia ---------- */
function posaIndicatore() {
	const b = pillole[stato.modo];
	indicatore.style.width = `${b.offsetWidth}px`;
	indicatore.style.transform = `translateX(${b.offsetLeft}px)`;
}
let nomeMostrato = 0;
function aggiornaUI() {
	pillole.forEach((b, i) => b.setAttribute('aria-pressed', String(i === stato.modo)));
	posaIndicatore();
	statoN.textContent = String(stato.modo).padStart(2, '0');
	if (nomeMostrato !== stato.modo) {
		const avanti = stato.modo > nomeMostrato;
		nomeMostrato = stato.modo;
		const vecchio = statoNome.querySelector('span');
		const nuovo = document.createElement('span');
		nuovo.textContent = NOMI_MODI[stato.modo];
		if (riduci) {
			vecchio.replaceWith(nuovo);
		} else {
			gsap.killTweensOf(vecchio);
			nuovo.style.position = 'absolute';
			nuovo.style[getComputedStyle(statoNome).textAlign === 'left' ? 'left' : 'right'] = '0';
			nuovo.style.top = '0';
			statoNome.appendChild(nuovo);
			const sposta = avanti ? 1 : -1;
			gsap.fromTo(nuovo, { yPercent: 105 * sposta }, { yPercent: 0, duration: 0.6, ease: 'power3.out', onComplete: () => { nuovo.style.position = ''; } });
			gsap.to(vecchio, { yPercent: -105 * sposta, duration: 0.6, ease: 'power3.out', onComplete: () => vecchio.remove() });
		}
	}
	statoModo.textContent = stato.manuale ? 'Scelta tua · scorri per tornare in automatico' : 'Automatico · cambia con lo scroll';
	statoModo.classList.toggle('manuale', stato.manuale);
}
function mostraIntensita(v) {
	const pc = Math.round(v * 100);
	if (+cursore.value !== pc) cursore.value = pc;
	cursore.style.setProperty('--v', `${pc}%`);
	uscita.textContent = `${pc}%`;
}

function sceltaManuale() {
	stato.manuale = true;
	stato.manualeY = lenis.scroll;
}
pillole.forEach((b, i) => b.addEventListener('click', () => {
	sceltaManuale();
	stato.modo = i;
	if (i > 0 && stato.intensita < 0.25) { stato.intensita = 0.7; mostraIntensita(0.7); }
	aggiornaUI();
}));
cursore.addEventListener('input', () => {
	sceltaManuale();
	stato.intensita = cursore.value / 100;
	if (stato.modo === 0) stato.modo = 1; // muovere l'intensità con "Nessuno" accende il bagliore
	mostraIntensita(stato.intensita);
	aggiornaUI();
});

/* ---------- scroll: la lente cambia da sola ---------- */
// tratti del pin: [inizio, modo]
const TRATTI = [[0, 0], [0.06, 1], [0.38, 2], [0.69, 3], [1.0001, 3]];
function automatico(p) {
	let i = 0;
	while (i < TRATTI.length - 2 && p >= TRATTI[i + 1][0]) i++;
	const [a, modo] = TRATTI[i];
	const b = TRATTI[i + 1][0];
	const t = Math.min(1, Math.max(0, (p - a) / (b - a)));
	// l'intensità sale nella prima parte del tratto e poi resta alta: al cambio la lente vecchia sfuma, la nuova cresce
	const s = t < 0.6 ? t / 0.6 : 1;
	const liscio = s * s * (3 - 2 * s);
	return { modo, intensita: 0.52 + 0.36 * liscio };
}
ScrollTrigger.create({
	trigger: sezione,
	start: 'top top',
	end: () => `+=${Math.round(innerHeight * 3)}`,
	pin: true,
	invalidateOnRefresh: true,
	onUpdate: (self) => { stato.progresso = self.progress; applicaScroll(); },
});
function applicaScroll() {
	if (stato.manuale && Math.abs(lenis.scroll - stato.manualeY) > innerHeight * 0.4) stato.manuale = false;
	if (stato.manuale) return;
	const a = automatico(stato.progresso);
	stato.intensita = a.intensita;
	mostraIntensita(a.intensita);
	if (a.modo !== stato.modo || statoModo.classList.contains('manuale')) { stato.modo = a.modo; aggiornaUI(); }
}

/* ---------- puntatore: il centro della lente segue un po' il mouse ---------- */
sezione.addEventListener('pointermove', (e) => {
	if (e.pointerType !== 'mouse') return;
	const r = sezione.getBoundingClientRect();
	centro.tx = 0.5 + ((e.clientX - r.left) / r.width - 0.5) * 0.36;
	centro.ty = 0.5 - ((e.clientY - r.top) / r.height - 0.5) * 0.36;
});
sezione.addEventListener('pointerleave', () => { centro.tx = 0.5; centro.ty = 0.5; });

/* ---------- WebGL ---------- */
let renderer = null;
let materiale = null;
let trama = null;
let visibile = true;
let qualita = tocco ? 0.85 : 1;
const passi = tocco ? 20 : 28;

function avviaWebgl() {
	// prova su un canvas a parte: se WebGL2 manca si passa al ripiego senza messaggi d'errore di three.js
	if (!document.createElement('canvas').getContext('webgl2')) return false;
	try {
		renderer = new THREE.WebGLRenderer({ canvas: tela, antialias: false, alpha: false, powerPreference: 'high-performance' });
	} catch (err) {
		return false;
	}
	if (!renderer.getContext()) return false;
	renderer.setClearColor(0x0f0e0d, 1);
	trama = new THREE.CanvasTexture(piano);
	trama.minFilter = THREE.LinearFilter;
	trama.magFilter = THREE.LinearFilter;
	trama.generateMipmaps = false;
	materiale = new THREE.ShaderMaterial({
		vertexShader: VERT,
		fragmentShader: FRAG,
		depthTest: false,
		depthWrite: false,
		uniforms: {
			uMosaico: { value: trama },
			uRis: { value: new THREE.Vector2(1, 1) },
			uAllarga: { value: ALLARGA },
			uCentro: { value: new THREE.Vector2(0.5, 0.5) },
			uBagliore: { value: 0 },
			uPrisma: { value: 0 },
			uCurva: { value: 0 },
			uTempo: { value: 0 },
			uPassi: { value: passi },
		},
	});
	const scena = new THREE.Scene();
	scena.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), materiale));
	const camera = new THREE.Camera();
	renderer.userData = { scena, camera };
	return true;
}

function ridimensiona() {
	disegnaMosaico();
	if (!renderer) return;
	const w = sezione.clientWidth;
	const h = sezione.clientHeight;
	renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2) * qualita);
	renderer.setSize(w, h, false);
	materiale.uniforms.uRis.value.set(w, h);
	trama.needsUpdate = true;
	renderer.render(renderer.userData.scena, renderer.userData.camera);
}

/* ---------- ciclo unico (ticker GSAP) ---------- */
let ultimo = performance.now();
let misure = [];
let daRidurre = false;
function fotogramma() {
	const ora = performance.now();
	const dt = Math.min(0.1, (ora - ultimo) / 1000);
	ultimo = ora;
	if (!renderer || !visibile) return;

	// pesi e intensità inseguiti (esponenziale): i cambi di lente sono dissolvenze, mai scatti
	const rapido = riduci ? 1 : 1 - Math.exp(-dt * 2.8);
	for (let i = 0; i < 3; i++) stato.pesi[i] += ((stato.modo === i + 1 ? 1 : 0) - stato.pesi[i]) * rapido;
	stato.quanto += (stato.intensita - stato.quanto) * (riduci ? 1 : 1 - Math.exp(-dt * 3.5));

	// centro della lente: molla poco smorzata (ω = 2π/0,6 s, ζ ≈ 0,45) a passo fisso
	if (tocco && !riduci) {
		const t = ora / 1000;
		centro.tx = 0.5 + Math.sin(t * 0.37) * 0.07;
		centro.ty = 0.5 + Math.sin(t * 0.29 + 1.3) * 0.05;
	}
	const om = (2 * Math.PI) / 0.6;
	const ze = 0.45;
	let resto = dt;
	while (resto > 0) {
		const h = Math.min(resto, 1 / 240);
		centro.vx += (om * om * (centro.tx - centro.x) - 2 * ze * om * centro.vx) * h;
		centro.vy += (om * om * (centro.ty - centro.y) - 2 * ze * om * centro.vy) * h;
		centro.x += centro.vx * h;
		centro.y += centro.vy * h;
		resto -= h;
	}

	const u = materiale.uniforms;
	if (daRidurre) {
		// il cambio di risoluzione svuota il canvas: lo si fa subito prima di disegnare, mai dopo
		daRidurre = false;
		qualita = Math.max(0.5, qualita - 0.15);
		u.uPassi.value = Math.max(16, Math.round(u.uPassi.value * 0.8));
		renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2) * qualita);
		renderer.setSize(sezione.clientWidth, sezione.clientHeight, false);
	}
	const q = stato.quanto * ridotto;
	u.uBagliore.value = stato.pesi[0] * q;
	u.uPrisma.value = stato.pesi[1] * q;
	u.uCurva.value = stato.pesi[2] * q;
	u.uCentro.value.set(centro.x, centro.y);
	u.uTempo.value = riduci ? 0 : ora / 1000;
	renderer.render(renderer.userData.scena, renderer.userData.camera);

	// qualità adattiva: se i fotogrammi sono lenti (GPU debole o WebGL software) si abbassa la risoluzione
	misure.push(dt);
	if (misure.length >= 40) {
		const media = misure.reduce((a, b) => a + b, 0) / misure.length;
		misure = [];
		if (media > 0.045 && qualita > 0.5) daRidurre = true;
	}
}

/* ---------- avvio ---------- */
Promise.all(NOMI.map(carica)).then(() => {
	const ok = avviaWebgl();
	if (!ok) radice.classList.add('senza-webgl');
	ridimensiona();
	aggiornaUI();
	mostraIntensita(stato.intensita);
	applicaScroll();
	gsap.ticker.add(fotogramma);
	new IntersectionObserver(([v]) => { visibile = v.isIntersecting; }).observe(sezione);
	let attesa = 0;
	addEventListener('resize', () => {
		clearTimeout(attesa);
		attesa = setTimeout(() => { ridimensiona(); posaIndicatore(); }, 120);
	});
	document.fonts?.ready.then(posaIndicatore);
});
aggiornaUI();
